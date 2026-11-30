package main

import (
	"database/sql"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"sync/atomic"
	"time"

	"github.com/gin-gonic/gin"
)

const clienteRequestIDKey = "cliente_diagnostic_request_id"

var clienteRequestSequence atomic.Uint64

func diagnosticoRequisicaoSegura() gin.HandlerFunc {
	return func(c *gin.Context) {
		pid := os.Getpid()
		requestID := fmt.Sprintf("%d-%d", pid, clienteRequestSequence.Add(1))
		c.Set(clienteRequestIDKey, requestID)
		inicio := time.Now()

		c.Next()

		rota := c.FullPath()
		if rota == "" {
			rota = "unmatched"
		}
		log.Printf(
			"event=http_request pid=%d request_id=%q method=%q route=%q status=%d duration=%q",
			pid,
			requestID,
			c.Request.Method,
			rota,
			c.Writer.Status(),
			time.Since(inicio).String(),
		)
	}
}

func recuperarPanicSeguro() gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if recover() != nil {
				rota := c.FullPath()
				if rota == "" {
					rota = "unmatched"
				}
				log.Printf(
					"event=panic_recovered pid=%d request_id=%q method=%q route=%q",
					os.Getpid(),
					c.GetString(clienteRequestIDKey),
					c.Request.Method,
					rota,
				)
				if c.Writer.Written() {
					c.Abort()
					return
				}
				c.AbortWithStatus(http.StatusInternalServerError)
			}
		}()
		c.Next()
	}
}

func logDiagnosticoCliente(c *gin.Context, evento, resultado string) {
	log.Printf(
		"event=%q pid=%d request_id=%q method=%q route=%q result=%q",
		evento,
		os.Getpid(),
		c.GetString(clienteRequestIDKey),
		c.Request.Method,
		c.FullPath(),
		resultado,
	)
}

type clienteScanner interface {
	Scan(dest ...any) error
}

type clienteQueryRower interface {
	QueryRow(query string, args ...any) *sql.Row
}

func converterClienteResponse(cliente Cliente) ClienteResponse {
	return ClienteResponse{
		ID:            cliente.ID,
		Nome:          cliente.Nome,
		Empresa:       cliente.Empresa,
		Email:         cliente.Email,
		Telefone:      cliente.Telefone,
		Status:        cliente.Status,
		Responsavel:   cliente.Responsavel,
		UltimoContato: cliente.UltimoContato,
	}
}

func ponteiroString(valor sql.NullString) *string {
	if !valor.Valid {
		return nil
	}
	return &valor.String
}

func scanCliente(scanner clienteScanner) (Cliente, error) {
	var cliente Cliente
	var telefone, ultimoContato sql.NullString

	err := scanner.Scan(
		&cliente.ID,
		&cliente.Nome,
		&cliente.Empresa,
		&cliente.Email,
		&telefone,
		&cliente.Status,
		&cliente.Responsavel,
		&ultimoContato,
	)
	if err != nil {
		return Cliente{}, err
	}

	cliente.Telefone = ponteiroString(telefone)
	cliente.UltimoContato = ponteiroString(ultimoContato)
	return cliente, nil
}

func obterIDCliente(c *gin.Context) (int, bool) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil || id <= 0 {
		ResponderErro(c, http.StatusBadRequest, "ID de cliente inválido")
		return 0, false
	}
	return id, true
}

func consultarCliente(queryer clienteQueryRower, id int) (Cliente, error) {
	return scanCliente(queryer.QueryRow(`
		SELECT
			id,
			nome,
			empresa,
			email,
			telefone,
			status,
			responsavel,
			ultimo_contato
		FROM clientes
		WHERE id = ?
	`, id))
}

func normalizarCampoOpcional(valor *string) *string {
	if valor == nil {
		return nil
	}

	normalizado := strings.TrimSpace(*valor)
	if normalizado == "" {
		return nil
	}
	return &normalizado
}

func normalizarCriarCliente(entrada *CriarClienteRequest) {
	entrada.Nome = strings.TrimSpace(entrada.Nome)
	entrada.Empresa = strings.TrimSpace(entrada.Empresa)
	entrada.Email = normalizarEmail(entrada.Email)
	entrada.Status = strings.TrimSpace(entrada.Status)
	entrada.Responsavel = strings.TrimSpace(entrada.Responsavel)
	entrada.Telefone = normalizarCampoOpcional(entrada.Telefone)
	entrada.UltimoContato = normalizarCampoOpcional(entrada.UltimoContato)
}

func normalizarAtualizarCliente(entrada *AtualizarClienteRequest) {
	entrada.Nome = strings.TrimSpace(entrada.Nome)
	entrada.Empresa = strings.TrimSpace(entrada.Empresa)
	entrada.Email = normalizarEmail(entrada.Email)
	entrada.Status = strings.TrimSpace(entrada.Status)
	entrada.Responsavel = strings.TrimSpace(entrada.Responsavel)
	entrada.Telefone = normalizarCampoOpcional(entrada.Telefone)
	entrada.UltimoContato = normalizarCampoOpcional(entrada.UltimoContato)
}

func clienteEmailJaCadastrado(
	queryer clienteQueryRower,
	email string,
	ignorarID int,
) (bool, error) {
	var quantidade int
	err := queryer.QueryRow(`
		SELECT COUNT(*)
		FROM clientes
		WHERE LOWER(TRIM(email)) = ?
			AND id <> ?
	`, normalizarEmail(email), ignorarID).Scan(&quantidade)
	if err != nil {
		return false, err
	}
	return quantidade > 0, nil
}

func listarClientesHandler(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		linhas, err := db.Query(`
			SELECT
				id,
				nome,
				empresa,
				email,
				telefone,
				status,
				responsavel,
				ultimo_contato
			FROM clientes
			ORDER BY nome
		`)
		if err != nil {
			logDiagnosticoCliente(c, "clientes_list", "database_error")
			ResponderErro(c, http.StatusInternalServerError, "Erro ao consultar clientes")
			return
		}
		defer linhas.Close()

		clientes := []ClienteResponse{}
		for linhas.Next() {
			cliente, err := scanCliente(linhas)
			if err != nil {
				logDiagnosticoCliente(c, "clientes_list", "scan_error")
				ResponderErro(c, http.StatusInternalServerError, "Erro ao ler os dados dos clientes")
				return
			}
			clientes = append(clientes, converterClienteResponse(cliente))
		}
		if err := linhas.Err(); err != nil {
			logDiagnosticoCliente(c, "clientes_list", "iteration_error")
			ResponderErro(c, http.StatusInternalServerError, "Erro durante a leitura dos clientes")
			return
		}

		log.Printf(
			"event=clientes_list pid=%d request_id=%q method=%q route=%q result=ok count=%d",
			os.Getpid(),
			c.GetString(clienteRequestIDKey),
			c.Request.Method,
			c.FullPath(),
			len(clientes),
		)
		c.JSON(http.StatusOK, clientes)
	}
}

func obterClienteHandler(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, ok := obterIDCliente(c)
		if !ok {
			return
		}

		cliente, err := consultarCliente(db, id)
		if errors.Is(err, sql.ErrNoRows) {
			ResponderErro(c, http.StatusNotFound, "Cliente não encontrado")
			return
		}
		if err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao consultar cliente")
			return
		}

		c.JSON(http.StatusOK, converterClienteResponse(cliente))
	}
}

func criarClienteHandler(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		var entrada CriarClienteRequest
		if err := c.ShouldBindJSON(&entrada); err != nil {
			ResponderErro(c, http.StatusBadRequest, "Dados inválidos ou JSON malformado")
			return
		}

		normalizarCriarCliente(&entrada)
		if err := validarCriarCliente(entrada); err != nil {
			ResponderErro(c, http.StatusBadRequest, err.Error())
			return
		}

		tx, err := db.Begin()
		if err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao iniciar cadastro")
			return
		}
		defer tx.Rollback()

		duplicado, err := clienteEmailJaCadastrado(tx, entrada.Email, 0)
		if err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao verificar e-mail")
			return
		}
		if duplicado {
			ResponderErro(c, http.StatusConflict, "Este e-mail já está cadastrado")
			return
		}

		resultado, err := tx.Exec(`
			INSERT INTO clientes
				(nome, empresa, email, telefone, status, responsavel, ultimo_contato)
			VALUES (?, ?, ?, ?, ?, ?, ?)
		`,
			entrada.Nome,
			entrada.Empresa,
			entrada.Email,
			entrada.Telefone,
			entrada.Status,
			entrada.Responsavel,
			entrada.UltimoContato,
		)
		if err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao cadastrar cliente")
			return
		}

		id, err := resultado.LastInsertId()
		if err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao obter o ID do cliente cadastrado")
			return
		}

		cliente, err := consultarCliente(tx, int(id))
		if err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao consultar o cliente cadastrado")
			return
		}
		if err := tx.Commit(); err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao confirmar cadastro")
			return
		}

		c.JSON(http.StatusCreated, converterClienteResponse(cliente))
	}
}

func atualizarClienteHandler(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, ok := obterIDCliente(c)
		if !ok {
			return
		}

		var entrada AtualizarClienteRequest
		if err := c.ShouldBindJSON(&entrada); err != nil {
			ResponderErro(c, http.StatusBadRequest, "Dados inválidos ou JSON malformado")
			return
		}

		normalizarAtualizarCliente(&entrada)
		if err := validarAtualizarCliente(entrada); err != nil {
			ResponderErro(c, http.StatusBadRequest, err.Error())
			return
		}

		tx, err := db.Begin()
		if err != nil {
			logDiagnosticoCliente(c, "cliente_update", "transaction_begin_error")
			ResponderErro(c, http.StatusInternalServerError, "Erro ao iniciar atualização")
			return
		}
		defer tx.Rollback()

		var idExistente int
		err = tx.QueryRow("SELECT id FROM clientes WHERE id = ?", id).Scan(&idExistente)
		if errors.Is(err, sql.ErrNoRows) {
			logDiagnosticoCliente(c, "cliente_lookup", "not_found")
			ResponderErro(c, http.StatusNotFound, "Cliente não encontrado")
			return
		}
		if err != nil {
			logDiagnosticoCliente(c, "cliente_lookup", "database_error")
			ResponderErro(c, http.StatusInternalServerError, "Erro ao consultar cliente")
			return
		}
		logDiagnosticoCliente(c, "cliente_lookup", "found")

		duplicado, err := clienteEmailJaCadastrado(tx, entrada.Email, id)
		if err != nil {
			logDiagnosticoCliente(c, "cliente_email_check", "database_error")
			ResponderErro(c, http.StatusInternalServerError, "Erro ao verificar e-mail")
			return
		}
		if duplicado {
			ResponderErro(c, http.StatusConflict, "Este e-mail já está cadastrado")
			return
		}

		resultado, err := tx.Exec(`
			UPDATE clientes
			SET nome = ?, empresa = ?, email = ?, telefone = ?, status = ?,
				responsavel = ?, ultimo_contato = ?
			WHERE id = ?
		`,
			entrada.Nome,
			entrada.Empresa,
			entrada.Email,
			entrada.Telefone,
			entrada.Status,
			entrada.Responsavel,
			entrada.UltimoContato,
			id,
		)
		if err != nil {
			logDiagnosticoCliente(c, "cliente_update", "database_error")
			ResponderErro(c, http.StatusInternalServerError, "Erro ao atualizar cliente")
			return
		}

		afetados, err := resultado.RowsAffected()
		if err != nil {
			logDiagnosticoCliente(c, "cliente_update", "rows_affected_error")
			ResponderErro(c, http.StatusInternalServerError, "Erro ao verificar atualização")
			return
		}
		resultadoAtualizacao := "rows_affected"
		if afetados == 0 {
			resultadoAtualizacao = "zero_rows"
		}
		log.Printf(
			"event=cliente_update pid=%d request_id=%q method=%q route=%q result=%q rows_affected=%d",
			os.Getpid(),
			c.GetString(clienteRequestIDKey),
			c.Request.Method,
			c.FullPath(),
			resultadoAtualizacao,
			afetados,
		)
		if afetados == 0 {
			ResponderErro(c, http.StatusNotFound, "Cliente não encontrado")
			return
		}

		cliente, err := consultarCliente(tx, id)
		if err != nil {
			logDiagnosticoCliente(c, "cliente_update", "final_query_error")
			ResponderErro(c, http.StatusInternalServerError, "Erro ao consultar o cliente atualizado")
			return
		}
		if err := tx.Commit(); err != nil {
			logDiagnosticoCliente(c, "cliente_update", "commit_error")
			ResponderErro(c, http.StatusInternalServerError, "Erro ao confirmar atualização")
			return
		}

		log.Printf(
			"event=cliente_update pid=%d request_id=%q method=%q route=%q result=committed rows_affected=%d",
			os.Getpid(),
			c.GetString(clienteRequestIDKey),
			c.Request.Method,
			c.FullPath(),
			afetados,
		)
		c.JSON(http.StatusOK, converterClienteResponse(cliente))
	}
}

func excluirClienteHandler(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, ok := obterIDCliente(c)
		if !ok {
			return
		}

		tx, err := db.Begin()
		if err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao iniciar exclusão")
			return
		}
		defer tx.Rollback()

		var idExistente int
		err = tx.QueryRow("SELECT id FROM clientes WHERE id = ?", id).Scan(&idExistente)
		if errors.Is(err, sql.ErrNoRows) {
			ResponderErro(c, http.StatusNotFound, "Cliente não encontrado")
			return
		}
		if err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao consultar cliente")
			return
		}

		var possuiVinculos int
		err = tx.QueryRow(`
			SELECT
				EXISTS (SELECT 1 FROM vendas WHERE cliente_id = ?)
				OR EXISTS (SELECT 1 FROM oportunidades WHERE cliente_id = ?)
		`, id, id).Scan(&possuiVinculos)
		if err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao verificar vínculos do cliente")
			return
		}
		if possuiVinculos != 0 {
			ResponderErro(c, http.StatusConflict, "Cliente possui vendas ou oportunidades vinculadas; inative o cadastro em vez de excluí-lo")
			return
		}

		resultado, err := tx.Exec("DELETE FROM clientes WHERE id = ?", id)
		if err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao excluir cliente")
			return
		}
		afetados, err := resultado.RowsAffected()
		if err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao verificar exclusão")
			return
		}
		if afetados == 0 {
			ResponderErro(c, http.StatusNotFound, "Cliente não encontrado")
			return
		}
		if err := tx.Commit(); err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao confirmar exclusão")
			return
		}

		c.Status(http.StatusNoContent)
	}
}
