# Playbook de IAs — Limites, Continuidade e Migração entre Ferramentas (Issue #19 — EnviePro)

> **Projeto:** EnviePro CRM (`backend/` Go 1.27.4 + Gin + SQLite `modernc.org/sqlite` | `frontend/` Next.js 16 + React 19 + TypeScript + Tailwind CSS 4)  
> **Base empírica:** Benchmark realizado em 14–15/12/2026 com contas gratuitas (Free) via interface web — ver relatório completo em [`Teste_AI/medicao-limites-ias.md`](Teste_AI/medicao-limites-ias.md).

---

## 1. Resumo Empírico das Ferramentas Avaliadas (Plano Free)

Os dados abaixo refletem **observações reais** da bateria padronizada de 10 prompts (~940 tokens/prompt, 1 conversa dedicada por IA). **Não representam limites oficiais fixos** dos fornecedores, pois cotas gratuitas variam por horário, demanda e política dinâmica.

| Ferramenta (Free) | Conclusão na Bateria | Saída Estimada (`o200k_base`) | Tempo Médio (Concluídos) | Comportamento de Limite / Fricção Observado | Perfil Ideal no EnviePro |
|---|---|---:|---:|---|---|
| **ChatGPT** (`Auto (Gratuito)`) | **10/10 (100%)** | 69.301 tokens (~6.930/turno) | 49,0s | Sem bloqueio na bateria; aviso de perda de contexto em conversas longas já no `T02`; anúncios e modal A/B eventual (`T09`). | Planejamento, Debugging, Documentação/Handoff e Plano B principal de código. |
| **Claude** (`Sonnet 5.5 Médio`) | **6/10 (60%)** | 31.054 tokens (~5.176/turno) | 169,9s | Aviso de **>90% da janela de 5h** ao fim do `T06`; **bloqueio duro no `T07`** antes de responder (reset previsto em ~4h16). | Código Go/TS de alta precisão, modelagem SQLite crítica e revisão de segurança profunda. |
| **Kimi** (`Instantâneo · Alto`) | **4/10 (40%)** | 17.677 tokens (~4.419/turno) | 143,4s | Verificação anti-bot (CAPTCHA) antes do `T04`; **bloqueio por lotação/fila no `T05`** (*acesso prioritário pago*), sem previsão de reset. | Plano B/C para código e segunda opinião técnica em horários de menor carga. |
| **Gemini** (`Auto`) | **10/10 (100%)** | 4.537 tokens (~454/turno) | 18,8s | Sem bloqueio na bateria; respostas muito resumidas/conceituais (sem código no `T02`); transição abrupta no `T08` e recusa indevida no `T10`. | Triagem rápida, brainstorming inicial, resumos curtos e Plano C de contingência. |

---

## 2. Matriz Rápida de Recomendação por Tipo de Tarefa

| Tipo de Tarefa | IA Recomendada (Plano A) | Plano B (Migração Imediata) | Plano C (Contingência) | Gatilho Principal de Troca |
|---|---|---|---|---|
| **1. Planejamento** | **ChatGPT (Free)** | **Claude (Free)** | **Gemini (Free)** | Aviso de contexto longo / esquecimento de decisões ou bloqueio de cota |
| **2. Desenvolvimento Backend (Go/Gin/SQLite)** | **Claude (Free)** | **ChatGPT (Free)** | **Kimi (Free)** | Aviso `>90%` da janela de 5h ou bloqueio no Claude |
| **3. Desenvolvimento Frontend (Next.js/TS)** | **Claude (Free)** | **ChatGPT (Free)** | **Kimi (Free)** | Aviso `>90%` da janela de 5h ou bloqueio no Claude |
| **4. Debugging** | **ChatGPT (Free)** | **Claude (Free)** | **Gemini (Free)** | Perda de contexto do stack trace ou necessidade de análise linha a linha |
| **5. Revisão de Segurança** | **Claude (Free)** | **ChatGPT (Free)** | **Kimi (Free)** | Bloqueio de cota no Claude (ou uso combinado Claude + ChatGPT para dupla checagem) |
| **6. Documentação e Handoff** | **ChatGPT (Free)** | **Claude (Free)** | **Gemini (Free)** *(somente trechos curtos)* | Aviso de contexto longo ou degradação/recusa de saída |

---

## 3. Guia Detalhado por Tipo de Tarefa

> **Regra de ouro em todos os prompts:** nunca cole `.env`, `JWT_SECRET`, senhas reais, tokens Bearer ativos ou dados pessoais reais de clientes. Substitua sempre por valores fictícios (`<SEGREDO_32_BYTES>`, `<TOKEN_JWT>`).

---

### 3.1 Planejamento (Arquitetura, Escopo, Quebra de Issues e Estratégia de Testes)

- **IA Recomendada (Plano A):** **ChatGPT (Free)**
  - *Por quê:* concluiu **10/10** sem bloqueio, gerou planos estruturados com matrizes de prioridade (`P0`/`P1`/`P2`), critérios de aceite e planos incrementais em média de **49s**, preservando a cota curta do Claude para implementação pesada.
- **Plano B:** **Claude (Free)** — ideal quando o planejamento exige decisões arquiteturais de alto risco (ex.: concorrência no SQLite, design de migrações ou trade-offs de segurança) e poucos turnos (1 a 2 prompts).
- **Plano C:** **Gemini (Free)** — útil para rascunho rápido de checklist ou decomposição inicial de tarefas em <20s (exigir explicitamente detalhamento técnico no prompt para evitar respostas genéricas).

#### Prompt-base (Planejamento)
```text
Você é arquiteto(a) de software sênior planejando uma entrega incremental para o projeto EnviePro CRM.

Contexto real do repositório:
- Backend: Go + Gin + SQLite (driver modernc.org/sqlite, arquivo backend/crm.db), JWT HS256 com token_version validado no banco via Auth(db) e autorização via RequireRole.
- Frontend: Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4, sessão via AuthProvider (sessionStorage) e cliente HTTP apiFetch.
- Restrição do projeto: entregas atômicas, sem quebrar contratos HTTP existentes e sem introduzir dependências desnecessárias.

Demanda / Issue:
[DESCREVER OBJETIVO, REQUISITOS E ARQUIVOS IMPACTADOS]

Entregue:
1. Diagnóstico do estado atual e riscos técnicos/acoplamentos envolvidos.
2. Plano de implementação incremental dividido em lotes pequenos (ordem recomendada e arquivos afetados em cada lote).
3. Contratos/interfaces propostos (rotas, payloads, estados ou tabelas).
4. Critérios objetivos de aceite e plano de validação (testes Go / lint / build).

Não escreva o código completo ainda — foque no plano auditável.
```

#### Como acionar o Plano B (ChatGPT → Claude)
- **Quando migrar:** se o ChatGPT exibir o aviso de conversa longa e começar a ignorar restrições anteriores, ou se houver indisponibilidade/limite.
- **Ação:** gere um resumo de 15 linhas com *Decisões fechadas + Pendências*, abra **novo chat no Claude**, cole o pacote de handoff (Seção 4) e peça apenas o refinamento das decisões críticas em **1 único turno** para economizar a janela de 5h.

---

### 3.2 Desenvolvimento Backend (Go + Gin + SQLite)

- **IA Recomendada (Plano A):** **Claude (Free)**
  - *Por quê:* no benchmark (`T02` e `T06`), o Claude entregou código Go altamente idiomático, detectando armadilhas reais específicas da stack do EnviePro (deadlock com `SetMaxOpenConns(1)` dentro de transação, PRAGMAs no DSN do `modernc.org/sqlite`, `PRAGMA foreign_keys = OFF` fora da transação ao recriar tabelas, `sql.ErrNoRows`, `CHECK` com `date()`).
  - *Cuidado com cota:* use conversas focadas por módulo (1 tarefa = 2 a 4 turnos) e monitore o aviso de **>90% da janela de 5h**.
- **Plano B:** **ChatGPT (Free)** — concluiu 10/10 com especificações completas de `handler -> service -> repository`, interfaces `DBTX`, transações `BeginTx` e tabela de testes; excelente para continuar implementação e escrever testes quando o Claude pausar.
- **Plano C:** **Kimi (Free)** — produziu bom código Go (`T02`) com `RunInTx` e `Executor`, porém sujeito a fila de congestionamento e CAPTCHA em horários de pico.

#### Prompt-base (Desenvolvimento Backend)
```text
Você é engenheiro(a) backend Go sênior trabalhando no EnviePro CRM (pasta backend/).

Stack e regras do repositório:
- Go + Gin + database/sql + modernc.org/sqlite (sem CGO, sem ORM).
- Autenticação: middleware Auth(db) injeta usuario_id, usuario_papel e usuario_nome no gin.Context.
- Autorização: RequireRole(papeis...) fail-closed (papéis: admin, vendedor, consulta).
- Erros HTTP padronizados via ResponderErro sem expor detalhes internos do SQLite.
- Testes existentes: integration_test.go, rbac_test.go e responder_test.go (não quebrar assinaturas públicas ou contratos existentes).

Trecho atual relevante do código:
[COLAR APENAS AS FUNÇÕES/STRUCTS NECESSÁRIAS — SEM SEGREDOS]

Tarefa:
[DESCREVER ENDPOINT, REGRA DE NEGÓCIO, MIGRAÇÃO OU REFATORAÇÃO]

Requisitos obrigatórios:
1. Propagar c.Request.Context() em todas as queries/transações e usar defer tx.Rollback() quando houver múltiplas escritas.
2. Tratar sql.ErrNoRows e constraints do SQLite sem vazar mensagens internas na resposta HTTP.
3. Garantir logs estruturados com request_id sem expor PII (e-mail, telefone, senha, token, payload bruto).
4. Incluir testes automatizados (casos felizes, bordas, erro de validação 400, 401/403 e rollback se houver transação).

Responda com o plano curto das alterações por arquivo e o código Go mínimo e idiomático pronto para revisão.
```

#### Como acionar o Plano B (Claude → ChatGPT)
- **Quando migrar:** assim que o Claude exibir `"Você usou mais de 90% do seu limite de 5 horas"` (antes do bloqueio duro) ou entrar em pausa.
- **Ação:** antes de fechar a sessão (ou usando o último turno disponível), copie as structs/assinaturas já definidas, cole no **ChatGPT** com o bloco de **Handoff** (Seção 4) e peça para concluir os handlers ou testes seguindo exatamente as assinaturas já criadas.

---

### 3.3 Desenvolvimento Frontend (Next.js App Router + React 19 + TypeScript)

- **IA Recomendada (Plano A):** **Claude (Free)**
  - *Por quê:* no `T03`, tratou com precisão detalhes reais de Next.js 16 + React 19 (`params` como `Promise`, prevenção de hydration mismatch com `sessionStorage`, `AbortController`, trava de duplo submit com `useRef`, type guards estritos, acessibilidade com `role="alert"` / `aria-invalid`, e sincronização do papel `consulta`).
- **Plano B:** **ChatGPT (Free)** — manteve 10/10 sem bloqueio e produziu estrutura modular completa (`hooks`, `type guards`, tratamento de `400/401/403/404/409/500`, acessibilidade e matriz de aceitação) em ~53s.
- **Plano C:** **Kimi (Free)** — boa cobertura de hooks, `AbortController` e validação alinhada ao backend (`T03`), como reserva caso ChatGPT esteja fora do ar.

#### Prompt-base (Desenvolvimento Frontend)
```text
Você é engenheiro(a) frontend sênior especialista em Next.js 16 (App Router), React 19, TypeScript e Tailwind CSS 4 no EnviePro CRM (pasta frontend/app/).

Arquitetura atual do frontend:
- Autenticação via AuthProvider (app/contexts/auth-context.tsx) lendo JWT do window.sessionStorage ("enviepro_token") e validando em GET /auth/me.
- Cliente HTTP centralizado em apiFetch (app/lib/api.ts), disparando eventos globais "auth:unauthorized" (401) e "api:forbidden" (403).
- Matriz visual em app/components/permissoes.ts (apenas UI; a autorização real é do backend Go).
- Não adicionar bibliotecas externas de estado (Redux/Zustand/React Query) sem justificativa explícita.

Código atual dos arquivos envolvidos:
[COLAR TRECHOS RELEVANTES]

Tarefa:
[DESCREVER PÁGINA, COMPONENTE, FLUXO DE FORMULÁRIO OU INTEGRAÇÃO COM API]

Requisitos obrigatórios:
1. Separar corretamente Server Component (page.tsx) e Client Component (*-client.tsx) sem ler sessionStorage durante SSR e sem flash de conteúdo não autenticado.
2. Tipagem estrita TypeScript (sem `any`) com type guards para validar o JSON retornado pela API.
3. Cancelamento de requisições concorrentes (AbortController), prevenção de duplo submit e tratamento explícito de estados loading, empty, error, 400, 401 e 403.
4. Acessibilidade básica (labels associados, aria-invalid/aria-describedby, foco em erros e regiões vivas) e comandos de validação (npm run lint e npm run build).
```

#### Como acionar o Plano B (Claude → ChatGPT)
- **Quando migrar:** alerta `>90%` ou bloqueio da janela de 5h no Claude.
- **Ação:** transfira os tipos TypeScript (`Cliente`, `AuthUser`, `Papel`) e o contrato JSON do endpoint para o **ChatGPT** usando o template de Handoff. Como o ChatGPT alerta sobre perda de contexto em threads muito longas, cole sempre o trecho exato do arquivo que será editado no turno atual.

---

### 3.4 Debugging (Investigação de Incidentes e Diagnóstico Ponta a Ponta)

- **IA Recomendada (Plano A):** **ChatGPT (Free)**
  - *Por quê:* no `T07` (Debugging HTTP 401), o ChatGPT entregou em **44,9s** uma árvore completa de causas raiz (frontend × backend), playbook de investigação com DevTools + `curl` + correlação por `request_id` e matriz de correções — sem risco de travar no meio de uma investigação iterativa de vários turnos (onde o Claude atingiu `LIMITE_ATINGIDO` exatamente no `T07`).
- **Plano B:** **Claude (Free)** — acionar quando o bug já estiver isolado em um trecho específico de código (ex.: race condition em Go, query SQLite sutil ou bug de hidratação React) e precisar de leitura cirúrgica de 1–2 turnos.
- **Plano C:** **Gemini (Free)** — útil apenas para uma triagem inicial rápida (<20s) de mensagens de erro conhecidas ou comandos de diagnóstico.

#### Prompt-base (Debugging)
```text
Atue como engenheiro(a) full-stack investigando um bug no EnviePro CRM (Go + Gin + SQLite em localhost:8080 e Next.js 16 + TypeScript em localhost:3000).

Sintoma observado:
[DESCREVER O COMPORTAMENTO INESPERADO E COMO REPRODUZIR]

Evidências coletadas (sem credenciais/tokens reais):
- Status HTTP e corpo da resposta: [EX.: HTTP 401 {"erro": "..."}]
- Logs do backend (request_id, rota, status, erro): [COLAR TRECHO SANITIZADO]
- Console/Network do navegador: [COLAR MENSAGEM]
- Trecho de código suspeito: [COLAR ARQUIVO E LINHAS]

Entregue:
1. Hipóteses de causa raiz ordenadas da mais provável para a menos provável (separando Frontend, Backend, Banco e Rede/CORS).
2. Passos rápidos e não destrutivos para confirmar exatamente qual hipótese é verdadeira (DevTools, curl ou testes isolados).
3. Correção mínima recomendada para a causa confirmada, sem mascarar o erro e sem introduzir efeitos colaterais.
4. Teste de regressão para impedir que o bug volte.
```

#### Como acionar o Plano B (ChatGPT → Claude)
- **Quando migrar:** se o ChatGPT começar a repetir sugestões já descartadas (sinal de perda de contexto em conversa longa) ou apresentar falha/limite.
- **Ação:** consolide em 10 linhas *"Sintoma + O que já foi testado e descartado + Trecho de código atual"* e leve para um novo chat no **Claude**, focando direto na causa raiz restante.

---

### 3.5 Revisão de Segurança (AppSec / OWASP / JWT / RBAC)

- **IA Recomendada (Plano A):** **Claude (Free)**
  - *Por quê:* nas auditorias de JWT (`T04`) e RBAC (`T05`), o Claude identificou vetores avançados e específicos da implementação real (ex.: enumeração de e-mail por *timing* no `bcrypt`, reuso de `rowid` sem `AUTOINCREMENT` no SQLite, corrida ao rebaixar dois admins simultaneamente, triggers de proteção do último admin, teste automático que audita `router.Routes()` contra a matriz de RBAC).
- **Plano B:** **ChatGPT (Free)** — no `T04`, `T05` e `T09`, produziu revisões muito completas cobrindo SQL Injection (incluindo `ORDER BY` e `ESCAPE` em `LIKE`), gestão de segredos, JWT, XSS/CSP, CSRF, CORS/hardening HTTP e plano `P0–P3` em ~48s. **Boa prática recomendada:** quando possível, usar Claude como auditor primário e ChatGPT como segunda revisão cruzada.
- **Plano C:** **Kimi (Free)** — boa auditoria de JWT (`T04`), útil como alternativa quando Claude estiver em pausa e ChatGPT indisponível.

#### Prompt-base (Revisão de Segurança)
```text
Atue como engenheiro(a) de Application Security (OWASP Top 10 / OWASP API Security) auditando o EnviePro CRM (Go + Gin + SQLite e Next.js 16 + React 19).

Escopo da revisão (código real sanitizado — sem segredos):
[COLAR HANDLERS, MIDDLEWARES DE AUTH/RBAC, QUERIES SQL OU COMPONENTES FRONTEND]

Regras da auditoria:
- Baseie-se exclusivamente no código/fatos fornecidos; marque explicitamente o que precisa ser confirmado no repositório.
- Não invente vulnerabilidades inexistentes nem confunda limitação de MVP com falha explorável.

Analise obrigatoriamente:
1. Autenticação e Sessão (JWT, expiração, revogação via token_version, força bruta, timing, armazenamento no cliente).
2. Autorização / RBAC (escalada vertical/horizontal, rotas sem RequireRole, mass assignment, proteção do último admin).
3. Injeção e Persistência (SQL Injection em queries dinâmicas/LIKE/ORDER BY, integridade referencial).
4. Segurança Web/HTTP (XSS, CSRF, CORS, headers de hardening, exposição de segredos e PII em respostas/logs).

Para cada achado informe: Severidade (Crítica/Alta/Média/Baixa), Cenário concreto de exploração, Correção mínima recomendada e Teste negativo (401/403/400) para validar a mitigação.
```

#### Como acionar o Plano B (Claude → ChatGPT)
- **Quando migrar:** se a auditoria envolver vários arquivos e o Claude atingir o aviso de `>90%` ou bloquear.
- **Ação:** transfira a lista de achados já confirmados + os arquivos ainda não auditados para o **ChatGPT** usando o template de Handoff, pedindo para auditar apenas os vetores restantes e consolidar a matriz final de risco (`P0` a `P3`).

---

### 3.6 Documentação (README, ADR, Playbooks e Handoff Técnico)

- **IA Recomendada (Plano A):** **ChatGPT (Free)**
  - *Por quê:* no `T10` (Handoff técnico), gerou um documento estruturado e pronto para uso em **36,8s** (6.594 tokens de saída), concluindo **10/10** sem nenhum bloqueio. Em contrapartida, o Gemini devolveu recusa indevida no `T10` e o Claude já havia esgotado a cota no `T07`.
- **Plano B:** **Claude (Free)** — excelente clareza e síntese técnica enxuta (sem prolixidade excessiva) quando houver cota disponível na janela de 5h.
- **Plano C:** **Gemini (Free)** — usar **apenas** para revisão ortográfica, resumo executivo curto ou formatação de trechos pequenos (<500 palavras). **Evitar** para documentos técnicos longos de handoff em conversas extensas devido à recusa observada no `T10` e ao padrão de respostas excessivamente resumidas (~454 tokens/turno).

#### Prompt-base (Documentação)
```text
Atue como engenheiro(a) de software redigindo documentação técnica oficial em Português (pt-BR) para o repositório EnviePro CRM.

Tipo de documento: [README / ADR / Relatório de Issue / Guia de API / Handoff Técnico]
Público-alvo: [Desenvolvedores do time / Próxima IA que assumirá o repositório]

Fatos confirmados no código e nas entregas realizadas:
[COLAR RESUMO REAL: ARQUIVOS ALTERADOS, DECISÕES TOMADAS, COMANDOS VALIDADOS E PENDÊNCIAS]

Regras obrigatórias:
1. Separar rigorosamente o que JÁ está implementado do que ainda é pendência ou recomendação futura.
2. Não inventar endpoints, comandos, métricas ou resultados de testes que não foram executados.
3. Usar Markdown limpo (títulos hierárquicos, tabelas comparativas, blocos de comando reproduzíveis em Windows/PowerShell).
4. Manter linguagem objetiva, rastreável e pronta para commit em Docs/.
```

#### Como acionar o Plano B (ChatGPT → Claude)
- **Quando migrar:** se o ChatGPT começar a omitir detalhes do início da conversa (alerta de contexto longo) ou sofrer erro/limite.
- **Ação:** forneça os fatos brutos consolidados (ex.: `git diff --stat`, decisões e resultados de testes) em um **novo chat do Claude** para gerar a versão final enxuta em 1 turno.

---

## 4. Protocolo de Continuidade e Migração Entre Ferramentas (Handoff)

A migração entre IAs não deve acontecer no improviso depois que a conversa trava. Adote a regra **80/20 de continuidade**: prepare o pacote de handoff **antes** do bloqueio duro.

### 4.1 Sinais de Alerta (Quando Preparar a Migração Imediatamente)

| Plataforma | Sinal Observado no Benchmark | Ação Imediata |
|---|---|---|
| **Claude (Free)** | Banner `"Você usou mais de 90% do seu limite de 5 horas"` (observado no `T06`, 1 turno antes do bloqueio no `T07`) | **Não inicie uma tarefa nova complexa.** Use o último turno apenas para pedir um resumo de handoff ou copie as decisões já geradas e migre para o **ChatGPT**. |
| **ChatGPT (Free)** | Banner `"À medida que esta conversa fica mais longa, o ChatGPT pode esquecer detalhes..."` (observado no `T02`) | Ao encerrar o módulo atual, gere um resumo de estado e inicie **uma nova conversa limpa** (no próprio ChatGPT ou no Claude) colando apenas o handoff. |
| **Kimi (Free)** | CAPTCHA / verificação humana (`T04`) ou modal `"Muitas pessoas estão conversando com o Kimi agora"` (`T05`) | Não insista repetindo envios; copie o último código validado e migre imediatamente para **ChatGPT** ou **Claude**. |
| **Gemini (Free)** | Resposta curta demais sem código (`T02`), reinício abrupto de texto (`T08`) ou recusa indevida (`T10`) | Não desperdice turnos tentando corrigir em loop; migre a tarefa para **ChatGPT** ou **Claude**. |

### 4.2 Template Padrão de Pacote de Handoff (Colar na IA de Destino)

Mantenha o pacote entre **400 e 900 tokens** para não poluir a nova sessão:

```markdown
## HANDOFF DE SESSÃO — ENVIEPRO CRM

- **Issue / Tarefa:** [ex.: Issue #19 / RBAC em /clientes]
- **IA anterior e motivo da troca:** [ex.: Claude Free atingiu limite de 5h após etapa 2]
- **Branch e estado do Git:** [ex.: branch feat/rbac-clientes; apenas backend/main.go modificado]

### 1. O que já foi concluído e validado
- [Item 1 — arquivo(s) e teste(s) que passaram]
- [Item 2]

### 2. Decisões técnicas fechadas (NÃO reverter)
- [ex.: manter Go + Gin + modernc.org/sqlite sem ORM]
- [ex.: manter token_version e RequireRole fail-closed]

### 3. O que falta fazer agora (próximo passo exato)
- [Objetivo único e delimitado do próximo lote]
- **Arquivos alvo:** [listar caminhos exatos]

### 4. Restrições e armadilhas conhecidas
- [ex.: backend carrega ../.env a partir de backend/; CORS restrito a localhost:3000; papel consulta já existe no banco]

### 5. Próxima ação solicitada a você
[Instrução direta: ex.: "Audite o trecho abaixo e proponha a alteração mínima em backend/main.go + testes em rbac_test.go."]
```

### 4.3 Checklist de Validação Pós-Migração (Obrigatório Antes de Aceitar Código de Outra IA)

Independentemente de qual IA gerou a solução (Plano A, B ou C), toda alteração no EnviePro só é aceita após rodar localmente:

1. **Conferência de escopo e higiene:**
   ```powershell
   git status --short
   git diff --stat
   ```
   Confirmar que nenhum arquivo fora do escopo e nenhum segredo (`.env`, `crm.db`, tokens) foi modificado ou exposto.
2. **Validação do Backend:**
   ```powershell
   cd C:\projetos\desafio-enviepro\backend
   go build ./...
   go test ./...
   ```
3. **Validação do Frontend:**
   ```powershell
   cd C:\projetos\desafio-enviepro\frontend
   npm run lint
   npm run build
   ```

---

## 5. Referências do Experimento

- **Relatório completo e histórico das 40 posições:** [`Teste_AI/medicao-limites-ias.md`](Teste_AI/medicao-limites-ias.md)
- **Dados estruturados do benchmark:** [`Teste_AI/resultados/execucoes.json`](Teste_AI/resultados/execucoes.json) e [`Teste_AI/resultados/execucoes.csv`](Teste_AI/resultados/execucoes.csv)
- **Scripts de validação de tokens e geração de relatório:** [`Teste_AI/automacao/README.md`](Teste_AI/automacao/README.md)
- **Evidências (32 prints e 30 respostas integrais):** [`Teste_AI/evidencias/`](Teste_AI/evidencias/)
