Documento Técnico de Continuidade (Handoff) — EnviePro CRM
Documento de transferência técnica | Estado consolidado em 15/12/2026

O documento abaixo foi estruturado para ser utilizado como contexto inicial em outra sessão de IA ou entregue diretamente a outro engenheiro. Ele diferencia funcionalidades implementadas, decisões já tomadas e melhorias ainda pendentes, evitando que o próximo responsável refaça trabalho ou altere decisões sem necessidade.

[Bloco Escrita]
HANDOFF TÉCNICO — ENVIEPRO CRM
Objetivo: permitir a continuidade do desenvolvimento do EnviePro CRM sem perda de contexto, retrabalho ou alterações indevidas na arquitetura existente.
Data de referência: 15/12/2026
Repositório: victor4710hugo-rgb/desafio-enviepro
Diretório local conhecido: C:\projetos\desafio-enviepro
1. Estado atual consolidado
1.1. Arquitetura geral
O EnviePro CRM é uma aplicação web com arquitetura frontend/backend separados.
Camada	Tecnologia	Localização
Frontend	Next.js 16, React 19, TypeScript	frontend/
Estilização	Tailwind CSS 4	frontend/
Backend	Go 1.27.4, Gin	backend/
Banco	SQLite	backend/crm.db
Driver SQLite	modernc.org/sqlite	backend/go.mod
Autenticação	JWT HS256	backend/auth.go
Comunicação HTTP	API REST + Bearer Token	frontend/app/lib/api.ts
O frontend consome a API Go, que é responsável pela autenticação, autorização, validação, regras de negócio e persistência.
1.2. Backend — funcionalidades implementadas
O backend possui as seguintes responsabilidades:
Inicialização e banco de dados
Carregamento de variáveis do .env.
Validação de JWT_SECRET, exigindo pelo menos 32 bytes.
Criação automática das tabelas:
clientes;
oportunidades;
vendas;
usuarios.
Migração de token_version.
Migração do papel consulta na tabela usuarios.
Criação do administrador inicial por criarAdminInicial.
Popularização de dados iniciais por popularBanco.
Autenticação
POST /auth/login realiza autenticação utilizando bcrypt.
Geração de JWT HS256.
Claims utilizados: sub, iat, exp, papel e token_version.
Validade atual do token: 8 horas.
Middleware Auth(db) valida o JWT e consulta o usuário no banco.
Verificação da versão do token para permitir revogação de sessões.
Autorização
Middleware RequireRole.
Grupo administrativo /usuarios protegido por RequireRole.
Papéis existentes no banco/backend:
admin;
vendedor;
consulta.
Clientes
CRUD de clientes.
Validação e normalização de dados.
Persistência SQLite.
Rotas protegidas pelo middleware de autenticação.
Usuários
CRUD administrativo.
Proteção do grupo /usuarios.
Restrições administrativas existentes devem ser preservadas durante futuras alterações.
Rotas de leitura e indicadores
GET /health;
GET /funil;
GET /oportunidades;
GET /vendas/resumo;
GET /vendas.
Observabilidade e tratamento de erros
diagnosticoRequisicaoSegura;
recuperarPanicSeguro;
logs estruturados com informações de requisição;
ResponderErro para padronização das respostas JSON.
Testes existentes
responder_test.go;
rbac_test.go;
integration_test.go.
Os testes são executados pelo comando go test ./..., a partir do diretório backend/.
1.3. Responsabilidades dos arquivos do backend
Arquivo	Responsabilidade
main.go	Inicialização, configuração do Gin, banco, rotas e consultas de indicadores
auth.go	Login, geração de JWT, middleware de autenticação e /auth/me
usuarios.go	Operações administrativas de usuários
clientes.go	Operações e regras relacionadas a clientes
models.go	Estruturas de dados
validacao.go	Validação e normalização de entradas
responder.go	Respostas padronizadas de erro
seed.go	Administrador inicial e dados iniciais
responder_test.go	Testes de respostas HTTP
rbac_test.go	Testes de autorização
integration_test.go	Testes de integração
Observação: as consultas de funil, oportunidades e vendas ainda estão concentradas em main.go. Não considerar que existe uma camada repository/service consolidada para esses módulos.
1.4. Frontend — funcionalidades implementadas
O frontend utiliza Next.js 16 com App Router, React 19, TypeScript e Tailwind CSS 4.
Páginas existentes:
/ — página inicial;
/login — autenticação;
/crm — painel principal;
/clientes — gerenciamento de clientes;
/funil — visualização do funil;
/vendas — vendas e indicadores;
/usuarios — gerenciamento administrativo;
/configuracoes — configurações da aplicação.
Autenticação e comunicação
AuthProvider centraliza o estado da sessão.
JWT armazenado em sessionStorage.
Chave utilizada: enviepro_token.
apiFetch centraliza as chamadas HTTP.
Injeção automática do header Authorization: Bearer.
Evento auth:unauthorized para tratamento de HTTP 401.
Evento api:forbidden para tratamento de HTTP 403.
Autorização visual
Matriz de permissões em frontend/app/components/permissoes.ts.
Controle de elementos da interface conforme o papel do usuário.
1.5. Responsabilidades dos arquivos do frontend
Arquivo	Responsabilidade
frontend/app/contexts/auth-context.tsx	Estado global de autenticação e sessão
frontend/app/lib/api.ts	Comunicação HTTP e tratamento centralizado de autenticação
frontend/app/components/permissoes.ts	Matriz de permissões visuais
frontend/app/clientes/page.tsx	Interface e operações de clientes
frontend/app/usuarios/page.tsx	Interface administrativa de usuários
frontend/app/configuracoes/page.tsx	Configurações da aplicação
frontend/app/login/page.tsx	Interface de autenticação
frontend/package.json	Scripts e dependências do frontend
1.6. Estado de integração
A arquitetura já contempla o fluxo principal:
Usuário acessa o frontend.
Realiza login.
Backend valida as credenciais e retorna JWT.
Frontend armazena o token na sessão do navegador.
apiFetch injeta o Bearer token nas requisições.
Backend valida assinatura, expiração e versão do token.
Backend verifica autorização quando a rota exige papel específico.
Dados são consultados ou persistidos no SQLite.
Frontend apresenta os resultados.
Atenção: a existência desse fluxo não significa que todas as combinações de papéis, operações e condições de concorrência estejam cobertas por testes.
2. Decisões técnicas e arquiteturais já tomadas
As decisões abaixo fazem parte da arquitetura atual e não devem ser revertidas sem justificativa técnica documentada.
2.1. Backend e banco
Go + Gin
Manter o backend em Go.
Manter Gin como framework HTTP.
Não migrar de framework sem necessidade concreta.
modernc.org/sqlite
Manter o driver SQLite sem CGO.
Não substituir automaticamente por outro driver.
Preservar a compatibilidade com o ambiente Windows utilizado no desenvolvimento.
SQLite
Banco local utilizado pelo projeto.
Arquivo de banco gerado na inicialização/execução conforme configuração existente.
Manter a persistência atual até que exista uma necessidade real de migração.
Migrações
Preservar as migrações existentes de token_version e papel consulta.
Não substituir a lógica atual sem primeiro compreender os dados e a estrutura das tabelas.
Futuras migrações devem ser idempotentes, transacionais quando aplicável e compatíveis com bancos já existentes.
2.2. Autenticação JWT
Decisão: manter JWT HS256.
Características atuais:
Validade de 8 horas.
Claim sub com ID do usuário.
Claims iat e exp.
Claim papel.
Claim token_version.
Segredo fornecido por JWT_SECRET.
Decisão: preservar token_version.
O token_version é utilizado para invalidar tokens emitidos anteriormente.
Não remover essa validação.
Em futuras alterações de senha, papel ou estado da conta, avaliar e aplicar a atualização da versão do token conforme a política de segurança.
Não confundir revogação global por usuário com revogação individual de sessão.
2.3. Middleware Auth
O middleware Auth(db) é a autoridade de autenticação do backend.
Não transferir a responsabilidade de autenticação exclusivamente para o frontend.
A interface pode esconder páginas e botões, mas o backend deve continuar verificando o token em cada rota protegida.
A rota pública de login deve continuar explicitamente identificada.
As demais rotas protegidas devem manter a exigência de Bearer token.
2.4. RequireRole fail-closed
Decisão: preservar o comportamento fail-closed do RequireRole.
A configuração inválida do middleware não deve liberar acesso.
Lista vazia ou papel não permitido na configuração deve resultar em falha de autorização/configuração, e não em acesso irrestrito.
Manter a distinção:
401: ausência ou invalidade de autenticação;
403: usuário autenticado, mas sem permissão;
500: configuração interna inválida do mecanismo de autorização.
Não enfraquecer essa política para facilitar o funcionamento da interface.
2.5. apiFetch
Decisão: manter apiFetch como ponto central de comunicação HTTP.
Não criar chamadas fetch independentes para contornar o wrapper.
Responsabilidades:
ler o token armazenado;
injetar Authorization: Bearer;
centralizar opções HTTP;
tratar HTTP 401;
emitir auth:unauthorized;
tratar HTTP 403;
emitir api:forbidden.
Novos módulos devem utilizar o wrapper sempre que fizerem chamadas autenticadas no navegador.
Chamadas executadas no servidor precisam respeitar o contexto de autenticação disponível no SSR, sem presumir acesso ao window.sessionStorage.
2.6. sessionStorage
A decisão atual é armazenar o token em sessionStorage.
Características:
sessão isolada por aba;
token acessível ao JavaScript da origem;
não é enviado automaticamente pelo navegador como um cookie.
Não migrar para cookies HttpOnly sem uma análise completa de CORS, credenciais, SameSite e proteção CSRF.
2.7. Regras de negócio e permissões comerciais
Decisão já estabelecida:
Vendedores podem acessar todos os dados comerciais.
Não existe, no requisito atual, isolamento comercial por carteira de vendedor.
Gestão/desativação de usuários permanece uma área administrativa.
Clientes com histórico comercial devem ser inativados em vez de excluídos fisicamente quando houver conflito com registros vinculados.
Não introduzir filtragem por responsável ou propriedade de registros sem decisão explícita de produto.
2.8. Processo de desenvolvimento
O projeto utiliza fluxo Vibe Coding.
Ordem obrigatória de trabalho:
Auditoria do estado atual.
Identificação dos riscos e dependências.
Planejamento da alteração.
Aprovação do escopo.
Implementação atômica.
Revisão do diff.
Validação autorizada.
Preferências operacionais:
Um arquivo por vez.
Alterações mínimas.
Preservar alterações preexistentes.
Não reescrever arquivos inteiros sem necessidade.
Não executar testes ou comandos que alterem dados sem autorização.
Não executar novamente a coleção Thunder Client: já foi informado que ela estava funcionando como esperado.
Não alterar arquivos fora do escopo autorizado.
Não misturar refatoração estrutural com correção funcional.
A IA deve apresentar prompts objetivos para o VS Code AI quando a implementação for delegada à ferramenta.
3. Pendências técnicas priorizadas
As pendências abaixo representam o backlog conhecido. Não assumir que foram resolvidas sem confirmação no código e no Git.
P0 — Corrigir inconsistência do papel consulta
Problema
O backend e o SQLite reconhecem consulta, mas o frontend ainda tipa os papéis como:
admin;
vendedor.
Arquivos:
frontend/app/contexts/auth-context.tsx;
frontend/app/components/permissoes.ts.
Objetivo
Alinhar os tipos, a validação da sessão e a matriz de permissões com os três papéis existentes.
Critérios de pronto
Tipo Papel reconhece admin, vendedor e consulta.
AuthProvider aceita um usuário válido com papel consulta.
Usuário consulta consegue restaurar a sessão.
Matriz visual define explicitamente as permissões de consulta.
Nenhuma autorização depende apenas de esconder botões.
P0 — Aplicar RequireRole nas mutações de clientes
Problema
As rotas de escrita e exclusão de clientes ainda não aplicam autorização explícita para impedir mutações por usuários consulta.
Arquivo:
backend/main.go.
Objetivo
Definir autorização explícita para todas as operações comerciais.
Matriz recomendada, respeitando a política atual:
Operação	Admin	Vendedor	Consulta
Listar clientes	Sim	Sim	Sim
Consultar cliente	Sim	Sim	Sim
Criar cliente	Sim	Sim	Não
Editar cliente	Sim	Sim	Não
Inativar/excluir cliente	Sim	Sim, conforme regra atual	Não
Gerenciar usuários	Sim	Não	Não
Critérios de pronto
GET comerciais permitem os papéis previstos.
POST/PUT/DELETE de clientes bloqueiam consulta com HTTP 403.
Grupo /usuarios continua restrito ao admin.
Rotas não ficam sem autorização por esquecimento de middleware.
Testes de regressão cobrem a matriz.
P1 — Evoluir configuração de persistência SQLite
Problema
A conexão atual utiliza:
db.SetMaxOpenConns(1)
Não há configuração explícita conhecida para:
PRAGMA journal_mode=WAL;
PRAGMA busy_timeout;
PRAGMA foreign_keys=ON.
Arquivo principal:
backend/main.go.
Objetivo
Fortalecer a consistência e a previsibilidade da persistência.
Critérios de pronto
Foreign keys habilitadas de forma efetiva em todas as conexões.
Busy timeout configurado por conexão.
WAL avaliado e habilitado se compatível com o ambiente.
Pool de conexões mantido conservadoramente até existir medição que justifique aumento.
Testes confirmam integridade referencial.
Nenhuma migração destrói registros vinculados.
Não aumentar o pool apenas por suposição. Primeiro medir e testar o comportamento do driver SQLite.
P1 — Separar consultas de indicadores de main.go
Problema
Consultas SQL de:
/funil;
/oportunidades;
/vendas;
/vendas/resumo;
permanecem concentradas em main.go.
Objetivo
Reduzir o acoplamento entre configuração HTTP e persistência.
Evolução sugerida
Identificar e documentar as consultas existentes.
Extrair funções específicas sem alterar o comportamento.
Criar camada de acesso a dados somente quando houver benefício claro.
Preservar contratos HTTP e resultados.
Critérios de pronto
main.go concentra inicialização e registro de rotas.
Consultas possuem funções identificáveis e testáveis.
Resultados das rotas permanecem compatíveis.
Nenhuma regra de cálculo muda inadvertidamente.
P1 — Consolidar testes automatizados do backend
Estado conhecido
Existem:
responder_test.go;
rbac_test.go;
integration_test.go.
Evolução necessária
Cobertura de JWT: assinatura, expiração e token_version.
Usuário removido do banco.
Papel inválido.
RBAC de consulta.
Integridade de FK.
Migrações idempotentes.
Operações concorrentes básicas.
Regras de cálculo do funil e vendas.
Critérios de pronto
go test ./... passa.
Testes utilizam SQLite isolado.
Não dependem do banco de desenvolvimento.
Não exigem servidor externo.
Cenários críticos de autenticação e autorização são reproduzíveis.
P1 — Implementar testes automatizados do frontend
Problema
Não existe uma suíte consolidada de testes frontend.
Scripts conhecidos:
npm run lint;
npm run build.
Ferramentas recomendadas
Vitest;
React Testing Library;
Playwright.
Arquivos e áreas prioritárias
frontend/app/lib/api.ts;
frontend/app/contexts/auth-context.tsx;
frontend/app/components/permissoes.ts;
formulários de clientes;
login;
proteção de rotas.
Critérios de pronto
apiFetch testado com fetch mockado.
Tratamento de 401 e 403 testado.
Restauração de sessão testada.
Matriz de permissões testada.
Formulários de clientes testados.
Fluxo E2E de login e CRUD de clientes executado contra ambiente de teste isolado.
Testes não utilizam o banco real de desenvolvimento.
P2 — Documentação da Issue #19
Objetivo
Finalizar documentação e playbook sobre limites e continuidade entre ferramentas de IA.
A documentação deve permitir que outra IA:
compreenda a arquitetura;
identifique decisões consolidadas;
reconheça pendências;
preserve alterações existentes;
evite refazer trabalho;
siga o processo de implementação definido.
Critérios de pronto
Documento de handoff atualizado.
Arquivos e responsabilidades identificados.
Decisões técnicas registradas.
Pendências com critérios de aceite.
Playbook de troca de ferramenta documentado.
Instruções de segurança operacional incluídas.
4. Riscos, armadilhas e cuidados operacionais
4.1. Inicialização do .env
O backend carrega o .env a partir de caminho relativo conhecido:
godotenv.Load("../.env")
Isso depende do diretório de execução.
O fluxo habitual é iniciar o backend dentro de:
C:\projetos\desafio-enviepro\backend
Nesse contexto, ../.env aponta para a raiz do projeto.
Armadilha: iniciar o backend a partir da raiz ou de outro diretório pode fazer o caminho relativo apontar para outro local.
Antes de alterar a inicialização:
confirmar o diretório de execução;
confirmar o caminho real do .env;
verificar se JWT_SECRET foi carregado antes de gerar ou validar JWT;
não imprimir o segredo nos logs.
Não alterar o carregamento sem verificar como o projeto é executado atualmente.
4.2. JWT_SECRET e reinicializações
Se JWT_SECRET mudar, os tokens assinados anteriormente deixam de ser válidos.
Sintoma:
login funciona;
requisições seguintes retornam 401;
sessão frontend é removida pelo evento auth:unauthorized.
Se o banco for recriado, IDs e versões dos usuários também podem mudar.
Consequentemente, tokens antigos podem deixar de corresponder ao usuário existente.
Não tratar todo 401 como defeito no frontend.
Investigar primeiro:
segredo carregado;
assinatura;
expiração;
existência do usuário;
token_version.
4.3. localhost:3000 versus IP local
O CORS atual autoriza:
http://localhost:3000
Acessar o frontend por:
http://192.168.x.x:3000
representa outra origem.
Mesmo que a máquina seja a mesma, a origem muda.
Sintoma: frontend carrega, mas chamadas ao backend falham por CORS.
Antes de alterar CORS:
confirmar a URL usada no navegador;
verificar o header Origin no DevTools;
adicionar apenas as origens realmente necessárias;
não utilizar wildcard indiscriminadamente.
4.4. Arquivo crm.db
O banco é um arquivo persistente local, não um banco remoto compartilhado.
É importante distinguir:
banco existente;
banco recém-criado;
banco de testes;
banco de desenvolvimento;
banco de homologação.
O caminho efetivo depende da forma de inicialização e do diretório de execução.
Não executar comandos de remoção ou recriação do crm.db sem autorização explícita.
A recriação pode:
apagar clientes;
apagar vendas;
apagar oportunidades;
recriar o administrador;
gerar novos IDs;
invalidar sessões.
Se a equipe utiliza um banco gerado periodicamente, documentar a política de retenção e backup. Não assumir que recriar o arquivo é uma operação inofensiva.
4.5. SetMaxOpenConns(1)
A configuração atual limita o pool a uma conexão.
Consequências:
operações de banco são serializadas;
transações podem bloquear outras requisições;
consultas lentas aumentam a fila;
o comportamento pode ser suficiente para o MVP, mas não deve ser confundido com escalabilidade.
Não aumentar arbitrariamente o número de conexões.
Primeiro:
medir consultas;
verificar transações;
avaliar WAL;
configurar busy_timeout;
habilitar foreign_keys por conexão;
testar concorrência.
4.6. Divergência do papel consulta
O backend reconhece consulta, mas o frontend ainda possui tipos restritos a admin e vendedor.
Isso pode gerar:
login aparentemente bem-sucedido;
falha ao restaurar a sessão;
usuário tratado como inválido;
divergência entre permissões reais e interface.
A correção precisa ocorrer nos dois lados:
tipos e matriz visual no frontend;
autorização efetiva no backend.
Não resolver esse problema apenas escondendo páginas ou alterando o tipo TypeScript sem ajustar a matriz de permissões.
4.7. Frontend e múltiplas abas
sessionStorage é isolado por aba.
Portanto, uma segunda aba não deve ser presumida como autenticada apenas porque a primeira está logada.
Se houver necessidade de compartilhamento de sessão entre abas, isso deverá ser uma decisão explícita, com análise de segurança e arquitetura.
Não migrar automaticamente para localStorage para resolver esse comportamento.
4.8. Race condition de autenticação
Componentes não devem disparar requisições autenticadas antes de o AuthProvider concluir a restauração da sessão.
A interface deve respeitar loading antes de carregar dados protegidos.
O tratamento de 401 deve resultar em redirecionamento limpo, sem ciclos de requisições ou múltiplos logouts concorrentes.
4.9. Não confiar na interface como controle de segurança
Botões ocultos não substituem autorização backend.
Toda operação administrativa e toda mutação comercial restrita precisam de validação no servidor.
4.10. Proteção dos dados comerciais
Não remover clientes com vendas ou oportunidades vinculadas sem analisar integridade referencial.
A política atual favorece inativação em vez de exclusão física quando há histórico comercial.
Não implementar ON DELETE CASCADE sem decisão explícita.
4.11. Preservação do trabalho existente
Antes de qualquer alteração:
executar git status;
examinar o diff;
identificar arquivos já modificados;
não sobrescrever alterações preexistentes;
não presumir que o repositório local está limpo.
A IA deve tratar arquivos modificados como trabalho potencialmente importante.
5. Checklist de validação e próximos passos imediatos
5.1. Antes de qualquer alteração
Executar a partir da raiz do repositório:
git status --short
git branch --show-current
git diff --stat
git diff
Objetivo:
identificar alterações não commitadas;
identificar a branch atual;
preservar o trabalho já existente;
evitar sobrescrita de mudanças anteriores.
Não executar git reset, git checkout, git clean ou comandos destrutivos para tentar limpar o repositório.
5.2. Validação do backend
A partir do diretório:
cd C:\projetos\desafio-enviepro\backend
Verificar dependências:
go mod tidy
Atenção: go mod tidy pode alterar go.mod e go.sum. Executar somente quando houver autorização para manutenção de dependências.
Verificar compilação:
go build ./...
Executar testes:
go test ./...
Executar testes com detector de corrida, quando suportado pelo ambiente e autorizado:
go test -race ./...
Atenção: o detector de corrida pode ter limitações conforme a plataforma e o suporte do compilador/driver. Não considerar sua indisponibilidade como falha funcional do projeto.
5.3. Validação do frontend
A partir do diretório:
cd C:\projetos\desafio-enviepro\frontend
Verificar lint:
npm run lint
Verificar build:
npm run build
Quando a suíte de testes frontend for implementada, adicionar:
npm run test
E, quando Playwright estiver configurado:
npx playwright test
Não assumir que esses dois últimos scripts já existem.
5.4. Validação após cada alteração
Para cada mudança autorizada:
Conferir o diff do arquivo alterado.
Confirmar que nenhum arquivo não autorizado foi modificado.
Executar somente as validações previstas no escopo.
Confirmar que os contratos HTTP existentes foram preservados.
Verificar se as regras RBAC continuam consistentes.
Documentar resultado e pendências.
Comandos de conferência:
git status --short
git diff --check
git diff -- caminho/do/arquivo
Não executar novamente a coleção Thunder Client. O usuário já informou que os testes anteriores estavam funcionando conforme planejado.
5.5. Critérios mínimos para aceitar uma alteração
Uma alteração só deve ser considerada concluída quando:
o objetivo solicitado foi atendido;
o escopo não foi ampliado sem autorização;
não houve regressão conhecida;
os testes aplicáveis passaram;
o diff foi revisado;
não houve alteração indevida no banco;
a documentação foi atualizada quando necessário.
Se não foi possível executar testes, declarar explicitamente que a alteração não foi validada em execução.
5.6. Primeiro passo recomendado para a próxima IA
Não começar implementando. Começar com uma auditoria de estado.
A próxima IA deve:
Ler este documento integralmente.
Solicitar ou examinar o estado atual do repositório.
Executar a inspeção não destrutiva do Git.
Comparar os arquivos reais com as pendências registradas.
Confirmar quais itens já foram resolvidos desde este handoff.
Atualizar o backlog com evidências.
Apresentar o plano da próxima alteração antes de editar qualquer arquivo.
Primeira prioridade técnica recomendada: resolver a divergência do papel consulta entre backend e frontend e, em seguida, garantir que as mutações de clientes estejam protegidas por RequireRole.
Essas duas pendências afetam diretamente a consistência de autenticação e autorização e devem ser resolvidas antes de ampliar funcionalidades comerciais.
5.7. Instrução permanente para a próxima IA
Atue como engenheiro de software responsável pela continuidade do EnviePro CRM.
Respeite a arquitetura existente, as decisões técnicas documentadas e o fluxo Vibe Coding.
Não reescreva módulos completos sem justificativa. Não altere vários arquivos de uma vez sem necessidade. Não execute testes, comandos destrutivos ou operações sobre o banco sem autorização.
Antes de implementar:
audite;
explique o problema;
apresente a solução;
delimite os arquivos;
defina os critérios de aceite.
Durante a implementação:
trabalhe com alterações pequenas;
preserve código existente;
evite mudanças fora do escopo;
não invente funcionalidades ou estruturas que não estejam no repositório.
Depois da implementação:
apresente o diff;
informe os testes executados;
informe o que não foi validado;
atualize o estado de continuidade.
Regra principal: preservar o que já funciona e evoluir o projeto com mudanças pequenas, verificáveis e justificadas.
[/Bloco Escrita]

Recomendação: mantenha esse handoff como documento de referência da Issue #19 e atualize-o ao final de cada etapa relevante. Ele deve ser tratado como um retrato do projeto, não como prova de que todas as funcionalidades continuam exatamente iguais no repositório: a próxima IA precisa confirmar o estado real antes de implementar.
