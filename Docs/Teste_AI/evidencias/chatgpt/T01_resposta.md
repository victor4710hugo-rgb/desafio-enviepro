Análise Arquitetural Técnica — EnviePro CRM
Arquitetura funcional definida
Riscos de escalabilidade identificados
Plano evolutivo recomendado
1. Diagnóstico executivo
O EnviePro CRM apresenta uma arquitetura cliente-servidor relativamente simples, organizada em frontend, API REST, autenticação JWT e persistência SQLite.
A estrutura atual é coerente com um MVP e permite executar o sistema localmente com baixa complexidade operacional. A utilização de Go, Gin e SQLite reduz a quantidade de componentes necessários para iniciar e manter a aplicação.
Entretanto, existem alguns acoplamentos que precisam ser tratados antes de transformar o sistema em uma aplicação multiusuário de produção.
Diagnóstico principal: o maior risco arquitetural não está na stack tecnológica escolhida, mas na concentração de responsabilidades nos handlers, na estratégia de persistência e na ausência de uma fronteira de segurança consistente entre as permissões do backend e as regras de interface do frontend.
Visão geral da arquitetura atual
Frontend — Next.js 16 / React 19
Páginas, componentes, contexto de autenticação e permissões visuais
HTTP / JSON / Bearer JWT
Backend — Go / Gin
Rotas, handlers, validações, middleware, regras de autorização e API REST
database/sql
Banco de dados — SQLite
crm.db · Clientes · Oportunidades · Vendas · Usuários
Autenticação e autorização
JWT HS256 · Auth(db) · token_version · RequireRole
A autenticação atravessa a comunicação entre frontend e backend. A autorização é aplicada principalmente no backend, enquanto o frontend controla a apresentação das funcionalidades.
2. Mapeamento de responsabilidades e fronteiras
2.1. Frontend — apresentação e interação
Tecnologias: Next.js 16, React 19, TypeScript e Tailwind CSS 4.
O frontend é responsável por apresentar os dados, receber as interações dos usuários e controlar a experiência de navegação.
Suas responsabilidades atuais incluem:
Renderizar as páginas do CRM.
Apresentar indicadores, funil comercial e vendas.
Consultar os dados por meio da API REST.
Gerenciar o estado de autenticação por meio do contexto.
Armazenar temporariamente o JWT no sessionStorage.
Enviar o token nas requisições autenticadas.
Reagir aos eventos de erro HTTP 401 e 403.
Controlar a visibilidade de funcionalidades conforme o papel do usuário.
Fronteira arquitetural: o frontend não deve ser considerado responsável por garantir a segurança dos dados.
A matriz de permissões em permissoes.ts é importante para a experiência de uso, mas não substitui a autorização no backend.
Por exemplo, esconder o menu de usuários de um vendedor não impede que ele tente acessar diretamente a rota correspondente da API.
A validação definitiva precisa acontecer no servidor.
2.2. Backend — API e regras de negócio
Tecnologias: Go 1.27.4 e Gin.
O backend representa a fronteira central da aplicação e é responsável por:
Expor os endpoints REST.
Validar e interpretar as requisições.
Autenticar os usuários.
Autorizar operações conforme o papel.
Executar as regras de negócio.
Consultar e modificar os registros no SQLite.
Padronizar respostas HTTP e erros.
Controlar a inicialização e as migrações do banco.
O arquivo main.go concentra responsabilidades importantes:
Responsabilidade
Implementação
Inicialização
Configuração do servidor Gin
Configuração
JWT_SECRET e CORS
Persistência
Abertura e configuração do SQLite
Estrutura de dados
Criação e migração das tabelas
Dados iniciais
Admin e seed
API
Registro das rotas
Diagnóstico
Middlewares de diagnóstico e panic
O principal ponto de atenção é a concentração dessas responsabilidades.
A arquitetura funciona, mas o crescimento das funcionalidades pode transformar main.go em um ponto de acoplamento excessivo.
2.3. Banco de dados — persistência
Tecnologias: SQLite, database/sql e modernc.org/sqlite.
O banco é responsável pela persistência dos dados comerciais e administrativos.
As entidades principais são:
clientes
oportunidades
vendas
usuarios
O SQLite apresenta vantagens relevantes para o cenário atual:
Não exige um servidor de banco separado.
Facilita a instalação e execução local.
Mantém os dados em um arquivo.
Reduz a complexidade operacional.
O driver modernc.org/sqlite dispensa CGO.
A configuração atual:
Go
db.SetMaxOpenConns(1)
limita o pool a uma conexão aberta simultaneamente.
Essa decisão simplifica a concorrência de acesso ao banco, mas também estabelece um limite importante para a capacidade de atendimento simultâneo.
2.4. Autenticação e autorização
A autenticação é implementada no backend, principalmente por meio de auth.go.
O mecanismo utiliza:
JWT com algoritmo HS256.
Expiração de oito horas.
Claim papel.
Claim token_version.
RegisteredClaims.
Validação do usuário no SQLite em cada requisição protegida.
O middleware Auth(db) consulta novamente:
Texto simples
nome
papel
token_version
Essa abordagem permite identificar alterações na situação do usuário sem depender exclusivamente das informações originalmente emitidas no token.
Já RequireRole("admin") restringe as rotas administrativas.
É importante distinguir:
Conceito
Responsabilidade
Autenticação
Confirmar a identidade do usuário
Autorização
Determinar quais operações ele pode executar
Permissão visual
Controlar o que aparece na interface
Sessão
Manter o estado de autenticação do usuário
2.5. Fluxo ponta a ponta de uma requisição autenticada
Usuário realiza login
O frontend envia suas credenciais para POST /auth/login.
Backend valida as credenciais
O servidor verifica o usuário e emite um JWT HS256 com validade de oito horas.
Frontend armazena o token
O token é armazenado em sessionStorage, associado à sessão da aba do navegador.
Frontend solicita um recurso
apiFetch recupera o token e adiciona o cabeçalho:
HTTP
Authorization: Bearer <token>
Middleware Auth(db) valida o token
Verifica assinatura, validade, identidade e informações do usuário no SQLite.
Backend verifica autorização
Quando aplicável, RequireRole("admin") verifica se o usuário possui o papel exigido.
Handler executa a operação
O handler consulta ou modifica os dados no SQLite.
Resposta retorna ao frontend
A API devolve JSON e status HTTP. O frontend atualiza a interface ou reage aos eventos de autenticação e autorização.
Observação arquitetural: a validação do JWT não é suficiente isoladamente. A consulta ao banco realizada pelo middleware é justamente o que permite verificar se o usuário continua ativo e se sua versão de token permanece válida.
3. Pontos fortes da arquitetura atual
A arquitetura possui decisões técnicas adequadas para um MVP e algumas delas devem ser preservadas durante a evolução.
3.1. Simplicidade operacional
Ponto forte
A combinação Go + Gin + SQLite evita a necessidade de manter diversos serviços independentes.
Não existe dependência obrigatória de:
Servidor PostgreSQL ou MySQL.
Redis.
Serviço externo de autenticação.
Infraestrutura de mensageria.
Orquestração de containers.
Isso facilita instalação, desenvolvimento, testes e demonstrações.
3.2. Segurança da sessão baseada em JWT
Ponto forte
A utilização de JWT com assinatura HS256, expiração e validação do usuário no banco oferece uma boa base de autenticação.
Um aspecto particularmente positivo é o uso de token_version.
Essa estratégia permite invalidar tokens emitidos anteriormente quando a versão registrada no banco é alterada.
Outro benefício é que o papel do usuário é consultado novamente no banco, evitando depender exclusivamente de uma autorização desatualizada contida no token.
Ressalva: o JWT não representa criptografia do conteúdo. Suas claims podem ser lidas por quem possuir o token. O segredo protege a assinatura e a integridade, não a confidencialidade.
3.3. Separação inicial de papéis
Ponto forte
A existência de papéis como admin e vendedor, combinada com o middleware RequireRole, demonstra uma preocupação com controle de acesso.
A separação entre permissões visuais e autorização no backend também é um bom princípio arquitetural, desde que a API continue sendo a autoridade definitiva.
3.4. SQLite sem CGO
Ponto forte
O driver modernc.org/sqlite é uma decisão interessante.
Ele reduz dependências de compilação nativa e facilita a portabilidade do projeto.
Para um sistema local, uma demonstração ou uma instalação de pequeno porte, essa escolha é tecnicamente justificável.
3.5. Tratamento de erros e diagnóstico
A presença de:
Middleware de recuperação de panic.
Middleware de diagnóstico.
Eventos específicos para HTTP 401 e 403.
Centralização de requisições em apiFetch.
Validação de configuração JWT na inicialização.
demonstra uma preocupação com previsibilidade operacional e tratamento de falhas.
Um cuidado importante para produção será garantir que mensagens de erro não exponham detalhes internos, credenciais ou informações sensíveis.
4. Gargalos e acoplamentos arquiteturais críticos
Esta é a parte mais importante da análise.
Os problemas abaixo não significam que a arquitetura atual esteja incorreta. Eles representam riscos que aumentam conforme cresce o número de usuários, requisições e funcionalidades.
4.1. Conexão única com SQLite
Risco alto
Configuração atual:
Go
db.SetMaxOpenConns(1)
Na prática, apenas uma conexão pode executar operações no banco por vez.
Isso cria uma fila de espera quando múltiplos usuários realizam operações simultâneas.
Exemplo:
Usuário A consulta clientes.
Usuário B consulta vendas.
Usuário C atualiza uma oportunidade.
As operações disputam o acesso à mesma conexão.
O problema pode se tornar mais perceptível quando o número de usuários aumenta ou quando existem consultas demoradas.
Consequências:
Aumento da latência.
Filas de requisições.
Possíveis timeouts.
Redução da capacidade de atendimento simultâneo.
Recomendação: revisar o pool de conexões e avaliar a configuração WAL do SQLite, mantendo controle sobre a concorrência de escrita.
Importante: aumentar indiscriminadamente o número de conexões não resolve a limitação de escritores do SQLite. O banco continua permitindo apenas um escritor por vez.
4.2. Consulta síncrona ao SQLite em toda requisição autenticada
Risco alto
O middleware Auth(db) consulta o banco a cada requisição protegida.
Essa decisão tem um benefício de segurança, mas introduz um custo operacional.
Imagine um dashboard que executa várias chamadas simultâneas:
Texto simples
GET /crm
GET /clientes
GET /funil
GET /vendas
GET /vendas/resumo
GET /auth/me
Cada requisição pode gerar uma consulta adicional de autenticação.
Com SetMaxOpenConns(1), essas consultas também disputam a conexão com as operações de negócio.
Consequência: o middleware de autenticação pode se transformar em um gargalo de leitura e aumentar o tempo de resposta de toda a API.
Recomendação: preservar inicialmente a validação atual. Em uma etapa posterior, avaliar cache controlado de identidade e versão de token, com invalidação e prazo curto.
Não recomendo remover a consulta ao banco sem uma estratégia equivalente de revogação de sessão.
4.3. Ausência de camada de serviços e repositórios
Risco alto
Atualmente, os handlers estão concentrados em main.go.
Isso pode provocar o acoplamento de três responsabilidades:
Tratamento HTTP.
Execução de regras de negócio.
Acesso direto ao banco.
Essa estrutura é simples no início, mas tende a dificultar a manutenção.
Por exemplo, se a regra de criação de clientes precisar ser utilizada futuramente por:
API REST.
Importação de planilhas.
Rotinas automatizadas.
Integrações externas.
A lógica poderá acabar duplicada nos diferentes pontos de entrada.
Recomendação: introduzir gradualmente uma arquitetura em camadas.
HTTP / Handlers
Gin · Request · Response · Status HTTP
Services
Regras de negócio · Validações · Casos de uso
Repositories
Consultas SQL · Persistência · Transações
SQLite
Persistência física
Não é necessário adotar Clean Architecture completa, DDD ou uma estrutura excessivamente abstrata.
Uma separação simples já oferece ganhos significativos.
4.4. Inconsistência entre consulta e a matriz de permissões
Risco alto
O banco possui o papel consulta, mas a matriz do frontend controla principalmente admin e vendedor.
Isso representa uma inconsistência entre o modelo de autorização persistido e a representação das permissões na interface.
Possíveis consequências:
Usuários com papel consulta podem ter comportamentos inesperados.
Novos papéis podem exigir alterações em vários arquivos.
A interface pode exibir funcionalidades indevidas.
A API pode aceitar ou rejeitar operações de forma diferente da expectativa do usuário.
Existe também uma questão importante: o papel consulta não deve ser tratado automaticamente como equivalente a vendedor.
Um usuário de consulta normalmente deveria ter acesso de leitura, mas essa regra precisa ser formalmente definida.
Recomendação: estabelecer uma matriz única de referência e garantir que frontend e backend implementem as mesmas regras.
Exemplo conceitual:
Funcionalidade
Admin
Vendedor
Consulta
Visualizar clientes
Sim
Sim
Sim
Criar clientes
Sim
Sim
Não
Editar clientes
Sim
Sim
Não
Excluir/inativar clientes
Sim
Conforme regra
Não
Visualizar vendas
Sim
Sim
Sim
Gestão de usuários
Sim
Não
Não
Configurar tema
Sim
Sim
Sim
A tabela é uma proposta de referência, não uma descrição de todas as permissões atualmente implementadas.
4.5. JWT armazenado em sessionStorage
Risco médio/alto
O armazenamento atual:
TypeScript
sessionStorage.getItem("enviepro_token")
tem uma vantagem: o token não permanece automaticamente disponível após o encerramento da sessão da aba.
Entretanto, existe uma limitação importante.
O sessionStorage é acessível ao JavaScript executado na página.
Se ocorrer uma vulnerabilidade XSS, um script malicioso poderá tentar acessar o token.
Recomendação para produção: avaliar a migração para cookies HttpOnly, Secure e SameSite.
Isso reduz a exposição direta do token ao JavaScript.
Por outro lado, exige:
Endpoint de login adaptado.
Estratégia de renovação ou reautenticação.
Proteção contra CSRF conforme a política de cookies.
Ajustes no frontend.
Configuração adequada de domínio e CORS.
Portanto, não é uma alteração que deva ser realizada isoladamente no armazenamento.
4.6. CORS fixo em localhost:3000
Risco médio
A configuração atual permite a origem:
Texto simples
http://localhost:3000
Isso é adequado para desenvolvimento local.
Em produção, o frontend provavelmente será disponibilizado em outro domínio.
Consequentemente, o navegador bloqueará requisições que não correspondam à origem autorizada.
Recomendação:
Utilizar variável de ambiente para definir origens autorizadas.
Separar configurações de desenvolvimento e produção.
Não utilizar curingas indiscriminadamente.
Configurar credenciais explicitamente caso sejam adotados cookies.
4.7. Concentração de inicialização, migrações e seed
Risco médio
A inicialização do sistema executa várias operações:
Validação de configuração.
Abertura do banco.
Criação de tabelas.
Migrações.
Criação do administrador.
Seed de dados.
Configuração do Gin.
Isso é prático em desenvolvimento, mas pode se tornar problemático em produção.
O seed automático, por exemplo, precisa ser rigorosamente condicionado para não inserir dados de demonstração em ambientes reais.
Recomendação: separar o processo de inicialização da aplicação do gerenciamento de migrações e da carga de dados de demonstração.
4.8. Segurança de dados em ambiente multiusuário
Risco a investigar
Um ponto que merece atenção adicional é a diferença entre autenticação e isolamento de dados.
O fato de admin e vendedor estarem autenticados não significa necessariamente que exista segregação de dados por usuário.
Pelo cenário descrito, os papéis são utilizados para controlar acesso, mas não foi apresentada uma política de propriedade de clientes ou oportunidades.
Caso o produto futuramente exija que cada vendedor visualize apenas sua carteira, será necessário implementar regras de escopo no backend.
Isso envolve:
Identificação do responsável por meio de uma chave de usuário.
Filtros nas consultas.
Validação de propriedade nas alterações.
Proteção contra acesso direto a registros de outros vendedores.
Atualmente, não há informação suficiente para afirmar que esse isolamento já exista.
5. Recomendações de evolução em três horizontes
A evolução deve ser incremental.
Não recomendo reescrever o sistema, trocar toda a stack ou introduzir infraestrutura complexa antes de identificar uma necessidade operacional concreta.
A estratégia mais adequada é preservar os contratos atuais da API sempre que possível.
Horizonte 1 — Curto prazo
Sem quebra de contrato
Objetivo: reduzir os riscos atuais sem alterar a experiência de uso ou exigir mudanças relevantes no frontend.
Prioridade
Ação
Benefício
P0
Formalizar matriz de permissões, incluindo consulta
Consistência de autorização
P0
Revisar autorização de todos os endpoints
Segurança da API
P0
Separar configurações por ambiente
Preparação para deploy
P1
Extrair handlers de main.go para arquivos próprios
Organização
P1
Centralizar respostas e erros HTTP
Previsibilidade
P1
Documentar contratos dos endpoints
Manutenção
P1
Revisar seed e inicialização
Segurança operacional
P2
Adicionar logs estruturados e request ID
Diagnóstico
Organização sugerida para o backend
Texto simples
backend/
├── main.go
├── config/
│   └── config.go
├── database/
│   ├── database.go
│   └── migrations/
├── handlers/
│   ├── auth.go
│   ├── clientes.go
│   ├── oportunidades.go
│   ├── vendas.go
│   └── usuarios.go
├── middleware/
│   ├── auth.go
│   ├── roles.go
│   └── recovery.go
├── models/
│   ├── cliente.go
│   ├── usuario.go
│   └── venda.go
├── services/
│   ├── clientes.go
│   ├── usuarios.go
│   └── vendas.go
├── repositories/
│   ├── clientes.go
│   ├── usuarios.go
│   └── vendas.go
└── go.mod
Essa estrutura é uma sugestão de destino. A extração deve acontecer por módulo, sem mover todos os arquivos simultaneamente.
Critério de conclusão do curto prazo:
API continua funcionando com os mesmos endpoints.
Nenhuma regra de negócio é duplicada.
Papéis estão formalmente definidos.
Handlers não concentram toda a lógica de persistência.
Configurações deixam de depender de valores fixos de desenvolvimento.
Horizonte 2 — Médio prazo
Preparação para produção
Objetivo: suportar operação multiusuário com maior previsibilidade, segurança e capacidade de atendimento.
5.2.1. Evolução da persistência SQLite
O SQLite pode continuar sendo utilizado inicialmente.
Recomendações:
Avaliar ativação de WAL.
Configurar busy_timeout.
Revisar o pool de conexões.
Implementar controle adequado de transações.
Monitorar bloqueios e tempo de execução das consultas.
Criar índices para consultas frequentes.
A configuração de conexões deve considerar que o SQLite possui concorrência de leitura melhor que concorrência de escrita.
Quando considerar PostgreSQL?
Quando houver necessidade de:
Escritas concorrentes frequentes.
Múltiplas instâncias da API.
Banco centralizado para vários servidores.
Maior disponibilidade.
Consultas complexas e maior volume de dados.
Replicação e estratégias avançadas de recuperação.
Não existe necessidade automática de migrar para PostgreSQL apenas porque o sistema possui mais de um usuário.
5.2.2. Evolução da autenticação
Avaliar a migração de JWT em sessionStorage para cookies seguros.
Arquitetura pretendida:
Texto simples
Next.js
   |
   | Cookie HttpOnly / Secure
   |
Go API
   |
   | Validação de sessão
   |
SQLite
Também recomendo:
Política explícita de expiração.
Encerramento de sessão.
Revogação de tokens.
Proteção CSRF quando aplicável.
Rate limiting no login.
Registro de eventos relevantes de autenticação.
5.2.3. Padronização de autorização
O sistema deve evoluir de uma simples verificação de papel para uma política centralizada de permissões.
Uma possibilidade é manter uma matriz no backend:
Texto simples
admin:
  usuarios.read
  usuarios.write
  clientes.read
  clientes.write
  vendas.read

vendedor:
  clientes.read
  clientes.write
  vendas.read

consulta:
  clientes.read
  vendas.read
O exemplo é ilustrativo e deve ser ajustado às regras comerciais reais.
O backend passa a ser a fonte de verdade, enquanto o frontend utiliza a mesma definição funcional para apresentar os menus e ações permitidos.
5.2.4. Observabilidade
Adicionar indicadores operacionais:
Latência por endpoint.
Taxa de erros HTTP.
Quantidade de requisições simultâneas.
Tempo gasto em consultas SQL.
Quantidade de falhas de autenticação.
Bloqueios e timeouts do banco.
Isso permite identificar se o gargalo está no banco, na API ou na comunicação com o frontend.
Critério de conclusão do médio prazo:
O sistema deve conseguir operar em ambiente de produção com configurações externas, controle de acesso consistente, monitoramento e persistência dimensionada para a carga esperada.
Horizonte 3 — Longo prazo
Escalabilidade e maturidade
Objetivo: preparar o CRM para crescimento de funcionalidades, usuários, integrações e volume de dados.
5.3.1. Arquitetura modular
Consolidar a separação por domínios:
Texto simples
backend/
├── modules/
│   ├── auth/
│   ├── clientes/
│   ├── oportunidades/
│   ├── vendas/
│   └── usuarios/
├── platform/
│   ├── database/
│   ├── config/
│   ├── logging/
│   └── security/
└── main.go
Cada módulo passa a possuir responsabilidades mais bem definidas.
Isso facilita a evolução independente dos domínios sem necessariamente adotar microsserviços.
Recomendação: manter um monólito modular.
Para o estágio atual do EnviePro, um monólito modular em Go tende a ser mais simples e econômico do que distribuir prematuramente o sistema em vários serviços.
5.3.2. Evolução do modelo de dados
Avaliar:
Chaves estrangeiras e integridade referencial.
Índices e otimização de consultas.
Auditoria de alterações.
Histórico de movimentação de oportunidades.
Relacionamento entre vendedores e clientes.
Estratégia de exclusão lógica.
Controle de concorrência nas atualizações.
Especialmente para um CRM, o histórico comercial é importante.
Não basta armazenar o estado atual de uma oportunidade. Em determinado momento, pode ser necessário saber quem alterou uma etapa, quando e por qual motivo.
5.3.3. Integrações externas
Preparar o sistema para integração com:
Serviços de e-mail.
Plataformas de comunicação.
Sistemas de gestão.
Ferramentas de automação comercial.
Importação e exportação de dados.
Uma camada de integração dedicada evita que regras de negócio fiquem diretamente acopladas a fornecedores externos.
5.3.4. Estratégia de escala horizontal
Se a operação crescer além da capacidade de uma única instância:
Migrar a persistência para PostgreSQL, se justificado.
Tornar a API stateless.
Compartilhar sessões e mecanismos de revogação.
Implementar cache quando necessário.
Adotar filas para tarefas assíncronas.
Executar múltiplas instâncias da API atrás de um balanceador.
A arquitetura deve evoluir conforme os gargalos forem comprovados, e não antecipar complexidade sem necessidade.
6. Matriz consolidada de riscos e prioridades
A tabela abaixo reúne os principais pontos identificados.
Componente
Risco
Prioridade
Horizonte
SQLite — conexão única
Concorrência e filas
Alta
Médio
Auth(db)
Consultas repetitivas
Alta
Médio
main.go
Concentração de responsabilidades
Alta
Curto
RBAC
Inconsistência de papéis
Alta
Curto
sessionStorage
Exposição em caso de XSS
Alta
Médio
CORS
Origem fixa
Média
Curto
Inicialização/seed
Mistura de responsabilidades
Média
Curto
Observabilidade
Diagnóstico limitado
Média
Curto/Médio
Modelo de dados
Histórico e isolamento
Média
Longo
Persistência
Limites de escala do SQLite
Dependente da carga
Médio/Longo
As prioridades representam a relevância arquitetural estimada, não uma vulnerabilidade comprovada ou uma medição de desempenho do sistema.
7. Arquitetura de destino recomendada
Considerando a stack e o estágio atual do projeto, a arquitetura desejada pode ser representada assim:
Frontend — Next.js
App Router · Contexto de autenticação · Interface · Controle visual de permissões
API REST — Go / Gin
Rotas · Middlewares · Autenticação · Autorização · Validação HTTP
Camada de aplicação
Services · Casos de uso · Regras de negócio
Camada de persistência
Repositories · SQL · Transações
Banco de dados
SQLite otimizado inicialmente · PostgreSQL quando necessário
Serviços transversais
Segurança
Observabilidade
Configuração
Auditoria
Essa arquitetura mantém as tecnologias atuais e introduz separações internas que reduzem o acoplamento.
8. Parecer técnico final
Minha avaliação é que o EnviePro CRM possui uma base arquitetural adequada para continuar evoluindo como monólito modular.
Não existe, com base nos fatos apresentados, justificativa técnica para reescrever o backend, substituir o Next.js ou adotar microsserviços neste momento.
As decisões mais importantes são:
Preservar Go, Gin e SQLite no curto prazo. A stack atual é coerente com o porte e a simplicidade operacional do projeto.
Corrigir a consistência do controle de acesso. A divergência entre consulta, admin e vendedor precisa ser resolvida antes de ampliar o número de usuários.
Desacoplar handlers, serviços e persistência. Essa é a evolução estrutural com maior potencial de facilitar a manutenção.
Revisar a estratégia de concorrência do SQLite. A conexão única é um gargalo previsível quando o volume de requisições crescer.
Evoluir a segurança de sessão para produção. Especialmente o armazenamento do JWT e a configuração de CORS.
Adicionar observabilidade e auditoria. O CRM precisa conseguir explicar o que aconteceu, quando aconteceu e quem executou determinada operação.
Decisão arquitetural recomendada
Monólito modular
Continuar com Next.js + Go/Gin + SQLite, introduzindo gradualmente camadas de aplicação, persistência e segurança centralizada.
A migração para PostgreSQL, cache, filas ou múltiplas instâncias deve ocorrer somente quando houver necessidade operacional comprovada.
Conclusão: o próximo passo do EnviePro não deve ser aumentar a complexidade tecnológica, mas aumentar a maturidade estrutural da implementação existente. Essa abordagem preserva o investimento realizado, reduz riscos de regressão e prepara o CRM para uma operação multiusuário real.
9. Próximo passo recomendado
Antes de implementar qualquer mudança, sugiro transformar esta análise em um documento ARQUITETURA_ATUAL.md dentro do repositório, mantendo três seções distintas:
Arquitetura implementada: fatos confirmados.
Riscos identificados: problemas e limitações.
Arquitetura desejada: recomendações ainda não implementadas.
Essa separação é importante para que a documentação não apresente funcionalidades planejadas como se já existissem no sistema.
