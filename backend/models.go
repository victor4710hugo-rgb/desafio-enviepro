package main

import "time"

type Usuario struct {
	ID        int       `json:"id"`
	Nome      string    `json:"nome"`
	Email     string    `json:"email"`
	SenhaHash string    `json:"-"`
	Papel     string    `json:"papel"`
	CriadoEm  time.Time `json:"criado_em"`
	ID           int       `json:"id"`
	Nome         string    `json:"nome"`
	Email        string    `json:"email"`
	SenhaHash    string    `json:"-"`
	Papel        string    `json:"papel"`
	CriadoEm     time.Time `json:"criado_em"`
	TokenVersion int       `json:"-"`
}

type UsuarioResponse struct {
	ID       int       `json:"id"`
	Nome     string    `json:"nome"`
	Email    string    `json:"email"`
	Papel    string    `json:"papel"`
	CriadoEm time.Time `json:"criado_em"`
}

type Cliente struct {
	ID            int     `json:"id"`
	Nome          string  `json:"nome"`
	Empresa       string  `json:"empresa"`
	Email         string  `json:"email"`
	Telefone      *string `json:"telefone"`
	Status        string  `json:"status"`
	Responsavel   string  `json:"responsavel"`
	UltimoContato *string `json:"ultimo_contato"`
}

type CriarClienteRequest struct {
	Nome          string  `json:"nome"`
	Empresa       string  `json:"empresa"`
	Email         string  `json:"email"`
	Telefone      *string `json:"telefone"`
	Status        string  `json:"status"`
	Responsavel   string  `json:"responsavel"`
	UltimoContato *string `json:"ultimo_contato"`
}

type AtualizarClienteRequest struct {
	Nome          string  `json:"nome"`
	Empresa       string  `json:"empresa"`
	Email         string  `json:"email"`
	Telefone      *string `json:"telefone"`
	Status        string  `json:"status"`
	Responsavel   string  `json:"responsavel"`
	UltimoContato *string `json:"ultimo_contato"`
}

type ClienteResponse struct {
	ID            int     `json:"id"`
	Nome          string  `json:"nome"`
	Empresa       string  `json:"empresa"`
	Email         string  `json:"email"`
	Telefone      *string `json:"telefone"`
	Status        string  `json:"status"`
	Responsavel   string  `json:"responsavel"`
	UltimoContato *string `json:"ultimo_contato"`
}
