package main

import (
	"database/sql"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
	_ "modernc.org/sqlite"
)

func main() {
	if err := godotenv.Load("../.env"); err != nil {
		log.Fatal("Erro ao carregar ../.env:", err)
	}
	if _, err := obterJWTSecret(); err != nil {
		log.Fatal(err)
	}

	// Abre o banco SQLite. Se não existir, será criado.
	db, err := sql.Open("sqlite", "./crm.db")
	if err != nil {
		log.Fatal("Erro ao abrir banco:", err)
	}
	defer db.Close()

	db.SetMaxOpenConns(1)

	if err := db.Ping(); err != nil {
		log.Fatal("Erro ao conectar ao banco:", err)
	}

	log.Println("Banco SQLite conectado!")

	// Cria as tabelas do CRM.
	if err := criarTabelas(db); err != nil {
		log.Fatal("Erro ao criar tabelas:", err)
	}

	if err := criarAdminInicial(db); err != nil {
		log.Fatal("Erro ao criar administrador inicial:", err)
	}

	if err := popularBanco(db); err != nil {
		log.Fatal("Erro ao popular banco:", err)
	}

	router := configurarRotas(db)

	log.Println("Servidor iniciado em http://localhost:8080")

	if err := router.Run(":8080"); err != nil {
		log.Fatal("Erro ao iniciar servidor:", err)
	}
}

func configurarRotas(db *sql.DB) *gin.Engine {
	// Configura o servidor Gin.
	router := gin.Default()
	router.NoRoute(func(c *gin.Context) {
		ResponderErro(c, http.StatusNotFound, "Rota não encontrada")
	})

	if err := router.SetTrustedProxies(nil); err != nil {
		log.Fatal("Erro ao configurar proxies:", err)
	}

	config := cors.DefaultConfig()
	config.AllowOrigins = []string{"http://localhost:3000"}
	config.AllowMethods = []string{
		"GET", "POST", "PUT", "DELETE", "OPTIONS",
	}
	config.AllowHeaders = []string{
		"Origin", "Content-Type", "Accept", "Authorization",
	}
	router.Use(cors.New(config))

	router.POST("/auth/login", loginHandler(db))
	router.Use(Auth(db))

	router.GET("/auth/me", authMeHandler())
	registrarRotasUsuarios(router, db)

	// Rota inicial para verificar se a API está funcionando.
	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status":  "online",
			"message": "API EnviePro funcionando!",
		})
	})

	// Lista todos os clientes cadastrados.
	router.GET("/clientes", func(c *gin.Context) {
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
			ResponderErro(c, http.StatusInternalServerError, "Erro ao consultar clientes")
			return
		}
		defer linhas.Close()

		clientes := []gin.H{}

		for linhas.Next() {
			var id int
			var nome, empresa, email string
			var telefone, status, responsavel, ultimoContato sql.NullString

			err := linhas.Scan(
				&id,
				&nome,
				&empresa,
				&email,
				&telefone,
				&status,
				&responsavel,
				&ultimoContato,
			)

			if err != nil {
				ResponderErro(c, http.StatusInternalServerError, "Erro ao ler os dados dos clientes")
				return
			}

			clientes = append(clientes, gin.H{
				"id":             id,
				"nome":           nome,
				"empresa":        empresa,
				"email":          email,
				"telefone":       telefone.String,
				"status":         status.String,
				"responsavel":    responsavel.String,
				"ultimo_contato": ultimoContato.String,
			})
		}

		if err := linhas.Err(); err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro durante a leitura dos clientes")
			return
		}

		c.JSON(http.StatusOK, clientes)
	})

	// Apresenta o resumo das oportunidades por etapa do funil.
	router.GET("/funil", func(c *gin.Context) {
		linhas, err := db.Query(`
			SELECT
				etapa_funil,
				COUNT(*) AS quantidade,
				SUM(valor) AS valor_total
			FROM oportunidades
			GROUP BY etapa_funil
			ORDER BY CASE etapa_funil
				WHEN 'Prospecção' THEN 1
				WHEN 'Qualificação' THEN 2
				WHEN 'Proposta' THEN 3
				WHEN 'Negociação' THEN 4
				WHEN 'Fechada' THEN 5
				ELSE 6
			END
		`)

		if err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao consultar o funil de oportunidades")
			return
		}
		defer linhas.Close()

		etapas := []gin.H{}

		for linhas.Next() {
			var etapa string
			var quantidade int
			var valorTotal float64

			if err := linhas.Scan(&etapa, &quantidade, &valorTotal); err != nil {
				ResponderErro(c, http.StatusInternalServerError, "Erro ao ler os dados do funil")
				return
			}

			etapas = append(etapas, gin.H{
				"etapa":       etapa,
				"quantidade":  quantidade,
				"valor_total": valorTotal,
			})
		}

		if err := linhas.Err(); err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro durante a leitura do funil")
			return
		}

		c.JSON(http.StatusOK, etapas)
	})

	// Lista as oportunidades com os dados de contato dos respectivos clientes.
	router.GET("/oportunidades", func(c *gin.Context) {
		linhas, err := db.Query(`
			SELECT
				o.id,
				o.cliente_id,
				o.titulo,
				o.etapa_funil,
				o.valor,
				o.data_criacao,
				c.nome,
				c.empresa,
				c.email,
				c.telefone
			FROM oportunidades o
			INNER JOIN clientes c ON c.id = o.cliente_id
			ORDER BY CASE o.etapa_funil
				WHEN 'Prospecção' THEN 1
				WHEN 'Qualificação' THEN 2
				WHEN 'Proposta' THEN 3
				WHEN 'Negociação' THEN 4
				WHEN 'Fechada' THEN 5
				ELSE 6
			END, c.nome
		`)

		if err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao consultar as oportunidades")
			return
		}
		defer linhas.Close()

		oportunidades := []gin.H{}

		for linhas.Next() {
			var id, clienteID int
			var titulo, etapa, dataCriacao string
			var valor float64
			var clienteNome, clienteEmpresa, clienteEmail string
			var clienteTelefone sql.NullString

			err := linhas.Scan(
				&id,
				&clienteID,
				&titulo,
				&etapa,
				&valor,
				&dataCriacao,
				&clienteNome,
				&clienteEmpresa,
				&clienteEmail,
				&clienteTelefone,
			)

			if err != nil {
				ResponderErro(c, http.StatusInternalServerError, "Erro ao ler os dados das oportunidades")
				return
			}

			oportunidades = append(oportunidades, gin.H{
				"id":               id,
				"cliente_id":       clienteID,
				"titulo":           titulo,
				"etapa":            etapa,
				"valor":            valor,
				"data_criacao":     dataCriacao,
				"cliente_nome":     clienteNome,
				"cliente_empresa":  clienteEmpresa,
				"cliente_email":    clienteEmail,
				"cliente_telefone": clienteTelefone.String,
			})
		}

		if err := linhas.Err(); err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro durante a leitura das oportunidades")
			return
		}

		c.JSON(http.StatusOK, oportunidades)
	})

	// Retorna o resumo das vendas do mês atual.
	router.GET("/vendas/resumo", func(c *gin.Context) {
		agora := time.Now()

		inicioMes := time.Date(
			agora.Year(),
			agora.Month(),
			1,
			0, 0, 0, 0,
			agora.Location(),
		)

		inicioProximoMes := inicioMes.AddDate(0, 1, 0)

		var quantidade int
		var totalVendido float64
		var ticketMedio float64

		err := db.QueryRow(`
			SELECT
				COUNT(*),
				COALESCE(SUM(valor), 0),
				COALESCE(AVG(valor), 0)
			FROM vendas
			WHERE date(data) >= date(?)
			  AND date(data) < date(?)
		`,
			inicioMes.Format("2006-01-02"),
			inicioProximoMes.Format("2006-01-02"),
		).Scan(
			&quantidade,
			&totalVendido,
			&ticketMedio,
		)

		if err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao consultar o resumo das vendas")
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"mes_referencia":    inicioMes.Format("2006-01"),
			"total_vendido":     totalVendido,
			"quantidade_vendas": quantidade,
			"ticket_medio":      ticketMedio,
		})
	})

	// Lista todas as vendas com os respectivos clientes.
	router.GET("/vendas", func(c *gin.Context) {
		linhas, err := db.Query(`
			SELECT
				v.id,
				v.cliente_id,
				c.nome,
				v.valor,
				v.data,
				v.produto
			FROM vendas v
			INNER JOIN clientes c ON c.id = v.cliente_id
			ORDER BY v.data DESC
		`)

		if err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro ao consultar as vendas")
			return
		}

		defer linhas.Close()

		vendas := []gin.H{}

		for linhas.Next() {
			var id int
			var clienteID int
			var cliente string
			var valor float64
			var data string
			var produto string

			err := linhas.Scan(
				&id,
				&clienteID,
				&cliente,
				&valor,
				&data,
				&produto,
			)

			if err != nil {
				ResponderErro(c, http.StatusInternalServerError, "Erro ao ler os dados das vendas")
				return
			}

			vendas = append(vendas, gin.H{
				"id":         id,
				"cliente_id": clienteID,
				"cliente":    cliente,
				"valor":      valor,
				"data":       data,
				"produto":    produto,
			})
		}

		if err := linhas.Err(); err != nil {
			ResponderErro(c, http.StatusInternalServerError, "Erro durante a leitura das vendas")
			return
		}

		c.JSON(http.StatusOK, vendas)
	})

	return router
}

func criarTabelas(db *sql.DB) error {
	schemas := []string{
		`CREATE TABLE IF NOT EXISTS clientes (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			nome TEXT NOT NULL,
			empresa TEXT NOT NULL,
			email TEXT NOT NULL,
			telefone TEXT,
			status TEXT NOT NULL,
			responsavel TEXT NOT NULL,
			ultimo_contato DATE
		);`,

		`CREATE TABLE IF NOT EXISTS oportunidades (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			cliente_id INTEGER NOT NULL,
			titulo TEXT NOT NULL,
			etapa_funil TEXT NOT NULL,
			valor REAL NOT NULL,
			data_criacao DATE NOT NULL,
			FOREIGN KEY (cliente_id) REFERENCES clientes(id)
		);`,

		`CREATE TABLE IF NOT EXISTS vendas (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			cliente_id INTEGER NOT NULL,
			valor REAL NOT NULL,
			data DATE NOT NULL,
			produto TEXT NOT NULL,
			FOREIGN KEY (cliente_id) REFERENCES clientes(id)
		);`,

		`CREATE TABLE IF NOT EXISTS usuarios (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			nome TEXT NOT NULL,
			email TEXT NOT NULL UNIQUE,
			senha_hash TEXT NOT NULL,
			papel TEXT NOT NULL CHECK (papel IN ('admin', 'vendedor', 'consulta')),
			criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
			token_version INTEGER NOT NULL DEFAULT 0
		);`,
	}

	for _, schema := range schemas {
		if _, err := db.Exec(schema); err != nil {
			return err
		}
	}

	colunas, err := db.Query("PRAGMA table_info(usuarios)")
	if err != nil {
		return err
	}

	tokenVersionExiste := false
	for colunas.Next() {
		var cid, notNull, primaryKey int
		var nome, tipo string
		var valorPadrao sql.NullString
		if err := colunas.Scan(&cid, &nome, &tipo, &notNull, &valorPadrao, &primaryKey); err != nil {
			colunas.Close()
			return err
		}
		if nome == "token_version" {
			tokenVersionExiste = true
		}
	}
	if err := colunas.Err(); err != nil {
		colunas.Close()
		return err
	}
	if err := colunas.Close(); err != nil {
		return err
	}

	if !tokenVersionExiste {
		if _, err := db.Exec(
			"ALTER TABLE usuarios ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0",
		); err != nil {
			return err
		}
	}

	if err := migrarPapelConsultaUsuarios(db); err != nil {
		return err
	}

	return nil
}

func migrarPapelConsultaUsuarios(db *sql.DB) error {
	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var schema string
	if err := tx.QueryRow(
		"SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'usuarios'",
	).Scan(&schema); err != nil {
		return err
	}
	if strings.Contains(schema, "'consulta'") {
		return nil
	}

	var sequencia int64
	err = tx.QueryRow(
		"SELECT seq FROM sqlite_sequence WHERE name = 'usuarios'",
	).Scan(&sequencia)
	if err != nil && err != sql.ErrNoRows {
		return err
	}

	if _, err := tx.Exec(`
		CREATE TABLE usuarios_consulta_migracao (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			nome TEXT NOT NULL,
			email TEXT NOT NULL UNIQUE,
			senha_hash TEXT NOT NULL,
			papel TEXT NOT NULL CHECK (papel IN ('admin', 'vendedor', 'consulta')),
			criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
			token_version INTEGER NOT NULL DEFAULT 0
		)
	`); err != nil {
		return err
	}

	if _, err := tx.Exec(`
		INSERT INTO usuarios_consulta_migracao
			(id, nome, email, senha_hash, papel, criado_em, token_version)
		SELECT id, nome, email, senha_hash, papel, criado_em, token_version
		FROM usuarios
	`); err != nil {
		return err
	}

	if _, err := tx.Exec("DROP TABLE usuarios"); err != nil {
		return err
	}
	if _, err := tx.Exec(
		"ALTER TABLE usuarios_consulta_migracao RENAME TO usuarios",
	); err != nil {
		return err
	}

	resultado, err := tx.Exec(`
		UPDATE sqlite_sequence
		SET seq = CASE WHEN seq < ? THEN ? ELSE seq END
		WHERE name = 'usuarios'
	`, sequencia, sequencia)
	if err != nil {
		return err
	}
	afetados, err := resultado.RowsAffected()
	if err != nil {
		return err
	}
	if afetados == 0 {
		if _, err := tx.Exec(
			"INSERT INTO sqlite_sequence (name, seq) VALUES ('usuarios', ?)",
			sequencia,
		); err != nil {
			return err
		}
	}

	return tx.Commit()
}
