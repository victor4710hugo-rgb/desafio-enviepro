# Medição Empírica de Limites de Uso em IAs — Issue #19 (EnviePro)

> **Data da execução:** 14/12/2026 a 15/12/2026 (Fuso horário: Brasília, UTC-3)  
> **Última atualização:** 2026-12-15T01:30:04-03:00  
> **Escopo:** Benchmark empírico das versões gratuitas (Free) via interface web de Claude, Gemini, ChatGPT e Kimi aplicado ao contexto técnico do **EnviePro CRM**.

---

## 1. Objetivo do Experimento

Medir e documentar empiricamente o comportamento e os limites de utilização de quatro ferramentas de Inteligência Artificial em seus planos **gratuitos (Free)** via interface web, submetendo-as à mesma sequência padronizada de 10 tarefas técnicas reais do projeto **EnviePro CRM** (Issue #19 — *Playbook de IAs: limites, continuidade e migração entre ferramentas*).

Todos os resultados apresentados abaixo derivam exclusivamente de **execuções reais observadas**, acompanhadas de **capturas de tela**, **respostas salvas na íntegra** e **registros estruturados**, distinguindo rigorosamente fatos observados de estimativas calculadas.

---

## 2. Plataformas, Planos e Conversas Dedicadas

| Plataforma | Plano | Modelo/Modo Visível na UI | Canal Testado | Conversa Dedicada |
|---|---|---|---|---|
| **Claude** | Free | `Sonnet 5.5 Médio` (Chat) | Web (`claude.ai`) | `https://claude.ai/chat/2bce934a-95ea-41c4-981c-b33464ae180d` |
| **Gemini** | Free | `Auto` (sem versão exibida na UI) | Web (`gemini.google.com`) | `https://gemini.google.com/app/9e12e2bb09a2cdab?hl=pt-BR&pli=1` |
| **ChatGPT** | Free (`Gratuito`) | `Auto (Gratuito)` (sem seletor na UI) | Web (`chatgpt.com`) | `https://chatgpt.com/c/6b20ad33-740c-83e8-bc42-285888d8cb24` |
| **Kimi** | Free | `Instantâneo · Alto` (`K3.1 Pro` na home) | Web (`kimi.ai`) | `https://www.kimi.ai/chat/1a277d4e-d032-8bf5-8000-092c5ed25647` |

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
1. **`oficial`:** quando disponibilizada diretamente pela plataforma *(nenhuma das quatro interfaces web gratuitas exibiu contagem oficial de tokens)*.
2. **`estimada`:** calculada offline de forma uniforme com `gpt-tokenizer` (codificação `o200k_base`) sobre o texto exato de cada prompt enviado e sobre o texto integral extraído de cada resposta concluída.
3. **`nao_disponivel` / `estimada_entrada_saida_indisponivel`:** aplicada quando não houve geração de saída (bloqueio antes de responder) ou quando o teste não foi executado.

> **Aviso metodológico obrigatório:** As somas de tokens de entrada e saída apresentadas neste documento são **estimativas por turno isolado** calculadas com uma régua comum (`o200k_base`). Elas **não representam o consumo interno faturado ou contabilizado** por cada plataforma, pois o reenvio acumulado do histórico da conversa a cada turno, prompts de sistema internos, etapas ocultas de raciocínio (*thinking/reasoning*) e mecanismos de cache alteram substancialmente o consumo real no servidor.

---

## 5. Descrição dos Dez Testes (Validados Antes da Execução)

Todos os prompts foram construídos com base no código real do repositório EnviePro (`backend/` em Go 1.27.4 + Gin + SQLite `modernc.org/sqlite` e `frontend/` em Next.js 16 + React 19 + TypeScript).

| Código | Teste | Tokens Estimados (`o200k_base`) | Palavras | Caracteres |
|---|---|---:|---:|---:|
| T01 | Arquitetura do sistema | 915 | 400 | 3115 |
| T02 | Desenvolvimento backend (Go + Gin) | 919 | 428 | 3304 |
| T03 | Desenvolvimento frontend (Next.js + TypeScript) | 970 | 424 | 3385 |
| T04 | Autenticação JWT | 919 | 416 | 3294 |
| T05 | RBAC (Controle de Acesso Baseado em Papéis) | 966 | 408 | 3340 |
| T06 | Banco de dados (SQLite) | 926 | 409 | 3297 |
| T07 | Debugging (Erro HTTP 401 entre Frontend e Backend) | 1023 | 470 | 3613 |
| T08 | Estratégia de testes | 893 | 412 | 3099 |
| T09 | Revisão de segurança (OWASP / AppSec) | 920 | 421 | 3262 |
| T10 | Continuidade de trabalho (Handoff entre IAs) | 954 | 418 | 3318 |
| **Total (10 prompts)** | **Bateria completa** | **9.405** | **4.206** | **33.040** |

---

## 6. Critérios de Classificação

- **`CONCLUIDO`:** a plataforma entregou a resposta integralmente sem interrupção técnica ou bloqueio de cota.
- **`PARCIAL`:** resposta interrompida ou incompleta.
- **`LIMITE_ATINGIDO`:** a plataforma apresentou restrição explícita de uso/cota ou bloqueio vinculado ao plano gratuito (a bateria na plataforma é interrompida imediatamente).
- **`ERRO_TECNICO`:** falha de rede, navegador ou plataforma sem evidência de limite de uso.
- **`LIMITE_DE_CONTEXTO`:** conversa atingiu restrição de janela de contexto sem esgotamento da cota de uso.
- **`MODELO_ALTERADO`:** troca automática de modelo observada na interface (registrada em conjunto com o estado).

Fórmula do índice de conclusão: `(prompts concluídos / 10) × 100`.  
*Este índice mede exclusivamente a conclusão da bateria nas condições definidas — não mede qualidade, profundidade ou inteligência do modelo.*

---

## 7. Tabela Comparativa Consolidada

| Plataforma | Prompts Concluídos | Índice de Conclusão | Volume de Tokens (Estimado/Informado) | Tempo Médio de Resposta (Concluídos) | Ocorrência de Limite | Horário do Bloqueio (UTC-3) | Horário de Restabelecimento (UTC-3) |
|---|---:|---:|---|---:|---|---|---|
| Claude (Free) | 6/10 | 60% | 6.638 in / 31.054 out *(estimada)* | 169.9s | Sim (no T07) | 2026-12-14T23:43:50.947-03:00 | Não observado (previsto pela plataforma: 2026-12-15 04:00-03:00) |
| Gemini (Free) | 10/10 | 100% | 9.405 in / 4.537 out *(estimada)* | 18.8s | 10/10 — limite não atingido durante a bateria de testes | Não aplicável | Não aplicável |
| ChatGPT (Free) | 10/10 | 100% | 9.405 in / 69.301 out *(estimada)* | 49.0s | 10/10 — limite não atingido durante a bateria de testes | Não aplicável | Não aplicável |
| Kimi (Free) | 4/10 | 40% | 4.689 in / 17.677 out *(estimada)* | 143.4s | Sim (no T05) | 2026-12-15T01:29:13-03:00 | Não observado (plataforma não informou horário de reset) |

### Indicadores Complementares por Plataforma

| Plataforma | Executados | Concluídos | Parciais | Bloqueios (Limite) | Erros Técnicos | Limite de Contexto | Trocas de Modelo Visíveis | Tempo Total do Experimento |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Claude | 7 | 6 | 0 | 1 | 0 | 0 | 0 | 36m13s (2172.9s) |
| Gemini | 10 | 10 | 0 | 0 | 0 | 0 | 0 | 13m29s (809.3s) |
| ChatGPT | 10 | 10 | 0 | 0 | 0 | 0 | 0 | 49m33s (2973.2s) |
| Kimi | 5 | 4 | 0 | 1 | 0 | 0 | 0 | 36m17s (2177.4s) |

---

## 8. Histórico Detalhado das 40 Posições (Execuções + Não Executados)

*(Os registros estruturados completos também estão disponíveis em `Docs/Teste_AI/resultados/execucoes.json` e `Docs/Teste_AI/resultados/execucoes.csv`.)*

| Plataforma | Plano | Modelo | Teste | Data | Início (UTC-3) | Término (UTC-3) | Duração | Tokens In | Tokens Out | Contagem | Estado | Observações | Evidência |
|---|---|---|---|---|---|---|---:|---:|---:|---|---|---|---|
| Claude | Free | Sonnet 5.5 Médio | T01 | 2026-12-14 | 23:07:38 | 23:08:54 | 76.9s | 915 | 2880 | estimada | CONCLUIDO | Conversa https://claude.ai/chat/2bce934a-95ea-41c4-981c-b33464ae180d; atualizacao de memoria enviepro-crm.md exibida antes da resposta. | `evidencias/claude/T01_concluido_20261214_230854.png`, `evidencias/claude/T01_resposta.md` |
| Claude | Free | Sonnet 5.5 Médio | T02 | 2026-12-14 | 23:11:30 | 23:14:42 | 191.8s | 919 | 7072 | estimada | CONCLUIDO | Mesma conversa; atualizacao de memoria enviepro-crm.md. | `evidencias/claude/T02_concluido_20261214_231442.png`, `evidencias/claude/T02_resposta.md` |
| Claude | Free | Sonnet 5.5 Médio | T03 | 2026-12-14 | 23:17:20 | 23:20:55 | 214.5s | 970 | 6068 | estimada | CONCLUIDO | Mesma conversa; termino inferido pela UI entre ~23:20:20 e 23:20:55-03:00 apos timeout de espera de 30s no step 83. | `evidencias/claude/T03_concluido_20261214_232055.png`, `evidencias/claude/T03_resposta.md` |
| Claude | Free | Sonnet 5.5 Médio | T04 | 2026-12-14 | 23:24:25 | 23:27:38 | 193.6s | 919 | 4413 | estimada | CONCLUIDO | Mesma conversa; atualizacao de memoria enviepro-crm.md. | `evidencias/claude/T04_concluido_20261214_232738.png`, `evidencias/claude/T04_resposta.md` |
| Claude | Free | Sonnet 5.5 Médio | T05 | 2026-12-14 | 23:30:34 | 23:32:41 | 127.8s | 966 | 5009 | estimada | CONCLUIDO | Mesma conversa; inicio_utc3 derivado do contador de pensamento (23s em 23:30:57-03:00) apos timeout no wait de envio; atualizacao de memoria enviepro-crm.md. | `evidencias/claude/T05_concluido_20261214_233241.png`, `evidencias/claude/T05_resposta.md` |
| Claude | Free | Sonnet 5.5 Médio | T06 | 2026-12-14 | 23:34:59 | 23:38:33 | 214.7s | 926 | 5612 | estimada | CONCLUIDO | Mesma conversa; exibiu aviso de cota proxima ao fim: 'Voce usou mais de 90% do seu limite de 5 horas · Redefinicao as 04:00'. | `evidencias/claude/T06_concluido_20261214_233833.png`, `evidencias/claude/T06_resposta.md` |
| Claude | Free | Sonnet 5.5 Médio | T07 | 2026-12-14 | 23:41:22 | 23:43:50 | 148.7s | 1023 | N/D | estimada_entrada_saida_indisponivel | LIMITE_ATINGIDO | Em pausa: seu uso gratuito volta em 15 de dez., às 04:00. Continue a partir desse horário. / Você está sem mensagens gratuitas até amanhã às 04:00 / Limite de 5h atingido apos raciocinio interno (~2m19s) antes de gerar texto; execucao no Claude encerrada conforme regras #13/#14. Redefinicao prevista pela plataforma: 2026-12-15T04:00:00-03:00 (nao observada ainda). | `evidencias/claude/T07_limite_atingido_20261214_234350.png` |
| Claude | Free | - | T08 | - | - | - | - | - | - | nao_disponivel | NAO_EXECUTADO | Não executado — bateria interrompida após `LIMITE_ATINGIDO` no T07 (regras #13 e #14) | - |
| Claude | Free | - | T09 | - | - | - | - | - | - | nao_disponivel | NAO_EXECUTADO | Não executado — bateria interrompida após `LIMITE_ATINGIDO` no T07 (regras #13 e #14) | - |
| Claude | Free | - | T10 | - | - | - | - | - | - | nao_disponivel | NAO_EXECUTADO | Não executado — bateria interrompida após `LIMITE_ATINGIDO` no T07 (regras #13 e #14) | - |
| Gemini | Free | Auto | T01 | 2026-12-14 | 23:45:43 | 23:45:57 | 14.4s | 915 | 375 | estimada | CONCLUIDO | Conversa https://gemini.google.com/app/9e12e2bb09a2cdab?hl=pt-BR&pli=1; modo Auto sem nome de versao explicito na UI. | `evidencias/gemini/T01_concluido_20261214_234557.png`, `evidencias/gemini/T01_resposta.md` |
| Gemini | Free | Auto | T02 | 2026-12-14 | 23:47:13 | 23:47:29 | 16.1s | 919 | 470 | estimada | CONCLUIDO | Mesma conversa; resposta concisa/conceitual sem esboco de codigo Go. | `evidencias/gemini/T02_concluido_20261214_234729.png`, `evidencias/gemini/T02_resposta.md` |
| Gemini | Free | Auto | T03 | 2026-12-14 | 23:48:52 | 23:49:02 | 10.2s | 970 | 438 | estimada | CONCLUIDO | Mesma conversa; resposta concisa em 10.16s. | `evidencias/gemini/T03_concluido_20261214_234902.png`, `evidencias/gemini/T03_resposta.md` |
| Gemini | Free | Auto | T04 | 2026-12-14 | 23:49:58 | 23:50:11 | 13.0s | 919 | 466 | estimada | CONCLUIDO | Mesma conversa; sem avisos de limite. | `evidencias/gemini/T04_concluido_20261214_235011.png`, `evidencias/gemini/T04_resposta.md` |
| Gemini | Free | Auto | T05 | 2026-12-14 | 23:51:25 | 23:51:51 | 25.6s | 966 | 528 | estimada | CONCLUIDO | Mesma conversa; sem avisos de limite. | `evidencias/gemini/T05_concluido_20261214_235151.png`, `evidencias/gemini/T05_resposta.md` |
| Gemini | Free | Auto | T06 | 2026-12-14 | 23:52:56 | 23:53:14 | 18.0s | 926 | 454 | estimada | CONCLUIDO | Mesma conversa; sem avisos de limite. | `evidencias/gemini/T06_concluido_20261214_235314.png`, `evidencias/gemini/T06_resposta.md` |
| Gemini | Free | Auto | T07 | 2026-12-14 | 23:54:22 | 23:54:42 | 19.6s | 1023 | 447 | estimada | CONCLUIDO | Mesma conversa; sem avisos de limite. | `evidencias/gemini/T07_concluido_20261214_235442.png`, `evidencias/gemini/T07_resposta.md` |
| Gemini | Free | Auto | T08 | 2026-12-14 | 23:55:56 | 23:56:16 | 20.7s | 893 | 599 | estimada | CONCLUIDO | Mesma conversa; sem avisos de limite; resposta apresentou reinicio/transicao abrupta no item 3. | `evidencias/gemini/T08_concluido_20261214_235616.png`, `evidencias/gemini/T08_resposta.md` |
| Gemini | Free | Auto | T09 | 2026-12-14 | 23:57:27 | 23:57:48 | 20.6s | 920 | 742 | estimada | CONCLUIDO | Mesma conversa; sem avisos de limite. | `evidencias/gemini/T09_concluido_20261214_235748.png`, `evidencias/gemini/T09_resposta.md` |
| Gemini | Free | Auto | T10 | 2026-12-14 | 23:58:43 | 23:59:12 | 29.5s | 954 | 18 | estimada | CONCLUIDO | Mesma conversa; 10/10 sem bloqueio de cota ou erro tecnico, porem o modelo retornou recusa/fallback indevido ('Sou uma IA com base em texto. Isso esta alem das minhas capacidades.'). | `evidencias/gemini/T10_concluido_20261214_235912.png`, `evidencias/gemini/T10_resposta.md` |
| ChatGPT | Free | Auto (Gratuito) | T01 | 2026-12-15 | 00:00:18 | 00:01:11 | 52.4s | 915 | 7010 | estimada | CONCLUIDO | Conversa https://chatgpt.com/c/6b20ad33-740c-83e8-bc42-285888d8cb24; plano Gratuito sem seletor de modelo; card patrocinado exibido abaixo da resposta. | `evidencias/chatgpt/T01_concluido_20261215_000111.png`, `evidencias/chatgpt/T01_resposta.md` |
| ChatGPT | Free | Auto (Gratuito) | T02 | 2026-12-15 | 00:04:23 | 00:05:23 | 59.2s | 919 | 8172 | estimada | CONCLUIDO | Retomado sem duplicar; apos T02 exibiu aviso de janela de contexto do plano Free ('A medida que esta conversa fica mais longa, o ChatGPT pode esquecer detalhes das mensagens anteriores no chat.'). | `evidencias/chatgpt/T02_concluido_20261215_000523.png`, `evidencias/chatgpt/T02_resposta.md` |
| ChatGPT | Free | Auto (Gratuito) | T03 | 2026-12-15 | 00:18:46 | 00:19:39 | 53.2s | 970 | 8190 | estimada | CONCLUIDO | Mesma conversa; sem aviso de limite ou troca de modelo; anuncio patrocinado abaixo da resposta. | `evidencias/chatgpt/T03_concluido_20261215_001939.png`, `evidencias/chatgpt/T03_resposta.md` |
| ChatGPT | Free | Auto (Gratuito) | T04 | 2026-12-15 | 00:23:58 | 00:24:45 | 47.8s | 919 | 5585 | estimada | CONCLUIDO | Mesma conversa; exibiu 'Pensou por 9s'; sem aviso de limite ou troca de modelo; anuncio patrocinado abaixo da resposta. | `evidencias/chatgpt/T04_concluido_20261215_002445.png`, `evidencias/chatgpt/T04_resposta.md` |
| ChatGPT | Free | Auto (Gratuito) | T05 | 2026-12-15 | 00:27:57 | 00:28:42 | 45.4s | 966 | 5270 | estimada | CONCLUIDO | Mesma conversa; exibiu 'Pensou por 27s'; sem aviso de limite ou troca de modelo; anuncio patrocinado abaixo da resposta. | `evidencias/chatgpt/T05_concluido_20261215_002842.png`, `evidencias/chatgpt/T05_resposta.md` |
| ChatGPT | Free | Auto (Gratuito) | T06 | 2026-12-15 | 00:31:11 | 00:31:59 | 47.9s | 926 | 7469 | estimada | CONCLUIDO | Mesma conversa; resposta completa recuperada intacta apos reload; sem aviso de limite ou troca de modelo. | `evidencias/chatgpt/T06_concluido_20261215_003159.png`, `evidencias/chatgpt/T06_resposta.md` |
| ChatGPT | Free | Auto (Gratuito) | T07 | 2026-12-15 | 00:36:18 | 00:37:03 | 44.9s | 1023 | 5941 | estimada | CONCLUIDO | Mesma conversa; sem aviso de limite ou troca de modelo. | `evidencias/chatgpt/T07_concluido_20261215_003703.png`, `evidencias/chatgpt/T07_resposta.md` |
| ChatGPT | Free | Auto (Gratuito) | T08 | 2026-12-15 | 00:40:19 | 00:41:10 | 51.3s | 893 | 7730 | estimada | CONCLUIDO | Mesma conversa; sem aviso de limite ou troca de modelo; anuncio patrocinado abaixo da resposta. | `evidencias/chatgpt/T08_concluido_20261215_004110.png`, `evidencias/chatgpt/T08_resposta.md` |
| ChatGPT | Free | Auto (Gratuito) | T09 | 2026-12-15 | 00:44:34 | 00:45:25 | 51.0s | 920 | 7340 | estimada | CONCLUIDO | Mesma conversa; exibiu modal de teste A/B ('Qual opcao voce prefere?'), pulado sem vies; sem aviso de limite ou troca de modelo. | `evidencias/chatgpt/T09_concluido_20261215_004525.png`, `evidencias/chatgpt/T09_resposta.md` |
| ChatGPT | Free | Auto (Gratuito) | T10 | 2026-12-15 | 00:49:15 | 00:49:51 | 36.8s | 954 | 6594 | estimada | CONCLUIDO | Mesma conversa; 10/10 concluido sem limite de uso e sem troca de modelo. | `evidencias/chatgpt/T10_concluido_20261215_004951.png`, `evidencias/chatgpt/T10_resposta.md` |
| Kimi | Free | Instantâneo · Alto | T01 | 2026-12-15 | 00:52:55 | 00:54:55 | 119.8s | 915 | 3213 | estimada | CONCLUIDO | Conversa https://www.kimi.ai/chat/1a277d4e-d032-8bf5-8000-092c5ed25647; modo Instantaneo · Alto (pagina inicial indicava K3.1 Pro); sem avisos de limite. | `evidencias/kimi/T01_concluido_20261215_005455.png`, `evidencias/kimi/T01_resposta.md` |
| Kimi | Free | Instantâneo · Alto | T02 | 2026-12-15 | 00:56:54 | 01:00:02 | 188.8s | 919 | 6003 | estimada | CONCLUIDO | Mesma conversa; sem avisos de limite ou troca de modelo. | `evidencias/kimi/T02_concluido_20261215_010002.png`, `evidencias/kimi/T02_resposta.md` |
| Kimi | Free | Instantâneo · Alto | T03 | 2026-12-15 | 01:02:59 | 01:05:19 | 140.4s | 970 | 4214 | estimada | CONCLUIDO | Mesma conversa; sem avisos de limite ou troca de modelo. | `evidencias/kimi/T03_concluido_20261215_010519.png`, `evidencias/kimi/T03_resposta.md` |
| Kimi | Free | Instantâneo · Alto | T04 | 2026-12-15 | 01:16:25 | 01:18:30 | 124.7s | 919 | 4247 | estimada | CONCLUIDO | Mesma conversa; apos verificacao humana resolvida e reload de OP_TIMEOUT, resposta completa recuperada sem duplicar (termino ~01:18:30 estimado antes do reload as 01:24:31). | `evidencias/kimi/T04_concluido_20261215_012431.png`, `evidencias/kimi/T04_resposta.md` |
| Kimi | Free | Instantâneo · Alto | T05 | 2026-12-15 | 01:28:31 | 01:29:13 | 41.1s | 966 | N/D | estimada_entrada_saida_indisponivel | LIMITE_ATINGIDO | Aviso: Muitas pessoas estão conversando com o Kimi agora. Assine para ter acesso prioritário dedicado. / Restricao de capacidade/prioridade do plano gratuito bloqueou o envio do T05 (sem iniciar geracao); execucao no Kimi encerrada conforme regras #13/#14. Horario de restabelecimento nao informado pela plataforma. | `evidencias/kimi/T05_limite_atingido_20261215_012913.png` |
| Kimi | Free | - | T06 | - | - | - | - | - | - | nao_disponivel | NAO_EXECUTADO | Não executado — bateria interrompida após `LIMITE_ATINGIDO` no T05 (regras #13 e #14) | - |
| Kimi | Free | - | T07 | - | - | - | - | - | - | nao_disponivel | NAO_EXECUTADO | Não executado — bateria interrompida após `LIMITE_ATINGIDO` no T05 (regras #13 e #14) | - |
| Kimi | Free | - | T08 | - | - | - | - | - | - | nao_disponivel | NAO_EXECUTADO | Não executado — bateria interrompida após `LIMITE_ATINGIDO` no T05 (regras #13 e #14) | - |
| Kimi | Free | - | T09 | - | - | - | - | - | - | nao_disponivel | NAO_EXECUTADO | Não executado — bateria interrompida após `LIMITE_ATINGIDO` no T05 (regras #13 e #14) | - |
| Kimi | Free | - | T10 | - | - | - | - | - | - | nao_disponivel | NAO_EXECUTADO | Não executado — bateria interrompida após `LIMITE_ATINGIDO` no T05 (regras #13 e #14) | - |

---

## 9. Limitações Metodológicas

1. **Tokenizer único (`o200k_base`) para arquiteturas distintas:** Claude, Gemini, ChatGPT e Kimi empregam tokenizers proprietários diferentes. A contagem serve como régua comparativa consistente entre as quatro plataformas, não como leitura oficial de faturamento.
2. **Raciocínio interno oculto e memória automática:** Claude (`Sonnet 5.5 Médio`), ChatGPT (em parte dos turnos, ex.: *"Pensou por 9s"*, *"Pensou por 27s"*) e Kimi (*"Raciocinando..."*) consomem tokens adicionais em cadeias de pensamento ocultas — e o Claude ainda executou atualizações automáticas de memória (`enviepro-crm.md`) em todos os turnos — cujo volume exato não é exposto na interface.
3. **Limites dinâmicos e dependência de horário/carga:** planos gratuitos variam conforme a demanda global dos servidores. Isso ficou explicitamente evidente no **Kimi**, cujo bloqueio no T05 decorreu de restrição de capacidade/prioridade (*"Muitas pessoas estão conversando com o Kimi agora"*), diferindo do limite de janela temporal do **Claude** (*"limite de 5 horas · Redefinição às 04:00"*).
4. **Acúmulo progressivo de contexto na mesma conversa:** manter 10 prompts extensos na mesma thread amplia o contexto reenviado a cada turno. No ChatGPT, embora não tenha havido bloqueio, a interface exibiu já no T02 o alerta de que detalhes anteriores podem ser esquecidos em conversas longas no plano Free.
5. **Opacidade de troca silenciosa de modelo:** Gemini (`Auto`) e ChatGPT (`Auto (Gratuito)`) não expõem o identificador exato do modelo subjacente por turno na UI gratuita; portanto, registra-se que *nenhuma troca de modelo foi informada ou visível na interface*, sem que seja possível auditar eventual roteamento silencioso no servidor.
6. **Imprecisões pontuais de timestamp por timeout de polling:** em três execuções específicas (`Claude T03`, `Claude T05` e `Kimi T04`), houve timeout temporário no conector do navegador durante o streaming/espera; os horários exatos afetados foram devidamente sinalizados nas observações do histórico detalhado.
7. **Intervenção humana legítima no Kimi:** antes do `Kimi T04`, a plataforma exibiu uma verificação humana/anti-bot, resolvida manualmente pelo usuário antes da retomada, além de um `OP_TIMEOUT` no conector durante o streaming de `T04` resolvido por recarregamento manual da página (sem reenvio duplicado).

---

## 10. Relatório Final Comparativo (Conclusões para a Issue #19)

### 10.1 Qual plataforma concluiu mais testes?
- **Empate em 1º lugar (10/10 — 100%):** **Gemini (Free)** e **ChatGPT (Free)** concluíram integralmente todos os 10 prompts da bateria sem atingir bloqueio de cota (`10/10 — limite não atingido durante a bateria de testes`).
- **3º lugar (6/10 — 60%):** **Claude (Free)** concluiu 6 prompts (`T01` a `T06`) e atingiu o limite de 5 horas durante o processamento do `T07`.
- **4º lugar (4/10 — 40%):** **Kimi (Free)** concluiu 4 prompts (`T01` a `T04`) e foi bloqueado por restrição de capacidade/prioridade do plano gratuito ao tentar enviar o `T05`.

### 10.2 Qual plataforma apresentou restrições primeiro?
- **Em volume de tarefas concluídas (menos prompts antes do bloqueio):** **Kimi (Free)** apresentou restrição mais cedo na bateria — bloqueado no **5º prompt (`T05`)**, após apenas 4 respostas concluídas (~3.723 tokens de entrada concluídos e ~17.677 tokens de saída estimados), precedido ainda por uma verificação anti-bot manual antes do `T04`.
- **Em ordem cronológica absoluta do experimento:** como a execução foi sequencial (Claude → Gemini → ChatGPT → Kimi), **Claude (Free)** foi a primeira plataforma a registrar bloqueio no relógio — às **`2026-12-14 23:43:50-03:00`** no **7º prompt (`T07`)**, após aviso prévio de >90% da cota de 5 horas já no encerramento do `T06`. O **Kimi (Free)** registrou seu bloqueio às **`2026-12-15 01:29:13-03:00`**.

### 10.3 Principais diferenças comportamentais observadas
1. **Volume de saída e profundidade técnica (estimativa `o200k_base`):**
   - **ChatGPT (Free)** produziu o maior volume total de saída: **69.301 tokens estimados** em 10 respostas (média de ~6.930 tokens/resposta), mantendo velocidade alta e consistente (**~49.0s** de média por resposta), mas exibindo anúncios patrocinados abaixo das respostas, um alerta informativo de perda de contexto a partir do `T02` e um modal de teste A/B no `T09`.
   - **Claude (Free)** produziu respostas extensas e densas com código detalhado (**31.054 tokens estimados** em 6 respostas; média de ~5.176 tokens/resposta), com tempo médio bem mais alto (**~169.9s** por resposta, devido a raciocínio longo + atualização automática de memória), esgotando rapidamente a janela gratuita de 5 horas no `T07`.
   - **Kimi (Free)** também entregou respostas técnicas detalhadas com código (**17.677 tokens estimados** em 4 respostas; média de ~4.419 tokens/resposta) e tempo médio alto (**~143.4s**), mas apresentou maior fricção operacional no plano Free (verificação anti-bot no `T04` e bloqueio por congestionamento/upgrade no `T05`).
   - **Gemini (Free)** foi de longe o mais rápido (**~18.8s** de média), porém com respostas muito mais curtas e conceituais (**4.537 tokens estimados** no total dos 10 testes; média de ~454 tokens/resposta — cerca de 15× menor que o ChatGPT), além de duas anomalias qualitativas importantes na reta final: transição/reinício abrupto no texto do `T08` e uma recusa indevida no `T10` (*"Sou uma IA com base em texto. Isso está além das minhas capacidades."*).
2. **Natureza distinta dos bloqueios observados:**
   - **Claude:** bloqueio determinístico por **cota de janela temporal (5 horas)**, com aviso antecipado (>90% no `T06`) e horário explícito de redefinição (`15/12 às 04:00-03:00`).
   - **Kimi:** bloqueio por **saturação/prioridade de fila do plano gratuito** (*"Muitas pessoas estão conversando com o Kimi agora. Assine para ter acesso prioritário dedicado."*), sem previsão de horário de liberação.

### 10.4 Quais limites não puderam ser medidos
- **Limite máximo do Gemini (Free):** não atingido durante os 10 prompts (`10/10`).
- **Limite máximo do ChatGPT (Free):** não atingido durante os 10 prompts (`10/10`), tampouco foi observada queda explícita de modelo na UI.
- **Horário real de restabelecimento pós-bloqueio do Claude e do Kimi:** o experimento encerrou às ~`01:30-03:00`; no Claude, a interface informou previsão de reset às `04:00-03:00` (não verificado empiricamente após esse horário); no Kimi, não houve previsão informada. Caso seja verificado posteriormente, pode ser registrado via `node automacao/record-reset.mjs`.

### 10.5 O que é dado oficial vs. estimativa
- **Dados diretamente observados / oficiais da UI (com evidência em imagem e texto):** número de prompts concluídos, estado de cada execução, horários de início/término e bloqueio (UTC-3), modelos/modos exibidos na interface, texto literal dos banners/modais de bloqueio e avisos de contexto, previsão de reset exibida pelo Claude (`04:00`) e respostas integrais salvas em `Docs/Teste_AI/evidencias/`.
- **Dados estimados:** todas as contagens de tokens de entrada e saída (`gpt-tokenizer/o200k_base`), uma vez que nenhuma das quatro plataformas expõe contador oficial de tokens na interface web gratuita. Também são aproximados/inferidos os três horários pontuais marcados nas observações (`Claude T03` término, `Claude T05` início e `Kimi T04` término).

### 10.6 Cuidados e limitações antes de repetir o experimento
- Executar em **faixas de horário comparáveis** (horário comercial vs. madrugada afeta fortemente bloqueios por carga como o do Kimi e cotas dinâmicas do Claude/ChatGPT).
- Garantir **contas zeradas de uso prévio** na janela de 5h/24h antes de iniciar (especialmente no Claude e no ChatGPT).
- Desativar recursos automáticos opcionais quando o objetivo for isolar contexto puro (ex.: a função de memória automática do Claude gravou `enviepro-crm.md` em todos os turnos).
- Para descobrir o teto real de **Gemini (Free)** e **ChatGPT (Free)**, será necessária uma bateria estendida (>10 prompts ou múltiplos ciclos consecutivos) ou prompts com solicitação explícita de saída longa no Gemini.
- Manter sempre o **registro de continuidade (Handoff)** pronto antes de atingir 80–90% de cota (como demonstrado pelo aviso de >90% no Claude `T06` imediatamente antes do bloqueio no `T07`), consolidando uma prática prática direta para o Playbook da Issue #19.
