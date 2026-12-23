Análise arquitetural: EnviePro CRM

1. Responsabilidades e fronteiras

Camada	Responsabilidade real	Fronteira / contrato
Frontend (Next.js)	Renderização, estado de sessão (auth-context), visibilidade de UI por papel (permissoes.ts), injeção do Bearer e reação a 401/403 (apiFetch).	HTTP/JSON com a API. Não é fonte de verdade de autorização.
API (Go/Gin)	Autenticação, autorização por rota, regras de negócio, agregações (/funil, /vendas/resumo), validação de entrada. Hoje tudo isso está em main.go.	Rotas REST. Única porta de acesso aos dados.
Banco (SQLite)	Persistência e estado de autorização (usuarios.papel, token_version).	Acessado só pelo backend via database/sql, com 1 conexão.
Auth/Authz	Emissão do JWT (identidade + papel + token_version), validação de assinatura/expiração e revalidação no banco a cada requisição.	O banco é a autoridade; o token é só um portador de identidade.

Fluxo ponta a ponta de uma requisição autenticada

1. Login: POST /auth/login → credenciais ok → JWT HS256 (8h, papel, token_version)
2. Frontend guarda em sessionStorage["enviepro_token"]
3. Página chama apiFetch("/clientes") → Authorization: Bearer <jwt>
4. Browser: preflight CORS (origem http://localhost:3000, header Authorization)
5. Gin: middlewares de diagnóstico/panic → CORS
6. Auth(db): valida assinatura + exp → SELECT nome, papel, token_version
   → compara token_version → injeta usuário/papel no contexto
7. RequireRole("admin") (somente em /usuarios e GET /vendas)
8. Handler: SQL no SQLite (pool de 1 conexão) → JSON
9. Frontend: 401 → evento auth:unauthorized (logout); 403 → api:forbidden

Um ponto importante é que o papel efetivo vem do banco, não do claim do JWT. Alterar o papel de um usuário tem efeito imediato, e incrementar token_version invalida tokens já emitidos.

2. Pontos fortes


Simplicidade operacional: há um binário Go e um arquivo de banco, sem servidor de banco, sem fila e sem cache. O modernc.org/sqlite dispensa CGO, então a compilação cruzada é trivial e as imagens ficam pequenas.

Revogação real de sessão: a revalidação por requisição e o token_version resolvem o problema clássico do JWT stateless, que é não conseguir revogar. Isso é raro em sistemas desse porte.

Segurança de transporte de sessão: sessionStorage limita o token à aba, o JWT dura 8h e o JWT_SECRET tem mínimo de 32 bytes validado no boot (falha rápido). O token vai em header e não em cookie, então não há CSRF clássico.

Separação de papéis em duas camadas: o backend aplica o RequireRole e o frontend só esconde elementos. O contrato é correto: a UI não é tratada como segurança.

Tratamento de erros padronizado: o middleware de panic evita queda do processo, e o contrato 401/403 virou eventos tratados em um único ponto (apiFetch), o que evita lógica espalhada pelas páginas.

Boa base de dev/teste: o seed automático e o admin inicial deixam o ambiente reproduzível em um comando.


3. Gargalos e acoplamentos críticos para produção multiusuário

#	Risco	Por que importa	Severidade
1	SetMaxOpenConns(1) + Auth consultando o banco em toda requisição	Todas as requisições se serializam em uma única conexão, e o Auth disputa essa conexão com os handlers. Uma agregação lenta (/funil, /vendas/resumo) bloqueia até o login e o /auth/me de todos (head-of-line blocking). Se algum handler mantiver rows abertos ou uma transação enquanto dispara outra query, há risco de deadlock com apenas 1 conexão.	Alta
2	Autorização incompleta nas rotas de escrita	Segundo a descrição, só /usuarios e GET /vendas têm RequireRole. O CRUD de /clientes exige apenas autenticação. Se os handlers não checarem o papel, qualquer usuário logado, inclusive consulta, pode escrever. Vale confirmar no código.	Alta
3	Inconsistência do papel consulta	O banco aceita consulta, mas a matriz do frontend só conhece admin e vendedor. O comportamento da UI para consulta é indefinido: pode expor botões que o backend deveria negar, ou esconder tudo. Há dois lugares definindo o modelo de permissão, sem fonte única.	Alta
4	Handlers, migrações, seed e bootstrap no mesmo main.go	Não há camada de serviço nem repositório. Não dá para testar regra de negócio sem subir HTTP e banco, e trocar o SQLite implica reescrever os handlers. As migrações inline não são versionadas nem transacionais, e o seed no startup é risco em produção.	Alta
5	SQLite em arquivo local (./crm.db)	Cada instância tem seu próprio banco, o que impede escala horizontal e deploy sem downtime. Duas instâncias disputariam migração, seed e criação do admin. Backup, volume persistente e restore ficam sob responsabilidade do operador.	Alta (se houver mais de 1 instância)
6	JWT em sessionStorage	Qualquer XSS (dependência npm comprometida, conteúdo injetado) exfiltra o token. Como o token está legível por JS, não há defesa em profundidade. Além disso, o Next não consegue usar a sessão no servidor (SSR/Server Components/middleware), então a proteção de rota e o carregamento de dados ficam todos no cliente, com flash de conteúdo e perda de benefícios do App Router.	Média
7	CORS fixo em http://localhost:3000	É bloqueador de deploy: qualquer domínio real exige recompilar. Também não há separação por ambiente.	Média (impeditivo no deploy)
8	/health atrás de Auth	Probes de orquestrador/balanceador não têm token, então a checagem falha ou obriga a abrir uma credencial. Um health check deve ser público e leve.	Média
9	Lacunas prováveis a verificar	Rate limiting e lockout no login, política de hash de senha, senha padrão do admin inicial, PRAGMA de WAL/busy_timeout/foreign_keys, paginação nas listagens, índices (por exemplo no último contato de clientes, etapa de oportunidades, data de vendas), context com timeout nas queries. A descrição não menciona nenhum deles.	Média
10	HS256 com segredo único	Todo serviço que valida o token também pode emiti-lo, e a rotação de segredo derruba todas as sessões. Não é problema hoje, mas limita uma evolução para múltiplos serviços.	Baixa

4. Recomendações priorizadas

Curto prazo (sem quebra de contrato)


Fechar a autorização. Aplicar RequireRole (ou middleware por método) nas rotas de escrita: consulta só lê e vendedor/admin escrevem. Se o comportamento atual for permissivo, isso corrige um bug e não é uma quebra de contrato.

Fonte única de permissões. Fazer /auth/me devolver também a lista de capacidades (por exemplo ["clientes:write", ...]) e fazer o permissoes.ts consumir isso. Ao mesmo tempo, definir explicitamente o papel consulta na UI (somente leitura).

Configuração por ambiente. Mover CORS_ORIGINS, caminho do banco, porta e TTL do JWT para variáveis de ambiente, mantendo os valores atuais como padrão.

Endurecer o SQLite. Configurar journal_mode=WAL, busy_timeout, foreign_keys=ON e synchronous=NORMAL (via DSN do modernc). Adicionar índices nas colunas dos filtros e agregações. Usar QueryContext com timeout e garantir rows.Close() em todos os handlers.

/health público (liveness simples) e, se quiser, um /ready que testa o banco.

Rate limit e lockout no /auth/login, e uma regra para impedir o admin inicial com senha padrão fora de desenvolvimento.

Refatoração mecânica do main.go, sem mudar comportamento: internal/config, internal/httpapi (handlers), internal/auth, internal/store (SQL), cmd/api/main.go só com a composição. É o passo que destrava todo o resto.

Cabeçalhos de segurança e CSP no Next para reduzir o impacto do XSS enquanto o token estiver em sessionStorage.


Médio prazo (preparar para produção)


Camadas handler → service → repository, com interfaces nos repositórios, testes unitários com SQLite em memória e testes de integração das rotas.

Migrações versionadas (por exemplo goose ou golang-migrate, com embed) e o seed fora do startup, em cmd/seed, para dev e demo.

Pools separados de leitura e escrita: com WAL, usar um pool de leitura com várias conexões e um de escrita com 1 conexão. Isso elimina o gargalo de leitura sem abrir mão da simplicidade do SQLite.

Reduzir o custo do Auth: o lookup passa a usar o pool de leitura, e, se necessário, um cache em memória com TTL curto (5 a 15 s) invalidado nas escritas de usuarios. Isso é um trade-off, porque a revogação deixa de ser instantânea dentro do TTL.

Sessão mais segura: access token curto (~15 min) mais refresh token rotativo em cookie HttpOnly; Secure; SameSite. Idealmente o Next atua como BFF (route handlers ou rewrites no mesmo origin), o que elimina o CORS entre origens e permite uso da sessão em Server Components e middleware. Mutações passam a exigir proteção CSRF.

Observabilidade: log/slog estruturado, request ID, métricas (latência por rota, tempo de espera por conexão) e log de auditoria para ações administrativas.

Contrato da API: OpenAPI e cliente TypeScript gerado, com paginação, filtros e formato de erro padronizados.

Operação: Dockerfile e CI (lint, testes, build), volume persistente para o banco e backup contínuo (Litestream ou equivalente).

Gatilho de decisão sobre o banco: migrar quando houver mais de uma instância, escritas concorrentes altas ou necessidade de réplica/HA.


Longo prazo


PostgreSQL (pgx + sqlc) quando o gatilho acima ocorrer. Se a camada de repositório estiver feita, é uma troca de implementação sem tocar nos handlers. Manter SQLite para dev/teste local é viável.

Escala horizontal da API: instâncias stateless atrás de balanceador, migrações executadas como job separado, e cache (Redis) apenas onde houver medição que justifique.

Autorização mais rica: RBAC com permissões granulares por recurso, ou propriedade de registros (por exemplo “vendedor vê só os seus clientes”), além de trilha de auditoria completa.

Identidade: SSO/OIDC, MFA, e migração de JWT HS256 para chaves assimétricas com kid e rotação, se surgirem outros serviços.

Cargas analíticas: agregações de funil e vendas via views materializadas, tabelas de resumo ou jobs assíncronos, com tracing (OpenTelemetry) ponta a ponta.


Ordem sugerida de ataque

Os itens de maior retorno por menor esforço são: (1) fechar a autorização e unificar o papel consulta, (2) PRAGMAs, índices e /health público, (3) quebrar o main.go em camadas. Os três reduzem risco real hoje e são pré-requisito para tudo o que vem depois, incluindo a troca eventual de banco.

Uma ressalva: a análise parte apenas dos fatos descritos. Os itens marcados como “verificar” (papel nas rotas de escrita, PRAGMAs, índices, hash de senha, admin padrão) dependem do código real e devem ser confirmados antes de priorizar.
