Revisão técnica de segurança — EnviePro CRM
Escopo: análise de segurança da arquitetura descrita, considerando o backend Go + Gin + SQLite e o frontend Next.js + React 19.
Esta revisão considera exclusivamente os mecanismos informados como existentes. Os riscos de exploração são avaliados tecnicamente, mas não representam vulnerabilidades confirmadas por inspeção direta dos arquivos do repositório.
1. Resumo executivo
O EnviePro já possui controles importantes: consultas parametrizadas, bcrypt, JWT com algoritmo HS256 restrito, validação do token_version no banco, CORS com origem explícita, tratamento centralizado de erros e configuração de proxies confiáveis restrita.
Entretanto, há pontos que merecem atenção antes de uma publicação em produção, especialmente proteção contra XSS, gerenciamento de segredos, força bruta no login, exposição de dados pessoais e hardening HTTP.
Classificação preliminar de riscos
XSS e roubo de JWT
Alto potencial
Um XSS explorável pode permitir a leitura do token armazenado no sessionStorage.
Segredos e credenciais iniciais
Alto potencial
Vazamento do .env, segredo fraco ou credenciais administrativas previsíveis podem comprometer toda a aplicação.
Força bruta no login
Médio/alto
Sem rate limiting, tentativas automatizadas podem aumentar a exposição das contas.
SQL Injection
Baixo, com as informações atuais
Placeholders reduzem significativamente o risco, desde que todos os valores externos sejam parametrizados.
CSRF clássico
Baixo no modelo atual
O Bearer token armazenado em sessionStorage não é enviado automaticamente pelo navegador em requisições cross-site.
CORS e headers HTTP
Revisar antes de produção
A origem restrita é positiva, mas CORS não substitui autorização, HTTPS ou hardening de respostas.
As classificações são preliminares: a severidade efetiva depende da exposição do ambiente, dos dados disponíveis, das permissões da conta comprometida e da possibilidade real de exploração.
2. SQL Injection
Risco preliminar baixo
Mecanismo de exploração
SQL Injection ocorre quando dados controlados pelo usuário são incorporados diretamente à instrução SQL, permitindo alterar sua estrutura.
No EnviePro, o uso de database/sql com placeholders ? é uma proteção importante.
Exemplo seguro:
Go
query := `
    SELECT id, nome, email
    FROM usuarios
    WHERE email = ?
`

err := db.QueryRow(query, email).Scan(
    &usuario.ID,
    &usuario.Nome,
    &usuario.Email,
)
O SQLite recebe a instrução e os valores separadamente. Assim, um e-mail contendo caracteres como aspas e operadores SQL não altera a estrutura da consulta.
Entretanto, parametrizar os valores não protege automaticamente consultas construídas por concatenação.
Pontos de atenção
1. ORDER BY dinâmico
Exemplo vulnerável:
Go
query := "SELECT * FROM clientes ORDER BY " + ordenacao
O nome de uma coluna não pode ser parametrizado como um valor convencional.
A correção é utilizar uma lista de valores permitidos:
Go
colunasPermitidas := map[string]string{
    "nome":    "nome",
    "empresa": "empresa",
    "status":  "status",
}

coluna, ok := colunasPermitidas[ordenacao]
if !ok {
    coluna = "nome"
}

query := "SELECT * FROM clientes ORDER BY " + coluna
A mesma regra vale para ASC e DESC: aceitar apenas opções explicitamente permitidas.
2. Filtros dinâmicos
Ao montar filtros opcionais, os valores precisam continuar parametrizados.
Exemplo seguro:
Go
query := "SELECT * FROM clientes WHERE 1=1"
args := []any{}

if status != "" {
    query += " AND status = ?"
    args = append(args, status)
}

if responsavel != "" {
    query += " AND responsavel = ?"
    args = append(args, responsavel)
}
3. Busca com LIKE
Uma consulta como:
SQL
WHERE nome LIKE ?
é protegida contra SQL Injection quando o valor é passado como parâmetro.
Mas existe outro problema: % e _ são curingas do LIKE.
Isso pode permitir que uma busca aparentemente específica retorne muito mais resultados que o esperado.
Se o objetivo for pesquisar literalmente, escapar os curingas:
Go
func escaparLike(valor string) string {
    valor = strings.ReplaceAll(valor, "!", "!!")
    valor = strings.ReplaceAll(valor, "%", "!%")
    valor = strings.ReplaceAll(valor, "_", "!_")
    return valor
}
E utilizar:
SQL
WHERE nome LIKE ? ESCAPE '!'
O que auditar no código Go
Prioridade de inspeção:
backend/clientes.go
backend/usuarios.go
backend/main.go
consultas de funil e vendas;
qualquer SQL construído com fmt.Sprintf, concatenação ou strings.Builder.
Procurar especialmente:
db.Query
db.QueryRow
db.Exec
tx.Query
tx.Exec
fmt.Sprintf próximo de SQL;
ORDER BY com variável;
filtros recebidos diretamente da URL.
Parecer: manter placeholders em todas as operações e aplicar allowlists para qualquer parte estrutural da SQL que precise ser dinâmica. Não há evidência, nas características fornecidas, de SQL Injection já explorável.
3. Exposição de segredos e dados sensíveis
Prioridade alta antes de produção
3.1. Arquivo .env e JWT_SECRET
O EnviePro utiliza JWT_SECRET com exigência mínima de 32 bytes.
Essa validação é positiva, mas comprimento mínimo não garante aleatoriedade.
Uma chave previsível com 32 caracteres continua sendo inadequada.
Recomendações:
gerar o segredo com um gerador criptograficamente seguro;
utilizar pelo menos 32 bytes de entropia;
não reutilizar o segredo entre desenvolvimento, homologação e produção;
não versionar .env;
manter .env.example apenas com nomes de variáveis e valores fictícios;
restringir permissões de leitura do arquivo;
rotacionar imediatamente um segredo que tenha sido exposto.
Um exemplo para gerar uma chave aleatória em ambiente controlado:
Bash
openssl rand -hex 32
O resultado possui 64 caracteres hexadecimais, representando 32 bytes aleatórios.
Também é importante verificar se o .env não foi incluído anteriormente no histórico Git. Remover o arquivo do commit atual não apaga necessariamente versões anteriores.
3.2. Credenciais de criarAdminInicial
A criação do administrador inicial é uma superfície especialmente sensível.
O risco depende de como criarAdminInicial funciona.
Cenários perigosos:
senha padrão fixa no código;
usuário e senha documentados publicamente;
senha conhecida por toda a equipe;
criação automática de administrador quando não deveria;
endpoint público de bootstrap;
senha inicial sem exigência de troca.
A recomendação é utilizar credenciais iniciais fornecidas por configuração segura, com criação condicionada à ausência de administrador e sem expor a senha em logs.
Também é importante garantir que a rotina não recrie um administrador com senha padrão após uma reinicialização.
3.3. Vazamento de SenhaHash e TokenVersion
A struct Usuario deve proteger campos internos:
Go
type Usuario struct {
    ID           int    `json:"id"`
    Nome         string `json:"nome"`
    Email        string `json:"email"`
    Papel        string `json:"papel"`
    SenhaHash    string `json:"-"`
    TokenVersion int    `json:"-"`
}
O uso de json:"-" é uma boa proteção contra serialização acidental.
Entretanto, não é uma proteção completa: os campos ainda podem aparecer em logs, consultas ou estruturas diferentes.
Recomendo utilizar DTOs específicos para respostas HTTP, contendo somente os campos que o frontend realmente precisa.
Por exemplo:
Go
type UsuarioResposta struct {
    ID    int    `json:"id"`
    Nome  string `json:"nome"`
    Email string `json:"email"`
    Papel string `json:"papel"`
}
Isso reduz a possibilidade de exposição acidental quando a estrutura interna do usuário crescer.
3.4. Dados pessoais e logs
O EnviePro armazena dados como:
nome;
e-mail;
telefone;
empresa;
responsável;
informações comerciais.
Esses dados devem ser tratados como informações sensíveis do ponto de vista operacional e de privacidade, mesmo quando não constituem dados pessoais sensíveis na definição específica da LGPD.
Atenção especial aos logs:
não registrar corpos completos de login;
não registrar headers Authorization;
não registrar JWT;
não registrar senha ou hash;
evitar registrar e-mail e telefone sem necessidade;
não expor SQL completo com valores pessoais;
não devolver stack trace ao frontend.
O diagnóstico estruturado com request_id é uma boa base. Recomendo complementar com eventos de segurança e códigos internos de motivo, sem incluir segredos ou PII desnecessária.
Parecer: o risco não está somente em json:"-", mas em todos os caminhos pelos quais os dados podem sair da aplicação: logs, erros, serialização e ferramentas de monitoramento.
4. Segurança de JWT
Risco moderado, com pontos de atenção altos
A implementação descrita possui boas decisões: HS256, validade limitada, verificação do algoritmo permitido e revalidação de token_version no banco. O JWT não é aceito apenas porque sua assinatura é válida: o estado atual do usuário também é consultado.
Isso reduz riscos de tokens antigos continuarem válidos depois de determinadas alterações administrativas.
Entretanto, existem quatro pontos importantes.
4.1. HS256: adequado, desde que a chave seja protegida
O HS256 utiliza uma chave simétrica para assinar e validar tokens.
É uma escolha adequada para a arquitetura atual, na qual o mesmo backend emite e valida os JWTs.
O principal risco é o comprometimento de JWT_SECRET: quem obtiver a chave poderá potencialmente emitir tokens com claims próprios, inclusive com papel administrativo, desde que consiga produzir claims aceitos pelo middleware.
Recomendações:
manter a chave aleatória e protegida;
restringir seu acesso ao processo backend;
não reutilizar a chave em outros ambientes;
não permitir algoritmos diferentes de HS256;
manter a validação de assinatura e expiração obrigatória.
Não há necessidade imediata de migrar para RS256. Esse algoritmo passa a fazer mais sentido quando diferentes serviços precisam validar tokens sem receber a chave privada de assinatura.
4.2. Validade de oito horas e ausência de refresh token
Uma validade de oito horas é razoável para um MVP, mas cria uma janela relativamente longa para utilização de um token roubado.
O impacto é maior porque o frontend armazena o JWT no sessionStorage.
O token_version permite revogação global das sessões de um usuário, mas não elimina automaticamente um token roubado. A revogação depende de uma operação que incremente essa versão ou remova o usuário.
Recomendações:
manter os oito horas enquanto o ambiente for de desenvolvimento/homologação;
avaliar uma validade menor para ambientes de maior exposição;
considerar refresh token somente quando existir necessidade operacional;
incrementar token_version em eventos de segurança, como redefinição de senha, mudança de papel e bloqueio;
considerar um mecanismo de bloqueio de conta consultado pelo middleware em todas as requisições.
Rate limiting no login é prioritário. Sem limitação de tentativas, um atacante pode automatizar tentativas de senha contra contas existentes.
A proteção deve combinar:
limite por IP;
limite por identificador de conta, com cuidado para não permitir bloqueio malicioso de terceiros;
atraso progressivo ou bloqueio temporário conforme política;
monitoramento de tentativas repetidas;
respostas genéricas que não revelem se o e-mail existe.
Não recomendo depender exclusivamente de bloqueio permanente por conta, pois isso pode permitir ataques de negação de serviço contra usuários legítimos.
4.3. sessionStorage e risco de XSS
O sessionStorage não envia automaticamente o token em requisições cross-site. Isso é positivo para CSRF.
Porém, qualquer JavaScript executado na origem do frontend pode tentar ler o token:
JavaScript
sessionStorage.getItem("enviepro_token")
Se um atacante conseguir executar JavaScript arbitrário no domínio do EnviePro, poderá potencialmente copiar o JWT e utilizá-lo fora do navegador até sua expiração ou revogação.
Esse é o principal trade-off do modelo atual.
Mitigações:
prevenir XSS;
restringir scripts com Content-Security-Policy;
evitar bibliotecas de terceiros desnecessárias;
revisar dependências;
não inserir HTML não confiável;
manter a validade do token limitada;
revogar sessões quando houver suspeita de comprometimento.
Migrar para cookie HttpOnly pode reduzir a possibilidade de extração direta do token por JavaScript, mas não elimina XSS: um script malicioso ainda pode executar ações autenticadas enquanto estiver na página.
4.4. Ausência de iss e aud
Os claims iss (issuer) e aud (audience) ajudam a restringir o contexto em que um JWT pode ser aceito.
Na arquitetura atual, com um emissor e um backend principal, a ausência desses claims não representa automaticamente uma vulnerabilidade explorável.
Entretanto, se futuramente o EnviePro possuir múltiplos serviços, ambientes ou consumidores de tokens, um token válido para um contexto poderá ser aceito indevidamente em outro, caso as regras de validação sejam permissivas.
Recomendação:
considerar iss para identificar o emissor;
considerar aud para identificar o serviço destinatário;
validar ambos no middleware;
não aceitar claims opcionais sem uma política explícita.
4.5. Bloqueio de conta e token_version
Um ponto importante: o token_version só protege aquilo que a aplicação efetivamente altera.
Se um usuário for desativado, mas o middleware continuar consultando apenas id, nome, papel e token_version, poderá continuar aceitando seu JWT.
A correção é consultar também o estado da conta, por exemplo:
Texto simples
id
nome
papel
token_version
ativo
E rejeitar a autenticação se o usuário estiver bloqueado ou inativo.
Não basta esconder o usuário na interface ou impedir seu login futuro. O middleware precisa aplicar a restrição em todas as requisições protegidas.
Parecer: manter HS256, fortalecer o segredo e implementar rate limiting. A próxima evolução relevante é uma política explícita de bloqueio de conta e revogação de sessões.
5. XSS — Cross-Site Scripting
Prioridade alta de prevenção
O React oferece uma proteção importante: por padrão, os valores inseridos no JSX são escapados antes de serem renderizados como HTML.
Por exemplo:
TypeScript
<p>{cliente.nome}</p>
Se cliente.nome contiver:
HTML
<script>alert('XSS')</script>
O React trata o conteúdo como texto, não como uma instrução HTML executável.
Isso protege os campos comuns do CRM, como nome, empresa, e-mail, telefone, título de oportunidade e produto, desde que sejam renderizados normalmente.
Mas essa proteção não cobre todas as formas de uso de dados externos.
5.1. dangerouslySetInnerHTML
O maior ponto de atenção é a utilização de:
TypeScript
<div dangerouslySetInnerHTML={{ __html: conteudo }} />
Se conteudo vier da API, banco, usuário ou integração externa sem sanitização adequada, poderá introduzir HTML e JavaScript malicioso.
Exemplo hipotético de entrada maliciosa:
HTML
<img src="x" onerror="alert(document.domain)">
Se inserida em um contexto que interprete HTML sem sanitização, poderá executar JavaScript.
Recomendação:
evitar dangerouslySetInnerHTML sempre que possível;
se houver necessidade real, utilizar sanitização com biblioteca consolidada, como DOMPurify;
aplicar configuração restritiva;
não confiar em conteúdo sanitizado apenas no frontend se ele também for reutilizado em outros contextos.
5.2. URLs dinâmicas e javascript:
Outro ponto de risco é utilizar valores externos em links.
Exemplo:
TypeScript
<a href={urlExterna}>Abrir</a>
Se a URL vier de uma fonte não confiável, deve ser validada antes de ser utilizada.
Um valor como:
Texto simples
javascript:alert(document.domain)
pode representar um risco dependendo do contexto e do tratamento do navegador.
Recomendo permitir apenas protocolos necessários, normalmente:
https:;
http: quando houver necessidade explícita;
eventualmente caminhos relativos internos.
Para links externos, validar o protocolo e, quando aplicável, o domínio permitido.
Não basta verificar se a string contém https, pois isso pode ser contornado com construções maliciosas.
5.3. Content-Security-Policy
O EnviePro deve adotar uma CSP para reduzir o impacto de uma eventual falha de injeção.
Uma política inicial precisa considerar o funcionamento real do Next.js, especialmente scripts gerados pelo framework.
Exemplo conceitual de política:
HTTP
Content-Security-Policy:
  default-src 'self';
  base-uri 'self';
  object-src 'none';
  frame-ancestors 'none';
  form-action 'self';
  img-src 'self' data: https:;
  connect-src 'self' http://localhost:8080;
Essa política é ilustrativa para desenvolvimento. Não deve ser copiada diretamente para produção sem validar os recursos utilizados pelo frontend.
Em particular:
Next.js pode precisar de nonces ou hashes para scripts inline;
estilos podem exigir ajustes;
fontes e imagens podem vir de origens específicas;
conexões com a API precisam ser autorizadas;
unsafe-inline e unsafe-eval devem ser evitados sempre que possível.
Uma implementação madura deve utilizar nonce por requisição e integrar a geração desse nonce com os scripts do Next.js.
Recomendo começar com Content-Security-Policy-Report-Only para identificar recursos bloqueados antes de aplicar a política de bloqueio.
5.4. Outros controles de XSS
Além da CSP:
revisar dependências frontend;
evitar manipulação direta de DOM;
não utilizar eval;
não executar conteúdo recebido da API;
revisar componentes que exibem descrições e textos formatados;
validar URLs;
manter React e Next.js atualizados.
Parecer: o escape JSX reduz bastante a superfície de XSS, mas o risco ganha impacto elevado porque o JWT está no sessionStorage. Por isso, CSP e revisão dos pontos de renderização de HTML são medidas prioritárias.
6. CSRF — Cross-Site Request Forgery
Risco baixo no modelo atual
6.1. Por que o modelo atual é naturalmente resistente a CSRF clássico?
O EnviePro utiliza o seguinte fluxo:
O usuário realiza login.
O frontend armazena o JWT no sessionStorage.
apiFetch lê o token.
O frontend adiciona manualmente Authorization: Bearer.
O backend valida o token.
O navegador não envia automaticamente o conteúdo do sessionStorage em requisições para outros sites.
Um site malicioso pode tentar fazer uma requisição para localhost:8080, mas não consegue simplesmente obrigar o navegador a incluir o Bearer token armazenado na sessão do EnviePro.
Isso reduz significativamente o risco de CSRF tradicional.
Entretanto, essa proteção depende de o frontend não possuir mecanismos alternativos que enviem credenciais automaticamente.
Também é importante lembrar que XSS pode executar código na origem legítima e realizar requisições autenticadas. Portanto, resistência a CSRF não significa imunidade a ataques que exploram o navegador.
6.2. Se o EnviePro migrar para cookies HttpOnly
Cookies HttpOnly não podem ser lidos diretamente por JavaScript, o que ajuda a proteger o token contra extração direta em caso de XSS.
Por outro lado, cookies são enviados automaticamente pelo navegador conforme suas regras de domínio, caminho e SameSite.
Isso reintroduz a necessidade de proteção contra CSRF.
Uma configuração inicial possível:
HTTP
Set-Cookie: session=...;
  HttpOnly;
  Secure;
  SameSite=Lax;
  Path=/
Significado:
Atributo
Objetivo
HttpOnly
Impede acesso direto ao cookie por JavaScript
Secure
Envia o cookie somente por HTTPS
SameSite=Lax
Restringe envio em determinados contextos cross-site
Path=/
Define o caminho em que o cookie será enviado
Para operações sensíveis, recomendo complementar com:
token anti-CSRF;
validação estrita de Origin;
validação de Referer como defesa complementar;
rejeição de origens não autorizadas;
não utilizar GET para alterar dados.
O mecanismo anti-CSRF deve ser integrado ao fluxo de sessão, por exemplo com padrão synchronizer token ou double-submit cookie devidamente implementado.
6.3. Particularidade do localhost
As origens:
http://localhost:3000
http://localhost:8080
são diferentes porque possuem portas distintas.
Porém, normalmente são consideradas same-site quando utilizam o mesmo esquema e host. Portanto, não se deve confundir a política de origem do CORS com a política SameSite dos cookies.
Se o sistema migrar para cookies, será necessário avaliar também o comportamento real entre frontend e backend, incluindo credentials, domínio, SameSite, HTTPS e configurações do navegador.
Parecer: manter o Bearer token no modelo atual não exige implementar um token anti-CSRF tradicional como se a aplicação já utilizasse cookies de sessão. Priorizar prevenção de XSS e não introduzir cookies sem uma estratégia de CSRF bem definida.
7. CORS e Hardening HTTP
Prioridade média/alta antes de produção
7.1. Avaliação da configuração CORS atual
A configuração informada:
Go
AllowOrigins: []string{
    "http://localhost:3000",
},
AllowMethods: []string{
    "GET",
    "POST",
    "PUT",
    "DELETE",
    "OPTIONS",
},
AllowHeaders: []string{
    "Origin",
    "Content-Type",
    "Accept",
    "Authorization",
},
É uma boa configuração inicial para desenvolvimento porque restringe a origem autorizada.
O header Authorization também está explicitamente permitido, necessário para o fluxo JWT atual.
Há três pontos para verificar.
1. AllowCredentials
O comportamento depende da configuração efetiva do middleware Gin CORS. Se AllowCredentials não estiver habilitado, o navegador não permitirá o uso de credenciais cross-origin baseadas em cookies.
Para o modelo atual com Bearer token definido manualmente, não é necessário habilitar AllowCredentials apenas para enviar o header Authorization.
2. OPTIONS
O preflight deve ser tratado antes da exigência de autenticação.
O middleware CORS precisa responder às requisições OPTIONS sem exigir um JWT que ainda não foi enviado.
A ordem dos middlewares deve ser verificada em main.go.
3. AllowOrigins
Não recomendo substituir a origem atual por:
Go
AllowOrigins: []string{"*"}
Isso ampliaria desnecessariamente as origens que podem ler respostas da API.
Uma origem autorizada pelo CORS não recebe automaticamente permissão para executar operações administrativas: o RBAC continua sendo responsabilidade do backend. Mas uma política CORS ampla aumenta a exposição de dados a sites de terceiros e facilita ataques quando combinada com outras falhas.
Em produção, configure somente os domínios oficiais do frontend.
7.2. Headers de hardening HTTP
Recomendo adicionar os seguintes controles.
Header
Objetivo
Prioridade
Strict-Transport-Security
Forçar HTTPS após conexão segura
Alta
X-Content-Type-Options: nosniff
Evitar interpretação indevida de MIME
Alta
X-Frame-Options: DENY
Impedir carregamento em frames
Alta
Content-Security-Policy
Restringir recursos e reduzir impacto de XSS
Alta
Referrer-Policy
Reduzir vazamento de informações em Referer
Média
Permissions-Policy
Restringir recursos do navegador
Média
Cache-Control
Evitar cache indevido de respostas sensíveis
Média
Configuração sugerida
Para respostas do backend Gin:
Go
router.Use(func(c *gin.Context) {
    c.Header("X-Content-Type-Options", "nosniff")
    c.Header("X-Frame-Options", "DENY")
    c.Header("Referrer-Policy", "strict-origin-when-cross-origin")
    c.Header("Permissions-Policy", "camera=(), microphone=(), geolocation=()")

    c.Next()
})
Para endpoints que retornam informações de sessão ou dados pessoais, avaliar:
HTTP
Cache-Control: no-store
Isso é especialmente importante para respostas de autenticação e dados privados do CRM.
A CSP deve ser configurada preferencialmente no Next.js, considerando que é o frontend que entrega os documentos HTML e scripts ao navegador. O backend também pode aplicar políticas apropriadas às suas próprias respostas, mas isso não substitui a CSP da aplicação web.
HTTPS e HSTS
Em produção, o frontend e o backend devem utilizar HTTPS.
O HSTS deve ser enviado somente por uma origem HTTPS confiável:
HTTP
Strict-Transport-Security: max-age=31536000
Não habilite includeSubDomains ou preload sem verificar se todos os subdomínios suportam HTTPS.
Durante desenvolvimento com HTTP em localhost, não é necessário forçar HSTS.
7.3. Rate limiting
O rate limiting merece atenção especial porque o login utiliza bcrypt, uma operação intencionalmente custosa.
Sem limitação, um atacante pode enviar muitas tentativas e:
consumir CPU do backend;
aumentar a latência;
tentar descobrir senhas;
degradar o serviço para usuários legítimos.
Recomendo limitar especialmente:
POST /auth/login;
operações de criação de usuários;
endpoints de operações administrativas;
rotas com consultas potencialmente custosas.
A limitação pode combinar IP e identificador de conta, sem registrar senhas ou tokens.
No ambiente de produção, também deve existir uma política para proxies reversos: confiar em cabeçalhos de IP encaminhado somente quando recebidos de proxies conhecidos. A configuração SetTrustedProxies(nil) é conservadora e evita confiar indiscriminadamente em X-Forwarded-For.
8. Matriz consolidada de riscos e mitigação
A tabela abaixo reúne a avaliação dos seis vetores e a prioridade de tratamento.
Vetor
Severidade preliminar
Principal preocupação
Mitigação
SQL Injection
Baixa
SQL dinâmica concatenada
Placeholders e allowlists
Segredos e PII
Alta potencial
Vazamento de .env, credenciais e logs
Gestão de segredos, DTOs e mascaramento
JWT
Média/alta
Roubo de token e força bruta
Rate limiting, revogação e segredo forte
XSS
Alta potencial
Execução de JavaScript e roubo do JWT
CSP, sanitização e validação de URLs
CSRF
Baixa atualmente
Mudança futura para cookies
SameSite, anti-CSRF e validação de origem
CORS/HTTP
Média/alta
Origem ampla e falta de hardening
Allowlist, HTTPS e headers de segurança
9. Plano de correção priorizado
Minha recomendação é organizar a evolução de segurança em quatro etapas, evitando alterações simultâneas em autenticação, frontend e infraestrutura.
P0 — Proteção de credenciais e autenticação
Prioridade máxima
Auditar criarAdminInicial.
Confirmar força e persistência de JWT_SECRET.
Verificar se .env está fora do Git.
Auditar serialização de Usuario.
Implementar rate limiting no login.
Verificar bloqueio de usuários no middleware.
P1 — Proteção contra XSS e vazamento
Auditar dangerouslySetInnerHTML.
Revisar links dinâmicos.
Implementar CSP em modo Report-Only.
Revisar logs e tratamento de erros.
Aplicar headers de hardening.
P2 — Transporte e proteção HTTP
Revisar CORS e ordem dos middlewares.
Garantir tratamento correto de OPTIONS.
Preparar HTTPS.
Configurar HSTS em produção.
Revisar políticas de cache.
P3 — Robustez e prevenção
Auditar todas as consultas SQL.
Criar testes de segurança para JWT e RBAC.
Automatizar verificações de dependências.
Adicionar análise estática de código.
Revisar periodicamente os segredos e permissões.
10. Ferramentas recomendadas para a revisão
Algumas ferramentas podem complementar a revisão manual:
Ferramenta
Utilidade
Gosec
Análise estática de riscos no Go
govulncheck
Identificação de vulnerabilidades conhecidas em dependências Go
npm audit
Verificação de vulnerabilidades em dependências npm
OWASP ZAP
Testes dinâmicos de segurança HTTP
Semgrep
Regras estáticas personalizadas para padrões inseguros
Links oficiais:
Gosec
Go vulnerability management
npm audit
OWASP ZAP
Semgrep
Essas ferramentas devem ser utilizadas em ambiente controlado. Um scanner não substitui a revisão das regras de negócio, autorização e exposição de dados.
11. Parecer técnico final
O EnviePro possui uma base de segurança coerente para um CRM em desenvolvimento: autenticação JWT com validação no banco, bcrypt, queries parametrizadas, RBAC no backend e CORS restrito.
Não há, nas características apresentadas, evidência suficiente para afirmar que existe uma vulnerabilidade SQL Injection ou CSRF explorável atualmente.
Os riscos mais relevantes são outros:
XSS: pode comprometer a sessão porque o JWT está acessível ao JavaScript pelo sessionStorage.
Gestão de segredos: o comprometimento de JWT_SECRET pode permitir a emissão de tokens fraudulentos.
Login sem rate limiting: aumenta a exposição a força bruta e abuso de recursos.
Bloqueio de usuários: precisa ser aplicado no middleware, não somente na interface.
Ausência de hardening HTTP: deve ser corrigida antes da exposição pública.
Minha recomendação é preservar a arquitetura JWT atual neste momento, sem migrar imediatamente para cookies ou trocar HS256. O maior ganho de segurança virá de fortalecer os controles existentes, reduzir a superfície de XSS, proteger os segredos e tornar a autorização efetivamente aplicada em todas as rotas.
Próximo passo recomendado: realizar uma auditoria estática dos arquivos backend/auth.go, backend/main.go, backend/usuarios.go, backend/validacao.go e dos pontos de renderização do frontend, classificando cada achado como vulnerabilidade confirmada, risco potencial ou melhoria preventiva. Isso permitirá transformar esta revisão arquitetural em um plano de correções baseado em evidências, sem modificar código antes da conclusão do diagnóstico.
