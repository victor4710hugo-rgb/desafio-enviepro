Análise Arquitetural — EnviePro CRM
1. Mapeamento de responsabilidades e fronteiras
Fronteiras por camada

Camada 	Local 	Responsabilidade 	O que NÃO deveria fazer (mas faz, parcialmente)


Frontend	frontend/ (Next.js 16 App Router)	Renderização de UI, roteamento de páginas (/, /login, /crm, /clientes, /funil, /vendas, /usuarios, /configuracoes), orquestração de chamadas HTTP, controle de visibilidade por papel (permissoes.ts)	Contém lógica de autorização replicada (admin/vendedor no client), o que é apenas cosmética — a autorização real é do backend
Cliente HTTP	app/lib/api.ts	Injeção do Bearer lendo enviepro_token do sessionStorage, normalização de erros via eventos customizados (auth:unauthorized, api:forbidden)	—
Sessão	auth-context.tsx	Restauração de estado via GET /auth/me, provisão de contexto de usuário/papel para a árvore React	—
Backend/API	backend/ (Go 1.27 + Gin)	Validação de config, bootstrap (tabelas, migrações, seed), definição de rotas, middleware, handlers	Concentra schema de banco, migração, seed e handlers — sem separação interna
Persistência	SQLite (backend/crm.db) via database/sql + modernc.org/sqlite	Estado: clientes, oportunidades, vendas, usuarios (+ token_version)	Sem camada de acesso a dados dedicada
AuthN/AuthZ	auth.go + middleware Auth(db)	Emissão de JWT HS256 (8h) contendo papel, token_version, RegisteredClaims; revalidação de identidade a cada request contra o SQLite	A autorização por papel (RequireRole("admin")) só existe na rota /usuarios
Fluxo ponta a ponta de uma requisição autenticada
plain


1. Login (única rota pública)
   Browser → POST /auth/login
   Backend valida credenciais → gera JWT HS256 (sub, papel, token_version, exp=8h)
   Frontend armazena token em sessionStorage["enviepro_token"]

2. Requisição autenticada (ex.: GET /clientes)
   apiFetch lê sessionStorage → Authorization: Bearer <jwt>
   → Gin: middleware de diagnóstico/panic
   → middleware Auth(db): parse + validação assinatura/exp do JWT
      → consulta síncrona ao SQLite: SELECT nome, papel, token_version
      → compara token_version do JWT vs. banco (invalida sessões antigas)
   → Gin: rota → handler (query SQL inline no handler/main.go)
   → database/sql (pool de 1 conexão) → modernc.org/sqlite (sem CGO) → crm.db
   → resposta JSON → frontend renderiza
   → se 401: evento auth:unauthorized → auth-context redireciona para /login
   → se 403: evento api:forbidden → UI exibe sem ação/bloqueio

Observação crítica de fronteira: o frontend implementa uma "matriz de permissões" que reconhece admin e vendedor, mas o backend define e migra um papel consulta que não existe na matriz do frontend — fronteira inconsistente (detalhado no item 3).
2. Pontos fortes da arquitetura atual
Simplicidade operacional excepcional. Binário único Go + SQLite sem CGO (modernc.org/sqlite) = deploy trivial: nenhum daemon externo, nenhuma dependência nativa, um arquivo de banco. Para o estágio atual (uso local/monousuário), o custo operacional é praticamente zero.
token_version no JWT — invalidação de sessão sem lista de revogação. O claim token_version revalidado contra o banco a cada request permite logout global / troca de senha com efeito imediato, sem tabela de tokens revogados. É uma solução elegante e barata.
Validação defensiva de config no boot. Exigir JWT_SECRET >= 32 bytes em main.go falha rápido (fail-fast) em vez de operar com segredo fraco. gin.ReleaseMode evita vazamento de stack traces em produção.
Superfície de ataque mínima na API. Apenas POST /auth/login é pública; todo o restante passa pelo middleware Auth. O CORS é restrito a uma origem explícita (http://localhost:3000) em vez de *.
Tratamento de erros em duas camadas no backend: middleware de panic (recuperação de goroutines do Gin) + diagnóstico; no frontend, eventos customizados (auth:unauthorized, api:forbidden) desacoplam o tratamento de erro HTTP da UI.
Driver SQLite sem CGO. Elimina cadeia de build com gcc, cross-compilação trivial (um GOOS/GOARCH resolve), container/Dockerfile mínimo.
JWT com expiração curta (8h) adequado a jornada de trabalho, reduzindo a janela de replay de token roubado.
3. Gargalos e acoplamentos críticos para escalar
🔴 Críticos — bloqueiam multiusuário
3.1 db.SetMaxOpenConns(1) — serialização global de E/S.
Com uma única conexão no pool, toda requisição concorrente fila na mesma conexão SQLite. O SQLite suporta múltiplas conexões com WAL (concorrência de leitura alta, escrita serializada por natureza do mecanismo). Limitar a 1 conexão transforma o sistema em estritamente serial: N usuários = latência N× sob qualquer concorrência. Além disso, o middleware Auth(db) consome essa única conexão para toda requisição autenticada, dobrando a contenção.
3.2 Revalidação síncrona ao SQLite dentro do middleware Auth.
Cada request faz 1 query de autenticação antes mesmo de chegar ao handler. Com MaxOpenConns(1), são 2 queries serializadas por request (auth + negócio). Em produção multiusuário isso é o gargalo dominante. Alternativas: cache em memória com invalidação por token_version (invalidação de cache barata, pois o próprio mecanismo já versiona), ou mover para um store de sessões dedicado (Redis).
3.3 Sem camada de serviço/repositório — main.go como God Object.
DDL, migrações, seed, handlers e SQL estão concentrados. Consequências: impossibilidade de testar handlers sem subir o banco real, impossibilidade de trocar SQLite por outro store sem reescrever tudo, duplicação de queries, e handlers acoplados ao schema. É o maior débito estrutural para evolução.
🟡 Altos — falhas de segurança/coerência em produção
3.4 JWT em sessionStorage — vulnerável a XSS.
Qualquer script injetado na página lê o token e exfiltra. Para uso local aceitável; para produção, preferir httpOnly + Secure + SameSite cookie com CSRF token (ou, mantendo Bearer, reduzir drasticamente superfície de XSS com CSP rigorosa e sanitização).
3.5 CORS fixo em http://localhost:3000.
Configuração embutida em código: qualquer deploy (domínio real, preview Vercel, porta diferente) quebra ou exige rebuild. Deve vir de variável de ambiente com validação.
3.6 Inconsistência do papel consulta.
O backend migra e suporta consulta (leitura), mas o frontend (permissoes.ts) só conhece admin/vendedor. Um usuário consulta autenticado com sucesso terá UI sem correspondência — botões visíveis que geram 403 (as rotas CRUD não têm RequireRole, dependendo do frontend para esconder ação) ou telas quebradas. Fronteira de autorização ambígua: hoje a "autorização" da maioria das rotas é apenas estar autenticado.
3.7 Autorização subespecificada.
RequireRole("admin") existe apenas em /usuarios. As demais rotas (CRUD de clientes, vendas, funil) não têm checagem de papel no servidor — qualquer token válido de qualquer papel escreve. O controle é delegado à UI, o que é inseguro por definição.
🟠 Moderados
Seed automático "quando vazio" — condicional de ambiente implícita; em produção, um truncate acidental + restart repopularia dados falsos.
Migração ad-hoc (token_version, papel consulta) executada no boot sem controle de versão; migrações futuras não têm trilha de auditoria nem reversão.
Sem rate limiting em /auth/login — brute-force livre.
Sem logs estruturados / request IDs para correlação.
Sem health check real — GET /health está protegido por Auth, inutilizável para load balancer/probe (deveria ser público e checar o banco).
SQLite single-file sem backup/Point-in-Time — perda do arquivo = perda total; WAL + backup periódico necessários.
Ausência de transações explícitas em operações compostas (ex.: criar venda + atualizar oportunidade) — risco de estado parcial.
enviepro_token nome hardcoded, godotenv.Load("../.env") com caminho relativo — fragilidade de working directory no deploy.
4. Recomendações priorizadas em 3 horizontes
Curto prazo (semanas) — sem quebra de contrato

# 	Ação 	Ganho


C1	Elevar SetMaxOpenConns (ex.: 4–8) + habilitar WAL (PRAGMA journal_mode=WAL, busy_timeout)	Remove a serialização global sem mudar nenhum contrato de API
C2	Cache em memória (com TTL curto) da validação Auth indexado por token_version	Elimina o hit de auth no SQLite por request; invalidação continua correta via token_version
C3	Extrair config para struct carregada de env: CORS_ORIGIN, PORT, DB_PATH	CORS fixo deixa de ser rebuild-dependente
C4	Tornar /health público (sem Auth) e checar SELECT 1 no banco	Probes funcionais reais
C5	Rate limiting no /auth/login (ex.: token bucket por IP)	Fecha brute-force
C6	Alinhar permissoes.ts com os papéis reais (admin, vendedor, consulta)	Elimina a inconsistência de fronteira
C7	Adicionar RequireRole nos handlers de escrita (POST/PUT/DELETE /clientes, /vendas, etc.)	Autorização deixa de depender só da UI
C8	Request ID middleware + logs estruturados (slog)	Observabilidade mínima
Médio prazo (1–2 meses) — para produção

# 	Ação 	Ganho


M1	Refatorar em camadas: internal/repository (SQL isolado, testável), internal/service (regras de negócio, transações), internal/http (handlers Gin). Começar pelos handlers mais complexos	Resolve o God Object; handlers viram 10 linhas
M2	Migrações versionadas (golang-migrate ou similar), removendo DDL do boot; seed atrás de flag explícita (SEED=true)	Trilha auditável, sem seed acidental em produção
M3	Transações explícitas nas operações compostas (venda ↔ oportunidade)	Integridade sob falha parcial
M4	Sessão em cookie httpOnly; Secure; SameSite=Lax + CSRF token, com fallback Bearer para API futura	Elimina o risco XSS de sessionStorage
M5	Backup automatizado do SQLite (snapshot do arquivo com WAL checkpoint, ou VACUUM INTO agendado) + teste de restore	Sobrevivência a perda
M6	Testes: handlers com httptest + banco em memória (:memory:); contrato de API documentado (OpenAPI)	Segurança para evoluir
M7	Build de deploy: imagem/dist com .env externo, variáveis validadas no boot	Reprodutibilidade
Longo prazo (trimestres) — escala horizontal opcional

# 	Ação 	Quando justifica


L1	Trocar Auth(db) por validação JWT stateless + revogação via Redis (ou manter token_version com cache distribuído)	Múltiplas instâncias do backend
L2	Migrar SQLite → PostgreSQL (o repositório de M1 já isola o SQL; database/sql minimiza o diff)	> dezenas de usuários simultâneos com escrita intensa, ou necessidade de réplicas
L3	Sessões/oportunidades com optimistic locking (version column) ou fila para operações concorrentes	Conflitos de escrita reais
L4	Multi-tenancy (se CRM virar SaaS): tenant_id em todas as tabelas + escopo forçado no repositório	Produto comercial multi-cliente
L5	Observabilidade completa: métricas (Prometheus), tracing (OpenTelemetry), alertas	SLA formal
Síntese
A arquitetura é coerente e admirável para seu estágio: um binário Go + SQLite sem CGO com auth versionada é uma base operacionalmente barata e segura para uso local/monousuário. Os dois limites estruturais reais são (1) a serialização forçada por SetMaxOpenConns(1) + revalidação síncrona de auth, que transformam concorrência em fila, e (2) a ausência de camadas internas, que concentra DDL, migração, seed, authz e handlers em um único ponto. A transição para produção não exige trocar a stack — exige, nesta ordem: WAL + pool maior, cache de auth, autorização real no servidor, camada de repositório com migrações versionadas, e sessão fora de sessionStorage. Go/Gin + Next.js + SQLite sustentam com folga cada um desses passos, e a decisão de trocar SQLite só precisa ser tomada quando (e se) a escrita concorrente se tornar o fator limitante — o que a camada de repositório tornará barato.
