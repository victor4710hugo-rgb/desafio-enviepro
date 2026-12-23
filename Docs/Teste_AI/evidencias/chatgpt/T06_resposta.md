Auditoria técnica — Persistência SQLite do EnviePro CRM
Parecer executivo
A configuração descrita é simples e adequada para um CRM de pequeno porte, mas existem quatro pontos estruturais que merecem atenção:
SetMaxOpenConns(1) serializa o acesso ao SQLite, reduzindo contenção entre conexões, mas também transforma o banco em um recurso compartilhado que pode formar fila sob requisições concorrentes.
Sem PRAGMA foreign_keys = ON, as referências entre clientes, oportunidades e vendas não garantem integridade referencial.
Índices precisam acompanhar os filtros e agrupamentos reais; criar índices indiscriminadamente aumenta o custo das operações de escrita.
A migração manual de usuarios precisa ser controlada por versão e preservar explicitamente as relações, a sequência de IDs e a atomicidade.
Minha recomendação é evoluir a persistência sem trocar SQLite ou introduzir um ORM. Para o estágio atual, database/sql, modernc.org/sqlite, transações explícitas e migrações versionadas são suficientes.
1. Concorrência e SetMaxOpenConns(1)
1.1. O que acontece com uma única conexão
A configuração:
Go
db.SetMaxOpenConns(1)
faz com que o pool de database/sql mantenha, no máximo, uma conexão aberta simultaneamente.
Isso não significa que o Gin atenderá somente uma requisição por vez. O servidor continua recebendo requisições concorrentes. Entretanto, quando várias delas precisam acessar o SQLite, as operações acabam disputando a única conexão disponível.
No EnviePro, há um detalhe importante: o middleware Auth(db) executa um SELECT em todas as requisições autenticadas.
Imagine cinco requisições chegando simultaneamente:
Texto simples
Requisição A ── Auth SELECT ── Handler SELECT
Requisição B ── espera ─────── Auth SELECT ── Handler
Requisição C ── espera ───────────────────── Auth SELECT
Requisição D ── espera
Requisição E ── espera
A fila é gerenciada pelo pool de conexões de database/sql.
Vantagens de uma conexão:
Reduz a concorrência entre conexões SQLite.
Evita que múltiplas conexões disputem simultaneamente a escrita.
Simplifica o comportamento do banco em uma aplicação pequena.
Reduz alguns cenários de SQLITE_BUSY causados por conexões concorrentes dentro do próprio processo.
Desvantagens:
Uma consulta lenta pode atrasar outras requisições.
O Auth(db) adiciona uma operação de banco antes de cada handler protegido.
Leituras independentes deixam de aproveitar concorrência entre conexões.
Uma transação longa pode bloquear o acesso de outras requisições ao pool.
O throughput pode cair conforme aumentam os acessos simultâneos.
1.2. O que muda com WAL
O modo WAL (Write-Ahead Logging) altera a forma como o SQLite registra alterações.
No modo tradicional, as alterações são gravadas diretamente no arquivo principal do banco. Com WAL, as alterações são registradas inicialmente em um arquivo auxiliar:
Texto simples
crm.db
crm.db-wal
crm.db-shm
A principal vantagem é permitir que leitores continuem consultando uma versão consistente do banco enquanto uma transação de escrita está em andamento.
Sem WAL — comportamento simplificado
Escritor
Arquivo principal do SQLite
Leitores e escritores podem disputar bloqueios no arquivo.
Com WAL — comportamento simplificado
Leitores
Snapshot consistente
Escritor
Arquivo WAL
Leitores e um escritor podem progredir simultaneamente em muitas situações.
A configuração normalmente é:
SQL
PRAGMA journal_mode = WAL;
Ponto importante: WAL permite concorrência entre leitores e um escritor, mas não permite vários escritores simultâneos.
O SQLite continua permitindo apenas uma transação de escrita por vez.
Além disso, WAL não elimina todos os casos de SQLITE_BUSY. Eles ainda podem ocorrer, por exemplo:
Quando outro processo mantém um bloqueio incompatível.
Quando uma transação de leitura tenta ser promovida a escrita depois de outra transação ter alterado o banco.
Quando uma operação de checkpoint encontra leitores antigos que impedem a conclusão.
Quando outro processo ou conexão mantém uma transação longa.
Com SetMaxOpenConns(1), o próprio processo já serializa o uso da conexão. Portanto, WAL ainda pode ajudar em acessos externos ou futuras mudanças no pool, mas seu benefício de concorrência interna fica limitado.
1.3. O papel de busy_timeout
A configuração:
SQL
PRAGMA busy_timeout = 5000;
orienta o SQLite a aguardar até aproximadamente cinco segundos quando encontra determinados bloqueios, em vez de retornar imediatamente SQLITE_BUSY.
Isso é útil quando:
Outra conexão está finalizando uma escrita.
Existe concorrência entre processos que acessam o mesmo banco.
Uma operação de escrita precisa aguardar a liberação de um bloqueio temporário.
Mas não é uma solução para transações longas ou consultas ineficientes.
Também não resolve o esgotamento do pool database/sql: uma requisição esperando a única conexão disponível está aguardando o pool, não necessariamente o SQLite.
1.4. busy_timeout e configuração por conexão
Esse detalhe é fundamental para o modernc.org/sqlite.
Pragmas como:
SQL
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;
são configurações associadas à conexão SQLite.
Com database/sql, não basta executar um PRAGMA uma vez e presumir que todas as conexões futuras receberão a configuração.
Como o pool atual permite uma conexão, uma inicialização cuidadosa pode funcionar no cenário presente. Mas, se o pool crescer, a configuração precisa ser aplicada a cada conexão.
Uma alternativa é usar parâmetros de conexão suportados pela versão instalada do modernc.org/sqlite, como os parâmetros correspondentes a foreign_keys e busy_timeout, ou uma estratégia de inicialização de conexão.
É necessário confirmar a versão do driver e sua documentação antes de escolher a sintaxe.
1.5. Devemos aumentar SetMaxOpenConns?
Não faria isso automaticamente.
Uma configuração com várias conexões e WAL pode melhorar a concorrência de leitura, especialmente porque Auth(db) executa consultas frequentes.
Mas também aumenta a complexidade:
Cada conexão precisa ter seus pragmas configurados.
Transações de escrita podem competir entre si.
Consultas longas podem manter snapshots ativos.
É necessário lidar adequadamente com SQLITE_BUSY.
O comportamento de migrações e inicialização precisa ser controlado.
Recomendação para o estágio atual:
Manter SetMaxOpenConns(1) inicialmente.
Avaliar WAL e busy_timeout.
Medir latência e fila de requisições antes de aumentar o pool.
Não manter transações abertas durante operações de rede ou processamento demorado.
Aumentar conexões deve ser uma decisão baseada em métricas, não uma otimização presumida.
2. Integridade referencial e tipos de dados
2.1. Por que as foreign keys podem não estar sendo aplicadas
O schema declara:
SQL
FOREIGN KEY (cliente_id) REFERENCES clientes(id)
Isso declara a relação, mas o SQLite exige que a aplicação habilite a fiscalização das chaves estrangeiras.
O comando é:
SQL
PRAGMA foreign_keys = ON;
Por padrão, o SQLite não garante que essa fiscalização esteja ativa em todas as conexões. É uma configuração por conexão.
Portanto, sem habilitação explícita, o banco pode aceitar situações como:
SQL
INSERT INTO vendas (cliente_id, valor, data, produto)
VALUES (9999, 150.00, '2026-12-15', 'Produto A');
Mesmo que o cliente 9999 não exista.
Isso significa que a declaração da FK no schema, sozinha, não comprova a integridade referencial efetiva.
Recomendação: habilitar foreign_keys em cada conexão aberta pelo driver e verificar sua ativação na inicialização.
Uma verificação útil:
SQL
PRAGMA foreign_keys;
O resultado esperado é 1.
Também recomendo executar periodicamente, especialmente após migrações:
SQL
PRAGMA foreign_key_check;
Esse comando identifica violações existentes.
2.2. O que acontece ao excluir um cliente hoje?
Considere:
Texto simples
clientes
   id = 10
      |
      +---- oportunidades.cliente_id = 10
      |
      +---- vendas.cliente_id = 10
Com as foreign keys desabilitadas, o SQLite pode permitir:
SQL
DELETE FROM clientes WHERE id = 10;
As oportunidades e vendas permanecem no banco, mas passam a apontar para um cliente inexistente.
Isso produz registros órfãos.
As consequências incluem:
Relatórios que deixam de encontrar o cliente relacionado.
Histórico comercial inconsistente.
Falhas em telas de detalhes.
Dificuldade de auditoria.
Dados que precisam ser corrigidos manualmente.
Se foreign_keys estiver habilitado e as referências não possuírem ON DELETE CASCADE, o comportamento esperado é o DELETE ser rejeitado quando houver registros dependentes.
O backend deverá traduzir a violação de integridade para uma resposta de conflito apropriada, normalmente 409 Conflict, sem expor a mensagem SQL ao usuário.
2.3. Exclusão física versus inativação
Para o EnviePro, eu manteria a decisão de negócio de não excluir fisicamente clientes que possuem vendas ou oportunidades.
A operação comercial padrão deve ser:
SQL
UPDATE clientes
SET status = 'Inativo'
WHERE id = ?;
Isso preserva o histórico e evita a perda de referência.
A exclusão física pode continuar existindo, mas precisa ser uma operação excepcional, com política clara e validação de dependências.
Não recomendo usar ON DELETE CASCADE em vendas ou oportunidades: apagar um cliente não deveria apagar silenciosamente seu histórico comercial.
2.4. Valores monetários armazenados como REAL
O schema utiliza:
SQL
valor REAL
O problema é que REAL representa números em ponto flutuante binário.
Alguns valores decimais não possuem representação binária exata.
Por isso, operações como:
SQL
SELECT SUM(valor)
FROM vendas;
podem apresentar pequenas diferenças de precisão em determinados conjuntos de valores.
Para um CRM que trabalha com moeda, recomendo armazenar os valores em centavos como inteiros:
SQL
valor_centavos INTEGER NOT NULL;
Exemplos:
Valor monetário
Valor armazenado
R$ 10,00
1000
R$ 19,90
1990
R$ 125,75
12575
R$ 1.250,99
125099
A conversão deve ocorrer na fronteira da aplicação:
Go
valorCentavos := int64(math.Round(valor * 100))
Mas há uma ressalva: se o frontend enviar valores decimais como float64, já pode existir imprecisão antes da conversão. Para maior rigor, é preferível receber o valor como string decimal ou como inteiro em centavos.
Impacto da migração: não basta alterar o tipo da coluna. É necessário migrar os dados existentes com arredondamento controlado, atualizar os modelos Go, handlers, validações, consultas agregadas e contratos da API.
Como o sistema já possui dados e relatórios, eu deixaria essa alteração para uma migração própria, não misturada à correção de foreign keys.
2.5. Datas armazenadas como DATE e DATETIME
SQLite não possui um tipo de data nativo equivalente ao de bancos como PostgreSQL.
DATE e DATETIME funcionam como afinidades de coluna, mas os valores são armazenados como texto, números inteiros ou números reais, dependendo da inserção.
Para o EnviePro, recomendo padronizar:
Datas sem horário: YYYY-MM-DD.
Instantes: UTC em formato ISO 8601, por exemplo 2026-12-15T18:30:00Z.
Exemplos:
Texto simples
2026-12-15
2026-12-15T18:30:00Z
O formato ISO com ano, mês e dia em ordem fixa permite comparações lexicográficas coerentes quando todos os registros seguem exatamente o mesmo padrão.
Por outro lado, misturar:
Texto simples
15/12/2026
2026-12-15
2026-12-15T18:30:00Z
pode produzir ordenações e comparações incorretas.
Para relatórios mensais, prefira intervalos de data:
SQL
SELECT SUM(valor)
FROM vendas
WHERE data >= ?
  AND data < ?;
Por exemplo, para dezembro:
Texto simples
início: 2026-12-01
fim:    2027-01-01
Isso também facilita o uso de índices na coluna data.
3. Estratégia de índices
A regra principal é criar índices a partir das consultas reais, não de todas as colunas.
Cada índice ocupa espaço e adiciona trabalho a INSERT, UPDATE e DELETE.
3.1. Índices recomendados
Considerando as consultas descritas, esta seria minha proposta inicial:
Tabela
Índice
Justificativa
clientes
idx_clientes_nome
Busca e ordenação por nome
clientes
idx_clientes_status
Filtro por status
oportunidades
idx_oportunidades_cliente_id
Busca das oportunidades de um cliente e integridade da FK
oportunidades
idx_oportunidades_etapa_funil
Agrupamento e filtros por etapa
vendas
idx_vendas_cliente_id
Consultas de vendas por cliente e integridade da FK
vendas
idx_vendas_data
Relatórios e consultas por período
usuarios
Nenhum adicional para id e email
id já é PK e email UNIQUE já cria índice
SQL proposto:
SQL
CREATE INDEX IF NOT EXISTS idx_clientes_nome
ON clientes(nome);

CREATE INDEX IF NOT EXISTS idx_clientes_status
ON clientes(status);

CREATE INDEX IF NOT EXISTS idx_oportunidades_cliente_id
ON oportunidades(cliente_id);

CREATE INDEX IF NOT EXISTS idx_oportunidades_etapa_funil
ON oportunidades(etapa_funil);

CREATE INDEX IF NOT EXISTS idx_vendas_cliente_id
ON vendas(cliente_id);

CREATE INDEX IF NOT EXISTS idx_vendas_data
ON vendas(data);
Esses índices são uma base inicial, a ser confirmada com as consultas SQL completas.
3.2. Clientes: nome e status
Para uma consulta como:
SQL
SELECT *
FROM clientes
WHERE nome LIKE ?
ORDER BY nome;
o índice em nome pode ajudar dependendo do padrão de busca.
Por exemplo:
SQL
WHERE nome LIKE 'Mar%'
pode aproveitar um índice em determinadas configurações de collation e LIKE.
Já:
SQL
WHERE nome LIKE '%Mar%'
normalmente não consegue usar um índice B-tree comum para localizar o início da busca, porque o padrão começa com curinga.
Se a interface utiliza busca por substring, criar um índice simples em nome não resolverá necessariamente o gargalo. Para volumes maiores, pode ser considerado SQLite FTS5, mas não adicionaria isso antes de medir.
Para consultas que combinam status e nome:
SQL
WHERE status = ?
  AND nome LIKE ?
ORDER BY nome;
um índice composto pode ser mais interessante:
SQL
CREATE INDEX idx_clientes_status_nome
ON clientes(status, nome);
Nesse caso, ele pode substituir os dois índices individuais, dependendo das consultas efetivas.
Minha decisão inicial: não criar simultaneamente idx_clientes_nome, idx_clientes_status e idx_clientes_status_nome sem medir. Primeiro verificar o padrão real das consultas e escolher a combinação que atende melhor.
3.3. Oportunidades: cliente e etapa
A consulta:
SQL
SELECT *
FROM oportunidades
WHERE cliente_id = ?;
justifica:
SQL
CREATE INDEX idx_oportunidades_cliente_id
ON oportunidades(cliente_id);
A agregação:
SQL
SELECT etapa_funil, SUM(valor)
FROM oportunidades
GROUP BY etapa_funil;
pode se beneficiar de:
SQL
CREATE INDEX idx_oportunidades_etapa_funil
ON oportunidades(etapa_funil);
Entretanto, como a agregação também utiliza SUM(valor), esse índice não necessariamente evita a leitura dos valores. Um índice cobrindo etapa_funil e valor poderia reduzir acessos à tabela:
SQL
CREATE INDEX idx_oportunidades_etapa_valor
ON oportunidades(etapa_funil, valor);
Eu não criaria os dois índices de etapa simultaneamente sem evidência de necessidade.
3.4. Vendas: cliente e período
Para:
SQL
SELECT *
FROM vendas
WHERE cliente_id = ?;
usar:
SQL
CREATE INDEX idx_vendas_cliente_id
ON vendas(cliente_id);
Para relatórios mensais, utilizar:
SQL
CREATE INDEX idx_vendas_data
ON vendas(data);
Se o relatório consulta vendas de um cliente dentro de um período, um índice composto pode atender melhor:
SQL
CREATE INDEX idx_vendas_cliente_data
ON vendas(cliente_id, data);
Mas esse índice composto não substitui necessariamente o índice de data para consultas que filtram apenas pelo período.
A decisão depende do conjunto real de queries.
3.5. Usuários: evitar índice duplicado
A tabela já possui:
SQL
id INTEGER PRIMARY KEY
email UNIQUE
No SQLite:
INTEGER PRIMARY KEY normalmente corresponde ao identificador da linha.
UNIQUE(email) já cria uma estrutura de índice para garantir unicidade e acelerar a busca por e-mail.
Portanto, não recomendo criar:
SQL
CREATE INDEX idx_usuarios_email ON usuarios(email);
Isso seria redundante.
Também não criaria índice em papel apenas por existir um filtro por papel, sem uma consulta frequente e seletiva que justifique esse custo.
3.6. Como confirmar se os índices estão funcionando
Antes de criar índices em produção, utilizar:
SQL
EXPLAIN QUERY PLAN
SELECT *
FROM clientes
WHERE status = ?;
E:
SQL
EXPLAIN QUERY PLAN
SELECT *
FROM vendas
WHERE data >= ?
  AND data < ?;
O resultado permite verificar se o SQLite utiliza SEARCH ... USING INDEX ou se ainda faz um SCAN.
Após a criação dos índices, repetir as consultas e comparar.
Também recomendo executar:
SQL
PRAGMA optimize;
em momentos apropriados, para permitir que o SQLite atualize informações úteis ao planejador de consultas.
4. Transações e evolução do schema
4.1. Avaliação da migração migrarPapelConsultaUsuarios(db)
A estratégia descrita é uma técnica comum no SQLite quando uma alteração de schema não pode ser feita diretamente com ALTER TABLE.
O fluxo é:
Texto simples
BEGIN TRANSACTION
    |
    v
CREATE usuarios_consulta_migracao
    |
    v
INSERT dos dados antigos
    |
    v
DROP TABLE usuarios
    |
    v
RENAME usuarios_consulta_migracao
    |
    v
Ajustar sqlite_sequence
    |
    v
COMMIT
A vantagem é que a reconstrução pode ser atômica: se uma etapa falhar e a transação for revertida, o banco retorna ao estado anterior.
A estrutura:
Go
tx, err := db.Begin()
if err != nil {
    return err
}
defer tx.Rollback()
é apropriada, desde que todas as operações da migração sejam executadas por tx, e não diretamente por db.
Isso é importante porque uma operação executada por db pode utilizar outra conexão do pool, ficando fora da transação.
O defer tx.Rollback() também é adequado após um Commit: nesse caso, o rollback posterior não desfaz a transação já confirmada.
4.2. Risco de DROP TABLE com foreign keys habilitadas
Este é o ponto mais delicado da migração.
No SQLite, quando a fiscalização de foreign keys está habilitada, um DROP TABLE pode executar uma exclusão implícita dos registros da tabela antes de removê-la.
Se outras tabelas referenciam usuarios, o resultado depende das regras de integridade configuradas:
Sem ON DELETE CASCADE, a operação pode falhar por violação de FK.
Com ON DELETE CASCADE, registros dependentes podem ser excluídos.
Com outras ações referenciais, o comportamento seguirá essas regras.
Portanto, habilitar foreign_keys corretamente pode revelar um problema que antes estava escondido pela ausência de fiscalização.
Antes de aplicar essa migração com foreign keys habilitadas, é necessário verificar se existem tabelas que referenciam usuarios.
Uma consulta útil:
SQL
SELECT
    name,
    sql
FROM sqlite_master
WHERE type = 'table';
E, para inspecionar referências de uma tabela específica:
SQL
PRAGMA foreign_key_list(nome_da_tabela);
A reconstrução da tabela de usuários também deve preservar:
IDs existentes.
Nomes, e-mails e hashes de senha.
token_version.
criado_em.
Constraints.
Índices adicionais.
Triggers, caso existam.
Referências externas, caso existam.
Um cuidado frequentemente esquecido: os índices e triggers associados à tabela antiga são removidos junto com ela. Se houver algum, deverá ser recriado na tabela nova.
4.3. Atenção à configuração de foreign_keys dentro da transação
O SQLite não permite alterar efetivamente:
SQL
PRAGMA foreign_keys = ON;
no meio de uma transação ativa.
Por isso, a sequência correta é:
Abrir/configurar a conexão.
Habilitar foreign_keys.
Confirmar que o pragma está ativo.
Iniciar a transação.
Executar a migração.
Não tente habilitar ou desabilitar foreign keys depois de BEGIN.
Também não recomendo desabilitar a fiscalização indiscriminadamente para fazer a migração funcionar. Se uma reconstrução realmente exigir uma estratégia especial, ela deve ser projetada para preservar as relações e terminar com validação de integridade.
4.4. Preservação de sqlite_sequence
O uso de:
SQL
sqlite_sequence
faz sentido se a tabela utiliza INTEGER PRIMARY KEY AUTOINCREMENT.
Mas o ajuste manual exige cuidado.
A sequência deve ser pelo menos igual ao maior ID existente após a migração, para evitar reutilização de identificadores.
A operação precisa acontecer dentro da transação, e a tabela de destino deve manter a declaração AUTOINCREMENT se esse comportamento fizer parte do contrato atual.
Também vale observar que, se os IDs forem copiados explicitamente para a tabela nova, o SQLite normalmente atualiza a sequência durante os inserts. Por isso, o ajuste manual deve ser justificado por uma necessidade concreta, não repetido sem necessidade.
4.5. O problema de CREATE TABLE IF NOT EXISTS
A inicialização atual utiliza:
SQL
CREATE TABLE IF NOT EXISTS ...
Isso é útil para criar tabelas ausentes, mas não atualiza tabelas existentes.
Por exemplo, se uma versão futura adicionar:
SQL
responsavel_id INTEGER
à tabela clientes, executar novamente CREATE TABLE IF NOT EXISTS não adicionará a coluna.
O schema continuará antigo, sem necessariamente gerar um erro.
Isso torna o controle de versão das migrações importante.
5. Versionamento do schema: PRAGMA user_version
Para o tamanho atual do EnviePro, recomendo começar com PRAGMA user_version.
É uma funcionalidade nativa do SQLite que armazena um inteiro associado ao arquivo do banco.
Exemplo:
SQL
PRAGMA user_version;
Se retornar:
Texto simples
0
significa que o banco ainda não possui uma versão de schema definida.
Depois de aplicar a primeira migração versionada:
SQL
PRAGMA user_version = 1;
5.1. Organização das versões
Uma proposta:
Versão
Migração
1
Schema inicial do EnviePro
2
Adição de token_version
3
Inclusão do papel consulta
4
Ajustes de índices e integridade referencial
5
Futuras alterações no modelo comercial
Os números acima são uma proposta de organização. A versão inicial deve representar o estado real do banco e não deve ser aplicada retroativamente sem verificar quais migrações já foram executadas.
5.2. Fluxo de execução
O startup pode seguir esta lógica:
Texto simples
Abrir conexão SQLite
       |
       v
Configurar pragmas da conexão
       |
       v
Consultar PRAGMA user_version
       |
       v
Versão atual < versão esperada?
       |
       +---- Não ---> Inicialização normal
       |
       +---- Sim ---> Executar próxima migração
                           |
                           v
                     BEGIN TRANSACTION
                           |
                           v
                     Aplicar alterações
                           |
                           v
                     Atualizar user_version
                           |
                           v
                         COMMIT
O código conceitual:
Go
func aplicarMigracoes(db *sql.DB) error {
    var versao int

    if err := db.QueryRow("PRAGMA user_version").Scan(&versao); err != nil {
        return err
    }

    for versao < versaoAtual {
        proxima := versao + 1

        tx, err := db.Begin()
        if err != nil {
            return err
        }

        if err := executarMigracao(tx, proxima); err != nil {
            tx.Rollback()
            return err
        }

        if _, err := tx.Exec(
            fmt.Sprintf("PRAGMA user_version = %d", proxima),
        ); err != nil {
            tx.Rollback()
            return err
        }

        if err := tx.Commit(); err != nil {
            return err
        }

        versao = proxima
    }

    return nil
}
Esse exemplo mostra a organização, não é uma implementação pronta para substituir o startup atual. A função executarMigracao precisaria mapear explicitamente cada versão para sua migração correspondente.
O número da versão deve ser constante controlada pelo código, nunca fornecido pelo usuário.
5.3. user_version versus tabela schema_migrations
Critério
PRAGMA user_version
schema_migrations
Simplicidade
Alta
Média
Dependência de recursos externos
Nenhuma
Nenhuma
Armazena versão atual
Sim
Sim
Histórico de cada migração
Não
Sim
Datas e metadados
Não
Sim
Adequado ao MVP
Sim
Sim
Adequado a histórico detalhado
Limitado
Melhor
Uma tabela de migrações poderia ter:
SQL
CREATE TABLE schema_migrations (
    version INTEGER PRIMARY KEY,
    aplicada_em DATETIME NOT NULL
);
Eu escolheria user_version agora porque o projeto possui um banco SQLite local e um conjunto relativamente pequeno de migrações.
Se futuramente houver necessidade de histórico detalhado, múltiplas linhas de execução ou identificação de migrações com checksum, a tabela schema_migrations poderá ser adotada.
Não recomendo manter simultaneamente os dois mecanismos sem uma necessidade clara. Isso criaria duas fontes de verdade para a versão do schema.
6. Configuração recomendada para o EnviePro
Minha proposta é manter o driver e a arquitetura atuais, com uma inicialização mais explícita.
Configuração
Recomendação
Driver
Manter modernc.org/sqlite
SetMaxOpenConns(1)
Manter inicialmente
SetMaxIdleConns(1)
Configurar explicitamente
journal_mode
Avaliar habilitação de WAL
busy_timeout
Configurar 5000 ms
foreign_keys
Habilitar obrigatoriamente
synchronous
Manter padrão inicialmente; avaliar NORMAL com WAL
Migrações
Versionar com PRAGMA user_version
Valores monetários
Planejar migração para centavos inteiros
Datas
Padronizar ISO 8601
Exclusão de clientes
Preferir inativação
Índices
Criar conforme queries verificadas
Uma configuração conceitual seria:
SQL
PRAGMA journal_mode = WAL;
PRAGMA busy_timeout = 5000;
PRAGMA foreign_keys = ON;
E, opcionalmente, após avaliar a política de durabilidade:
SQL
PRAGMA synchronous = NORMAL;
NORMAL em WAL costuma ser um compromisso entre desempenho e durabilidade. Entretanto, o nível FULL oferece maior garantia de persistência diante de falhas de energia ou sistema. Para um CRM com dados comerciais, eu não reduziria a durabilidade sem entender os requisitos de recuperação e backup.
Outro cuidado: o arquivo crm.db, seus arquivos WAL/SHM e backups precisam estar em um sistema de arquivos local adequado. WAL não é indicado para compartilhamento do banco por um filesystem de rede comum entre máquinas.
7. Ordem de implementação recomendada
Eu dividiria a evolução em etapas independentes para reduzir riscos.
Plano de persistência
Etapa 1 — Integridade referencial
Auditar FKs existentes, habilitar foreign_keys por conexão e testar a exclusão de clientes vinculados.
Prioridade alta
Etapa 2 — Migrações versionadas
Introduzir PRAGMA user_version e migrar a rotina de papel consulta para o fluxo versionado, preservando os dados.
Etapa 3 — Concorrência
Avaliar WAL e busy_timeout, mantendo inicialmente uma conexão e medindo o comportamento sob carga.
Etapa 4 — Índices
Inspecionar as consultas reais com EXPLAIN QUERY PLAN e criar somente os índices que apresentarem benefício.
Etapa 5 — Precisão e datas
Planejar migração de REAL para centavos inteiros e padronizar datas sem misturar formatos.
8. Critérios de aceite da auditoria
PRAGMA foreign_keys retorna 1 na conexão usada pela aplicação.
Uma venda não pode referenciar um cliente inexistente.
Uma oportunidade não pode referenciar um cliente inexistente.
Um cliente com vendas ou oportunidades não pode ser apagado fisicamente sem uma política explícita.
A migração de usuários preserva IDs, dados, índices e constraints.
Falhas em migrações provocam rollback completo.
O banco registra sua versão de schema.
A inicialização não reaplica migrações já executadas.
Índices são justificados pelas consultas e confirmados por EXPLAIN QUERY PLAN.
Valores monetários e datas possuem contrato de representação consistente.
O comportamento de concorrência é validado sem erros inesperados de SQLITE_BUSY.
Conclusão
A estrutura atual não exige uma mudança de banco de dados. O SQLite continua sendo adequado para o EnviePro, desde que a aplicação assuma explicitamente a responsabilidade pelas configurações de conexão, integridade referencial e evolução do schema.
Eu priorizaria três mudanças:
Ativar e verificar foreign keys, pois atualmente a integridade entre clientes, oportunidades e vendas pode não estar sendo protegida.
Versionar migrações, evitando que CREATE TABLE IF NOT EXISTS e reconstruções manuais se tornem o mecanismo informal de evolução do banco.
Avaliar WAL e busy_timeout, mantendo uma conexão inicialmente e medindo antes de aumentar a concorrência.
A migração de REAL para centavos inteiros é importante, mas merece uma etapa isolada, com conversão e validação dos dados existentes.
Próximo passo recomendado: auditar o código real de main.go, clientes.go, usuarios.go e seed.go, especialmente a ordem de inicialização, o uso de db versus tx e as queries de listagem e agregação. Isso permitirá transformar as recomendações em mudanças pequenas, sem alterar o schema ou executar migrações às cegas.
