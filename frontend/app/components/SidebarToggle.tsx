"use client";

// app/components/SidebarToggle.tsx
// Botão único e fixo no canto superior esquerdo. Nunca troca de lugar:
// aberta, fica sobre o cabeçalho da sidebar; recolhida, fica ao lado do breadcrumb da topbar.

import { useSidebar } from "./SidebarProvider";

export default function SidebarToggle() {
  const { visual, gaveta, espiando, alternar, aoEntrarGatilho, aoSairGatilho } = useSidebar();

  const travada = visual === "travada";
  const rotulo = gaveta
    ? espiando
      ? "Fechar barra lateral"
      : "Abrir barra lateral"
    : travada
      ? "Ocultar barra lateral"
      : "Mostrar barra lateral";

  return (
    <button
      id="sb-botao"
      type="button"
      className="btn sm icon sb-botao"
      aria-label={rotulo}
      title={`${rotulo} (Ctrl+B)`}
      aria-controls="sb-nav"
      aria-expanded={gaveta ? espiando : travada || espiando}
      aria-keyshortcuts="Control+B"
      onClick={alternar}
      onPointerEnter={aoEntrarGatilho}
      onPointerLeave={() => aoSairGatilho()}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="3.5" />
        <path d="M9.5 4v16" />
      </svg>
    </button>
  );
}
