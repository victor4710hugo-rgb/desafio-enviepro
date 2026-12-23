Auditoria técnica — autenticação JWT do EnviePro CRM
Parecer geral
Boa base de segurança
A implementação descrita possui decisões importantes e corretas para um fluxo JWT:
Assinatura restrita a HS256.
Segredo com tamanho mínimo de 32 bytes.
Validação obrigatória de expiração e emissão.
Consulta do usuário no banco a cada requisição autenticada.
Verificação de token_version.
Papel e nome obtidos do banco, em vez de serem confiados exclusivamente aos claims.
Senhas verificadas com bcrypt.
Resposta genérica para credenciais inválidas.
O principal mérito arquitetural é que o JWT não é tratado como fonte definitiva das permissões. Ele comprova a autenticidade da sessão, mas o banco continua sendo a referência para identidade e papel atuais.
Existem, entretanto, pontos que merecem atenção: atualização de token_version nas operações administrativas, bloqueio explícito de usuários, proteção contra força bruta, política de logout e configuração de cookies/CORS caso o armazenamento seja alterado.
1. Segurança da assinatura e dos claims
1.1. Proteção contra ataques clássicos de JWT
Risco
Proteção atual
Avaliação
alg=none
jwt.WithValidMethods(["HS256"])
Protegido
Confusão HS256/RS256
Método permitido restrito a HS256
Protegido
Token sem exp
jwt.WithExpirationRequired()
Protegido
Token sem iat
WithIssuedAt() e verificação de IssuedAt != nil
Protegido
Token expirado
Validação de exp e token.Valid
Protegido
Token com usuário inexistente
Consulta do usuário no SQLite
Protegido
Token com versão nula
Comparação exige claim não nulo
Rejeitado
Papel antigo no JWT
Papel atual obtido do banco
Protegido contra uso direto do papel antigo
alg=none e confusão de algoritmos
A restrição explícita a HS256 é uma boa prática:
Go
jwt.WithValidMethods([]string{"HS256"})
Isso impede que o parser aceite um token assinado com outro algoritmo, inclusive none, mesmo que o token apresente um cabeçalho manipulando o algoritmo esperado.
O uso de jwt.SigningMethodHS256 na geração também mantém a emissão coerente com a validação.
Segredo JWT
Exigir pelo menos 32 bytes é adequado para HS256, mas tamanho não é sinônimo de aleatoriedade.
Um segredo de 32 caracteres previsíveis pode ser mais fraco que uma chave aleatória de 32 bytes.
Recomendação:
Gerar o segredo com um gerador criptograficamente seguro.
Usar pelo menos 32 bytes aleatórios.
Não versionar o segredo no Git.
Não registrar o segredo em logs.
Garantir que ambientes diferentes tenham segredos diferentes.
O carregamento por variável de ambiente é apropriado. O .env deve permanecer restrito ao ambiente local e não ser distribuído junto com o código.
1.2. Claims obrigatórios
O token possui:
Claim
Função
sub
Identificar o usuário
iat
Registrar quando o token foi emitido
exp
Definir quando o token expira
papel
Registrar o papel no momento da emissão
token_version
Permitir revogação global das sessões
A validação de exp é especialmente importante: sem ela, um JWT poderia permanecer válido indefinidamente.
A combinação de:
Go
jwt.WithExpirationRequired()
jwt.WithIssuedAt()
claims.IssuedAt != nil
exige que o token contenha os dois timestamps e que eles passem pela validação temporal da biblioteca.
Um detalhe: WithIssuedAt() valida o iat quando presente, mas não deve ser tratado isoladamente como garantia de obrigatoriedade. A verificação explícita de claims.IssuedAt != nil complementa essa proteção.
1.3. Token com token_version nulo
A condição descrita é:
Go
claims.TokenVersion != nil &&
    *claims.TokenVersion == tokenVersionAtual
Essa implementação rejeita tokens cujo claim token_version esteja ausente ou nulo.
Isso é positivo.
Também impede que tokens antigos, emitidos antes da introdução desse mecanismo, sejam aceitos caso não possuam o claim.
É importante manter essa regra: não recomendo aceitar token sem token_version como mecanismo de compatibilidade.
1.4. Alteração de papel no banco
Este é um dos pontos mais importantes da implementação.
O JWT contém o papel no momento da emissão, mas o middleware consulta novamente o banco:
SQL
SELECT nome, papel, token_version
FROM usuarios
WHERE id = ?
Portanto, o papel usado para preencher usuario_papel é o papel atual do banco.
Exemplo:
Um usuário faz login como admin.
O JWT é emitido com papel = admin.
Um administrador altera seu papel para vendedor.
O usuário faz uma nova requisição com o token antigo.
O middleware consulta o banco e obtém vendedor.
O contexto Gin recebe usuario_papel = vendedor.
O token continua criptograficamente válido, mas não mantém os privilégios antigos.
Existe, porém, uma situação importante: se um usuário passar de vendedor para admin, o token antigo também passará a operar com o novo papel, porque o middleware confia no papel atual do banco.
Isso não é necessariamente uma falha de autenticação, mas pode contrariar uma política de reautenticação após elevação de privilégios.
Minha recomendação é incrementar token_version sempre que houver alteração de papel. Assim, a mudança invalida as sessões existentes e exige novo login.
2. Revogação e ciclo de vida do token
2.1. Como funciona token_version
Imagine que o banco tenha:
Usuário
token_version
Usuário A
1
No login, o token recebe:
JSON
{
  "sub": "15",
  "token_version": 1
}
Em cada requisição, o backend consulta o valor atual no banco e compara com o claim.
Fluxo de validação
JWT recebido com token_version = 1
Consulta ao SQLite: token_version = 2
Token rejeitado
As versões não correspondem.
Se a versão do banco for incrementada, todos os tokens emitidos com a versão anterior deixam de ser aceitos.
2.2. Quais operações devem incrementar a versão?
Operação
Incrementar token_version?
Motivo
Troca de senha
Sim
Revogar sessões possivelmente comprometidas
Redefinição administrativa de senha
Sim
Invalidar sessões anteriores
Alteração de papel
Sim
Exigir nova autenticação com os privilégios atualizados
Bloqueio de usuário
Sim
Revogar sessões existentes
Desbloqueio de usuário
Recomendado
Exigir nova autenticação
Logout comum
Não necessariamente
Depende da política de logout
Logout de todos os dispositivos
Sim
Invalidar todas as sessões
Atenção: o mecanismo não executa essas operações automaticamente.
Ele apenas compara os valores. Para funcionar, cada operação relevante precisa incrementar a coluna no banco.
Por exemplo, a troca de senha deveria atualizar senha e versão na mesma transação:
SQL
UPDATE usuarios
SET senha_hash = ?,
    token_version = token_version + 1
WHERE id = ?;
Isso evita uma situação em que a senha seja alterada, mas a versão não seja incrementada.
2.3. Bloqueio de usuário: uma lacuna a verificar
Pela consulta descrita, o middleware busca somente:
SQL
SELECT nome, papel, token_version
FROM usuarios
WHERE id = ?
Se o sistema tiver um campo como ativo, bloqueado ou status, ele não está sendo consultado nessa validação.
Consequentemente, se o bloqueio for representado apenas por esse campo, o middleware poderá continuar aceitando o token.
Existem duas soluções:
Incrementar token_version ao bloquear o usuário.
Consultar também o estado da conta no middleware e rejeitar usuários bloqueados.
Minha recomendação é implementar as duas. A verificação de estado protege a conta, enquanto a versão invalida os tokens já emitidos.
2.4. Logout: global versus individual
O token_version é um mecanismo de revogação global por usuário.
Ele não identifica sessões individuais.
Imagine que o mesmo usuário esteja conectado em:
Computador do escritório.
Notebook pessoal.
Navegador do celular.
Se o token_version mudar, as três sessões serão invalidadas.
Isso é adequado para troca de senha, comprometimento de conta e logout de todos os dispositivos.
Mas não permite revogar somente a sessão do celular.
Para logout individual com revogação no servidor, seria necessário um mecanismo adicional, por exemplo:
Claim jti com identificador único por token.
Registro de sessões ou tokens ativos no banco.
Lista de revogação com validade até a expiração do JWT.
Para o estágio atual do EnviePro, eu não adicionaria essa complexidade sem uma necessidade concreta.
O logout local pode continuar limpando o token do sessionStorage. Mas é importante entender que isso não invalida o JWT no servidor: uma cópia roubada continuará utilizável até expirar ou até a versão ser incrementada.
2.5. Ausência de refresh token
O token expira em oito horas e não existe refresh token no fluxo descrito.
Isso significa:
O usuário precisa fazer login novamente após a expiração.
Não existe renovação silenciosa da sessão.
Não há sessão prolongada sem nova autenticação.
Para um CRM interno, essa estratégia é razoável e simples.
Eu manteria o ciclo de oito horas no MVP, desde que a aplicação trate corretamente o 401 e encaminhe o usuário para o login.
Se futuramente for necessário manter sessões longas, o refresh token deverá ter armazenamento, rotação, revogação e controles próprios. Não recomendo simplesmente aumentar a validade do JWT de acesso.
3. sessionStorage + Bearer Header versus Cookie HttpOnly
As duas abordagens são válidas, mas possuem perfis de risco diferentes.
3.1. Implementação atual: sessionStorage
O fluxo atual é:
Texto simples
Login
  ↓
Backend retorna JWT
  ↓
Frontend salva em sessionStorage
  ↓
apiFetch lê o token
  ↓
Authorization: Bearer <token>
  ↓
Backend valida JWT
Vantagens:
Implementação simples.
O frontend controla explicitamente quando envia o token.
Não exige configuração de cookies entre frontend e API.
Não depende de proteção CSRF baseada em cookie.
Funciona bem com a estrutura atual de apiFetch.
Desvantagens:
JavaScript consegue acessar o token.
Uma vulnerabilidade XSS pode permitir a extração do JWT.
O logout local não revoga o token no backend.
O frontend precisa administrar armazenamento, expiração e restauração da sessão.
O uso de sessionStorage, em vez de localStorage, é uma escolha razoável porque o armazenamento normalmente é isolado por aba e não persiste como uma sessão duradoura entre reinicializações do navegador.
Entretanto, ele continua acessível ao JavaScript da página.
3.2. Alternativa: Cookie HttpOnly
O fluxo seria:
Texto simples
Login
  ↓
Backend valida credenciais
  ↓
Backend envia Set-Cookie
  ↓
Navegador armazena o JWT
  ↓
Navegador envia cookie automaticamente
  ↓
Backend valida JWT
Exemplo conceitual:
HTTP
Set-Cookie: enviepro_token=<JWT>;
HttpOnly;
SameSite=Lax;
Path=/;
Secure
Vantagens:
JavaScript não consegue ler diretamente o cookie HttpOnly.
Reduz o risco de extração direta do token por XSS.
O navegador administra o envio do cookie.
O frontend não precisa armazenar ou injetar o JWT manualmente.
Desvantagens:
Exige configuração de CORS com credenciais.
Exige atenção à proteção contra CSRF.
O backend precisa implementar emissão, expiração e limpeza do cookie.
O frontend precisa usar credentials: "include" nas requisições.
3.3. Particularidade de localhost:3000 e localhost:8080
Esse cenário merece atenção.
Embora as portas sejam diferentes, ambas as aplicações usam o mesmo host: localhost.
As origens são diferentes:
Texto simples
http://localhost:3000
http://localhost:8080
Mas, em navegadores modernos, a distinção de origem não significa que sejam sites diferentes para a política de SameSite. As portas não são consideradas na definição de site.
Se optar por cookies:
A API deverá emitir o cookie.
O frontend deverá enviar requisições com credentials: "include".
O CORS deverá permitir explicitamente http://localhost:3000.
O backend deverá habilitar credenciais no CORS.
Não poderá usar Access-Control-Allow-Origin: * com credenciais.
O cookie deverá ter HttpOnly.
A política SameSite deverá ser definida conscientemente.
Em produção, deverá existir HTTPS e a configuração apropriada de Secure.
Um detalhe adicional: cookies não são isolados por porta. Um cookie associado a localhost não pertence exclusivamente à porta 8080. Isso merece cuidado durante o desenvolvimento local.
3.4. Comparação direta
Critério
sessionStorage + Bearer
Cookie HttpOnly
JavaScript consegue ler o token
Sim
Não
Extração direta por XSS
Possível
Bloqueada pelo HttpOnly
Requer proteção CSRF adicional
Menor exposição ao CSRF tradicional
Sim, conforme política e cenário
Configuração CORS
Mais simples
Mais exigente
Envio automático pelo navegador
Não
Sim
Controle explícito pelo apiFetch
Sim
Parcial
Complexidade inicial
Menor
Maior
Minha recomendação para o EnviePro:
Não migraria para cookies apenas por preferência arquitetural neste momento.
O sessionStorage com Bearer Header é coerente com a estrutura existente e pode ser mantido no MVP, desde que o frontend tenha boas proteções contra XSS:
Evitar renderização de HTML não confiável.
Não utilizar dangerouslySetInnerHTML com conteúdo não sanitizado.
Aplicar uma Content Security Policy adequada.
Controlar dependências e scripts de terceiros.
Evitar expor tokens em logs, mensagens de erro ou ferramentas de monitoramento.
Se futuramente o sistema adotar uma arquitetura com BFF (Backend for Frontend), cookies HttpOnly poderão ser uma evolução interessante.
4. Pequenas brechas e melhorias recomendadas
4.1. c.Request.URL.Path versus c.FullPath()
Atualmente, a exceção pública é identificada por:
Go
c.Request.Method == http.MethodPost &&
c.Request.URL.Path == "/auth/login"
Isso funciona para a rota descrita.
Entretanto, URL.Path representa o caminho recebido na requisição, e não necessariamente a rota que o Gin reconheceu.
O c.FullPath() representa o padrão da rota reconhecida pelo Gin.
Uma alternativa mais alinhada ao roteamento seria:
Go
c.Request.Method == http.MethodPost &&
c.FullPath() == "/auth/login"
Mas existe uma ressalva: FullPath() só tem valor depois que o Gin reconhece a rota. Em middleware global, é importante confirmar que a rota já está identificada naquele momento — no fluxo normal de execução dos handlers Gin, o padrão da rota fica disponível.
Minha avaliação:
Não identifico uma vulnerabilidade de autenticação comprovada apenas pelo uso de URL.Path.
A comparação atual é explícita e restritiva.
FullPath() pode tornar a exceção mais vinculada à rota registrada, mas deve ser validado no contexto real do middleware.
Não trataria isso como uma correção urgente.
4.2. Ausência de Issuer, Audience e NotBefore
O token atual não utiliza:
iss — emissor.
aud — destinatário.
nbf — início da validade.
Isso não significa que a autenticação esteja insegura por definição.
Para uma API única, com segredo exclusivo e validação restrita a HS256, o fluxo atual pode funcionar corretamente.
Mas esses claims oferecem controles adicionais.
Claim
Finalidade
Benefício
iss
Identificar quem emitiu o token
Evitar aceitar tokens de emissores não autorizados
aud
Identificar o destinatário
Impedir reutilização em serviços diferentes
nbf
Definir quando o token começa a valer
Permitir tokens com início futuro
Minha recomendação é considerar iss e aud se o sistema passar a ter múltiplas APIs, serviços ou ambientes com compartilhamento de infraestrutura.
Exemplo conceitual:
Go
jwt.WithIssuer("enviepro-api")
jwt.WithAudience("enviepro-frontend")
A geração também precisa preencher os claims correspondentes. Não basta exigir sua validação sem emiti-los.
O nbf não é obrigatório para o cenário atual. Só adicionaria se existir uma necessidade real de emissão programada ou controle de início de validade.
4.3. Clock skew e time.Now()
O token é emitido usando o relógio do servidor e validado usando o relógio do processo que recebe a requisição.
Se houver diferença entre os relógios, podem ocorrer problemas.
Exemplo:
Servidor A emite o token.
Servidor B recebe o token.
O relógio de B está adiantado.
O token pode ser considerado expirado antes do esperado.
A mesma questão pode ocorrer com iat emitido no futuro em relação ao relógio do servidor que valida.
No cenário atual, com uma API Go local, o risco operacional é baixo. Ainda assim, recomendo:
Manter sincronização de horário do sistema operacional.
Utilizar UTC na emissão e manipulação de timestamps.
Considerar uma tolerância pequena, como 30 ou 60 segundos, com jwt.WithLeeway(...), se a aplicação passar a operar em múltiplas instâncias.
Não usaria uma tolerância grande, pois ela também amplia a janela de aceitação de tokens expirados.
4.4. /health protegido por autenticação
A descrição informa que /health está atrás do middleware Auth.
Isso pode dificultar:
Monitoramento externo.
Verificações de disponibilidade.
Health checks de infraestrutura.
Orquestração de processos que não possuem JWT.
É importante separar dois conceitos:
Endpoint
Objetivo
Autenticação
/health/live
Verificar se o processo está vivo
Geralmente pública ou restrita à rede interna
/health/ready
Verificar se o serviço está pronto para atender
Pública controlada ou restrita à infraestrutura
/health atual
Verificação existente no sistema
Conforme política atual
Minha recomendação é manter uma verificação operacional simples, sem dados sensíveis, fora do fluxo de autenticação de usuários.
Não é necessário expor informações sobre banco, variáveis de ambiente, versões internas ou configuração do sistema.
4.5. Proteção contra força bruta no login
O login utiliza bcrypt e retorna mensagem genérica para e-mail inexistente ou senha incorreta.
Isso é positivo porque reduz a possibilidade de enumeração de usuários.
Mas bcrypt não substitui limitação de tentativas.
Se ainda não existir controle de frequência, um atacante poderá realizar muitas tentativas contra /auth/login.
Recomendo:
Rate limiting por IP.
Limitação adicional por identificador de login normalizado.
Pequeno atraso progressivo após tentativas repetidas, se necessário.
Monitoramento de tentativas excessivas.
Respostas genéricas sem revelar se o e-mail existe.
Evitar bloqueio permanente de conta baseado apenas em tentativas, pois isso pode permitir negação de serviço contra usuários legítimos.
Para o MVP, um rate limiter simples por IP já seria uma evolução relevante. Em ambientes com proxy reverso, a identificação do IP precisa considerar apenas cabeçalhos encaminhados por proxies confiáveis.
4.6. Proteção de rotas e CORS
Há dois detalhes complementares que merecem validação.
Primeiro: requisições OPTIONS.
O navegador pode enviar uma requisição de preflight antes de uma chamada com Authorization.
O middleware de autenticação não deve bloquear indevidamente o preflight. A ordem dos middlewares CORS e Auth precisa permitir que as requisições OPTIONS sejam tratadas corretamente.
Segundo: CORS não é autenticação.
Permitir somente http://localhost:3000 é uma boa restrição para desenvolvimento, mas CORS não substitui validação JWT, autorização ou proteção contra ataques originados fora do navegador.
Em produção, a origem autorizada deverá corresponder ao domínio real do frontend.
5. Matriz de risco e prioridade
Esta é minha classificação técnica com base nos detalhes fornecidos. Não representa uma confirmação de que todas as lacunas existem no código: alguns itens dependem de conferir as operações reais de usuários e os middlewares.
Item
Risco
Prioridade
HS256 restrito e claims obrigatórios
Baixo
Manter
Consulta do papel atual no banco
Baixo
Manter
Incremento de token_version na troca de senha
Alto se ausente
Alta
Incremento de token_version na alteração de papel
Médio/alto se ausente
Alta
Verificação de usuário bloqueado
Alto se não existir
Alta
Rate limiting no login
Médio/alto se ausente
Alta
Logout individual com revogação server-side
Baixo no MVP
Futura
Refresh token
Baixo no MVP
Futura
Issuer e Audience
Baixo no cenário atual
Futura
Tolerância de clock skew
Baixo em instância única
Futura
Health check público controlado
Operacional
Média
FullPath() em vez de URL.Path
Baixo
Baixa
Migração para cookie HttpOnly
Trade-off arquitetural
Futura
6. Plano de evolução recomendado
Eu dividiria as melhorias em etapas pequenas, sem reescrever o fluxo de autenticação.
Etapa 1 — Revogação consistente
Conferir e garantir incremento de token_version em troca de senha, redefinição de senha e alteração de papel.
Etapa 2 — Estado da conta
Verificar se existe campo de bloqueio/ativação e garantir que o middleware rejeite usuários desativados.
Etapa 3 — Proteção do login
Auditar e, se necessário, implementar rate limiting no POST /auth/login.
Etapa 4 — Robustez operacional
Revisar preflight CORS, health check e sincronização de horário.
Etapa 5 — Evolução arquitetural
Avaliar iss, aud, cookies HttpOnly, refresh token e revogação individual somente quando houver necessidade.
Conclusão
O fluxo atual tem uma arquitetura de autenticação consistente para o estágio do EnviePro CRM. O ponto mais forte é a revalidação do usuário no SQLite em cada requisição: o JWT não mantém privilégios desatualizados apenas porque foi emitido anteriormente.
As três verificações que eu priorizaria antes de considerar o fluxo fechado são:
Confirmar que token_version é incrementado em todas as operações que devem invalidar sessões.
Confirmar que usuários bloqueados ou desativados não conseguem continuar autenticados.
Confirmar que existe proteção contra tentativas excessivas no login.
Não recomendo migrar agora para cookies, refresh tokens ou uma arquitetura mais complexa de sessões. Primeiro garantiria que a implementação atual revoga sessões corretamente e protege o endpoint de login.
O próximo passo mais útil é uma auditoria pontual de backend/usuarios.go, backend/auth.go e backend/main.go para verificar os três pontos prioritários sem alterar código.
