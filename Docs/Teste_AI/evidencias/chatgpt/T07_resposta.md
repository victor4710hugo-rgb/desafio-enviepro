Guia de diagnóstico e correção — HTTP 401 no EnviePro CRM
1. Entendimento do incidente
Pela arquitetura descrita, o ponto central é que o EnviePro possui autenticação stateless por JWT, mas com validação de estado no SQLite a cada requisição.
Isso significa que um token só é aceito quando duas condições são satisfeitas:
O JWT é válido: assinatura HS256, exp, iat e sub.
O usuário continua compatível com o estado atual do banco: existe, possui papel válido e mantém o mesmo token_version registrado no token.
Além disso, o frontend utiliza sessionStorage, que é isolado por aba.
Portanto, os três sintomas relatados podem ter causas diferentes:
Sintoma
Causas mais prováveis
401 após reiniciar o backend
JWT_SECRET alterado, banco recriado ou estado do usuário modificado
401 após alterar o próprio usuário
token_version incrementado, usuário excluído/recriado ou papel inválido
Segunda aba aparece deslogada
Isolamento do sessionStorage
401 durante carregamento inicial
Corrida entre restauração da sessão e requisições dos componentes
401 em SSR
Código tentando acessar autenticação baseada em sessionStorage no servidor
Importante: não recomendo começar aumentando o tempo de expiração do JWT ou removendo validações do middleware. Primeiro precisamos identificar exatamente qual condição está provocando o 401.
2. Árvore de causas raiz
2.1. Causas no frontend
A. Token não está disponível na requisição
Possível causa de 401
sessionStorage não possui enviepro_token.
O token foi removido por logout().
A requisição aconteceu antes da restauração da sessão.
A chamada foi executada durante SSR, onde window.sessionStorage não está disponível.
B. Isolamento entre abas
Compatível com o sintoma 2
A primeira aba possui seu próprio sessionStorage.
A segunda aba possui outro armazenamento.
O login na primeira aba não compartilha automaticamente o token com a segunda.
C. Race condition na inicialização
Compatível com o sintoma 3
AuthProvider inicia restaurarSessao().
Antes de /auth/me responder, componentes filhos executam apiFetch.
A requisição acontece sem token ou antes de a sessão ser validada.
O backend retorna 401.
apiFetch dispara auth:unauthorized.
AuthProvider executa logout().
D. URL, proxy ou configuração incorreta
Frontend chama uma URL diferente da API esperada.
Proxy encaminha a requisição para outra instância do backend.
Backend recebe um token emitido por outra instância com outro JWT_SECRET.
Uma URL incorreta pode direcionar para um serviço que responde 401.
Observação: URL incorreta também pode gerar 404, erro de rede ou CORS. Não é correto presumir que todo problema de URL produz 401.
2.2. Causas no backend
A. JWT_SECRET alterado
Alta prioridade após reinicialização
O backend reinicia com outra chave, mas o navegador continua enviando o JWT antigo.
Resultado: a assinatura não pode ser validada.
B. Banco crm.db recriado
Alta prioridade após recriação do banco
O token antigo contém o ID e o token_version do usuário anterior.
Se o novo banco:
não possui aquele ID: usuário inexistente;
possui outro usuário com aquele ID: o token pode ser associado a uma identidade diferente se as demais verificações permitirem;
possui o usuário, mas com outra versão: token revogado.
C. token_version incrementado
Alta prioridade após alteração de usuário
Se a operação administrativa incrementa token_version, os tokens anteriores deixam de ser válidos.
Isso é esperado quando a política da aplicação determina revogar as sessões após uma alteração.
D. Expiração de oito horas
O JWT possui exp = iat + 8h. Depois desse período, o middleware rejeita o token.
E. Relógio do sistema
Horário incorreto no backend pode provocar expiração antecipada ou problemas na validação de iat.
Diferença entre relógio de emissão e validação pode gerar rejeição.
Alterações no horário durante o desenvolvimento também podem dificultar a reprodução do problema.
F. CORS e preflight OPTIONS
O navegador pode enviar uma requisição OPTIONS antes da chamada real, especialmente quando utiliza Authorization.
Se o middleware Auth(db) interceptar o preflight e exigir JWT, ele poderá responder 401 antes da requisição principal.
3. Playbook de debugging
A ideia é identificar a causa em poucos minutos, sem modificar código e sem executar testes desnecessários.
Etapa 1 — Identificar a requisição que falhou
Abra o DevTools do navegador:
Acesse F12.
Entre em Network.
Ative Preserve log.
Reproduza o problema.
Filtre por Fetch/XHR.
Localize a requisição com status 401.
Inspecione:
Campo
O que verificar
Request URL
Está apontando para localhost:8080 ou para o proxy correto?
Request Method
É GET, POST, PUT, DELETE ou OPTIONS?
Status Code
É realmente 401?
Authorization
Existe Bearer seguido do JWT?
Response
Qual mensagem está em { "erro": "..." }?
Initiator
Qual componente ou arquivo disparou a requisição?
A informação mais importante nesta etapa é o corpo da resposta.
Exemplo:
JSON
{
  "erro": "Token de autenticação inválido ou expirado"
}
Esse retorno já aponta para uma ramificação específica do middleware.
Não compartilhe o valor completo do header Authorization em prints ou logs. Ele contém uma credencial utilizável.
Etapa 2 — Conferir o token no navegador
No DevTools:
Abra Application.
Entre em Session Storage.
Selecione http://localhost:3000.
Procure enviepro_token.
Verifique:
A chave existe?
O valor está vazio?
O token é diferente entre as duas abas?
O token desaparece depois de algum 401?
O token continua presente mesmo quando a tela mostra o usuário deslogado?
No Console, execute:
JavaScript
sessionStorage.getItem("enviepro_token") ? "TOKEN_PRESENTE" : "TOKEN_AUSENTE"
Para verificar se o token parece estruturalmente válido, sem exibir seu conteúdo:
JavaScript
const token = sessionStorage.getItem("enviepro_token");
({
  presente: Boolean(token),
  partes: token ? token.split(".").length : 0
});
Um JWT normalmente possui três partes separadas por pontos. Isso não comprova a validade da assinatura.
Também é possível decodificar os claims localmente para inspecionar iat, exp, sub e token_version, mas lembre-se: decodificar um JWT não significa validar sua assinatura.
Etapa 3 — Isolar as seis ramificações do Auth
A arquitetura descrita permite usar a mensagem de erro para localizar a causa.
Ramificação
Mensagem ou evidência
Interpretação
1. Header ausente/malformado
Token de autenticação ausente ou inválido
Token não chegou corretamente
2. JWT inválido
Token de autenticação inválido ou expirado
Assinatura, expiração ou iat
3. sub inválido
Mensagem específica do subject
ID ausente, não numérico ou inválido
4. Usuário inexistente
Usuário inexistente
ID não existe no banco atual
5. Versão divergente
Token de autenticação inválido ou revogado
token_version diferente
6. Papel inválido
Mensagem específica de papel
Usuário possui papel não permitido
Para as ramificações 3 e 6, utilize a mensagem literal efetivamente implementada no auth.go; não presuma que seja igual às demais.
Como interpretar os resultados
Caso A — Token ausente
Investigue o frontend: armazenamento, inicialização, SSR ou montagem dos componentes.
Caso B — Token inválido ou expirado
Investigue:
alteração de JWT_SECRET;
expiração de oito horas;
relógio do servidor;
emissão de token por outra instância.
Caso C — Usuário inexistente
Investigue se o arquivo crm.db foi recriado, substituído ou se o usuário foi removido.
Caso D — Token revogado
Investigue a operação administrativa que modificou token_version.
Caso E — Papel inválido
Verifique o valor atual da coluna usuarios.papel e as regras de validação do middleware.
Etapa 4 — Reproduzir com curl
O objetivo é separar problemas do navegador de problemas do backend.
Primeiro, faça login:
Bash
curl -i -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@enviepro.br","senha":"SENHA_DE_TESTE"}'
Use as credenciais válidas do ambiente, sem colocá-las em scripts compartilhados ou histórico de terminal em ambientes sensíveis.
Depois, utilize o token retornado:
Bash
curl -i http://localhost:8080/auth/me \
  -H "Authorization: Bearer SEU_TOKEN"
Faça também a verificação do health:
Bash
curl -i http://localhost:8080/health \
  -H "Authorization: Bearer SEU_TOKEN"
Lembre-se: neste projeto, /health também exige autenticação.
Interpretação:
Resultado
Diagnóstico provável
Login 200 e /auth/me 200
Fluxo básico de autenticação funciona
Login 200 e /auth/me 401
Investigar emissão, persistência e validação do token
/auth/me 200 e frontend 401
Investigar armazenamento, URL, proxy e diferenças entre requisições
Login 401
Investigar credenciais e handler de login
/health 401 e /auth/me 401
Problema provavelmente anterior aos handlers de negócio
Se o curl funciona com o token, mas o navegador falha, a investigação deve priorizar o frontend, CORS, proxy e diferenças entre os headers enviados.
Etapa 5 — Correlacionar com os logs do Go
O log estruturado do main.go já registra informações importantes:
Texto simples
pid
request_id
method
route
status
duration
Procure os registros de status 401 no horário exato da falha.
Exemplo ilustrativo:
Texto simples
pid=12345
request_id=abc-123
method=GET
route=/auth/me
status=401
duration=1.2ms
Agora correlacione o request_id com a resposta observada no Network.
O fluxo ideal de diagnóstico é:
DevTools Network
Identifica a requisição 401 e o corpo da resposta
request_id
Correlaciona a chamada com o log do backend
Motivo interno da rejeição
Identifica qual verificação do Auth falhou
Correção na camada responsável
Frontend, configuração, JWT, banco ou CORS
Limitação importante: os logs de requisição descritos não registram, por si só, qual das seis condições de autenticação falhou. Para ter essa informação, será necessário acrescentar logs internos específicos no middleware.
4. Correções recomendadas no frontend
4.1. Corrigir a race condition do AuthProvider
Esta é uma das correções mais importantes.
O AuthProvider precisa controlar claramente três estados:
loading: ainda está verificando a sessão.
authenticated: sessão validada.
unauthenticated: não existe sessão válida.
O comportamento esperado:
O provider inicia com loading = true.
Executa restaurarSessao().
Aguarda a resposta de /auth/me.
Atualiza o usuário e o estado de autenticação.
Só então libera os componentes protegidos.
O fluxo visual deve ser:
Texto simples

Inicialização
    |
    v
loading = true
    |
    v
Consultar sessionStorage
    |
    +---- Sem token ----> loading = false
    |                     authenticated = false
    |
    +---- Com token ----> GET /auth/me
                              |
                              +---- 200 --> authenticated = true
                              |              loading = false
                              |
                              +---- 401 --> logout()
                                             loading = false
                                             authenticated = false
A proteção de páginas deve respeitar loading:
TypeScript
if (loading) {
  return <LoadingScreen />;
}

if (!user) {
  return null;
}
O redirecionamento para /login deve acontecer depois da conclusão da restauração, não enquanto o provider ainda está verificando o token.
Cuidado: esconder a tela não basta se os componentes filhos continuam executando useEffect que chama apiFetch. A estrutura precisa impedir a montagem desses componentes até que a verificação termine.
4.2. Evitar chamadas autenticadas durante SSR
sessionStorage só existe no navegador.
Portanto, uma função de autenticação baseada nele não pode ser considerada uma solução de autenticação SSR.
Recomendações:
Componentes que dependem da sessão devem ser Client Components.
O fetch autenticado deve ocorrer depois da inicialização do provider.
Não executar apiFetch durante renderização no servidor quando ele depende de sessionStorage.
Não transformar uma falha por ausência de window em uma sessão automaticamente inválida.
Se futuramente o EnviePro precisar de autenticação SSR real, será necessário considerar uma estratégia baseada em cookies HttpOnly e integração entre Next.js e Go.
4.3. Melhorar o tratamento de 401
Hoje, apiFetch dispara auth:unauthorized para qualquer 401 autenticado.
Isso pode provocar logout em cascata.
Uma melhoria recomendada é centralizar a decisão:
Uma resposta 401 em /auth/me durante restauração encerra a tentativa de restaurar a sessão.
Uma resposta 401 em uma chamada autenticada depois de a sessão estar estabelecida invalida a sessão e redireciona.
Chamadas públicas não devem disparar logout.
Requisições canceladas ou falhas de rede não devem ser interpretadas como 401.
Não recomendo simplesmente ignorar 401 durante loading: isso pode esconder uma falha legítima de autenticação. O ideal é impedir que chamadas protegidas sejam disparadas antes da restauração.
4.4. Segunda aba: decidir entre manter ou compartilhar sessão
O comportamento atual com sessionStorage é coerente com o isolamento por aba.
Há duas opções:
Estratégia
Resultado
Manter sessionStorage
Cada aba faz seu próprio login
Usar armazenamento compartilhado ou cookies
Sessão pode ser compartilhada entre abas
Se o requisito do EnviePro for que o usuário abra várias abas sem precisar autenticar novamente, minha recomendação é avaliar uma estratégia compartilhada.
Uma alternativa intermediária é utilizar BroadcastChannel ou eventos de armazenamento para sincronizar logout e avisos entre abas. Isso, isoladamente, não compartilha o JWT que está guardado em sessionStorage.
Também é importante observar que uma aba aberta por outra pode receber uma cópia inicial do sessionStorage em determinados cenários, mas os armazenamentos passam a ser independentes.
Não recomendo migrar imediatamente para localStorage apenas para resolver o problema: ele compartilha o token entre abas, mas continua acessível ao JavaScript e, portanto, sujeito a roubo em caso de XSS.
5. Correções recomendadas no backend
5.1. Estabilizar o JWT_SECRET
O JWT_SECRET precisa ser persistente entre reinicializações.
Para o ambiente de desenvolvimento/homologação:
Manter uma chave fixa no .env local.
Garantir que o arquivo seja carregado do local esperado.
Não gerar uma nova chave automaticamente a cada inicialização.
Não utilizar uma chave diferente na emissão e na validação.
Não versionar o .env com segredos reais.
Não trocar a chave durante reinicializações comuns.
Se houver múltiplas instâncias Go, todas precisam validar os tokens com a mesma chave ou com uma estratégia coordenada de chaves.
Uma alteração legítima de segredo invalida os tokens assinados com a chave anterior. Nesse cenário, o comportamento correto é exigir novo login, e não tentar aceitar tokens com assinatura inválida.
5.2. Preservar o banco de dados
O banco crm.db precisa ser persistente.
Atenção especial a:
scripts que apagam e recriam o banco;
configuração de diretório de execução;
processos de inicialização que criam um banco vazio;
diferentes instâncias apontando para arquivos SQLite distintos;
ambientes que removem arquivos locais ao reiniciar.
Um ponto importante: o caminho ./crm.db é relativo ao diretório de trabalho do processo.
Se o backend for iniciado por diretórios diferentes, poderá utilizar bancos diferentes sem que isso seja imediatamente perceptível.
Minha recomendação é padronizar e registrar no startup o caminho absoluto do banco, sem expor informações sensíveis.
Se o banco for recriado intencionalmente, os usuários deverão realizar novo login.
5.3. Revisar o incremento de token_version
A alteração do próprio usuário pode invalidar o token atual.
É necessário revisar o handler de atualização em usuarios.go.
Identifique se token_version é incrementado quando o admin:
altera o próprio nome;
altera o próprio e-mail;
altera a própria senha;
altera o próprio papel;
executa alguma atualização geral do cadastro.
Uma política coerente seria:
Operação
Incrementar token_version?
Alteração de nome
Geralmente não
Alteração de e-mail
Depende da política de segurança
Alteração de senha
Sim
Alteração de papel
Sim
Bloqueio/desativação
Sim, além de verificar status em cada requisição
Exclusão de usuário
Usuário deixa de existir
Se o administrador altera apenas seu nome, não há necessariamente motivo para invalidar todas as suas sessões.
Se a política atual incrementa a versão em qualquer alteração, o comportamento de logout é esperado, embora possa ser inconveniente.
5.4. Revisar expiração e relógio
O token expira em oito horas.
Recomendações:
manter o relógio do sistema sincronizado;
verificar o fuso e o horário real do servidor;
não confundir fuso horário com timestamp Unix;
evitar alterar manualmente o relógio durante testes;
registrar iat e exp em formato UTC nos logs de diagnóstico, sem registrar o JWT.
A expiração de oito horas é razoável para o MVP. Não aumentaria esse prazo como correção genérica para o incidente.
5.5. Corrigir preflight OPTIONS e CORS
Esta é uma verificação importante porque o frontend e backend estão em origens diferentes:
Frontend: http://localhost:3000
Backend: http://localhost:8080
O navegador pode enviar:
HTTP
OPTIONS /auth/me HTTP/1.1
Origin: http://localhost:3000
Access-Control-Request-Method: GET
Access-Control-Request-Headers: authorization
Essa requisição não contém o JWT da chamada principal.
Se o middleware de autenticação interceptar o OPTIONS antes do middleware CORS, poderá responder 401.
A correção é garantir que o CORS responda ao preflight antes de exigir autenticação, ou que o middleware de autenticação ignore OPTIONS de forma controlada.
O fluxo esperado:
Texto simples
OPTIONS
   |
   v
Middleware CORS
   |
   v
Resposta 200/204
   |
   v
Navegador envia GET/POST/PUT/DELETE
   |
   v
Middleware Auth valida Bearer
Não basta liberar qualquer requisição sem autenticação. A exceção deve ser restrita ao preflight e a configuração CORS deve validar origem, métodos e headers permitidos.
6. Observabilidade segura: registrar o motivo do 401
Esta é uma melhoria que considero prioritária para o EnviePro.
Atualmente, os logs de requisição informam que houve 401, mas não necessariamente por quê.
Recomendo introduzir um identificador interno para cada motivo de rejeição.
Exemplo:
Código interno
Motivo
AUTH_MISSING_HEADER
Header ausente ou malformado
AUTH_INVALID_JWT
Assinatura, expiração ou iat inválido
AUTH_INVALID_SUBJECT
sub inválido
AUTH_USER_NOT_FOUND
Usuário não encontrado
AUTH_TOKEN_VERSION_MISMATCH
Versão divergente
AUTH_INVALID_ROLE
Papel inválido
O log poderia ter este formato:
JSON
{
  "event": "authentication_rejected",
  "request_id": "abc-123",
  "method": "GET",
  "route": "/auth/me",
  "status": 401,
  "reason": "AUTH_TOKEN_VERSION_MISMATCH"
}
O middleware pode manter a resposta JSON atual:
JSON
{
  "erro": "Token de autenticação inválido ou revogado"
}
Assim, o QA continua recebendo uma mensagem compreensível, enquanto a equipe técnica ganha um motivo padronizado para investigar.
Nunca registrar:
JWT completo;
valor de Authorization;
JWT_SECRET;
senha enviada no login;
hash de senha;
conteúdo completo de claims sensíveis.
Também recomendo não colocar o motivo interno em headers públicos ou respostas detalhadas de produção sem uma decisão explícita de segurança.
Para diagnosticar a operação, o request_id deve aparecer tanto no log de requisição quanto no evento de autenticação rejeitada.
7. Matriz final de correção
Causa confirmada
Correção prioritária
Token ausente
Corrigir leitura do sessionStorage e garantir que o token seja enviado
Race condition
Bloquear montagem das telas protegidas até loading = false
SSR
Não utilizar sessionStorage em fetch executado no servidor
Segunda aba
Definir se sessão será isolada ou compartilhada
URL/proxy incorreto
Centralizar base URL e conferir destino das requisições
JWT_SECRET alterado
Persistir segredo entre reinicializações
Banco recriado
Preservar crm.db e padronizar caminho
token_version alterado
Revisar quais operações realmente devem revogar sessões
Token expirado
Renovar autenticação; manter expiração coerente
Relógio incorreto
Sincronizar horário do sistema
Preflight 401
Processar CORS/OPTIONS antes de Auth
Falta de diagnóstico
Adicionar códigos internos de motivo de rejeição
8. Ordem recomendada de execução no EnviePro
Minha recomendação é não tentar corrigir todas as causas simultaneamente. A investigação deve ser feita em etapas pequenas, preservando o comportamento atual.
Etapa 1 — Diagnóstico sem alterações
Primeiro passo
Reproduzir o 401.
Identificar URL, método e corpo da resposta.
Conferir sessionStorage.
Correlacionar request_id com logs.
Identificar a ramificação exata do Auth(db).
Etapa 2 — Corrigir inicialização do frontend
Auditar auth-context.tsx.
Verificar estado loading.
Impedir chamadas protegidas antes da restauração.
Garantir redirecionamento limpo para /login.
Etapa 3 — Corrigir estabilidade do backend
Auditar carregamento do .env.
Confirmar estabilidade do JWT_SECRET.
Confirmar caminho persistente do SQLite.
Auditar incrementos de token_version.
Etapa 4 — CORS e múltiplas abas
Verificar preflight.
Decidir política de compartilhamento de sessão.
Sincronizar logout entre abas, se necessário.
Etapa 5 — Observabilidade
Adicionar códigos internos de rejeição.
Correlacionar eventos com request_id.
Garantir que nenhum segredo seja registrado.
9. Critérios de aceite
Consideraria o incidente resolvido quando:
Login e restauração de sessão funcionam após reiniciar o backend, desde que segredo e banco sejam preservados.
Alteração de nome do administrador não invalida sessões, caso essa seja a política definida.
Alteração de senha ou papel revoga as sessões conforme a política de segurança.
Componentes protegidos não fazem chamadas antes de AuthProvider concluir loading.
Abertura de uma segunda aba apresenta o comportamento de sessão definido pelo produto.
Chamadas durante SSR não tentam utilizar sessionStorage.
Preflight OPTIONS não é rejeitado pelo middleware de autenticação.
Cada 401 pode ser identificado por request_id e motivo interno.
Nenhum log expõe JWT, senha ou segredo.
O frontend redireciona para /login sem ciclos de renderização ou piscadas.
10. Minha recomendação técnica para começar
Eu começaria com uma auditoria de três arquivos, sem implementar nada:
frontend/app/contexts/auth-context.tsx — verificar a restauração da sessão, loading, logout e eventos.
frontend/app/lib/api.ts — verificar envio do token, URLs e tratamento de 401.
backend/auth.go — mapear as seis condições de rejeição e verificar se os motivos são identificáveis nos logs.
Depois, faria uma segunda análise em backend/main.go, especialmente na ordem dos middlewares CORS e Auth, no carregamento do .env e na abertura do SQLite.
O principal: não começaria migrando de sessionStorage para cookies, alterando a expiração ou modificando o JWT. Primeiro precisamos separar o que é invalidação legítima do token no backend do que é uma requisição prematura ou sem credencial no frontend.
Esse diagnóstico evita mascarar o problema e preserva a arquitetura atual do EnviePro.
