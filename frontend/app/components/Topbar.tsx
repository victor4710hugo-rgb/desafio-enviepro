"use client";

// app/components/Topbar.tsx
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "../contexts/auth-context";
import { pode, podeAcessarRota, type Acao } from "./permissoes";
import "./topbar.css";

export type Aba = { id: string; rotulo: string };
export type Notificacao = {
  id: string;
  titulo: string;
  detalhe: string;
  tipo: "atencao" | "ok";
};

type Props = {
  leading?: ReactNode;
  trailing?: ReactNode;
  secao?: string;
  titulo: string;
  abas?: Aba[];
  abaAtiva?: string;
  onAba?: (id: string) => void;
  onBuscar?: () => void;
  notificacoes?: Notificacao[];
  onNovo?: (acao: Acao) => void;
};

const ITENS_NOVO: { acao: Acao; rotulo: string }[] = [
  { acao: "cliente:criar", rotulo: "Novo cliente" },
  { acao: "usuario:criar", rotulo: "Novo usuário" },
];

function useMenu() {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAberto(false);
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);

  return { aberto, setAberto, ref };
}

function iniciais(nome: string) {
  const p = nome.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

export default function Topbar({
  leading,
  trailing,
  secao = "CRM",
  titulo,
  abas,
  abaAtiva,
  onAba,
  onBuscar,
  notificacoes = [],
  onNovo,
}: Props) {
  const { user, logout } = useAuth();
  const usuario = user
    ? { nome: user.nome, papel: user.papel }
    : null;
  const papel = usuario?.papel;

  const novo = useMenu();
  const avisos = useMenu();
  const conta = useMenu();
  const [vistas, setVistas] = useState(false);
  const [saudacao, setSaudacao] = useState("Olá");

  // A saudação depende da hora do navegador; calcula só no cliente.
  useEffect(() => {
    const h = new Date().getHours();
    setSaudacao(h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite");
  }, []);

  useEffect(() => {
    if (!onBuscar) return;

    const buscarComAtalho = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onBuscar();
      }
    };

    document.addEventListener("keydown", buscarComAtalho);
    return () => document.removeEventListener("keydown", buscarComAtalho);
  }, [onBuscar]);

  const itensNovo = ITENS_NOVO.filter((i) => pode(papel, i.acao));
  const pendentes = vistas ? 0 : notificacoes.length;

  return (
    <header className="tb-topbar glass">
      {leading}

      <nav className="tb-titulo" aria-label="Você está em">
        <span>{secao}</span>
        <i>/</i>
        <strong>{titulo}</strong>
      </nav>

      {abas && abas.length > 0 && (
        <div className="tb-abas" role="tablist">
          {abas.map((a) => (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={abaAtiva === a.id}
              onClick={() => onAba?.(a.id)}
            >
              {a.rotulo}
            </button>
          ))}
        </div>
      )}

      <div className="tb-acoes">
        {onBuscar && (
          <button
            type="button"
            className="btn btn-sm tb-busca"
            onClick={onBuscar}
            aria-label="Buscar"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
            <span>Buscar</span>
            <kbd>Ctrl K</kbd>
          </button>
        )}

        <div className="tb-wrap" ref={avisos.ref}>
          <button
            type="button"
            className="btn btn-sm tb-icone"
            aria-label="Notificações"
            aria-haspopup="menu"
            aria-expanded={avisos.aberto}
            onClick={() => {
              avisos.setAberto(!avisos.aberto);
              setVistas(true);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4" />
            </svg>
            {pendentes > 0 && (
              <span className="tb-badge" aria-label={`${pendentes} novas`}>
                {pendentes}
              </span>
            )}
          </button>
          {avisos.aberto && (
            <div className="tb-menu" role="menu">
              <div className="tb-cab">
                <strong>Notificações</strong>
              </div>
              {notificacoes.length === 0 && (
                <div className="tb-cab">
                  <small>Nenhuma notificação por enquanto.</small>
                </div>
              )}
              {notificacoes.map((n) => (
                <div key={n.id} className="tb-item" role="menuitem">
                  <span className={`tb-ponto ${n.tipo === "ok" ? "ok" : ""}`} />
                  <span>
                    {n.titulo}
                    <small>{n.detalhe}</small>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {itensNovo.length > 0 && (
          <div className="tb-wrap" ref={novo.ref}>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              aria-haspopup="menu"
              aria-expanded={novo.aberto}
              onClick={() => novo.setAberto(!novo.aberto)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span className="tb-novo-txt">Novo</span>
            </button>
            {novo.aberto && (
              <div className="tb-menu tb-menu-sm" role="menu">
                {itensNovo.map((i) => (
                  <button
                    key={i.acao}
                    type="button"
                    role="menuitem"
                    className="tb-item"
                    onClick={() => {
                      novo.setAberto(false);
                      onNovo?.(i.acao);
                    }}
                  >
                    {i.rotulo}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {usuario && (
          <div className="tb-wrap" ref={conta.ref}>
            <button
              type="button"
              className="btn tb-usuario"
              aria-haspopup="menu"
              aria-expanded={conta.aberto}
              onClick={() => conta.setAberto(!conta.aberto)}
            >
              <span className="avatar" aria-hidden="true">
                {iniciais(usuario.nome)}
              </span>
              <span className="tb-usuario-info">
                <span className="tb-nome">{usuario.nome}</span>
                <span className="tb-papel">
                  {usuario.papel === "admin" ? "Administrador" : "Vendedor"}
                </span>
              </span>
            </button>
            {conta.aberto && (
              <div className="tb-menu" role="menu">
                <div className="tb-cab">
                  <div>
                    <strong>{saudacao}</strong>
                  </div>
                  <span className="chip chip-mauve">{usuario.papel}</span>
                </div>
                {podeAcessarRota(papel, "/configuracoes") && (
                  <Link
                    href="/configuracoes"
                    role="menuitem"
                    className="tb-item"
                    onClick={() => conta.setAberto(false)}
                  >
                    Configurações
                  </Link>
                )}
                <hr />
                <button
                  type="button"
                  role="menuitem"
                  className="tb-item"
                  onClick={() => logout()}
                >
                  Sair
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {trailing}
    </header>
  );
}
