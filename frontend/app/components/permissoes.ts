// app/components/permissoes.ts
export type Papel = "admin" | "vendedor";

export type Acao =
  | "cliente:criar"
  | "usuario:criar"
  | "usuario:gerir";

const ROTAS_POR_PAPEL: Record<string, readonly Papel[]> = {
  "/": ["admin", "vendedor"],
  "/crm": ["admin", "vendedor"],
  "/clientes": ["admin", "vendedor"],
  "/funil": ["admin", "vendedor"],
  "/vendas": ["admin", "vendedor"],
  "/configuracoes": ["admin", "vendedor"],
  "/usuarios": ["admin"],
};

const MATRIZ: Record<Papel, readonly Acao[]> = {
  admin: [
    "cliente:criar",
    "usuario:criar",
    "usuario:gerir",
  ],
  vendedor: ["cliente:criar"],
};

function normalizarCaminho(caminho: string): string {
  const caminhoSemQueryOuHash = caminho.split(/[?#]/, 1)[0].trim();
  const caminhoAbsoluto = caminhoSemQueryOuHash.startsWith("/")
    ? caminhoSemQueryOuHash
    : `/${caminhoSemQueryOuHash}`;
  const semBarrasFinais = caminhoAbsoluto.replace(/\/+$/, "");

  return semBarrasFinais || "/";
}

export function podeAcessarRota(
  papel: Papel | undefined,
  caminho: string,
): boolean {
  if (!papel) {
    return false;
  }

  const caminhoNormalizado = normalizarCaminho(caminho);
  const rota = Object.keys(ROTAS_POR_PAPEL).find(
    (candidata) =>
      caminhoNormalizado === candidata ||
      (candidata !== "/" && caminhoNormalizado.startsWith(`${candidata}/`)),
  );

  return rota !== undefined && ROTAS_POR_PAPEL[rota].includes(papel);
}

export function pode(papel: Papel | undefined, acao: Acao): boolean {
  return papel !== undefined && MATRIZ[papel].includes(acao);
}
