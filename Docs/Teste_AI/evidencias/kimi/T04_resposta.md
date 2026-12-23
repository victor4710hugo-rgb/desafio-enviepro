Auditoria Técnica — Fluxo de Autenticação JWT (EnviePro CRM)
1. Segurança da validação de assinatura e claims
1.1 Proteção contra alg=none — ✅ Correta
jwt.ParseWithClaims com jwt.WithValidMethods(["HS256"]) fecha a porta do ataque clássico alg=none. O parser da v5 rejeita qualquer token cujo método de assinatura não esteja na lista de métodos aceitos, antes de verificar a assinatura — um token sem assinatura (alg: "none") nunca passa. Detalhe importante: WithValidMethods também resolve a confusão entre famílias de algoritmos (HMAC vs. RSA vs. ECDSA), porque o método permitido é explicitamente HS256, não "qualquer HMAC" nem uma string solta.
1.2 Algorithm confusion (HS256↔RS256) — ✅ Correta no v5
O ataque clássico contra implementações antigas do dgrijalva/jwt-go (forjar um token RS256 usando a chave pública como HMAC-secret) não se aplica aqui por duas razões combinadas:
WithValidMethods(["HS256"]) restringe explicitamente a família HMAC.
O segredo é um valor opaco de configuração (JWT_SECRET >= 32 bytes), não um par de chaves PEM — não existe chave pública vazada para abusar.
Uma observação de higiene: obterJWTSecret() deveria carregar o segredo uma vez no startup e armazená-lo em memória (ou como campo de uma struct Auth), em vez de reler os.Getenv a cada assinatura/validação. Não é vulnerabilidade, mas evita comportamento dependente do ambiente e facilita rotação futura.
1.3 Claims obrigatórios — ✅ Bem coberto
WithExpirationRequired() — o parser rejeita tokens sem exp. Isso é exatamente a defesa contra o esquecimento comum de exp.
WithIssuedAt() — valida iat (rejeita iat no futuro, com margem de leeway zero por padrão).
A checagem redundante claims.IssuedAt != nil + token.Valid é defesa em profundidade correta (a checagem nil é necessária porque WithIssuedAt valida o valor, mas não a presença do ponteiro; sem iat, IssuedAt é nil e token.Valid ainda poderia passar dependendo da configuração).
1.4 token_version nulo — ⚠️ Brecha real (baixa severidade prática)
O middleware exige claims.TokenVersion != nil, o que está correto — um token antigo sem o claim (emitido antes da migração de token_version) é rejeitado. Porém, o código como descrito valida assim:
go


claims.TokenVersion != nil && *claims.TokenVersion == tokenVersionAtual

Se usuario.TokenVersion no banco for NULL (usuário criado antes da migração e nunca atualizado, ou inserção manual), a query retorna tokenVersionAtual = 0 (ou o valor zero do scan), e o comparativo falha silenciosamente → usuário nunca consegue autenticar, sem mensagem clara. Recomendação: na migração de boot, fazer UPDATE usuarios SET token_version = 1 WHERE token_version IS NULL, e ao criar usuário (usuarios.go), sempre inicializar token_version = 1 explicitamente. O login deveria rejeitar usuários com token_version IS NULL com erro 500 controlado ("usuário em estado inválido — contate o administrador"), não um 401 genérico que induz a troca de senha.
1.5 Alteração de papel com token antigo — ✅ Mitigado, com nuance positiva
O middleware faz duas coisas certas: (a) recarrega papel do banco e valida contra a lista permitida, e (b) popula o contexto com dados do banco, não dos claims. Consequência: se um admin altera o papel de um usuário de vendedor para consulta e incrementa token_version, o token antigo morre na comparação de versão. Se o papel for alterado sem incrementar token_version, o token antigo continua tecnicamente válido quanto à assinatura, mas o papelAtual lido do banco passa a ser consulta — e as checagens RequireRole que usam o contexto continuam funcionando com o papel atual. Ou seja: mesmo sem revogação, a autorização não é "congelada no token".
Atenção de consistência: incrementar token_version deve ser uma regra em todas as mutações de usuarios.go (troca de senha, troca de papel, desativação). Se algum UPDATE futuro esquecer isso, cria-se o cenário "token antigo continua válido apesar da mudança". Recomendo encapsular: func (r *UsuarioRepo) InvalidarSessoes(ctx, id) que faz UPDATE usuarios SET token_version = token_version + 1 — e proibir UPDATE direto em token_version fora dela.
2. Revogação e ciclo de vida do token
2.1 Como o token_version funciona na prática
É um contador de geração de credencial por usuário:

Evento 	Ação no backend 	Efeito


Login bem-sucedido	Emite token com TokenVersion = v atual	Sessão válida
Troca de senha	token_version++	Todos os tokens existentes (que carregam v) falham na comparação → logout global forçado
Alteração de papel	token_version++	Idem
Desativação/bloqueio	token_version++ (ou exclusão)	Idem
A validação por requisição contra o SQLite (SELECT ... WHERE id = ?) transforma a revogação em quase-imediata: no máximo dura uma requisição o token antigo. Como já discutido na análise arquitetural, esse hit síncrono é o gargalo de escala — mas para a semântica de revogação, é a implementação mais simples possível e está correta.
Condição necessária: TokenVersion no claim é *int — ponteiro. Isso é correto (distingue "ausente" de "zero"), mas exige que gerarToken nunca emita nil. Se usuario.TokenVersion vier NULL do banco e for passado como ponteiro, o claim serializa como null e o middleware rejeita — comportamento defensivo correto, porém confuso para debug. A regra do item 1.4 (nunca permitir NULL) elimina a classe inteira de problemas.
2.2 Cenários NÃO cobertos
a) Logout de sessão única vs. global. Hoje o sistema só tem invalidação global (mata todas as sessões do usuário). Não há como derrubar "apenas a sessão do computador do estagiário" sem derrubar a do gerente também. Para isso seriam necessários session IDs (jti) com tabela de sessões ativas (sessoes: id, usuario_id, jti, criado_em, revogado_em) — aí o logout faz UPDATE sessoes SET revogado_em = now WHERE jti = ?, e o middleware checa ambos: token_version (global) e sessao revogada (individual). Custo: uma tabela e mais uma checagem (ou cache). Vale a pena quando houver múltiplos dispositivos por usuário.
b) Janela de 8h sem refresh token. O token dura 8h no sessionStorage. Se o usuário fecha o laptop às 17h com o token das 14h, ao abrir às 9h do dia seguinte o token expirou → redirecionamento para login. Isso é aceitável para CRM interno de jornada única, mas há dois atritos: (1) trabalho noturno/fins de semana exige re-login; (2) sem refresh token, não há como renovar semana de sessão sem re-autenticação.
Um meio-termo barato: rotação com cookie de refresh (HttpOnly, SameSite=Strict, path /auth/refresh) + endpoint POST /auth/refresh que emite novo access token de 8h se o refresh (30 dias, token_version igual) for válido. Alternativa ainda mais barata para este estágio: reduzir o exp para 1h e manter a revalidação por requisição — a janela de exposição de um token roubado cai de 8h para 1h, sem nenhuma infra extra, porque a revogação por token_version já funciona por request.
c) Logout frontend não é logout backend. O logout() do auth-context limpa o sessionStorage, mas o token continua válido até expirar (8h). Sem mesa de revogação, é o comportamento padrão do JWT — aceitável, mas deve ser documentado: "logout local não invalida o token". Se houver requisito de segurança para logout real, a resposta é a tabela de sessões do item (a).
3. Trade-offs: sessionStorage + Bearer vs. Cookie HttpOnly; SameSite
3.1 Matriz comparativa no cenário atual

Critério 	sessionStorage + Bearer (atual) 	Cookie HttpOnly; SameSite=Lax/Strict


Risco XSS	🔴 Alto — qualquer JS injetado lê enviepro_token e exfiltra para atacante. A superfície de XSS do Next.js é real: conteúdo de cliente renderizado sem sanitização, dependência comprometida no bundle	🟢 Baixo — cookie inacessível a document.cookie
Risco CSRF	🟢 Inexistente — o atacante não consegue ler o sessionStorage de outra aba/origem para montar o header Authorization	🟡 Moderado — exige SameSite=Lax/Strict + anti-CSRF token para mutações
Funciona com CORS localhost:3000 → localhost:8080	✅ Sim, header explícito	✅ Sim, com SameSite=Lax (cross-site de porta diferente é "site" diferente no modelo do Chrome — Strict pode quebrar navegação entre 3000 e 8080; Lax + Secure local é inatingível, Secure não funciona em http://localhost, exceto que browsers tratam localhost como trustworthy — prático: SameSite=Lax, sem Secure em dev)
Compatível com SSR futuro	❌ Não — Server Component nunca vê o token	✅ Sim — o browser envia o cookie automaticamente; SSR autenticado passa a ser possível
Imunidade a roubo via extensão de browser	🔴 Nenhuma	🟡 Parcial (extensão ainda pode fazer requests autenticadas em background)
Complexidade de implementação	Já implementado, zero mudança	Média: backend passa a emitir Set-Cookie no login, middleware lê cookie, frontend precisa de CSRF token para POST/PUT/DELETE, apiFetch muda
3.2 Veredito para o EnviePro
Hoje (uso local/monousuário, localhost): o sessionStorage é aceitável desde que a superfície de XSS seja disciplinada — CSP estrita (default-src 'self', sem unsafe-inline), sanitização de qualquer conteúdo de cliente renderizado como HTML (React já escapa por padrão; o risco é dangerouslySetInnerHTML e URLs javascript:), e dependências auditadas. O benefício real do Bearer hoje é a simplicidade: sem CSRF, sem cookies cross-origin, sem estado no backend.
Na migração para produção (domínio real, múltiplos usuários): migrar para cookie HttpOnly; SameSite=Lax; Secure + refresh token — porque aí o ganho de SSR autenticado (dados no primeiro paint, SEO irrelevante mas TTI melhor) se soma à eliminação do vetor XSS de roubo de token. O custo do CSRF token é pequeno (um header X-CSRF-Token validado contra um claim do cookie ou cookie duplo).
3.3 Híbrido intermediário (recomendação prática)
Se a migração completa para cookie não for prioridade: manter Bearer + sessionStorage, mas reduzir exp para 1h (mitiga o dano de um token exfiltrado) e adicionar refresh em cookie HttpOnly — o access token continua em memória/sessionStorage (apenas 1h de risco), e o refresh token, inacessível a XSS, renova a sessão. É o padrão "SPA moderno" e exige poucas mudanças no apiFetch (interceptar 401 → POST /auth/refresh → retry da request original, uma única vez, com trava contra refresh paralelo).
4. Pequenas brechas e melhorias recomendadas
4.1 c.Request.URL.Path == "/auth/login" vs. FullPath() — 🟡 Correto hoje, frágil amanhã
Hoje funciona: URL.Path é o caminho real da requisição, e /auth/login é exatamente a rota registrada. O risco surge se amanhã alguém registrar router.POST("/auth/login/") (trailing slash — o Gin redireciona 301) ou se a rota passar a ter grupo/prefixo. O mais robusto é usar c.FullPath() (o padrão da rota registrada, imune a redirecionamentos) ou, melhor ainda, estruturar a abertura de rota explicitamente: registrar POST /auth/login num grupo público e todo o resto num grupo com router.Group("/", Auth(db)) — eliminando o if de path do middleware inteiramente. Hoje o middleware faz dupla função (auth + routing), o que é o acoplamento real.
4.2 Ausência de iss, aud, nbf — 🟡 Baixo risco hoje, boa prática
iss (Issuer): sem ele, um token válido desta aplicação seria aceito por qualquer outra aplicação que compartilhe o mesmo JWT_SECRET (cenário real em microsserviços ou ambientes com mesmo segredo). Definir iss: "enviepro-api" e validar com jwt.WithIssuer("enviepro-api") — custo de 2 linhas.
aud (Audience): mesmo raciocínio para direção: validar jwt.WithAudience("enviepro-frontend") impede reuso do token em outro consumidor.
nbf (Not Before): o WithIssuedAt() já rejeita iat futuro, o que cobre o propósito prático de nbf. Adicionar é opcional.
4.3 Clock skew — ⚠️ Detalhe real de produção
time.Now() no servidor validando exp/iat assume relógio perfeito. Em produção com múltiplas instâncias, diferenças de segundos a minutos entre máquinas causam rejeições intermitentes ("token ainda não válido" / "token expirado" cedo demais). Recomendação: configurar leeway explícito na validação — jwt.WithLeeway(30 * time.Second) — e usar NTP nas instâncias. Para 8h de expiração, 30s de leeway é irrelevante para segurança e elimina uma classe inteira de bugs de infra.
4.4 /health atrás de Auth — 🔴 Bug funcional
GET /health protegido por JWT é inútil para seu propósito: load balancers, Docker HEALTHCHECK e Kubernetes probes não têm token. Consequência prática: em deploy com LB, a instância nunca passa no health check → removida do pool → outage. Correção: mover /health para o grupo público (e idealmente fazê-lo checar SELECT 1 no SQLite, retornando 503 se o banco estiver indisponível — "health" de verdade, não apenas "processo vivo").
4.5 Proteção contra força bruta no login — 🔴 Lacuna
POST /auth/login sem rate limiting permite tentativa ilimitada de senhas. A mensagem genérica ("E-mail ou senha inválidos") — correta contra enumeração de usuários — não mitiga o volume. Recomendações em ordem de custo:
Rate limit por IP (middleware em memória, token bucket: ex. 5 tentativas/minuto por IP) — resolve 95% do problema, ~30 linhas.
Rate limit por e-mail-alvo (mesmo bucket, chave composta ip+email ou só email) — mitiga distribuição (botnet batendo no mesmo alvo de IPs diferentes).
Delay progressivo / lockout temporário após N falhas (exponencial, com captcha se CRM ficar exposto à internet).
Auditoria: log estruturado de logins falhos com request_id, IP e e-mail-alvo (hash ou truncado, já que e-mail é PII) — sem isso, não há como detectar padrão de ataque.
Como o bcrypt (CompareHashAndPassword) é propositalmente lento (~50–100ms), o atacante já tem um custo por tentativa — mas com requisições paralelas isso é linearmente paralelizável. Rate limit é necessário.
4.6 Itens menores de hardening
Bearer case-insensitive: correto pela RFC 6750 — manter, mas garantir que o trim do espaço após o prefixo é feito (tokens com espaço à esquerda causam 401 confuso).
Resposta de login expõe e-mail: { token, usuario: { id, nome, email, papel } } — o frontend precisa do papel/nome; o e-mail no payload é dispensável (já foi digitado no login). Minimizar PII em trânsito é boa prática, embora de baixo impacto em HTTPS interno.
senha no body do login: garantir que o handler nunca loga o body bruto (regra geral de logging: sanitizar campos senha, token, authorization em qualquer middleware de log) — vale um teste automatizado sobre o middleware de diagnóstico.
Rotina de expiração de segredo: JWT_SECRET >= 32 bytes é ótimo, mas falta a operação de rotação (mudar o segredo mata todas as sessões — deve ser procedimento documentado, e o boot deve falhar rápido se o segredo mudar entre instâncias em rolling deploy — configuração fora do binário, via env/secret manager).
Síntese da auditoria
O núcleo da validação JWT está tecnicamente correto e bem protegido contra os ataques clássicos (alg=none, algorithm confusion, tokens sem exp) — o golang-jwt/v5 com WithValidMethods + WithExpirationRequired + revalidação de identidade no banco é uma implementação acima da média para um sistema deste porte. Os pontos de atenção reais são operacionais: token_version nunca pode ser NULL (regra de migração e de criação), logout é apenas local, a janela de 8h sem refresh pode ser reduzida para 1h quase de graça, /health precisa sair do Auth, e o login precisa de rate limit. A evolução estrutural natural (cookie HttpOnly + refresh token + sessões com jti) resolve logout por sessão, CSRF e XSS de token simultaneamente — mas só se justifica quando o sistema sair do localhost.
