import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { encode } from "gpt-tokenizer";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const resultadosDir = path.join(rootDir, "resultados");
const promptsPath = path.join(__dirname, "prompts-enviepro.json");
const statePath = path.join(resultadosDir, "state.json");
const execucoesPath = path.join(resultadosDir, "execucoes.json");
const csvPath = path.join(resultadosDir, "execucoes.csv");

const PLATAFORMAS_VALIDAS = ["claude", "gemini", "chatgpt", "kimi"];
const ESTADOS_VALIDOS = [
  "CONCLUIDO",
  "PARCIAL",
  "LIMITE_ATINGIDO",
  "ERRO_TECNICO",
  "LIMITE_DE_CONTEXTO",
];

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

function csvEscape(val) {
  const str = val === null || val === undefined ? "" : String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function initStorage() {
  fs.mkdirSync(resultadosDir, { recursive: true });
  for (const plat of PLATAFORMAS_VALIDAS) {
    fs.mkdirSync(path.join(rootDir, "evidencias", plat), { recursive: true });
  }
  if (!fs.existsSync(statePath)) {
    const initialState = {
      experimento: "Issue #19 - EnviePro Benchmark de Limites de IAs",
      fuso_horario: "America/Sao_Paulo (UTC-3)",
      atualizado_em: formatUtc3(),
      plataformas: Object.fromEntries(
        PLATAFORMAS_VALIDAS.map((p) => [
          p,
          {
            plano: "Free",
            status: "pendente",
            ultimo_teste_concluido: 0,
            proximo_teste: 1,
            bloqueio_detectado: false,
            horario_limite_utc3: null,
            horario_restabelecimento_utc3: null,
            evidencia_restabelecimento: null,
            observacoes: "",
          },
        ])
      ),
    };
    fs.writeFileSync(statePath, JSON.stringify(initialState, null, 2) + "\n", "utf8");
  }
  if (!fs.existsSync(execucoesPath)) {
    fs.writeFileSync(execucoesPath, JSON.stringify({ execucoes: [] }, null, 2) + "\n", "utf8");
  }
}

export function exportCsv(execucoes) {
  const headers = [
    "plataforma",
    "plano",
    "modelo_inicial",
    "modelo_final",
    "modelo_alterado",
    "teste_numero",
    "teste_codigo",
    "teste_titulo",
    "data",
    "horario_inicio_utc3",
    "horario_termino_utc3",
    "duracao_segundos",
    "tokens_entrada",
    "tokens_saida",
    "metodo_contagem",
    "tokenizer_usado",
    "estado",
    "mensagem_bloqueio",
    "observacoes",
    "evidencia_screenshot",
    "evidencia_resposta",
  ];
  const lines = [headers.join(",")];
  for (const row of execucoes) {
    lines.push(headers.map((h) => csvEscape(row[h])).join(","));
  }
  fs.writeFileSync(csvPath, lines.join("\n") + "\n", "utf8");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2));
  if (args.init === "true") {
    initStorage();
    exportCsv(JSON.parse(fs.readFileSync(execucoesPath, "utf8")).execucoes);
    console.log("Estrutura inicializada em:", resultadosDir);
    process.exit(0);
  }

  initStorage();

  const plataforma = (args.plataforma || "").toLowerCase();
  const testeNum = Number(args.teste);
  const estado = (args.estado || "").toUpperCase();
  const forcar = args.forcar === "true";

  if (!PLATAFORMAS_VALIDAS.includes(plataforma)) {
    console.error(`Plataforma invalida: '${plataforma}'. Use: ${PLATAFORMAS_VALIDAS.join(", ")}`);
    process.exit(1);
  }
  if (!Number.isInteger(testeNum) || testeNum < 1 || testeNum > 10) {
    console.error("Numero do teste invalido. Informe --teste 1..10");
    process.exit(1);
  }
  if (!ESTADOS_VALIDOS.includes(estado)) {
    console.error(`Estado invalido: '${estado}'. Use: ${ESTADOS_VALIDOS.join(", ")}`);
    process.exit(1);
  }

  const promptsData = JSON.parse(fs.readFileSync(promptsPath, "utf8"));
  const promptItem = promptsData.prompts.find((p) => p.numero === testeNum);
  if (!promptItem) {
    console.error(`Prompt ${testeNum} nao encontrado em prompts-enviepro.json`);
    process.exit(1);
  }

  const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
  const execData = JSON.parse(fs.readFileSync(execucoesPath, "utf8"));
  const platState = state.plataformas[plataforma];

  if (platState.bloqueio_detectado && !forcar) {
    console.error(
      `BLOQUEADO: A plataforma '${plataforma}' ja registrou LIMITE_ATINGIDO. Nao insista em novas chamadas sem --forcar.`
    );
    process.exit(1);
  }

  const existingIdx = execData.execucoes.findIndex(
    (e) => e.plataforma === plataforma && e.teste_numero === testeNum
  );
  if (existingIdx !== -1 && !forcar) {
    console.error(
      `DUPLICIDADE EVITADA: (${plataforma}, T${String(testeNum).padStart(2, "0")}) ja esta registrado. Use --forcar para sobrescrever.`
    );
    process.exit(1);
  }

  const inicio = args.inicio || formatUtc3();
  const termino = args.termino || formatUtc3();
  const duracaoMs = Date.parse(termino) - Date.parse(inicio);
  const duracaoSegundos = Number.isFinite(duracaoMs) && duracaoMs >= 0
    ? Number((duracaoMs / 1000).toFixed(2))
    : 0;

  let respostaTexto = args.resposta || "";
  let evidenciaResposta = args["evidencia-resposta"] || "";
  if (args["resposta-file"] && fs.existsSync(args["resposta-file"])) {
    respostaTexto = fs.readFileSync(args["resposta-file"], "utf8");
    evidenciaResposta = path.relative(rootDir, args["resposta-file"]).replace(/\\/g, "/");
  }

  const tokensEntrada = args["tokens-entrada"]
    ? Number(args["tokens-entrada"])
    : encode(promptItem.prompt).length;

  let tokensSaida = null;
  if (args["tokens-saida"] !== undefined) {
    tokensSaida = args["tokens-saida"] === "null" ? null : Number(args["tokens-saida"]);
  } else if (respostaTexto.trim().length > 0) {
    tokensSaida = encode(respostaTexto).length;
  }

  const metodoContagem = args["metodo-contagem"] || (tokensSaida === null && respostaTexto.trim().length === 0 ? "estimada_entrada_saida_indisponivel" : "estimada");
  const modeloInicial = args["modelo-inicial"] || "nao_identificado";
  const modeloFinal = args["modelo-final"] || modeloInicial;
  const modeloAlterado =
    args["modelo-alterado"] === "true" ||
    (modeloInicial !== "nao_identificado" && modeloFinal !== modeloInicial);

  const registro = {
    plataforma,
    plano: "Free",
    modelo_inicial: modeloInicial,
    modelo_final: modeloFinal,
    modelo_alterado: modeloAlterado,
    teste_numero: testeNum,
    teste_codigo: promptItem.codigo,
    teste_titulo: promptItem.titulo,
    data: inicio.slice(0, 10),
    horario_inicio_utc3: inicio,
    horario_termino_utc3: termino,
    duracao_segundos: duracaoSegundos,
    tokens_entrada: tokensEntrada,
    tokens_saida: tokensSaida,
    metodo_contagem: metodoContagem,
    tokenizer_usado: "gpt-tokenizer/o200k_base",
    estado,
    mensagem_bloqueio: args["mensagem-bloqueio"] || "",
    observacoes: args.observacoes || "",
    evidencia_screenshot: args.evidencia ? args.evidencia.replace(/\\/g, "/") : "",
    evidencia_resposta: evidenciaResposta,
  };

  if (existingIdx !== -1) {
    execData.execucoes[existingIdx] = registro;
  } else {
    execData.execucoes.push(registro);
  }

  execData.execucoes.sort((a, b) => {
    const pa = PLATAFORMAS_VALIDAS.indexOf(a.plataforma);
    const pb = PLATAFORMAS_VALIDAS.indexOf(b.plataforma);
    if (pa !== pb) return pa - pb;
    return a.teste_numero - b.teste_numero;
  });

  if (estado === "CONCLUIDO") {
    platState.ultimo_teste_concluido = Math.max(platState.ultimo_teste_concluido, testeNum);
    platState.proximo_teste = testeNum < 10 ? testeNum + 1 : null;
    platState.status = testeNum === 10 ? "concluido_10_de_10" : "em_andamento";
  } else if (estado === "LIMITE_ATINGIDO") {
    platState.bloqueio_detectado = true;
    platState.horario_limite_utc3 = termino;
    platState.status = "bloqueado_limite";
    platState.proximo_teste = null;
  } else if (estado === "LIMITE_DE_CONTEXTO") {
    platState.status = "bloqueado_contexto";
    platState.proximo_teste = null;
  } else {
    platState.status = "interrompido";
    platState.proximo_teste = testeNum;
  }

  state.atualizado_em = formatUtc3();

  fs.writeFileSync(execucoesPath, JSON.stringify(execData, null, 2) + "\n", "utf8");
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2) + "\n", "utf8");
  exportCsv(execData.execucoes);

  console.log(
    `Registrado: [${plataforma}] ${promptItem.codigo} -> ${estado} | in=${tokensEntrada} tok | out=${tokensSaida ?? "N/D"} tok | dur=${duracaoSegundos}s`
  );
}
