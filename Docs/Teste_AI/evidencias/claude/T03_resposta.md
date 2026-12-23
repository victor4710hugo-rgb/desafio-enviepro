Detalhe e edição de cliente com histórico de interações (frontend)

Premissas (confirme contra o código)


Cliente tem pelo menos id, nome, email, telefone (opcional) e ultimo_contato (string de data ou null). Ajuste os type guards aos campos reais.

Os contratos de interação seguem o backend desenhado antes: POST /clientes/:id/interacoes com {tipo, ocorrida_em?, resumo} devolve {interacao, ultimo_contato_atualizado}, e o GET devolve a lista.

O corpo de erro do ResponderErro traz uma mensagem textual (chave erro ou message). O código abaixo lê as duas.

Next 16: em Server Components, params é uma Promise.



1. Server vs Client Components

Por que page.tsx + *-client.tsx

page.tsx é Server Component por padrão e fica com o que só o servidor faz bem: metadata, validação de params, notFound(), limites de Suspense. O *-client.tsx ("use client") fica com hooks, estado e eventos. A fronteira cliente fica no menor trecho possível, e só ele vira JS no bundle.

Como o token está no sessionStorage, o benefício real é limitado:


O servidor não vê o sessionStorage. Ele existe só no navegador e não viaja em requisições (cookies viajam, sessionStorage não). Nenhum Server Component, middleware.ts ou rota de servidor consegue saber quem é o usuário ou buscar /clientes com o Bearer.

Logo, o SSR entrega apenas uma casca neutra. Todo dado autenticado é buscado no cliente depois da hidratação.

O redirecionamento para /login é só UX. A segurança real continua no backend. Se um dia o token for para cookie HttpOnly (com o Next como BFF), o middleware e os Server Components passam a funcionar. Não é necessário para esta tarefa.


Estrutura de rotas recomendada

app/clientes/
  layout.tsx                 // Server: <RequireAuth> uma vez para todo o segmento
  page.tsx                   // lista + filtros   (Suspense por causa do useSearchParams)
  clientes-client.tsx
  novo/page.tsx              // criação (static segment tem precedência sobre [id])
  [id]/page.tsx              // detalhe + edição + histórico
  [id]/cliente-detalhe-client.tsx
  loading.tsx  error.tsx

Prefira /clientes/[id] a um modal, porque dá link direto, botão voltar coerente e foco previsível.

tsx
// app/clientes/[id]/page.tsx  (Server Component)
import { notFound } from "next/navigation";
import { ClienteDetalheClient } from "./cliente-detalhe-client";

export const metadata = { title: "Cliente • EnviePro CRM" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound(); // validação que não precisa de token
  return <ClienteDetalheClient id={Number(id)} />;
}

tsx
// app/clientes/page.tsx
import { Suspense } from "react";
import { ClientesClient } from "./clientes-client";

export default function Page() {
  return (
    <Suspense fallback={null /* ou <ListaSkeleton /> */}>
      <ClientesClient />
    </Suspense>
  );
}

Sem flash de conteúdo não autenticado

Regras:


Nunca ler sessionStorage durante o render (nem em inicializador de useState): quebra o SSR e gera hydration mismatch. A leitura fica no useEffect do AuthProvider, como já está.

Servidor e primeiro render do cliente renderizam o mesmo skeleton. Só depois de loading === false && user aparece conteúdo.

Os hooks de dados só montam dentro do guard, então nenhuma requisição sai antes de o token e o user estarem resolvidos.


tsx
// app/components/require-auth.tsx
"use client";
import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../contexts/auth-context";
import { pode, type Acao } from "./permissoes";

export function RequireAuth({ children, acao }: { children: ReactNode; acao?: Acao }) {
  const { user, loading, endedBy } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || user) return;
    // window.location evita useSearchParams aqui (que exigiria Suspense no layout)
    const atual = window.location.pathname + window.location.search;
    const url =
      endedBy === "manual"
        ? "/login"
        : `/login?next=${encodeURIComponent(atual)}${endedBy === "expired" ? "&motivo=expirada" : ""}`;
    router.replace(url);
  }, [loading, user, endedBy, router]);

  if (loading || !user) return <TelaCarregando />;           // role="status", sem dados
  if (acao && !pode(user.papel, acao)) return <AcessoNegado />; // estado explícito, sem loop de redirect
  return <>{children}</>;
}

tsx
// app/clientes/layout.tsx  (Server Component que envolve filhos client)
import { RequireAuth } from "../components/require-auth";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <RequireAuth>{children}</RequireAuth>;
}

/clientes/novo pode envolver sua própria página em <RequireAuth acao="clientes:criar">. Assim o link direto para um consulta mostra “sem permissão” e não uma tela de formulário inútil.

Estados loading, error, empty


loading.tsx e error.tsx do segmento cobrem navegação e erros de renderização. O error.tsx precisa ser Client Component.

Para dados, use um tipo discriminado, não três booleanos. Assim data só existe no estado success, e o TypeScript força o tratamento de cada caso.

Distinga “vazio” de “filtrado vazio”. Sem clientes: “Nenhum cliente cadastrado” com botão de criar (se tiver permissão). Com filtro ativo: “Nenhum cliente sem contato há mais de 15 dias” com ação de limpar o filtro.

Se o cliente não existir (404), renderize um estado próprio (“Cliente não encontrado” com link de volta). O notFound() do servidor só vale para id malformado.



2. Estado e sincronização

Camada de acesso tipada

ts
// app/lib/api-json.ts
import { apiFetch } from "./api";

export type Guard<T> = (v: unknown) => v is T;
export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
export const arrayOf = <T,>(g: Guard<T>): Guard<T[]> => (v): v is T[] => Array.isArray(v) && v.every(g);

export type ApiError =
  | { kind: "network"; message: string }
  | { kind: "invalid-response"; message: string }
  | { kind: "http"; status: number; message: string; requestId?: string; campos?: Record<string, string> };

export class ApiException extends Error {
  constructor(public readonly info: ApiError) { super(info.message); }
}

export const isAbort = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

export async function apiJson<T>(path: string, guard: Guard<T>, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await apiFetch(path, init);
  } catch (e) {
    if (isAbort(e)) throw e; // cancelamento não é erro de usuário
    throw new ApiException({ kind: "network", message: "Não foi possível conectar ao servidor." });
  }
  const requestId = res.headers.get("X-Request-ID") ?? undefined; // exige ExposeHeaders no CORS
  const body: unknown = await res.json().catch(() => null);

  if (!res.ok) {
    const msg = mensagemDe(body) ?? mensagemPadrao(res.status);
    throw new ApiException({
      kind: "http", status: res.status, message: msg, requestId,
      campos: res.status === 400 || res.status === 409 ? camposDe(msg) : undefined,
    });
  }
  if (!guard(body)) throw new ApiException({ kind: "invalid-response", message: "Resposta inesperada do servidor." });
  return body;
}

const mensagemDe = (b: unknown) =>
  isRecord(b) ? (typeof b.erro === "string" ? b.erro : typeof b.message === "string" ? b.message : null) : null;

// Formato do backend: "campo: motivo; outro: motivo". Heurístico; o ideal é o backend devolver { campos: {...} }.
function camposDe(msg: string): Record<string, string> | undefined {
  const out: Record<string, string> = {};
  for (const parte of msg.split("; ")) {
    const m = /^([a-z_]+): (.+)$/.exec(parte);
    if (m) out[m[1]] = m[2];
  }
  return Object.keys(out).length ? out : undefined;
}

function mensagemPadrao(status: number): string {
  if (status === 401) return "Sua sessão expirou.";
  if (status === 403) return "Você não tem permissão para esta ação.";
  if (status === 404) return "Registro não encontrado.";
  if (status >= 500) return "Erro no servidor. Tente novamente em instantes.";
  return "Não foi possível concluir a operação.";
}

export const toApiError = (e: unknown): ApiError =>
  e instanceof ApiException ? e.info : { kind: "network", message: "Erro inesperado." };

Os guards ficam em app/lib/tipos.ts, no mesmo estilo do isAuthUser:

ts
export type Cliente = { id: number; nome: string; email: string; telefone?: string | null; ultimo_contato?: string | null };
export const isCliente: Guard<Cliente> = (v): v is Cliente =>
  isRecord(v) && typeof v.id === "number" && typeof v.nome === "string" && typeof v.email === "string" &&
  (v.telefone == null || typeof v.telefone === "string") &&
  (v.ultimo_contato == null || typeof v.ultimo_contato === "string");
export const isClienteList = arrayOf(isCliente);

Em escala maior vale trocar os guards manuais por Zod ou Valibot. Por ora, mantenha o padrão que o projeto já usa.

Hook de leitura com AbortController

ts
// app/lib/use-resource.ts
"use client";
import { useCallback, useEffect, useState } from "react";
import { apiJson, isAbort, toApiError, type ApiError, type Guard } from "./api-json";

export type Resource<T> =
  | { status: "loading"; data: null; error: null }
  | { status: "success"; data: T; error: null; refreshing: boolean }
  | { status: "error"; data: null; error: ApiError };

export function useResource<T>(path: string | null, guard: Guard<T>) { // guard: constante de módulo (identidade estável)
  const [state, setState] = useState<Resource<T>>({ status: "loading", data: null, error: null });
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    if (path === null) return;
    const ctrl = new AbortController();
    setState((s) => s.status === "success" ? { ...s, refreshing: true } : { status: "loading", data: null, error: null });

    apiJson(path, guard, { signal: ctrl.signal, cache: "no-store" })
      .then((data) => setState({ status: "success", data, error: null, refreshing: false }))
      .catch((e) => { if (!isAbort(e)) setState({ status: "error", data: null, error: toApiError(e) }); });

    return () => ctrl.abort(); // troca de path/versão, unmount e StrictMode: a resposta antiga nunca sobrescreve a nova
  }, [path, guard, versao]);

  const reload = useCallback(() => setVersao((v) => v + 1), []);
  return { state, reload };
}

Mutação sem duplo submit

ts
// app/lib/use-submit.ts
export function useSubmit<TIn, TOut>(fn: (input: TIn) => Promise<TOut>) {
  const lock = useRef(false); // o state ainda estaria stale em dois cliques no mesmo tick
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const run = useCallback(async (input: TIn): Promise<TOut | undefined> => {
    if (lock.current) return undefined;
    lock.current = true; setPending(true); setError(null);
    try { return await fn(input); }
    catch (e) { setError(toApiError(e)); return undefined; }
    finally { lock.current = false; setPending(false); }
  }, [fn]);

  return { run, pending, error, clearError: () => setError(null) };
}

Decisões de sincronização:

Situação	Estratégia	Motivo
Criar cliente	Pessimista (espera o 201, navega para /clientes/[id])	O ID e campos derivados vêm do servidor, e 400/409 são comuns.
Editar cliente (PUT)	Pessimista; ao sucesso, substitui o estado pela resposta (ou reload())	Validação do servidor pode rejeitar, e o rollback otimista de um formulário é ruim de ver.
Registrar interação	Pessimista: insere no topo da lista com a resposta e dá reload() do cliente	O ultimo_contato é calculado no servidor.
GET concorrentes	AbortController no hook	Evita que uma resposta lenta e antiga vença.
Falha de rede após enviar um POST	Mostrar “não foi possível confirmar; confira a lista antes de tentar de novo”	O servidor pode ter processado, e o POST não é idempotente. Não aborte um POST ao desmontar.

Outros pontos:


Filtro e busca em memória. Sem paginação no backend, busque a lista uma vez e filtre com useMemo (texto + “sem contato”). Isso elimina requisições por tecla e quase toda a classe de race conditions. Passe para o servidor só quando houver paginação.

Filtro na URL (?sem_contato=15) com router.replace(url, { scroll: false }), para o link ser compartilhável e o botão voltar funcionar.

ultimo_contato é uma data sem hora. new Date("2026-12-01") é interpretado em UTC e, em Belo Horizonte, vira dia 30 às 21h. Faça o cálculo por partes:


ts
export function diasDesde(iso: string, hoje = new Date()): number {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const dia = new Date(y, m - 1, d); // meia-noite local
  const h = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  return Math.round((+h - +dia) / 86_400_000);
}
export const semContato = (c: Cliente, dias = 15) => c.ultimo_contato == null || diasDesde(c.ultimo_contato) > dias;

Extraia essa função e use a mesma no /crm, senão o indicador do dashboard e o filtro da lista vão discordar. Antes, confira se o /crm trata ultimo_contato == null como “sem contato” e replique a regra.


Edição concorrente. Sem versionamento no backend (updated_at/ETag), o último PUT vence. Anote como débito.



3. Integração com apiFetch e AuthProvider

O papel consulta

Hoje um usuário consulta falha em isAuthUser, e a sessão dele não restaura. A correção é ter uma única fonte de verdade para os papéis, de onde o guard e a matriz derivam:

ts
// app/components/permissoes.ts
export const PAPEIS = ["admin", "vendedor", "consulta"] as const;
export type Papel = (typeof PAPEIS)[number];
export const isPapel = (v: unknown): v is Papel => typeof v === "string" && (PAPEIS as readonly string[]).includes(v);

export type Acao = "clientes:ver" | "clientes:criar" | "clientes:editar" | "interacoes:registrar" /* + as existentes */;

const MATRIZ = {
  admin:    ["clientes:ver", "clientes:criar", "clientes:editar", "interacoes:registrar"],
  vendedor: ["clientes:ver", "clientes:criar", "clientes:editar", "interacoes:registrar"],
  consulta: ["clientes:ver"],
} as const satisfies Record<Papel, readonly Acao[]>; // papel novo sem linha = erro de compilação

export const pode = (papel: Papel, acao: Acao) => (MATRIZ[papel] as readonly Acao[]).includes(acao);

ts
// auth-context.tsx
const isAuthUser = (v: unknown): v is AuthUser =>
  isRecord(v) && typeof v.id === "number" && typeof v.nome === "string" && isPapel(v.papel);

Ajuste os nomes das Acao e a distribuição entre papéis às regras reais do negócio e às do backend. Pontos importantes:


Ao ampliar Papel, o compilador acusa todo switch/Record<Papel, …> que ficou para trás.

Papel desconhecido continua fail-closed, mas com tela própria (“seu perfil não tem acesso a esta interface”, botão de sair), e não com o genérico “Resposta inválida ao validar a sessão”.

O destino é o /auth/me devolver a lista de permissões e o pode() consumi-la. Assim UI e API não divergem mais.

Isso é só UX: o backend precisa negar a escrita para consulta (confirme RequireRole nas rotas de escrita de clientes e interações).


auth:unauthorized com retorno à rota

O AuthProvider ganha o motivo do encerramento, e um único ponto faz o redirecionamento (o RequireAuth acima):

tsx
const [endedBy, setEndedBy] = useState<"manual" | "expired" | null>(null);

const logout = useCallback((motivo: "manual" | "expired" = "manual") => {
  window.sessionStorage.removeItem("enviepro_token");
  setToken(null); setUser(null); setEndedBy(motivo);
}, []);

useEffect(() => {
  const onUnauthorized = () => logout("expired"); // idempotente: vários 401 paralelos = um só efeito
  window.addEventListener("auth:unauthorized", onUnauthorized);
  return () => window.removeEventListener("auth:unauthorized", onUnauthorized);
}, [logout]);


No /auth/me do mount, chame logout("expired") se havia token, e nada de expired se não havia (usuário que nunca logou).

O botão “Sair” chama logout("manual"), e o login limpa endedBy.

Como o apiFetch só dispara o evento quando a requisição tinha Authorization, o 401 de credenciais erradas no /auth/login não derruba nada.

No /login, sanitize o next (evita open redirect):


ts
export function sanitizeNext(next: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\") || next.startsWith("/login")) return "/crm";
  return next;
}

Mostre “Sua sessão expirou” quando motivo=expirada.

api:forbidden sem derrubar a sessão

Um listener global mostra um aviso em uma região viva (role="alert"), com throttle de ~3 s para não empilhar mensagens. Há um detalhe específico deste sistema: o backend lê o papel do banco a cada requisição, então um admin pode rebaixar alguém e o 403 chegar com a UI ainda mostrando botões. Por isso o mesmo evento deve ressincronizar o usuário:

tsx
useEffect(() => {
  let ultima = 0;
  const onForbidden = () => {
    if (Date.now() - ultima < 5000) return;
    ultima = Date.now();
    void revalidarSessao(); // reexecuta /auth/me; atualiza user.papel (ou 401 → logout("expired"))
  };
  window.addEventListener("api:forbidden", onForbidden);
  return () => window.removeEventListener("api:forbidden", onForbidden);
}, [revalidarSessao]);

Para não duplicar feedback (aviso global mais erro inline do formulário), estenda o terceiro parâmetro do apiFetch com algo como { suppressGlobalForbidden: true }, usado nas mutações de formulário que tratam o 403 localmente. A ressincronização do papel acontece nos dois casos.

Mapa de erro para UI

Resposta	Comportamento
400	Erros por campo (campos) mais um resumo no topo do formulário; foco no primeiro campo inválido.
401	Sem UI local: o redirecionamento para /login?next=…&motivo=expirada assume.
403	Mensagem inline “sem permissão”, aviso global, ressincronização do papel; a sessão continua.
404	Estado “Cliente não encontrado”.
409	Conflito (por exemplo e-mail duplicado) mapeado para o campo.
5xx	“Erro no servidor”, com o código do X-Request-ID para suporte e botão de tentar novamente.
Rede	“Sem conexão com o servidor” e botão de tentar novamente; em mutações, o aviso de resultado indeterminado.


4. Formulário, acessibilidade e UX

Validação


Uma função pura validarCliente(valores): Record<string, string> com as mesmas regras do backend (nome obrigatório e limite de tamanho, formato de e-mail, telefone opcional). Ela roda no onSubmit e no onBlur, mas o servidor continua sendo a autoridade. Os erros 400/409 do servidor são mapeados de volta aos campos.

Telefone opcional: faça trim, e, se estiver vazio, mande o que o backend espera para “ausente” (null ou omitir, confirme o contrato). Valide por quantidade de dígitos (10 a 11, com +55 opcional), sem regex rígida para a máscara. Use a máscara só na exibição e não altere o valor no envio além do trim.

ultimo_contato não deve ser editável no formulário. Com a feature de interações, ele passa a ser derivado pelo servidor. Mostre como texto (“Último contato: 12/12/2026, atualizado pelas interações”) e não o envie no PUT. Se o PUT hoje substitui a linha inteira, reenviar um valor antigo (ou omiti-lo) pode apagá-lo ou fazê-lo regredir, por exemplo se alguém registrar uma interação enquanto o formulário está aberto. Confirme e, se preciso, faça o backend ignorar esse campo no UPDATE.

Datas só de dia: formate por partes (como em diasDesde) e use Intl.DateTimeFormat("pt-BR") para exibir. Para datetime-local da interação, converta com new Date(valor).toISOString() e limite com max ao momento atual (o backend recusa datas futuras).


Submissão


Use useSubmit (trava por ref mais pending), aria-busy no formulário e o botão com “Salvando…”.

Em React 19, <form action={fn}> reseta os campos não controlados ao terminar a action, mesmo com erro de validação. Para formulários com validação do servidor, prefira inputs controlados com onSubmit (preventDefault).

Avise sobre alterações não salvas com beforeunload quando houver edição pendente. O App Router não tem um bloqueio de navegação interna embutido.


Acessibilidade


<label htmlFor> em todos os campos, autocomplete adequado (name, email, tel), inputMode="tel", type="email" e noValidate no <form> para controlar as mensagens.

Erro de campo com aria-invalid="true" e aria-describedby apontando para o texto do erro (e para a dica). Marque obrigatoriedade também em texto (“obrigatório”), e não só com asterisco.

Resumo de erros em um contêiner com role="alert" e tabIndex={-1}, que recebe o foco quando o submit falha. Em sucesso, mova o foco para o título da página ou uma mensagem role="status".

Regiões vivas (role="status" e role="alert") devem existir no DOM antes de receberem o texto.

O filtro “Sem contato há mais de 15 dias” é um checkbox rotulado (ou botão com aria-pressed). A contagem de resultados (“12 clientes”) fica em aria-live="polite".

O histórico é uma <ol> com <time dateTime={…}>. O skeleton usa aria-busy="true". Em modo somente leitura (consulta), mostre os dados como texto e omita os botões, em vez de deixar controles desabilitados.



Ordem de implementação e testes


permissoes.ts + isAuthUser com os três papéis (corrige o bug já existente do consulta).

AuthProvider: endedBy, listeners de 401 e 403, RequireAuth, sanitizeNext no login.

api-json.ts, use-resource, use-submit e os guards de Cliente e Interacao.

Lista: filtro em memória e na URL, com semContato compartilhado com o /crm.

Detalhe: leitura, edição, histórico e formulário de interação.

/clientes/novo.


Para testes, use Vitest + Testing Library com MSW simulando 400, 401, 403, 409, 500 e falha de rede, e verifique:


guard/restauração de sessão para cada papel, incluindo consulta;

consulta sem botões de escrita e novo com “sem permissão”;

401 em tela protegida redirecionando com next correto;

403 mantendo a sessão e exibindo o aviso;

duplo clique no submit gerando uma única requisição;

resposta antiga abortada não sobrescrevendo a nova.


Um fluxo Playwright cobre expirar o token, ser enviado ao login e voltar para a rota original.

Antes de começar, vale confirmar três coisas no código: o contrato real do PUT /clientes/:id (se ele aceita ou apaga ultimo_contato), o formato do corpo de erro do ResponderErro, e o que o apiFetch faz com o terceiro parâmetro options.
