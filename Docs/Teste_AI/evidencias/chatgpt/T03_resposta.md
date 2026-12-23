Especificação técnica frontend — Edição, Detalhamento e Histórico de Interações de Clientes
Projeto: EnviePro CRM
Módulo: Frontend — frontend/app/
Stack: Next.js App Router · React 19 · TypeScript · Tailwind CSS 4
Tipo de evolução: Nova funcionalidade + correção de compatibilidade RBAC
Estratégia: Implementação incremental, preservando apiFetch, AuthProvider e os contratos existentes da API.
1. Diagnóstico e decisões arquiteturais
A nova funcionalidade deve permitir que o usuário:
Visualize a lista de clientes.
Consulte os detalhes de um cliente.
Identifique clientes sem contato há mais de 15 dias.
Consulte o histórico de interações.
Registre novas interações.
Crie e edite clientes conforme suas permissões.
Receba feedback adequado em falhas de validação, autenticação, autorização e comunicação.
Existe, entretanto, uma correção estrutural que deve anteceder a implementação da interface: o frontend ainda não reconhece o papel consulta, embora o backend já o suporte.
Essa divergência pode impedir a restauração de sessões válidas.
1.1. Decisões recomendadas
Área
Decisão
Arquitetura
Server Component como entrada e Client Component para interação
Autenticação
Preservar JWT em sessionStorage inicialmente
Estado
Hooks locais por módulo
Requisições
Continuar utilizando apiFetch
Sincronização
Revalidação após operações bem-sucedidas
Concorrência
AbortController nas consultas
Permissões
Matriz centralizada com três papéis
Histórico
Integração com endpoints de interações
Formulários
Validação client-side alinhada ao backend
Não recomendo introduzir React Query, Redux ou Zustand apenas para essa funcionalidade. O estado local com hooks é suficiente para o cenário descrito.
2. Arquitetura Server Components vs Client Components
2.1. Por que utilizar page.tsx + clientes-client.tsx?
O Next.js App Router diferencia componentes executados no servidor e componentes executados no navegador.
O padrão atual do EnviePro é adequado:
Texto simples
app/
└── clientes/
    ├── page.tsx
    └── clientes-client.tsx
O page.tsx funciona como ponto de entrada da rota.
O clientes-client.tsx contém a interface interativa.
Essa separação é importante porque o projeto utiliza recursos exclusivos do navegador:
window.
sessionStorage.
Eventos personalizados.
Hooks React.
Interações com formulários.
Esses recursos não estão disponíveis durante a renderização de um Server Component.
2.2. Limitação do sessionStorage durante SSR
Atualmente, o token é armazenado em:
TypeScript
sessionStorage.getItem("enviepro_token")
O sessionStorage pertence ao navegador.
Portanto, um Server Component não consegue executar:
TypeScript
const token = sessionStorage.getItem("enviepro_token");
Isso não é permitido durante SSR.
Uma tentativa de acessar window ou sessionStorage no servidor pode gerar erro de execução.
A consequência arquitetural é que o servidor não consegue verificar diretamente a sessão armazenada dessa maneira.
Fluxo recomendado
page.tsx
Server Component · Entrada da rota
AuthProvider
Restauração da sessão no navegador
clientes-client.tsx
Loading · Error · Empty · Success
apiFetch
JWT · Bearer · Tratamento HTTP
Go API
Autenticação · Autorização · Clientes
2.3. Controle de estados sem flash de conteúdo
O AuthProvider já possui:
TypeScript
user
token
loading
O campo loading deve ser utilizado para impedir a renderização antecipada de informações protegidas.
Fluxo:
Estado
Comportamento
AuthProvider loading
Mostrar skeleton
Usuário autenticado
Renderizar a tela
Sem usuário
Redirecionar para login
Erro 401
Encerrar sessão e redirecionar
Erro 403
Manter sessão e informar falta de permissão
Exemplo conceitual:
TypeScript
"use client";

function ClientesClient() {
  const { user, loading } = useAuth();

  if (loading) {
    return <ClientesSkeleton />;
  }

  if (!user) {
    return null;
  }

  return <ClientesPageContent user={user} />;
}
O redirecionamento deve ser responsabilidade de um mecanismo central de proteção de rotas, ou de um componente compartilhado, e não repetido em todas as páginas.
Atenção: renderizar null não substitui o redirecionamento. É apenas uma proteção visual temporária.
Para evitar flash de conteúdo, a tela protegida não deve carregar a lista antes da conclusão da restauração da sessão.
3. Gerenciamento de estado e sincronização de dados
3.1. Organização recomendada
A tela de clientes terá diferentes responsabilidades:
Carregamento da listagem.
Aplicação de filtros.
Seleção do cliente.
Carregamento do histórico.
Criação e edição.
Atualização dos dados após operações.
Não recomendo concentrar tudo em um único componente com dezenas de estados independentes.
A organização sugerida:
Texto simples
app/
└── clientes/
    ├── page.tsx
    ├── clientes-client.tsx
    ├── [id]/
    │   └── page.tsx
    ├── components/
    │   ├── clientes-lista.tsx
    │   ├── cliente-formulario.tsx
    │   ├── cliente-detalhes.tsx
    │   ├── interacoes-lista.tsx
    │   └── interacao-formulario.tsx
    ├── hooks/
    │   ├── use-clientes.ts
    │   ├── use-cliente.ts
    │   └── use-interacoes.ts
    └── lib/
        ├── clientes-api.ts
        ├── interacoes-api.ts
        └── clientes-types.ts
Essa estrutura representa o destino desejado, não uma exigência de criar todos esses arquivos simultaneamente.
Se a edição e o detalhamento forem simples, também é possível manter tudo em /clientes, utilizando modal ou painel lateral. A rota /clientes/[id] é mais interessante quando o histórico e os detalhes precisam ocupar uma página própria.
Minha recomendação é utilizar /clientes/[id] para o detalhamento e manter a listagem em /clientes.
3.2. Separação entre estado de interface e estado de dados
Uma distinção importante:
Estado de interface:
Modal aberto.
Cliente selecionado.
Campo de busca.
Filtro selecionado.
Formulário em edição.
Mensagem de feedback.
Estado de dados:
Lista de clientes.
Detalhes do cliente.
Histórico de interações.
Resultado das operações da API.
Essa separação reduz efeitos colaterais e facilita a manutenção.
Exemplo de estrutura:
TypeScript
type EstadoRequisicao<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
};
Para a listagem:
TypeScript
const [clientes, setClientes] = useState<Cliente[]>([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);
O estado empty não precisa ser armazenado separadamente.
Ele pode ser derivado:
TypeScript
const vazio = !loading && !error && clientes.length === 0;
Isso evita estados contraditórios, como uma lista vazia com loading verdadeiro e mensagem de sucesso simultânea.
3.3. Custom hook para listagem
O use-clientes.ts deve concentrar o carregamento e a atualização da lista.
Responsabilidades:
Buscar clientes.
Expor loading e error.
Permitir revalidação.
Cancelar requisições anteriores.
Evitar que respostas antigas sobrescrevam dados recentes.
Exemplo:
TypeScript
function useClientes() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const carregar = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiFetch("/clientes", {
        cache: "no-store",
        signal,
      });

      if (!response.ok) {
        throw new Error("Não foi possível carregar os clientes.");
      }

      const data: unknown = await response.json();

      if (!Array.isArray(data) || !data.every(isCliente)) {
        throw new Error("Resposta inválida da API.");
      }

      setClientes(data);
    } catch (err) {
      if (signal?.aborted) return;

      setError(
        err instanceof Error
          ? err.message
          : "Falha ao carregar clientes."
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  return {
    clientes,
    loading,
    error,
    carregar,
  };
}
O exemplo pressupõe que o endpoint devolve um array diretamente. Caso a API utilize um envelope como { clientes: [...] }, o type guard e a extração precisam refletir o contrato real.
O hook deve ser conectado ao ciclo de vida do componente:
TypeScript
useEffect(() => {
  const controller = new AbortController();

  void carregar(controller.signal);

  return () => controller.abort();
}, [carregar]);
Por que utilizar AbortController?
Imagine esta sequência:
O usuário abre /clientes.
A aplicação solicita a lista.
O usuário altera o filtro rapidamente.
Uma segunda consulta começa.
A primeira resposta chega depois da segunda.
Sem controle de concorrência, a resposta antiga pode sobrescrever o estado mais recente.
O cancelamento das requisições anteriores evita esse tipo de problema.
Uma ressalva: AbortController cancela a requisição no cliente, mas não garante que o servidor interrompa imediatamente o processamento. Para operações de escrita, não se deve depender do cancelamento como mecanismo de rollback.
3.4. Type guards para respostas JSON
TypeScript não valida automaticamente os dados recebidos pela API.
O retorno de response.json() deve ser tratado como unknown.
Exemplo:
TypeScript
type Papel = "admin" | "vendedor" | "consulta";

type Cliente = {
  id: number;
  nome: string;
  empresa: string;
  email: string;
  telefone: string | null;
  status: "Ativo" | "Inativo";
  responsavel: string;
  ultimo_contato: string | null;
};
Type guard:
TypeScript
function isCliente(value: unknown): value is Cliente {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    typeof item.id === "number" &&
    typeof item.nome === "string" &&
    typeof item.empresa === "string" &&
    typeof item.email === "string" &&
    (typeof item.telefone === "string" ||
      item.telefone === null) &&
    (item.status === "Ativo" ||
      item.status === "Inativo") &&
    typeof item.responsavel === "string" &&
    (typeof item.ultimo_contato === "string" ||
      item.ultimo_contato === null)
  );
}
Esse exemplo precisa refletir exatamente os campos que o backend devolve. Se algum campo for opcional, a validação deve considerar essa possibilidade.
O mesmo princípio deve ser aplicado às respostas de interações.
3.5. Filtro de clientes sem contato há mais de 15 dias
O filtro deve considerar ultimo_contato e a data atual.
É importante definir o comportamento para clientes que nunca tiveram contato registrado.
Minha recomendação:
Data anterior a 15 dias: cliente atrasado.
Data igual ou posterior ao limite: cliente regular.
ultimo_contato === null: cliente sem contato registrado, exibido em uma categoria própria ou incluído no filtro de pendentes, conforme decisão de produto.
Exemplo:
TypeScript
function semContatoHaMaisDe15Dias(
  ultimoContato: string | null,
  agora = new Date()
): boolean {
  if (!ultimoContato) {
    return true;
  }

  const data = new Date(ultimoContato);

  if (Number.isNaN(data.getTime())) {
    return false;
  }

  const limite = new Date(agora);
  limite.setDate(limite.getDate() - 15);

  return data < limite;
}
A implementação deve considerar o formato real da API.
Se o backend fornecer apenas YYYY-MM-DD, a interpretação precisa ser feita de maneira consistente com o fuso horário utilizado pelo sistema. Não é recomendável converter datas comerciais sem horário para UTC indiscriminadamente.
Importante: a regra de 15 dias deve ser baseada em uma definição única. Não se deve usar uma regra no frontend e outra diferente no backend para gerar alertas ou relatórios.
3.6. Edição otimista ou revalidação?
Para o EnviePro, recomendo priorizar a revalidação após operações de escrita.
Exemplo:
Texto simples
Usuário salva cliente
       |
       v
PUT /clientes/:id
       |
       v
Backend confirma alteração
       |
       v
GET /clientes
       |
       v
Atualização da interface
A edição otimista pode ser interessante para alterações simples, como atualização de status, mas não é necessária para o formulário principal.
O principal risco da atualização otimista é apresentar uma alteração que o backend posteriormente rejeita.
Recomendação:
Operação
Estratégia
Criar cliente
POST + revalidar lista
Editar cliente
PUT + atualizar detalhes e lista
Registrar interação
POST + revalidar histórico e cliente
Alterar filtro
Filtrar localmente
Consultar histórico
GET com cancelamento
Para operações de escrita, desabilitar o botão durante o envio e impedir submissões duplicadas.
4. Integração com apiFetch e AuthProvider
4.1. Divergência do papel consulta
Este é o primeiro problema que precisa ser corrigido antes da nova funcionalidade.
Atualmente:
TypeScript
type Papel = "admin" | "vendedor";
Entretanto, o backend suporta:
Texto simples
admin
vendedor
consulta
O type guard isAuthUser rejeita o terceiro papel.
Consequentemente, mesmo que o login tenha sido bem-sucedido e o backend reconheça o usuário, o frontend poderá rejeitar a resposta de /auth/me.
O resultado é uma falha na restauração da sessão.
Correção recomendada
Arquivo:
frontend/app/contexts/auth-context.tsx
Atualizar o tipo:
TypeScript
type Papel = "admin" | "vendedor" | "consulta";
E ajustar o type guard:
TypeScript
function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const user = value as Record<string, unknown>;

  return (
    typeof user.id === "number" &&
    typeof user.nome === "string" &&
    (
      user.papel === "admin" ||
      user.papel === "vendedor" ||
      user.papel === "consulta"
    )
  );
}
Essa alteração deve acontecer antes de implementar os controles de acesso da tela.
4.2. Atualização da matriz de permissões
Arquivo:
frontend/app/components/permissoes.ts
O papel consulta deve ser reconhecido explicitamente.
Uma matriz recomendada:
Ação
Admin
Vendedor
Consulta
Visualizar clientes
Sim
Sim
Sim
Criar clientes
Sim
Sim
Não
Editar clientes
Sim
Sim
Não
Visualizar detalhes
Sim
Sim
Sim
Visualizar interações
Sim
Sim
Sim
Registrar interação
Sim
Sim
Não
Visualizar vendas
Sim
Sim
Sim
Gerenciar usuários
Sim
Não
Não
Essa tabela é uma proposta funcional. As permissões definitivas precisam coincidir com as regras efetivamente aplicadas pela API.
Uma implementação possível:
TypeScript
export type Papel = "admin" | "vendedor" | "consulta";

export type Acao =
  | "clientes.visualizar"
  | "clientes.criar"
  | "clientes.editar"
  | "interacoes.visualizar"
  | "interacoes.criar";

const permissoes: Record<Papel, Acao[]> = {
  admin: [
    "clientes.visualizar",
    "clientes.criar",
    "clientes.editar",
    "interacoes.visualizar",
    "interacoes.criar",
  ],

  vendedor: [
    "clientes.visualizar",
    "clientes.criar",
    "clientes.editar",
    "interacoes.visualizar",
    "interacoes.criar",
  ],

  consulta: [
    "clientes.visualizar",
    "interacoes.visualizar",
  ],
};

export function pode(
  papel: Papel,
  acao: Acao
): boolean {
  return permissoes[papel]?.includes(acao) ?? false;
}
O objetivo é substituir verificações espalhadas como:
TypeScript
user.papel !== "consulta"
por uma função de permissão centralizada.
Isso facilita futuras alterações no RBAC.
Atenção: essa matriz controla apenas a interface. O backend continua sendo a autoridade para autorizar POST, PUT e demais operações.
4.3. Tratamento do evento auth:unauthorized
O apiFetch já dispara:
TypeScript
window.dispatchEvent(
  new Event("auth:unauthorized")
);
em respostas 401 de requisições autenticadas.
O AuthProvider deve continuar responsável por limpar a sessão.
O comportamento esperado:
A API responde 401.
O evento é disparado.
O AuthProvider executa logout.
O token é removido do sessionStorage.
O usuário é removido do contexto.
A aplicação redireciona para /login.
Preservação da rota de retorno
O redirecionamento deve preservar a rota original.
Exemplo:
Texto simples
/clientes/12
Redirecionamento:
Texto simples
/login?next=%2Fclientes%2F12
Após um login bem-sucedido, o frontend pode retornar ao endereço original.
A implementação deve validar o parâmetro next para aceitar somente caminhos internos iniciados por /, evitando open redirects.
Exemplo conceitual:
TypeScript
function obterDestinoSeguro(next: string | null): string {
  if (
    next &&
    next.startsWith("/") &&
    !next.startsWith("//") &&
    !next.includes("\\")
  ) {
    return next;
  }

  return "/crm";
}
É importante evitar a duplicação do evento de redirecionamento em cada página.
Centralizar esse comportamento no contexto de autenticação ou em um componente global de proteção.
4.4. Tratamento do evento api:forbidden
O HTTP 403 tem significado diferente de 401.
Status
Significado
Comportamento
401
Sessão inválida ou expirada
Logout e login
403
Usuário autenticado sem permissão
Manter sessão
400
Requisição inválida
Exibir validação
500
Falha interna
Mensagem genérica
Sem resposta
Falha de rede
Informar indisponibilidade
Portanto, receber 403 não deve limpar o token nem executar logout.
O evento api:forbidden deve alimentar um mecanismo de feedback global, como toast ou banner.
Exemplo:
Texto simples
Você não tem permissão para realizar esta operação.
A mensagem pode ser acompanhada de uma ação contextual, como retornar à listagem.
Uma observação técnica: eventos globais são úteis para comunicação entre módulos, mas não devem substituir o tratamento local de operações. O formulário ainda precisa saber que a operação foi negada para encerrar seu estado de envio e manter os dados digitados.
4.5. Padronização de erros no apiFetch
Recomendo que a camada apiFetch mantenha a responsabilidade de:
Adicionar o JWT.
Tratar eventos globais de 401 e 403.
Encaminhar sinais de cancelamento.
Preservar o comportamento nativo de fetch.
Não recomendo que apiFetch converta automaticamente todas as respostas não-2xx em exceções, caso os componentes existentes dependam de verificar response.ok.
Uma alternativa é criar uma função auxiliar para interpretar respostas:
TypeScript
type ErroAPI = {
  status: number;
  mensagem: string;
};

async function interpretarErroAPI(
  response: Response
): Promise<ErroAPI> {
  const status = response.status;

  if (status === 400) {
    return {
      status,
      mensagem: "Verifique os dados informados.",
    };
  }

  if (status === 403) {
    return {
      status,
      mensagem: "Você não tem permissão para esta ação.",
    };
  }

  if (status >= 500) {
    return {
      status,
      mensagem: "Ocorreu um erro interno. Tente novamente.",
    };
  }

  return {
    status,
    mensagem: "Não foi possível concluir a operação.",
  };
}
Para mensagens específicas de validação, o frontend pode interpretar o formato padronizado de erro da API, sem assumir que toda mensagem recebida é confiável ou adequada para apresentação direta.
5. Detalhamento e histórico de interações
5.1. Organização da experiência
A página de detalhes deve reunir informações cadastrais e histórico comercial.
Proposta:
Detalhes do cliente
Ativo
Empresa Exemplo Ltda.
Cliente #12 · Responsável: Vendedor
Dados cadastrais
E-mail
contato@empresa.com
Telefone
Não informado
Empresa
Empresa Exemplo
Último contato
15/12/2026
Histórico de interações
3 registros
Ligação
15/12/2026 · 10:30
Acompanhamento da proposta comercial.
E-mail
12/12/2026 · 14:00
Envio de informações comerciais.
Reunião
10/12/2026 · 09:00
Apresentação da solução.
Representação ilustrativa da interface, não dados reais da API.
Componentes recomendados
Componente
Responsabilidade
ClienteDetalhes
Apresentar dados cadastrais
ClienteFormulario
Criar e editar clientes
InteracoesLista
Exibir histórico
InteracaoFormulario
Registrar interação
ClienteStatus
Exibir situação do contato
A visibilidade dos botões de edição e registro de interação deve respeitar pode().
5.2. Integração com os endpoints de interações
Considerando o contrato da API definido para a funcionalidade:
Texto simples
GET  /clientes/:id/interacoes
POST /clientes/:id/interacoes
O frontend deve possuir tipos próprios:
TypeScript
type TipoInteracao =
  | "ligacao"
  | "email"
  | "reuniao"
  | "whatsapp";

type Interacao = {
  id: number;
  cliente_id: number;
  tipo: TipoInteracao;
  descricao: string;
  ocorrido_em: string;
  criado_em: string;
};

type CriarInteracaoRequest = {
  tipo: TipoInteracao;
  descricao: string;
  ocorrido_em: string;
};
Esses tipos devem corresponder exatamente ao contrato efetivamente publicado pelo backend.
Fluxo de registro
Texto simples
Usuário abre detalhes do cliente
          |
          v
GET /clientes/:id/interacoes
          |
          v
Exibição do histórico
          |
          v
Usuário registra interação
          |
          v
POST /clientes/:id/interacoes
          |
          v
Backend confirma transação
          |
          v
Revalidar histórico e detalhes
          |
          v
Atualizar último contato na interface
A atualização de ultimo_contato deve vir do backend.
O frontend não deve tentar atualizar manualmente esse campo com base no horário do navegador, porque o servidor é responsável pela consistência da operação.
Estado de carregamento do histórico
O histórico deve ter estados independentes da listagem:
TypeScript
type EstadoInteracoes = {
  interacoes: Interacao[];
  loading: boolean;
  error: string | null;
};
Assim, uma falha ao carregar o histórico não precisa impedir que o usuário visualize os dados cadastrais.
5.3. Tratamento de histórico vazio
Quando não houver interações:
Texto simples
Nenhuma interação registrada.

Registre uma ligação, e-mail, reunião ou WhatsApp
para iniciar o histórico deste cliente.
Para usuários com permissão de criação, apresentar a ação de registrar interação.
Para usuários consulta, apresentar somente a informação de que não há registros.
6. Acessibilidade, UX e validação dos formulários
6.1. Formulário de criação e edição
O formulário deve reutilizar os mesmos campos para criação e edição.
Exemplo:
Campo
Obrigatório
Comportamento
Nome
Sim
Texto
Empresa
Sim
Texto
E-mail
Sim
Validação de formato
Telefone
Não
Campo opcional
Status
Sim
Ativo/Inativo
Responsável
Sim
Conforme regra do backend
Último contato
Não
Campo informativo, preferencialmente somente leitura
A obrigatoriedade deve acompanhar as regras reais de validação do backend.
Telefone opcional
O frontend deve aceitar:
Campo vazio.
Campo preenchido com telefone válido.
No envio, normalizar o valor vazio para null ou para a representação esperada pelo contrato da API.
Exemplo:
TypeScript
const payload = {
  ...form,
  telefone: form.telefone.trim() || null,
};
É importante não enviar undefined quando o backend espera explicitamente null.
6.2. Tratamento de ultimo_contato
Esse campo merece uma decisão específica.
Como o novo fluxo registra interações e atualiza automaticamente o último contato, a interface não deve permitir que o usuário altere esse valor livremente sem uma regra de negócio definida.
Recomendação:
Exibir o campo no detalhamento.
Não permitir edição manual no formulário comum.
Atualizar sua apresentação após registrar uma interação.
Permitir null quando nunca houve contato.
Preservar o valor recebido do backend.
Isso evita divergências entre o histórico de interações e o campo resumido do cliente.
Caso a edição manual seja necessária futuramente, deve existir uma operação explicitamente definida para isso.
6.3. Validação client-side
A validação no frontend melhora a experiência, mas não substitui a validação do backend.
Exemplo:
TypeScript
type ErrosFormulario = Partial<
  Record<
    "nome" | "empresa" | "email" | "telefone",
    string
  >
>;

function validarCliente(
  cliente: ClienteFormData
): ErrosFormulario {
  const erros: ErrosFormulario = {};

  if (!cliente.nome.trim()) {
    erros.nome = "Informe o nome do cliente.";
  }

  if (!cliente.empresa.trim()) {
    erros.empresa = "Informe a empresa.";
  }

  if (!cliente.email.trim()) {
    erros.email = "Informe o e-mail.";
  } else if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cliente.email)
  ) {
    erros.email = "Informe um e-mail válido.";
  }

  return erros;
}
A validação de telefone deve seguir a normalização adotada pelo backend. Evite impor um padrão de máscara que rejeite números internacionais válidos.
Também é importante respeitar os limites de tamanho definidos pelo servidor.
6.4. Prevenção de duplo submit
O formulário deve possuir estado de envio:
TypeScript
const [salvando, setSalvando] = useState(false);
Durante o envio:
Desabilitar o botão salvar.
Impedir submissões adicionais.
Exibir indicador de processamento.
Preservar os dados digitados em caso de falha.
Exemplo:
TypeScript
<button
  type="submit"
  disabled={salvando}
>
  {salvando ? "Salvando..." : "Salvar cliente"}
</button>
O controle deve estar no handler de submissão, não apenas no botão, pois o formulário também pode ser enviado por teclado.
Para operações em que uma repetição possa criar registros duplicados, considerar uma estratégia de idempotência no backend se houver necessidade operacional.
6.5. Acessibilidade
Recomendações essenciais:
Campos:
Utilizar label associado ao respectivo input.
Não depender exclusivamente de placeholder.
Exibir erros próximos ao campo.
Utilizar aria-invalid.
Associar a mensagem com aria-describedby.
Modais:
Permitir navegação por teclado.
Implementar gerenciamento de foco.
Devolver o foco ao elemento que abriu o modal.
Permitir fechamento por Escape quando apropriado.
Feedback:
Utilizar role="alert" para erros importantes.
Utilizar aria-live="polite" para mensagens de sucesso.
Não comunicar erros apenas por cores.
Manter contraste adequado.
Listagem:
Garantir cabeçalhos de tabela acessíveis.
Permitir navegação por teclado.
Identificar visualmente clientes atrasados e também apresentar um texto explicativo.
Exemplo de identificação:
Texto simples
Último contato há 22 dias
Isso é melhor do que depender apenas de uma linha vermelha.
6.6. Matriz de feedback para o usuário
Situação
Mensagem recomendada
Ação
HTTP 400
Verifique os dados informados.
Preservar formulário
HTTP 401
Sua sessão expirou. Entre novamente.
Logout
HTTP 403
Você não tem permissão para esta ação.
Manter sessão
HTTP 404
Cliente não encontrado.
Atualizar navegação
HTTP 409
Já existe um registro com esses dados.
Corrigir conflito
HTTP 500
Não foi possível concluir a operação.
Permitir nova tentativa
Falha de rede
Não foi possível conectar ao servidor.
Permitir nova tentativa
Sucesso
Cliente salvo com sucesso.
Atualizar dados
Uma regra importante: falhas de rede não devem limpar o formulário nem encerrar a sessão.
7. Plano de implementação incremental
Considerando a estrutura atual do EnviePro, recomendo dividir o trabalho em cinco etapas.
A ordem é importante: primeiro corrigir a compatibilidade de autenticação, depois implementar os recursos de clientes.
Etapa 1 — Compatibilidade de autenticação e RBAC
Prioridade máxima
Incluir consulta no tipo Papel.
Atualizar isAuthUser.
Atualizar permissoes.ts.
Definir permissões de consulta, criação e edição.
Revisar redirecionamento 401.
Garantir que 403 não encerre a sessão.
Etapa 2 — Organização da listagem
Revisar clientes-client.tsx.
Organizar estados de loading, error e empty.
Implementar filtro de 15 dias.
Tratar clientes sem último contato.
Implementar cancelamento de consultas.
Validar respostas JSON.
Etapa 3 — Detalhamento e edição
Criar /clientes/[id].
Implementar carregamento dos dados.
Reutilizar formulário de criação e edição.
Aplicar permissões por ação.
Implementar validação e feedback.
Revalidar dados após salvar.
Etapa 4 — Histórico de interações
Integrar GET de interações.
Exibir histórico cronológico.
Implementar formulário de interação.
Integrar POST de interações.
Atualizar automaticamente o último contato na interface.
Tratar erros e carregamento independentemente dos dados cadastrais.
Etapa 5 — Qualidade e acessibilidade
Testar os três papéis.
Testar erros 400, 401 e 403.
Testar falhas de rede.
Testar submissões duplicadas.
Testar navegação por teclado.
Verificar ausência de flash de conteúdo protegido.
8. Matriz de testes de aceitação
Cenário
Resultado esperado
Admin acessa clientes
Visualiza, cria e edita
Vendedor acessa clientes
Conforme permissões comerciais
Consulta acessa clientes
Visualiza sem editar
Consulta tenta criar cliente
Operação negada
Sessão válida é restaurada
Interface carregada
Papel consulta é restaurado
Sessão aceita
JWT expirado
Logout e redirecionamento
API retorna 403
Sessão preservada
API retorna 400
Erros apresentados
Servidor indisponível
Feedback de rede
Cliente sem contato há 20 dias
Identificado como atrasado
Cliente sem contato registrado
Identificado conforme regra definida
Histórico vazio
Estado empty
Interação registrada
Histórico atualizado
Interação registrada
Último contato atualizado
Formulário enviado duas vezes
Apenas uma submissão em andamento
Também recomendo testar a navegação direta para /clientes/12, sem passar previamente pela listagem.
9. Decisões arquiteturais finais
Estas são as decisões que eu adotaria para orientar a implementação:
Decisão
Recomendação
Server Components
Manter como entrada das rotas
Client Components
Concentrar interações e estado
Autenticação
Preservar sessionStorage nesta etapa
Estado global
Manter AuthProvider
Estado de clientes
Custom hooks locais
Requisições
Preservar apiFetch
Concorrência
AbortController nas consultas
Tipagem
Type guards para JSON
RBAC
Admin, vendedor e consulta
Formulários
Componentes reutilizáveis
Histórico
Módulo independente
Atualização do último contato
Responsabilidade do backend
Gerenciamento de estado externo
Não introduzir por enquanto
10. Parecer técnico
A evolução deve preservar a arquitetura atual do frontend, evitando uma reestruturação ampla.
Existem dois pontos que considero especialmente importantes:
Primeiro: corrigir o papel consulta antes de desenvolver novas funcionalidades.
Caso contrário, o frontend continuará rejeitando sessões que o backend considera válidas. Isso pode comprometer toda a experiência de autenticação.
Segundo: separar o histórico de interações do formulário cadastral.
O cadastro do cliente e seu histórico comercial são informações relacionadas, mas possuem ciclos de carregamento, permissões e operações diferentes.
Essa separação facilita a manutenção e evita que uma falha no histórico impeça o acesso aos dados cadastrais.
Arquitetura frontend recomendada
Next.js + hooks locais + apiFetch + RBAC centralizado
Manter a stack existente, adicionar a compatibilidade com consulta e evoluir o módulo Clientes por etapas, com componentes reutilizáveis e integração consistente com a API.
Próximo passo recomendado: auditoria antes da implementação
Para seguir o fluxo de Vibe Coding com segurança, eu faria uma auditoria pontual dos seguintes arquivos:
app/contexts/auth-context.tsx
app/components/permissoes.ts
app/lib/api.ts
app/clientes/page.tsx
app/clientes/clientes-client.tsx
app/login/page.tsx
O objetivo seria identificar exatamente quais alterações são necessárias, quais comportamentos já estão implementados e quais contratos precisam ser preservados.
Minha recomendação de execução: começar exclusivamente pela correção de consulta em auth-context.tsx e permissoes.ts. Validar essa etapa antes de avançar para a listagem e o histórico. Isso reduz o risco de misturar uma correção estrutural de autenticação com uma nova funcionalidade comercial.
