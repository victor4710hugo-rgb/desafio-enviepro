# Estrutura e avaliação do Krayin CRM

## Estrutura de pastas

```text
laravel-crm-2.2/
├── app/                 # Extensões e código específico da aplicação Laravel
├── bootstrap/           # Inicialização da aplicação e provedores registrados
├── config/              # Configurações do Laravel e dos módulos
├── database/            # Migrations, seeders e factories da aplicação
├── lang/                # Traduções compartilhadas
├── packages/Webkul/     # Módulos funcionais do Krayin CRM
├── public/              # Front controller e arquivos públicos/builds
├── resources/           # CSS, JavaScript e views da aplicação
├── routes/              # Rotas web, API, canais e console
├── storage/             # Arquivos, logs, sessões e caches gerados em runtime
├── tests/               # Testes PHP e JavaScript
├── docs/capturas/       # Capturas de tela incluídas nesta documentação
├── artisan              # CLI do Laravel
├── composer.json        # Dependências e autoload PHP
├── package.json         # Scripts e dependências JavaScript/Vite
└── vite.config.js       # Configuração do Vite e integração Laravel
```

### Organização dos módulos

`packages/Webkul/` contém módulos como Lead, Contact, Activity, Quote, Product,
User, Admin, Core, DataGrid, Automation e Warehouse. Os módulos seguem uma
organização própria; no módulo Lead, por exemplo, `src/` contém Contracts,
Models, Repositories, Services, Providers, Helpers e Database. As telas, rotas
e traduções de cada módulo ficam em seus recursos, conforme a responsabilidade
do pacote. O Composer mapeia esses namespaces `Webkul\...` via PSR-4.

## Funcionalidades observadas

O sistema atende ao que se propõe como CRM com funil: organiza oportunidades
por etapas, permite acompanhar negociações e cotações e oferece dashboard com
indicadores de ganhos, perdas, ticket médio e distribuição por origem. O menu
lateral dá acesso às áreas de oportunidades, cotações, e-mail, atividades,
contatos, produtos e configurações. A busca rápida e o formulário de adição
rápida são recursos úteis para agilizar o trabalho.

## Desempenho observado

As capturas registram pontos de atenção, mas não identificam sozinhas a causa
raiz. Nos testes foi relatado cerca de **668 ms para atender uma chamada**.
Na captura do profiler da tela de Oportunidades, o Debugbar mostra **627 ms**
na aplicação, aproximadamente **1,09 s** em boot e **1,72 s** no total da
requisição. Na captura da tela de login, o tempo exibido é cerca de **2,02 s**.
Esses tempos sugerem investigar o boot do Laravel, consultas ao banco e
carregamento de dependências/assets com profiling e medições repetíveis; não
permitem atribuir o atraso a um componente específico sem análise adicional.

## Capturas de tela

### Tela de login

![Tela de login do Krayin CRM](capturas/login.jpeg)

### Dashboard

![Dashboard com indicadores e gráficos](capturas/dashboard.jpeg)

### Oportunidades e timeline do profiler

![Funil de oportunidades e métricas da requisição no Debugbar](capturas/oportunidades-desempenho.jpeg)

### Ações rápidas

![Janela de adição rápida de registros](capturas/acoes-rapidas.jpeg)

> As capturas documentam uma execução funcional anterior. Após a limpeza do
> ambiente local, `.env`, `vendor/`, `node_modules/` e o banco local foram
> removidos; será necessário reinstalar/configurar esses itens para executar
> novamente o projeto.
