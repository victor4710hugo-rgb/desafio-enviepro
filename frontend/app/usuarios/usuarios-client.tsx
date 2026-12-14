"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  consumePendingTopbarNew,
  TOPBAR_NEW_EVENT,
  useTopbarSearch,
} from "../components/topbar-events";
import { apiFetch } from "../lib/api";

type Papel = "admin" | "vendedor";

type Usuario = {
  id: number;
  nome: string;
  email: string;
  papel: Papel;
  criado_em: string;
};

type FormularioUsuario = {
  nome: string;
  email: string;
  senha: string;
  papel: Papel;
};

const formularioVazio: FormularioUsuario = {
  nome: "",
  email: "",
  senha: "",
  papel: "vendedor",
};

function formatarData(data: string) {
  if (!data) return "—";

  const parteData = data.slice(0, 10);
  const partes = parteData.split("-");

  if (partes.length !== 3) return data;

  const dataLocal = new Date(
    Number(partes[0]),
    Number(partes[1]) - 1,
    Number(partes[2]),
  );

  if (Number.isNaN(dataLocal.getTime())) return data;

  return dataLocal.toLocaleDateString("pt-BR");
}

async function mensagemErroResposta(resposta: Response) {
  let mensagemBackend = "";

  try {
    const corpo: unknown = await resposta.json();
    if (
      typeof corpo === "object" &&
      corpo !== null &&
      "erro" in corpo &&
      typeof corpo.erro === "string"
    ) {
      mensagemBackend = corpo.erro;
    }
  } catch {
    mensagemBackend = "";
  }

  if (mensagemBackend) {
    if (resposta.status === 403) {
      return `Acesso negado: ${mensagemBackend}`;
    }
    if (resposta.status === 404) {
      return `Usuário não encontrado: ${mensagemBackend}`;
    }
    if (resposta.status === 409) {
      return `Conflito: ${mensagemBackend}`;
    }
    return mensagemBackend;
  }

  if (resposta.status === 403) {
    return "Acesso negado para esta operação.";
  }
  if (resposta.status === 404) {
    return "Usuário não encontrado.";
  }
  if (resposta.status === 409) {
    return "Conflito ao processar o usuário.";
  }
  return `Não foi possível processar a solicitação (HTTP ${resposta.status}).`;
}

export default function UsuariosPage({
  embedded = false,
}: {
  embedded?: boolean;
} = {}) {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [busca, setBusca] = useState("");
  const buscaRef = useRef<HTMLInputElement>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [modalAberto, setModalAberto] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState<number | null>(null);
  const [usuarioExcluindo, setUsuarioExcluindo] = useState<Usuario | null>(null);
  const [formulario, setFormulario] =
    useState<FormularioUsuario>(formularioVazio);
  const [salvando, setSalvando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  useTopbarSearch(buscaRef);

  const carregarUsuarios = useCallback(async () => {
    try {
      setErro("");
      setCarregando(true);

      const resposta = await apiFetch("/usuarios", {
        cache: "no-store",
      });

      if (!resposta.ok) {
        throw new Error(await mensagemErroResposta(resposta));
      }

      const dados: unknown = await resposta.json();
      if (!Array.isArray(dados)) {
        throw new Error("Resposta inválida ao carregar usuários.");
      }

      setUsuarios(dados as Usuario[]);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os usuários.",
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    const temporizador = window.setTimeout(() => {
      void carregarUsuarios();
    }, 0);

    return () => window.clearTimeout(temporizador);
  }, [carregarUsuarios]);

  useEffect(() => {
    if (!sucesso) return;

    const temporizador = window.setTimeout(() => setSucesso(""), 4000);
    return () => window.clearTimeout(temporizador);
  }, [sucesso]);

  const usuariosFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    if (!termo) return usuarios;

    return usuarios.filter((usuario) =>
      [usuario.nome, usuario.email].some((campo) =>
        String(campo || "")
          .toLocaleLowerCase("pt-BR")
          .includes(termo),
      ),
    );
  }, [usuarios, busca]);

  const abrirNovoUsuario = useCallback(() => {
    setUsuarioEditando(null);
    setFormulario(formularioVazio);
    setErro("");
    setModalAberto(true);
  }, []);

  useEffect(() => {
    const abrirPelaTopbar = (event: Event) => {
      if (event instanceof CustomEvent && event.detail === "usuario:criar") {
        abrirNovoUsuario();
      }
    };

    window.addEventListener(TOPBAR_NEW_EVENT, abrirPelaTopbar);
    const timer = consumePendingTopbarNew("usuario:criar")
      ? window.setTimeout(abrirNovoUsuario, 0)
      : undefined;

    return () => {
      window.removeEventListener(TOPBAR_NEW_EVENT, abrirPelaTopbar);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [abrirNovoUsuario]);

  function abrirEdicao(usuario: Usuario) {
    setUsuarioEditando(usuario.id);
    setFormulario({
      nome: usuario.nome,
      email: usuario.email,
      senha: "",
      papel: usuario.papel,
    });
    setErro("");
    setModalAberto(true);
  }

  function fecharModal() {
    if (salvando) return;
    setModalAberto(false);
    setUsuarioEditando(null);
    setFormulario(formularioVazio);
  }

  function atualizarCampo(
    campo: keyof FormularioUsuario,
    valor: string,
  ) {
    setFormulario((atual) => ({
      ...atual,
      [campo]: campo === "papel" ? (valor as Papel) : valor,
    }));
  }

  async function salvarUsuario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");
    setSucesso("");
    setSalvando(true);

    try {
      const criando = usuarioEditando === null;
      const corpo:
        | {
            nome: string;
            email: string;
            senha: string;
            papel: Papel;
          }
        | {
            nome: string;
            email: string;
            senha?: string;
            papel: Papel;
          } = criando
        ? {
            nome: formulario.nome,
            email: formulario.email,
            senha: formulario.senha,
            papel: formulario.papel,
          }
        : {
            nome: formulario.nome,
            email: formulario.email,
            papel: formulario.papel,
            ...(formulario.senha
              ? { senha: formulario.senha }
              : {}),
          };

      const resposta = await apiFetch(
        criando ? "/usuarios" : `/usuarios/${usuarioEditando}`,
        {
          method: criando ? "POST" : "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(corpo),
        },
      );

      if (!resposta.ok) {
        throw new Error(await mensagemErroResposta(resposta));
      }

      const usuarioRetornado: unknown = await resposta.json();
      if (
        typeof usuarioRetornado !== "object" ||
        usuarioRetornado === null
      ) {
        throw new Error("Resposta inválida ao salvar usuário.");
      }

      setModalAberto(false);
      setUsuarioEditando(null);
      setFormulario(formularioVazio);
      setSucesso(
        criando
          ? "Usuário cadastrado com sucesso!"
          : "Usuário atualizado com sucesso!",
      );
      await carregarUsuarios();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar o usuário.",
      );
    } finally {
      setSalvando(false);
    }
  }

  async function excluirUsuario() {
    if (!usuarioExcluindo) return;

    setErro("");
    setSucesso("");
    setExcluindo(true);

    try {
      const resposta = await apiFetch(`/usuarios/${usuarioExcluindo.id}`, {
        method: "DELETE",
      });

      if (!resposta.ok) {
        throw new Error(await mensagemErroResposta(resposta));
      }

      setUsuarioExcluindo(null);
      setSucesso("Usuário excluído com sucesso!");
      await carregarUsuarios();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível excluir o usuário.",
      );
    } finally {
      setExcluindo(false);
    }
  }

  const Container = embedded ? "section" : "main";

  return (
    <Container
      className={embedded ? "space-y-5" : "space-y-8"}
      aria-labelledby="titulo-usuarios"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="mb-2 text-sm text-accent">
            {embedded
              ? "Configurações / Usuários e permissões"
              : "LeehCRM / Usuários"}
          </p>
          <h1 id="titulo-usuarios" className="text-3xl font-semibold text-fg">
            {embedded ? "Usuários e permissões" : "Usuários"}
          </h1>
          <p className="mt-2 text-sm text-fg-muted">
            Gerencie os acessos e papéis dos usuários do CRM.
          </p>
        </div>

        <button
          type="button"
          onClick={abrirNovoUsuario}
          className="flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-accent-ink shadow-lg transition hover:bg-accent-hover"
        >
          <span className="text-lg">+</span>
          Novo usuário
        </button>
      </div>

      {sucesso && (
        <div
          role="status"
          className="rounded-xl border border-sage/25 bg-sage-bg px-5 py-3 text-sm text-sage"
        >
          {sucesso}
        </div>
      )}

      {erro && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose/25 bg-rose-bg p-5 text-sm text-rose sm:flex-row sm:items-center sm:justify-between"
        >
          <p>{erro}</p>
          <button
            type="button"
            onClick={() => void carregarUsuarios()}
            className="self-start rounded-lg border border-rose/25 px-3 py-2 text-xs text-rose transition hover:bg-rose-bg sm:self-auto"
          >
            Tentar novamente
          </button>
        </div>
      )}

      <section className="glass-card rounded-2xl border border-line p-5">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-fg">
              Base de usuários
            </h2>
            <p className="mt-1 text-sm text-fg-muted">
              {usuariosFiltrados.length} de {usuarios.length} usuário(s)
              exibido(s)
            </p>
          </div>

          <input
            ref={buscaRef}
            type="search"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Pesquisar por nome ou e-mail..."
            className="w-full rounded-xl border border-line bg-field px-4 py-3 text-sm text-fg outline-none transition placeholder:text-fg-subtle focus:border-accent sm:max-w-sm"
          />
        </div>

        {carregando ? (
          <div
            role="status"
            className="py-12 text-center text-sm text-fg-muted"
          >
            Carregando usuários...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-fg-muted">
                  <th className="px-4 py-3 font-medium">Nome</th>
                  <th className="px-4 py-3 font-medium">E-mail</th>
                  <th className="px-4 py-3 font-medium">Papel</th>
                  <th className="px-4 py-3 font-medium">Criação</th>
                  <th className="px-4 py-3 text-right font-medium">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {usuariosFiltrados.map((usuario) => (
                  <tr
                    key={usuario.id}
                    className="border-b border-line transition hover:bg-row-hover"
                  >
                    <td className="px-4 py-4">
                      <p className="font-medium text-fg">{usuario.nome}</p>
                    </td>
                    <td className="px-4 py-4 text-sm text-fg-muted">
                      {usuario.email}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${
                          usuario.papel === "admin"
                            ? "border-mauve/25 bg-mauve-bg text-mauve"
                            : "border-sage/25 bg-sage-bg text-sage"
                        }`}
                      >
                        {usuario.papel === "admin" ? "Administrador" : "Vendedor"}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-fg-muted">
                      {formatarData(usuario.criado_em)}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => abrirEdicao(usuario)}
                          className="rounded-lg border border-line bg-field px-3 py-2 text-xs text-accent transition hover:bg-surface-strong"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => setUsuarioExcluindo(usuario)}
                          className="rounded-lg border border-rose/25 bg-rose-bg px-3 py-2 text-xs text-rose transition hover:bg-rose-bg"
                        >
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {usuariosFiltrados.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-12 text-center text-sm text-fg-muted"
                    >
                      {usuarios.length === 0
                        ? "Nenhum usuário cadastrado."
                        : "Nenhum usuário encontrado para esta pesquisa."}
                      {usuarios.length > 0 && busca && (
                        <button
                          type="button"
                          onClick={() => setBusca("")}
                          className="ml-2 text-accent underline underline-offset-4"
                        >
                          Limpar pesquisa
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-scrim p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) fecharModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-usuario"
            className="my-auto w-full max-w-2xl rounded-2xl border border-line bg-modal p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2
                  id="titulo-modal-usuario"
                  className="text-xl font-semibold text-fg"
                >
                  {usuarioEditando !== null
                    ? "Editar usuário"
                    : "Novo usuário"}
                </h2>
                <p className="mt-1 text-sm text-fg-muted">
                  Informe os dados de acesso do usuário.
                </p>
              </div>
              <button
                type="button"
                onClick={fecharModal}
                disabled={salvando}
                aria-label="Fechar formulário"
                className="rounded-lg px-3 py-2 text-fg-muted transition hover:bg-surface-strong hover:text-fg disabled:opacity-50"
              >
                ✕
              </button>
            </div>

            <form onSubmit={salvarUsuario} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm text-fg-muted">
                    Nome completo *
                  </label>
                  <input
                    required
                    value={formulario.nome}
                    onChange={(event) =>
                      atualizarCampo("nome", event.target.value)
                    }
                    placeholder="Nome do usuário"
                    className="w-full rounded-xl border border-line bg-field px-4 py-3 text-sm text-fg outline-none placeholder:text-fg-subtle focus:border-accent"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm text-fg-muted">
                    E-mail *
                  </label>
                  <input
                    required
                    type="email"
                    value={formulario.email}
                    onChange={(event) =>
                      atualizarCampo("email", event.target.value)
                    }
                    placeholder="usuario@empresa.com"
                    className="w-full rounded-xl border border-line bg-field px-4 py-3 text-sm text-fg outline-none placeholder:text-fg-subtle focus:border-accent"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-fg-muted">
                    Papel *
                  </label>
                  <select
                    required
                    value={formulario.papel}
                    onChange={(event) =>
                      atualizarCampo("papel", event.target.value)
                    }
                    className="w-full rounded-xl border border-line bg-field px-4 py-3 text-sm text-fg outline-none focus:border-accent"
                  >
                    <option value="admin">Administrador</option>
                    <option value="vendedor">Vendedor</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-fg-muted">
                    Senha {usuarioEditando === null ? "*" : ""}
                  </label>
                  <input
                    required={usuarioEditando === null}
                    type="password"
                    value={formulario.senha}
                    onChange={(event) =>
                      atualizarCampo("senha", event.target.value)
                    }
                    placeholder={
                      usuarioEditando === null
                        ? "Informe uma senha"
                        : "Preencha apenas para alterar"
                    }
                    className="w-full rounded-xl border border-line bg-field px-4 py-3 text-sm text-fg outline-none placeholder:text-fg-subtle focus:border-accent"
                  />
                </div>
              </div>

              {usuarioEditando !== null && (
                <p className="text-xs text-fg-muted">
                  Deixe a senha em branco para mantê-la inalterada.
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={fecharModal}
                  disabled={salvando}
                  className="rounded-xl border border-line px-5 py-3 text-sm text-fg-muted transition hover:bg-row-hover disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-accent-ink transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {salvando
                    ? "Salvando..."
                    : usuarioEditando !== null
                      ? "Salvar alterações"
                      : "Cadastrar usuário"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {usuarioExcluindo && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-scrim p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-excluir-usuario"
            className="w-full max-w-md rounded-2xl border border-rose/25 bg-modal p-6 shadow-2xl"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-bg text-xl text-rose">
              !
            </div>
            <h2
              id="titulo-excluir-usuario"
              className="text-xl font-semibold text-fg"
            >
              Excluir usuário?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-fg-muted">
              Tem certeza de que deseja excluir{" "}
              <strong className="text-fg">{usuarioExcluindo.nome}</strong>?
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setUsuarioExcluindo(null)}
                disabled={excluindo}
                className="rounded-xl border border-line px-5 py-3 text-sm text-fg-muted transition hover:bg-row-hover disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void excluirUsuario()}
                disabled={excluindo}
                className="rounded-xl bg-rose px-5 py-3 text-sm font-semibold text-accent-ink transition hover:brightness-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {excluindo ? "Excluindo..." : "Sim, excluir"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Container>
  );
}
