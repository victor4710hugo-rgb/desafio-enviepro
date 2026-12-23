Auditoria do fluxo JWT: EnviePro CRM

Veredicto

A base está correta e acima da média para um projeto desse porte: algoritmo fixado, exp/iat obrigatórios, token_version fail-closed, autoridade do papel no banco e mensagem de login genérica. Os riscos reais estão fora do parser: revogação por sessão, enumeração por tempo no login, ausência de rate limit, reaproveitamento de IDs de usuário, e a interação entre erros do Auth e o logout automático do frontend.

Os itens que mais merecem atenção:


Login sem proteção contra força bruta (e com vazamento de existência de e-mail por tempo de resposta).

Sem logout no servidor e sem revogação por sessão (só invalidação global por usuário).

Possível reuso de id de usuário apagado, que reabilita tokens antigos (depende do schema).

“Bloqueio de usuário” não é um estado de primeira classe.

Erros transitórios de banco no Auth podem derrubar a sessão no frontend (a verificar).



1. Assinatura e claims

Ataque	Situação	Análise
alg=none	Protegido	Com WithValidMethods(["HS256"]) a biblioteca rejeita o método antes de resolver a chave. O none só passaria com a chave UnsafeAllowNoneSignatureType, que não é usada.
Confusão HS256/RS256	Não aplicável	O ataque exige que o verificador aceite RS256 usando a chave pública como segredo HMAC. Aqui só existe um segredo simétrico e só HS256 é aceito (nem HS384/HS512).
Sem exp	Protegido	WithExpirationRequired().
Sem iat	Protegido	WithIssuedAt() rejeita iat no futuro, e o claims.IssuedAt != nil cobre a ausência.
token_version ausente/nulo	Protegido (fail-closed)	O *int distingue “ausente” de “0”, e != nil && == rejeita o ausente. É uma boa escolha de modelagem.
Papel alterado no banco com token antigo	Protegido	O contexto usa o papel lido do banco, não o claim. Rebaixar um usuário vale na próxima requisição.
Falsificação	Depende do segredo	Ver abaixo.

Observações sobre esse bloco


Papel no claim é decorativo. Faça um grep para garantir que nenhum código decide acesso com claims.Papel. Hoje ele só deveria servir para diagnóstico.

Segredo de 32 bytes é só tamanho, não entropia. "aaaaaaaa…" passa. Gere com openssl rand -base64 48, rejeite valores de exemplo do .env.example no startup e garanta que o .env não entra no Git nem na imagem.

Mensagens de erro do parse não devem chegar ao cliente. Qualquer falha vira o mesmo 401.

Subject: strconv.Atoi aceita "+5". É inofensivo (a busca é por inteiro), mas parse estrito evita surpresas.

Reuso de ID de usuário (risco médio, a verificar no schema). Se usuarios.id for INTEGER PRIMARY KEY sem AUTOINCREMENT, o SQLite pode reaproveitar o maior rowid depois de um DELETE. Um usuário novo herdaria o sub de um token antigo e, se o token_version coincidir (ambos em 0 ou 1, por exemplo), esse token passaria a autenticar como o usuário novo, com o papel dele. Mitigações: AUTOINCREMENT, soft delete, ou um identificador aleatório por usuário/sessão no claim (a proposta de sessões na seção 2 resolve isso de vez).

Timing no login (enumeração de e-mail). Se o e-mail não existe e o código retorna sem chamar o bcrypt, a resposta é dezenas de milissegundos mais rápida, o que revela quais e-mails existem apesar da mensagem genérica. Correção: comparar sempre contra um hash falso.


go
var hashFalso, _ = bcrypt.GenerateFromPassword([]byte("senha-falsa-constante"), bcryptCost) // mesmo custo dos reais

hash := hashFalso
if achou {
	hash = []byte(senhaHash)
}
err := bcrypt.CompareHashAndPassword(hash, []byte(senha))
if !achou || err != nil {
	ResponderErro(c, http.StatusUnauthorized, "E-mail ou senha inválidos")
	return
}

Também vale limitar a senha a 72 bytes (limite do bcrypt), usar custo 12 e exigir comprimento mínimo.


2. Revogação e ciclo de vida

Como o token_version funciona na prática

Ele é um contador por usuário gravado no token na emissão. A cada requisição o Auth compara o valor do token com o do banco. Incrementar o contador invalida de imediato todos os tokens já emitidos para aquele usuário, sem lista de bloqueio. Como o Auth já consulta o banco em toda requisição, a revogação custa zero extra.

Os incrementos devem acontecer no mesmo UPDATE que muda o dado, para não haver janela intermediária:

sql
UPDATE usuarios SET senha_hash = ?, token_version = token_version + 1 WHERE id = ?;

Evento	Efeito hoje	Observação
Troca/reset de senha	Invalida todas as sessões, inclusive a atual	Devolva um token novo na resposta da troca, ou o usuário é deslogado no meio da operação.
Mudança de papel	Já vale imediatamente (papel vem do banco)	Incrementar é opcional. Útil se algum caminho futuro confiar no claim.
Exclusão de usuário	Funciona (sql.ErrNoRows → 401)	Quebra se o ID for reaproveitado (ver seção 1).
Bloqueio de usuário	Não existe como estado	O SELECT só traz nome, papel, token_version. Bloquear via incremento derruba os tokens, mas o usuário faz login de novo na hora. Falta uma coluna ativo/bloqueado_em, checada no login e no Auth.

O que ainda não está coberto


Logout no servidor. O logout do frontend só apaga o sessionStorage. O token continua válido por até 8h se foi copiado. Com token_version, o único logout possível é o global (derruba todos os dispositivos).

Revogação por sessão. Como o Auth já faz uma consulta por requisição, a solução é quase gratuita: um identificador de sessão (sid/jti) no token e uma tabela de sessões.


sql
CREATE TABLE sessoes (
  id          TEXT PRIMARY KEY,      -- 128 bits aleatórios, vai no claim jti
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  criada_em   TEXT NOT NULL,
  expira_em   TEXT NOT NULL,
  revogada_em TEXT
);

sql
-- no Auth, uma única query (substitui a atual)
SELECT u.nome, u.papel, u.token_version, s.revogada_em
FROM usuarios u JOIN sessoes s ON s.usuario_id = u.id
WHERE u.id = ? AND s.id = ? AND s.expira_em > ?;

Com isso, POST /auth/logout marca revogada_em, uma tela “sair de todos os dispositivos” incrementa token_version, e o reuso de ID deixa de importar porque o jti é único. Se guardar IP e user-agent por sessão, trate como dado pessoal (LGPD): defina retenção.


Janela fixa de 8h, sem refresh nem expiração por ociosidade. O usuário é forçado a logar de novo no meio do expediente, e um token roubado vale as 8h inteiras. Opções:

access token curto (~15 min) mais refresh token opaco, rotativo, guardado com hash na tabela de sessões e com detecção de reuso;

ou, mais simples e honesto, como todo request já bate no banco, o benefício “stateless” do JWT já não existe: um token de sessão opaco (aleatório, com hash no banco, expiração deslizante) teria a mesma segurança com menos peças. O JWT atual é aceitável, mas não é obrigatório mantê-lo.



Outros pontos: não existe fluxo de reset/expiração de senha nem política de troca obrigatória no primeiro acesso do admin inicial. Verifique também que não há como rebaixar ou excluir o último admin (lockout).


Erros do Auth e o logout automático do frontend

O frontend trata qualquer 401 como sessão encerrada e faz logout. Se o Auth devolver 401 para um erro transitório (SQLITE_BUSY, contexto cancelado, timeout com SetMaxOpenConns(1)), o usuário é deslogado por um soluço do banco. Garanta que:


sql.ErrNoRows → 401 (usuário não existe mais);

qualquer outro erro de banco → 500/503, nunca 401.



3. sessionStorage + Bearer vs cookie HttpOnly; SameSite

Fato-chave do cenário atual: localhost:3000 e localhost:8080 são cross-origin, mas same-site (o site ignora a porta). Isso muda a análise:

Critério	sessionStorage + Bearer (atual)	Cookie HttpOnly; Secure; SameSite=Lax
XSS: roubo do token	Qualquer script (inclusive dependência npm comprometida) lê e exfiltra o token.	O token fica ilegível para JS. O XSS ainda usa a sessão dentro da página, mas não leva a credencial para reutilizar depois.
CSRF	Imune: o navegador não anexa o header sozinho.	Exposto: precisa de SameSite, checagem de Origin/Sec-Fetch-Site e, idealmente, token anti-CSRF nas mutações. Como é same-site (e subdomínios do mesmo domínio contam como same-site), SameSite sozinho não basta.
CORS	Sem credenciais: AllowOrigins exato e Authorization em AllowHeaders.	Exige Access-Control-Allow-Credentials: true, origem exata (nunca *) e credentials: "include" no fetch.
Abas	Token por aba: aba nova exige novo login, e fechar a aba limpa a sessão (menor raio de dano, pior UX).	Compartilhado entre abas e persiste conforme Max-Age.
SSR/Server Components/middleware	Não enxergam a sessão.	Enxergam, se a requisição passar pelo Next.
Logout/revogação	Cliente apaga; o servidor não participa.	O servidor expira o cookie (Set-Cookie com Max-Age=0) e revoga a sessão.
Desenvolvimento em localhost	Simples.	Cookies não isolam por porta: outras aplicações em localhost compartilham o jar (use nome específico). Secure em http://localhost funciona em Chrome/Firefox, mas teste no Safari.

Produção: app.dominio e api.dominio são same-site, o que torna o cookie viável. Se forem domínios registráveis diferentes, o cookie vira cross-site (SameSite=None; Secure), e as restrições a cookies de terceiros dos navegadores passam a atrapalhar.

Recomendação: hoje o modelo atual é aceitável para uso local. Para produção, a opção mais limpa é o Next como BFF: um rewrites (/api/* → http://localhost:8080/*) torna tudo same-origin, elimina o CORS, permite cookie HttpOnly; Secure; SameSite=Lax; Path=/ e habilita Server Components e middleware com sessão. Mantenha a checagem de Origin nas mutações. Enquanto o token estiver no sessionStorage, o que mais reduz risco é uma CSP restritiva e disciplina com dependências.


4. Brechas menores e melhorias

URL.Path == "/auth/login" vs FullPath()

O comportamento atual é fail-closed: /auth/login/ (barra final) ou //auth/login não batem e caem em 401. Não é um bypass, e a comparação exata (sem HasPrefix) é correta. O ponto fraco é estrutural: há duas fontes de verdade para “o que é público” (a declaração da rota e a string no middleware). Duas melhorias:


Registrar /auth/login fora do grupo protegido e remover a exceção do middleware. O FullPath() é o padrão da rota registrada e é preferível a URL.Path, mas sair da string é melhor ainda.

Um teste que audita a tabela de rotas, de modo que uma rota nova esquecida fora do grupo apareça na CI:


go
func TestTodasAsRotasExigemAuth(t *testing.T) {
	r := novoRouterTeste(t) // o seu configurarRotas(db), se devolver *gin.Engine
	publicas := map[string]bool{"POST /auth/login": true /* + "GET /health" se ficar público */}
	for _, ro := range r.Routes() {
		if publicas[ro.Method+" "+ro.Path] {
			continue
		}
		caminho := regexp.MustCompile(`:[^/]+`).ReplaceAllString(ro.Path, "1")
		w := httptest.NewRecorder()
		req := httptest.NewRequest(ro.Method, caminho, nil)
		r.ServeHTTP(w, req)
		if w.Code != http.StatusUnauthorized {
			t.Errorf("%s %s sem token respondeu %d (esperado 401)", ro.Method, ro.Path, w.Code)
		}
	}
}

iss, aud, nbf e jti

Hoje, com um único emissor e um único consumidor, o risco prático é baixo. O que justifica adicionar agora é o reuso do mesmo JWT_SECRET entre ambientes (um token de staging seria aceito em produção). Use segredos distintos por ambiente e adicione:

go
const (
	jwtIssuer   = "enviepro-api"
	jwtAudience = "enviepro-web"
	jwtLeeway   = 30 * time.Second
)

// emissão: RegisteredClaims{Issuer: jwtIssuer, Audience: jwt.ClaimStrings{jwtAudience}, ID: sessaoID, ...}

tok, err := jwt.ParseWithClaims(raw, claims, keyfunc,
	jwt.WithValidMethods([]string{"HS256"}),
	jwt.WithExpirationRequired(),
	jwt.WithIssuedAt(),
	jwt.WithIssuer(jwtIssuer),
	jwt.WithAudience(jwtAudience),
	jwt.WithLeeway(jwtLeeway),
)

Requerer iss/aud desloga todos uma única vez (os tokens antigos não os têm). Isso é aceitável com validade de 8h. O nbf tem pouco valor com iat validado. O jti é o que habilita a revogação por sessão. Adicionar um kid no header facilita rotacionar o segredo no futuro (hoje, rotacionar derruba todas as sessões).

Clock skew e time.Now()

Com uma única instância, emissor e verificador usam o mesmo relógio, então o skew é zero. O risco aparece com vários processos ou com saltos de relógio (NTP, máquina suspensa e retomada): como WithIssuedAt() rejeita iat no futuro, um salto para trás invalida tokens recém-emitidos. Use um leeway pequeno (5 a 30 s; maior estende a validade do token). Para testes, injete o relógio com jwt.WithTimeFunc.

/health atrás de Auth

Probes de orquestrador não têm token e falham. Torne o /health público e mínimo ({"status":"ok"}, sem versão nem detalhes), sem tocar no banco. Com SetMaxOpenConns(1), um endpoint público que usa a única conexão é vetor de negação de serviço. Se precisar de /ready com ping no banco, restrinja à rede interna ou limite a taxa e use timeout.

Força bruta no login

Hoje nada limita tentativas, e o bcrypt faz cada tentativa custar CPU, o que também é vetor de DoS.


Rate limit por IP antes do bcrypt, com 429 e Retry-After.

Throttle por conta com atraso progressivo, em vez de bloqueio duro: o bloqueio permite que um atacante tranque contas de vítimas de propósito.

Limite de concorrência de bcrypt (semáforo) e limite de corpo da requisição.

SetTrustedProxies: o padrão do Gin confia em todos os proxies, então X-Forwarded-For é forjável e contorna o rate limit por IP. Configure router.SetTrustedProxies(nil) ou a lista real.

Logs de falha com request_id e o ID do usuário (quando existe), sem o e-mail em texto puro.


go
type limitador struct {
	mu sync.Mutex
	m  map[string]*rate.Limiter // limpar entradas antigas periodicamente
}

func (l *limitador) permitir(chave string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	lim, ok := l.m[chave]
	if !ok {
		lim = rate.NewLimiter(rate.Every(12*time.Second), 5) // ~5 rajada, 5/min sustentado
		l.m[chave] = lim
	}
	return lim.Allow()
}
// middleware no POST /auth/login: if !lim.permitir(c.ClientIP()) { c.Header("Retry-After", "60"); 429 }

Esse limitador é em memória (válido para uma instância). Com várias instâncias, passa para uma store compartilhada.

Outros pontos rápidos


Cache-Control: no-store nas respostas de /auth/login e /auth/me; confirme que o middleware de diagnóstico não loga headers (Authorization) nem o corpo do login.

No apiFetch, imponha que path comece com / e nunca monte URL a partir de entrada do usuário, para o token não ser enviado a outra origem.

Verifique que o admin inicial não tem senha padrão fora de desenvolvimento e force a troca no primeiro acesso.

No /login do frontend, sanitize o parâmetro next (evita open redirect).



Plano priorizado

Prioridade	Item	Esforço
Alta	Rate limit no login, SetTrustedProxies, hash falso para igualar o tempo	Baixo
Alta	Auth: erro de banco ≠ 401 (500/503); sql.ErrNoRows → 401	Baixo
Alta	Confirmar AUTOINCREMENT (ou soft delete) em usuarios	Baixo
Alta	Coluna ativo, checada no login e no Auth, com incremento do token_version ao bloquear	Baixo/Médio
Média	Tabela sessoes + jti + POST /auth/logout (revogação por sessão)	Médio
Média	/health público sem banco; /login fora do grupo protegido + teste de auditoria de rotas	Baixo
Média	iss/aud, leeway, segredo por ambiente, validação de entropia do JWT_SECRET	Baixo
Média	Troca de senha devolvendo token novo; senha mínima e limite de 72 bytes; bcrypt custo 12	Baixo
Baixa/Futuro	Refresh token rotativo ou sessão opaca; cookie HttpOnly + BFF no Next; CSP estrita	Médio/Alto

Pontos que dependem do código real e valem conferência antes de agir: o CREATE TABLE usuarios (autoincremento e existência de coluna de ativação), o que o Auth responde em erro de banco, o custo bcrypt usado, e se alguma regra de autorização lê claims.Papel.
