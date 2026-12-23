Especificação técnica — Registro de Interações e Atualização Automática do Último Contato
Projeto: EnviePro CRM
Módulo: Backend
Stack: Go 1.27.4 · Gin · database/sql · modernc.org/sqlite
Tipo de evolução: Refatoração incremental + nova funcionalidade
Estratégia: Monólito modular, preservando compatibilidade com a API existente.
1. Diagnóstico técnico e diretriz arquitetural
A demanda envolve duas evoluções relacionadas, mas que devem ser implementadas separadamente:
Introduzir uma separação progressiva entre HTTP, regras de negócio e persistência.
Implementar o registro de interações com atualização atômica do último contato do cliente.
A recomendação é não tentar reorganizar todo o backend antes de implementar a funcionalidade.
O caminho mais seguro é introduzir as camadas necessárias para o módulo de interações e, posteriormente, migrar os módulos existentes (clientes, usuarios, funil, oportunidades e vendas) gradualmente.
Isso evita uma refatoração ampla, reduz regressões e preserva os contratos existentes.
1.1. Princípios que devem orientar a implementação
Preservar Gin e database/sql.
Não introduzir ORM.
Não introduzir um framework de injeção de dependências.
Não criar interfaces desnecessárias.
Manter SQLite como banco atual.
Preservar os endpoints e respostas existentes.
Centralizar o mapeamento de erros HTTP.
Utilizar transações para operações que modificam múltiplas tabelas.
Propagar context.Context até o banco.
Não registrar PII ou payloads em logs.
Não alterar testes existentes sem necessidade.
Decisão importante: a interface de repositório deve pertencer à camada de serviço ou ao módulo de aplicação, e não ser criada apenas para abstrair cada chamada SQL.
2. Organização de camadas recomendada
2.1. Estrutura atual e estrutura desejada
Atualmente, os arquivos estão concentrados no pacote main.
Uma evolução incremental pode adotar a seguinte organização:
Texto simples
backend/
├── main.go
├── auth.go
├── clientes.go
├── usuarios.go
├── validacao.go
├── responder.go
├── models.go
├── seed.go
│
├── handlers/
│   └── interacoes.go
│
├── services/
│   └── interacoes.go
│
├── repositories/
│   └── interacoes.go
│
├── domain/
│   └── errors.go
│
└── integration_test.go
    rbac_test.go
Essa estrutura é conceitual. Os arquivos existentes não precisam ser movidos imediatamente.
Há uma particularidade importante do Go: arquivos de um mesmo diretório e pacote são compilados conjuntamente. Portanto, não é possível simplesmente criar subdiretórios e manter acesso direto a funções e tipos não exportados do pacote main.
A migração precisa considerar os limites de visibilidade dos pacotes.
2.2. Responsabilidades de cada camada
Camada
Responsabilidade
Não deve fazer
Handler
HTTP, parsing, status e resposta
Executar SQL
Service
Regras de negócio e transações
Conhecer Gin
Repository
SQL e persistência
Retornar respostas HTTP
Domain
Tipos e erros de negócio
Depender de Gin ou SQLite
Main
Inicialização e composição
Concentrar regras comerciais
Handler
Responsável por interpretar:
Go
c.Param("id")
c.ShouldBindJSON(&request)
c.Request.Context()
Depois delega o processamento ao serviço.
Service
Responsável por:
Verificar as regras de negócio.
Garantir que o cliente exista.
Iniciar a transação.
Inserir a interação.
Atualizar ultimo_contato.
Confirmar ou desfazer a transação.
Não deve conhecer gin.Context.
Repository
Responsável por:
Executar consultas SQL.
Inserir interações.
Consultar interações.
Atualizar o último contato.
Traduzir erros do SQLite em erros conhecidos da aplicação, quando necessário.
Domain
Define os erros e tipos compartilhados entre as camadas.
Main
Continua sendo responsável pela composição:
Abrir banco.
Configurar Gin.
Criar dependências.
Registrar middlewares.
Registrar rotas.
2.3. Compatibilidade com integration_test.go e rbac_test.go
Esse ponto merece atenção especial.
Se os testes existentes utilizam:
Go
package main
e acessam diretamente funções como:
Go
configurarRotas(db)
listarClientesHandler(db)
a remoção ou mudança dessas funções pode quebrar a compilação dos testes.
A recomendação é preservar os pontos de entrada atuais.
Por exemplo:
Go
func configurarRotas(db *sql.DB) *gin.Engine {
    // Mantém a composição atual.
    // Novos serviços são construídos aqui.
    // Rotas antigas continuam registradas.
    // Novas rotas são adicionadas.
}
O novo módulo pode ser conectado internamente sem modificar a assinatura da função.
Também é possível manter wrappers temporários:
Go
func listarClientesHandler(db *sql.DB) gin.HandlerFunc {
    service := criarServicoClientes(db)

    return listarClientesHandlerComService(service)
}
Assim, o código legado continua utilizável enquanto a implementação interna evolui.
Regra de compatibilidade: preservar assinaturas, rotas, métodos HTTP, middlewares e formatos de resposta existentes, salvo quando uma mudança for explicitamente aprovada.
3. Contrato e fluxo do caso de uso
3.1. Endpoints propostos
A funcionalidade terá dois endpoints:
Método
Endpoint
Finalidade
POST
/clientes/:id/interacoes
Registrar interação
GET
/clientes/:id/interacoes
Consultar histórico
Ambos devem utilizar Auth(db).
A autorização deve seguir a política já definida para acesso aos clientes, sem criar uma regra paralela de autenticação.
POST — registrar interação
Exemplo de requisição:
HTTP
POST /clientes/12/interacoes
Authorization: Bearer <token>
Content-Type: application/json
JSON
{
  "tipo": "ligacao",
  "descricao": "Contato para acompanhamento da proposta",
  "ocorrido_em": "2026-12-14T15:30:00-03:00"
}
Tipos permitidos:
ligacao
email
reuniao
whatsapp
Proponho os seguintes campos:
Campo
Tipo
Obrigatório
Regra
tipo
string
Sim
Enumeração permitida
descricao
string
Não
Texto opcional com limite definido
ocorrido_em
string
Sim
Data/hora RFC3339
A data da ocorrência deve ser fornecida explicitamente. Isso permite registrar interações retroativas sem confundir o momento da ocorrência com o momento em que o registro foi inserido.
O servidor também deve gerar criado_em, representando o momento efetivo do registro.
Não recomendo permitir que o cliente informe livremente criado_em.
POST — resposta de sucesso
201 Created
JSON
{
  "id": 35,
  "cliente_id": 12,
  "tipo": "ligacao",
  "descricao": "Contato para acompanhamento da proposta",
  "ocorrido_em": "2026-12-14T18:30:00Z",
  "criado_em": "2026-12-15T02:00:00Z"
}
Os horários acima são ilustrativos.
GET — consultar histórico
HTTP
GET /clientes/12/interacoes
Authorization: Bearer <token>
Resposta sugerida:
JSON
{
  "interacoes": [
    {
      "id": 35,
      "cliente_id": 12,
      "tipo": "ligacao",
      "descricao": "Contato para acompanhamento da proposta",
      "ocorrido_em": "2026-12-14T18:30:00Z",
      "criado_em": "2026-12-15T02:00:00Z"
    }
  ]
}
Ordenação recomendada: ocorrido_em DESC, com id DESC como critério secundário.
Para o primeiro MVP, a consulta pode retornar todo o histórico do cliente. Paginação deve ser introduzida quando o volume justificar.
3.2. Structs em Go
Arquivo conceitual: interacoes.go.
Go
type CriarInteracaoRequest struct {
    Tipo       string `json:"tipo"`
    Descricao  string `json:"descricao"`
    OcorridoEm string `json:"ocorrido_em"`
}

type InteracaoResponse struct {
    ID         int64  `json:"id"`
    ClienteID  int64  `json:"cliente_id"`
    Tipo       string `json:"tipo"`
    Descricao  string `json:"descricao"`
    OcorridoEm string `json:"ocorrido_em"`
    CriadoEm   string `json:"criado_em"`
}

type ListarInteracoesResponse struct {
    Interacoes []InteracaoResponse `json:"interacoes"`
}
Modelo interno:
Go
type InteracaoCliente struct {
    ID         int64
    ClienteID  int64
    Tipo       string
    Descricao  string
    OcorridoEm time.Time
    CriadoEm   time.Time
}
É importante separar o modelo interno do contrato HTTP.
O modelo pode utilizar time.Time, enquanto a resposta serializa datas em RFC3339.
Também recomendo manter a validação do tipo em uma função própria:
Go
func validarTipoInteracao(tipo string) error {
    switch tipo {
    case "ligacao", "email", "reuniao", "whatsapp":
        return nil
    default:
        return ErrValidacao
    }
}
A descrição deve possuir limite de tamanho e ser tratada como dado não confiável.
4. Modelagem SQLite e atomicidade
4.1. Nova tabela
Sugestão de estrutura:
SQL
CREATE TABLE IF NOT EXISTS interacoes_cliente (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL,
    tipo TEXT NOT NULL,
    descricao TEXT,
    ocorrido_em TEXT NOT NULL,
    criado_em TEXT NOT NULL,

    FOREIGN KEY (cliente_id)
        REFERENCES clientes(id)
);
Índice recomendado:
SQL
CREATE INDEX IF NOT EXISTS
idx_interacoes_cliente_ocorrido
ON interacoes_cliente (
    cliente_id,
    ocorrido_em DESC,
    id DESC
);
O índice atende diretamente ao padrão de consulta do histórico.
Observação sobre integridade referencial
O SQLite não garante a ativação de chaves estrangeiras automaticamente em todas as conexões.
É necessário garantir:
SQL
PRAGMA foreign_keys = ON;
Entretanto, existe uma particularidade importante no projeto: o backend utiliza database/sql com pool de conexões.
Executar PRAGMA foreign_keys = ON apenas uma vez por meio de db.Exec não garante que todas as conexões futuras estejam configuradas.
A ativação deve ser feita por conexão, utilizando uma configuração apropriada do driver modernc.org/sqlite ou uma estratégia de inicialização que garanta a configuração de todas as conexões.
Como alternativa, o DSN do SQLite pode ser configurado com os parâmetros de conexão suportados pela versão instalada do driver.
É necessário confirmar a compatibilidade exata antes de implementar.
4.2. Regra de atualização do último contato
O campo clientes.ultimo_contato deve receber a data mais recente entre:
O valor já registrado no cliente.
A data da nova interação.
Em termos lógicos:
Isso é fundamental porque uma interação retroativa não pode fazer o último contato regredir.
Exemplo:
Interação
Data
Existente
15/12/2026
Nova interação
12/12/2026
Resultado
15/12/2026
Outro exemplo:
Interação
Data
Existente
12/12/2026
Nova interação
15/12/2026
Resultado
15/12/2026
A comparação precisa considerar datas normalizadas em UTC ou outro formato cronologicamente comparável.
Importante: se o campo ultimo_contato atualmente utiliza DD/MM/YYYY ou outro formato textual, será necessário normalizar a representação antes de utilizar comparações lexicográficas.
4.3. Fluxo transacional obrigatório
POST /clientes/:id/interacoes
Validar entrada e cliente
BEGIN TRANSACTION
INSERT interacoes_cliente
UPDATE clientes.ultimo_contato
Somente quando a ocorrência for mais recente
COMMIT
Operação confirmada
Falha em qualquer operação → ROLLBACK
Nenhuma alteração parcial deve permanecer
A atomicidade é indispensável.
Não se deve inserir a interação e atualizar o cliente em duas operações independentes.
Caso a inserção funcione e a atualização falhe, o banco ficaria inconsistente.
4.4. SQL para atualização condicional
Considerando que ultimo_contato armazena uma data normalizada em formato ISO:
SQL
UPDATE clientes
SET ultimo_contato = ?
WHERE id = ?
  AND (
      ultimo_contato IS NULL
      OR ultimo_contato < ?
  );
Parâmetros:
Data da interação.
ID do cliente.
Data da interação.
Essa instrução evita a regressão do último contato.
Se a coluna possuir um formato diferente, a comparação deverá ser adaptada.
5. Interfaces de repositório compatíveis com database/sql
Um ponto importante é não criar uma implementação separada para banco e transação.
*sql.DB e *sql.Tx disponibilizam operações compatíveis de execução e consulta.
Podemos definir uma interface pequena:
Go
type DBTX interface {
    ExecContext(
        context.Context,
        string,
        ...any,
    ) (sql.Result, error)

    QueryContext(
        context.Context,
        string,
        ...any,
    ) (*sql.Rows, error)

    QueryRowContext(
        context.Context,
        string,
        ...any,
    ) *sql.Row
}
Essa interface permite que o repositório execute operações tanto em uma conexão normal quanto dentro de uma transação.
5.1. Interface do repositório
Go
type InteracaoRepository interface {
    ClienteExiste(
        ctx context.Context,
        q DBTX,
        clienteID int64,
    ) error

    Criar(
        ctx context.Context,
        q DBTX,
        interacao InteracaoCliente,
    ) (int64, error)

    AtualizarUltimoContato(
        ctx context.Context,
        q DBTX,
        clienteID int64,
        ocorridoEm time.Time,
    ) error

    Listar(
        ctx context.Context,
        q DBTX,
        clienteID int64,
    ) ([]InteracaoCliente, error)
}
A interface recebe DBTX, permitindo reutilização da mesma implementação em diferentes contextos.
O repositório concreto pode ser:
Go
type interacaoRepositorySQL struct{}

func NovoInteracaoRepository() InteracaoRepository {
    return &interacaoRepositorySQL{}
}
Não há necessidade de guardar *sql.DB dentro do repositório se todas as operações recebem explicitamente o executor SQL.
Isso facilita a utilização da transação.
5.2. Implementação do repositório
Go
func (r *interacaoRepositorySQL) ClienteExiste(
    ctx context.Context,
    q DBTX,
    clienteID int64,
) error {

    var id int64

    err := q.QueryRowContext(
        ctx,
        `SELECT id FROM clientes WHERE id = ?`,
        clienteID,
    ).Scan(&id)

    if errors.Is(err, sql.ErrNoRows) {
        return ErrClienteNaoEncontrado
    }

    if err != nil {
        return fmt.Errorf("consultar cliente: %w", err)
    }

    return nil
}
Inserção:
Go
func (r *interacaoRepositorySQL) Criar(
    ctx context.Context,
    q DBTX,
    i InteracaoCliente,
) (int64, error) {

    result, err := q.ExecContext(
        ctx,
        `INSERT INTO interacoes_cliente
        (cliente_id, tipo, descricao, ocorrido_em, criado_em)
        VALUES (?, ?, ?, ?, ?)`,
        i.ClienteID,
        i.Tipo,
        i.Descricao,
        i.OcorridoEm.UTC().Format(time.RFC3339Nano),
        i.CriadoEm.UTC().Format(time.RFC3339Nano),
    )

    if err != nil {
        return 0, fmt.Errorf("inserir interação: %w", err)
    }

    id, err := result.LastInsertId()
    if err != nil {
        return 0, fmt.Errorf("obter id da interação: %w", err)
    }

    return id, nil
}
Atualização:
Go
func (r *interacaoRepositorySQL) AtualizarUltimoContato(
    ctx context.Context,
    q DBTX,
    clienteID int64,
    ocorridoEm time.Time,
) error {

    data := ocorridoEm.UTC().Format(time.RFC3339Nano)

    _, err := q.ExecContext(
        ctx,
        `UPDATE clientes
         SET ultimo_contato = ?
         WHERE id = ?
           AND (
               ultimo_contato IS NULL
               OR ultimo_contato < ?
           )`,
        data,
        clienteID,
        data,
    )

    if err != nil {
        return fmt.Errorf("atualizar último contato: %w", err)
    }

    return nil
}
A consulta e a atualização devem utilizar a mesma transação no caso de uso de criação.
6. Serviço transacional
O serviço é o responsável pela atomicidade.
Ele conhece *sql.DB, porque precisa iniciar uma transação, mas não conhece Gin.
6.1. Estrutura do serviço
Go
type InteracaoService struct {
    db   *sql.DB
    repo InteracaoRepository
}

func NovoInteracaoService(
    db *sql.DB,
    repo InteracaoRepository,
) *InteracaoService {

    return &InteracaoService{
        db:   db,
        repo: repo,
    }
}
6.2. Implementação da transação
Go
func (s *InteracaoService) Registrar(
    ctx context.Context,
    clienteID int64,
    req CriarInteracaoRequest,
) (InteracaoCliente, error) {

    if clienteID <= 0 {
        return InteracaoCliente{}, ErrValidacao
    }

    if err := validarTipoInteracao(req.Tipo); err != nil {
        return InteracaoCliente{}, err
    }

    ocorridoEm, err := time.Parse(
        time.RFC3339,
        req.OcorridoEm,
    )

    if err != nil {
        return InteracaoCliente{}, ErrValidacao
    }

    tx, err := s.db.BeginTx(ctx, nil)
    if err != nil {
        return InteracaoCliente{}, fmt.Errorf(
            "iniciar transação: %w",
            err,
        )
    }

    defer tx.Rollback()

    if err := s.repo.ClienteExiste(
        ctx,
        tx,
        clienteID,
    ); err != nil {
        return InteracaoCliente{}, err
    }

    agora := time.Now().UTC()

    interacao := InteracaoCliente{
        ClienteID:  clienteID,
        Tipo:       req.Tipo,
        Descricao:  req.Descricao,
        OcorridoEm: ocorridoEm.UTC(),
        CriadoEm:   agora,
    }

    id, err := s.repo.Criar(ctx, tx, interacao)
    if err != nil {
        return InteracaoCliente{}, err
    }

    interacao.ID = id

    err = s.repo.AtualizarUltimoContato(
        ctx,
        tx,
        clienteID,
        ocorridoEm,
    )

    if err != nil {
        return InteracaoCliente{}, err
    }

    if err := tx.Commit(); err != nil {
        return InteracaoCliente{}, fmt.Errorf(
            "confirmar transação: %w",
            err,
        )
    }

    return interacao, nil
}
Observações importantes
BeginTx recebe o contexto da requisição.
defer tx.Rollback() garante a tentativa de desfazer operações não confirmadas.
A inserção e a atualização utilizam o mesmo tx.
Commit confirma ambas as operações.
Se qualquer etapa falhar, o serviço retorna erro e a transação é desfeita.
O Rollback executado depois de um Commit bem-sucedido retorna sql.ErrTxDone, que pode ser ignorado nesse padrão.
Uma melhoria adicional: validar a descrição, normalizar o tipo e validar o tamanho do conteúdo antes de abrir a transação. Assim, a conexão fica ocupada pelo menor tempo possível.
7. Tratamento idiomático de erros em Go
A centralização dos erros é especialmente importante porque os handlers atuais misturam regras de negócio, SQL e respostas HTTP.
A proposta é utilizar erros sentinela e errors.Is / errors.As.
7.1. Erros sentinela de domínio
Arquivo: domain/errors.go (ou inicialmente erros.go, no pacote main).
Go
var (
    ErrClienteNaoEncontrado = errors.New(
        "cliente não encontrado",
    )

    ErrConflitoDados = errors.New(
        "conflito de dados",
    )

    ErrValidacao = errors.New(
        "dados inválidos",
    )

    ErrNaoAutorizado = errors.New(
        "operação não permitida",
    )
)
Esses erros representam situações conhecidas pela aplicação.
Não devem conter mensagens do SQLite ou informações sensíveis.
Erros com detalhes de validação
Para diferenciar campos inválidos, podemos utilizar um tipo próprio:
Go
type ErroValidacao struct {
    Campo    string
    Mensagem string
}

func (e *ErroValidacao) Error() string {
    return e.Mensagem
}

func (e *ErroValidacao) Is(target error) bool {
    return target == ErrValidacao
}
Exemplo:
Go
return &ErroValidacao{
    Campo:    "tipo",
    Mensagem: "tipo de interação inválido",
}
Assim, podemos utilizar:
Go
errors.Is(err, ErrValidacao)
e também:
Go
var erroValidacao *ErroValidacao

if errors.As(err, &erroValidacao) {
    // Recupera o campo e a mensagem.
}
7.2. Mapeamento centralizado de erros HTTP
O ResponderErro deve ser o único responsável por transformar erros da aplicação em respostas HTTP.
Mapeamento recomendado:
Erro
HTTP
Mensagem pública
ErrValidacao
400
Dados inválidos
ErrClienteNaoEncontrado
404
Cliente não encontrado
ErrConflitoDados
409
Registro em conflito
ErrNaoAutorizado
403
Operação não permitida
Erro desconhecido
500
Erro interno do servidor
Uma observação: erros de autenticação continuam tendo tratamento específico de HTTP 401 no middleware Auth(db). Não devem ser confundidos com erros de autorização 403.
Exemplo de ResponderErro
Adaptar os nomes e a assinatura ao responder.go existente:
Go
func ResponderErro(c *gin.Context, err error) {
    var status int
    var mensagem string

    switch {
    case errors.Is(err, ErrValidacao):
        status = http.StatusBadRequest
        mensagem = "Dados inválidos"

        var detalhe *ErroValidacao
        if errors.As(err, &detalhe) {
            mensagem = detalhe.Mensagem
        }

    case errors.Is(err, ErrClienteNaoEncontrado):
        status = http.StatusNotFound
        mensagem = "Cliente não encontrado"

    case errors.Is(err, ErrConflitoDados):
        status = http.StatusConflict
        mensagem = "Registro em conflito"

    case errors.Is(err, ErrNaoAutorizado):
        status = http.StatusForbidden
        mensagem = "Operação não permitida"

    default:
        status = http.StatusInternalServerError
        mensagem = "Erro interno do servidor"
    }

    c.JSON(status, gin.H{
        "erro": mensagem,
    })
}
O importante é que o default nunca utilize:
Go
err.Error()
como mensagem pública.
Isso evita exposição de:
SQL executado.
Nome de tabelas.
Caminhos internos.
Mensagens do SQLite.
Detalhes da implementação.
7.3. Tratamento de conflitos SQLite
O caso de e-mail duplicado em usuarios.go é um exemplo de conflito que deve ser tratado na camada de persistência.
O mesmo princípio vale para futuras constraints da tabela de interações.
O repositório deve reconhecer erros de constraint do SQLite e convertê-los para erros da aplicação.
Exemplo conceitual:
Go
if err != nil {
    if ehViolacaoUnicidade(err) {
        return ErrConflitoDados
    }

    return fmt.Errorf("executar operação SQL: %w", err)
}
ehViolacaoUnicidade representa uma função adaptadora a ser implementada conforme a API de erros da versão efetivamente utilizada de modernc.org/sqlite.
Não recomendo identificar conflitos apenas procurando palavras como "UNIQUE constraint failed" em err.Error(). Isso é frágil e dependente de mensagens do driver.
Para a nova tabela, a restrição de chave estrangeira também merece tratamento específico.
Uma interação associada a um cliente inexistente deve resultar em 404, não em 500.
A verificação explícita de existência no serviço já cobre o fluxo normal. A constraint continua sendo uma segunda proteção de integridade.
8. Handler HTTP
O handler não deve conhecer SQL nem iniciar transações.
Ele deve:
Interpretar o ID.
Interpretar o JSON.
Recuperar o contexto.
Chamar o serviço.
Delegar erros ao ResponderErro.
Retornar a resposta.
8.1. Estrutura
Go
type InteracaoHandler struct {
    service *InteracaoService
}

func NovoInteracaoHandler(
    service *InteracaoService,
) *InteracaoHandler {
    return &InteracaoHandler{
        service: service,
    }
}
8.2. Implementação do POST
Go
func (h *InteracaoHandler) Registrar(c *gin.Context) {
    clienteID, err := strconv.ParseInt(
        c.Param("id"),
        10,
        64,
    )

    if err != nil || clienteID <= 0 {
        ResponderErro(c, ErrValidacao)
        return
    }

    var req CriarInteracaoRequest

    if err := c.ShouldBindJSON(&req); err != nil {
        ResponderErro(c, ErrValidacao)
        return
    }

    ctx := c.Request.Context()

    interacao, err := h.service.Registrar(
        ctx,
        clienteID,
        req,
    )

    if err != nil {
        ResponderErro(c, err)
        return
    }

    c.JSON(
        http.StatusCreated,
        interacao,
    )
}
A validação estrutural do JSON deve ser complementada pela validação de domínio no serviço.
Para evitar payloads excessivamente grandes, recomendo também estabelecer um limite de tamanho de requisição.
8.3. Implementação do GET
O GET pode utilizar o mesmo serviço e repositório, sem transação explícita de escrita.
Fluxo:
Texto simples
Handler
   |
   | clienteID + context
   v
Service.Listar
   |
   | verificar cliente
   v
Repository.Listar
   |
   | SELECT ... ORDER BY ocorrido_em DESC
   v
SQLite
O serviço deve verificar se o cliente existe antes de consultar o histórico.
Isso diferencia corretamente:
Cliente inexistente: 404.
Cliente existente sem interações: 200 com lista vazia.
Essa distinção é importante para o contrato da API.
9. Registro de logs estruturados e request_id
A nova funcionalidade precisa gerar logs úteis para diagnóstico sem expor informações pessoais.
Recomendo utilizar o pacote padrão log/slog, disponível na biblioteca padrão do Go.
9.1. Middleware de request_id
O identificador deve ser criado ou validado no início da requisição.
Exemplo:
Go
func RequestIDMiddleware() gin.HandlerFunc {
    return func(c *gin.Context) {
        requestID := uuid.NewString()

        ctx := context.WithValue(
            c.Request.Context(),
            requestIDKey{},
            requestID,
        )

        c.Request = c.Request.WithContext(ctx)

        c.Header("X-Request-ID", requestID)

        c.Next()
    }
}

type requestIDKey struct{}
O exemplo utiliza UUID e pressupõe uma dependência apropriada ou uma implementação baseada na biblioteca padrão.
Caso já exista middleware de diagnóstico no projeto, o ideal é incorporar a geração do identificador nele, evitando duplicação.
Se aceitar um X-Request-ID enviado pelo cliente, o valor deve ser validado e limitado em tamanho. Não deve ser aceito indiscriminadamente.
9.2. Log estruturado seguro
Exemplo:
Go
logger.InfoContext(
    ctx,
    "interacao_cliente_registrada",
    slog.String("request_id", requestID),
    slog.Int64("cliente_id", clienteID),
    slog.Int64("interacao_id", interacao.ID),
    slog.String("tipo", interacao.Tipo),
)
O log não deve conter:
E-mail.
Telefone.
Descrição da interação.
Payload JSON.
Token JWT.
Senha.
Dados pessoais do cliente.
A ideia é registrar o evento operacional, não o conteúdo comercial da interação.
Eventos recomendados
Evento
Nível
interacao_cliente_registrada
INFO
interacao_cliente_consultada
INFO ou DEBUG
interacao_cliente_validacao_falhou
WARN
interacao_cliente_nao_encontrada
WARN
interacao_cliente_falha_banco
ERROR
Não é necessário registrar cada leitura individual em produção se isso gerar excesso de volume.
Também recomendo incluir o request_id nos logs de erros internos do ResponderErro, para permitir correlação entre a resposta 500 e o evento registrado no servidor.
10. Testes e critérios de aceitação
A implementação deve ser acompanhada de testes de serviço, integração e autorização.
Não basta verificar que o endpoint retorna 201.
É necessário garantir que a transação e a atualização automática estejam corretas.
10.1. Testes do serviço
Cenário
Resultado esperado
Cliente existente e interação válida
Interação registrada
Cliente inexistente
ErrClienteNaoEncontrado
Tipo inválido
ErrValidacao
Data inválida
ErrValidacao
Descrição acima do limite
ErrValidacao
Falha na inserção
Rollback
Falha na atualização do cliente
Rollback da interação
Commit bem-sucedido
Ambas as alterações persistidas
Interação retroativa
Último contato preservado
Interação mais recente
Último contato atualizado
O teste de falha na atualização é particularmente importante.
Ele deve comprovar que a interação não permanece gravada quando a segunda operação falha.
10.2. Testes dos endpoints
Endpoint
Cenário
HTTP esperado
POST
Interação válida
201
POST
JSON inválido
400
POST
Tipo inválido
400
POST
Cliente inexistente
404
GET
Cliente existente com histórico
200
GET
Cliente existente sem histórico
200
GET
Cliente inexistente
404
POST/GET
Sem JWT
401
POST/GET
Usuário sem autorização
403, quando aplicável
10.3. Compatibilidade com testes existentes
Os testes integration_test.go e rbac_test.go devem continuar passando sem necessidade de alterar seus contratos.
Antes da implementação, é importante identificar:
Como o banco de testes é criado.
Como configurarRotas(db) é chamado.
Como os middlewares são registrados.
Se os testes dependem de assinaturas específicas de handlers.
Se existe seed executado durante os testes.
A nova tabela precisa ser criada também no ambiente de testes.
Os testes de integração devem utilizar banco isolado, preferencialmente em memória ou arquivo temporário, conforme a estratégia já utilizada pelo projeto.
11. Plano de implementação incremental
Minha recomendação é dividir a implementação em pequenas entregas, evitando misturar a refatoração de todos os módulos com a nova funcionalidade.
Etapa 1 — Preparação
Sem alteração de contrato
Definir erros sentinela.
Revisar o ResponderErro.
Identificar a estratégia atual de migrações.
Verificar o middleware de diagnóstico e request ID.
Etapa 2 — Persistência
Criar tabela interacoes_cliente.
Criar índice do histórico.
Garantir foreign_keys = ON em cada conexão.
Implementar repositório.
Etapa 3 — Serviço
Criar structs de domínio.
Implementar validações.
Implementar transação atômica.
Implementar atualização condicional de ultimo_contato.
Etapa 4 — HTTP
Criar handlers.
Registrar POST e GET.
Aplicar Auth(db).
Preservar o padrão de autorização existente.
Etapa 5 — Qualidade
Testar atomicidade.
Testar erros HTTP.
Testar request ID.
Executar os testes de integração e RBAC existentes.
11.1. Critérios de aceite da funcionalidade
A implementação estará concluída quando:
POST /clientes/:id/interacoes estiver funcional.
GET /clientes/:id/interacoes estiver funcional.
Os quatro tipos de interação forem aceitos.
Tipos inválidos forem rejeitados.
Clientes inexistentes retornarem 404.
O registro da interação e a atualização de ultimo_contato forem atômicos.
Interações antigas não fizerem o último contato regredir.
Erros internos do SQLite não forem expostos.
Erros de domínio forem mapeados centralmente.
Logs incluírem request_id.
Logs não incluírem PII ou payload bruto.
Chaves estrangeiras estiverem habilitadas.
integration_test.go continuar funcionando.
rbac_test.go continuar funcionando.
12. Parecer final de engenharia
A funcionalidade de interações é uma boa oportunidade para estabelecer o primeiro módulo com separação efetiva entre handler, service e repository.
Minha recomendação é utilizar essa implementação como referência arquitetural para os próximos módulos, sem obrigar a migração imediata de clientes.go, usuarios.go e main.go.
Há três decisões técnicas que considero fundamentais:
1. Atomicidade no serviço, não no handler.
O handler deve apenas receber a requisição e devolver a resposta. A garantia de consistência entre interacoes_cliente e clientes.ultimo_contato pertence ao caso de uso.
2. Erros de domínio independentes de HTTP e SQLite.
O serviço deve conhecer ErrClienteNaoEncontrado, não 404. O repositório deve conhecer sql.ErrNoRows, não a estrutura de resposta do Gin.
3. Evolução incremental, sem reescrita.
O novo módulo pode estabelecer o padrão arquitetural que será adotado gradualmente pelo restante do backend.
Decisão técnica recomendada
Handler → Service → Repository
Gin permanece na camada HTTP.
database/sql permanece na persistência.
*sql.Tx controla a atomicidade.
errors.Is e errors.As controlam os erros.
slog controla os logs estruturados.
SQLite permanece como banco de dados.
Sem ORM, sem microsserviços e sem abstrações desnecessárias.
Próximo passo: realizar uma auditoria pontual dos arquivos reais main.go, clientes.go, usuarios.go, responder.go, models.go, seed.go, integration_test.go e rbac_test.go antes de escrever código. Isso permitirá confirmar assinaturas, convenções de erros, estrutura do banco e estratégia de testes, evitando propor alterações incompatíveis com a implementação existente.
