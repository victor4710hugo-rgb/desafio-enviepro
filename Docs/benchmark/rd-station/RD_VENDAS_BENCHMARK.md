# Benchmark: RD Station CRM (RD Vendas)

> Local no repositório: `docs/benchmark/rd-station/RD_VENDAS_BENCHMARK.md`
> Prints: `docs/benchmark/rd-station/prints/` (caminho local: `C:\projetos\desafio-enviepro\docs\benchmark\rd-station\prints`)
> Conta usada no teste: avaliação gratuita, sem plano pago ativo.

## 1. Visão geral do produto

O RD Vendas é o CRM da RD Station. A proposta comercial dele gira em torno de quatro pilares e de um conjunto de recursos de IA.

**Pilares**

| Pilar | Promessa do produto |
|---|---|
| Funil de vendas | Organizar as vendas desde o primeiro dia |
| CRM no WhatsApp | Atualizar negociações sem sair do WhatsApp Web |
| Tarefas organizadas | Nenhum cliente fica sem retorno |
| Histórico de interações | Cada contato registrado na negociação, do início ao fim |

**Recursos de IA**

- Automatização e padronização de atividades repetitivas (follow-ups, ações e gestão de funil).
- Elaboração de propostas personalizadas.
- Follow-ups automatizados. ★

> ★ = ponto forte, algo que vale considerar copiar.

---

## 2. Tela de início

![Tela de início do RD Vendas](prints/01-tela-inicio.png)

**O que a tela mostra**

- Apresentação de produtos e tutoriais que redirecionam para a plataforma de treinamento.
- Card de "progresso de configuração" do CRM, que guia o usuário a criar os primeiros contatos, negociações e tarefas com apoio de vídeos.
- Atalhos para a extensão de WhatsApp, para importação de dados e para integrações.

**Recursos de onboarding e integração**

- **Extensão de WhatsApp:** conecta o WhatsApp Web ao sistema. ★
- **Integrações:** Google Sheets, agenda, Google Calendar e outros. ★
- **Importação de dados:** pensada para quem controla o CRM em planilhas. O sistema oferece um modelo em `.xlsx` ou `.csv` para preenchimento. ★

---

## 3. Navegação e layout

**Estrutura geral**

- Sidebar e topbar fixas, integradas visualmente numa linha suave. Os ícones mostram o título do módulo ao passar o mouse. ★
- O logo fica no canto superior esquerdo e abre um menu para alternar entre RD Vendas e RD Marketing.

**Módulos da sidebar**

| Módulo | Observação |
|---|---|
| Início | Tela de boas-vindas e onboarding |
| Contatos | Lista de pessoas |
| Negociações | Funil de vendas (Kanban) |
| Leads | Entrada de contatos ainda não qualificados |
| Empresas | Lista de organizações |
| Atividades | Tarefas e reuniões |
| Analisar | CRM Live (acompanhamento em tempo real das atividades da equipe sobre os leads), relatórios, performance de vendas, atividade de vendas (indicadores de performance da empresa) e relatório de negociações |
| Análise de marketing | Redireciona para o RD Marketing |
| Marketing (último ícone) | Redireciona para o RD Marketing |

No módulo **Analisar**, apenas o relatório de negociações (um dashboard simples com o resumo da empresa) fica liberado. Todo o restante é bloqueado na versão gratuita.

### 3.1 Busca global

O modal de busca abre vazio, sem sugestões:

![Modal de busca vazio](prints/02-busca-modal-vazio.png)

- **Ponto fraco:** é fácil ficar perdido sem saber o que pesquisar (contatos, empresas, leads?).
- **Ponto forte:** ao digitar qualquer termo, o menu se expande e se divide em resultados agrupados por categoria (Configurações e Ações). ★

![Resultados da busca por "Contatos"](prints/03-busca-resultados-contatos.png)

### 3.2 Ferramentas da topbar

![Ferramentas da topbar](prints/04-topbar-ferramentas.png)

- Pesquisa.
- Acesso a outros serviços da RD.
- Notificações.
- Configuração de parâmetros do funil, de campos e de usuários/equipes.
- Card do usuário, com acesso a mais funcionalidades e ao resumo de vendas. ★

![Menu do card do usuário](prints/05-menu-card-usuario.png)

---

## 4. Configurações

![Tela de configurações](prints/06-configuracoes.png)

A tela de configurações dá acesso aos demais parâmetros do sistema.

### Seu time

- **Convites, usuários e equipes:** gerencia os membros da equipe, envia convites para novos usuários e os organiza em times.

### Avançado

| Configuração | Plano | Descrição |
|---|---|---|
| Importar dados | Todos | Traz informações externas (contatos, empresas ou negociações) para o CRM |
| Multi-vendas | Basic | Permite múltiplos funis ou processos de vendas na mesma conta |
| Metas | Basic | Define e acompanha objetivos de vendas por usuário e por equipe |
| Modelos de proposta | Basic | Cria templates padronizados para agilizar o envio de propostas |
| Assinatura eletrônica | Novo | Envia documentos e propostas para assinatura digital pelo sistema |
| Preferências | Todos | Ajusta o comportamento geral do sistema |
| Enriquecimento de empresas | Novo | Preenche dados cadastrais de organizações a partir de informações básicas, como o CNPJ |
| Integrações | Todos | Conecta o CRM a outras ferramentas, plataformas e APIs |
| Privacidade de dados | Todos | Gerencia permissões, regras de acesso e conformidade com a LGPD |
| Preferências regionais | Todos | Define moeda, fuso horário, idioma e formato de data |
| Venda pelo WhatsApp | Todos | Configura a integração e a extensão gratuita para o WhatsApp Web |

### Ajustes da conta

| Configuração | Descrição |
|---|---|
| Fontes e campanhas | Cadastra e organiza as origens de leads e negociações (Google, indicação, eventos) e as campanhas de marketing |
| Produtos e serviços | Catálogo de itens e valores vinculados às negociações |
| Segmentos | Categoriza clientes e empresas por área de atuação ou setor |
| Motivo de perda | Justificativas padrão que o vendedor seleciona quando a negociação não fecha |
| Informações pré-definidas | Listas e opções de preenchimento rápido usadas nos registros |
| Modelos de e-mail | Textos prontos para padronizar a comunicação da equipe |
| Telefone virtual | Telefonia integrada (VoIP) para realizar e registrar ligações pelo sistema |

---

## 5. Contatos

### 5.1 Lista de contatos

Com a base vazia, a tela exibe um estado vazio com os botões **Filtrar** e **Criar contato**, além de **Importar** no topo.

![Lista de contatos vazia](prints/07-contatos-lista-vazia.png)

### 5.2 Cadastro de pessoa

O cadastro abre em um **modal lateral**, sem sair da lista.

![Modal lateral de cadastro de contato](prints/08-contatos-cadastro-modal.png)

**Campos:** nome, cargo, nome de usuário no WhatsApp, telefone, e-mail e empresa do contato (lista suspensa). A partir do cadastro também é possível iniciar o contato e o envio de comunicação.

**Validação de duplicidade** ★

A lista valida duplicidade nos dados. Ao digitar um e-mail ou telefone já cadastrado, o sistema exibe o alerta "Possível duplicata" com o contato correspondente.

![Alerta de possível duplicata](prints/09-contatos-alerta-duplicidade.png)

### 5.3 Ações sobre a lista

**Ações em lote** ★

Ao selecionar contatos na lista, aparece uma barra de ações que permite criar negociação, alterar os aceites legais, exportar a lista e excluir.

![Barra de ações em lote](prints/10-contatos-selecao-acoes-em-lote.png)

**Botão "Sobre o contato"**

O botão fica na própria linha do contato e abre um painel lateral com os dados dele.

![Botão "Sobre o contato" e ações em lote](prints/11-contatos-botao-sobre-o-contato.png)

![Painel lateral "Sobre o contato"](prints/12-contatos-painel-sobre-o-contato.png)

### 5.4 Sugestões para o nosso CRM

- **Cadastro único para pessoas e empresas.** Não tratar os dois como módulos diferentes. O cadastro terá dois tipos de cliente:
  - **Pessoa física:** CPF e dados básicos.
  - **Pessoa jurídica:** CNPJ e um representante.
- **[DECISÃO PENDENTE]** Criar tipos de cadastro como no Cigam (fornecedor, governo, cliente, colaborador)? Avaliar se isso faz sentido no escopo do MVP.

---

## 6. Negociações (funil de vendas)

![Visão Kanban de Negociações](prints/13-negociacoes-kanban.png)

A visão de **Negociações** é o pipeline de vendas em formato Kanban, visto aqui em uma conta de avaliação, sem plano pago ativo.

### 6.1 Cabeçalho

| Elemento | Função |
|---|---|
| Alternador Kanban / Lista | Alterna entre colunas por etapa e exibição tabular |
| Priorizar negociações | Destaca ou organiza as negociações prioritárias do funil |
| Menu de opções (⋮) | Abre ações adicionais da visualização |
| Ícone de agenda | Acesso rápido aos compromissos ligados às negociações |
| + Criar | Abre o formulário para cadastrar uma nova negociação |

### 6.2 Filtros, ordenação e indicadores

| Elemento | Função |
|---|---|
| Seletor de funil (Funil Padrão) | Escolhe o funil exibido. Criar e editar funis exige os planos Basic ou Pro |
| Responsável (Minhas negociações) | Filtra pelo dono da negociação |
| Status (Todos os status) | Filtra por em andamento, ganhas ou perdidas |
| Ordenação (Criadas por último) | Define a ordem dos cards nas colunas |
| Filtros (0) | Painel de filtros avançados, com contador de filtros extras |
| Chips de resumo | Total de negociações exibidas e filtro ativo por responsável, removível pelo "x" |

### 6.3 Colunas do funil e card de negociação

Cada coluna mostra o nome da etapa, a quantidade de negociações, o valor somado e um ícone de atualização.

| Etapa | Finalidade |
|---|---|
| Sem contato | Primeira etapa do funil |
| Contato feito | O contato inicial já ocorreu |
| Identificação do interesse | Mapeamento de necessidades e interesse do cliente |
| Apresentação | Apresentação da solução ou produto |
| Proposta enviada | Após o envio da proposta comercial (há mais etapas à direita, com rolagem horizontal) |

**Anatomia do card** (exemplo "Venda de Peça", na etapa *Sem contato*):

- status ("Em andamento") com indicador de tempo ou prazo;
- título com link para os detalhes da negociação;
- metadados de pontuação/prioridade (★) e responsável;
- botão **+ Criar tarefa**, que cria uma tarefa vinculada à negociação.

### 6.4 Rodapé e suporte

- Aviso "Personalize seu funil de vendas": criar e editar funis (adicionar, remover e renomear etapas) pertence aos planos Basic e Pro.
- Botão flutuante **Ajuda**, no canto inferior direito.

### 6.5 Cadastrando uma oportunidade

![Detalhe da negociação, aba Produtos](prints/14-negociacao-detalhe-produtos.png)

**Avaliação**

O fluxo é muito simplificado:

- não existe uma página dedicada a produtos;
- os valores são simples, sem desconto;
- não há comissão (por exemplo, para venda acima do valor de tabela);
- não há margem;
- todo esse controle fica em ferramentas externas.

Ao marcar a negociação como ganha, o sistema exibe uma tela de comemoração:

![Negociação ganha, com tela de comemoração](prints/15-negociacao-ganha-celebracao.png)

A negociação aparece então movida no funil:

![Kanban com a negociação movida de etapa](prints/16-negociacoes-kanban-negociacao-movida.png)

**Ponto de atenção:** a negociação vendida permanece no funil, o que é estranho. O sistema precisa acompanhar esse cliente para que ele compre novamente (pós-venda e recompra).

### 6.6 Sugestões para o nosso CRM

#### Módulo de cotações separado do funil

O módulo **Negociações (cotações)** deve existir, mas separado do funil.

1. **Tela inicial:** lista das cotações em aberto, com o botão **Nova cotação**.
2. **Nova cotação (tela própria):**
   - **Cliente:** ID ou nome, para puxar as informações cadastrais.
   - **Tipo de venda:** uso e consumo, serviço, revenda ou industrialização. Esse campo define o cálculo dos impostos exibidos na lista de materiais.
   - **Itens (materiais ou serviços):** com filtros de busca e consulta de estoque físico e virtual. Se o estoque estiver zerado, mostra o prazo de reposição (integração com o ERP).
   - **Valores por item:** preço de tabela, impostos e preço de venda. O vendedor negocia dentro dessa margem e, se vender mais caro, gera comissão.
   - **Condições:** forma de pagamento e método de entrega (FOB/CIF, com cotação de frete pela EnviePro).
   - **Totais:** total por produto (sem impostos), total do frete (depende da modalidade) e total do pedido.
3. **Criar negociação/proposta.** **[DECISÃO PENDENTE]** Verificar qual termo é mais coerente.
4. **Tela da proposta:** a proposta criada abre em tela própria, com opções de envio por e-mail e WhatsApp e geração de PDF.
5. **Integração com o funil:** a proposta criada entra no funil.

#### Entrada de leads

- Solicitações de contato por e-mail e WhatsApp entram direto nos leads e no funil na etapa **Lead sem contato**.
- O sistema preenche automaticamente o canal usado no contato, para gerar indicadores.
- **[DECISÃO PENDENTE]** Oferecer desconto para o cliente que informar se veio por alguma campanha?

#### Pós-venda

- Negociação ganha deve sair do funil de vendas e alimentar um acompanhamento de recompra.

---

## 7. Dashboards

![Dashboard de negociações](prints/17-dashboard-negociacoes.png)

O painel é absolutamente simples. Mostra as vendas de um período, filtradas por funil, usuário e data. A parte útil fica escondida atrás dos planos pagos:

![Recursos bloqueados nos planos Basic e Pro](prints/18-dashboard-recursos-bloqueados.png)

Resumo do que cada relatório mostra (gerado com apoio de IA):

| Relatório | Plano | O que mostra |
|---|---|---|
| Negociações criadas, vendidas e perdidas | Gratuito | Evolução da quantidade de oportunidades criadas, ganhas e perdidas por período |
| Valores das negociações | Gratuito | Soma dos valores vendidos por período no funil selecionado |
| Produtos e serviços | Basic | Quantidade e total de produtos vendidos |
| Conversão entre etapas do funil | Basic | Percentuais de avanço, fechamento e perda em cada fase |
| Motivos de perda | Basic/Pro | Frequência e causas registradas para negociações perdidas |
| Tempos médios e indicadores | Parte Basic | Contagem de negócios, ticket médio, valores e tempo médio até a venda ou a perda |

---

## 8. Preços e planos

> Valores consultados na página oficial de planos do RD Station CRM em 17/12/2026. Preços mudam com frequência, então confirme em `rdstation.com/planos/crm` antes de usar em decisão.

### 8.1 Planos

| Plano | Preço | Funis de vendas | Destaques |
|---|---|---|---|
| Free | Gratuito, sem prazo de validade | 1 funil, até 5 etapas | Até 4 usuários na conta; suporte por e-mail |
| Basic | R$ 65,70 por usuário/mês (cobrança no plano anual) | Ilimitados, até 12 etapas cada | Funis personalizáveis, Multi-vendas, Metas, Modelos de proposta, mais de 30 integrações, suporte por chat |
| Pro | R$ 117,90 por usuário/mês (cobrança no plano anual) | Ilimitados, até 12 etapas cada | Tudo do Basic, sugestões de tarefas com IA, 1 perfil de acesso personalizado |
| Advanced | Sob consulta | Ilimitados, até 12 etapas cada | Tudo do Pro, até 10 perfis de acesso personalizados |

**[A CONFIRMAR]** Preço mensal (sem plano anual) de Basic e Pro. A página oficial destaca apenas o valor do plano anual.

### 8.2 Contrato e pagamento

- **Periodicidade:** mensal ou anual, com mínimo de 1 mês.
- **Forma de pagamento:** cartão ou boleto.
- **Parcelamento:** o plano anual pode ser parcelado em até 12x.

### 8.3 Regras que impactam a decisão

| Regra | O que significa na prática |
|---|---|
| Usuários no Pro | O valor inicial já inclui 4 usuários. Usar menos não reduz o preço base. Para uma equipe de 2 a 10 vendedores, equipes pequenas pagam por licenças que talvez não usem. |
| Upgrade da conta | Não dá para manter o plano Free e adicionar usuários extras do Basic. O plano vale para a conta inteira, então o upgrade muda todos os usuários de uma vez. |
| Implementação | Self-service por padrão. Consultoria ou implementação é opcional e contratada à parte. |

**[A CONFIRMAR]** Como o mínimo de 4 usuários do Pro é cobrado: preço por usuário × 4 ou um valor inicial fechado. Não calcular o total antes de confirmar na página.

### 8.4 Leitura para o nosso CRM

- **Gating agressivo:** funis personalizados, metas, modelos de proposta e os relatórios úteis ficam atrás do Basic e do Pro (ver seções 4 e 7). Isso reforça nossa decisão de entregar esses recursos no MVP.
- **Cobrança por usuário:** modelo comum de mercado. Para uma operação de 2 a 10 vendedores, o custo cresce linearmente com a equipe.
- **Mínimo de 4 usuários no Pro:** barreira para empresas pequenas e um ponto a evitar na nossa precificação.
- **Upgrade atrelado à conta inteira:** limita a flexibilidade de quem quer testar recursos pagos com poucos usuários.

---

## 9. Síntese: copiar, melhorar e ignorar

### Copiar

- Barra lateral e topbar fixas, com ícones que revelam o nome do módulo ao passar o mouse.
- Busca global que se expande e agrupa os resultados por categoria depois de digitar.
- Validação de duplicidade no cadastro de contatos.
- Ações em lote na lista de contatos (criar negociação, alterar aceites legais, exportar, excluir).
- Modal lateral para cadastro e para ver detalhes do contato.
- Importação por planilha, com modelo `.xlsx`/`.csv` pronto.
- Card de progresso de configuração no onboarding.
- Follow-ups automáticos e integração com WhatsApp.

### Melhorar

- **Cadastro:** unificar pessoa física e jurídica em um só cadastro, com CPF ou CNPJ.
- **Cotações:** criar um módulo próprio, com produtos, impostos, estoque, margem, comissão, frete e geração de PDF.
- **Pós-venda:** acompanhar o cliente depois da venda, para incentivar a recompra.
- **Relatórios:** entregar no plano básico o que o RD bloqueia (conversão por etapa, motivos de perda, ticket médio).
- **Canal de entrada:** registrar automaticamente a origem do contato (e-mail ou WhatsApp).
- **Precificação:** evitar mínimo de usuários por plano e permitir upgrade parcial, sem trocar a conta inteira.

### Ignorar

- Redirecionamentos para outros produtos da suíte (RD Marketing).
- Bloqueios por plano em recursos essenciais do funil.
- Consultoria de implementação paga à parte como requisito para começar a usar o produto.

---

## Apêndice: índice dos prints

| Arquivo | Conteúdo |
|---|---|
| `01-tela-inicio.png` | Tela inicial com onboarding |
| `02-busca-modal-vazio.png` | Busca global vazia |
| `03-busca-resultados-contatos.png` | Busca com resultados agrupados |
| `04-topbar-ferramentas.png` | Ícones da topbar |
| `05-menu-card-usuario.png` | Menu do card do usuário |
| `06-configuracoes.png` | Tela de configurações |
| `07-contatos-lista-vazia.png` | Lista de contatos vazia |
| `08-contatos-cadastro-modal.png` | Modal de cadastro de contato |
| `09-contatos-alerta-duplicidade.png` | Alerta de possível duplicata |
| `10-contatos-selecao-acoes-em-lote.png` | Barra de ações em lote |
| `11-contatos-botao-sobre-o-contato.png` | Botão "Sobre o contato" |
| `12-contatos-painel-sobre-o-contato.png` | Painel lateral do contato |
| `13-negociacoes-kanban.png` | Funil em Kanban |
| `14-negociacao-detalhe-produtos.png` | Detalhe da negociação, aba Produtos |
| `15-negociacao-ganha-celebracao.png` | Tela de comemoração da venda |
| `16-negociacoes-kanban-negociacao-movida.png` | Kanban com negociação movida |
| `17-dashboard-negociacoes.png` | Dashboard de negociações |
| `18-dashboard-recursos-bloqueados.png` | Relatórios bloqueados por plano |
