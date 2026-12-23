Interações de cliente: análise e especificação técnica (EnviePro backend)

Premissas (confirme contra o código)


ResponderErro(c *gin.Context, status int, msg string) escreve o JSON padrão de erro. Se a assinatura for outra, ajuste só o TratarErros.

RequireRole(papeis ...string) é variádico, e Auth(db) expõe o ID do usuário no contexto (uso usuarioAtualID(c), a adaptar).

ultimo_contato é TEXT em formato ISO ordenável (YYYY-MM-DD). Confira com SELECT ultimo_contato FROM clientes LIMIT 3 e ajuste layoutUltimoContato.

Os testes chamam configurarRotas(db) e criam o schema pela mesma função de migração que o main.



1. Organização de camadas (sem big-bang)

Princípio: fatia vertical por funcionalidade, não camadas horizontais para o sistema todo. A feature nova nasce em internal/, e o código antigo migra só quando for tocado.

backend/
  main.go              // composição: abre DB (DSN com PRAGMAs), migra, configurarRotas(db)
  auth.go clientes.go usuarios.go ...   // inalterados por ora
  interacoes_http.go   // DTOs + handlers + registrarRotasInteracoes  (usa gin, ResponderErro)
  erros_http.go        // mapearErro + middleware TratarErros
  requestid.go         // middleware RequestID
  internal/
    apperr/            // sentinelas, ValidationError, FromSQLite
    obs/               // logger com request_id no context.Context
    interacoes/        // model.go, repository.go, service.go  (sem gin)

Regras práticas:


A assinatura configurarRotas(db *sql.DB) não muda. O serviço é criado dentro dela, então integration_test.go e rbac_test.go continuam compilando. Em rbac_test.go, basta adicionar as linhas da nova matriz (consulta lê e não escreve).

O handler fica em main porque depende de ResponderErro, RequireRole e do contexto de auth. Um subpacote não pode importar main, então a regra de negócio e o SQL vão para internal/interacoes, que não conhece Gin.

Service só onde há regra ou transação (interações, criação de usuário). As leituras puras de /funil, /vendas/resumo e /vendas podem ir direto de handler para repositório, sem uma camada de serviço vazia.

Sem interface de repositório até existir um segundo consumidor. Os testes usam SQLite real em t.TempDir(), que é rápido e testa as constraints de verdade.

Ordem de migração do legado: clientes.go, depois usuarios.go (reaproveitando FromSQLite no lugar do match de string “UNIQUE constraint failed”), depois as queries de relatório.

Cuidado com o PRAGMA foreign_keys: ligar no DSN muda o comportamento de DELETE em clientes que tenham filhos (oportunidades/vendas). O que antes passava pode virar erro de FK. O tradutor abaixo mapeia isso para 409, mas rode a suíte inteira antes de ligar.


DSN (em main.go), aplicando os PRAGMAs em toda conexão aberta (um db.Exec("PRAGMA ...") avulso vale só para uma conexão):

go
db, err := sql.Open("sqlite", "file:./crm.db?_pragma=foreign_keys(1)&_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)")
db.SetMaxOpenConns(1)

Schema (junto das migrações existentes, idempotente):

sql
CREATE TABLE IF NOT EXISTS interacoes_cliente (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente_id  INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  usuario_id  INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  tipo        TEXT NOT NULL CHECK (tipo IN ('ligacao','email','reuniao','whatsapp')),
  ocorrida_em TEXT NOT NULL,   -- UTC, layout fixo (ordenável)
  resumo      TEXT NOT NULL DEFAULT '',
  criado_em   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_interacoes_cliente_data
  ON interacoes_cliente (cliente_id, ocorrida_em DESC, id DESC);

Duas armadilhas de dados:


Timestamps como texto precisam de layout fixo. time.RFC3339Nano remove zeros à direita, e a ordenação lexicográfica quebra. Use "2006-01-02T15:04:05.000Z" sempre em UTC.

ultimo_contato deve usar a data no fuso do negócio, não UTC. Uma ligação às 23h30 em Belo Horizonte já é o dia seguinte em UTC, e isso distorceria o indicador “sem contato há mais de 15 dias”. Use America/Sao_Paulo, com fallback para time.FixedZone("BRT", -3*3600) (sem horário de verão desde 2019).



2. Contrato e caso de uso

internal/apperr: sentinelas, validação e tradução de erros do SQLite

go
package apperr

import (
	"errors"
	"fmt"
	"sort"
	"strings"

	"modernc.org/sqlite"
	sqlite3 "modernc.org/sqlite/lib"
)

var (
	ErrValidacao            = errors.New("dados inválidos")
	ErrNaoEncontrado        = errors.New("recurso não encontrado")
	ErrClienteNaoEncontrado = fmt.Errorf("cliente: %w", ErrNaoEncontrado)
	ErrConflitoDados        = errors.New("conflito de dados")
	ErrReferenciaInvalida   = errors.New("referência inválida")
	ErrAcessoNegado         = errors.New("acesso negado")
)

// ValidationError carrega mensagens seguras (escritas por nós, nunca do driver).
type ValidationError struct{ Campos map[string]string }

func (e *ValidationError) Error() string {
	ks := make([]string, 0, len(e.Campos))
	for k := range e.Campos {
		ks = append(ks, k)
	}
	sort.Strings(ks)
	partes := make([]string, 0, len(ks))
	for _, k := range ks {
		partes = append(partes, k+": "+e.Campos[k])
	}
	return strings.Join(partes, "; ")
}
func (e *ValidationError) Is(alvo error) bool { return alvo == ErrValidacao }

// Validacao devolve `error` (e não *ValidationError) para evitar o nil-em-interface.
func Validacao(campo, motivo string) error {
	return &ValidationError{Campos: map[string]string{campo: motivo}}
}

type Validador struct{ campos map[string]string }

func (v *Validador) Add(campo, motivo string) {
	if v.campos == nil {
		v.campos = map[string]string{}
	}
	if _, ok := v.campos[campo]; !ok {
		v.campos[campo] = motivo
	}
}
func (v *Validador) Err() error {
	if len(v.campos) == 0 {
		return nil
	}
	return &ValidationError{Campos: v.campos}
}

// FromSQLite classifica erros do driver em sentinelas de domínio, preservando
// o erro original via %w (para log interno, nunca para a resposta HTTP).
func FromSQLite(err error) error {
	var se *sqlite.Error
	if err == nil || !errors.As(err, &se) {
		return err
	}
	switch se.Code() { // código estendido
	case sqlite3.SQLITE_CONSTRAINT_UNIQUE, sqlite3.SQLITE_CONSTRAINT_PRIMARYKEY:
		return fmt.Errorf("%w: %w", ErrConflitoDados, err)
	case sqlite3.SQLITE_CONSTRAINT_FOREIGNKEY:
		return fmt.Errorf("%w: %w", ErrReferenciaInvalida, err)
	case sqlite3.SQLITE_CONSTRAINT_CHECK, sqlite3.SQLITE_CONSTRAINT_NOTNULL:
		return fmt.Errorf("%w: %w", ErrValidacao, err)
	}
	return err
}

Adicione um teste que fixe o comportamento do Code() estendido na versão do modernc que você usa. Se ele devolver o código primário, o switch precisa comparar Code() & 0xff.

internal/interacoes: modelo, repositório e serviço

go
// model.go
package interacoes

import "time"

type Tipo string

const (
	Ligacao  Tipo = "ligacao"
	Email    Tipo = "email"
	Reuniao  Tipo = "reuniao"
	WhatsApp Tipo = "whatsapp"
)

func (t Tipo) Valido() bool {
	switch t {
	case Ligacao, Email, Reuniao, WhatsApp:
		return true
	}
	return false
}

type Interacao struct {
	ID         int64
	ClienteID  int64
	UsuarioID  *int64
	Tipo       Tipo
	OcorridaEm time.Time
	Resumo     string
	CriadoEm   time.Time
}

type RegistrarInput struct {
	ClienteID  int64
	UsuarioID  int64      // 0 = desconhecido (grava NULL)
	Tipo       Tipo
	OcorridaEm *time.Time // nil = agora
	Resumo     string
}

type Resultado struct {
	Interacao               Interacao
	UltimoContatoAtualizado bool
}

go
// repository.go
package interacoes

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"enviepro/backend/internal/apperr" // ajuste ao module path do go.mod
)

const (
	layoutTS             = "2006-01-02T15:04:05.000Z" // sempre em UTC
	layoutUltimoContato  = "2006-01-02"               // ajuste ao formato existente
)

// DBTX é satisfeita por *sql.DB e *sql.Tx: o repositório não decide sobre transação.
type DBTX interface {
	ExecContext(ctx context.Context, query string, args ...any) (sql.Result, error)
	QueryContext(ctx context.Context, query string, args ...any) (*sql.Rows, error)
	QueryRowContext(ctx context.Context, query string, args ...any) *sql.Row
}

var (
	_ DBTX = (*sql.DB)(nil)
	_ DBTX = (*sql.Tx)(nil)
)

type Repositorio struct{} // sem estado

func (Repositorio) ClienteExiste(ctx context.Context, q DBTX, id int64) (bool, error) {
	var um int
	err := q.QueryRowContext(ctx, `SELECT 1 FROM clientes WHERE id = ?`, id).Scan(&um)
	switch {
	case errors.Is(err, sql.ErrNoRows): // "não achou" não é erro técnico
		return false, nil
	case err != nil:
		return false, fmt.Errorf("consultar cliente: %w", err)
	}
	return true, nil
}

func (Repositorio) Inserir(ctx context.Context, q DBTX, i *Interacao) error {
	var uid any
	if i.UsuarioID != nil {
		uid = *i.UsuarioID
	}
	res, err := q.ExecContext(ctx, `
		INSERT INTO interacoes_cliente (cliente_id, usuario_id, tipo, ocorrida_em, resumo, criado_em)
		VALUES (?, ?, ?, ?, ?, ?)`,
		i.ClienteID, uid, string(i.Tipo),
		i.OcorridaEm.UTC().Format(layoutTS), i.Resumo, i.CriadoEm.UTC().Format(layoutTS))
	if err != nil {
		return fmt.Errorf("inserir interação: %w", apperr.FromSQLite(err))
	}
	i.ID, err = res.LastInsertId()
	return err
}

// Só avança no tempo: interação retroativa não regride ultimo_contato.
func (Repositorio) AtualizarUltimoContato(ctx context.Context, q DBTX, clienteID int64, quando time.Time) (bool, error) {
	v := quando.Format(layoutUltimoContato) // `quando` já no fuso do negócio
	res, err := q.ExecContext(ctx, `
		UPDATE clientes SET ultimo_contato = ?
		WHERE id = ? AND (ultimo_contato IS NULL OR ultimo_contato = '' OR ultimo_contato < ?)`,
		v, clienteID, v)
	if err != nil {
		return false, fmt.Errorf("atualizar ultimo_contato: %w", apperr.FromSQLite(err))
	}
	n, err := res.RowsAffected()
	return n > 0, err
}

func (Repositorio) Listar(ctx context.Context, q DBTX, clienteID int64, limite, offset int) ([]Interacao, error) {
	rows, err := q.QueryContext(ctx, `
		SELECT id, cliente_id, usuario_id, tipo, ocorrida_em, resumo, criado_em
		FROM interacoes_cliente WHERE cliente_id = ?
		ORDER BY ocorrida_em DESC, id DESC LIMIT ? OFFSET ?`, clienteID, limite, offset)
	if err != nil {
		return nil, fmt.Errorf("listar interações: %w", err)
	}
	defer rows.Close()

	out := make([]Interacao, 0, limite)
	for rows.Next() {
		var i Interacao
		var uid sql.NullInt64
		var tipo, oc, cr string
		if err := rows.Scan(&i.ID, &i.ClienteID, &uid, &tipo, &oc, &i.Resumo, &cr); err != nil {
			return nil, fmt.Errorf("scan interação: %w", err)
		}
		if uid.Valid {
			i.UsuarioID = &uid.Int64
		}
		i.Tipo = Tipo(tipo)
		if i.OcorridaEm, err = time.Parse(layoutTS, oc); err != nil {
			return nil, fmt.Errorf("ocorrida_em inválida: %w", err)
		}
		if i.CriadoEm, err = time.Parse(layoutTS, cr); err != nil {
			return nil, fmt.Errorf("criado_em inválido: %w", err)
		}
		out = append(out, i)
	}
	return out, rows.Err()
}

go
// service.go
package interacoes

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"
	"unicode/utf8"

	"enviepro/backend/internal/apperr"
	"enviepro/backend/internal/obs"
)

const (
	maxResumo     = 2000
	toleranciaFut = 5 * time.Minute
)

type Servico struct {
	db    *sql.DB
	repo  Repositorio
	loc   *time.Location
	agora func() time.Time // injetável em teste
}

func NewServico(db *sql.DB, loc *time.Location) *Servico {
	return &Servico{db: db, loc: loc, agora: time.Now}
}

func validar(in RegistrarInput, ocorrida, agora time.Time) error {
	var v apperr.Validador
	if in.ClienteID <= 0 {
		v.Add("id", "inválido")
	}
	if !in.Tipo.Valido() {
		v.Add("tipo", "use ligacao, email, reuniao ou whatsapp")
	}
	if ocorrida.After(agora.Add(toleranciaFut)) {
		v.Add("ocorrida_em", "não pode estar no futuro")
	}
	if utf8.RuneCountInString(in.Resumo) > maxResumo {
		v.Add("resumo", fmt.Sprintf("máximo de %d caracteres", maxResumo))
	}
	return v.Err()
}

func (s *Servico) Registrar(ctx context.Context, in RegistrarInput) (Resultado, error) {
	agora := s.agora().UTC()
	ocorrida := agora
	if in.OcorridaEm != nil {
		ocorrida = in.OcorridaEm.UTC()
	}
	if err := validar(in, ocorrida, agora); err != nil {
		return Resultado{}, err
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return Resultado{}, fmt.Errorf("iniciar transação: %w", err)
	}
	defer tx.Rollback() //nolint:errcheck // no-op após Commit (devolve sql.ErrTxDone)

	// ATENÇÃO: com SetMaxOpenConns(1), TUDO daqui até o Commit usa `tx`.
	// Chamar s.db aqui dentro bloquearia esperando a conexão que a tx segura (deadlock).
	existe, err := s.repo.ClienteExiste(ctx, tx, in.ClienteID)
	if err != nil {
		return Resultado{}, err
	}
	if !existe {
		return Resultado{}, apperr.ErrClienteNaoEncontrado
	}

	i := Interacao{ClienteID: in.ClienteID, Tipo: in.Tipo, OcorridaEm: ocorrida, Resumo: in.Resumo, CriadoEm: agora}
	if in.UsuarioID > 0 {
		i.UsuarioID = &in.UsuarioID
	}
	if err := s.repo.Inserir(ctx, tx, &i); err != nil {
		// Rede de segurança: o SELECT acima dá o 404 limpo; a FK cobre corridas.
		if errors.Is(err, apperr.ErrReferenciaInvalida) {
			err = fmt.Errorf("%w: %w", apperr.ErrClienteNaoEncontrado, err)
		}
		return Resultado{}, err
	}
	atualizou, err := s.repo.AtualizarUltimoContato(ctx, tx, in.ClienteID, ocorrida.In(s.loc))
	if err != nil {
		return Resultado{}, err
	}
	if err := tx.Commit(); err != nil {
		return Resultado{}, fmt.Errorf("commit: %w", apperr.FromSQLite(err))
	}

	// Log só depois do commit; apenas IDs, enum e tamanho. Nada de resumo/payload.
	obs.L(ctx).Info("interacao registrada",
		"cliente_id", i.ClienteID, "interacao_id", i.ID, "tipo", string(i.Tipo),
		"ultimo_contato_atualizado", atualizou, "resumo_len", len(i.Resumo))
	return Resultado{Interacao: i, UltimoContatoAtualizado: atualizou}, nil
}

func (s *Servico) Listar(ctx context.Context, clienteID int64, limite, offset int) ([]Interacao, error) {
	if limite <= 0 || limite > 200 {
		limite = 50
	}
	if offset < 0 {
		offset = 0
	}
	existe, err := s.repo.ClienteExiste(ctx, s.db, clienteID) // fecha antes da próxima query
	if err != nil {
		return nil, err
	}
	if !existe {
		return nil, apperr.ErrClienteNaoEncontrado
	}
	return s.repo.Listar(ctx, s.db, clienteID, limite, offset)
}

Notas de concorrência:


O UPDATE ... WHERE ultimo_contato < ? condicional já é seguro contra corrida e não precisa de SELECT ... FOR UPDATE.

RowsAffected == 0 não é erro: significa “interação mais antiga que o último contato”.

Com SetMaxOpenConns(1) as transações já são serializadas. Se você separar pools de leitura e escrita no futuro, use _txlock=immediate no DSN do pool de escrita. Um BEGIN deferido que lê e depois escreve pode falhar com SQLITE_BUSY ao tentar promover o lock.


Handler HTTP (interacoes_http.go, em main)

go
type registrarInteracaoRequest struct {
	Tipo       string     `json:"tipo"`
	OcorridaEm *time.Time `json:"ocorrida_em"` // RFC 3339; opcional
	Resumo     string     `json:"resumo"`
}

type interacaoResponse struct {
	ID         int64     `json:"id"`
	ClienteID  int64     `json:"cliente_id"`
	UsuarioID  *int64    `json:"usuario_id,omitempty"`
	Tipo       string    `json:"tipo"`
	OcorridaEm time.Time `json:"ocorrida_em"`
	Resumo     string    `json:"resumo"`
	CriadoEm   time.Time `json:"criado_em"`
}

type registrarInteracaoResponse struct {
	Interacao               interacaoResponse `json:"interacao"`
	UltimoContatoAtualizado bool              `json:"ultimo_contato_atualizado"`
}

func registrarRotasInteracoes(r gin.IRouter, svc *interacoes.Servico) {
	g := r.Group("/clientes/:id/interacoes") // mesmo nome de parâmetro (:id) das rotas existentes; nome diferente faz o Gin dar panic no boot
	g.GET("", listarInteracoesHandler(svc))
	g.POST("", RequireRole("admin", "vendedor"), registrarInteracaoHandler(svc))
}

func registrarInteracaoHandler(svc *interacoes.Servico) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := parseIDParam(c)
		if err != nil {
			_ = c.Error(err)
			return
		}
		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 16<<10)
		var req registrarInteracaoRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			_ = c.Error(erroDeCorpo(err))
			return
		}
		res, err := svc.Registrar(c.Request.Context(), interacoes.RegistrarInput{
			ClienteID: id, UsuarioID: usuarioAtualID(c), // adapte ao seu Auth
			Tipo: interacoes.Tipo(req.Tipo), OcorridaEm: req.OcorridaEm, Resumo: req.Resumo,
		})
		if err != nil {
			_ = c.Error(err)
			return
		}
		c.JSON(http.StatusCreated, registrarInteracaoResponse{
			Interacao: toInteracaoResponse(res.Interacao), UltimoContatoAtualizado: res.UltimoContatoAtualizado,
		})
	}
}

func parseIDParam(c *gin.Context) (int64, error) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		return 0, apperr.Validacao("id", "inválido")
	}
	return id, nil
}

func erroDeCorpo(err error) error {
	var mbe *http.MaxBytesError
	if errors.As(err, &mbe) {
		return err // vira 413 no mapeador
	}
	return apperr.Validacao("corpo", "JSON inválido")
}

O GET segue o mesmo molde: parseIDParam, limite/offset via c.Query (valores inválidos viram Validacao), svc.Listar, 200 com a lista mapeada. A lista nunca é nil, para serializar [] e não null.


3. Tratamento de erros: um ponto único de mapeamento

Em vez de repetir um bloco switch em cada handler, os handlers fazem c.Error(err); return e um middleware traduz depois do c.Next(). Ele convive com os handlers antigos, porque só age se nada foi escrito (c.Writer.Written()).

go
// erros_http.go
func mapearErro(err error) (status int, msg string) {
	var ve *apperr.ValidationError
	var mbe *http.MaxBytesError
	switch {
	case errors.As(err, &ve):
		return http.StatusBadRequest, ve.Error() // mensagens nossas, seguras
	case errors.Is(err, apperr.ErrValidacao):
		return http.StatusBadRequest, "dados inválidos" // veio de CHECK/NOT NULL do banco
	case errors.As(err, &mbe):
		return http.StatusRequestEntityTooLarge, "corpo da requisição muito grande"
	case errors.Is(err, apperr.ErrClienteNaoEncontrado):
		return http.StatusNotFound, "cliente não encontrado"
	case errors.Is(err, apperr.ErrNaoEncontrado):
		return http.StatusNotFound, "recurso não encontrado"
	case errors.Is(err, apperr.ErrConflitoDados):
		return http.StatusConflict, "registro já existe"
	case errors.Is(err, apperr.ErrReferenciaInvalida):
		return http.StatusConflict, "operação conflita com registros relacionados"
	case errors.Is(err, apperr.ErrAcessoNegado):
		return http.StatusForbidden, "acesso negado"
	case errors.Is(err, context.Canceled):
		return 499, "requisição cancelada" // cliente desistiu; sem log de erro
	case errors.Is(err, context.DeadlineExceeded):
		return http.StatusGatewayTimeout, "tempo limite excedido"
	}
	return http.StatusInternalServerError, "erro interno"
}

func TratarErros() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Next()
		if len(c.Errors) == 0 || c.Writer.Written() {
			return
		}
		err := c.Errors.Last().Err
		status, msg := mapearErro(err)
		if status >= 500 {
			// erro completo (inclui SQLite) só no log interno, com request_id
			obs.L(c.Request.Context()).Error("falha interna", "rota", c.FullPath(), "err", err)
		}
		ResponderErro(c, status, msg)
	}
}

Pontos que garantem que nada vaze:


A resposta usa mensagens fixas por classe, nunca err.Error() (exceto ValidationError, que é texto próprio). O erro encadeado com %w contém o texto do SQLite, mas só vai para o log.

errors.Is percorre a cadeia, então o contexto adicionado com fmt.Errorf("...: %w", err) não atrapalha a classificação.

ErrClienteNaoEncontrado embrulha ErrNaoEncontrado, então um único Is(ErrNaoEncontrado) cobre qualquer 404 futuro.

usuarios.go pode adotar FromSQLite e trocar o 409 do e-mail duplicado por ErrConflitoDados, no lugar de comparar strings.

O 403 das regras de negócio usa ErrAcessoNegado. O 403 por papel já vem do RequireRole.



4. Observabilidade e testes

request_id e logger no contexto

go
// internal/obs
type ctxKey struct{}

func WithLogger(ctx context.Context, l *slog.Logger) context.Context { return context.WithValue(ctx, ctxKey{}, l) }
func L(ctx context.Context) *slog.Logger {
	if l, ok := ctx.Value(ctxKey{}).(*slog.Logger); ok {
		return l
	}
	return slog.Default()
}

// requestid.go (main)
func RequestID() gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.GetHeader("X-Request-ID")
		if !idValido(id) { // evita log injection: ≤64 chars, [A-Za-z0-9_-]
			b := make([]byte, 16)
			_, _ = rand.Read(b)
			id = hex.EncodeToString(b)
		}
		c.Header("X-Request-ID", id)
		c.Set("request_id", id)
		l := slog.Default().With("request_id", id)
		c.Request = c.Request.WithContext(obs.WithLogger(c.Request.Context(), l))
		c.Next()
	}
}

Ordem dos middlewares: RequestID() primeiro (para que o recovery e o Auth já loguem com ID), depois o diagnóstico/panic existente, CORS (incluir ExposeHeaders: ["X-Request-ID"] para o frontend conseguir ler o ID e mostrar ao usuário em erros), e TratarErros(). O log de acesso deve registrar método, c.FullPath() (o template da rota, não a URL com valores), status, duração e ID do usuário, sem query string nem corpo.

Regras de log seguro


Logar IDs numéricos, enums e tamanhos (resumo_len). O resumo é texto livre e provavelmente conterá nomes, telefones e e-mails.

Nunca logar o corpo bruto, o header Authorization nem o e-mail do usuário. Use o usuario_id.

Passar sempre c.Request.Context() adiante, e usar ExecContext/QueryContext/BeginTx(ctx). Se o cliente desistir, a query é cancelada e a transação sofre rollback.


sql.ErrNoRows e FK


ErrNoRows é tratado no repositório e nunca sobe como sql.ErrNoRows. Vira (false, nil) ou uma sentinela de domínio.

As FKs funcionam como rede de segurança. A pré-checagem dentro da transação dá o 404 limpo, e o FOREIGN KEY constraint failed traduzido cobre o resto.

Sem o PRAGMA no DSN, o INSERT com cliente_id inexistente passa em silêncio. Por isso há um teste explícito para isso.


Testes (stdlib, SQLite real em t.TempDir(), rodando com -race)

Teste	Garante
Registrar com sucesso	linha inserida e ultimo_contato atualizado
Interação retroativa	ultimo_contato não regride
Cliente inexistente	errors.Is(err, ErrClienteNaoEncontrado) e zero linhas inseridas
Tipo inválido / futuro / resumo longo	errors.As → ValidationError com os campos esperados
FromSQLite	UNIQUE → conflito, FK → referência inválida (fixa o Code() estendido do modernc)
FK ligada	Inserir com cliente_id falso falha (prova o PRAGMA no DSN)
Atomicidade	veja abaixo
HTTP (integration_test.go)	201 / 400 / 404 / 401; corpo da resposta sem as palavras sqlite, constraint ou falha simulada
RBAC (rbac_test.go)	consulta: GET 200 e POST 403; vendedor e admin: POST 201
Logs	capturar com slog.NewJSONHandler(&buf, nil) via slog.SetDefault; checar request_id presente e ausência do e-mail/resumo enviados

Teste de atomicidade, que força a falha depois do INSERT, no UPDATE:

go
func TestRegistrar_RollbackQuandoUpdateFalha(t *testing.T) {
	db := novoBancoTeste(t) // helper do projeto: migra + DSN com foreign_keys(1)
	if _, err := db.Exec(`CREATE TRIGGER falha_uc BEFORE UPDATE OF ultimo_contato ON clientes
		BEGIN SELECT RAISE(ABORT, 'falha simulada'); END`); err != nil {
		t.Fatal(err)
	}
	svc := interacoes.NewServico(db, time.UTC)

	_, err := svc.Registrar(context.Background(), interacoes.RegistrarInput{ClienteID: 1, Tipo: interacoes.Ligacao})
	if err == nil {
		t.Fatal("esperava erro")
	}
	var n int
	if err := db.QueryRow(`SELECT COUNT(*) FROM interacoes_cliente`).Scan(&n); err != nil || n != 0 {
		t.Fatalf("interação não deveria persistir (n=%d, err=%v)", n, err)
	}
	if _, msg := mapearErro(err); strings.Contains(msg, "falha simulada") {
		t.Fatal("erro interno vazou para a resposta")
	}
}


Ordem de implementação sugerida


internal/apperr e internal/obs (pequenos e sem dependências).

DSN com PRAGMAs e a nova tabela na migração. Rodar a suíte existente aqui, porque é onde o foreign_keys pode revelar problemas no CRUD de clientes.

RequestID() e TratarErros() registrados no router, sem mudar nenhum handler antigo.

internal/interacoes com os testes de serviço, depois o handler, a rota e as linhas novas em rbac_test.go.

Só então migrar usuarios.go para FromSQLite, e clientes.go para o mesmo molde.


Os pontos que dependem do código real e merecem conferência antes de começar são o formato atual de ultimo_contato, como o Auth expõe o ID do usuário e se há ON DELETE declarado nas FKs existentes de oportunidades e vendas.
