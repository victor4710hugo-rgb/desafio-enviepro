import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const statePath = path.resolve(__dirname, "..", "resultados", "state.json");

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      args[key] = next;
      i++;
    } else {
      args[key] = "true";
    }
  }
  return args;
}

function formatUtc3(date = new Date()) {
  const utcMs = date.getTime() + date.getTimezoneOffset() * 60000;
  const brt = new Date(utcMs - 3 * 3600000);
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${brt.getFullYear()}-${pad(brt.getMonth() + 1)}-${pad(brt.getDate())}` +
    `T${pad(brt.getHours())}:${pad(brt.getMinutes())}:${pad(brt.getSeconds())}-03:00`
  );
}

const args = parseArgs(process.argv.slice(2));
const plataforma = (args.plataforma || "").toLowerCase();

if (!["claude", "gemini", "chatgpt", "kimi"].includes(plataforma)) {
  console.error("Informe --plataforma claude|gemini|chatgpt|kimi");
  process.exit(1);
}

const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
const platState = state.plataformas[plataforma];
const horario = args.horario || formatUtc3();

platState.horario_restabelecimento_utc3 = horario;
if (args.evidencia) {
  platState.evidencia_restabelecimento = args.evidencia.replace(/\\/g, "/");
}
if (args.observacoes) {
  platState.observacoes = args.observacoes;
}
state.atualizado_em = formatUtc3();

fs.writeFileSync(statePath, JSON.stringify(state, null, 2) + "\n", "utf8");
console.log(`Restabelecimento registrado para '${plataforma}' em ${horario}.`);
