Especificação Técnica — Interações com Cliente (EnviePro CRM)
1. Organização de camadas: de main monolítico a internal/ pragmático
O problema atual
plain


backend/
├── main.go          ← configuraRotas() com handlers + SQL inline
├── clientes.go      ← handlers extraídos, mas acumulando 5 responsabilidades
├── usuarios.go      ← idem
├── auth.go          ← middleware + JWT
├── validacao.go     ← regras de validação
├── responder.go     ← erros HTTP padronizados
├── models.go
└── seed.go

O código já começou a se extrair (handlers nomeados, registrarRotasUsuarios), mas cada handler ainda faz: parse HTTP → validação → regra de negócio → SQL → formatação de resposta. A evolução correta não é introduzir interfaces abstratas demais ou frameworks de DI — é mover código para pacotes internal/ por eixo de mudança.
Estrutura alvo (mesmo módulo, sem quebra de contrato)
plain


backend/
├── main.go                 ← boot, validação de env, abre DB, WAL, PRAGMAs, chama httpapi.NovoRouter
├── internal/
│   ├── domain/
│   │   ├── models.go       ← structs de domínio (movido de models.go)
│   │   └── erros.go        ← erros sentinela de domínio
│   ├── repository/
│   │   ├── db.go           ← Executor (TxOrDB), helpers de transação
│   │   ├── clientes.go     ← SQL de clientes
│   │   └── interacoes.go   ← SQL de interações
│   ├── service/
│   │   └── interacoes.go   ← caso de uso transacional
│   └── httpapi/
│       ├── router.go       ← configurarRotas (assinatura preservada via adapter)
│       ├── responder.go    ← mapeamento erro→HTTP
│       ├── middleware.go   ← request_id, panic recovery, auth (vindo de auth.go)
│       └── interacoes.go   ← handlers finos
└── *_test.go               ← na raiz, importando internal/ (mesmo módulo: OK)

Regras de migração sem quebrar testes
Mesmo módulo Go (go.mod na raiz de backend/): integration_test.go e rbac_test.go na raiz acessam internal/httpapi sem problema — pacotes internos só são inacessíveis de fora do módulo.
Preservar a superfície de rotas: manter exatamente os mesmos paths, métodos e shape de JSON. Os testes de integração batem nas rotas via httptest, não importa onde o handler mora.
Migração incremental, arquivo a arquivo:
Semana 1: criar internal/domain/erros.go + internal/httpapi/responder.go (mover responder.go atual quase intacto, só adicionando o mapeamento de sentinela). Nenhum comportamento muda.
Semana 2: extrair SQL de /funil, /oportunidades, /vendas para internal/repository/ — os handlers viram orquestradores de 5 linhas. Testes passam sem alteração.
Semana 3: novos endpoints de interações já nascem nas 3 camadas (padrão de referência).
Semana 4: refatorar clientes.go/usuarios.go para o mesmo padrão, um handler por vez, rodando a suíte a cada passo.
O critério de corte das camadas é a regra de dependência prática:
httpapi importa service e domain (nunca repository diretamente — recebe services construídos em main.go).
service importa domain e repository (via interfaces pequenas).
repository importa só database/sql + domain.
domain não importa nada do projeto.
Anti-padrão a evitar: interfaces genéricas do tipo type Repo interface { Create(ctx, x) error; Update(ctx, x) error; ... } definidas no mesmo pacote que a implementação "para testar". No EnviePro, os testes usam banco SQLite real (:memory: ou arquivo temporário), então a interface do repositório só precisa existir onde o service a consome — e só com os métodos que o service usa.
2. Contrato e fluxo do caso de uso
2.1 Modelo de domínio e tabela
sql


-- Migração (executada no boot, com controle de versão futuro)
CREATE TABLE IF NOT EXISTS interacoes_cliente (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id    INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
    tipo          TEXT    NOT NULL CHECK (tipo IN ('ligacao', 'email', 'reuniao', 'whatsapp')),
    descricao     TEXT    NOT NULL,
    data          TEXT    NOT NULL,               -- RFC3339; padrão: agora (server-side)
    criado_por    INTEGER NOT NULL REFERENCES usuarios(id),
    criado_em     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_interacoes_cliente ON interacoes_cliente(cliente_id, data DESC);

-- clientes já possui ultimo_contato TEXT

Decisão importante: a regra "(b) atualizar ultimo_contato quando aplicável" fica no service, não no trigger SQLite. Motivos: regra fica testável em Go, legível, e evita lógica oculta no banco. "Quando aplicável" = apenas se a data da interação for posterior ao ultimo_contato atual (interações retroativas não retrocedem o campo).
2.2 Structs de request/response
go


// internal/domain/models.go

type TipoInteracao string

const (
	InteracaoLigacao  TipoInteracao = "ligacao"
	InteracaoEmail    TipoInteracao = "email"
	InteracaoReuniao  TipoInteracao = "reuniao"
	InteracaoWhatsApp TipoInteracao = "whatsapp"
)

var tiposValidos = map[TipoInteracao]bool{ /* os 4 acima */ }

type Interacao struct {
	ID         int64         `json:"id"`
	ClienteID  int64         `json:"cliente_id"`
	Tipo       TipoInteracao `json:"tipo"`
	Descricao  string        `json:"descricao"`
	Data       time.Time     `json:"data"`
	CriadoPor  int64         `json:"criado_por"`
	CriadoEm   time.Time     `json:"criado_em"`
}

// CriarInteracaoRequest é o payload de POST. Não contém ClienteID:
// ele vem do path (:id), nunca do body — evita sobrescrita de vínculo.
type CriarInteracaoRequest struct {
	Tipo      TipoInteracao `json:"tipo"`
	Descricao string        `json:"descricao"`
	Data      *time.Time    `json:"data,omitempty"` // nil = agora
}

Por que Data *time.Time com omitempty em vez de string: parsing de data no handler vira time.Time direto via unmarshal do JSON (RFC3339), eliminando validação manual de formato. Nulo = servidor usa time.Now().UTC().
2.3 Interface de repositório compatível com *sql.DB e *sql.Tx
O truque idiomático: uma interface mínima que ambos satisfazem, sem abstração extra.
go


// internal/repository/db.go

// Executor é implementado por *sql.DB e *sql.Tx.
// É a única interface necessária no repositório.
type Executor interface {
	ExecContext(ctx context.Context, query string, args ...any) (sql.Result, error)
	QueryRowContext(ctx context.Context, query string, args ...any) *sql.Row
	QueryContext(ctx context.Context, query string, args ...any) (*sql.Rows, error)
}

// RunInTx executa fn dentro de uma transação, com rollback automático
// em caso de erro ou pânico, e commit somente no sucesso.
func RunInTx(ctx context.Context, db *sql.DB, fn func(tx Executor) error) error {
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("abrir transação: %w", err)
	}
	defer func() { _ = tx.Rollback() }() // no-op após commit; idempotente e seguro

	if err := fn(tx); err != nil {
		return err // rollback executa no defer
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("commit: %w", err)
	}
	return nil
}

Repositório recebendo Executor — nenhum método novo em *sql.DB/*sql.Tx, só composição:
go


// internal/repository/interacoes.go

type InteracoesRepo struct{}

func (InteracoesRepo) Inserir(ctx context.Context, ex Executor, in domain.Interacao) (int64, error) {
	res, err := ex.ExecContext(ctx,
		`INSERT INTO interacoes_cliente (cliente_id, tipo, descricao, data, criado_por)
		 VALUES (?, ?, ?, ?, ?)`,
		in.ClienteID, string(in.Tipo), in.Descricao,
		in.Data.Format(time.RFC3339), in.CriadoPor)
	if err != nil {
		return 0, err // wrap no service, onde há contexto semântico
	}
	return res.LastInsertId()
}

func (InteracoesRepo) ClienteExiste(ctx context.Context, ex Executor, id int64) (bool, error) {
	var um int
	err := ex.QueryRowContext(ctx, `SELECT 1 FROM clientes WHERE id = ?`, id).Scan(&um)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	return err == nil, err
}

func (InteracoesRepo) AtualizarUltimoContato(ctx context.Context, ex Executor, clienteID int64, data time.Time) error {
	// Atualiza só se mais recente — condicional atômica, sem read-then-write
	_, err := ex.ExecContext(ctx,
		`UPDATE clientes SET ultimo_contato = ?
		 WHERE id = ? AND (ultimo_contato IS NULL OR ultimo_contato < ?)`,
		data.Format(time.RFC3339), clienteID, data.Format(time.RFC3339))
	return err
}

Detalhe importante: em SQLite (mesmo com WAL), dentro de uma transação o UPDATE ... WHERE ultimo_contato < ? é atômico — não há race entre ler e escrever, pois a transação serializa a escrita. Nunca faça SELECT ultimo_contato → if → UPDATE fora da TX.
2.4 Service transacional
go


// internal/service/interacoes.go

type InteracoesService struct {
	Repos InteracoesRepo // valor, sem estado
	DB    *sql.DB
}

func (s InteracoesService) Registrar(ctx context.Context, clienteID int64, req domain.CriarInteracaoRequest, criadoPor int64) (domain.Interacao, error) {
	if !tiposValidos[req.Tipo] {
		return domain.Interacao{}, fmt.Errorf("%w: tipo inválido: %q", domain.ErrValidacao, req.Tipo)
	}
	if strings.TrimSpace(req.Descricao) == "" {
		return domain.Interacao{}, fmt.Errorf("%w: descrição é obrigatória", domain.ErrValidacao)
	}
	data := time.Now().UTC()
	if req.Data != nil {
		data = req.Data.UTC()
	}

	var interacao domain.Interacao
	err := repository.RunInTx(ctx, s.DB, func(tx repository.Executor) error {
		existe, err := s.Repos.ClienteExiste(ctx, tx, clienteID)
		if err != nil {
			return fmt.Errorf("verificar cliente: %w", domain.ErrInterno)
		}
		if !existe {
			return domain.ErrClienteNaoEncontrado
		}

		in := domain.Interacao{
			ClienteID: clienteID, Tipo: req.Tipo,
			Descricao: req.Descricao, Data: data, CriadoPor: criadoPor,
		}
		id, err := s.Repos.Inserir(ctx, tx, in)
		if err != nil {
			// FK violation (cliente removido entre check e insert) já é coberta
			// pelo PRAGMA foreign_keys; aqui mapeamos como conflito.
			return fmt.Errorf("inserir interação: %w", domain.ErrInterno)
		}
		in.ID = id
		interacao = in

		if err := s.Repos.AtualizarUltimoContato(ctx, tx, clienteID, data); err != nil {
			return fmt.Errorf("atualizar último contato: %w", domain.ErrInterno)
		}
		return nil
	})
	if err != nil {
		return domain.Interacao{}, err
	}
	return interacao, nil
}

Garantias do fluxo: (a) e (b) ou ambas acontecem, ou nenhuma — RunInTx faz rollback em qualquer erro, inclusive falha de commit. Contexto cancelado (cliente desistiu, timeout) propaga para BeginTx/ExecContext e aborta a TX via defer.
3. Erros idiomáticos: sentinela + mapeamento centralizado
go


// internal/domain/erros.go

var (
	ErrValidacao            = errors.New("dados inválidos")
	ErrClienteNaoEncontrado = errors.New("cliente não encontrado")
	ErrConflitoDados        = errors.New("conflito de dados")
	ErrNaoAutorizado        = errors.New("não autorizado")
	ErrInterno              = errors.New("erro interno")
)

Princípios:
Sentinelas em domain, nunca strings comparadas. O service envolve com %w (fmt.Errorf("verificar cliente: %w", ...)), preservando a cadeia para errors.Is.
Detalhe humano vai na mensagem; classificação vai no erro. fmt.Errorf("%w: tipo inválido %q", ErrValidacao, t) — o handler mapeia pela classe, a mensagem detalhada pode ir ao cliente (para 400) ou só ao log (para 500).
Erros SQLite nunca cruzam a fronteira HTTP. Todo err vindo de database/sql/modernc é convertido em sentinela + slog interno com request_id. O cliente recebe apenas mensagens controladas.
go


// internal/httpapi/responder.go

// CódigoHTTP resolve o status a partir da cadeia de erros.
// Uma única função, chamada por todos os handlers — elimina ifs repetitivos.
func CodigoHTTP(err error) (int, string) {
	switch {
	case errors.Is(err, domain.ErrValidacao):
		return http.StatusBadRequest, err.Error()
	case errors.Is(err, domain.ErrClienteNaoEncontrado):
		return http.StatusNotFound, "cliente não encontrado"
	case errors.Is(err, domain.ErrConflitoDados):
		return http.StatusConflict, err.Error()
	case errors.Is(err, domain.ErrNaoAutorizado):
		return http.StatusForbidden, "sem permissão para esta operação"
	case errors.Is(err, domain.ErrInterno):
		return http.StatusInternalServerError, "erro interno" // detalhe fica no log
	default:
		return http.StatusInternalServerError, "erro inesperado"
	}
}

func ResponderErro(c *gin.Context, err error) {
	status, msg := CodigoHTTP(err)
	slog.ErrorContext(c.Request.Context(), "requisição falhou",
		"request_id", RequestIDDe(c),
		"status", status,
		"erro_interno", err.Error(), // detalhe completo só no log
	)
	c.AbortWithStatusJSON(status, gin.H{"erro": msg})
}

Eliminando a repetição de if err != nil: um helper de orquestração por handler — parse → service → responder — deixa cada handler com exatamente três pontos de decisão:
go


// internal/httpapi/interacoes.go

func registrarInteracaoHandler(svc *service.InteracoesService) gin.HandlerFunc {
	return func(c *gin.Context) {
		clienteID, err := strconv.ParseInt(c.Param("id"), 10, 64)
		if err != nil || clienteID <= 0 {
			ResponderErro(c, fmt.Errorf("%w: id de cliente inválido", domain.ErrValidacao))
			return
		}
		var req domain.CriarInteracaoRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			ResponderErro(c, fmt.Errorf("%w: %v", domain.ErrValidacao, err))
			return
		}
		// usuário autenticado injetado pelo middleware Auth no contexto
		uid := UsuarioDe(c)

		interacao, err := svc.Registrar(c.Request.Context(), clienteID, req, uid)
		if err != nil {
			ResponderErro(c, err) // mapeamento centralizado
			return
		}
		c.JSON(http.StatusCreated, interacao)
	}
}

Onde ErrConflitoDados (409) se encaixa hoje: em usuarios.go, o e-mail duplicado vem como erro do INSERT. Em vez de checar antes (SELECT → race) ou fazer string-match no erro SQLite, o padrão é: tenta o insert; no error, verifica a constraint violada. Com modernc.org/sqlite, inspecione via errors.As no erro estendido:
go


var sqlErr *sqlite.Error // modernc.org/sqlite
if errors.As(err, &sqlErr) && sqlErr.Code() == sqlite3.SQLITE_CONSTRAINT_UNIQUE {
	return fmt.Errorf("%w: e-mail já cadastrado", domain.ErrConflitoDados)
}

(se a versão do modernc expuser Error() com constraint failed: UNIQUE... — praticamente, manter um helper ehConstraintUnica(err) encapsulado no repositório, testado uma vez contra o driver real). O handler nunca vê erro SQLite — só ErrConflitoDados.
4. Observabilidade, sql.ErrNoRows, FK e testes
4.1 request_id e contexto
Middleware no httpapi, propagando via contexto — não via parâmetro extra:
go


func RequestIDMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		rid := c.GetHeader("X-Request-ID")
		if rid == "" {
			rid = uuid.NewString()[:8] // ou rand hex; sem dependência pesada
		}
		c.Set("request_id", rid)
		c.Header("X-Request-ID", rid)
		c.Request = c.Request.WithContext(
			context.WithValue(c.Request.Context(), ctxKeyRequestID, rid))
		c.Next()
	}
}

Uso: slog.ErrorContext(c.Request.Context(), "msg", "request_id", rid) ou um slog.Handler customizado que injeta o request_id automaticamente em todo log da request — assim o service/repository logam sem conhecer Gin. O c.Request.Context() é o veículo: é o mesmo contexto que chega ao BeginTx, então cancelamento de request aborta a transação naturalmente.
Log estruturado seguro (sem PII):
go


slog.InfoContext(ctx, "interação registrada",
	"request_id", rid,
	"interacao_id", in.ID,
	"cliente_id", clienteID, // ID é correlacionável, não é PII
	"tipo", string(in.Tipo),
	"criado_por", uid,
	"duracao_ms", time.Since(inicio).Milliseconds(),
)
// PROIBIDO: in.Descricao, e-mail, telefone, req branco.
// Se descricao for útil para debug, logar hash truncado ou tamanho:
// "desc_len", len(in.Descricao)

4.2 sql.ErrNoRows — regra única
QueryRow(...).Scan() retorna sql.ErrNoRows quando não há linha. Padrão do projeto:
Repositório: converte ErrNoRows em (false, nil) (como em ClienteExiste acima) ou em sentinela de domínio (ErrClienteNaoEncontrado). O sql.ErrNoRows nunca sobe para service/handler.
Handler: nunca compara com sql.ErrNoRows — só com sentinelas de domínio.
Exceção legítima: queries QueryContext (listas) não geram ErrNoRows — verificar só err != nil.
4.3 PRAGMA foreign_keys = ON — obrigatório e no lugar certo
modernc.org/sqlite não ativa FK por padrão (comportamento herdado do SQLite). E ativar por connection string é insuficiente com pool: pragmas são por-conexão. Solução idiomática com database/sql:
go


// main.go
db, err := sql.Open("sqlite", "./crm.db")
// ...
db.SetMaxOpenConns(8) // + WAL, conforme análise anterior
conn, err := db.Conn(ctx)
_, err = conn.ExecContext(ctx, "PRAGMA journal_mode=WAL")
_, err = conn.ExecContext(ctx, "PRAGMA foreign_keys = ON")
_, err = conn.ExecContext(ctx, "PRAGMA busy_timeout = 5000")
conn.Close() // pragmas persistem no arquivo de banco (WAL) e...

⚠️ Ressalva real: PRAGMA foreign_keys é por-conexão no SQLite. Com MaxOpenConns > 1, o pragma deve ser aplicado a cada conexão — o correto é configurar via DSN do modernc:
go


db, err := sql.Open("sqlite", "file:./crm.db?_pragma=foreign_keys(1)&_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)")

O driver modernc.org/sqlite suporta _pragma na DSN — essa é a forma robusta (vale como correção à prática antiga de db.Exec("PRAGMA..."), que só valia para a conexão do momento).
Com FK ativa, o INSERT em interacoes_cliente com cliente_id inexistente falha com SQLITE_CONSTRAINT_FOREIGNKEY — uma segunda rede de proteção além do ClienteExiste (que protege contra mensagem confusa, a FK protege contra race).
4.4 Esboço enxuto completo (handler → service → erro)
go


// ---------- cmd/boot (main.go, trecho) ----------
func main() {
	// ... validação JWT_SECRET, env ...
	db, err := sql.Open("sqlite",
		"file:./crm.db?_pragma=foreign_keys(1)&_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)")
	if err != nil { log.Fatal(err) }
	db.SetMaxOpenConns(8)
	defer db.Close()

	repos := repository.Todos{}            // valor agregando repos sem estado
	svcInteracoes := service.InteracoesService{Repos: repos.Interacoes, DB: db}

	r := gin.New()
	r.Use(httpapi.RequestIDMiddleware(), gin.Recovery())
	aut := r.Group("/", Auth(db))          // middleware existente
	aut.POST("/clientes/:id/interacoes", httpapi.RegistrarInteracaoHandler(svcInteracoes))
	aut.GET ("/clientes/:id/interacoes", httpapi.ListarInteracoesHandler(svcInteracoes))
	// ... rotas existentes preservadas ...
	r.Run(":8080")
}

4.5 Testes
Unitário de service (rápido, sem HTTP):
go


func TestRegistrar_AtualizaUltimoContatoApenasSeMaisRecente(t *testing.T) {
	db := abrirTestDB(t) // :memory: com pragmas na DSN + schema + seed mínimo
	svc := service.InteracoesService{Repos: repository.InteracoesRepo{}, DB: db}

	antiga := time.Now().Add(-48 * time.Hour).UTC()
	nova := time.Now().UTC()

	// seed: cliente com ultimo_contato = "agora"
	_, err := svc.Registrar(ctx, 1, domain.CriarInteracaoRequest{
		Tipo: "email", Descricao: "follow-up", Data: &antiga}, 1)
	require.NoError(t, err)

	var ultimo string
	require.NoError(t, db.QueryRow(`SELECT ultimo_contato FROM clientes WHERE id=1`).Scan(&ultimo))
	assert.NotEqual(t, antiga.Format(time.RFC3339), ultimo) // NÃO retrocede

	// interação futura atualiza
	_, err = svc.Registrar(ctx, 1, domain.CriarInteracaoRequest{
		Tipo: "ligacao", Descricao: "proposta", Data: &nova}, 1)
	require.NoError(t, err)
	require.NoError(t, db.QueryRow(`SELECT ultimo_contato FROM clientes WHERE id=1`).Scan(&ultimo))
	assert.Equal(t, nova.Format(time.RFC3339), ultimo)

	// cliente inexistente → ErrClienteNaoEncontrado, nada gravado
	_, err = svc.Registrar(ctx, 9999, domain.CriarInteracaoRequest{
		Tipo: "email", Descricao: "x"}, 1)
	assert.ErrorIs(t, err, domain.ErrClienteNaoEncontrado)

	// atomicidade: forçar falha no 2º statement via cliente excluído
	// dentro da TX → interação também não persiste
}

De integração (compõe com integration_test.go/rbac_test.go existentes): bater em POST /clientes/1/interacoes com e sem token (401), com papel consulta (403 — lembrete: RequireRole deve proteger escrita), body inválido (400), :id inexistente (404), e conferir atomicidade: cliente com FK removido → 409/500 controlado, sem stack trace do SQLite no body (assert.NotContains(body, "SQLITE_"), assert.NotContains(body, "constraint")).
De erro→HTTP (tabela, uma função):
go


func TestCodigoHTTP(t *testing.T) {
	casos := map[error]int{
		domain.ErrValidacao:            400,
		domain.ErrClienteNaoEncontrado: 404,
		domain.ErrConflitoDados:        409,
		domain.ErrNaoAutorizado:        403,
		domain.ErrInterno:              500,
		fmt.Errorf("wrap: %w", domain.ErrConflitoDados): 409, // errors.Is atravessa wraps
		errors.New("surpresa"):                          500,
	}
	for err, want := range casos {
		got, _ := CodigoHTTP(err)
		assert.Equal(t, want, got, "erro: %v", err)
	}
}

Resumo executivo
Camadas: internal/{domain,repository,service,httpapi}, migradas incrementalmente com rotas e JSON preservados — testes existentes não quebram; os novos endpoints já nascem no padrão-alvo.
Caso de uso: Executor (interface satisfeita por *sql.DB/*sql.Tx) + RunInTx com defer tx.Rollback() garantem atomicidade de INSERT interacoes_cliente + UPDATE clientes.ultimo_contato (condicional ultimo_contato < ?, sem read-then-write).
Erros: sentinelas de domínio com %w + errors.Is, mapeamento único CodigoHTTP, e erros SQLite convertidos na borda do repositório — cliente nunca vê SQLITE_*, stack trace ou PII.
Operação: request_id via contexto (c.Request.Context() propaga até a TX), FK ativada pela DSN (_pragma=foreign_keys(1)), WAL + busy_timeout, sql.ErrNoRows convertido no repositório, e testes de tabela para o mapeamento de status.
