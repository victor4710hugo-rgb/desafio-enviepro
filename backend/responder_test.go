package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestResponderErroFormatoStatusEMensagem(t *testing.T) {
	gin.SetMode(gin.TestMode)

	testes := []struct {
		nome     string
		status   int
		mensagem string
	}{
		{
			nome:     "bad request",
			status:   http.StatusBadRequest,
			mensagem: "Dados inválidos",
		},
		{
			nome:     "unauthorized",
			status:   http.StatusUnauthorized,
			mensagem: "Não autenticado",
		},
		{
			nome:     "internal server error",
			status:   http.StatusInternalServerError,
			mensagem: "Erro interno do servidor",
		},
	}

	for _, teste := range testes {
		t.Run(teste.nome, func(t *testing.T) {
			router := gin.New()
			router.GET("/teste", func(c *gin.Context) {
				ResponderErro(c, teste.status, teste.mensagem)
			})

			requisicao := httptest.NewRequest(http.MethodGet, "/teste", nil)
			resposta := httptest.NewRecorder()
			router.ServeHTTP(resposta, requisicao)

			if resposta.Code != teste.status {
				t.Fatalf("status incorreto: esperado=%d, recebido=%d", teste.status, resposta.Code)
			}

			if contentType := resposta.Header().Get("Content-Type"); contentType != "application/json; charset=utf-8" {
				t.Fatalf("Content-Type incorreto: %q", contentType)
			}

			var corpo map[string]string
			if err := json.Unmarshal(resposta.Body.Bytes(), &corpo); err != nil {
				t.Fatalf("resposta não contém JSON válido: %v", err)
			}

			if len(corpo) != 1 {
				t.Fatalf("esperada somente a propriedade erro; recebido: %#v", corpo)
			}

			if corpo["erro"] != teste.mensagem {
				t.Fatalf("mensagem incorreta: esperada=%q, recebida=%q", teste.mensagem, corpo["erro"])
			}
		})
	}
}

func TestResponderErroInterrompeCadeiaDeHandlers(t *testing.T) {
	gin.SetMode(gin.TestMode)

	router := gin.New()
	handlerPosteriorExecutado := false

	router.GET("/teste",
		func(c *gin.Context) {
			ResponderErro(c, http.StatusForbidden, "Acesso negado")
		},
		func(c *gin.Context) {
			handlerPosteriorExecutado = true
			c.Status(http.StatusOK)
		},
	)

	requisicao := httptest.NewRequest(http.MethodGet, "/teste", nil)
	resposta := httptest.NewRecorder()
	router.ServeHTTP(resposta, requisicao)

	if handlerPosteriorExecutado {
		t.Fatal("um handler posterior foi executado após ResponderErro")
	}

	if resposta.Code != http.StatusForbidden {
		t.Fatalf("status incorreto: esperado=%d, recebido=%d", http.StatusForbidden, resposta.Code)
	}
}
