
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "../contexts/auth-context";
import { API_FORBIDDEN_EVENT } from "../lib/api";

const navigation = [
  { label: "Início", href: "/", icon: "dashboard" },
  { label: "CRM", href: "/crm", icon: "users" },
  { label: "Clientes", href: "/clientes", icon: "clients" },
  { label: "Funil", href: "/funil", icon: "funnel" },
  { label: "Vendas", href: "/vendas", icon: "sales" },
];

function Icon({ name }: { name: string }) {
  const common = {
    width: 19,
    height: 19,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "dashboard":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );

    case "users":
    case "clients":
      return (
        <svg {...common}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="10" cy="7" r="4" />
          <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );

    case "funnel":
      return (
        <svg {...common}>
          <path d="M3 4h18l-7 8v6l-4 2v-8L3 4Z" />
        </svg>
      );

    case "sales":
      return (
        <svg {...common}>
          <path d="M3 3v18h18" />
          <path d="m7 14 4-4 4 3 6-7" />
          <path d="M17 6h4v4" />
        </svg>
      );

    case "settings":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path
            d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z"
            transform="translate(-1 -1)"
          />
        </svg>
      );

    case "menu":
      return (
        <svg {...common}>
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      );

    case "logout":
      return (
        <svg {...common}>
          <path d="M10 17l5-5-5-5M15 12H3" />
          <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
        </svg>
      );

    case "spark":
      return (
        <svg {...common}>
          <path d="M12 3c0 4.97-4.03 9-9 9 4.97 0 9 4.03 9 9 0-4.97 4.03-9 9-9-4.97 0-9-4.03-9-9z" />
        </svg>
      );

    case "sun":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );

    case "moon":
      return (
        <svg {...common}>
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      );

    case "collapse":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M9 3v18M15 9l-3 3 3 3" />
        </svg>
      );

    case "expand":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M9 3v18M12 9l3 3-3 3" />
        </svg>
      );

    default:
      return null;
  }
}

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const navigationItems =
    user?.papel === "admin"
      ? [...navigation, { label: "Usuários", href: "/usuarios", icon: "users" }]
      : navigation;

  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [tema, setTema] = useState<"light" | "dark">("light");

  // Lê o tema salvo (ou a preferência do sistema) depois da montagem.
  useEffect(() => {
    const temporizador = window.setTimeout(() => {
      let salvo: string | null = null;
      try {
        salvo = window.localStorage.getItem("tema");
      } catch {
        salvo = null;
      }
      const inicial =
        salvo === "dark" || salvo === "light"
          ? salvo
          : window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light";
      document.documentElement.dataset.theme = inicial;
      setTema(inicial);
    }, 0);

    return () => window.clearTimeout(temporizador);
  }, []);

  function alternarTema() {
    const proximo = tema === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = proximo;
    try {
      window.localStorage.setItem("tema", proximo);
    } catch {
      // Sem armazenamento disponível: o tema vale apenas nesta sessão.
    }
    setTema(proximo);
  }

  useEffect(() => {
    if (loading || pathname === "/login") {
      return;
    }

    if (!user) {
      router.replace("/login");
    } else if (pathname === "/") {
      router.replace("/crm");
    }
  }, [loading, pathname, router, user]);

  useEffect(() => {
    const handleForbidden = () => setForbidden(true);

    window.addEventListener(API_FORBIDDEN_EVENT, handleForbidden);
    return () => {
      window.removeEventListener(API_FORBIDDEN_EVENT, handleForbidden);
    };
  }, []);

  function closeMenu() {
    setMobileOpen(false);
  }

  function isActive(href: string) {
    if (href === "/") {
      return pathname === "/";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const forbiddenNotice = forbidden ? (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed left-1/2 top-4 z-[100] flex w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 items-center justify-between gap-4 rounded-xl border border-rose/25 bg-modal p-4 text-sm text-rose shadow-xl"
    >
      <p>
        Você não tem permissão para executar esta ação ou acessar este recurso.
      </p>
      <button
        type="button"
        aria-label="Fechar aviso de acesso negado"
        onClick={() => setForbidden(false)}
        className="shrink-0 rounded-lg px-2 py-1 text-fg-muted transition hover:bg-row-hover hover:text-fg"
      >
        Fechar
      </button>
    </div>
  ) : null;

  if (pathname === "/login") {
    return (
      <>
        {forbiddenNotice}
        {children}
      </>
    );
  }

  if (loading || !user || pathname === "/") {
    return (
      <main className="app-background flex min-h-screen items-center justify-center text-fg">
        <p role="status">
          {loading ? "Verificando sessão..." : "Redirecionando..."}
        </p>
      </main>
    );
  }

  return (
    <div className="app-background min-h-screen text-fg">
      {forbiddenNotice}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          onClick={closeMenu}
          className="fixed inset-0 z-40 bg-scrim backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`glass-sidebar fixed inset-y-3 left-3 z-50 flex w-[264px] flex-col rounded-2xl p-5 transition-all duration-300 ease-in-out ${
          mobileOpen ? "translate-x-0" : "-translate-x-[115%]"
        } lg:translate-x-0 ${
          sidebarCollapsed ? "lg:w-[84px]" : "lg:w-[264px]"
        }`}
      >
        {/* Identificação e controle da sidebar */}
        <div
          className={`flex items-center pb-9 pt-2 ${
            sidebarCollapsed
              ? "justify-center lg:flex-col lg:gap-4"
              : "justify-between"
          }`}
        >
          <Link
            href="/"
            onClick={closeMenu}
            title="LeehCRM"
            className="flex min-w-0 items-center gap-3"
          >
            {/* Marca compacta: aparece só com a sidebar recolhida */}
            <div
              className={`h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-field text-accent ${
                sidebarCollapsed ? "hidden lg:flex" : "hidden"
              }`}
            >
              <Icon name="spark" />
            </div>

            <div className={`min-w-0 ${sidebarCollapsed ? "lg:hidden" : ""}`}>
              <Image
                src="/login-logo.png"
                alt="Leeh Rodrigues Ateliê"
                width={800}
                height={163}
                className="logo-light h-auto w-[168px]"
              />
              <Image
                src="/login-logo-claro.png"
                alt="Leeh Rodrigues Ateliê"
                width={800}
                height={163}
                className="logo-dark h-auto w-[168px]"
              />
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-fg-muted">
                LeehCRM
              </p>
            </div>
          </Link>

          {/* Recolher/expandir no desktop */}
          <button
            type="button"
            aria-label={
              sidebarCollapsed ? "Expandir sidebar" : "Recolher sidebar"
            }
            aria-expanded={!sidebarCollapsed}
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden rounded-lg p-2 text-fg-muted transition hover:bg-surface-strong hover:text-fg lg:flex"
          >
            <Icon name={sidebarCollapsed ? "expand" : "collapse"} />
          </button>

          {/* Fechar menu no mobile */}
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={closeMenu}
            className="rounded-lg p-2 text-fg-muted transition hover:bg-surface-strong lg:hidden"
          >
            <Icon name="close" />
          </button>
        </div>

        {/* Menu principal */}
        <div
          className={`mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-fg-subtle ${
            sidebarCollapsed ? "lg:hidden" : ""
          }`}
        >
          Menu principal
        </div>

        <nav className="flex flex-col gap-1.5">
          {navigationItems.map((item) => {
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMenu}
                title={sidebarCollapsed ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                className={`group relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] font-medium transition-all duration-200 ${
                  sidebarCollapsed ? "lg:justify-center lg:px-0" : ""
                } ${
                  active
                    ? "nav-active text-fg"
                    : "text-fg-muted hover:bg-row-hover hover:text-fg"
                }`}
              >
                {active && (
                  <span className="absolute bottom-2.5 left-0 top-2.5 w-[3px] rounded-full bg-gradient-to-b from-[#F0679F] to-[#F8D38A]" />
                )}

                <Icon name={item.icon} />

                <span className={sidebarCollapsed ? "lg:hidden" : ""}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Preferências */}
        <div
          className={`mb-3 mt-9 px-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-fg-subtle ${
            sidebarCollapsed ? "lg:hidden" : ""
          }`}
        >
          Preferências
        </div>

        <Link
          href="/configuracoes"
          onClick={closeMenu}
          title={sidebarCollapsed ? "Configurações" : undefined}
          aria-current={
            pathname.startsWith("/configuracoes") ? "page" : undefined
          }
          className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] font-medium transition ${
            sidebarCollapsed ? "lg:justify-center lg:px-0" : ""
          } ${
            pathname.startsWith("/configuracoes")
              ? "nav-active text-fg"
              : "text-fg-muted hover:bg-row-hover hover:text-fg"
          }`}
        >
          <Icon name="settings" />

          <span className={sidebarCollapsed ? "lg:hidden" : ""}>
            Configurações
          </span>
        </Link>

        {/* Rodapé da sidebar */}
        <div className="mt-auto">
          <div
            className={`mb-4 rounded-2xl border border-line bg-field p-3.5 ${
              sidebarCollapsed ? "lg:hidden" : ""
            }`}
          >
            <div className="mb-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-brand-sage-deep" />

              <span className="text-[10px] font-medium text-fg-muted">
                Sistema operacional
              </span>
            </div>

            <p className="text-xs font-medium text-fg">
              Seu workspace está ativo
            </p>
          </div>

          <div
            className={`flex items-center gap-3 border-t border-line px-1 pt-4 ${
              sidebarCollapsed ? "lg:justify-center" : ""
            }`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface-strong text-sm font-semibold text-fg">
              {(user?.nome || "?")
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((parte) => parte[0])
                .join("")
                .toUpperCase()}
            </div>

            <div
              className={`min-w-0 flex-1 ${
                sidebarCollapsed ? "lg:hidden" : ""
              }`}
            >
              <p className="truncate text-xs font-semibold text-fg">
                {user?.nome}
              </p>

              <p className="mt-0.5 text-[10px] text-fg-subtle">
                {user?.papel === "admin" ? "Administrador" : "Vendedor"}
              </p>
            </div>

            <span
              className={`text-fg-muted ${
                sidebarCollapsed ? "lg:hidden" : ""
              }`}
            >
              •••
            </span>
          </div>

          <button
            type="button"
            aria-label="Sair"
            title="Sair"
            onClick={logout}
            className={`mt-3 flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-medium text-fg-muted transition hover:bg-row-hover hover:text-fg ${
              sidebarCollapsed ? "lg:justify-center lg:px-0" : ""
            }`}
          >
            <Icon name="logout" />
            <span className={sidebarCollapsed ? "lg:hidden" : ""}>Sair</span>
          </button>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <div
        className={`min-h-screen transition-[padding] duration-300 ${
          sidebarCollapsed ? "lg:pl-[112px]" : "lg:pl-[292px]"
        }`}
      >
        <header className="flex h-[76px] items-center justify-between px-5 sm:px-8 lg:px-10">
          <div className="flex items-center gap-3">
            {/* Abrir menu no mobile */}
            <button
              type="button"
              aria-label="Abrir menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-line bg-field p-2.5 text-accent lg:hidden"
            >
              <Icon name="menu" />
            </button>

            {/* Recolher/expandir no desktop */}
            <button
              type="button"
              aria-label={
                sidebarCollapsed ? "Expandir sidebar" : "Recolher sidebar"
              }
              aria-expanded={!sidebarCollapsed}
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hidden rounded-xl border border-line bg-field p-2.5 text-accent transition hover:bg-surface-strong lg:flex"
            >
              <Icon name={sidebarCollapsed ? "expand" : "collapse"} />
            </button>

            <div>
              <p className="text-xs text-fg-subtle">LeehCRM</p>
              <p className="text-sm font-medium text-fg">
                Painel de gestão
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-3 sm:flex">
              <span className="h-2 w-2 rounded-full bg-brand-sage-deep" />
              <span className="text-xs text-fg-muted">
                Ambiente conectado
              </span>
            </div>

            <button
              type="button"
              aria-label={
                tema === "dark" ? "Usar tema claro" : "Usar tema escuro"
              }
              title={tema === "dark" ? "Tema claro" : "Tema escuro"}
              onClick={alternarTema}
              className="rounded-xl border border-line bg-field p-2.5 text-accent transition hover:bg-surface-strong"
            >
              <Icon name={tema === "dark" ? "sun" : "moon"} />
            </button>
          </div>
        </header>

        <main className="px-5 pb-10 pt-3 sm:px-8 lg:px-10">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
