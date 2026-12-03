package main

import "github.com/gin-gonic/gin"

// ResponderErro encerra a cadeia de handlers e devolve um erro no formato
// JSON padronizado da API.
//
// O handler que chamar esta função ainda deve executar return para encerrar
// seu próprio fluxo de execução.
func ResponderErro(c *gin.Context, status int, msg string) {
	c.AbortWithStatusJSON(status, gin.H{
		"erro": msg,
	})
}
