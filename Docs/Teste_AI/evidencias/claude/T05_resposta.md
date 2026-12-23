Revisão de RBAC: EnviePro CRM

Veredicto

O mecanismo está bem construído (RequireRole fail-closed, papel lido do banco, /usuarios protegido e validado). O problema é onde ele foi aplicado: só em /usuarios. O resto da API usa “autenticado = autorizado”, então o modelo de três papéis existe no banco e na UI, mas não no backend de negócio.

O achado mais grave é que qualquer usuário autenticado, incluindo consulta, pode criar, editar e excluir clientes chamando a API diretamente. Hoje isso é mascarado por um bug do frontend: consulta nem consegue abrir a UI (isAuthUser rejeita o papel), mas o POST /auth/login funciona normalmente e devolve um token válido.

Um ponto a confirmar: pelas informações anteriores, GET /vendas estava sob RequireRole("admin"), mas na descrição atual ele aparece só atrás do Auth. Confira o código, porque isso muda a linha de Vendas na tabela.


1. Matriz desejada vs implementada

A coluna “desejado” é uma proposta: as regras de negócio (marcadas com ⚖) precisam da sua decisão.

Recurso / ação	admin	vendedor	consulta	Backend hoje	UI hoje
Clientes: listar / ver	✓	✓	✓	Qualquer autenticado ✓	Visível
Clientes: criar	✓	✓ (vira o responsável)	✗	Qualquer autenticado (consulta cria)	Só admin e vendedor (cliente:criar)
Clientes: editar	✓	✓ só da própria carteira ⚖	✗	Qualquer autenticado, em qualquer cliente	Sem ação mapeada
Clientes: excluir	✓	✗ (ou só da carteira ⚖)	✗	Qualquer autenticado, em qualquer cliente	Sem ação mapeada
Interações: ver / registrar	✓ / ✓	✓ / ✓ (própria carteira ⚖)	✓ / ✗	A criar (hoje seria “qualquer autenticado”)	A criar
Funil, Oportunidades (GET)	✓	✓	✓	Qualquer autenticado ✓	Visível
Vendas: resumo	✓	✓	✓ ⚖	Qualquer autenticado	Visível
Vendas: lista detalhada	✓	✓ ⚖	✗ ⚖	Confirmar (admin ou qualquer autenticado)	?
Usuários (todas as rotas)	✓	✗	✗	RequireRole(PapelAdmin) ✓	usuario:gerir só admin
/auth/me	✓	✓	✓	Autenticado ✓	Falha para consulta ✗
/health	público (liveness)	—	—	Atrás do Auth	—

A leitura da tabela é: Usuários está certo; Clientes está aberto para escrita; o restante só lê, então é coerente como está.


2. Falhas de autorização

Referência OWASP API Security 2023: API5 (função sem checagem de nível), API1 (acesso a objeto sem checagem de dono) e API3 (campos que não deveriam ser graváveis).

#	Falha	Severidade	Como se explora
1	POST/PUT/DELETE /clientes sem RequireRole (API5, escalada vertical)	Alta	Logar como consulta ou vendedor, pegar o token e chamar DELETE /clientes/5 com curl. Com PRAGMA foreign_keys ligado (recomendado antes), a exclusão pode ainda falhar ou cascatear para oportunidades e vendas, o que é perda de dados em produção.
2	Sem propriedade por carteira (API1, escalada horizontal)	Alta, se a carteira for regra de negócio	IDs inteiros sequenciais: o vendedor B altera ou apaga clientes do vendedor A só incrementando o :id.
3	Campo responsavel gravável (API3)	Média	Se o PUT ligar o JSON direto a uma struct com responsavel_id, um vendedor se atribui qualquer cliente. Só o admin deve poder reatribuir.
4	Auto-exclusão e rebaixamento do próprio admin	Alta (disponibilidade)	DELETE /usuarios/{meu_id} ou PUT mudando meu papel: o sistema fica sem administrador.
5	Último admin e corrida entre dois admins	Alta	Se a checagem for “contar e depois alterar” sem transação, dois admins se rebaixando ao mesmo tempo deixam zero admins.
6	Mass assignment em PUT /usuarios/:id	Média	Se o handler faz bind em uma struct que inclui papel, token_version ou senha_hash, confira o DTO: só os campos esperados devem ser aceitos.
7	Padrão “permitido por omissão” (latente)	Média	Toda rota nova dentro do grupo protegido nasce aberta a todos os papéis, a menos que alguém lembre de adicionar RequireRole. É assim que a falha 1 aconteceu.
8	RequireRole falha em tempo de requisição	Baixa	Configuração inválida só aparece como 500 quando a rota é chamada. Melhor falhar no boot (panic), de forma que um teste de roteamento ou o primeiro go run já exponha o erro.
9	Papel ausente no contexto devolve 401	Baixa	Se RequireRole rodar antes do Auth (erro de ordem de middleware), isso é bug de fiação, não sessão expirada. O 401 faria o frontend deslogar o usuário. Prefira 500.
10	PII para todos os papéis (LGPD)	Baixa/Média	consulta lê e-mail e telefone de todos os clientes. Aceitável se for a regra, mas deve ser uma decisão explícita (minimização).

Uma observação sobre ordem de execução: as falhas 1 e 2 afetam usuários reais hoje (por exemplo o vendedor, que a UI já deixa criar clientes e talvez editar ou excluir), então endurecer o backend pode quebrar fluxos que funcionam. Veja o roteiro de rollout na seção 4.


3. Dessincronização Frontend × Backend

Impacto do consulta ausente no frontend


isAuthUser rejeita o papel, então a sessão de um usuário consulta nunca restaura (“Resposta inválida ao validar a sessão”). Na prática, o papel está inutilizável pela UI, e o suporte vai receber chamados.

Pior: isso esconde a falha 1. No dia em que alguém corrigir o isAuthUser sem corrigir o backend, consulta passa a entrar na interface com acesso real de escrita.

permissoes.ts não tem cliente:editar nem cliente:excluir. Ou a UI não restringe esses botões (todo vendedor edita e exclui), ou reaproveita cliente:criar. Verifique onde esses botões são renderizados.


Por que ocultar botão nunca substitui RequireRole


O código do cliente é controlado pelo usuário. Qualquer pessoa chama a API com curl, Postman ou o console do navegador, com o token que está no sessionStorage.

A UI pode estar desatualizada: o backend lê o papel do banco a cada requisição, mas o frontend guarda o papel desde o login. Um rebaixamento vale na API na hora, enquanto a tela continua mostrando botões.

A UI e a API divergem com facilidade quando mantidas à mão em dois lugares (já aconteceu com consulta).


Correção estrutural: o backend é a única fonte da matriz e devolve as permissões efetivas em /auth/me. O frontend só consome:

go
// GET /auth/me
c.JSON(200, gin.H{
	"id": id, "nome": nome, "papel": papel,
	"permissoes": PermissoesDoPapel(papel), // ex.: ["cliente:ver", "cliente:criar", ...]
})

No frontend, pode(user, "cliente:editar") passa a ler user.permissoes, e o isAuthUser valida permissoes como string[]. Enquanto isso não for feito, adicione consulta em permissoes.ts com a matriz satisfies Record<Papel, readonly Acao[]> e mantenha um teste de contrato que compare a matriz do frontend com um JSON gerado pelo teste do Go.


4. Plano de correção e testes

4.1 Hotfix mínimo (um commit, sem refatoração)

Aplique as listas de papéis diretamente nas rotas de clientes. Os nomes PapelVendedor e PapelConsulta supõem o mesmo padrão do PapelAdmin existente.

go
leitura  := RequireRole(PapelAdmin, PapelVendedor, PapelConsulta)
escrita  := RequireRole(PapelAdmin, PapelVendedor)
exclusao := RequireRole(PapelAdmin)

clientes := protegido.Group("/clientes")
clientes.GET("",        leitura,  listarClientesHandler(db))
clientes.GET("/:id",    leitura,  obterClienteHandler(db))
clientes.POST("",       escrita,  criarClienteHandler(db))
clientes.PUT("/:id",    escrita,  atualizarClienteHandler(db))
clientes.DELETE("/:id", exclusao, excluirClienteHandler(db))

Faça o mesmo (leitura) em Funil, Oportunidades e Vendas, de acordo com a decisão sobre vendas.

4.2 Matriz única e RequirePermissao

Com 3 papéis e uns 12 pares recurso/ação, uma tabela única em Go é o melhor retorno. O teste, o /auth/me e as rotas leem dela.

go
type Permissao string

const (
	PermClienteVer         Permissao = "cliente:ver"
	PermClienteCriar       Permissao = "cliente:criar"
	PermClienteEditar      Permissao = "cliente:editar"
	PermClienteExcluir     Permissao = "cliente:excluir"
	PermInteracaoRegistrar Permissao = "interacao:registrar"
	PermFunilVer           Permissao = "funil:ver"
	PermVendaResumoVer     Permissao = "venda:resumo"
	PermVendaVer           Permissao = "venda:ver"
	PermUsuarioGerir       Permissao = "usuario:gerir"
)

var matriz = map[string][]Permissao{
	PapelAdmin:    {PermClienteVer, PermClienteCriar, PermClienteEditar, PermClienteExcluir, PermInteracaoRegistrar, PermFunilVer, PermVendaResumoVer, PermVendaVer, PermUsuarioGerir},
	PapelVendedor: {PermClienteVer, PermClienteCriar, PermClienteEditar, PermInteracaoRegistrar, PermFunilVer, PermVendaResumoVer, PermVendaVer},
	PapelConsulta: {PermClienteVer, PermFunilVer, PermVendaResumoVer},
}

func PapelTem(papel string, p Permissao) bool { return slices.Contains(matriz[papel], p) }

func RequirePermissao(p Permissao) gin.HandlerFunc {
	if !permissaoConhecida(p) { // percorre a matriz
		panic("RBAC: permissão desconhecida: " + string(p)) // falha no boot, não em produção
	}
	return func(c *gin.Context) {
		papel := c.GetString("usuario_papel")
		if papel == "" { // Auth não rodou: bug de fiação, não sessão expirada
			ResponderErro(c, http.StatusInternalServerError, "Configuração de autorização inválida")
			c.Abort()
			return
		}
		if !PapelTem(papel, p) {
			ResponderErro(c, http.StatusForbidden, "Acesso não autorizado para este papel")
			c.Abort()
			return
		}
		c.Next()
	}
}

O RequireRole continua valendo para o grupo /usuarios. No mesmo espírito do RequireRole, valide o panic com um teste que registre todas as rotas.

4.3 Propriedade (carteira)

Decisão sugerida: leitura aberta para o time (o painel “sem contato há mais de 15 dias” é visão de equipe) e escrita restrita ao responsável (admin pode tudo).


Esquema: clientes.responsavel_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL. Para clientes existentes, defina uma regra (atribuir a um admin ou deixar NULL e tratar como “sem carteira, só admin edita”).

Regra no serviço/repositório, nunca só no handler:


go
// UPDATE/DELETE já embutem a regra: uma só query, sem janela entre checar e agir
res, err := tx.ExecContext(ctx,
	`UPDATE clientes SET nome=?, email=?, telefone=?
	 WHERE id=? AND (? = 'admin' OR responsavel_id = ?)`,
	nome, email, telefone, id, papel, usuarioID)
// RowsAffected == 0 → distinguir "não existe" de "não é seu" só se necessário


404 em vez de 403 quando o cliente existe mas é de outro vendedor: evita revelar que o ID existe (enumeração). O 403 fica para a camada de função (papel sem permissão).

O DTO do PUT não aceita responsavel_id de não-admins (ou o ignora). A criação define o responsável como o usuário logado.

A mesma regra vale para POST /clientes/:id/interacoes (vendedor registra só na própria carteira).


4.4 Proteção do último admin

Regras: ninguém exclui a si mesmo; rebaixar ou desativar um admin exige que outro admin ativo exista; tudo dentro da mesma transação da alteração.

go
func garantirOutroAdmin(ctx context.Context, tx DBTX, alvoID int64) error {
	var n int
	err := tx.QueryRowContext(ctx,
		`SELECT COUNT(*) FROM usuarios WHERE papel = 'admin' AND id <> ?`, alvoID).Scan(&n)
	if err != nil {
		return err
	}
	if n == 0 {
		return ErrUltimoAdmin // mapeado para 409
	}
	return nil
}
// chamar em: DELETE de admin, PUT que tira o papel admin, desativação de admin

Como a rede de segurança, um gatilho no banco cobre qualquer caminho que esqueça a regra:

sql
CREATE TRIGGER IF NOT EXISTS protege_ultimo_admin_del
BEFORE DELETE ON usuarios WHEN OLD.papel = 'admin'
BEGIN
  SELECT RAISE(ABORT, 'ultimo admin')
  WHERE (SELECT COUNT(*) FROM usuarios WHERE papel = 'admin') <= 1;
END;

CREATE TRIGGER IF NOT EXISTS protege_ultimo_admin_upd
BEFORE UPDATE OF papel ON usuarios WHEN OLD.papel = 'admin' AND NEW.papel <> 'admin'
BEGIN
  SELECT RAISE(ABORT, 'ultimo admin')
  WHERE (SELECT COUNT(*) FROM usuarios WHERE papel = 'admin') <= 1;
END;

O driver devolve o aborto do gatilho como SQLITE_CONSTRAINT_TRIGGER; mapeie para 409 no tradutor de erros do SQLite (sem vazar o texto). Registre também em log de auditoria quem mudou o papel de quem.

4.5 Ordem de rollout (para não quebrar quem usa hoje)


Inventariar o que vendedor realmente faz hoje (edita? exclui?). Se hoje faz, decida a regra antes de bloquear.

Backend primeiro: hotfix 4.1, gatilhos, proteção do último admin. Quem perde acesso é quem nunca deveria ter tido (consulta, que nem consegue entrar pela UI).

Depois o frontend: consulta no isAuthUser/permissoes.ts (ou permissoes vindo de /auth/me), ações cliente:editar/cliente:excluir, e o tratamento do 403 (aviso global e ressincronização do papel) já descritos antes.

Só então a propriedade por carteira (muda esquema e dados).


4.6 Testes em rbac_test.go

Princípio: os testes são derivados da matriz (dados), e cada rota registrada precisa constar nela. Uma rota nova sem linha na matriz quebra a CI (deny-by-default).

Categoria	Caso	Esperado
401 (identidade)	Sem token, em toda rota exceto login e health	401
Token malformado, expirado, assinado com outro segredo, com token_version antigo, com alg=none	401
Usuário apagado depois da emissão do token	401
403 (função)	consulta: POST/PUT/DELETE /clientes	403 e nenhuma linha alterada
vendedor: DELETE /clientes/:id	403 e linha intacta
vendedor e consulta: todos os métodos de /usuarios	403
Admin com papel rebaixado no banco, mesmo token antigo	403 imediato (prova que vale o banco)
Token válido com claim papel: admin mas usuário consulta no banco	403 (prova que o claim é ignorado)
404 (objeto)	Vendedor B altera ou apaga cliente do vendedor A	404 e linha intacta
Vendedor tenta mandar responsavel_id no PUT	ignorado ou rejeitado, dono inalterado
409 (invariantes)	Admin exclui a si mesmo	409
Rebaixar ou excluir o último admin (inclusive por SQL direto, para exercitar o gatilho)	409 / aborto
Dois admins: rebaixar um funciona, rebaixar o segundo falha	200 depois 409
2xx	Cada permissão positiva da matriz	200/201/204
Configuração	RequirePermissao com permissão desconhecida	panic no registro
Registro das rotas, comparando com a matriz	toda rota presente
Contrato FE×BE	Matriz do Go serializada em JSON, comparada com permissoes.ts (ou /auth/me devolvendo permissoes)	iguais

Esqueleto do teste de matriz (cada caso com banco novo, porque o DELETE consome o recurso):

go
type caso struct {
	metodo, rota, corpo string
	esperado            map[string]int // papel → status
}

var casos = []caso{
	{"GET", "/clientes", "", map[string]int{"admin": 200, "vendedor": 200, "consulta": 200}},
	{"POST", "/clientes", clienteJSON, map[string]int{"admin": 201, "vendedor": 201, "consulta": 403}},
	{"PUT", "/clientes/1", clienteJSON, map[string]int{"admin": 200, "vendedor": 200, "consulta": 403}}, // vendedor: dono do cliente 1 no fixture
	{"DELETE", "/clientes/1", "", map[string]int{"admin": 204, "vendedor": 403, "consulta": 403}},
	{"GET", "/usuarios", "", map[string]int{"admin": 200, "vendedor": 403, "consulta": 403}},
	// ... todas as rotas
}

func TestRBACMatriz(t *testing.T) {
	for _, c := range casos {
		for papel, esperado := range c.esperado {
			t.Run(fmt.Sprintf("%s %s como %s", c.metodo, c.rota, papel), func(t *testing.T) {
				db, router := novoAmbienteTeste(t) // banco novo + seed + usuários dos três papéis
				antes := fotografiaClientes(t, db)
				w := chamar(router, c.metodo, c.rota, c.corpo, tokenPara(t, db, papel))
				if w.Code != esperado {
					t.Fatalf("status %d, esperado %d (corpo: %s)", w.Code, esperado, w.Body)
				}
				if esperado == http.StatusForbidden && fotografiaClientes(t, db) != antes {
					t.Fatal("requisição negada alterou dados")
				}
			})
		}
	}
}

func TestTodaRotaEstaNaMatriz(t *testing.T) {
	_, router := novoAmbienteTeste(t)
	conhecidas := rotasDaMatriz(casos) // "METODO /padrao/:id"
	for _, r := range router.Routes() {
		if !conhecidas[r.Method+" "+r.Path] && !rotaPublica(r) {
			t.Errorf("rota %s %s não consta na matriz de RBAC", r.Method, r.Path)
		}
	}
}

Dois pontos de manutenção: use o mesmo helper de token que já gera os JWTs nos testes de autenticação, e para os cenários de claim forjado e de rebaixamento com token antigo, gere o token antes de alterar o banco (UPDATE usuarios SET papel = ...).


Prioridades

Prioridade	Item	Esforço
Imediata	Hotfix 4.1 (RequireRole nas rotas de clientes), após conferir o que o vendedor faz hoje
Imediata	Auto-exclusão e último admin (serviço transacional e gatilhos)
Alta	Teste de matriz mais teste de “toda rota está na matriz” (para a falha 7 não voltar)
Alta	consulta no frontend, cliente:editar e cliente:excluir em permissoes.ts
Média	RequirePermissao com matriz única, permissoes em /auth/me, RequireRole falhando no boot
Média	Propriedade por carteira (decisão de produto primeiro) e DTOs sem campos sensíveis
Baixa	Log de auditoria de mudanças de papel e exclusões, e revisão de PII para consulta

Itens que dependem do código real e valem conferência: se os handlers de clientes.go checam papel internamente (isso reduziria a gravidade da falha 1), se GET /vendas está sob RequireRole, se existe a coluna responsavel, o DTO do PUT /usuarios/:id, e quais botões a UI mostra hoje para o vendedor.
