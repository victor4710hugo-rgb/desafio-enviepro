# Automação e Registro do Benchmark de IAs (Issue #19 — EnviePro)

Estrutura isolada em `Docs/Teste_AI/` para validar prompts, registrar as 40 execuções sequenciais nas interfaces web gratuitas (Claude, Gemini, ChatGPT e Kimi), armazenar evidências e gerar o relatório consolidado em `Docs/Teste_AI/medicao-limites-ias.md`.

## Estrutura de Pastas

- `automacao/`
  - `prompts-enviepro.json`: os 10 prompts padronizados com contexto técnico do EnviePro.
  - `validate-prompts.mjs`: valida se todos os prompts estão na faixa de 800 a 1.200 tokens (`gpt-tokenizer/o200k_base`).
  - `record-run.mjs`: registra cada execução individual, evita duplicidade ao retomar, bloqueia novas execuções após `LIMITE_ATINGIDO` e exporta JSON + CSV.
  - `record-reset.mjs`: registra manualmente o horário (e evidência opcional) de restabelecimento da cota.
  - `generate-report.mjs`: consolida métricas, tabelas comparativas e histórico em `Docs/Teste_AI/medicao-limites-ias.md`.
- `resultados/`
  - `state.json`: estado de andamento e retomada por plataforma.
  - `execucoes.json` e `execucoes.csv`: histórico estruturado das execuções.
- `evidencias/`
  - Subpastas `claude/`, `gemini/`, `chatgpt/` e `kimi/` para capturas de tela e respostas salvas.

## Instalação

```powershell
cd C:\projetos\desafio-enviepro\Docs\Teste_AI\automacao
npm install
```

## Uso

1. **Validar os 10 prompts antes de iniciar:**
   ```powershell
   npm run validate
   ```
2. **Inicializar arquivos de estado (se ainda não existirem):**
   ```powershell
   node record-run.mjs --init
   ```
3. **Registrar uma execução:**
   ```powershell
   node record-run.mjs `
     --plataforma claude `
     --teste 1 `
     --inicio "2026-12-14T23:10:00-03:00" `
     --termino "2026-12-14T23:10:42-03:00" `
     --modelo-inicial "Claude Sonnet 4.6" `
     --modelo-final "Claude Sonnet 4.6" `
     --estado CONCLUIDO `
     --resposta-file "..\evidencias\claude\T01_resposta.md" `
     --evidencia "evidencias/claude/T01_concluido.png"
   ```
4. **Registrar restabelecimento manual de cota:**
   ```powershell
   node record-reset.mjs --plataforma claude --horario "2026-12-15T04:10:00-03:00" --evidencia "evidencias/claude/restabelecimento.png"
   ```
5. **Gerar/atualizar o relatório Markdown:**
   ```powershell
   npm run report
   ```
