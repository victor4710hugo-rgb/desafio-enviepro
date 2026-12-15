
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  consumePendingTopbarNew,
  TOPBAR_NEW_EVENT,
  useTopbarSearch,
} from "../components/topbar-events";
import { apiFetch } from "../lib/api";

const SEM_VALOR = "(Sem informação)";

type Cliente = {
  id: number;
  nome: string;
  empresa: string;
  email: string;
  telefone: string | null;
  status: string;
  responsavel: string;
  ultimo_contato: string | null;
};

type FormularioCliente = {
  nome: string;
  empresa: string;
  email: string;
  telefone: string;
  status: string;
  responsavel: string;
  ultimo_contato: string;
};

type StatusVisibilidade = "todos" | "Ativo" | "Inativo";

type Ordenacao =
  | "nome-az"
  | "nome-za"
  | "recente-antigo"
  | "antigo-recente";

type ChaveFiltro =
  | "cliente"
  | "contato"
  | "responsavel"
  | "status"
  | "data";

type Filtros = Record<ChaveFiltro, string[]>;

const filtrosVazios: Filtros = {
  cliente: [],
  contato: [],
  responsavel: [],
  status: [],
  data: [],
};

const formularioVazio: FormularioCliente = {
  nome: "",
  empresa: "",
  email: "",
  telefone: "",
  status: "Ativo",
  responsavel: "",
  ultimo_contato: new Date().toISOString().slice(0, 10),
};

function normalizarValor(valor: string | null | undefined) {
  return valor?.trim() || SEM_VALOR;
}

function ehCliente(valor: unknown): valor is Cliente {
  if (typeof valor !== "object" || valor === null) return false;

  const cliente = valor as Record<string, unknown>;
  return (
    typeof cliente.id === "number" &&
    Number.isInteger(cliente.id) &&
    cliente.id > 0 &&
    typeof cliente.nome === "string" &&
    typeof cliente.empresa === "string" &&
    typeof cliente.email === "string" &&
    (typeof cliente.telefone === "string" || cliente.telefone === null) &&
    typeof cliente.status === "string" &&
    typeof cliente.responsavel === "string" &&
    (typeof cliente.ultimo_contato === "string" ||
      cliente.ultimo_contato === null)
  );
}

function obterMensagemErro(status: number, fallback: string) {
  if (status === 401) return "Sua sessão expirou. Entre novamente para continuar.";
  if (status === 403) return "Você não tem permissão para realizar esta operação.";
  if (status === 404) return "Cliente não encontrado. Atualize a lista e tente novamente.";
  return fallback;
}

async function erroDaResposta(resposta: Response, fallback: string) {
  const mensagemPadrao = obterMensagemErro(resposta.status, fallback);

  if ([401, 403, 404].includes(resposta.status)) {
    return new Error(mensagemPadrao);
  }

  try {
    const corpo: unknown = await resposta.json();
    if (
      typeof corpo === "object" &&
      corpo !== null &&
      "erro" in corpo &&
      typeof corpo.erro === "string"
    ) {
      return new Error(corpo.erro);
    }
  } catch {
    return new Error(mensagemPadrao);
  }

  return new Error(mensagemPadrao);
}

function mensagemDoErro(error: unknown, fallback: string) {
  if (error instanceof TypeError) {
    return "Não foi possível conectar à API. Verifique a conexão e tente novamente.";
  }
  return error instanceof Error ? error.message : fallback;
}

function criarPayloadCliente(formulario: FormularioCliente) {
  return {
    nome: formulario.nome.trim(),
    empresa: formulario.empresa.trim(),
    email: formulario.email.trim(),
    telefone: formulario.telefone.trim() || null,
    status: formulario.status,
    responsavel: formulario.responsavel.trim(),
    ultimo_contato: formulario.ultimo_contato.trim() || null,
  };
}

async function lerClienteDaResposta(resposta: Response): Promise<Cliente> {
  const dados: unknown = await resposta.json();
  if (!ehCliente(dados)) {
    throw new Error("A API retornou dados inválidos para o cliente.");
  }
  return dados;
}

async function buscarClientes(): Promise<Cliente[]> {
  const resposta = await apiFetch("/clientes", {
    cache: "no-store",
  });

  if (!resposta.ok) {
    throw await erroDaResposta(
      resposta,
      "Não foi possível carregar os clientes.",
    );
  }

  const dados: unknown = await resposta.json();
  if (!Array.isArray(dados) || !dados.every(ehCliente)) {
    throw new Error("A API retornou uma lista de clientes inválida.");
  }
  return dados;
}

function formatarData(data: string | null) {
  if (!data || data === SEM_VALOR) return "—";

  const dataLocal = new Date(`${data.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(dataLocal.getTime())) return data;

  return dataLocal.toLocaleDateString("pt-BR");
}

// COMPONENTE DE FILTRO NO ESTILO EXCEL
type FiltroDropdownProps = {
  titulo: string;
  valores: string[];
  selecionados: string[];
  onChange: (valores: string[]) => void;
  formatarOpcao?: (valor: string) => string;
  aberto: boolean;
  onToggle: () => void;
  onFechar: () => void;
};

function FiltroDropdown({
  titulo,
  valores,
  selecionados,
  onChange,
  formatarOpcao,
  aberto,
  onToggle,
  onFechar,
}: FiltroDropdownProps) {
  const [pesquisa, setPesquisa] = useState("");
  const referencia = useRef<HTMLDivElement>(null);

  // Fecha o filtro quando o usuário clica fora dele.
  useEffect(() => {
    if (!aberto) return;

    function verificarCliqueFora(event: MouseEvent) {
      if (
        referencia.current &&
        !referencia.current.contains(event.target as Node)
      ) {
        onFechar();
      }
    }

    document.addEventListener("mousedown", verificarCliqueFora);

    return () => {
      document.removeEventListener("mousedown", verificarCliqueFora);
    };
  }, [aberto, onFechar]);

  const opcoesVisiveis = valores.filter((valor) =>
    valor.toLowerCase().includes(pesquisa.toLowerCase().trim())
  );

  function alternarOpcao(valor: string) {
    if (selecionados.includes(valor)) {
      onChange(selecionados.filter((item) => item !== valor));
    } else {
      onChange([...selecionados, valor]);
    }
  }

  return (
    <div ref={referencia} className="relative inline-block">
      <button
        type="button"
        onClick={onToggle}
        title={`Filtrar ${titulo}`}
        aria-label={`Filtrar ${titulo}`}
        aria-expanded={aberto}
        className={`inline-flex items-center justify-center rounded-md p-1 transition ${
          selecionados.length > 0
            ? "bg-surface-strong text-accent"
            : "text-fg-subtle hover:bg-surface-strong hover:text-accent-hover"
        }`}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 5h16l-6.5 7.5v5l-3 1.5v-6.5L4 5z" />
        </svg>

        {selecionados.length > 0 && (
          <span className="ml-1 text-[10px] font-bold">
            {selecionados.length}
          </span>
        )}
      </button>

      {aberto && (
        <div className="absolute left-0 top-full z-50 mt-2 w-64 rounded-xl border border-line bg-field p-3 shadow-2xl">
          <div className="mb-3">
            <p className="text-sm font-semibold text-fg">
              Filtrar: {titulo}
            </p>

            <p className="mt-1 text-xs text-fg-muted">
              Selecione os valores que deseja visualizar.
            </p>
          </div>

          <input
            type="text"
            value={pesquisa}
            onChange={(e) => setPesquisa(e.target.value)}
            placeholder="Pesquisar valores..."
            className="mb-3 w-full rounded-lg border border-line bg-field px-3 py-2 text-xs text-fg outline-none placeholder:text-fg-subtle focus:border-accent"
          />

          <div className="mb-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onChange(valores)}
              className="text-xs text-accent hover:text-accent-hover"
            >
              Selecionar todos
            </button>

            <button
              type="button"
              onClick={() => onChange([])}
              className="text-xs text-fg-muted hover:text-fg"
            >
              Limpar filtro
            </button>
          </div>

          <div className="max-h-52 space-y-1 overflow-y-auto border-t border-line pt-2">
            {opcoesVisiveis.length === 0 && (
              <p className="py-3 text-center text-xs text-fg-subtle">
                Nenhum valor encontrado.
              </p>
            )}

            {opcoesVisiveis.map((valor) => (
              <label
                key={valor}
                className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-xs text-fg-muted transition hover:bg-row-hover"
              >
                <input
                  type="checkbox"
                  checked={selecionados.includes(valor)}
                  onChange={() => alternarOpcao(valor)}
                  className="h-3.5 w-3.5 accent-accent"
                />

                <span className="break-all">
                  {formatarOpcao
                    ? formatarOpcao(valor)
                    : valor}
                </span>
              </label>
            ))}
          </div>

          <div className="mt-3 border-t border-line pt-3">
            <p className="text-[11px] text-fg-subtle">
              {selecionados.length === 0
                ? "Todos os valores estão sendo exibidos."
                : `${selecionados.length} valor(es) selecionado(s).`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ClientesPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [erroOperacao, setErroOperacao] = useState("");
  const [busca, setBusca] = useState("");
  const buscaRef = useRef<HTMLInputElement>(null);
  const [statusVisibilidade, setStatusVisibilidade] =
    useState<StatusVisibilidade>("todos");
  useTopbarSearch(buscaRef);

  const [ordenacao, setOrdenacao] =
    useState<Ordenacao>("nome-az");

  const [filtros, setFiltros] =
    useState<Filtros>(filtrosVazios);

  // Controla qual filtro está aberto.
  // Apenas um pode ficar aberto por vez.
  const [filtroAberto, setFiltroAberto] =
    useState<ChaveFiltro | null>(null);

  const [modalAberto, setModalAberto] = useState(false);
  const [clienteEditando, setClienteEditando] =
    useState<number | null>(null);

  const [formulario, setFormulario] =
    useState<FormularioCliente>(formularioVazio);

  const [clienteExcluindo, setClienteExcluindo] =
    useState<Cliente | null>(null);

  const [mensagem, setMensagem] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [alterandoStatusId, setAlterandoStatusId] = useState<number | null>(
    null,
  );
  const [conflitoExclusao, setConflitoExclusao] = useState(false);
  const operacaoEmAndamento =
    salvando || excluindo || alterandoStatusId !== null;

  const carregarClientes = useCallback(async () => {
    try {
      setClientes(await buscarClientes());
    } catch (error) {
      setErro(mensagemDoErro(error, "Erro ao carregar os clientes."));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    let cancelado = false;

    async function carregarInicialmente() {
      try {
        const dados = await buscarClientes();
        if (!cancelado) setClientes(dados);
      } catch (error) {
        if (!cancelado) {
          setErro(mensagemDoErro(error, "Erro ao carregar os clientes."));
        }
      } finally {
        if (!cancelado) setCarregando(false);
      }
    }

    void carregarInicialmente();
    return () => {
      cancelado = true;
    };
  }, []);

  function atualizarFiltro(
    chave: ChaveFiltro,
    valores: string[]
  ) {
    setFiltros((atuais) => ({
      ...atuais,
      [chave]: valores,
    }));
  }

  function limparTodosFiltros() {
    setFiltros(filtrosVazios);
    setBusca("");
    setStatusVisibilidade("todos");
    setFiltroAberto(null);
  }

  const valoresFiltro = useMemo(() => {
    const unicos = (valores: (string | null | undefined)[]) =>
      [...new Set(valores.map(normalizarValor))].sort(
        (a, b) => a.localeCompare(b, "pt-BR")
      );

    return {
      cliente: unicos(
        clientes.flatMap((c) => [c.nome, c.empresa])
      ),
      contato: unicos(
        clientes.flatMap((c) => [c.email, c.telefone])
      ),
      responsavel: unicos(clientes.map((c) => c.responsavel)),
      status: unicos(clientes.map((c) => c.status)),
      data: unicos(clientes.map((c) => c.ultimo_contato)),
    };
  }, [clientes]);

  const clientesFiltrados = useMemo(() => {
    const termo = busca.toLowerCase().trim();

    let resultado = clientes.filter((cliente) => {
      if (
        statusVisibilidade !== "todos" &&
        cliente.status !== statusVisibilidade
      ) {
        return false;
      }

      // PESQUISA GERAL
      const correspondeBusca = [
        cliente.nome,
        cliente.empresa,
        cliente.email,
        cliente.telefone,
        cliente.status,
        cliente.responsavel,
      ]
        .filter((campo): campo is string => Boolean(campo))
        .some((campo) => campo.toLowerCase().includes(termo));

      if (!correspondeBusca) return false;

      // FILTRO CLIENTE
      if (filtros.cliente.length > 0) {
        const valoresCliente = [
          normalizarValor(cliente.nome),
          normalizarValor(cliente.empresa),
        ];

        if (
          !filtros.cliente.some((valor) =>
            valoresCliente.includes(valor)
          )
        ) {
          return false;
        }
      }

      // FILTRO CONTATO
      if (filtros.contato.length > 0) {
        const valoresContato = [
          normalizarValor(cliente.email),
          normalizarValor(cliente.telefone),
        ];

        if (
          !filtros.contato.some((valor) =>
            valoresContato.includes(valor)
          )
        ) {
          return false;
        }
      }

      // FILTRO RESPONSÁVEL
      if (
        filtros.responsavel.length > 0 &&
        !filtros.responsavel.includes(
          normalizarValor(cliente.responsavel)
        )
      ) {
        return false;
      }

      // FILTRO STATUS
      if (
        filtros.status.length > 0 &&
        !filtros.status.includes(normalizarValor(cliente.status))
      ) {
        return false;
      }

      // FILTRO DATA
      if (
        filtros.data.length > 0 &&
        !filtros.data.includes(
          normalizarValor(cliente.ultimo_contato)
        )
      ) {
        return false;
      }

      return true;
    });

    // ORDENAÇÃO
    resultado = [...resultado].sort((a, b) => {
      if (ordenacao === "nome-az") {
        return a.nome.localeCompare(b.nome, "pt-BR");
      }

      if (ordenacao === "nome-za") {
        return b.nome.localeCompare(a.nome, "pt-BR");
      }

      const dataA = a.ultimo_contato ?? "";
      const dataB = b.ultimo_contato ?? "";

      if (ordenacao === "recente-antigo") {
        return dataB.localeCompare(dataA);
      }

      return dataA.localeCompare(dataB);
    });

    return resultado;
  }, [clientes, busca, ordenacao, filtros, statusVisibilidade]);

  function statusEstilo(status: string) {
    const valor = status?.toLowerCase() || "";

    if (valor.includes("inativo")) {
      return "bg-rose-bg text-rose border-rose/25";
    }

    if (valor.includes("ativo")) {
      return "bg-sage-bg text-sage border-sage/25";
    }

    return "bg-field text-accent border-line";
  }

  const abrirNovoCliente = useCallback(() => {
    setErroOperacao("");
    setClienteEditando(null);
    setFormulario({
      ...formularioVazio,
      ultimo_contato: new Date().toISOString().slice(0, 10),
    });
    setModalAberto(true);
  }, []);

  useEffect(() => {
    const abrirPelaTopbar = (event: Event) => {
      if (event instanceof CustomEvent && event.detail === "cliente:criar") {
        abrirNovoCliente();
      }
    };

    window.addEventListener(TOPBAR_NEW_EVENT, abrirPelaTopbar);
    const timer = consumePendingTopbarNew("cliente:criar")
      ? window.setTimeout(abrirNovoCliente, 0)
      : undefined;

    return () => {
      window.removeEventListener(TOPBAR_NEW_EVENT, abrirPelaTopbar);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [abrirNovoCliente]);

  function abrirEdicao(cliente: Cliente) {
    setErroOperacao("");
    setClienteEditando(cliente.id);

    setFormulario({
      nome: cliente.nome,
      empresa: cliente.empresa,
      email: cliente.email,
      telefone: cliente.telefone ?? "",
      status: cliente.status,
      responsavel: cliente.responsavel,
      ultimo_contato: cliente.ultimo_contato ?? "",
    });

    setModalAberto(true);
  }

  function atualizarCampo(
    campo: keyof FormularioCliente,
    valor: string
  ) {
    setFormulario((atual) => ({
      ...atual,
      [campo]: valor,
    }));
  }

  function mostrarMensagemSucesso(texto: string) {
    setMensagem(texto);
    window.setTimeout(() => setMensagem(""), 3500);
  }

  async function salvarCliente(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (operacaoEmAndamento) return;

    setSalvando(true);
    setErroOperacao("");
    const clienteEditandoId = clienteEditando;
    const payload = criarPayloadCliente(formulario);

    try {
      const resposta = await apiFetch(
        clienteEditandoId === null
          ? "/clientes"
          : `/clientes/${clienteEditandoId}`,
        {
          method: clienteEditandoId === null ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      if (!resposta.ok) {
        throw await erroDaResposta(
          resposta,
          clienteEditandoId === null
            ? "Não foi possível cadastrar o cliente."
            : "Não foi possível atualizar o cliente.",
        );
      }

      const clienteSalvo = await lerClienteDaResposta(resposta);
      if (
        clienteEditandoId !== null &&
        clienteSalvo.id !== clienteEditandoId
      ) {
        throw new Error("A API retornou um cliente diferente do solicitado.");
      }

      setClientes((atuais) =>
        clienteEditandoId === null
          ? [...atuais, clienteSalvo]
          : atuais.map((cliente) =>
              cliente.id === clienteEditandoId ? clienteSalvo : cliente,
            ),
      );
      setModalAberto(false);
      setClienteEditando(null);
      setFormulario(formularioVazio);
      setFiltroAberto(null);
      mostrarMensagemSucesso(
        clienteEditandoId === null
          ? "Cliente cadastrado com sucesso!"
          : "Cliente atualizado com sucesso!",
      );
    } catch (error) {
      setErroOperacao(
        mensagemDoErro(
          error,
          clienteEditandoId === null
            ? "Erro ao cadastrar o cliente."
            : "Erro ao atualizar o cliente.",
        ),
      );
    } finally {
      setSalvando(false);
    }
  }

  async function excluirCliente() {
    if (!clienteExcluindo || operacaoEmAndamento) return;

    const cliente = clienteExcluindo;
    setExcluindo(true);
    setErroOperacao("");
    setConflitoExclusao(false);

    try {
      const resposta = await apiFetch(`/clientes/${cliente.id}`, {
        method: "DELETE",
      });

      if (resposta.status === 409) {
        setConflitoExclusao(true);
        setErroOperacao(
          "Este cliente possui vendas ou oportunidades vinculadas. Não pode ser excluído; você pode inativá-lo para preservar os vínculos.",
        );
        return;
      }
      if (!resposta.ok) {
        throw await erroDaResposta(
          resposta,
          "Não foi possível excluir o cliente.",
        );
      }

      setClientes((atuais) =>
        atuais.filter((item) => item.id !== cliente.id),
      );
      setClienteExcluindo(null);
      mostrarMensagemSucesso("Cliente excluído com sucesso!");
    } catch (error) {
      setErroOperacao(
        mensagemDoErro(error, "Erro ao excluir o cliente."),
      );
    } finally {
      setExcluindo(false);
    }
  }

  async function alterarStatusCliente(
    cliente: Cliente,
    status: "Ativo" | "Inativo",
  ) {
    if (operacaoEmAndamento) return;

    setAlterandoStatusId(cliente.id);
    setErroOperacao("");
    try {
      const resposta = await apiFetch(`/clientes/${cliente.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: cliente.nome,
          empresa: cliente.empresa,
          email: cliente.email,
          telefone: cliente.telefone,
          status,
          responsavel: cliente.responsavel,
          ultimo_contato: cliente.ultimo_contato,
        }),
      });

      if (!resposta.ok) {
        throw await erroDaResposta(
          resposta,
          status === "Inativo"
            ? "Não foi possível inativar o cliente."
            : "Não foi possível reativar o cliente.",
        );
      }

      const clienteAtualizado = await lerClienteDaResposta(resposta);
      if (clienteAtualizado.id !== cliente.id || clienteAtualizado.status !== status) {
        throw new Error("A API não confirmou a alteração de status solicitada.");
      }

      setClientes((atuais) =>
        atuais.map((item) =>
          item.id === cliente.id ? clienteAtualizado : item,
        ),
      );
      if (clienteExcluindo?.id === cliente.id) {
        setClienteExcluindo(null);
        setConflitoExclusao(false);
      }
      mostrarMensagemSucesso(
        status === "Inativo"
          ? "Cliente inativado com sucesso!"
          : "Cliente reativado com sucesso!",
      );
    } catch (error) {
      setErroOperacao(
        mensagemDoErro(
          error,
          status === "Inativo"
            ? "Erro ao inativar o cliente."
            : "Erro ao reativar o cliente.",
        ),
      );
    } finally {
      setAlterandoStatusId(null);
    }
  }

  const quantidadeFiltrosAtivos =
    Object.values(filtros).filter((valores) => valores.length > 0)
      .length + (statusVisibilidade === "todos" ? 0 : 1);

  return (
    <main className="space-y-8">
      {/* CABEÇALHO */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="mb-2 text-sm text-accent">
            LeehCRM / Clientes
          </p>

          <h1 className="text-3xl font-semibold text-fg">
            Clientes
          </h1>

          <p className="mt-2 text-sm text-fg-muted">
            Consulte, cadastre e acompanhe sua base de clientes.
          </p>
        </div>

        <button
          disabled={operacaoEmAndamento}
          onClick={abrirNovoCliente}
          className="flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-accent-ink shadow-lg transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="text-lg">+</span>
          Novo cliente
        </button>
      </div>

      {/* INDICADORES */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-card rounded-2xl border border-line p-5">
          <p className="text-sm text-fg-muted">Total de clientes</p>
          <p className="mt-2 text-3xl font-semibold text-fg">
            {clientes.length.toString().padStart(2, "0")}
          </p>
        </div>

        <div className="glass-card rounded-2xl border border-line p-5">
          <p className="text-sm text-fg-muted">Clientes ativos</p>
          <p className="mt-2 text-3xl font-semibold text-sage">
            {
              clientes.filter((c) =>
                c.status.toLowerCase().includes("ativo") &&
                !c.status.toLowerCase().includes("inativo")
              ).length
            }
          </p>
        </div>

        <div className="glass-card rounded-2xl border border-line p-5">
          <p className="text-sm text-fg-muted">Clientes inativos</p>
          <p className="mt-2 text-3xl font-semibold text-rose">
            {
              clientes.filter((c) =>
                c.status.toLowerCase().includes("inativo")
              ).length
            }
          </p>
        </div>
      </div>

      {/* MENSAGEM DE SUCESSO */}
      {mensagem && (
        <div className="rounded-xl border border-sage/25 bg-sage-bg px-5 py-3 text-sm text-sage">
          {mensagem}
        </div>
      )}

      {/* TABELA */}
      <section className="glass-card rounded-2xl border border-line p-5">
        <div className="mb-5 flex flex-col gap-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-fg">
                Base de clientes
              </h2>

              <p className="mt-1 text-sm text-fg-muted">
                {clientesFiltrados.length} de {clientes.length} cliente(s)
                exibido(s)
              </p>
            </div>

            {(quantidadeFiltrosAtivos > 0 || busca) && (
              <button
                type="button"
                onClick={limparTodosFiltros}
                className="self-start rounded-lg border border-line bg-field px-3 py-2 text-xs text-accent transition hover:bg-surface-strong sm:self-auto"
              >
                Limpar todos os filtros
              </button>
            )}
          </div>

          <div className="flex flex-col gap-3 lg:flex-row">
            <input
              ref={buscaRef}
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Pesquisar por nome, empresa ou e-mail..."
              className="min-w-0 flex-1 rounded-xl border border-line bg-field px-4 py-3 text-sm text-fg outline-none transition placeholder:text-fg-subtle focus:border-accent"
            />

            <select
              aria-label="Filtrar clientes por status"
              value={statusVisibilidade}
              onChange={(e) =>
                setStatusVisibilidade(e.target.value as StatusVisibilidade)
              }
              className="rounded-xl border border-line bg-field px-4 py-3 text-sm text-fg outline-none focus:border-accent"
            >
              <option value="todos">Todos os status</option>
              <option value="Ativo">Somente ativos</option>
              <option value="Inativo">Somente inativos</option>
            </select>

            <select
              value={ordenacao}
              onChange={(e) =>
                setOrdenacao(e.target.value as Ordenacao)
              }
              className="rounded-xl border border-line bg-field px-4 py-3 text-sm text-fg outline-none focus:border-accent"
            >
              <option value="nome-az">Nome: A–Z</option>
              <option value="nome-za">Nome: Z–A</option>
              <option value="recente-antigo">
                Mais recente – mais antigo
              </option>
              <option value="antigo-recente">
                Mais antigo – mais recente
              </option>
            </select>
          </div>
        </div>

        {carregando && (
          <div className="py-12 text-center text-fg-muted">
            Carregando clientes...
          </div>
        )}

        {!carregando && erro && (
          <div className="rounded-xl border border-rose/25 bg-rose-bg p-5 text-sm text-rose">
            {erro}
            <button
              onClick={() => {
                setErro("");
                setCarregando(true);
                void carregarClientes();
              }}
              className="ml-2 underline"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {erroOperacao && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose/25 bg-rose-bg p-4 text-sm text-rose"
          >
            {erroOperacao}
          </div>
        )}

        {!carregando && !erro && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-fg-muted">
                  <th className="px-4 py-3 font-medium">
                    <div className="flex items-center gap-2">
                      <span>Cliente</span>
                      <FiltroDropdown
                        titulo="Cliente"
                        valores={valoresFiltro.cliente}
                        selecionados={filtros.cliente}
                        onChange={(v) => atualizarFiltro("cliente", v)}
                        aberto={filtroAberto === "cliente"}
                        onToggle={() =>
                          setFiltroAberto((atual) =>
                            atual === "cliente" ? null : "cliente"
                          )
                        }
                        onFechar={() => setFiltroAberto(null)}
                      />
                    </div>
                  </th>

                  <th className="px-4 py-3 font-medium">
                    <div className="flex items-center gap-2">
                      <span>Contato</span>
                      <FiltroDropdown
                        titulo="Contato"
                        valores={valoresFiltro.contato}
                        selecionados={filtros.contato}
                        onChange={(v) => atualizarFiltro("contato", v)}
                        aberto={filtroAberto === "contato"}
                        onToggle={() =>
                          setFiltroAberto((atual) =>
                            atual === "contato" ? null : "contato"
                          )
                        }
                        onFechar={() => setFiltroAberto(null)}
                      />
                    </div>
                  </th>

                  <th className="px-4 py-3 font-medium">
                    <div className="flex items-center gap-2">
                      <span>Responsável</span>
                      <FiltroDropdown
                        titulo="Responsável"
                        valores={valoresFiltro.responsavel}
                        selecionados={filtros.responsavel}
                        onChange={(v) => atualizarFiltro("responsavel", v)}
                        aberto={filtroAberto === "responsavel"}
                        onToggle={() =>
                          setFiltroAberto((atual) =>
                            atual === "responsavel" ? null : "responsavel"
                          )
                        }
                        onFechar={() => setFiltroAberto(null)}
                      />
                    </div>
                  </th>

                  <th className="px-4 py-3 font-medium">
                    <div className="flex items-center gap-2">
                      <span>Status</span>
                      <FiltroDropdown
                        titulo="Status"
                        valores={valoresFiltro.status}
                        selecionados={filtros.status}
                        onChange={(v) => atualizarFiltro("status", v)}
                        aberto={filtroAberto === "status"}
                        onToggle={() =>
                          setFiltroAberto((atual) =>
                            atual === "status" ? null : "status"
                          )
                        }
                        onFechar={() => setFiltroAberto(null)}
                      />
                    </div>
                  </th>

                  <th className="px-4 py-3 font-medium">
                    <div className="flex items-center gap-2">
                      <span>Último contato</span>
                      <FiltroDropdown
                        titulo="Último contato"
                        valores={valoresFiltro.data}
                        selecionados={filtros.data}
                        onChange={(v) => atualizarFiltro("data", v)}
                        formatarOpcao={formatarData}
                        aberto={filtroAberto === "data"}
                        onToggle={() =>
                          setFiltroAberto((atual) =>
                            atual === "data" ? null : "data"
                          )
                        }
                        onFechar={() => setFiltroAberto(null)}
                      />
                    </div>
                  </th>

                  <th className="px-4 py-4 text-right font-medium">
                    Ações
                  </th>
                </tr>
              </thead>

              <tbody>
                {clientesFiltrados.map((cliente) => (
                  <tr
                    key={cliente.id}
                    className="border-b border-line transition hover:bg-row-hover"
                  >
                    <td className="px-4 py-4">
                      <p className="font-medium text-fg">
                        {cliente.nome}
                      </p>

                      <p className="mt-1 text-xs text-fg-subtle">
                        {cliente.empresa || "Empresa não informada"}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <p className="text-sm text-fg-muted">
                        {cliente.email || "—"}
                      </p>

                      <p className="mt-1 text-xs text-fg-subtle">
                        {cliente.telefone || "—"}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-sm text-fg-muted">
                      {cliente.responsavel || "—"}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${statusEstilo(cliente.status)}`}
                      >
                        {cliente.status || "Não informado"}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-sm text-fg-muted">
                      {formatarData(cliente.ultimo_contato)}
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          disabled={operacaoEmAndamento}
                          onClick={() => abrirEdicao(cliente)}
                          title="Editar cliente"
                          className="rounded-lg border border-line bg-field px-3 py-2 text-xs text-accent transition hover:bg-surface-strong disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Editar
                        </button>

                        <button
                          disabled={operacaoEmAndamento}
                          onClick={() => {
                            setErroOperacao("");
                            setConflitoExclusao(false);
                            setClienteExcluindo(cliente);
                          }}
                          title="Excluir cliente"
                          className="rounded-lg border border-rose/25 bg-rose-bg px-3 py-2 text-xs text-rose transition hover:bg-rose-bg disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Excluir
                        </button>

                        <button
                          disabled={operacaoEmAndamento}
                          onClick={() =>
                            void alterarStatusCliente(
                              cliente,
                              cliente.status === "Inativo" ? "Ativo" : "Inativo",
                            )
                          }
                          title={
                            cliente.status === "Inativo"
                              ? "Reativar cliente"
                              : "Inativar cliente"
                          }
                          className="rounded-lg border border-line bg-field px-3 py-2 text-xs text-fg-muted transition hover:bg-surface-strong disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {alterandoStatusId === cliente.id
                            ? "Salvando..."
                            : cliente.status === "Inativo"
                              ? "Reativar"
                              : "Inativar"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {clientesFiltrados.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center text-sm text-fg-muted"
                    >
                      Nenhum cliente encontrado com os filtros selecionados.

                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={limparTodosFiltros}
                          className="text-accent underline hover:text-accent-hover"
                        >
                          Limpar filtros
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* MODAL DE CADASTRO E EDIÇÃO */}
      {modalAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-scrim p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !salvando) {
              setModalAberto(false);
              setErroOperacao("");
            }
          }}
        >
          <div className="my-auto w-full max-w-2xl rounded-2xl border border-line bg-modal p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-fg">
                  {clienteEditando !== null
                    ? "Editar cliente"
                    : "Novo cliente"}
                </h2>

                <p className="mt-1 text-sm text-fg-muted">
                  Preencha as informações do cliente.
                </p>
              </div>

              <button
                disabled={salvando}
                onClick={() => {
                  setModalAberto(false);
                  setErroOperacao("");
                }}
                className="rounded-lg px-3 py-2 text-fg-muted transition hover:bg-surface-strong hover:text-fg"
                aria-label="Fechar formulário"
              >
                ✕
              </button>
            </div>

            {erroOperacao && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-rose/25 bg-rose-bg p-4 text-sm text-rose"
              >
                {erroOperacao}
              </div>
            )}

            <form onSubmit={salvarCliente} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm text-fg-muted">
                    Nome completo *
                  </label>

                  <input
                    required
                    value={formulario.nome}
                    onChange={(e) =>
                      atualizarCampo("nome", e.target.value)
                    }
                    placeholder="Nome do cliente"
                    className="w-full rounded-xl border border-line bg-field px-4 py-3 text-sm text-fg outline-none placeholder:text-fg-subtle focus:border-accent"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-fg-muted">
                    Empresa *
                  </label>

                  <input
                    required
                    value={formulario.empresa}
                    onChange={(e) =>
                      atualizarCampo("empresa", e.target.value)
                    }
                    placeholder="Nome da empresa"
                    className="w-full rounded-xl border border-line bg-field px-4 py-3 text-sm text-fg outline-none placeholder:text-fg-subtle focus:border-accent"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-fg-muted">
                    E-mail *
                  </label>

                  <input
                    type="email"
                    required
                    value={formulario.email}
                    onChange={(e) =>
                      atualizarCampo("email", e.target.value)
                    }
                    placeholder="email@empresa.com"
                    className="w-full rounded-xl border border-line bg-field px-4 py-3 text-sm text-fg outline-none placeholder:text-fg-subtle focus:border-accent"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-fg-muted">
                    Telefone
                  </label>

                  <input
                    value={formulario.telefone}
                    onChange={(e) =>
                      atualizarCampo("telefone", e.target.value)
                    }
                    placeholder="(00) 00000-0000"
                    className="w-full rounded-xl border border-line bg-field px-4 py-3 text-sm text-fg outline-none placeholder:text-fg-subtle focus:border-accent"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-fg-muted">
                    Responsável *
                  </label>

                  <input
                    required
                    value={formulario.responsavel}
                    onChange={(e) =>
                      atualizarCampo("responsavel", e.target.value)
                    }
                    placeholder="Responsável pelo cliente"
                    className="w-full rounded-xl border border-line bg-field px-4 py-3 text-sm text-fg outline-none placeholder:text-fg-subtle focus:border-accent"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-fg-muted">
                    Status
                  </label>

                  <select
                    value={formulario.status}
                    onChange={(e) =>
                      atualizarCampo("status", e.target.value)
                    }
                    className="w-full rounded-xl border border-line bg-field px-4 py-3 text-sm text-fg outline-none focus:border-accent"
                  >
                    <option value="Ativo">Ativo</option>
                    <option value="Inativo">Inativo</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-fg-muted">
                    Último contato
                  </label>

                  <input
                    type="date"
                    value={formulario.ultimo_contato}
                    onChange={(e) =>
                      atualizarCampo("ultimo_contato", e.target.value)
                    }
                    className="w-full rounded-xl border border-line bg-field px-4 py-3 text-sm text-fg outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={salvando}
                  onClick={() => {
                    setModalAberto(false);
                    setErroOperacao("");
                  }}
                  className="rounded-xl border border-line px-5 py-3 text-sm text-fg-muted transition hover:bg-row-hover"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={salvando || operacaoEmAndamento}
                  className="rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-accent-ink transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {salvando
                    ? clienteEditando !== null
                      ? "Salvando alterações..."
                      : "Cadastrando..."
                    : clienteEditando !== null
                      ? "Salvar alterações"
                      : "Cadastrar cliente"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO */}
      {clienteExcluindo && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-scrim p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-rose/25 bg-modal p-6 shadow-2xl">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-bg text-xl text-rose">
              !
            </div>

            <h2 className="text-xl font-semibold text-fg">
              Excluir cliente?
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-fg-muted">
              Tem certeza de que deseja excluir{" "}
              <strong className="text-fg">
                {clienteExcluindo.nome}
              </strong>
              ? A exclusão é permanente. Clientes com vendas ou oportunidades
              vinculadas devem ser inativados.
            </p>

            {erroOperacao && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose/25 bg-rose-bg p-4 text-sm text-rose"
              >
                {erroOperacao}
              </div>
            )}

            {conflitoExclusao && clienteExcluindo.status !== "Inativo" && (
              <button
                type="button"
                disabled={alterandoStatusId === clienteExcluindo.id}
                onClick={() =>
                  void alterarStatusCliente(clienteExcluindo, "Inativo")
                }
                className="mt-4 w-full rounded-xl border border-line bg-field px-5 py-3 text-sm font-semibold text-fg-muted transition hover:bg-surface-strong disabled:cursor-not-allowed disabled:opacity-60"
              >
                {alterandoStatusId === clienteExcluindo.id
                  ? "Inativando cliente..."
                  : "Inativar cliente e preservar vínculos"}
              </button>
            )}
            {conflitoExclusao && clienteExcluindo.status === "Inativo" && (
              <p className="mt-4 rounded-xl border border-line bg-field p-4 text-sm text-fg-muted">
                Este cliente já está inativo; os vínculos existentes foram
                preservados.
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                disabled={operacaoEmAndamento}
                onClick={() => {
                  setClienteExcluindo(null);
                  setConflitoExclusao(false);
                  setErroOperacao("");
                }}
                className="rounded-xl border border-line px-5 py-3 text-sm text-fg-muted transition hover:bg-row-hover"
              >
                Cancelar
              </button>

              <button
                disabled={operacaoEmAndamento}
                onClick={excluirCliente}
                className="rounded-xl bg-rose px-5 py-3 text-sm font-semibold text-accent-ink transition hover:brightness-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {excluindo ? "Excluindo..." : "Sim, excluir"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
