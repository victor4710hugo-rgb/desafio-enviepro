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

	"github.com/gin-gonic/gin"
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

	t.Setenv("JWT_SECRET", "segredo-exclusivo-dos-testes")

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
