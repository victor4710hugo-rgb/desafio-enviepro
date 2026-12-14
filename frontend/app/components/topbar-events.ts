import { useEffect, type RefObject } from "react";
import type { Acao } from "./permissoes";

export const TOPBAR_SEARCH_EVENT = "hcmsys:topbar-search";
export const TOPBAR_NEW_EVENT = "hcmsys:topbar-new";
export const TOPBAR_PENDING_NEW_KEY = "hcmsys:topbar-pending-new";

export function dispatchTopbarSearch() {
  window.dispatchEvent(new Event(TOPBAR_SEARCH_EVENT));
}

export function dispatchTopbarNew(acao: Acao) {
  window.dispatchEvent(new CustomEvent<Acao>(TOPBAR_NEW_EVENT, { detail: acao }));
}

export function consumePendingTopbarNew(acao: Acao): boolean {
  if (window.sessionStorage.getItem(TOPBAR_PENDING_NEW_KEY) !== acao) {
    return false;
  }

  window.sessionStorage.removeItem(TOPBAR_PENDING_NEW_KEY);
  return true;
}

export function useTopbarSearch(searchRef: RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    const focarBusca = () => {
      searchRef.current?.focus();
      searchRef.current?.select();
    };

    window.addEventListener(TOPBAR_SEARCH_EVENT, focarBusca);
    return () => window.removeEventListener(TOPBAR_SEARCH_EVENT, focarBusca);
  }, [searchRef]);
}
