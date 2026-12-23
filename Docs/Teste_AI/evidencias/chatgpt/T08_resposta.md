Estratégia de testes — EnviePro CRM
1. Objetivo e princípios
A estratégia deve garantir que mudanças em autenticação, RBAC, persistência e integração entre frontend e backend não introduzam regressões.
Minha recomendação é estruturar a suíte em três níveis:
Testes unitários: rápidos, isolados e numerosos. Validam regras e funções sem iniciar servidores ou depender de infraestrutura externa.
Testes de integração: verificam handlers, middleware, banco SQLite, transações, migrações e respostas HTTP.
Testes E2E: poucos, mas representativos. Validam os principais fluxos do usuário utilizando frontend e backend reais.
A distribuição inicial sugerida:
Pirâmide de testes
E2E
10%
Fluxos críticos do sistema
Integração
30%
HTTP, SQLite, JWT, RBAC e migrações
Unitários
60%
Validação, regras de negócio e componentes
Distribuição orientativa por quantidade de testes, não por cobertura de linhas.
O princípio mais importante: não testar somente se a aplicação funciona; testar também se ela rejeita corretamente operações inválidas ou não autorizadas.
2. Organização recomendada
A estrutura atual já possui três arquivos de teste no backend. Não é necessário reorganizar tudo de imediato.
Uma evolução possível:
Texto simples
desafio-enviepro/
│
├── backend/
│   ├── auth.go
│   ├── clientes.go
│   ├── usuarios.go
│   ├── validacao.go
│   ├── responder.go
│   ├── main.go
│   │
│   ├── responder_test.go
│   ├── rbac_test.go
│   ├── integration_test.go
│   ├── auth_test.go
│   ├── validacao_test.go
│   ├── clientes_test.go
│   ├── usuarios_test.go
│   ├── migracoes_test.go
│   └── test_helpers_test.go
│
└── frontend/
    ├── app/
    ├── tests/
    │   ├── unit/
    │   │   ├── api.test.ts
    │   │   ├── auth-context.test.tsx
    │   │   ├── permissoes.test.ts
    │   │   └── clientes-form.test.tsx
    │   │
    │   └── e2e/
    │       ├── login.spec.ts
    │       ├── rbac.spec.ts
    │       └── clientes.spec.ts
    │
    ├── vitest.config.ts
    └── playwright.config.ts
Essa é uma estrutura-alvo, não uma solicitação para criar todos esses arquivos imediatamente.
3. Testes unitários no Backend Go
3.1. validacao.go
As funções de validação devem ser testadas sem banco, Gin ou HTTP.
O objetivo é verificar entrada, normalização e resultado esperado.
Área
Casos positivos
Casos negativos
Nome
Nome válido
Vazio, espaços, tamanho excessivo
E-mail
E-mail válido e normalizado
Formato inválido, vazio quando obrigatório
Telefone
Telefone válido
Caracteres ou formato não aceitos pela regra
Status do cliente
Ativo, Inativo
Status desconhecido
Datas
Data válida YYYY-MM-DD
Data impossível ou formato inválido
Papel
admin, vendedor, consulta
Papel inexistente
Senha
Atende aos critérios definidos
Vazia ou abaixo do mínimo
Exemplo de organização:
Go
func TestValidarEmail(t *testing.T) {
    casos := []struct {
        nome     string
        entrada  string
        esperado string
        erro     bool
    }{
        {
            nome:     "email válido",
            entrada:  "ADMIN@ENVIEPRO.BR",
            esperado: "admin@enviepro.br",
            erro:     false,
        },
        {
            nome:    "email inválido",
            entrada: "email-invalido",
            erro:    true,
        },
    }

    for _, caso := range casos {
        t.Run(caso.nome, func(t *testing.T) {
            // Executar a função real de validação.
            // Comparar erro e resultado esperado.
        })
    }
}
O exemplo ilustra o padrão de tabela de casos. A implementação deve utilizar os nomes e assinaturas reais das funções existentes.
Atenção: não duplicar a regra de validação dentro do teste. O teste precisa chamar a função de produção.
3.2. Geração e validação JWT
A autenticação merece uma suíte unitária própria.
O ideal é separar conceitualmente:
geração de claims;
assinatura do token;
validação criptográfica;
validação temporal;
validação dos dados do usuário.
A validação de usuário no SQLite pertence melhor aos testes de integração do middleware.
Casos obrigatórios
Caso
Resultado esperado
JWT HS256 válido
Aceito
Assinatura adulterada
Rejeitado
Segredo diferente
Rejeitado
alg=none
Rejeitado
Algoritmo diferente de HS256
Rejeitado
exp ausente
Rejeitado
exp expirado
Rejeitado
iat ausente
Rejeitado
iat futuro
Rejeitado conforme validação temporal
sub ausente
Rejeitado
sub inválido
Rejeitado
token_version ausente
Rejeitado
token_version diferente
Rejeitado
token_version igual
Aceito, se as demais condições forem válidas
Controle de tempo
Há um detalhe importante: se o código utiliza diretamente time.Now(), os testes temporais podem depender do relógio real.
Recomendo avaliar uma pequena abstração de relógio, por exemplo:
Go
type Clock interface {
    Now() time.Time
}
Ou uma função interna que receba o instante de referência.
Isso permite testar expiração e iat sem precisar aguardar oito horas nem manipular o relógio do sistema.
Não é obrigatório introduzir essa abstração imediatamente. Se a biblioteca JWT já permite validar os claims com um instante de referência, pode-se utilizar esse recurso nos testes.
Não recomendo diminuir a expiração de produção para facilitar os testes.
3.3. RequireRole
Os testes devem cobrir tanto autorização correta quanto configuração inválida.
Cenário
Resultado
Admin acessa rota administrativa
Permitir
Vendedor acessa rota administrativa
403
Consulta acessa rota administrativa
403
Vendedor acessa rota comercial permitida
Permitir
Consulta acessa rota de leitura
Permitir
Consulta tenta mutar cliente
403
Contexto sem papel
401
Contexto com papel inválido
401
Middleware configurado sem papéis
500
Middleware configurado com papel desconhecido
500
Os testes de RequireRole devem ser independentes do banco. É suficiente criar um contexto Gin, inserir o papel e executar o middleware.
A integração com a autenticação real será coberta posteriormente.
3.4. ResponderErro
O arquivo responder_test.go já existente deve ser tratado como base.
Verificar:
status HTTP correto;
Content-Type JSON;
estrutura { "erro": "..." };
mensagem não vazia;
ausência de detalhes internos de banco;
comportamento diante de erros conhecidos e desconhecidos.
Exemplo:
Go
func TestResponderErro(t *testing.T) {
    gin.SetMode(gin.TestMode)

    recorder := httptest.NewRecorder()
    ctx, _ := gin.CreateTestContext(recorder)

    // Chamar ResponderErro com um erro conhecido.

    if recorder.Code != http.StatusBadRequest {
        t.Fatalf("status inesperado: %d", recorder.Code)
    }

    if !strings.Contains(
        recorder.Body.String(),
        `"erro"`,
    ) {
        t.Fatal("resposta não contém campo erro")
    }
}
Ajustar o exemplo à assinatura real de ResponderErro.
3.5. Regras de cálculo
As regras de negócio não devem depender diretamente dos handlers HTTP.
Quando possível, extrair funções puras ou funções de serviço para:
agrupamento de oportunidades por etapa;
soma dos valores do funil;
resumo de vendas por período;
cálculo de vendas por cliente;
classificação de clientes sem contato há mais de 15 dias.
Regra dos 15 dias
Uma regra particularmente importante é testar a fronteira temporal.
Considere uma data de referência fixa:
Último contato
Resultado esperado
Há 14 dias
Não destacar
Há exatamente 15 dias
Não destacar, se a regra for estritamente maior que 15
Há 16 dias
Destacar
Data atual
Não destacar
Data futura
Não destacar
Data nula
Aplicar a política definida para ausência de contato
O ideal é que a comparação receba uma data de referência, em vez de chamar time.Now() internamente.
Também é necessário definir se o cálculo considera dias corridos ou períodos exatos de 24 horas. Para CRM, recomendo dias corridos, usando datas normalizadas e uma referência temporal explícita.
4. Testes de integração no Backend Go
4.1. Infraestrutura de testes
O backend deve conseguir montar o Gin e executar requisições sem iniciar o servidor real.
O padrão recomendado é:
Go
recorder := httptest.NewRecorder()

req := httptest.NewRequest(
    http.MethodGet,
    "/clientes",
    nil,
)

router.ServeHTTP(recorder, req)
Combinado com:
Go
router := configurarRotas(db)
Isso permite testar:
rotas;
middlewares;
autenticação;
autorização;
handlers;
SQLite;
respostas HTTP.
Não há necessidade de iniciar uma porta TCP ou utilizar localhost:8080.
Atenção à configuração de rotas
O cenário informa que existe configurarRotas(db). Antes de implementar a suíte, deve-se confirmar que essa função realmente concentra o registro de rotas e middlewares sem depender de inicialização de produção.
Se ela ainda não existir ou estiver acoplada a main(), vale considerar extraí-la em uma etapa própria. O objetivo é reutilizar exatamente a configuração real, não montar um router simplificado que deixe de testar os middlewares de produção.
4.2. SQLite em memória ou arquivo temporário?
As duas estratégias são válidas, mas possuem diferenças.
Estratégia
Vantagens
Cuidados
:memory:
Muito rápido, isolamento
Cada conexão pode receber um banco diferente
file:...mode=memory&cache=shared
Compartilhamento entre conexões
Exige cuidado com nome e ciclo de vida
t.TempDir()
Comportamento próximo ao ambiente real
Um pouco mais lento
Arquivo temporário por teste
Bom para migração e concorrência
Precisa garantir isolamento
Minha recomendação:
SQLite em memória para testes unitários de persistência e integração simples.
Arquivo temporário com t.TempDir() para migrações, transações, concorrência e testes que precisam simular reinicialização.
Um helper pode centralizar a abertura:
Go
func criarBancoTeste(t *testing.T) *sql.DB {
    t.Helper()

    caminho := filepath.Join(
        t.TempDir(),
        "teste.db",
    )

    db, err := sql.Open("sqlite", caminho)
    if err != nil {
        t.Fatal(err)
    }

    db.SetMaxOpenConns(1)
    db.SetMaxIdleConns(1)

    t.Cleanup(func() {
        db.Close()
    })

    return db
}
O driver registrado e a string de conexão precisam corresponder à configuração real do projeto.
Para testes com :memory:, lembre-se: abrir múltiplas conexões independentes pode resultar em bancos diferentes. O SetMaxOpenConns(1) evita boa parte desse problema em testes simples.
Se utilizar file::memory:?cache=shared, use um nome de banco exclusivo por teste quando necessário e mantenha pelo menos uma conexão ativa durante o teste.
4.3. Testar as migrações
A migração migrarPapelConsultaUsuarios merece testes próprios porque altera a estrutura da tabela.
O teste deve criar um banco com o schema antigo, antes da migração.
Sequência:
Criar banco temporário.
Criar tabela usuarios no formato legado.
Inserir usuários com papéis antigos.
Executar a migração.
Consultar a estrutura com PRAGMA table_info.
Verificar os dados.
Verificar o CHECK de papéis.
Tentar inserir um papel inválido.
Executar a migração novamente e confirmar idempotência.
Casos:
Cenário
Resultado esperado
Schema legado válido
Migração concluída
Dados existentes
Preservados
IDs existentes
Preservados
E-mails existentes
Preservados
Papel legado válido
Convertido conforme regra definida
Papel inválido
Tratado conforme política da migração
Migração executada novamente
Sem corrupção ou perda
Falha no meio da migração
Rollback sem schema parcialmente alterado
Cuidado especial: se houver tabelas com FK apontando para usuarios, é preciso testar também o comportamento dessas referências durante o rebuild da tabela.
A migração deve ser testada com as mesmas configurações de foreign keys utilizadas em produção.
4.4. Testar transações
As operações que alteram mais de uma tabela devem ser testadas em sucesso e falha.
Exemplos no EnviePro:
criação de cliente e registros dependentes, caso existam;
registro de interação e atualização de ultimo_contato;
atualização de usuário e token_version;
migrações que recriam tabelas.
O teste deve demonstrar que uma falha intermediária não deixa metade da operação persistida.
Exemplo conceitual:
Texto simples
Iniciar transação
    |
    v
Inserir interação
    |
    v
Atualizar último contato
    |
    v
Falha simulada
    |
    v
Rollback
    |
    v
Nenhuma das alterações permanece
Não basta testar que a função retorna erro. Também é preciso consultar o banco e confirmar que os dados não foram parcialmente gravados.
4.5. Matriz de integração HTTP
Os testes de integração devem cobrir as principais rotas.
Módulo
Operação
Sucesso esperado
Falhas importantes
Auth
Login
200
400, 401
Auth
/auth/me
200
401
Clientes
Listar
200
401, 403
Clientes
Consultar por ID
200
401, 403, 404
Clientes
Criar
201
400, 401, 403, 409
Clientes
Atualizar
200
400, 401, 403, 404, 409
Clientes
Excluir/inativar
200 ou 204 conforme contrato
401, 403, 404, 409
Usuários
Listar
200
401, 403
Usuários
Criar
201
400, 401, 403, 409
Usuários
Atualizar
200
400, 401, 403, 404, 409
Funil
Consultar
200
401, 403
Vendas
Resumo
200
401, 403
Os status devem refletir o contrato efetivo dos handlers. Não se deve alterar o comportamento da API somente para encaixar a tabela.
4.6. Concorrência básica
SQLite com SetMaxOpenConns(1) já serializa operações pela conexão do pool, mas isso não dispensa testes.
Sugestões:
duas requisições simultâneas de leitura;
duas criações de usuários com o mesmo e-mail;
duas atualizações do mesmo cliente;
operações simultâneas de leitura e escrita;
transações concorrentes.
Critérios:
não ocorrer panic;
não haver corrupção;
unicidade de e-mail ser preservada;
respostas serem coerentes;
erros de conflito serem traduzidos corretamente.
No caso do e-mail, a proteção principal deve ser a constraint UNIQUE no SQLite, não apenas uma consulta prévia na aplicação. Duas requisições podem passar simultaneamente por uma verificação de disponibilidade.
Se a aplicação traduz violação de unicidade para HTTP 409, isso deve ser testado.
Para evitar testes frágeis, não exija que toda requisição concorrente tenha sucesso. O resultado esperado deve considerar o contrato: por exemplo, uma criação 201 e outra 409.
5. Matriz obrigatória de autenticação e RBAC
Esta é a parte mais importante da suíte de integração.
5.1. Autenticação JWT
ID
Cenário
Resultado
AUTH-01
Login com credenciais válidas
200
AUTH-02
Login com senha incorreta
401
AUTH-03
Requisição sem Authorization
401
AUTH-04
Bearer ausente ou malformado
401
AUTH-05
JWT adulterado
401
AUTH-06
JWT com alg=none
401
AUTH-07
JWT assinado com segredo diferente
401
AUTH-08
JWT expirado
401
AUTH-09
JWT sem exp
401
AUTH-10
JWT sem iat
401
AUTH-11
JWT com sub inválido
401
AUTH-12
JWT com token_version ausente
401
AUTH-13
token_version desatualizado
401
AUTH-14
Usuário removido do banco
401
AUTH-15
Papel inválido no banco
401
AUTH-16
JWT válido e usuário existente
200
AUTH-17
JWT válido após mudança de segredo
401
AUTH-18
JWT válido após recriação do banco
401 ou resultado correspondente ao estado novo
Para o teste alg=none, não basta criar qualquer token com esse cabeçalho: é preciso gerar um JWT não assinado válido estruturalmente e comprovar que o middleware rejeita esse algoritmo.
Para o teste de usuário removido, emitir o token, remover o usuário e só então executar a requisição.
5.2. RBAC
Considerando a matriz de permissões definida para o produto:
admin: gestão de usuários e acesso comercial;
vendedor: acesso aos dados comerciais, sem gestão de usuários;
consulta: leitura comercial, sem mutações.
ID
Papel
Operação
Resultado
RBAC-01
Admin
Listar usuários
200
RBAC-02
Admin
Criar usuário
201
RBAC-03
Vendedor
Listar usuários
403
RBAC-04
Vendedor
Criar usuário
403
RBAC-05
Consulta
Listar usuários
403
RBAC-06
Consulta
Criar usuário
403
RBAC-07
Vendedor
Listar clientes
200
RBAC-08
Vendedor
Criar cliente
201
RBAC-09
Vendedor
Atualizar cliente
200
RBAC-10
Consulta
Listar clientes
200
RBAC-11
Consulta
Criar cliente
403
RBAC-12
Consulta
Atualizar cliente
403
RBAC-13
Consulta
Excluir/inativar cliente
403
RBAC-14
Vendedor
Consultar funil
200
RBAC-15
Consulta
Consultar funil
200
RBAC-16
Consulta
Consultar vendas
200
Atenção: as permissões comerciais de vendedor e consulta precisam ser aplicadas no backend, independentemente da interface.
O teste mais importante dessa matriz é o de tentativa direta de acesso à API, sem passar pela UI.
5.3. Testes de integridade dos usuários
Além da autorização, recomendo:
e-mail duplicado retorna 409;
e-mail é normalizado antes da persistência;
senha nunca aparece na resposta;
senha é armazenada com hash;
usuário não pode excluir a si próprio, se essa proteção for política do sistema;
último administrador não pode ser removido ou rebaixado se essa regra estiver vigente;
alteração de senha incrementa token_version;
alteração de papel aplica a política de revogação definida.
6. Testes de Frontend
6.1. Ferramentas recomendadas
Vitest
Testes unitários e execução rápida
Documentação oficial
React Testing Library
Testes de componentes pelo comportamento do usuário
Documentação oficial
Playwright
Testes E2E em navegador real
Documentação oficial
Mock Service Worker
Simulação de chamadas HTTP nos testes de frontend
Documentação oficial
A combinação recomendada:
Vitest + React Testing Library para testes unitários e de componentes.
jsdom para ambiente DOM.
MSW ou fetch mockado para simular respostas HTTP.
Playwright para E2E contra os servidores reais.
Para Next.js 16 + React 19, confirmar compatibilidade das versões instaladas antes de adicionar dependências. Não instalar tudo de uma vez sem verificar o package.json e o lockfile.
6.2. Testes de apiFetch
O apiFetch é uma peça central do frontend e merece testes isolados.
Cenário
Verificação
Token presente
Header Authorization: Bearer enviado
Token ausente
Requisição segue sem Bearer ou é bloqueada conforme contrato
Resposta 200
Dados retornados
Resposta 400
Erro de validação tratado
Resposta 401 autenticada
Dispara auth:unauthorized
Resposta 403
Dispara api:forbidden
Resposta 404
Mensagem apropriada
Resposta 409
Conflito tratado
Falha de rede
Não dispara logout
Requisição pública
401 não provoca logout global
Cache
Opções como no-store são preservadas
Um teste importante é garantir que um erro de rede, como indisponibilidade do backend, não seja confundido com sessão expirada.
6.3. Testes de AuthProvider
Testar o ciclo de vida da autenticação:
Inicializa com loading = true.
Lê token do sessionStorage.
Chama /auth/me.
Com 200, restaura o usuário.
Com 401, limpa a sessão.
Sem token, encerra a inicialização sem chamada autenticada.
Ao receber auth:unauthorized, executa logout.
Ao receber api:forbidden, não encerra automaticamente a sessão.
Evita múltiplas restaurações desnecessárias.
Não dispara requisições protegidas antes da conclusão do carregamento.
Um cenário particularmente importante é:
Texto simples
Renderizar AuthProvider
        |
        v
loading = true
        |
        v
Mockar /auth/me com resposta atrasada
        |
        v
Verificar que a tela protegida
não executa chamadas prematuras
        |
        v
Responder /auth/me com 200
        |
        v
Verificar que a tela é liberada
Esse teste ajuda a evitar o incidente de 401 intermitente durante a inicialização.
6.4. Testes de permissoes.ts
As permissões devem ser verificadas como regras de domínio, não somente pela presença de botões.
Casos:
Papel
Ação
Resultado
Admin
Criar cliente
Permitido
Admin
Gerir usuários
Permitido
Vendedor
Criar cliente
Permitido
Vendedor
Gerir usuários
Negado
Consulta
Visualizar clientes
Permitido
Consulta
Criar cliente
Negado
Consulta
Editar cliente
Negado
Consulta
Gerir usuários
Negado
É importante que os testes utilizem os mesmos identificadores de ações usados pela interface. Assim, uma mudança em permissoes.ts não passa despercebida.
6.5. Formulários de Clientes e Usuários
Testar os formulários pelo comportamento do usuário.
Clientes:
campos obrigatórios;
e-mail inválido;
status válido;
telefone opcional;
data inválida;
envio válido;
resposta 400;
resposta 409;
resposta 401;
resposta 403;
loading durante envio;
impedir duplo envio;
atualizar interface após sucesso.
Usuários:
nome obrigatório;
e-mail válido;
papel permitido;
senha conforme política;
e-mail duplicado;
bloqueio de ações para vendedor;
resposta de autorização negada.
Não é necessário testar cada classe CSS ou cada detalhe interno do componente. Priorize o que afeta o comportamento e a integridade dos dados.
7. Testes E2E com Playwright
O Playwright deve validar os fluxos mais importantes usando navegador real, frontend real e backend real.
Diferentemente dos testes unitários, aqui o objetivo não é simular o funcionamento da aplicação.
7.1. Ambiente E2E
Recomendo um ambiente separado:
Texto simples
Frontend: localhost:3000
Backend: localhost:8080
Banco: SQLite temporário
JWT_SECRET: segredo exclusivo de teste
Regras importantes:
Nunca utilizar o banco de desenvolvimento com dados reais.
Não utilizar contas pessoais ou credenciais de produção.
Criar os usuários de teste automaticamente.
Limpar o banco antes de cada execução.
Garantir que o backend utilize o banco temporário.
Não depender de dados inseridos manualmente.
Não compartilhar o mesmo banco entre execuções paralelas sem estratégia de isolamento.
O ideal é o Playwright iniciar os serviços por meio de webServer e aguardar que estejam prontos.
7.2. Fluxos E2E prioritários
Fluxo 1 — Login e proteção de rotas
Crítico
Acessar /login.
Tentar login com senha inválida.
Verificar mensagem de erro.
Fazer login com usuário válido.
Verificar redirecionamento para /crm.
Abrir /clientes.
Recarregar a página.
Confirmar restauração da sessão.
Fluxo 2 — RBAC
Crítico
Entrar como vendedor.
Verificar que o menu de usuários não aparece.
Tentar acessar /usuarios diretamente.
Verificar bloqueio na UI.
Tentar chamada administrativa diretamente na API.
Verificar resposta 403.
Repetir com usuário consulta, verificando leitura permitida e mutações bloqueadas.
Fluxo 3 — CRUD de Clientes
Crítico
Entrar como admin.
Abrir Clientes.
Criar cliente válido.
Verificar presença na listagem.
Editar o cadastro.
Verificar persistência.
Inativar o cliente.
Verificar o status atualizado.
Fluxo 4 — Expiração e revogação
Entrar com usuário de teste.
Revogar o token incrementando token_version.
Executar uma requisição protegida.
Verificar 401.
Verificar redirecionamento para /login.
Confirmar remoção do token.
Fluxo 5 — Concorrência de cadastro
Enviar duas criações com o mesmo e-mail.
Verificar que somente uma é persistida.
Verificar a resposta de conflito da outra.
7.3. Evitar E2E frágeis
Algumas recomendações:
Usar getByRole, getByLabel e getByTestId quando necessário.
Não depender de waitForTimeout() como sincronização principal.
Esperar por respostas HTTP relevantes.
Utilizar fixtures para autenticação e preparação de dados.
Não compartilhar estado de sessão entre testes sem intenção.
Capturar screenshots e traces em falhas.
Manter os testes independentes e reproduzíveis.
O Playwright não deve repetir todos os casos unitários. Deve validar os caminhos de maior risco.
8. Critérios mínimos de aceite na CI
A CI deve bloquear a integração de código que quebre as regras críticas.
8.1. Backend
Comandos mínimos:
Bash
cd backend
go test ./...
go test -race ./...
go vet ./...
go build ./...
go test -race é especialmente útil para detectar problemas de concorrência no código Go. Ele não substitui os testes de concorrência do SQLite.
A execução de go test -race pode ficar em uma etapa separada da CI, caso o custo de execução seja relevante.
8.2. Frontend
Comandos mínimos:
Bash
cd frontend
npm ci
npm run lint
npm run test
npm run build
O script npm run test deve ser adicionado quando a suíte Vitest estiver configurada.
Exemplo de scripts futuros:
JSON
{
  "scripts": {
    "lint": "eslint .",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "build": "next build"
  }
}
Esse é apenas um exemplo: preservar os scripts atuais e adaptar os comandos reais do package.json.
8.3. Pipeline recomendado
Para o início, não precisa criar uma infraestrutura sofisticada. Um pipeline com jobs independentes de backend e frontend, seguido de um job E2E, já é suficiente.
8.4. Critérios mínimos objetivos
Verificação
Critério de aceite
go test ./...
100% dos testes aprovados
go vet ./...
Sem problemas reportados
go build ./...
Compilação bem-sucedida
npm run lint
Sem erros
npm run test
Todos os testes aprovados
npm run build
Build bem-sucedido
Playwright
Todos os fluxos críticos aprovados
RBAC
Nenhuma operação não autorizada permitida
Autenticação
Nenhum token inválido aceito
Persistência
Nenhuma regressão de integridade
Sobre cobertura: não começaria exigindo 100% de cobertura de linhas. Uma meta inicial razoável é 70% de cobertura de código relevante, aumentando progressivamente. Para autenticação, autorização e regras de negócio, priorizaria 100% dos cenários críticos identificados, mesmo que a cobertura global ainda seja menor.
A cobertura deve ser medida e acompanhada, mas não usada isoladamente como indicador de qualidade.
9. Plano de implementação incremental
Considerando a arquitetura atual do EnviePro e a preferência por mudanças pequenas e auditáveis, eu dividiria a implantação em seis etapas.
Fase 1 — Auditoria da suíte existente
Primeira
Ler responder_test.go.
Ler rbac_test.go.
Ler integration_test.go.
Identificar cobertura duplicada e lacunas.
Verificar se os testes utilizam SQLite isolado.
Fase 2 — Consolidar helpers do backend
Criar helper de banco temporário.
Criar helper para montar router.
Criar helper para emitir JWT de teste.
Criar fixtures de usuários por papel.
Fase 3 — Cobertura crítica de backend
Validadores.
JWT.
RBAC.
Clientes e usuários.
Migrações e transações.
Cálculos de funil e vendas.
Fase 4 — Estruturar testes de frontend
Instalar e configurar Vitest.
Configurar React Testing Library.
Testar apiFetch.
Testar AuthProvider.
Testar permissoes.ts.
Testar formulários.
Fase 5 — Criar E2E
Configurar Playwright.
Criar ambiente de banco isolado.
Automatizar login.
Automatizar RBAC.
Automatizar CRUD de clientes.
Fase 6 — Integrar CI
Executar testes Go.
Executar lint e testes frontend.
Executar build.
Executar E2E.
Bloquear merge em falhas críticas.
10. Priorização: o que fazer primeiro?
Minha ordem de prioridade seria:
Prioridade
Entrega
Motivo
P0
Matriz de autenticação e RBAC
Protege acesso e dados
P0
Helpers de banco temporário e integração HTTP
Dá estabilidade à suíte
P0
Testes de apiFetch e AuthProvider
Protege o fluxo de sessão
P1
Testes de validação e CRUD
Evita regressões de cadastro
P1
Migrações e transações
Protege persistência
P1
E2E de login, RBAC e clientes
Valida integração real
P2
Concorrência e cálculos de relatórios
Aumenta confiabilidade
P2
Cobertura e otimização da CI
Sustentabilidade
Conclusão
O EnviePro já tem uma base importante: três arquivos de teste no backend e comandos de lint/build no frontend. A maior lacuna não é simplesmente a quantidade de testes, mas a ausência de uma estratégia consolidada que conecte as regras de negócio às verificações automatizadas.
Eu priorizaria três entregas:
Backend: fortalecer testes de JWT, RBAC e SQLite usando httptest e banco isolado.
Frontend: testar apiFetch, AuthProvider e permissoes.ts, especialmente o ciclo de restauração da sessão.
E2E: automatizar login, autorização e CRUD de clientes contra o backend real.
Com essa estrutura, cada camada verifica sua responsabilidade, e os testes E2E ficam reservados aos fluxos que realmente precisam comprovar a integração completa.
Próximo passo recomendado: fazer uma auditoria dos três arquivos de teste existentes e do package.json do frontend antes de instalar dependências ou criar novos testes. Assim, identificamos o que já está coberto e evitamos duplicações e alterações desnecessárias.
