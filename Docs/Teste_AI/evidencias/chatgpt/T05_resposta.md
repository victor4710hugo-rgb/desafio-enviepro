Auditoria de autorização e RBAC — EnviePro CRM
Parecer executivo
Há uma lacuna real de autorização
O backend possui uma estrutura adequada para implementar RBAC: o middleware Auth(db) autentica o usuário, e RequireRole(...) permite restringir rotas por papel, com comportamento fail-closed quando a configuração da autorização é inválida.
O problema está na aplicação incompleta dessa estrutura.
Atualmente, as rotas de Clientes, Funil, Oportunidades e Vendas exigem autenticação, mas não restringem os papéis autorizados. Como consequência, um usuário com papel consulta também consegue chamar diretamente as rotas de escrita de Clientes, desde que esteja autenticado.
Isso é especialmente importante porque o frontend não reconhece consulta e possui uma matriz de permissões incompleta. A interface pode esconder operações, mas a API continua aceitando requisições que não deveriam ser permitidas.
Minha recomendação é definir uma matriz única de permissões e aplicá-la no backend como autoridade. O frontend deve apenas refletir essa matriz na experiência de uso.
Vou considerar também a decisão anterior do projeto: vendedores podem acessar todos os dados comerciais, sem restrição por carteira ou responsável; somente administradores gerenciam usuários.
1. Matriz desejada versus implementação atual
É importante separar três coisas:
Autenticação: o usuário possui um JWT válido?
Autorização: o papel desse usuário permite executar a operação?
Ownership: o usuário pode operar sobre aquele registro específico?
O Auth(db) resolve principalmente a primeira questão. O RequireRole(...) resolve a segunda. A terceira exige regras adicionais, caso o produto adote restrições por propriedade.
1.1. Matriz recomendada para o produto
Considerando as decisões já estabelecidas e uma interpretação de consulta como papel somente de leitura:
Módulo / operação
Admin
Vendedor
Consulta
Clientes — visualizar
Sim
Sim
Sim
Clientes — criar
Sim
Sim
Não
Clientes — editar
Sim
Sim
Não
Clientes — excluir/inativar
Sim
Sim*
Não
Funil — visualizar
Sim
Sim
Sim
Oportunidades — visualizar
Sim
Sim
Sim
Vendas — visualizar
Sim
Sim
Sim
Resumo de vendas — visualizar
Sim
Sim
Sim
Usuários — visualizar
Sim
Não
Não
Usuários — criar
Sim
Não
Não
Usuários — editar
Sim
Não
Não
Usuários — excluir
Sim
Não
Não
* A permissão comercial do vendedor para excluir ou inativar clientes precisa ser confirmada como regra definitiva. O acesso amplo aos dados comerciais já foi definido, mas isso não determina automaticamente todas as operações destrutivas. Minha sugestão é permitir inativação e reservar exclusão física para uma política mais restrita.
Observação sobre consulta: essa matriz é uma recomendação coerente com o significado do papel. A existência do papel no banco não comprova, por si só, que todas essas permissões já tenham sido decididas pelo produto.
1.2. O que o backend permite atualmente
Com base nas rotas descritas:
Módulo / operação
Admin
Vendedor
Consulta
Clientes — GET
Permitido
Permitido
Permitido
Clientes — POST
Permitido
Permitido
Permitido
Clientes — PUT
Permitido
Permitido
Permitido
Clientes — DELETE
Permitido
Permitido
Permitido
Funil — GET
Permitido
Permitido
Permitido
Oportunidades — GET
Permitido
Permitido
Permitido
Vendas — GET
Permitido
Permitido
Permitido
Resumo de vendas — GET
Permitido
Permitido
Permitido
Usuários — operações protegidas
Permitido
Bloqueado
Bloqueado
O motivo é simples:
As rotas comerciais usam Auth(db).
Não possuem RequireRole(...) explícito.
Portanto, qualquer papel que passe pela autenticação pode acessá-las.
Já o grupo /usuarios utiliza:
Go
grupo.Use(RequireRole(PapelAdmin))
Nesse caso, o backend aplica a restrição de papel corretamente.
1.3. A diferença mais importante
O comportamento atual de Clientes é:
Texto simples
Usuário autenticado
       |
       v
     Auth(db)
       |
       v
   POST /clientes
       |
       v
     Permitido
O comportamento desejado para um usuário consulta seria:
Texto simples
Usuário autenticado
       |
       v
     Auth(db)
       |
       v
 RequireRole(admin, vendedor)
       |
       +---- admin/vendedor ---> Permitido
       |
       +---- consulta ---------> 403 Forbidden
Essa é a correção central da auditoria.
2. Falhas de autorização e riscos de escalonamento
2.1. Usuário consulta consegue alterar Clientes diretamente
Falha prioritária
Esse é o problema mais concreto do cenário.
Mesmo que a interface esconda os botões de criar, editar e excluir para consulta, o usuário pode enviar requisições diretamente:
HTTP
POST /clientes
Authorization: Bearer <token>
Content-Type: application/json
Ou:
HTTP
PUT /clientes/15
Authorization: Bearer <token>
Ou:
HTTP
DELETE /clientes/15
Authorization: Bearer <token>
Como essas rotas não possuem RequireRole, o backend não diferencia consulta de admin ou vendedor.
Isso caracteriza Broken Access Control.
O usuário não precisa falsificar o JWT, modificar o papel ou explorar uma falha criptográfica. Basta utilizar legitimamente seu próprio token em uma operação que deveria estar proibida.
2.2. Usuário vendedor também possui acesso às operações de escrita
Pela implementação descrita, o vendedor pode:
Criar clientes.
Editar clientes.
Excluir clientes.
Isso ocorre porque não há restrição por papel nessas rotas.
Para a matriz proposta, criar e editar são permissões comerciais esperadas. A exclusão precisa de uma decisão de produto, principalmente porque clientes podem estar relacionados a vendas e oportunidades.
A ausência de RequireRole não é necessariamente uma falha para todas as operações do vendedor, mas é uma falha para o papel consulta e deixa a política implícita, em vez de explícita.
2.3. Ausência de restrição por propriedade ou carteira
O campo responsavel merece atenção.
Pelo contexto técnico já levantado, ele é um campo textual, não uma chave estrangeira para o usuário responsável. Portanto, não existe uma relação robusta entre cliente e identidade do vendedor.
Atualmente, a regra definida para o projeto é que vendedores acessam todos os dados comerciais. Nesse contexto, não implementar ownership não é uma falha em relação ao requisito atual.
Mas existe um risco estrutural futuro:
Não é possível garantir que responsavel corresponda a um usuário existente.
Não é possível fazer uma autorização confiável por ID de vendedor.
Uma comparação textual pode ser inconsistente por diferenças de nome, acentuação ou alteração cadastral.
Um vendedor poderia alterar registros atribuídos a outro vendedor, caso a regra de carteira seja introduzida sem mudanças no backend.
Se futuramente houver restrição por carteira, recomendo:
SQL
ALTER TABLE clientes
ADD COLUMN responsavel_id INTEGER REFERENCES usuarios(id);
E, nas consultas, filtrar por identidade autenticada:
SQL
SELECT *
FROM clientes
WHERE responsavel_id = ?;
O valor do parâmetro deve vir de usuario_id no contexto Gin, nunca de um responsavel_id enviado livremente pelo frontend.
Para edição e exclusão, a mesma regra precisa estar presente no UPDATE ou DELETE, não apenas na listagem.
2.4. Riscos no gerenciamento de administradores
O grupo /usuarios já restringe as operações a admin, o que é correto.
Entretanto, autorização por papel não resolve todas as regras de integridade administrativa.
Devem existir proteções para:
Impedir que um administrador exclua a própria conta.
Impedir que um administrador remova ou rebaixe o último administrador ativo.
Impedir que um administrador altere o próprio papel para perder acesso administrativo acidentalmente.
Impedir que um usuário não administrador promova a própria conta para admin.
Garantir que a alteração de papel invalide tokens anteriores, caso essa seja a política de sessão.
No histórico técnico do projeto já foram relatadas proteções de autoexclusão e último administrador em usuarios.go. Elas devem ser preservadas e verificadas nos testes, não presumidas como suficientes para todos os casos.
Um cuidado adicional: a verificação de último administrador precisa ser atômica com a operação de exclusão ou rebaixamento. Caso contrário, duas operações simultâneas poderiam verificar que existem dois administradores e remover cada um deles em sequência.
A regra deve ser protegida por transação e, no SQLite, por uma estratégia adequada de serialização da operação.
2.5. Falha de configuração versus falta de permissão
O comportamento de RequireRole informado está correto:
Situação
Resposta
Middleware não configurado corretamente
500
Usuário não autenticado
401
Papel ausente ou inválido no contexto
401
Usuário autenticado, mas sem permissão
403
Usuário autenticado e autorizado
Prossegue
O fail-closed é uma boa decisão: uma rota configurada sem papéis permitidos não deve ficar aberta por acidente.
O importante é não confundir um erro de configuração com uma negativa de acesso. O 500 deve gerar alerta técnico, pois indica um problema na inicialização ou declaração da rota.
3. Dessincronização entre frontend e backend
3.1. O papel consulta não existe no frontend
Atualmente:
TypeScript
type Papel = "admin" | "vendedor";
O backend, por outro lado, aceita:
Go
admin
vendedor
consulta
Essa divergência causa um problema durante a restauração da sessão.
Se o auth-context.tsx valida o usuário recebido de /auth/me com um type guard que aceita somente admin e vendedor, um usuário consulta poderá:
Fazer login corretamente.
Receber um JWT válido.
Ter o token armazenado no sessionStorage.
Fazer a chamada /auth/me.
Receber o papel consulta.
Ser rejeitado pelo type guard do frontend.
O backend reconhece a sessão, mas o frontend não consegue representar o usuário.
O resultado pode ser uma sessão aparentemente inválida, mesmo com token válido.
Correção necessária: incluir consulta no tipo de papel e no type guard do auth-context.tsx.
3.2. A matriz de permissões do frontend está incompleta
O frontend possui as ações:
TypeScript
"cliente:criar"
"usuario:criar"
"usuario:gerir"
Mas não possui ações explícitas para:
TypeScript
"cliente:visualizar"
"cliente:editar"
"cliente:excluir"
"funil:visualizar"
"oportunidade:visualizar"
"venda:visualizar"
Isso dificulta manter a interface coerente com as regras do backend.
Minha recomendação é organizar as ações por recurso e operação:
TypeScript
type Acao =
  | "cliente:visualizar"
  | "cliente:criar"
  | "cliente:editar"
  | "cliente:excluir"
  | "funil:visualizar"
  | "oportunidade:visualizar"
  | "venda:visualizar"
  | "usuario:visualizar"
  | "usuario:criar"
  | "usuario:editar"
  | "usuario:excluir";
A função pode(papel, acao) deve centralizar a matriz, evitando verificações espalhadas como:
TypeScript
{user.papel === "admin" && ...}
ou:
TypeScript
{user.papel !== "consulta" && ...}
A função centralizada torna a política mais fácil de auditar e testar.
3.3. Por que esconder botões não é segurança
O frontend é executado no ambiente controlado pelo usuário.
Uma pessoa pode:
Abrir o DevTools.
Modificar o estado React.
Alterar propriedades do componente.
Fazer uma requisição com fetch.
Usar Postman, Thunder Client ou outro cliente HTTP.
Reproduzir uma chamada legítima alterando o método e o payload.
Portanto:
Frontend
Controla o que o usuário visualiza e quais ações a interface oferece.
Backend
Decide se a operação é permitida e executa a regra de autorização.
A função pode() melhora a UX, mas não protege os dados.
A autorização efetiva precisa existir no Go, antes da execução do handler de negócio.
4. Plano concreto de correção
Eu faria a correção em etapas pequenas, preservando a estrutura atual do projeto.
Etapa 1 — Definir os papéis e permissões no backend
Manter os papéis:
Go
const (
    PapelAdmin    = "admin"
    PapelVendedor = "vendedor"
    PapelConsulta = "consulta"
)
Declarar explicitamente os grupos de permissão:
Go
RequireRole(PapelAdmin, PapelVendedor)
Para operações comerciais que permitem escrita:
Go
RequireRole(PapelAdmin, PapelVendedor)
Para operações somente de leitura:
Go
RequireRole(PapelAdmin, PapelVendedor, PapelConsulta)
Para gestão de usuários:
Go
RequireRole(PapelAdmin)
O importante é que cada rota declare sua política, mesmo quando a regra for igual à de outras rotas.
Etapa 2 — Aplicar RequireRole às rotas de negócio
Matriz de implementação sugerida:
Rota
Middleware de autorização
GET /clientes
Admin, vendedor, consulta
GET /clientes/:id
Admin, vendedor, consulta
POST /clientes
Admin, vendedor
PUT /clientes/:id
Admin, vendedor
DELETE /clientes/:id
Admin, vendedor, se exclusão comercial for autorizada
GET /funil
Admin, vendedor, consulta
GET /oportunidades
Admin, vendedor, consulta
GET /vendas/resumo
Admin, vendedor, consulta
GET /vendas
Admin, vendedor, consulta
Rotas /usuarios
Admin
O middleware deve ser registrado na rota ou em grupos bem delimitados, garantindo que não exista rota alternativa sem a proteção correspondente.
Exemplo conceitual:
Go
clientes := router.Group("/clientes")
clientes.Use(Auth(db))

clientes.GET("", RequireRole(PapelAdmin, PapelVendedor, PapelConsulta), listarClientes)
clientes.GET("/:id", RequireRole(PapelAdmin, PapelVendedor, PapelConsulta), buscarCliente)

clientes.POST("", RequireRole(PapelAdmin, PapelVendedor), criarCliente)
clientes.PUT("/:id", RequireRole(PapelAdmin, PapelVendedor), atualizarCliente)
clientes.DELETE("/:id", RequireRole(PapelAdmin, PapelVendedor), excluirCliente)
O código é ilustrativo: deve ser adaptado à forma como os handlers e grupos estão atualmente registrados em main.go.
Importante: o Auth(db) precisa continuar sendo aplicado antes do RequireRole(...), pois é ele que injeta usuario_papel no contexto Gin.
Etapa 3 — Completar o frontend
Arquivos envolvidos:
frontend/app/components/permissoes.ts
frontend/app/contexts/auth-context.tsx
Alterações necessárias:
Incluir consulta no tipo Papel.
Atualizar isAuthUser para aceitar os três papéis.
Criar a matriz completa de ações.
Centralizar a autorização visual em pode().
Ocultar ações de escrita para consulta.
Manter a gestão de usuários exclusiva para admin.
A interface deve representar o que a API permite, mas a API permanece como autoridade.
Etapa 4 — Tratar ownership e integridade administrativa
Para o escopo atual:
Não adicionar filtro de carteira para vendedores.
Manter o acesso comercial completo do vendedor.
Preservar as proteções contra autoexclusão e remoção do último administrador.
Verificar também a autoalteração de papel.
Garantir que a alteração de papel incremente token_version, se essa for a política de revogação definida na auditoria anterior.
Não recomendo introduzir agora responsavel_id e filtros de ownership, porque isso alteraria uma decisão já estabelecida para o produto.
5. Testes negativos e positivos em rbac_test.go
O arquivo deve validar o comportamento real da API, não apenas testar isoladamente a função RequireRole.
A melhor abordagem é criar usuários de teste com os três papéis, obter tokens válidos e executar requisições HTTP contra as rotas.
5.1. Testes de autenticação e autorização
Cenário
Resultado esperado
Requisição sem JWT
401
JWT inválido
401
JWT expirado
401
JWT válido de admin em rota administrativa
200 ou 201
JWT válido de vendedor em rota administrativa
403
JWT válido de consulta em rota administrativa
403
JWT válido de consulta em GET /clientes
200
JWT válido de consulta em POST /clientes
403
JWT válido de consulta em PUT /clientes/:id
403
JWT válido de consulta em DELETE /clientes/:id
403
JWT válido de vendedor em POST /clientes
201
JWT válido de vendedor em PUT /clientes/:id
200
JWT válido de vendedor em GET /vendas
200
JWT válido de consulta em GET /funil
200
JWT válido de consulta em GET /oportunidades
200
JWT válido de consulta em GET /vendas/resumo
200
Os códigos de sucesso devem acompanhar o contrato real dos handlers. Por exemplo, uma atualização pode retornar 200 ou 204, dependendo da implementação.
5.2. Testes específicos do middleware
Também recomendo testar diretamente os casos de configuração:
Cenário
Resultado esperado
RequireRole() sem argumentos
500
RequireRole("papel_inexistente")
500
Contexto sem usuario_papel
401
Contexto com papel inválido
401
Papel válido, mas não autorizado
403
Papel autorizado
Prossegue
Esses testes garantem que a política fail-closed continue funcionando.
5.3. Testes de gerenciamento de usuários
Cenário
Resultado esperado
Vendedor tenta criar usuário
403
Consulta tenta listar usuários
403
Vendedor tenta alterar papel
403
Admin tenta excluir a própria conta
Bloqueado
Admin tenta rebaixar a própria conta
Bloqueado, conforme política definida
Último admin tenta excluir outro mecanismo que o remova da função administrativa
Bloqueado
Admin tenta rebaixar o último admin
Bloqueado
Admin altera papel de outro usuário
Permitido
Admin exclui outro usuário, preservando último admin
Permitido
Os dois últimos cenários devem considerar as regras de integridade e o contrato real das operações administrativas.
5.4. Testes de isolamento horizontal
Embora a decisão atual permita que vendedores acessem todos os dados comerciais, vale registrar um teste explícito para essa regra:
Texto simples
Vendedor A consulta cliente atribuído ao Vendedor B.
Resultado esperado: acesso permitido.
Esse teste documenta que não existe restrição por carteira no escopo atual.
Se a política mudar no futuro, esse teste deverá ser alterado junto com a implementação de ownership.
5.5. Teste de regressão do papel consulta
Este é especialmente importante:
Texto simples
1. Criar usuário com papel consulta.
2. Fazer login.
3. Obter JWT.
4. Consultar GET /auth/me.
5. Confirmar que o backend retorna papel consulta.
6. Confirmar que o frontend aceita a resposta.
7. Consultar GET /clientes.
8. Tentar POST /clientes.
9. Confirmar HTTP 403.
Isso cobre o fluxo completo, da autenticação até a autorização.
6. Ordem de execução recomendada
Sequência de correção RBAC
Backend — rotas comerciais
Aplicar RequireRole nas rotas de Clientes, Funil, Oportunidades e Vendas.
Prioridade alta
Backend — usuários
Auditar e testar autoexclusão, autoalteração de papel e proteção do último admin.
Frontend — tipos e permissões
Incluir consulta em auth-context.tsx e completar permissoes.ts.
Testes automatizados
Completar rbac_test.go com casos positivos, negativos e de regressão.
Auditoria final
Conferir todas as rotas registradas e procurar endpoints comerciais que não tenham política explícita.
7. Critérios de aceite
Consideraria a revisão concluída quando:
Os três papéis forem reconhecidos pelo backend e frontend.
consulta conseguir visualizar dados comerciais, mas não executar operações de escrita.
vendedor conseguir executar as operações comerciais autorizadas.
vendedor e consulta receberem 403 em todas as operações administrativas de usuários.
Todas as rotas comerciais tiverem autorização explícita.
A API não depender de botões ocultos para impedir operações.
As proteções do último administrador e contra autoexclusão forem preservadas.
A alteração de papel respeitar a política de invalidação de sessões.
rbac_test.go cobrir os casos negativos e positivos.
Não houver rotas alternativas sem proteção.
Conclusão técnica
O problema principal não está no mecanismo RequireRole, que já possui uma boa implementação fail-closed. Está na ausência de aplicação sistemática dele nas rotas comerciais.
Eu classificaria assim:
Crítico para corrigir: consulta conseguir executar POST, PUT e DELETE em Clientes.
Alto: ausência de política explícita por rota, que permite regressões futuras.
Alto: divergência entre os papéis aceitos pelo backend e pelo frontend.
Médio: verificar integralmente as proteções de autoalteração e último administrador.
Futuro: ownership por responsável, caso o produto deixe de permitir acesso comercial compartilhado.
Minha recomendação para o Vibe Coding: começar exclusivamente por backend/main.go, aplicando a matriz de RequireRole às rotas existentes, sem alterar handlers, banco, frontend ou outros arquivos nessa primeira etapa. Depois, auditar usuarios.go e somente então atualizar os tipos e permissões do frontend.
Assim, a primeira mudança fecha a falha de autorização na API antes de mexer na apresentação da interface.
