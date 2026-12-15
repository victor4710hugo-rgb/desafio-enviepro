"use client";

// app/components/AppShell.tsx
// Casca autenticada: sidebar + botão + área principal (onde ficam a Topbar e as páginas).
import type { ReactNode } from "react";
import "./sidebar.css";
import Sidebar, { type ItemNav } from "./Sidebar";
import SidebarToggle from "./SidebarToggle";
import { SidebarProvider, useSidebar, type ModoSidebar } from "./SidebarProvider";

type Props = {
  /** Valor do cookie crm_sidebar lido no servidor (evita piscar ao carregar). */
  modoInicial?: ModoSidebar;
  itens: ItemNav[];
  rodape?: ReactNode;
  children: ReactNode;
};

function Casca({ itens, rodape, children }: Omit<Props, "modoInicial">) {
  const { visual, espiando, fecharAgora, aoEntrarGatilho, aoSairGatilho } = useSidebar();

  return (
    <div className="sb-app" data-sb={visual} data-peek={espiando ? "" : undefined}>
      <Sidebar itens={itens} rodape={rodape} />
      {/* Faixa de 8px na borda esquerda: zona do mouse para espiar com a sidebar recolhida */}
      <div
        className="sb-borda"
        aria-hidden="true"
        onPointerEnter={aoEntrarGatilho}
        onPointerLeave={() => aoSairGatilho()}
      />
      {/* Fundo escurecido da gaveta */}
      <div className="sb-vel" aria-hidden="true" onClick={fecharAgora} />
      <SidebarToggle />
      <div className="sb-main">{children}</div>
    </div>
  );
}

export default function AppShell({ modoInicial = "travada", ...resto }: Props) {
  return (
    <SidebarProvider modoInicial={modoInicial}>
      <Casca {...resto} />
    </SidebarProvider>
  );
}
