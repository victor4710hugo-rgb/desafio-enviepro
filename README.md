# Desafio EnviePro — CRM

CRM construído com inteligência artificial para o Desafio EnviePro.

| Camada | Tecnologia | Pasta |
|--------|------------|-------|
| Front-end | Next.js 16 + React 19 + TypeScript + Tailwind CSS 4 | `frontend/` |
| Back-end | Go + Gin | `backend/` |
| Banco de dados | SQLite (driver `modernc.org/sqlite`, sem compilador C) | `backend/crm.db` (gerado ao rodar) |

## Status atual do sistema

Última verificação: **15/12/2026**

| Item | Estado | Evidência atual |
|------|--------|-----------------|
| API Go/Gin e SQLite | Implementado | CRUD de clientes e usuários, funil, oportunidades e vendas |
| Login com JWT | Implementado | Token HS256 com validade de 8 horas e validação da sessão por `/auth/me` |
| RBAC com administrador e vendedor | Implementado | Regras no front-end e no back-end; testes de autorização existentes |
| Front-end Next.js | Implementado | Páginas iniciais, CRM, clientes, funil, vendas, configurações e usuários |
| Tema claro/escuro | Implementado | Preferência persistida no navegador via `localStorage` |
| Testes automatizados do back-end | Passando | `go test ./...` passou em 15/12/2026 |
| Build de produção do front-end | Passando | `npm run build` compilou e gerou todas as rotas |
| Qualidade estática do front-end | Atenção | `npm run lint` ainda encontra 13 erros no componente `Topbar.tsx` |

### Implementado

- **Autenticação:** login com e-mail/senha, hash bcrypt, token JWT, sessão por `sessionStorage`, logout e renovação da validação da sessão.
- **Controle de acesso:** dois papéis (`admin` e `vendedor`), proteção de rotas no Next.js e regras equivalentes nas rotas do Go.
- **Usuários:** listagem, busca, criação, edição, exclusão, troca de papel e proteção contra rebaixar o último administrador ou alterar o próprio papel.
- **Clientes:** listagem, filtros, busca, criação, edição e exclusão com validação no back-end.
- **CRM:** indicadores de carteira, funil por etapa, tabela de clientes e destaque visual para contatos sem atualização há mais de 15 dias.
- **Funil:** resumo por etapa e lista de oportunidades com dados do cliente.
- **Vendas:** resumo do mês atual (total, quantidade e ticket médio) e lista de vendas.
- **Interface:** sidebar responsiva, topbar, busca, ações rápidas, tema claro/escuro, menús de acesso e feedback de acesso negado.
- **Configurações:** interface para dados da empresa, preferências e integrações; a aba de usuários só aparece para administradores.
- **Resiliência da API:** respostas de erro padronizadas, recuperação de panic, logs de requisição e CORS restrito ao front-end local.
- **Documentação e evidências:** relatório do projeto, benchmarks de CRM, documentação técnica, contraste de temas e benchmark empírico das IAs em `docs/`.

### Ainda falta ou precisa de evolução

- **Persistência das configurações da empresa e das preferências:** a tela atual aplica mudanças apenas na sessão e informa que a gravação permanente ainda não foi habilitada.
- **Integrações:** a aba existe na interface, mas conexões reais ainda não foram implementadas.
- **Oportunidades e vendas:** o sistema consulta e exibe os dados, mas ainda não possui CRUD completo para criar, editar ou excluir oportunidades e vendas pela API/tela.
- **Lint do front-end:** corrigir os erros de `react-hooks/set-state-in-effect` e `react-hooks/refs` apontados em `frontend/app/components/Topbar.tsx`.
- **Cobertura de testes do front-end:** não há script nem suíte automatizada de testes React/Next.js; a validação atual é lint + build.
- **Produção:** falta preparar implantação automatizada, HTTPS, migrações versionadas, estratégia de backup do SQLite e configuração de ambiente por provedor.
- **Segurança operacional:** o `.env` deve ser substituído por um arquivo de exemplo versionado e por um segredo JWT forte exclusivo de cada ambiente.
- **Dados de configuração:** criar endpoints e tabelas persistentes caso dados da empresa, preferências e integrações deixem de ser apenas configurações locais da interface.

## Pré-requisitos

Instale e confirme as versões em um terminal novo:

| Programa | Download | Teste |
|----------|----------|-------|
| Git | https://git-scm.com/downloads | `git --version` |
| Node.js (versão LTS) | https://nodejs.org | `node -v` e `npm -v` |
| Go | https://go.dev/dl/ | `go version` |

Depois de instalar cada programa, feche e abra o terminal de novo.

## 1. Baixar o projeto

```powershell
git clone https://github.com/victor4710hugo-rgb/desafio-enviepro.git
cd desafio-enviepro
```

## 2. Rodar o back-end (terminal 1)

Crie o arquivo `.env` na raiz do projeto com as variáveis abaixo:

```dotenv
JWT_SECRET=troque-por-uma-chave-com-pelo-menos-32-caracteres
ADMIN_EMAIL=admin@enviepro.br
ADMIN_PASSWORD=troque-a-senha-inicial
```

```powershell
cd backend
go mod tidy
go run .
```

- A API sobe em **http://localhost:8080**.
- O `crm.db` **não vem no repositório**. Ele é criado na primeira execução e, se estiver vazio, o próprio back-end insere os dados fictícios (20 clientes, 30 oportunidades e 25 vendas). Não é preciso rodar nenhum comando de seed.
- Para gerar os dados de novo: pare o servidor (`Ctrl+C`), apague `backend/crm.db` e rode `go run .` outra vez.
- O resumo de vendas considera o **mês atual**. Se o banco foi criado em outro mês, apague o `crm.db` para gerar dados novos.

Confira no navegador:

- http://localhost:8080/health
- http://localhost:8080/clientes
- http://localhost:8080/funil
- http://localhost:8080/oportunidades
- http://localhost:8080/vendas/resumo
- http://localhost:8080/vendas

## 3. Rodar o front-end (terminal 2)

Abra um **segundo** terminal na raiz do projeto:

```powershell
cd frontend
npm install
npm run dev
```

Abra **http://localhost:3000**. O back-end precisa estar rodando.

> **Acesse sempre por `localhost`.** O back-end só libera CORS para `http://localhost:3000`. Abrir o front pelo IP da rede (por exemplo `192.168.x.x:3000`) faz as telas aparecerem sem dados e pode gerar erro de WebSocket no modo de desenvolvimento.

Se a API estiver em outro endereço, crie `frontend/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:8080
```

## Páginas

| Endereço | Conteúdo |
|----------|----------|
| `/` | Início |
| `/crm` | Painel de CRM (indicadores, funil, clientes) |
| `/clientes` | Lista de clientes |
| `/funil` | Funil de vendas, com clientes de cada etapa |
| `/vendas` | Vendas |
| `/configuracoes` | Configurações |
| `/usuarios` | Gestão de usuários (somente administrador) |

## Rotas da API

| Rota | O que devolve |
|------|---------------|
| `POST /auth/login` | Token JWT e dados públicos do usuário |
| `GET /auth/me` | Usuário autenticado |
| `GET /health` | Status da API |
| `GET, POST, PUT, DELETE /usuarios` | CRUD e consulta de usuários |
| `GET /clientes` | Lista de clientes |
| `GET /clientes/:id` | Dados de um cliente |
| `POST /clientes` | Cria um cliente |
| `PUT /clientes/:id` | Atualiza um cliente |
| `DELETE /clientes/:id` | Exclui um cliente |
| `GET /funil` | Quantidade e valor por etapa (Prospecção, Qualificação, Proposta, Negociação, Fechada) |
| `GET /oportunidades` | Oportunidades com dados do cliente |
| `GET /vendas/resumo` | Total vendido, quantidade e ticket médio do mês |
| `GET /vendas` | Vendas com o nome do cliente |

## Verificar o projeto

```powershell
cd backend
go test ./...

cd frontend
npm run lint
npm run build
```

No estado atual:

- `go test ./...`: **passa**
- `npm run build`: **passa**
- `npm run lint`: **falha com 13 erros no `Topbar.tsx`**, conforme o status acima

## Estrutura

```
desafio-enviepro/
├── frontend/       Next.js (páginas, sidebar, painel)
│   └── app/        crm, clientes, funil, vendas, configuracoes, usuarios, login, components
├── backend/
│   ├── main.go     API, rotas, middleware e CORS
│   ├── auth.go     autenticação JWT
│   ├── usuarios.go gestão de usuários e RBAC
│   ├── clientes.go CRUD de clientes
│   ├── seed.go     dados fictícios
│   └── *_test.go   testes unitários e de integração
├── docs/           benchmarks, documentação, testes de IAs e evidências
├── prompts.json    prompts usados no desafio
├── RELATORIO.md    relatório de implementação
└── README.md
```

O `.gitignore` deixa de fora `node_modules`, `.next`, `crm.db`, executáveis `.exe` e arquivos `.env`.

## Histórico de branches

O trabalho foi feito em uma branch por etapa e depois integrado à `main`:

`passo-2-estrutura` → `passo-3-backend` → `passo-3.1-dados-e-rotas` → `passo-3.2-crm-completo` → `passo-4-ajustes`

## Problemas comuns

- **Comando não reconhecido (`git`, `node`, `go`):** o programa não entrou no PATH. Reinicie o computador ou reinstale marcando a opção de adicionar ao PATH.
- **Telas sem dados:** confirme que o back-end está rodando em `localhost:8080` e que o front foi aberto por `localhost:3000`.
- **Porta ocupada:** feche o programa que usa a porta 3000 ou 8080.
- **Avisos `LF will be replaced by CRLF` no Git:** são só conversão de final de linha no Windows e não impedem commit nem push.
