// app/components/permissoes.ts
// Matriz de permissões usada só para MOSTRAR ou ESCONDER itens da interface.
// A regra que vale de verdade é a do backend (Go): ele deve devolver 403
// para qualquer ação que o papel não possa fazer. Mantenha esta matriz
// igual à do backend.

export type Papel = "admin" | "vendedor";

export type Acao =
  | "cliente:criar"
  | "usuario:criar"
  | "usuario:gerir";

const MATRIZ: Record<Papel, readonly Acao[]> = {
  admin: [
    "cliente:criar",
    "usuario:criar",
    "usuario:gerir",
  ],
  vendedor: ["cliente:criar"],
};

export function pode(papel: Papel | undefined, acao: Acao): boolean {
  return papel !== undefined && MATRIZ[papel].includes(acao);
}
