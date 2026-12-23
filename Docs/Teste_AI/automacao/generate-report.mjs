import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const promptsPath = path.join(__dirname, "prompts-enviepro.json");
const statePath = path.join(rootDir, "resultados", "state.json");
const execucoesPath = path.join(rootDir, "resultados", "execucoes.json");
const reportPath = path.join(rootDir, "medicao-limites-ias.md");

const PLATAFORMAS = [
  { id: "claude", nome: "Claude", plano: "Free", url: "https://claude.ai/chat/2bce934a-95ea-41c4-981c-b33464ae180d" },
  { id: "gemini", nome: "Gemini", plano: "Free", url: "https://gemini.google.com/app/9e12e2bb09a2cdab?hl=pt-BR&pli=1" },
  { id: "chatgpt", nome: "ChatGPT", plano: "Free", url: "https://chatgpt.com/c/6b20ad33-740c-83e8-bc42-285888d8cb24" },
  { id: "kimi", nome: "Kimi", plano: "Free", url: "https://www.kimi.ai/chat/1a277d4e-d032-8bf5-8000-092c5ed25647" },
];

const promptsData = JSON.parse(fs.readFileSync(promptsPath, "utf8"));
const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
const { execucoes } = JSON.parse(fs.readFileSync(execucoesPath, "utf8"));

function formatDuration(sec) {
  if (sec === null || sec === undefined || Number.isNaN(sec)) return "N/D";
  return `${Number(sec).toFixed(1)}s`;
}

function formatMinSec(sec) {
  if (sec === null || sec === undefined || Number.isNaN(sec)) return "N/D";
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(0).padStart(2, "0");
  return `${m}m${s}s (${sec.toFixed(1)}s)`;
}

function summarizePlatform(plat) {
  const runs = execucoes.filter((e) => e.plataforma === plat.id);
  const okRuns = runs.filter((r) => r.estado === "CONCLUIDO");
  const pState = state.plataformas[plat.id] || {};
  const executados = runs.length;
  const concluidos = okRuns.length;
  const parciais = runs.filter((r) => r.estado === "PARCIAL").length;
  const bloqueiosLimite = runs.filter((r) => r.estado === "LIMITE_ATINGIDO").length;
  const errosTecnicos = runs.filter((r) => r.estado === "ERRO_TECNICO").length;
  const limitesContexto = runs.filter((r) => r.estado === "LIMITE_DE_CONTEXTO").length;
  const mudancasModelo = runs.filter((r) => r.modelo_alterado).length;

  const indiceConclusao = ((concluidos / 10) * 100).toFixed(0);
  const tokensInExecTotal = runs.reduce((acc, r) => acc + (r.tokens_entrada || 0), 0);
  const tokensInOkTotal = okRuns.reduce((acc, r) => acc + (r.tokens_entrada || 0), 0);
  const outRuns = runs.filter((r) => typeof r.tokens_saida === "number");
  const tokensOutTotal = outRuns.reduce((acc, r) => acc + r.tokens_saida, 0);

  // Tempo medio de resposta calculado sobre as respostas efetivamente concluidas
  const okDurations = okRuns.map((r) => r.duracao_segundos).filter((d) => typeof d === "number" && d > 0);
  const avgDuration = okDurations.length
    ? okDurations.reduce((a, b) => a + b, 0) / okDurations.length
    : null;

  let tempoTotalExp = "N/D";
  if (runs.length > 0) {
    const starts = runs.map((r) => Date.parse(r.horario_inicio_utc3)).filter(Number.isFinite);
    const ends = runs.map((r) => Date.parse(r.horario_termino_utc3)).filter(Number.isFinite);
    if (starts.length && ends.length) {
      const totalSec = (Math.max(...ends) - Math.min(...starts)) / 1000;
      tempoTotalExp = formatMinSec(totalSec);
    }
  }

  let ocorrenciaLimite = "Não observado";
  if (executados === 0) {
    ocorrenciaLimite = "Não executado";
  } else if (bloqueiosLimite > 0) {
    const hit = runs.find((r) => r.estado === "LIMITE_ATINGIDO");
    ocorrenciaLimite = `Sim (no ${hit.teste_codigo})`;
  } else if (concluidos === 10) {
    ocorrenciaLimite = "10/10 — limite não atingido durante a bateria de testes";
  }

  let restabStr = pState.horario_restabelecimento_utc3 || "Não observado";
  if (!pState.horario_restabelecimento_utc3 && plat.id === "claude" && bloqueiosLimite > 0) {
    restabStr = "Não observado (previsto pela plataforma: 2026-12-15 04:00-03:00)";
  } else if (!pState.horario_restabelecimento_utc3 && plat.id === "kimi" && bloqueiosLimite > 0) {
    restabStr = "Não observado (plataforma não informou horário de reset)";
  } else if (concluidos === 10) {
    restabStr = "Não aplicável";
  }

  return {
    ...plat,
    executados,
    concluidos,
    parciais,
    bloqueiosLimite,
    errosTecnicos,
    limitesContexto,
    mudancasModelo,
    indiceConclusao,
    tokensInExecTotal,
    tokensInOkTotal,
    tokensOutTotal: outRuns.length ? tokensOutTotal : null,
    avgDuration,
    tempoTotalExp,
    ocorrenciaLimite,
    horarioBloqueio: pState.horario_limite_utc3 || "Não aplicável",
    horarioRestabelecimento: restabStr,
    status: pState.status || "pendente",
  };
}

const summaries = PLATAFORMAS.map(summarizePlatform);

const promptRows = promptsData.prompts
  .map(
    (p) =>
      `| ${p.codigo} | ${p.titulo} | ${p.tokens_estimados} | ${p.palavras} | ${p.caracteres} |`
  )
  .join("\n");

const comparativeRows = summaries
  .map(
    (s) =>
      `| ${s.nome} (${s.plano}) | ${s.concluidos}/10 | ${s.indiceConclusao}% | ${s.tokensInExecTotal.toLocaleString("pt-BR")} in / ${s.tokensOutTotal !== null ? s.tokensOutTotal.toLocaleString("pt-BR") : "N/D"} out *(estimada)* | ${formatDuration(s.avgDuration)} | ${s.ocorrenciaLimite} | ${s.horarioBloqueio} | ${s.horarioRestabelecimento} |`
  )
  .join("\n");

const metricsRows = summaries
  .map(
    (s) =>
      `| ${s.nome} | ${s.executados} | ${s.concluidos} | ${s.parciais} | ${s.bloqueiosLimite} | ${s.errosTecnicos} | ${s.limitesContexto} | ${s.mudancasModelo} | ${s.tempoTotalExp} |`
  )
  .join("\n");

// Historico completo de todas as 40 posicoes (incluindo nao executados apos bloqueio)
const allHistoryRows = [];
for (const plat of PLATAFORMAS) {
  const blockedRun = execucoes.find(
    (e) => e.plataforma === plat.id && e.estado === "LIMITE_ATINGIDO"
  );
  for (const p of promptsData.prompts) {
    const e = execucoes.find(
      (r) => r.plataforma === plat.id && r.teste_numero === p.numero
    );
    if (e) {
      const modeloStr = e.modelo_alterado
        ? `${e.modelo_inicial} -> ${e.modelo_final} (MODELO_ALTERADO)`
        : e.modelo_final;
      const estadoStr = e.modelo_alterado ? `${e.estado} + MODELO_ALTERADO` : e.estado;
      const evidStr = [e.evidencia_screenshot, e.evidencia_resposta]
        .filter(Boolean)
        .map((fp) => `\`${fp}\``)
        .join(", ") || "N/D";
      const obs = [e.mensagem_bloqueio, e.observacoes].filter(Boolean).join(" | ") || "-";
      allHistoryRows.push(
        `| ${plat.nome} | ${e.plano} | ${modeloStr} | ${e.teste_codigo} | ${e.data} | ${e.horario_inicio_utc3.slice(11, 19)} | ${e.horario_termino_utc3.slice(11, 19)} | ${formatDuration(e.duracao_segundos)} | ${e.tokens_entrada} | ${e.tokens_saida ?? "N/D"} | ${e.metodo_contagem} | ${estadoStr} | ${obs.replace(/\|/g, "/")} | ${evidStr} |`
      );
    } else {
      const motivo = blockedRun
        ? `Não executado — bateria interrompida após \`LIMITE_ATINGIDO\` no ${blockedRun.teste_codigo} (regras #13 e #14)`
        : "Não executado";
      allHistoryRows.push(
        `| ${plat.nome} | Free | - | ${p.codigo} | - | - | - | - | - | - | nao_disponivel | NAO_EXECUTADO | ${motivo} | - |`
      );
    }
  }
}

const sClaude = summaries.find((s) => s.id === "claude");
const sGemini = summaries.find((s) => s.id === "gemini");
const sChatgpt = summaries.find((s) => s.id === "chatgpt");
const sKimi = summaries.find((s) => s.id === "kimi");

const md = `# Medição Empírica de Limites de Uso em IAs — Issue #19 (EnviePro)

> **Data da execução:** 14/12/2026 a 15/12/2026 (Fuso horário: Brasília, UTC-3)  
> **Última atualização:** ${state.atualizado_em}  
> **Escopo:** Benchmark empírico das versões gratuitas (Free) via interface web de Claude, Gemini, ChatGPT e Kimi aplicado ao contexto técnico do **EnviePro CRM**.

---

## 1. Objetivo do Experimento

Medir e documentar empiricamente o comportamento e os limites de utilização de quatro ferramentas de Inteligência Artificial em seus planos **gratuitos (Free)** via interface web, submetendo-as à mesma sequência padronizada de 10 tarefas técnicas reais do projeto **EnviePro CRM** (Issue #19 — *Playbook de IAs: limites, continuidade e migração entre ferramentas*).

Todos os resultados apresentados abaixo derivam exclusivamente de **execuções reais observadas**, acompanhadas de **capturas de tela**, **respostas salvas na íntegra** e **registros estruturados**, distinguindo rigorosamente fatos observados de estimativas calculadas.

---

## 2. Plataformas, Planos e Conversas Dedicadas

| Plataforma | Plano | Modelo/Modo Visível na UI | Canal Testado | Conversa Dedicada |
|---|---|---|---|---|
| **Claude** | Free | \`Sonnet 5.5 Médio\` (Chat) | Web (\`claude.ai\`) | \`${sClaude.url}\` |
| **Gemini** | Free | \`Auto\` (sem versão exibida na UI) | Web (\`gemini.google.com\`) | \`${sGemini.url}\` |
| **ChatGPT** | Free (\`Gratuito\`) | \`Auto (Gratuito)\` (sem seletor na UI) | Web (\`chatgpt.com\`) | \`${sChatgpt.url}\` |
| **Kimi** | Free | \`Instantâneo · Alto\` (\`K3.1 Pro\` na home) | Web (\`kimi.ai\`) | \`${sKimi.url}\` |

---

## 3. Parâmetros de Execução e Regras de Padronização

- **Total previsto:** 40 execuções (10 prompts na mesma ordem em cada plataforma).
- **Total efetivamente disparado:** 32 execuções (30 concluídas e 2 bloqueadas por restrição de uso; 8 não executadas em cumprimento às regras #13 e #14 de não insistir após bloqueio).
- **Carga de entrada:** alvo de ~1.000 tokens por prompt (faixa validada: 893 a 1.023 tokens, dentro da faixa aceitável de 800 a 1.200 tokens).
- **Idioma e fuso horário:** Português brasileiro (pt-BR), horários em Brasília (UTC-3).
- **Execução:** estritamente sequencial (sem disparos simultâneos), aguardando o término integral de cada resposta antes de enviar o próximo prompt, dentro de **uma única conversa dedicada por plataforma** (sem apagar histórico).
- **Conformidade:** exclusivamente contas e planos gratuitos; sem API paga; sem múltiplas contas; login feito manualmente pelo usuário; verificação anti-bot/CAPTCHA no Kimi resolvida manualmente pelo usuário; sem insistência após bloqueio.

---

## 4. Metodologia de Contagem de Tokens

A contagem de tokens foi tratada segundo três categorias:
1. **\`oficial\`:** quando disponibilizada diretamente pela plataforma *(nenhuma das quatro interfaces web gratuitas exibiu contagem oficial de tokens)*.
2. **\`estimada\`:** calculada offline de forma uniforme com \`gpt-tokenizer\` (codificação \`o200k_base\`) sobre o texto exato de cada prompt enviado e sobre o texto integral extraído de cada resposta concluída.
3. **\`nao_disponivel\` / \`estimada_entrada_saida_indisponivel\`:** aplicada quando não houve geração de saída (bloqueio antes de responder) ou quando o teste não foi executado.

> **Aviso metodológico obrigatório:** As somas de tokens de entrada e saída apresentadas neste documento são **estimativas por turno isolado** calculadas com uma régua comum (\`o200k_base\`). Elas **não representam o consumo interno faturado ou contabilizado** por cada plataforma, pois o reenvio acumulado do histórico da conversa a cada turno, prompts de sistema internos, etapas ocultas de raciocínio (*thinking/reasoning*) e mecanismos de cache alteram substancialmente o consumo real no servidor.

---

## 5. Descrição dos Dez Testes (Validados Antes da Execução)

Todos os prompts foram construídos com base no código real do repositório EnviePro (\`backend/\` em Go 1.27.4 + Gin + SQLite \`modernc.org/sqlite\` e \`frontend/\` em Next.js 16 + React 19 + TypeScript).

| Código | Teste | Tokens Estimados (\`o200k_base\`) | Palavras | Caracteres |
|---|---|---:|---:|---:|
${promptRows}
| **Total (10 prompts)** | **Bateria completa** | **9.405** | **4.206** | **33.040** |

---

## 6. Critérios de Classificação

- **\`CONCLUIDO\`:** a plataforma entregou a resposta integralmente sem interrupção técnica ou bloqueio de cota.
- **\`PARCIAL\`:** resposta interrompida ou incompleta.
- **\`LIMITE_ATINGIDO\`:** a plataforma apresentou restrição explícita de uso/cota ou bloqueio vinculado ao plano gratuito (a bateria na plataforma é interrompida imediatamente).
- **\`ERRO_TECNICO\`:** falha de rede, navegador ou plataforma sem evidência de limite de uso.
- **\`LIMITE_DE_CONTEXTO\`:** conversa atingiu restrição de janela de contexto sem esgotamento da cota de uso.
- **\`MODELO_ALTERADO\`:** troca automática de modelo observada na interface (registrada em conjunto com o estado).

Fórmula do índice de conclusão: \`(prompts concluídos / 10) × 100\`.  
*Este índice mede exclusivamente a conclusão da bateria nas condições definidas — não mede qualidade, profundidade ou inteligência do modelo.*

---

## 7. Tabela Comparativa Consolidada

| Plataforma | Prompts Concluídos | Índice de Conclusão | Volume de Tokens (Estimado/Informado) | Tempo Médio de Resposta (Concluídos) | Ocorrência de Limite | Horário do Bloqueio (UTC-3) | Horário de Restabelecimento (UTC-3) |
|---|---:|---:|---|---:|---|---|---|
${comparativeRows}

### Indicadores Complementares por Plataforma

| Plataforma | Executados | Concluídos | Parciais | Bloqueios (Limite) | Erros Técnicos | Limite de Contexto | Trocas de Modelo Visíveis | Tempo Total do Experimento |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
${metricsRows}

---

## 8. Histórico Detalhado das 40 Posições (Execuções + Não Executados)

*(Os registros estruturados completos também estão disponíveis em \`Docs/Teste_AI/resultados/execucoes.json\` e \`Docs/Teste_AI/resultados/execucoes.csv\`.)*

| Plataforma | Plano | Modelo | Teste | Data | Início (UTC-3) | Término (UTC-3) | Duração | Tokens In | Tokens Out | Contagem | Estado | Observações | Evidência |
|---|---|---|---|---|---|---|---:|---:|---:|---|---|---|---|
${allHistoryRows.join("\n")}

---

## 9. Limitações Metodológicas

1. **Tokenizer único (\`o200k_base\`) para arquiteturas distintas:** Claude, Gemini, ChatGPT e Kimi empregam tokenizers proprietários diferentes. A contagem serve como régua comparativa consistente entre as quatro plataformas, não como leitura oficial de faturamento.
2. **Raciocínio interno oculto e memória automática:** Claude (\`Sonnet 5.5 Médio\`), ChatGPT (em parte dos turnos, ex.: *"Pensou por 9s"*, *"Pensou por 27s"*) e Kimi (*"Raciocinando..."*) consomem tokens adicionais em cadeias de pensamento ocultas — e o Claude ainda executou atualizações automáticas de memória (\`enviepro-crm.md\`) em todos os turnos — cujo volume exato não é exposto na interface.
3. **Limites dinâmicos e dependência de horário/carga:** planos gratuitos variam conforme a demanda global dos servidores. Isso ficou explicitamente evidente no **Kimi**, cujo bloqueio no T05 decorreu de restrição de capacidade/prioridade (*"Muitas pessoas estão conversando com o Kimi agora"*), diferindo do limite de janela temporal do **Claude** (*"limite de 5 horas · Redefinição às 04:00"*).
4. **Acúmulo progressivo de contexto na mesma conversa:** manter 10 prompts extensos na mesma thread amplia o contexto reenviado a cada turno. No ChatGPT, embora não tenha havido bloqueio, a interface exibiu já no T02 o alerta de que detalhes anteriores podem ser esquecidos em conversas longas no plano Free.
5. **Opacidade de troca silenciosa de modelo:** Gemini (\`Auto\`) e ChatGPT (\`Auto (Gratuito)\`) não expõem o identificador exato do modelo subjacente por turno na UI gratuita; portanto, registra-se que *nenhuma troca de modelo foi informada ou visível na interface*, sem que seja possível auditar eventual roteamento silencioso no servidor.
6. **Imprecisões pontuais de timestamp por timeout de polling:** em três execuções específicas (\`Claude T03\`, \`Claude T05\` e \`Kimi T04\`), houve timeout temporário no conector do navegador durante o streaming/espera; os horários exatos afetados foram devidamente sinalizados nas observações do histórico detalhado.
7. **Intervenção humana legítima no Kimi:** antes do \`Kimi T04\`, a plataforma exibiu uma verificação humana/anti-bot, resolvida manualmente pelo usuário antes da retomada, além de um \`OP_TIMEOUT\` no conector durante o streaming de \`T04\` resolvido por recarregamento manual da página (sem reenvio duplicado).

---

## 10. Relatório Final Comparativo (Conclusões para a Issue #19)

### 10.1 Qual plataforma concluiu mais testes?
- **Empate em 1º lugar (10/10 — 100%):** **Gemini (Free)** e **ChatGPT (Free)** concluíram integralmente todos os 10 prompts da bateria sem atingir bloqueio de cota (\`10/10 — limite não atingido durante a bateria de testes\`).
- **3º lugar (6/10 — 60%):** **Claude (Free)** concluiu 6 prompts (\`T01\` a \`T06\`) e atingiu o limite de 5 horas durante o processamento do \`T07\`.
- **4º lugar (4/10 — 40%):** **Kimi (Free)** concluiu 4 prompts (\`T01\` a \`T04\`) e foi bloqueado por restrição de capacidade/prioridade do plano gratuito ao tentar enviar o \`T05\`.

### 10.2 Qual plataforma apresentou restrições primeiro?
- **Em volume de tarefas concluídas (menos prompts antes do bloqueio):** **Kimi (Free)** apresentou restrição mais cedo na bateria — bloqueado no **5º prompt (\`T05\`)**, após apenas 4 respostas concluídas (~3.723 tokens de entrada concluídos e ~17.677 tokens de saída estimados), precedido ainda por uma verificação anti-bot manual antes do \`T04\`.
- **Em ordem cronológica absoluta do experimento:** como a execução foi sequencial (Claude → Gemini → ChatGPT → Kimi), **Claude (Free)** foi a primeira plataforma a registrar bloqueio no relógio — às **\`2026-12-14 23:43:50-03:00\`** no **7º prompt (\`T07\`)**, após aviso prévio de >90% da cota de 5 horas já no encerramento do \`T06\`. O **Kimi (Free)** registrou seu bloqueio às **\`2026-12-15 01:29:13-03:00\`**.

### 10.3 Principais diferenças comportamentais observadas
1. **Volume de saída e profundidade técnica (estimativa \`o200k_base\`):**
   - **ChatGPT (Free)** produziu o maior volume total de saída: **${sChatgpt.tokensOutTotal.toLocaleString("pt-BR")} tokens estimados** em ${sChatgpt.concluidos} respostas (média de ~${Math.round(sChatgpt.tokensOutTotal / sChatgpt.concluidos).toLocaleString("pt-BR")} tokens/resposta), mantendo velocidade alta e consistente (**~${sChatgpt.avgDuration.toFixed(1)}s** de média por resposta), mas exibindo anúncios patrocinados abaixo das respostas, um alerta informativo de perda de contexto a partir do \`T02\` e um modal de teste A/B no \`T09\`.
   - **Claude (Free)** produziu respostas extensas e densas com código detalhado (**${sClaude.tokensOutTotal.toLocaleString("pt-BR")} tokens estimados** em ${sClaude.concluidos} respostas; média de ~${Math.round(sClaude.tokensOutTotal / sClaude.concluidos).toLocaleString("pt-BR")} tokens/resposta), com tempo médio bem mais alto (**~${sClaude.avgDuration.toFixed(1)}s** por resposta, devido a raciocínio longo + atualização automática de memória), esgotando rapidamente a janela gratuita de 5 horas no \`T07\`.
   - **Kimi (Free)** também entregou respostas técnicas detalhadas com código (**${sKimi.tokensOutTotal.toLocaleString("pt-BR")} tokens estimados** em ${sKimi.concluidos} respostas; média de ~${Math.round(sKimi.tokensOutTotal / sKimi.concluidos).toLocaleString("pt-BR")} tokens/resposta) e tempo médio alto (**~${sKimi.avgDuration.toFixed(1)}s**), mas apresentou maior fricção operacional no plano Free (verificação anti-bot no \`T04\` e bloqueio por congestionamento/upgrade no \`T05\`).
   - **Gemini (Free)** foi de longe o mais rápido (**~${sGemini.avgDuration.toFixed(1)}s** de média), porém com respostas muito mais curtas e conceituais (**${sGemini.tokensOutTotal.toLocaleString("pt-BR")} tokens estimados** no total dos ${sGemini.concluidos} testes; média de ~${Math.round(sGemini.tokensOutTotal / sGemini.concluidos).toLocaleString("pt-BR")} tokens/resposta — cerca de 15× menor que o ChatGPT), além de duas anomalias qualitativas importantes na reta final: transição/reinício abrupto no texto do \`T08\` e uma recusa indevida no \`T10\` (*"Sou uma IA com base em texto. Isso está além das minhas capacidades."*).
2. **Natureza distinta dos bloqueios observados:**
   - **Claude:** bloqueio determinístico por **cota de janela temporal (5 horas)**, com aviso antecipado (>90% no \`T06\`) e horário explícito de redefinição (\`15/12 às 04:00-03:00\`).
   - **Kimi:** bloqueio por **saturação/prioridade de fila do plano gratuito** (*"Muitas pessoas estão conversando com o Kimi agora. Assine para ter acesso prioritário dedicado."*), sem previsão de horário de liberação.

### 10.4 Quais limites não puderam ser medidos
- **Limite máximo do Gemini (Free):** não atingido durante os 10 prompts (\`10/10\`).
- **Limite máximo do ChatGPT (Free):** não atingido durante os 10 prompts (\`10/10\`), tampouco foi observada queda explícita de modelo na UI.
- **Horário real de restabelecimento pós-bloqueio do Claude e do Kimi:** o experimento encerrou às ~\`01:30-03:00\`; no Claude, a interface informou previsão de reset às \`04:00-03:00\` (não verificado empiricamente após esse horário); no Kimi, não houve previsão informada. Caso seja verificado posteriormente, pode ser registrado via \`node automacao/record-reset.mjs\`.

### 10.5 O que é dado oficial vs. estimativa
- **Dados diretamente observados / oficiais da UI (com evidência em imagem e texto):** número de prompts concluídos, estado de cada execução, horários de início/término e bloqueio (UTC-3), modelos/modos exibidos na interface, texto literal dos banners/modais de bloqueio e avisos de contexto, previsão de reset exibida pelo Claude (\`04:00\`) e respostas integrais salvas em \`Docs/Teste_AI/evidencias/\`.
- **Dados estimados:** todas as contagens de tokens de entrada e saída (\`gpt-tokenizer/o200k_base\`), uma vez que nenhuma das quatro plataformas expõe contador oficial de tokens na interface web gratuita. Também são aproximados/inferidos os três horários pontuais marcados nas observações (\`Claude T03\` término, \`Claude T05\` início e \`Kimi T04\` término).

### 10.6 Cuidados e limitações antes de repetir o experimento
- Executar em **faixas de horário comparáveis** (horário comercial vs. madrugada afeta fortemente bloqueios por carga como o do Kimi e cotas dinâmicas do Claude/ChatGPT).
- Garantir **contas zeradas de uso prévio** na janela de 5h/24h antes de iniciar (especialmente no Claude e no ChatGPT).
- Desativar recursos automáticos opcionais quando o objetivo for isolar contexto puro (ex.: a função de memória automática do Claude gravou \`enviepro-crm.md\` em todos os turnos).
- Para descobrir o teto real de **Gemini (Free)** e **ChatGPT (Free)**, será necessária uma bateria estendida (>10 prompts ou múltiplos ciclos consecutivos) ou prompts com solicitação explícita de saída longa no Gemini.
- Manter sempre o **registro de continuidade (Handoff)** pronto antes de atingir 80–90% de cota (como demonstrado pelo aviso de >90% no Claude \`T06\` imediatamente antes do bloqueio no \`T07\`), consolidando uma prática prática direta para o Playbook da Issue #19.
`;

fs.writeFileSync(reportPath, md, "utf8");
console.log("Relatorio consolidado gerado com sucesso em:", reportPath);
