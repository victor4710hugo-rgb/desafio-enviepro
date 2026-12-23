"use client";

// app/components/Sidebar.tsx
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { useAuth } from "../contexts/auth-context";
import { pode, podeAcessarRota, type Acao } from "./permissoes";
import { useSidebar } from "./SidebarProvider";

export type ItemNav = {
  href: string;
  rotulo: string;
  icone: ReactNode;
  /** Se informado, o item só aparece para papéis que podem esta ação. */
  acao?: Acao;
};

type Props = {
  itens: ItemNav[];
  /** Rodapé fixo da sidebar (aqui entra o alternador de tema). */
  rodape?: ReactNode;
  marca?: string;
};

export default function Sidebar({ itens, rodape, marca = "HCMSys" }: Props) {
  const { user } = useAuth();
  const pathname = usePathname();
  const { fecharAgora, aoEntrarPainel, aoSairPainel } = useSidebar();
  const corpo = useRef<HTMLDivElement>(null);

  // Navegou: fecha o painel espiando ou a gaveta.
  useEffect(() => {
    fecharAgora();
  }, [pathname, fecharAgora]);

  const visiveis = itens.filter(
    (i) =>
      podeAcessarRota(user?.papel, i.href) &&
      (!i.acao || pode(user?.papel, i.acao)),
  );

  return (
    <aside className="sb" aria-label="Barra lateral">
      <div
        ref={corpo}
        className="sb-corpo glass"
        onPointerEnter={aoEntrarPainel}
        onPointerLeave={() => aoSairPainel(() => corpo.current?.matches(":focus-within") ?? false)}
      >
        <div className="sb-cab">
          <span>{marca}</span>
        </div>
        <nav id="sb-nav" className="sb-nav" aria-label="Navegação">
          {visiveis.map((i) => {
            const ativo = pathname === i.href || pathname.startsWith(i.href + "/");
            return (
              <Link
                key={i.href}
                href={i.href}
                className="sb-item"
                aria-current={ativo ? "page" : undefined}
              >
                {i.icone}
                {i.rotulo}
              </Link>
            );
          })}
        </nav>
        {rodape && <div className="sb-rodape">{rodape}</div>}
      </div>
    </aside>
  );
}
