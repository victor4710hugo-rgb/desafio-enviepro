Persistência SQLite: EnviePro CRM

Veredicto

Para o volume atual (dezenas de linhas, um processo), a configuração funciona. O risco está no que ela não faz:


Integridade: sem foreign_keys, as FKs são apenas decoração. Um DELETE /clientes/:id deixa oportunidades e vendas órfãs.

Dinheiro em REAL: soma e conciliação divergem em centavos.

Schema por CREATE IF NOT EXISTS + migrações ad hoc: não há versão do banco, então toda mudança futura depende de detectar o estado por inspeção.

Operação: a migração que recria usuarios é correta hoje, mas se torna perigosa no momento em que PRAGMA foreign_keys for ligado e existirem tabelas filhas de usuarios (por exemplo interacoes_cliente).


Há ainda um detalhe do schema relevante para a revisão de RBAC: clientes.responsavel existe, mas muito provavelmente como texto livre (nome), não como FK para usuarios. Propriedade por carteira com nome em texto é frágil (renomeações, homônimos).


1. Concorrência e SetMaxOpenConns(1)

Prós e contras do pool de 1 conexão

Prós


Não há SQLITE_BUSY entre conexões do mesmo processo, porque existe só uma.

Não há conflito de promoção de lock (leitura que vira escrita).

Fica fácil de racinar, e os PRAGMAs por conexão se aplicam à única conexão.

Banco :memory: nos testes funciona, já que cada conexão teria o seu banco em memória.


Contras


Tudo é serializado, leituras inclusive. O Auth entra na fila atrás de qualquer agregação de /funil ou /vendas/resumo. A vazão é aproximadamente 1 / duração da query mais lenta.

Deadlock por aninhamento: com uma conexão, qualquer código que mantenha *sql.Rows aberto ou um *sql.Tx aberto e faça outra consulta em db trava para sempre. O padrão clássico é for rows.Next() { db.QueryRow(...) }. Faça um grep nos handlers que enriquecem listas por cliente_id.

Cliente lento segura o banco: se um handler escreve o JSON enquanto itera rows, um cliente de rede lento mantém a única conexão ocupada. Faça o scan para um slice, feche o rows, e só então responda.

Sem Context, uma requisição cancelada continua esperando a conexão. Use QueryContext/ExecContext/BeginTx com c.Request.Context(), para o cancelamento tirar a goroutine da fila.

PRAGMAs por conexão: foreign_keys e busy_timeout valem por conexão. Se a conexão for recriada (erro driver.ErrBadConn), um db.Exec("PRAGMA ...") avulso é perdido. Por isso devem ir no DSN.


WAL e busy_timeout

PRAGMA	Escopo	O que faz	Observações
journal_mode=WAL	Persistente no arquivo	Leitores não bloqueiam o escritor e vice-versa; commits mais baratos.	Cria crm.db-wal e crm.db-shm: backup deve usar VACUUM INTO ou .backup, não cópia do .db. Não funciona em sistemas de arquivos de rede. Bind mounts do Docker Desktop podem dar problema. Um leitor muito longo impede o checkpoint e o -wal cresce.
busy_timeout=5000	Por conexão	Espera até 5 s por um lock antes de devolver SQLITE_BUSY.	Com 1 conexão quase não dispara. Protege contra outros processos (CLI sqlite3, job de backup, segunda instância).
synchronous=NORMAL	Por conexão	Em WAL, evita fsync a cada commit.	Seguro contra crash da aplicação. Numa queda de energia pode perder os últimos commits, mas não corrompe. Se nenhum commit pode ser perdido, fique com FULL.
foreign_keys=ON	Por conexão	Aplica FKs.	É no-op dentro de transação, então precisa estar no DSN.

Atenção: com SetMaxOpenConns(1), WAL sozinho não aumenta a concorrência, porque ainda existe uma só conexão. O ganho é commits mais baratos e a possibilidade de separar pools.

go
dsn := "file:./crm.db" +
	"?_pragma=busy_timeout(5000)" + // primeiro: vale para os PRAGMAs seguintes
	"&_pragma=journal_mode(WAL)" +
	"&_pragma=synchronous(NORMAL)" +
	"&_pragma=foreign_keys(1)"
db, err := sql.Open("sqlite", dsn)
db.SetMaxOpenConns(1)

Quando várias conexões são seguras e quando dão SQLITE_BUSY

Cenário	Resultado
Vários leitores em WAL	Seguro, sem bloqueio.
Leitores e um escritor em WAL	Seguro: leitor vê um snapshot e o escritor segue.
Dois escritores	O segundo espera até busy_timeout; passou disso, SQLITE_BUSY.
Transação deferred que lê e depois escreve, com outro commit no meio	SQLITE_BUSY_SNAPSHOT imediato, o timeout não ajuda. Solução: transações que vão escrever devem começar com BEGIN IMMEDIATE (_txlock=immediate no DSN do pool de escrita; confirme o suporte na versão do modernc no go.mod, ou emita BEGIN IMMEDIATE manualmente via db.Conn).
Modo padrão (rollback journal) com várias conexões	Leitor bloqueia o commit do escritor e vice-versa: BUSY frequente.
wal_checkpoint(TRUNCATE) com leitores ativos	Pode devolver BUSY. O auto-checkpoint padrão não bloqueia.

SQLITE_LOCKED só ocorre com cache compartilhado (cache=shared), que deve ser evitado.

Recomendação


Mantenha SetMaxOpenConns(1) por ora, pois a latência de uma consulta por chave é de microssegundos. Aplique os PRAGMAs no DSN e passe Context em todas as queries.

Meça antes de dividir. Exponha db.Stats() (WaitCount, WaitDuration, InUse). Se a espera crescer, divida em dois pools:

escrita: MaxOpenConns(1), _txlock=immediate;

leitura: MaxOpenConns(N) (4 a 8), com _pragma=query_only(1), e é nele que o Auth roda.

A consistência é preservada: depois do commit, uma leitura nova em outra conexão já enxerga o dado, então um bump de token_version vale na requisição seguinte.



Mapeie SQLITE_BUSY para 503 (com Retry-After), não para 500 nem 401. Isso evita o logout automático do frontend por um soluço do banco.

Rode PRAGMA optimize no encerramento e considere checkpoint no shutdown gracioso.



2. Integridade referencial e tipos

Por que a FK não é aplicada

O SQLite mantém a aplicação de FKs desligada por padrão (compatibilidade histórica). O PRAGMA foreign_keys é por conexão. Sem ele, a cláusula REFERENCES é só documentação.

O que acontece hoje em DELETE /clientes/:id


O DELETE sempre funciona, mesmo com oportunidades e vendas ligadas.

Ficam linhas órfãs (cliente_id apontando para um cliente inexistente).

Os números divergem: INNER JOIN esconde as órfãs, enquanto um COUNT/SUM direto em oportunidades/vendas as inclui. O funil e o resumo de vendas podem discordar da listagem.

Pior: se clientes.id for INTEGER PRIMARY KEY sem AUTOINCREMENT, o SQLite pode reaproveitar o maior rowid depois de excluir esse registro. Um cliente novo herdaria silenciosamente o histórico de vendas do cliente excluído. Verifique o DDL das três tabelas.


Como ligar com segurança


Inventarie os órfãos antes: PRAGMA foreign_key_check; (ou LEFT JOIN ... WHERE c.id IS NULL). Ligar a FK não valida linhas existentes, mas qualquer UPDATE futuro nelas falhará.

Decida a política de exclusão (⚖ produto):

vendas: ON DELETE RESTRICT. Histórico financeiro não deve sumir. O DELETE falha com SQLITE_CONSTRAINT_FOREIGNKEY, que o tradutor de erros já mapeia para 409.

oportunidades: RESTRICT ou CASCADE, conforme o negócio.

Melhor para CRM: exclusão lógica (excluido_em) mais rotina de anonimização para pedidos de eliminação da LGPD.



O SQLite não altera FKs com ALTER TABLE. Mudar ON DELETE, NOT NULL ou CHECK exige recriar a tabela (ver seção 4).

Faça o DELETE do handler mapear o erro para 409 (por exemplo “cliente possui vendas/oportunidades”), e não 500.


Valores monetários em REAL

REAL é ponto flutuante IEEE-754 binário. 0.1 + 0.2 vale 0.30000000000000004, e em JavaScript 1.005 * 100 vale 100.49999999999999. Em SUM, comparações e conciliação isso gera diferenças de centavos, que não aparecem na tela (o arredondamento esconde) mas aparecem em totais, HAVING, exportações e auditoria. Não é só estética.

Correção: guarde centavos como INTEGER (valor_centavos), converta nas bordas e use int64 em Go. Ao converter de entrada decimal, faça parse da string (ou math.Round(v*100)), nunca truncamento. Para não quebrar o frontend, faça a migração em duas etapas (expandir e depois contrair): adicione valor_centavos com backfill (CAST(ROUND(valor * 100) AS INTEGER)), exponha ambos os campos na API por um tempo e só depois remova valor.

Datas como texto

Texto ISO-8601 é a prática correta no SQLite (ordena lexicograficamente e funciona com date()/strftime()). Os riscos são outros:


Afinidade: o tipo declarado DATE tem afinidade NUMERIC. Um valor como 20261201 ou 2026 é convertido para inteiro. Use TEXT e valide o formato.

Restrição de formato: CHECK (ultimo_contato IS NULL OR date(ultimo_contato) IS ultimo_contato). Use IS, não =: date('lixo') devolve NULL, NULL = x também é NULL, e um CHECK com resultado NULL passa.

Formato do driver: não passe time.Time direto nos argumentos (o modernc serializa em um formato próprio, a menos que use _time_format=sqlite). Formate explicitamente. Além disso, o modernc costuma converter colunas declaradas DATE/DATETIME/TIMESTAMP em time.Time na leitura, então confira o formato que a API devolve (2026-12-01 vs 2026-12-01T00:00:00Z).

Datas “de negócio” (sem hora) devem ser interpretadas no fuso America/Sao_Paulo, como já combinado para ultimo_contato.


Outras restrições baratas


usuarios.email UNIQUE é sensível a maiúsculas por padrão. O login normaliza, mas o banco não garante: use COLLATE NOCASE ou CHECK (email = lower(email)).

cliente_id NOT NULL, CHECK (valor_centavos >= 0), e CHECK (ou tabela de apoio) para status e etapa_funil.

STRICT (SQLite ≥ 3.37, que o modernc recente embute): impõe os tipos declarados. Ele não aceita DATE/DATETIME como nome de tipo, então use TEXT. Confirme com SELECT sqlite_version().

responsavel_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL, com backfill pelo nome (revisando manualmente os que não casarem), e a coluna de texto some depois.



3. Índices

Princípios: indexe pelas queries reais, lembre que cada índice encarece a escrita, valide com EXPLAIN QUERY PLAN, e rode PRAGMA optimize (ou ANALYZE) depois de criar índices.

sql
-- FKs: com foreign_keys=ON, todo DELETE/UPDATE no pai varre a tabela filha;
-- sem índice na coluna filha vira full scan. Também atendem "consultas por cliente_id".
CREATE INDEX IF NOT EXISTS idx_oportunidades_cliente ON oportunidades (cliente_id);
CREATE INDEX IF NOT EXISTS idx_vendas_cliente_data  ON vendas (cliente_id, data DESC);

-- Funil: GROUP BY etapa_funil com COUNT/SUM; índice cobrindo evita ler a tabela
-- e a ordenação temporária. Vale quando a tabela passar de alguns milhares de linhas.
CREATE INDEX IF NOT EXISTS idx_oportunidades_etapa_valor ON oportunidades (etapa_funil, valor);

-- Vendas por mês e por período: filtro por faixa de data (data >= ? AND data < ?)
-- e soma coberta pelo índice. strftime() na coluna impede usar o índice em filtros,
-- então filtre por faixa em vez de por função.
CREATE INDEX IF NOT EXISTS idx_vendas_data_valor ON vendas (data, valor);

-- Dashboard "sem contato há mais de 15 dias" (ultimo_contato < ? OR IS NULL):
-- só compensa com muitos clientes e quando a maioria NÃO está atrasada.
CREATE INDEX IF NOT EXISTS idx_clientes_ultimo_contato ON clientes (ultimo_contato);

-- Depois do responsavel_id (carteira) e da regra de propriedade:
CREATE INDEX IF NOT EXISTS idx_clientes_responsavel ON clientes (responsavel_id);

Quando as colunas virarem valor_centavos, os índices acompanham a coluna nova.

O que não indexar, e por quê

Candidato	Motivo para não criar
usuarios (qualquer índice novo)	WHERE id = ? usa a PK e email UNIQUE já cria índice.
clientes.nome para busca LIKE '%termo%'	O curinga à esquerda impede o uso de qualquer B-tree. Se a busca crescer, use FTS5 (o modernc o inclui). Um índice (nome COLLATE NOCASE) só ajuda busca por prefixo e ORDER BY nome.
clientes.status isolado	Baixa cardinalidade: o planner tende a ignorá-lo. Se o filtro real for status + ordenação, use composto (status, nome COLLATE NOCASE).
oportunidades.valor, vendas.produto	Nenhuma query filtra por eles hoje.

Integridade de unicidade (decisão de produto, não desempenho): se o e-mail do cliente deve ser único, use um índice parcial CREATE UNIQUE INDEX ... ON clientes (email COLLATE NOCASE) WHERE email IS NOT NULL AND email <> '' depois de limpar duplicatas.


4. Transações e evolução de schema

Avaliação de migrarPapelConsultaUsuarios

O que está certo


DDL é transacional no SQLite, então a recriação é atômica, com defer tx.Rollback().

A ordem (criar nova tabela, copiar, DROP da original, RENAME da nova) é a recomendada pela documentação. Renomear a antiga antes de criar a nova reescreveria as FKs filhas para o nome errado.

Ajustar sqlite_sequence preserva a regra de não reutilizar IDs.


Riscos

#	Risco	Detalhe
1	DROP TABLE com foreign_keys=ON	O DROP faz um DELETE implícito de todas as linhas, o que dispara as ações das FKs filhas (CASCADE/SET NULL) e pode apagar dados em silêncio. Hoje não há tabela filha de usuarios e as FKs estão desligadas, então é inofensivo. Isso muda quando o DSN ligar foreign_keys e entrarem interacoes_cliente.usuario_id, sessoes etc.
2	PRAGMA foreign_keys não muda dentro de transação	O OFF precisa ser executado antes do Begin, na mesma conexão (db.Conn(ctx)), e restaurado depois do commit. Dentro da transação, rode PRAGMA foreign_key_check e aborte se houver linhas.
3	DROP TABLE apaga índices e gatilhos da tabela	Os gatilhos de proteção do último admin (e qualquer índice futuro de usuarios) somem. Recrie-os na própria migração.
4	INSERT ... SELECT *	Depende da ordem das colunas. token_version entrou por ALTER ADD COLUMN, então fica no fim na tabela antiga. Use lista explícita de colunas nos dois lados.
5	Idempotência	Confirme que a migração só roda quando o CHECK antigo está presente (por exemplo, olhando sqlite_master.sql).
6	Sem backup prévio	Migração destrutiva deve começar com VACUUM INTO 'crm.db.bak-<timestamp>', que gera um snapshot consistente mesmo em WAL.
7	sqlite_sequence	Preserve o seq antigo (ele pode ser maior que MAX(id) se o último ID foi excluído). Depois do RENAME o SQLite atualiza o nome da linha; confirme que não sobrou linha duplicada.
8	Corrida entre instâncias	Irrelevante com um processo. Com mais de um, use BEGIN IMMEDIATE e reavalie a versão dentro da transação.

Mecanismo de versionamento recomendado

PRAGMA user_version + arquivos embutidos + um executor pequeno. Justificativa: user_version é um inteiro no cabeçalho do banco e é transacional (é revertido junto com a migração). Não exige dependência nem tabela extra. A alternativa schema_migrations só compensa se você quiser histórico (nome, data, checksum para detectar migração editada), e goose/golang-migrate fazem sentido quando houver mais gente mexendo no schema.

Regras do esquema:


Migrações numeradas e imutáveis depois de aplicadas, só para frente (a reversão é o backup).

O banco mais novo que o binário impede o boot (proteção contra downgrade).

O código legado atual (criarTabelas + migrarPapelConsultaUsuarios) vira a migração 0001, congelada. Bancos antigos têm user_version = 0 e rodam a 0001; bancos novos também.


go
type DBTX interface {
	ExecContext(ctx context.Context, q string, args ...any) (sql.Result, error)
	QueryContext(ctx context.Context, q string, args ...any) (*sql.Rows, error)
	QueryRowContext(ctx context.Context, q string, args ...any) *sql.Row
}

type migracao struct {
	versao int
	nome   string
	fkOff  bool // recriação de tabela: foreign_keys=OFF fora da transação
	up     func(ctx context.Context, q DBTX) error
}

func migrar(ctx context.Context, db *sql.DB, migs []migracao) error {
	conn, err := db.Conn(ctx) // no startup, com 1 conexão, ela é exclusiva
	if err != nil {
		return err
	}
	defer conn.Close()

	var atual int
	if err := conn.QueryRowContext(ctx, `PRAGMA user_version`).Scan(&atual); err != nil {
		return err
	}
	if n := len(migs); n > 0 && atual > migs[n-1].versao {
		return fmt.Errorf("banco na versão %d, binário conhece até %d", atual, migs[n-1].versao)
	}
	for _, m := range migs {
		if m.versao <= atual {
			continue
		}
		if err := aplicar(ctx, conn, m); err != nil {
			return fmt.Errorf("migração %04d_%s: %w", m.versao, m.nome, err)
		}
	}
	return nil
}

func aplicar(ctx context.Context, conn *sql.Conn, m migracao) (err error) {
	if m.fkOff {
		if _, err = conn.ExecContext(ctx, `PRAGMA foreign_keys = OFF`); err != nil {
			return err
		}
		defer func() {
			if _, e := conn.ExecContext(ctx, `PRAGMA foreign_keys = ON`); err == nil {
				err = e
			}
		}()
	}
	if _, err = conn.ExecContext(ctx, `BEGIN IMMEDIATE`); err != nil {
		return err
	}
	defer func() {
		if err != nil {
			_, _ = conn.ExecContext(ctx, `ROLLBACK`)
		}
	}()

	if err = m.up(ctx, conn); err != nil {
		return err
	}
	if m.fkOff {
		var viol bool
		if viol, err = temViolacaoFK(ctx, conn); err != nil {
			return err
		}
		if viol {
			return errors.New("foreign_key_check encontrou violações")
		}
	}
	if _, err = conn.ExecContext(ctx, fmt.Sprintf(`PRAGMA user_version = %d`, m.versao)); err != nil {
		return err
	}
	_, err = conn.ExecContext(ctx, `COMMIT`)
	return err
}

// Fecha o rows antes de voltar: com uma só conexão, COMMIT com rows aberto travaria.
func temViolacaoFK(ctx context.Context, q DBTX) (bool, error) {
	rows, err := q.QueryContext(ctx, `PRAGMA foreign_key_check`)
	if err != nil {
		return false, err
	}
	defer rows.Close()
	temLinha := rows.Next()
	return temLinha, rows.Err()
}

Um exemplo de recriação (migração com fkOff), já com FK RESTRICT, centavos, tipos estritos e data validada:

sql
CREATE TABLE vendas_nova (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente_id     INTEGER NOT NULL REFERENCES clientes(id) ON DELETE RESTRICT,
  valor_centavos INTEGER NOT NULL CHECK (valor_centavos >= 0),
  data           TEXT    NOT NULL CHECK (date(data) IS data),
  produto        TEXT    NOT NULL
) STRICT;

INSERT INTO vendas_nova (id, cliente_id, valor_centavos, data, produto)
SELECT id, cliente_id, CAST(ROUND(valor * 100) AS INTEGER), data, produto FROM vendas;

DROP TABLE vendas;
ALTER TABLE vendas_nova RENAME TO vendas;
CREATE INDEX idx_vendas_cliente_data ON vendas (cliente_id, data DESC);
CREATE INDEX idx_vendas_data_valor   ON vendas (data, valor_centavos);

Faça uma recriação por tabela, juntando todas as mudanças que ela precisa (centavos, CHECK, NOT NULL, responsavel_id). Recriar a mesma tabela várias vezes só multiplica o risco.

Testes do mecanismo:


subir um banco a partir de um fixture do schema legado (usuarios sem consulta e sem token_version, linhas de exemplo), rodar migrar e conferir schema, dados preservados e foreign_key_check vazio;

rodar migrar duas vezes (idempotência);

banco com user_version maior que o do binário deve recusar o boot;

migração que falha no meio deve deixar o banco intacto (versão e dados anteriores).



Roteiro sugerido

Fase	Itens	Risco
0. Antes de tudo	Backup (VACUUM INTO), PRAGMA foreign_key_check e inventário de órfãos, conferir DDL (AUTOINCREMENT) e o que o modernc devolve para colunas DATE.	Nenhum
1. Base	Executor user_version com migração 0001 (legado congelado); Context em todas as queries; rows fechado antes de responder; mapear BUSY para 503.	Baixo
2. Config	DSN com busy_timeout, WAL, synchronous=NORMAL e foreign_keys=ON (só depois de corrigir os órfãos e mapear a FK para 409 no handler de exclusão). Índices de FK e de consulta.	Médio: muda o comportamento do DELETE
3. Modelo	Recriação de clientes/oportunidades/vendas (FK RESTRICT, NOT NULL, CHECK, STRICT); valor_centavos em expandir/contrair; responsavel_id; email COLLATE NOCASE; migração de usuarios revista.	Médio/Alto
4. Escala	Métricas de db.Stats(), pools separados de leitura e escrita se a espera crescer, backup contínuo (Litestream), e Postgres só se houver mais de uma instância ou escrita concorrente alta.	Conforme a necessidade

Itens que dependem do código real e valem conferência: o DDL completo das quatro tabelas (AUTOINCREMENT, tipo de responsavel), se algum handler itera rows fazendo outra query, quais consultas usam strftime ou LIKE, e se migrarPapelConsultaUsuarios é guardada por uma condição de “já migrado”.
