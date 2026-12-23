Especificação Frontend — Detalhe de Cliente com Histórico de Interações
1. Arquitetura Server vs. Client Components
1.1 Por que o padrão page.tsx + *-client.tsx existe hoje
A razão é o JWT em sessionStorage: é uma API exclusiva do browser. Durante SSR, o Server Component não tem window, logo não consegue ler enviepro_token — qualquer tentativa de fetch autenticado no servidor renderizaria HTML sem dados (ou quebraria). O padrão atual resolve isso da única forma possível com essa escolha de armazenamento:
plain


page.tsx        (Server Component)  → shell mínimo: <Suspense> + fallback
*-client.tsx    ("use client")      → toda a lógica autenticada roda no cliente,
                                      após hidratação, com token disponível

Isso tem um custo arquitetural real: toda a renderização de dados autenticados é client-side, o que significa que o servidor Next.js praticamente só serve o bundle JS + HTML vazio. A latência até os dados aparecerem é TTI + fetch /auth/me + fetch de dados. É aceitável para um CRM interno, mas deve ser compreendido como consequência direta do sessionStorage, não como escolha neutra.
1.2 Organização recomendada para a nova tela
Duas rotas, ambas com o mesmo padrão shell/cliente:
plain


app/clientes/page.tsx            → Server Component: <ClientesClient />
app/clientes/clientes-client.tsx → listagem + filtros + modal de criação
app/clientes/[id]/page.tsx       → Server Component: <ClienteDetalheClient id={id} />
app/clientes/[id]/cliente-detalhe-client.tsx
app/clientes/[id]/interacoes-client.tsx  → subcomponente do histórico

page.tsx de detalhe recebe params (Next 15+: params é Promise — usar use() ou deixar a desestruturação para o server component e passar id como prop serializável para o client):
tsx


// app/clientes/[id]/page.tsx
export default async function ClienteDetalhePage({
  params,
}: { params: Promise<{ id: string }> }) {
  const { id } = await params;          // Next 15+: params é Promise
  return <ClienteDetalheClient id={id} />; // serializável (string) ✔
}

⚠️ Não fazer parseInt e passar number — ok, serializável — mas não passar funções ou dados buscados no server (não há como autenticar lá, então não há nada a ganhar).
1.3 Estados sem flash de conteúdo não autenticado
O requisito crítico: nunca renderizar o conteúdo privado enquanto loading === true do AuthProvider. Se auth-context ainda está verificando o token, a tela deve mostrar um skeleton indistinguível do loading de dados — não "faça login" nem lista vazia falsa. Padrão de gate:
tsx


// app/clientes/clientes-client.tsx
"use client";

export default function ClientesClient() {
  const { user, loading } = useAuth();

  if (loading) return <TabelaClientesSkeleton />;   // gate 1: sessão
  if (!user) return null;                            // gate 2: 401 já redirecionou via evento
  // gate 3: dados
  return <ConteudoAutenticado papel={user.papel} />;
}

E dentro do conteúdo, estados explícitos com layout shift zero:
tsx


function ConteudoAutenticado({ papel }: { papel: Papel }) {
  const { data, erro, recarregar } = useClientes();  // hook da seção 2

  if (erro && !data) return <EstadoErro erro={erro} onRetry={recarregar} />;
  if (!data) return <TabelaClientesSkeleton />;
  if (data.length === 0) return <EstadoVazio papel={papel} />; // CTA de criar só se pode()

  return (
    <>
      <FiltrosSemContato />           // toggle "sem contato > 15 dias"
      <TabelaClientes clientes={data} podeEditar={pode(papel, "clientes:editar")} />
    </>
  );
}

Regra de ouro do gate: loading (auth) → skeleton; !user → nada (o listener de auth:unauthorized já está redirecionando); dados → skeleton próprio; erro → tela de erro com retry; vazio → CTA condicionado a pode().
2. Estado e sincronização de dados
2.1 Custom hook com máquina de estados mínima
Evitar useEffect espalhado com flags soltas. Um hook por recurso, com estados mutuamente exclusivos:
tsx


// app/lib/use-api.ts
type EstadoApi<T> =
  | { status: "loading" }
  | { status: "sucesso"; data: T }
  | { status: "erro"; erro: ApiErro; data?: T }; // data? permite retry com dados antigos

type ApiErro =
  | { tipo: "http"; status: number; mensagem: string }
  | { tipo: "rede" }
  | { tipo: "parse" };

tsx


// app/clientes/use-clientes.ts
"use client";

export function useClientes(filtroSemContato: boolean) {
  const [estado, setEstado] = useState<EstadoApi<Cliente[]>>({ status: "loading" });
  const abortRef = useRef<AbortController | null>(null);

  const carregar = useCallback(async (signal?: AbortSignal) => {
    try {
      const query = filtroSemContato ? "?sem_contato=15" : "";
      const res = await apiFetch(`/clientes${query}`, {
        signal,
        cache: "no-store",
      });
      const json: unknown = await res.json();
      if (!Array.isArray(json) || !json.every(isCliente)) {
        throw new ErroParse("resposta inválida de /clientes");
      }
      setEstado({ status: "sucesso", data: json });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return; // troca de filtro: ignora
      setEstado({ status: "erro", erro: classificarErro(e) });
    }
  }, [filtroSemContato]);

  useEffect(() => {
    abortRef.current?.abort();              // cancela fetch anterior (race de filtro)
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setEstado({ status: "loading" });
    void carregar(ctrl.signal);
    return () => ctrl.abort();
  }, [carregar]);

  return { ...estado, recarregar: () => carregar() };
}

Por que AbortController aqui: o filtro "sem contato > 15 dias" muda a query. Sem abort, um fetch lento da query A pode resolver depois do fetch da query B e sobrescrever o estado com dados errados (clássica race de autocomplete/filtro). O AbortError é silencioso por design.
Revalidação após mutação (sem otimismo): para CRM interno, prefira revalidação simples e previsível a edição otimista — POST/PUT → await resposta → recarregar a query. Otimismo agrega complexidade (rollback, reconciliação de ultimo_contato atualizado pelo backend) por ganho visual pequeno num CRUD de uso interno. Se no futuro quiser otimismo, a base é setEstado com data provisória + reconciliação no erro.
2.2 Type guards estritos — o ponto de divergência "consulta"
Hoje, isAuthUser rejeita "consulta" → o backend responde 200 com papel válido e o frontend conclui "Resposta inválida ao validar a sessão" e desloga o usuário. É um bug de integração front/back, e a correção é alinhar os contratos no único lugar onde o papel é definido:
TypeScript


// app/components/permissoes.ts — fonte única da verdade
export type Papel = "admin" | "vendedor" | "consulta";

export type Acao =
  | "clientes:criar" | "clientes:editar"
  | "clientes:excluir"
  | "usuarios:gerenciar" | "interacoes:registrar";

export function pode(papel: Papel, acao: Acao): boolean {
  switch (acao) {
    case "clientes:criar":
    case "clientes:editar":
    case "interacoes:registrar":
      return papel !== "consulta";
    case "clientes:excluir":
    case "usuarios:gerenciar":
      return papel === "admin";
  }
}

TypeScript


// app/contexts/auth-context.tsx — type guard alinhado
function isAuthUser(u: unknown): u is AuthUser {
  if (typeof u !== "object" || u === null) return false;
  const o = u as Record<string, unknown>;
  return (
    typeof o.id === "number" &&
    typeof o.nome === "string" &&
    (o.papel === "admin" || o.papel === "vendedor" || o.papel === "consulta")
  );
}

E todos os type guards de resposta seguem o mesmo molde (validar cada campo, nunca fazer as Cliente[]):
TypeScript


export function isCliente(x: unknown): x is Cliente {
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.id === "number" &&
    typeof o.nome === "string" &&
    (o.email === null || typeof o.email === "string") &&
    (o.telefone === null || typeof o.telefone === "string") &&
    (o.ultimo_contato === null || typeof o.ultimo_contato === "string")
  );
}

Princípio: o type guard é o contrato de fronteira com o backend. Backend evolui (novo campo, novo papel) → guard falha de forma controlada (estado "erro/parse", log) em vez de estado corrupto silencioso.
3. Integração com apiFetch e AuthProvider
3.1 Redirecionamento com rota de retorno
O handler de auth:unauthorized deve guardar onde o usuário estava — inclusive /clientes/42 com filtro ativo:
tsx


// app/components/auth-guard.tsx (provider global, montado no layout do app autenticado)
"use client";

export function AuthEvents() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const onUnauthorized = () => {
      if (pathname !== "/login") {
        sessionStorage.setItem("enviepro_return", pathname); // rota simples; use searchParams se filtros importarem na volta
      }
      window.location.href = "/login"; // hard nav: limpa estado React por completo
    };
    const onForbidden = () => {
      window.dispatchEvent(new CustomEvent("ui:toast", {
        detail: { tipo: "erro", texto: "Você não tem permissão para esta ação." },
      }));
    };
    window.addEventListener("auth:unauthorized", onUnauthorized);
    window.addEventListener("api:forbidden", onForbidden);
    return () => {
      window.removeEventListener("auth:unauthorized", onUnauthorized);
      window.removeEventListener("api:forbidden", onForbidden);
    };
  }, [pathname, router]);

  return null;
}

Escolhas deliberadas:
window.location.href em vez de router.push para o 401: o estado React inteiro (cache de dados, contexts) pode estar poluído por sessão expirada; navegação completa é o reset mais barato e confiável. (Alternativa válida: router.replace + reset explícito de queries — mas para CRM interno, hard nav é o mais robusto.)
api:forbidden não derruba a sessão — é exatamente o comportamento correto: o usuário continua autenticado, apenas vê um toast. Isso cobre o caso do papel consulta clicar num botão que a UI não escondeu por engano, e o caso futuro de 403 do backend mesmo para papel com ação aparentemente permitida.
Volta ao destino: após login bem-sucedido, o login/page.tsx lê enviepro_return e redireciona; se não houver, vai para /crm. Limpar a chave após o uso (evita loop "voltar para login").
3.2 Fim do fluxo: 401 duplo-canal
Há dois caminhos para o 401 ser sentido: (1) o listener de evento dispara redirecionamento; (2) o componente que fez o fetch recebe a resposta rejeitada. O componente deve não renderizar conteúdo quando 401 (o gate !user resolve), e o apiFetch já garante que o evento só dispara quando a request tinha Authorization — assim um 401 da página pública de login não dispara loop de redirecionamento.
4. Acessibilidade, UX e validação de formulário
4.1 Formulário de criação/edição
tsx


// app/clientes/form-cliente.tsx — usado no modal de criar e na tela de detalhe
"use client";

const schemaCliente = z.object({
  nome: z.string().trim().min(2, "Nome deve ter ao menos 2 caracteres").max(120),
  email: z.string().trim().email("E-mail inválido").or(z.literal("")).optional(),
  telefone: z.string().trim().regex(/^\(?\d{2}\)?\s?9?\d{4}-?\d{4}$/, "Telefone inválido")
    .or(z.literal("")).optional(),
});

type FormCliente = z.infer<typeof schemaCliente>;

Validação alinhada ao backend: o Zod espelha as regras do Go (mesmos limites de tamanho, mesmo formato). Isso não substitui o tratamento de 400 — o backend é a fonte final — mas elimina a maioria dos round-trips. O handler de 400 mapeia o corpo de erro para os campos:
tsx


async function onSubmit(dados: FormCliente) {
  setEnviando(true);                    // trava o botão ANTES do fetch
  try {
    const res = await apiFetch(edicao ? `/clientes/${id}` : "/clientes", {
      method: edicao ? "PUT" : "POST",
      body: JSON.stringify({
        ...dados,
        email: dados.email || null,       // vazio → null (contrato do banco)
        telefone: dados.telefone || null,
      }),
    });
    if (res.status === 400) {
      const corpo: unknown = await res.json();
      aplicarErrosDeValidacao(corpo, setError); // ex.: {"erro":"validação: email inválido"}
      return;
    }
    toast("Cliente salvo com sucesso");
    router.push(`/clientes/${novoId ?? id}`);   // ou recarregar lista
  } catch (e) {
    toastErro("Falha de rede. Tente novamente."); // rede ≠ 4xx
  } finally {
    setEnviando(false);
  }
}

Prevenção de duplo submit: (1) disabled={enviando} no botão + aria-busy no form; (2) como ressalva, enviando é estado React — suficiente, pois o double-click no mesmo botão é o cenário real. Não é preciso destravar com flag de request em curso no nível global.
ultimo_contato: exibido como campo somente leitura calculado ("Há 3 dias", "Sem contato registrado" em vermelho se > 15 dias) — nunca editável. É atualizado exclusivamente pelo backend ao registrar interações (transação da spec de backend anterior). Na listagem, o badge "15+ dias" usa a mesma função diasSemContato() compartilhada entre lista e detalhe.
4.2 Checklist de acessibilidade concreto
Formulário: cada <input> com <label htmlFor> associado (nunca placeholder como label); erros de campo com aria-describedby apontando para o texto de erro + aria-invalid="true".
Botão de submit: disabled + texto dinâmico ("Salvando…") — leitores de tela anunciam a mudança.
Modal de criação: role="dialog" + aria-modal + foco inicial no primeiro campo + Escape fecha + foco retorna ao botão que abriu.
Tabela de clientes: <table> semântica com <th scope="col">; linha clicável levando ao detalhe deve ser <tr> com botão/link interno ou onClick + tabIndex={0} + Enter (ou, melhor, coluna de ação com link real <Link href={/clientes/${id}}> — mais robusto que row-click).
Toasts: role="status" (sucesso/info) e role="alert" (erro/403), com aria-live polido; nunca apenas cor.
Estados de carregamento: skeleton com aria-hidden + role="status" aria-label="Carregando clientes" no container, para não confundir leitor de tela com conteúdo real.
Filtro "sem contato > 15 dias": checkbox real (<input type="checkbox">) com label — não um toggle div.
Contraste e toque: respeitar Tailwind 4 (o projeto já o usa), alvo de toque ≥ 44px nas ações de linha.
4.3 Estados de erro por canal

Falha 	Origem 	UX


400 validação	resposta do POST/PUT	erros inline nos campos + foco no primeiro campo inválido
401	evento auth:unauthorized	redirect silencioso para /login com return-route
403	evento api:forbidden	toast role="alert", sessão preservada, UI permanece
Rede	fetch rejeita	banner/toast "Sem conexão — tente novamente" + botão retry na tela
Parse (guard falhou)	type guard	tela de erro "Resposta inesperada do servidor" + log com request_id para suporte — nunca deslogar (não é 401)
Resumo executivo
Shell/Client: mantido — JWT em sessionStorage inviabiliza dados autenticados no Server Component; o gate loading → !user → skeleton → erro → vazio elimina flash de conteúdo privado.
Estado: hooks por recurso (useClientes, useInteracoes) com máquina de estados mútua, AbortController nas races de filtro, revalidação após mutação (sem otimismo), e type guards como contrato de fronteira — com isAuthUser corrigido para aceitar "consulta" e permissoes.ts como fonte única do papel.
Integração: 401 → hard-nav para /login guardando rota de retorno; 403 → toast, sessão intacta; 400 → erros inline; rede → retry explícito.
Form/UX: Zod espelhando o contrato Go, duplo submit travado por estado + aria-busy, ultimo_contato somente leitura, e checklist a11y (labels, aria-live, foco gerenciado no modal, tabela semântica).
