"use client";

// app/components/SidebarProvider.tsx
// Estado da sidebar: travada | recolhida (persistido em cookie), espiando (hover),
// gaveta (tela estreita ou touch) e atalho Ctrl+B.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type ModoSidebar = "travada" | "recolhida";

type SidebarCtx = {
  /** Preferência do usuário (persistida). */
  modo: ModoSidebar;
  /** Estado efetivo para o layout: na gaveta é sempre "recolhida". */
  visual: ModoSidebar;
  /** Tela estreita (<= 860px) ou touch: sem hover, usa gaveta. */
  gaveta: boolean;
  /** Desktop: painel flutuante aberto. Gaveta: gaveta aberta. */
  espiando: boolean;
  alternar: () => void;
  fecharAgora: () => void;
  aoEntrarGatilho: () => void;
  aoSairGatilho: (temFoco?: () => boolean) => void;
  aoEntrarPainel: () => void;
  aoSairPainel: (temFoco?: () => boolean) => void;
};

const Ctx = createContext<SidebarCtx | null>(null);

const COOKIE = "crm_sidebar";
const ATRASO_ABRIR = 80; // ms entre o mouse chegar no ícone/borda e o painel abrir
const ATRASO_FECHAR = 250; // ms de folga depois que o mouse sai
const CONSULTA_GAVETA = "(max-width: 860px), (hover: none)";

function salvar(modo: ModoSidebar) {
  document.cookie = `${COOKIE}=${modo}; path=/; max-age=31536000; samesite=lax`;
}

export function SidebarProvider({
  modoInicial = "travada",
  children,
}: {
  modoInicial?: ModoSidebar;
  children: ReactNode;
}) {
  const [modo, setModo] = useState<ModoSidebar>(modoInicial);
  const [gaveta, setGaveta] = useState(false);
  const [espiando, setEspiando] = useState(false);

  const tAbrir = useRef<number | undefined>(undefined);
  const tFechar = useRef<number | undefined>(undefined);
  // Depois de recolher com o mouse em cima do botão, não reabre até o mouse sair.
  const suprimir = useRef(false);

  // Detecta gaveta (mesma regra de @media do sidebar.css).
  useEffect(() => {
    const mq = window.matchMedia(CONSULTA_GAVETA);
    const atualizar = () => {
      setGaveta(mq.matches);
      setEspiando(false);
    };
    const inicial = window.requestAnimationFrame(() => setGaveta(mq.matches));
    mq.addEventListener("change", atualizar);
    return () => {
      window.cancelAnimationFrame(inicial);
      mq.removeEventListener("change", atualizar);
    };
  }, []);

  useEffect(
    () => () => {
      window.clearTimeout(tAbrir.current);
      window.clearTimeout(tFechar.current);
    },
    [],
  );

  const alternar = useCallback(() => {
    window.clearTimeout(tAbrir.current);
    window.clearTimeout(tFechar.current);
    if (gaveta) {
      setEspiando((v) => !v);
      return;
    }
    const proximo: ModoSidebar = modo === "travada" ? "recolhida" : "travada";
    setModo(proximo);
    setEspiando(false);
    suprimir.current = proximo === "recolhida";
    salvar(proximo);
  }, [gaveta, modo]);

  const fecharAgora = useCallback(() => {
    window.clearTimeout(tAbrir.current);
    window.clearTimeout(tFechar.current);
    setEspiando(false);
  }, []);

  const agendarFechamento = useCallback((temFoco?: () => boolean) => {
    window.clearTimeout(tAbrir.current);
    window.clearTimeout(tFechar.current);
    tFechar.current = window.setTimeout(() => {
      if (temFoco?.()) return; // teclado dentro da sidebar: mantém aberta
      setEspiando(false);
    }, ATRASO_FECHAR);
  }, []);

  const aoEntrarGatilho = useCallback(() => {
    window.clearTimeout(tFechar.current);
    if (gaveta || modo !== "recolhida" || suprimir.current || espiando) return;
    window.clearTimeout(tAbrir.current);
    tAbrir.current = window.setTimeout(() => setEspiando(true), ATRASO_ABRIR);
  }, [gaveta, modo, espiando]);

  const aoSairGatilho = useCallback(
    (temFoco?: () => boolean) => {
      suprimir.current = false;
      if (gaveta) return;
      agendarFechamento(temFoco);
    },
    [gaveta, agendarFechamento],
  );

  const aoEntrarPainel = useCallback(() => {
    window.clearTimeout(tFechar.current);
  }, []);

  const aoSairPainel = useCallback(
    (temFoco?: () => boolean) => {
      if (gaveta) return;
      agendarFechamento(temFoco);
    },
    [gaveta, agendarFechamento],
  );

  // Ctrl/Cmd + B alterna; Esc fecha o painel espiando ou a gaveta.
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      const editando =
        !!alvo &&
        (alvo.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName));
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b" && !editando) {
        e.preventDefault();
        alternar();
      } else if (e.key === "Escape" && espiando) {
        setEspiando(false);
        if (gaveta) document.getElementById("sb-botao")?.focus();
      }
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [alternar, espiando, gaveta]);

  const valor = useMemo<SidebarCtx>(
    () => ({
      modo,
      visual: gaveta ? "recolhida" : modo,
      gaveta,
      espiando,
      alternar,
      fecharAgora,
      aoEntrarGatilho,
      aoSairGatilho,
      aoEntrarPainel,
      aoSairPainel,
    }),
    [modo, gaveta, espiando, alternar, fecharAgora, aoEntrarGatilho, aoSairGatilho, aoEntrarPainel, aoSairPainel],
  );

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useSidebar(): SidebarCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSidebar deve ser usado dentro de <SidebarProvider>");
  return ctx;
}
