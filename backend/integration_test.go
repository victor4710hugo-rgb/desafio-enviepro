package main

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

type integrationFixture struct {
	db         *sql.DB
	router     *gin.Engine
	admin      Usuario
	vendedor   Usuario
	adminToken string
	vendToken  string
}

func novoIntegrationFixture(t *testing.T) *integrationFixture {
	t.Helper()

	t.Setenv("JWT_SECRET", "segredo-exclusivo-dos-testes-com-32-bytes")

	gin.SetMode(gin.TestMode)

	caminhoDB := filepath.Join(t.TempDir(), "integration.db")

	db, err := sql.Open("sqlite", caminhoDB)
	if err != nil {
		t.Fatalf("Erro ao abrir banco temporário: %v", err)
	}

	db.SetMaxOpenConns(1)

	t.Cleanup(func() {
		db.Close()
	})

	if err := db.Ping(); err != nil {
		t.Fatalf("Erro ao conectar ao banco temporário: %v", err)
	}

	if err := criarTabelas(db); err != nil {
		t.Fatalf("Erro ao criar tabelas: %v", err)
	}

	admin := criarUsuarioTeste(t, db, "Administrador Teste", "admin@teste.com", PapelAdmin)
	vendedor := criarUsuarioTeste(t, db, "Vendedor Teste", "vendedor@teste.com", PapelVendedor)

	adminToken, err := gerarToken(admin)
	if err != nil {
		t.Fatalf("Erro ao gerar token do administrador: %v", err)
	}

	vendToken, err := gerarToken(vendedor)
	if err != nil {
		t.Fatalf("Erro ao gerar token do vendedor: %v", err)
	}

	return &integrationFixture{
		db:         db,
		router:     configurarRotas(db),
		admin:      admin,
		vendedor:   vendedor,
		adminToken: adminToken,
		vendToken:  vendToken,
	}
}

func criarUsuarioTeste(t *testing.T, db *sql.DB, nome, email, papel string) Usuario {
	t.Helper()

	senha := "Senha123!"

	hash, err := gerarHashSenha(senha)
	if err != nil {
		t.Fatalf("Erro ao gerar hash: %v", err)
	}

	resultado, err := db.Exec(`
		INSERT INTO usuarios (nome, email, senha_hash, papel)
		VALUES (?, ?, ?, ?)
	`, nome, email, hash, papel)

	if err != nil {
		t.Fatalf("Erro ao cadastrar usuário de teste: %v", err)
	}

	id, err := resultado.LastInsertId()
	if err != nil {
		t.Fatalf("Erro ao obter ID do usuário: %v", err)
	}

	return Usuario{
		ID:        int(id),
		Nome:      nome,
		Email:     email,
		SenhaHash: hash,
		Papel:     papel,
	}
}

func executarRequisicao(
	router http.Handler,
	metodo, caminho, corpo, token string,
) *httptest.ResponseRecorder {
	requisicao := httptest.NewRequest(
		metodo,
		caminho,
		strings.NewReader(corpo),
	)

	requisicao.Header.Set("Content-Type", "application/json")

	if token != "" {
		requisicao.Header.Set("Authorization", "Bearer "+token)
	}

	resposta := httptest.NewRecorder()
	router.ServeHTTP(resposta, requisicao)

	return resposta
}

func verificarStatus(t *testing.T, resposta *httptest.ResponseRecorder, esperado int) {
	t.Helper()

	if resposta.Code != esperado {
		t.Fatalf(
			"Status incorreto: esperado %d, recebido %d. Corpo: %s",
			esperado,
			resposta.Code,
			resposta.Body.String(),
		)
	}
}

func verificarFormatoErro(t *testing.T, resposta *httptest.ResponseRecorder) {
	t.Helper()

	var corpo map[string]interface{}

	if err := json.Unmarshal(resposta.Body.Bytes(), &corpo); err != nil {
		t.Fatalf("Resposta de erro não contém JSON válido: %v", err)
	}

	if len(corpo) != 1 {
		t.Fatalf("Resposta de erro deveria conter somente o campo erro: %v", corpo)
	}

	if _, existe := corpo["erro"]; !existe {
		t.Fatalf("Campo erro não encontrado: %v", corpo)
	}

	if _, ok := corpo["erro"].(string); !ok {
		t.Fatalf("Campo erro não é uma string: %v", corpo["erro"])
	}
}

func TestValidarPapelAceitaAdminEVendedor(t *testing.T) {
	for _, papel := range []string{PapelAdmin, PapelVendedor} {
		if err := validarPapel(papel); err != nil {
			t.Errorf("papel %q deveria ser válido: %v", papel, err)
		}
	}
}

func TestValidarPapelRejeitaConsulta(t *testing.T) {
	if err := validarPapel("consulta"); err == nil {
		t.Fatal("papel consulta deveria ser inválido")
	}
}

// Testa os endpoints públicos, autenticação e códigos de erro.
func TestIntegracaoAutenticacaoEStatusHTTP(t *testing.T) {
	f := novoIntegrationFixture(t)

	t.Run("health retorna 200", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router, http.MethodGet, "/health", "", f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusOK)
	})

	t.Run("rota inexistente retorna 404", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router, http.MethodGet, "/rota-inexistente", "", f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusNotFound)
		verificarFormatoErro(t, resposta)
	})

	t.Run("rota protegida sem token retorna 401", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router, http.MethodGet, "/usuarios", "", "",
		)

		verificarStatus(t, resposta, http.StatusUnauthorized)
		verificarFormatoErro(t, resposta)
	})

	t.Run("token inválido retorna 401", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router, http.MethodGet, "/usuarios", "", "token-invalido",
		)

		verificarStatus(t, resposta, http.StatusUnauthorized)
		verificarFormatoErro(t, resposta)
	})

	t.Run("login inválido retorna 401", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router,
			http.MethodPost,
			"/auth/login",
			`{"email":"admin@teste.com","senha":"SenhaErrada123!"}`,
			"",
		)

		verificarStatus(t, resposta, http.StatusUnauthorized)
		verificarFormatoErro(t, resposta)
	})

	t.Run("JSON inválido no login retorna 400", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router, http.MethodPost, "/auth/login", `{`, "",
		)

		verificarStatus(t, resposta, http.StatusBadRequest)
		verificarFormatoErro(t, resposta)
	})

	t.Run("login válido retorna 200 e token", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router,
			http.MethodPost,
			"/auth/login",
			`{"email":"admin@teste.com","senha":"Senha123!"}`,
			"",
		)

		verificarStatus(t, resposta, http.StatusOK)

		var corpo map[string]interface{}

		if err := json.Unmarshal(resposta.Body.Bytes(), &corpo); err != nil {
			t.Fatalf("Erro ao interpretar login: %v", err)
		}

		if corpo["token"] == nil || corpo["token"] == "" {
			t.Fatal("Login não retornou token")
		}
	})
}

func TestIntegracaoRejeitaSubjectJWTInvalido(t *testing.T) {
	f := novoIntegrationFixture(t)

	casos := []struct {
		nome    string
		subject string
	}{
		{nome: "subject ausente"},
		{nome: "subject não numérico", subject: "nao-numerico"},
		{nome: "subject zero", subject: "0"},
		{nome: "subject negativo", subject: "-1"},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			agora := time.Now()
			claims := claimsJWTTeste(
				caso.subject,
				jwt.NewNumericDate(agora),
				jwt.NewNumericDate(agora.Add(time.Hour)),
			)
			token := assinarTokenJWTTeste(t, claims, jwt.SigningMethodHS256)
			verificarTokenJWTRejeitado(t, f, token)
		})
	}
}

func TestIntegracaoRejeitaJWTComAssinaturaAdulterada(t *testing.T) {
	f := novoIntegrationFixture(t)

	partes := strings.Split(f.adminToken, ".")
	if len(partes) != 3 || len(partes[2]) == 0 {
		t.Fatal("Token de administrador tem formato inesperado")
	}
	assinatura := []byte(partes[2])
	if assinatura[0] == 'A' {
		assinatura[0] = 'B'
	} else {
		assinatura[0] = 'A'
	}
	partes[2] = string(assinatura)

	verificarTokenJWTRejeitado(t, f, strings.Join(partes, "."))
}

func TestIntegracaoRejeitaJWTComAlgoritmoDiferente(t *testing.T) {
	f := novoIntegrationFixture(t)
	agora := time.Now()
	claims := claimsJWTTeste(
		fmt.Sprintf("%d", f.admin.ID),
		jwt.NewNumericDate(agora),
		jwt.NewNumericDate(agora.Add(time.Hour)),
	)
	token := assinarTokenJWTTeste(t, claims, jwt.SigningMethodHS384)

	verificarTokenJWTRejeitado(t, f, token)
}

func TestIntegracaoRejeitaJWTExpiradoOuSemClaimsObrigatorias(t *testing.T) {
	f := novoIntegrationFixture(t)
	agora := time.Now()

	casos := []struct {
		nome      string
		issuedAt  *jwt.NumericDate
		expiresAt *jwt.NumericDate
	}{
		{
			nome:      "token expirado",
			issuedAt:  jwt.NewNumericDate(agora.Add(-2 * time.Hour)),
			expiresAt: jwt.NewNumericDate(agora.Add(-time.Hour)),
		},
		{
			nome:     "token sem exp",
			issuedAt: jwt.NewNumericDate(agora),
		},
		{
			nome:      "token sem iat",
			expiresAt: jwt.NewNumericDate(agora.Add(time.Hour)),
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			claims := claimsJWTTeste(
				fmt.Sprintf("%d", f.admin.ID),
				caso.issuedAt,
				caso.expiresAt,
			)
			token := assinarTokenJWTTeste(t, claims, jwt.SigningMethodHS256)

			verificarTokenJWTRejeitado(t, f, token)
		})
	}
}

func TestIntegracaoPapelAtualDoBancoPrevaleceSobreJWT(t *testing.T) {
	f := novoIntegrationFixture(t)
	agora := time.Now()

	casos := []struct {
		nome       string
		usuarioID  int
		papelToken string
		esperado   int
	}{
		{
			nome:       "admin no banco e vendedor no token",
			usuarioID:  f.admin.ID,
			papelToken: PapelVendedor,
			esperado:   http.StatusOK,
		},
		{
			nome:       "vendedor no banco e admin no token",
			usuarioID:  f.vendedor.ID,
			papelToken: PapelAdmin,
			esperado:   http.StatusForbidden,
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			claims := claimsJWTTeste(
				fmt.Sprintf("%d", caso.usuarioID),
				jwt.NewNumericDate(agora),
				jwt.NewNumericDate(agora.Add(time.Hour)),
			)
			claims.Papel = caso.papelToken
			token := assinarTokenJWTTeste(t, claims, jwt.SigningMethodHS256)

			resposta := executarRequisicao(
				f.router, http.MethodGet, "/usuarios", "", token,
			)
			verificarStatus(t, resposta, caso.esperado)
			if caso.esperado == http.StatusForbidden {
				verificarFormatoErro(t, resposta)
			}
		})
	}
}

func claimsJWTTeste(
	subject string,
	issuedAt, expiresAt *jwt.NumericDate,
) jwtClaims {
	tokenVersion := 0
	return jwtClaims{
		Papel:        PapelAdmin,
		TokenVersion: &tokenVersion,
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   subject,
			IssuedAt:  issuedAt,
			ExpiresAt: expiresAt,
		},
	}
}

func assinarTokenJWTTeste(
	t *testing.T,
	claims jwtClaims,
	metodo jwt.SigningMethod,
) string {
	t.Helper()

	secret, err := obterJWTSecret()
	if err != nil {
		t.Fatalf("Erro ao obter segredo de teste: %v", err)
	}

	token, err := jwt.NewWithClaims(metodo, claims).SignedString(secret)
	if err != nil {
		t.Fatalf("Erro ao assinar token de teste: %v", err)
	}
	return token
}

func verificarTokenJWTRejeitado(
	t *testing.T,
	f *integrationFixture,
	token string,
) {
	t.Helper()

	resposta := executarRequisicao(
		f.router, http.MethodGet, "/auth/me", "", token,
	)
	verificarStatus(t, resposta, http.StatusUnauthorized)
	verificarFormatoErro(t, resposta)
}

func TestIntegracaoMigracaoTokenVersionUsuariosExistentes(t *testing.T) {
	db, err := sql.Open("sqlite", filepath.Join(t.TempDir(), "legacy.db"))
	if err != nil {
		t.Fatalf("Erro ao abrir banco temporário: %v", err)
	}
	db.SetMaxOpenConns(1)
	t.Cleanup(func() {
		db.Close()
	})

	_, err = db.Exec(`
		CREATE TABLE usuarios (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			nome TEXT NOT NULL,
			email TEXT NOT NULL UNIQUE,
			senha_hash TEXT NOT NULL,
			papel TEXT NOT NULL CHECK (papel IN ('admin', 'vendedor')),
			criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
		);
		INSERT INTO usuarios (nome, email, senha_hash, papel)
		VALUES ('Admin legado', 'legacy@teste.com', 'hash', 'admin');
	`)
	if err != nil {
		t.Fatalf("Erro ao preparar banco legado: %v", err)
	}

	if err := criarTabelas(db); err != nil {
		t.Fatalf("Erro ao migrar banco legado: %v", err)
	}
	if err := criarTabelas(db); err != nil {
		t.Fatalf("Migração não foi idempotente: %v", err)
	}

	var tokenVersion int
	if err := db.QueryRow(
		"SELECT token_version FROM usuarios WHERE email = ?",
		"legacy@teste.com",
	).Scan(&tokenVersion); err != nil {
		t.Fatalf("Erro ao consultar token_version migrado: %v", err)
	}
	if tokenVersion != 0 {
		t.Fatalf("token_version inicial deveria ser 0, recebido %d", tokenVersion)
	}
}

func TestIntegracaoMigracaoPapelConsultaUsuariosExistentes(t *testing.T) {
	db, err := sql.Open("sqlite", filepath.Join(t.TempDir(), "legacy_roles.db"))
	if err != nil {
		t.Fatalf("Erro ao abrir banco temporário: %v", err)
	}
	db.SetMaxOpenConns(1)
	t.Cleanup(func() {
		db.Close()
	})

	_, err = db.Exec(`
		CREATE TABLE usuarios (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			nome TEXT NOT NULL,
			email TEXT NOT NULL UNIQUE,
			senha_hash TEXT NOT NULL,
			papel TEXT NOT NULL CHECK (papel IN ('admin', 'vendedor')),
			criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
			token_version INTEGER NOT NULL DEFAULT 0
		);
		INSERT INTO usuarios
			(id, nome, email, senha_hash, papel, criado_em, token_version)
		VALUES
			(5, 'Admin legado', 'legacy@teste.com', 'hash-admin', 'admin', '2026-01-02 03:04:05', 7),
			(50, 'Vendedor removido', 'removido@teste.com', 'hash-removido', 'vendedor', '2026-01-03 04:05:06', 2);
		DELETE FROM usuarios WHERE id = 50;
	`)
	if err != nil {
		t.Fatalf("Erro ao preparar banco legado: %v", err)
	}

	if err := criarTabelas(db); err != nil {
		t.Fatalf("Erro ao migrar papel dos usuários: %v", err)
	}
	if err := criarTabelas(db); err != nil {
		t.Fatalf("Migração não foi idempotente: %v", err)
	}

	var nome, email, senhaHash, papel, criadoEm string
	var tokenVersion int
	err = db.QueryRow(`
		SELECT nome, email, senha_hash, papel, criado_em, token_version
		FROM usuarios WHERE id = 5
	`).Scan(&nome, &email, &senhaHash, &papel, &criadoEm, &tokenVersion)
	if err != nil {
		t.Fatalf("Erro ao consultar usuário migrado: %v", err)
	}
	if nome != "Admin legado" || email != "legacy@teste.com" ||
		senhaHash != "hash-admin" || papel != PapelAdmin ||
		criadoEm != "2026-01-02T03:04:05Z" || tokenVersion != 7 {
		t.Fatalf(
			"Dados do usuário foram alterados: nome=%q email=%q papel=%q criado_em=%q token_version=%d",
			nome, email, papel, criadoEm, tokenVersion,
		)
	}

	resultado, err := db.Exec(`
		INSERT INTO usuarios (nome, email, senha_hash, papel)
		VALUES ('Usuário Consulta', 'consulta@teste.com', 'hash-consulta', ?)
	`, "consulta")
	if err != nil {
		t.Fatalf("Schema migrado deveria aceitar o papel consulta: %v", err)
	}
	id, err := resultado.LastInsertId()
	if err != nil {
		t.Fatalf("Erro ao obter ID do usuário consulta: %v", err)
	}
	if id <= 50 {
		t.Fatalf("Sequência de IDs não foi preservada: esperado > 50, recebido %d", id)
	}
}

func TestIntegracaoTrocaSenhaInvalidaTokensJWT(t *testing.T) {
	f := novoIntegrationFixture(t)

	atualizacaoPerfil := `{
		"nome":"Administrador Atualizado",
		"email":"admin@teste.com",
		"papel":"admin"
	}`
	resposta := executarRequisicao(
		f.router,
		http.MethodPut,
		fmt.Sprintf("/usuarios/%d", f.admin.ID),
		atualizacaoPerfil,
		f.adminToken,
	)
	verificarStatus(t, resposta, http.StatusOK)

	resposta = executarRequisicao(
		f.router, http.MethodGet, "/auth/me", "", f.adminToken,
	)
	verificarStatus(t, resposta, http.StatusOK)

	atualizacaoSenha := `{
		"nome":"Administrador Atualizado",
		"email":"admin@teste.com",
		"senha":"SenhaNova123!",
		"papel":"admin"
	}`
	resposta = executarRequisicao(
		f.router,
		http.MethodPut,
		fmt.Sprintf("/usuarios/%d", f.admin.ID),
		atualizacaoSenha,
		f.adminToken,
	)
	verificarStatus(t, resposta, http.StatusOK)

	var tokenVersion int
	if err := f.db.QueryRow(
		"SELECT token_version FROM usuarios WHERE id = ?",
		f.admin.ID,
	).Scan(&tokenVersion); err != nil {
		t.Fatalf("Erro ao consultar token_version: %v", err)
	}
	if tokenVersion != 1 {
		t.Fatalf("token_version deveria ser incrementado para 1, recebido %d", tokenVersion)
	}

	resposta = executarRequisicao(
		f.router, http.MethodGet, "/auth/me", "", f.adminToken,
	)
	verificarStatus(t, resposta, http.StatusUnauthorized)

	resposta = executarRequisicao(
		f.router,
		http.MethodPost,
		"/auth/login",
		`{"email":"admin@teste.com","senha":"Senha123!"}`,
		"",
	)
	verificarStatus(t, resposta, http.StatusUnauthorized)

	resposta = executarRequisicao(
		f.router,
		http.MethodPost,
		"/auth/login",
		`{"email":"admin@teste.com","senha":"SenhaNova123!"}`,
		"",
	)
	verificarStatus(t, resposta, http.StatusOK)

	var login struct {
		Token string `json:"token"`
	}
	if err := json.Unmarshal(resposta.Body.Bytes(), &login); err != nil {
		t.Fatalf("Erro ao interpretar login após troca de senha: %v", err)
	}
	if login.Token == "" {
		t.Fatal("Login não retornou token após troca de senha")
	}

	resposta = executarRequisicao(
		f.router, http.MethodGet, "/auth/me", "", login.Token,
	)
	verificarStatus(t, resposta, http.StatusOK)
}

// Testa a autorização por papel.
func TestIntegracaoControleDePapeis(t *testing.T) {
	f := novoIntegrationFixture(t)

	t.Run("administrador acessa usuários", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router, http.MethodGet, "/usuarios", "", f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusOK)
	})

	t.Run("vendedor não acessa usuários", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router, http.MethodGet, "/usuarios", "", f.vendToken,
		)

		verificarStatus(t, resposta, http.StatusForbidden)
		verificarFormatoErro(t, resposta)
	})

	t.Run("auth me retorna dados do usuário", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router, http.MethodGet, "/auth/me", "", f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusOK)
	})
}

func TestIntegracaoMatrizPermissoesCRMUsuarios(t *testing.T) {
	f := novoIntegrationFixture(t)

	usuarioExclusao := criarUsuarioTeste(
		t, f.db, "Usuário para exclusão", "exclusao@teste.com", PapelVendedor,
	)

	rotasCRM := []struct {
		nome    string
		caminho string
	}{
		{nome: "clientes", caminho: "/clientes"},
		{nome: "funil", caminho: "/funil"},
		{nome: "oportunidades", caminho: "/oportunidades"},
		{nome: "resumo de vendas", caminho: "/vendas/resumo"},
		{nome: "vendas", caminho: "/vendas"},
	}
	operacoesUsuarios := []struct {
		nome        string
		metodo      string
		caminho     string
		corpo       string
		statusAdmin int
	}{
		{
			nome:        "listar usuários",
			metodo:      http.MethodGet,
			caminho:     "/usuarios",
			statusAdmin: http.StatusOK,
		},
		{
			nome:        "consultar usuário",
			metodo:      http.MethodGet,
			caminho:     fmt.Sprintf("/usuarios/%d", f.vendedor.ID),
			statusAdmin: http.StatusOK,
		},
		{
			nome:    "criar usuário",
			metodo:  http.MethodPost,
			caminho: "/usuarios",
			corpo: `{
				"nome":"Novo Usuário da Matriz",
				"email":"matriz@teste.com",
				"senha":"Senha123!",
				"papel":"vendedor"
			}`,
			statusAdmin: http.StatusCreated,
		},
		{
			nome:    "atualizar usuário",
			metodo:  http.MethodPut,
			caminho: fmt.Sprintf("/usuarios/%d", f.vendedor.ID),
			corpo: `{
				"nome":"Vendedor Teste Atualizado",
				"email":"vendedor@teste.com",
				"papel":"vendedor"
			}`,
			statusAdmin: http.StatusOK,
		},
		{
			nome:        "excluir usuário",
			metodo:      http.MethodDelete,
			caminho:     fmt.Sprintf("/usuarios/%d", usuarioExclusao.ID),
			statusAdmin: http.StatusNoContent,
		},
	}

	papeis := []struct {
		nome   string
		token  string
		status int
	}{
		{nome: PapelVendedor, token: f.vendToken, status: http.StatusForbidden},
		{nome: PapelAdmin, token: f.adminToken, status: http.StatusOK},
	}

	for _, rota := range rotasCRM {
		t.Run("sem token CRM/"+rota.nome, func(t *testing.T) {
			resposta := executarRequisicao(
				f.router, http.MethodGet, rota.caminho, "", "",
			)
			verificarStatus(t, resposta, http.StatusUnauthorized)
			verificarFormatoErro(t, resposta)
		})

		for _, papel := range papeis {
			t.Run(papel.nome+" CRM/"+rota.nome, func(t *testing.T) {
				resposta := executarRequisicao(
					f.router, http.MethodGet, rota.caminho, "", papel.token,
				)
				verificarStatus(t, resposta, http.StatusOK)
			})
		}
	}

	for _, operacao := range operacoesUsuarios {
		t.Run("sem token usuários/"+operacao.nome, func(t *testing.T) {
			resposta := executarRequisicao(
				f.router, operacao.metodo, operacao.caminho, operacao.corpo, "",
			)
			verificarStatus(t, resposta, http.StatusUnauthorized)
			verificarFormatoErro(t, resposta)
		})

		for _, papel := range papeis {
			t.Run(papel.nome+" usuários/"+operacao.nome, func(t *testing.T) {
				resposta := executarRequisicao(
					f.router,
					operacao.metodo,
					operacao.caminho,
					operacao.corpo,
					papel.token,
				)
				statusEsperado := papel.status
				if papel.nome == PapelAdmin {
					statusEsperado = operacao.statusAdmin
				}
				verificarStatus(t, resposta, statusEsperado)
				if statusEsperado == http.StatusForbidden {
					verificarFormatoErro(t, resposta)
				}
			})
		}
	}
}

// Testa o ciclo de vida dos usuários.
func TestIntegracaoCRUDUsuarios(t *testing.T) {
	f := novoIntegrationFixture(t)

	// Cria um segundo administrador para que os testes de
	// autoexclusão possam verificar o retorno 403.
	criarUsuarioTeste(
		t,
		f.db,
		"Segundo Administrador",
		"admin2@teste.com",
		PapelAdmin,
	)

	var usuarioID int

	t.Run("cadastro retorna 201", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router,
			http.MethodPost,
			"/usuarios",
			`{
				"nome":"Novo Usuário",
				"email":"novo@teste.com",
				"senha":"Senha123!",
				"papel":"vendedor"
			}`,
			f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusCreated)

		var usuario map[string]interface{}

		if err := json.Unmarshal(resposta.Body.Bytes(), &usuario); err != nil {
			t.Fatalf("Erro ao interpretar usuário criado: %v", err)
		}

		usuarioID = int(usuario["id"].(float64))

		linhas, err := f.db.Query(
			"SELECT nome, senha_hash FROM usuarios ORDER BY nome",
		)
		if err != nil {
			t.Fatalf("Erro ao consultar hashes de senha persistidos: %v", err)
		}
		defer linhas.Close()

		totalUsuarios := 0
		for linhas.Next() {
			var nome, senhaHash string
			if err := linhas.Scan(&nome, &senhaHash); err != nil {
				t.Fatalf("Erro ao ler hash de senha persistido: %v", err)
			}
			totalUsuarios++
			if !strings.HasPrefix(senhaHash, "$2a$") || senhaHash == "Senha123!" {
				t.Errorf("Usuário %q não tem uma senha protegida com bcrypt $2a$", nome)
				continue
			}
			t.Logf("Usuário %q: bcrypt $2a$ validado", nome)
		}
		if err := linhas.Err(); err != nil {
			t.Fatalf("Erro durante a leitura dos hashes de senha: %v", err)
		}
		if totalUsuarios == 0 {
			t.Fatal("Nenhum usuário foi encontrado para validar")
		}
	})

	t.Run("e-mail duplicado retorna 409", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router,
			http.MethodPost,
			"/usuarios",
			`{
				"nome":"Outro Usuário",
				"email":"novo@teste.com",
				"senha":"Senha123!",
				"papel":"vendedor"
			}`,
			f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusConflict)
		verificarFormatoErro(t, resposta)
	})

	t.Run("dados inválidos retornam 400", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router,
			http.MethodPost,
			"/usuarios",
			`{"nome":"","email":"invalido","senha":"123","papel":"outro"}`,
			f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusBadRequest)
		verificarFormatoErro(t, resposta)
	})

	t.Run("consulta usuário retorna 200", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router,
			http.MethodGet,
			fmt.Sprintf("/usuarios/%d", usuarioID),
			"",
			f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusOK)
	})

	t.Run("ID inválido retorna 400", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router, http.MethodGet, "/usuarios/abc", "", f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusBadRequest)
		verificarFormatoErro(t, resposta)
	})

	t.Run("usuário inexistente retorna 404", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router, http.MethodGet, "/usuarios/99999", "", f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusNotFound)
		verificarFormatoErro(t, resposta)
	})

	t.Run("atualização retorna 200", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router,
			http.MethodPut,
			fmt.Sprintf("/usuarios/%d", usuarioID),
			`{
				"nome":"Usuário Atualizado",
				"email":"atualizado@teste.com",
				"papel":"vendedor"
			}`,
			f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusOK)
	})

	t.Run("exclusão retorna 204", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router,
			http.MethodDelete,
			fmt.Sprintf("/usuarios/%d", usuarioID),
			"",
			f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusNoContent)

		if resposta.Body.Len() != 0 {
			t.Fatalf("Resposta 204 deveria estar sem corpo: %s", resposta.Body.String())
		}
	})

	t.Run("não permite excluir a própria conta", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router,
			http.MethodDelete,
			fmt.Sprintf("/usuarios/%d", f.admin.ID),
			"",
			f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusForbidden)
		verificarFormatoErro(t, resposta)
	})

	t.Run("não permite excluir o último administrador", func(t *testing.T) {
		ultimoAdmin := novoIntegrationFixture(t)

		resposta := executarRequisicao(
			ultimoAdmin.router,
			http.MethodDelete,
			fmt.Sprintf("/usuarios/%d", ultimoAdmin.admin.ID),
			"",
			ultimoAdmin.adminToken,
		)

		verificarStatus(t, resposta, http.StatusConflict)
		verificarFormatoErro(t, resposta)
	})

	t.Run("não permite rebaixar o último administrador", func(t *testing.T) {
		ultimoAdmin := novoIntegrationFixture(t)

		resposta := executarRequisicao(
			ultimoAdmin.router,
			http.MethodPut,
			fmt.Sprintf("/usuarios/%d", ultimoAdmin.admin.ID),
			`{
				"nome":"Administrador Teste",
				"email":"admin@teste.com",
				"papel":"vendedor"
			}`,
			ultimoAdmin.adminToken,
		)

		verificarStatus(t, resposta, http.StatusConflict)
		verificarFormatoErro(t, resposta)
	})

	t.Run("não permite alterar o próprio papel quando há outro administrador", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router,
			http.MethodPut,
			fmt.Sprintf("/usuarios/%d", f.admin.ID),
			`{
				"nome":"Administrador Teste",
				"email":"admin@teste.com",
				"papel":"vendedor"
			}`,
			f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusForbidden)
		verificarFormatoErro(t, resposta)
	})
}

func TestIntegracaoCRUDUsuariosRejeitaPapelConsulta(t *testing.T) {
	f := novoIntegrationFixture(t)

	casos := []struct {
		nome    string
		metodo  string
		caminho string
		corpo   string
	}{
		{
			nome:    "criação",
			metodo:  http.MethodPost,
			caminho: "/usuarios",
			corpo: `{
				"nome":"Usuário Consulta",
				"email":"consulta@teste.com",
				"senha":"Senha123!",
				"papel":"consulta"
			}`,
		},
		{
			nome:    "edição",
			metodo:  http.MethodPut,
			caminho: fmt.Sprintf("/usuarios/%d", f.vendedor.ID),
			corpo: `{
				"nome":"Vendedor como Consulta",
				"email":"vendedor@teste.com",
				"papel":"consulta"
			}`,
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			resposta := executarRequisicao(
				f.router, caso.metodo, caso.caminho, caso.corpo, f.adminToken,
			)
			verificarStatus(t, resposta, http.StatusBadRequest)
			verificarFormatoErro(t, resposta)
		})
	}
}

// Testa a proteção contra exclusão ou rebaixamento do último administrador.
func TestIntegracaoProtecaoUltimoAdministrador(t *testing.T) {
	f := novoIntegrationFixture(t)

	t.Run("não permite excluir o último administrador", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router,
			http.MethodDelete,
			fmt.Sprintf("/usuarios/%d", f.admin.ID),
			"",
			f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusConflict)
		verificarFormatoErro(t, resposta)
	})

	t.Run("não permite rebaixar o último administrador", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router,
			http.MethodPut,
			fmt.Sprintf("/usuarios/%d", f.admin.ID),
			`{
				"nome":"Administrador Teste",
				"email":"admin@teste.com",
				"papel":"vendedor"
			}`,
			f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusConflict)
		verificarFormatoErro(t, resposta)
	})

	t.Run("rejeita papel consulta ao tentar rebaixar o último administrador", func(t *testing.T) {
		resposta := executarRequisicao(
			f.router,
			http.MethodPut,
			fmt.Sprintf("/usuarios/%d", f.admin.ID),
			`{
				"nome":"Administrador Teste",
				"email":"admin@teste.com",
				"papel":"consulta"
			}`,
			f.adminToken,
		)

		verificarStatus(t, resposta, http.StatusBadRequest)
		verificarFormatoErro(t, resposta)
	})

	t.Run("administrador permanece ativo após tentativas bloqueadas", func(t *testing.T) {
		var papel string

		err := f.db.QueryRow(
			"SELECT papel FROM usuarios WHERE id = ?",
			f.admin.ID,
		).Scan(&papel)

		if err != nil {
			t.Fatalf("Erro ao consultar administrador: %v", err)
		}

		if papel != PapelAdmin {
			t.Fatalf(
				"O papel do último administrador foi alterado: esperado %s, recebido %s",
				PapelAdmin,
				papel,
			)
		}
	})
}

// Testa uma falha interna real, sem modificar arquivos de produção.
func TestIntegracaoErroInterno500(t *testing.T) {
	f := novoIntegrationFixture(t)

	// Remove somente a tabela do banco temporário.
	if _, err := f.db.Exec("DROP TABLE clientes"); err != nil {
		t.Fatalf("Erro ao preparar cenário de falha: %v", err)
	}

	resposta := executarRequisicao(
		f.router, http.MethodGet, "/clientes", "", f.adminToken,
	)

	verificarStatus(t, resposta, http.StatusInternalServerError)
	verificarFormatoErro(t, resposta)
}
