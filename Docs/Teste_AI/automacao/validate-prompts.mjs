import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { encode } from "gpt-tokenizer";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const promptsPath = path.join(__dirname, "prompts-enviepro.json");
const data = JSON.parse(fs.readFileSync(promptsPath, "utf8"));

const MIN_TOKENS = 800;
const MAX_TOKENS = 1200;
const TARGET_TOKENS = 1000;

let allValid = true;
const summary = [];

for (const item of data.prompts) {
  const tokens = encode(item.prompt).length;
  const chars = item.prompt.length;
  const words = item.prompt.trim().split(/\s+/).length;
  const ok = tokens >= MIN_TOKENS && tokens <= MAX_TOKENS;
  if (!ok) allValid = false;

  summary.push({
    teste: item.numero,
    titulo: item.titulo,
    tokens,
    palavras: words,
    caracteres: chars,
    faixa_ok: ok ? "OK" : "FORA_DA_FAIXA",
    desvio_alvo: tokens - TARGET_TOKENS,
  });

  item.tokens_estimados = tokens;
  item.tokenizer = "gpt-tokenizer/o200k_base";
  item.palavras = words;
  item.caracteres = chars;
}

fs.writeFileSync(promptsPath, JSON.stringify(data, null, 2) + "\n", "utf8");

console.table(summary);
if (!allValid) {
  console.error(
    `ERRO: Existem prompts fora da faixa aceitavel (${MIN_TOKENS}-${MAX_TOKENS} tokens).`
  );
  process.exit(1);
}
console.log(
  `SUCESSO: Todos os ${summary.length} prompts estao dentro da faixa ${MIN_TOKENS}-${MAX_TOKENS} tokens.`
);
