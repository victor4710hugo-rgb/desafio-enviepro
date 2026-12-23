# Benchmark: EspoCRM

> Local no repositório: `docs/benchmark/espocrm/ESPOCRM_BENCHMARK.md`
> Prints: `docs/benchmark/espocrm/prints/` (caminho local: `C:\projetos\desafio-enviepro\docs\benchmark\espocrm\prints`)
> Conta usada no teste: ambiente de avaliação (Trial) na nuvem do EspoCRM, válido de 20/12/2026 a 20/01/2027, com 1 de 3 usuários, 604 de 100.000 registros e 21,11 MB usados.

## 1. Visão geral do produto

O EspoCRM é um CRM de código aberto, com núcleo gratuito para auto-hospedagem e extensões pagas que ampliam as funções. Neste teste foram avaliados a tela inicial, a administração, contas, contatos, leads, oportunidades, atividades, marketing, relatórios, o módulo de vendas e compras (produtos, cotações, faturas, envio, devoluções, suprimentos e estoque) e o modelo de preços.

**Pontos de destaque**

- Cobre o ciclo comercial inteiro dentro do mesmo sistema (lead, oportunidade, cotação, fatura, envio, devolução, compra e estoque), algo que os outros CRMs testados não entregam. ★★
- Licença por instância com usuários ilimitados, em vez de cobrança por usuário. ★
- Edição de campos direto na tela, calendário e e-mail integrados, conversão de lead em um clique. ★
- Núcleo gratuito e extensões modulares, compradas sob demanda.

**Pontos fracos gerais**

- Sem onboarding: o usuário é jogado direto na tela inicial, ao contrário do RD Vendas e do HubSpot, que apresentam o fluxo básico.
- Cadastros incompletos para o Brasil (sem CPF/CNPJ, telefone com código do país manual).
- Moeda padrão em dólar (ver seção 3.3).

> ★ = ponto forte, algo que vale considerar aproveitar. ★★ = ponto muito forte.

---

## 2. Tela de início e dashboards

![Tela inicial do EspoCRM](prints/01-tela-inicial-home.png)

Ao iniciar a versão de testes, o usuário cai direto numa tela com os principais indicadores do CRM. As páginas se dividem em: Homepage, Vendas, Analytics, Gestão de vendas, Central de chamadas e Projetos.

**Modelo de dashboards travado.** A personalização é limitada aos painéis (dashlets) abaixo:

| Grupo | Painéis disponíveis |
|---|---|
| Minhas listas e tarefas (acompanhamento pessoal) | Meus atendimentos, Meus leads, Minhas atividades, Minhas ligações, Minhas oportunidades, Minhas reuniões, Minhas tarefas e Minha caixa de entrada |
| Vendas, relatórios e análises | Funil de vendas, Oportunidades por estágio, Oportunidades por origem do lead, Vendas por mês, Report (relatórios personalizados) e Intelligence (painéis de análise) |
| Agenda e fluxo geral | Calendário (eventos, reuniões e ligações agendadas), Fluxo (linha do tempo com atualizações recentes) e Lista de registro (lista filtrável de qualquer entidade) |
| Utilitários e integrações | Memo (anotações rápidas), Iframe (incorpora páginas ou sistemas externos) e VoIP Settings (atalho para a telefonia) |

![Homepage com abas e painéis](prints/02-homepage-abas-dashboards.png)

---

## 3. Navegação e administração

### 3.1 Topbar

![Topbar](prints/03-topbar-busca-e-atalhos.png)

Topbar muito sucinta, com barra de pesquisa, histórico do último módulo visualizado, botão de acesso rápido (+), notificações do sistema e menu do usuário.

**Criação rápida (+).** Cria conta, contato, lead, oportunidade, reunião, ligação, tarefa, atendimento, e-mail e tarefa de projeto a partir de qualquer tela. ★

![Menu de criação rápida](prints/04-topbar-menu-criar-rapido.png)

**Menu do usuário.** Dá acesso a Administração, Preferências, Sobre e Sair.

![Menu do usuário](prints/05-topbar-menu-usuario.png)

### 3.2 Administração

É onde ficam os ajustes globais, as permissões, a estrutura de dados, as automações e os módulos adicionais.

| Seção | O que reúne | Itens que interessam ao nosso CRM |
|---|---|---|
| Sistema | Ajustes técnicos, aparência, segurança e manutenção | Autenticação, notificações (in-app e e-mail), moeda, integrações, extensões, tarefas agendadas (cron), limpar cache e reconstruir |
| Usuários | Controle de acesso e auditoria | Usuários, times, regras (permissões), log de autorização, tokens de sessão, histórico de ações (trilha de auditoria) e usuários de API ★ |
| Personalização | Modelo de dados e telas sem mexer no código | Gerenciador de entidades (entidades, campos e relacionamentos), layouts de lista, detalhe e edição, rótulos e filtros/painéis de relatório ★ |
| Mensagem | Canais de comunicação | SMTP, contas IMAP (importação e Email-to-Case), caixas de grupo e pessoais, filtros e modelos de e-mail, SMS |
| Portal | Acesso externo | Portais, usuários e regras de portal |
| Setup | Recursos operacionais | Calendário de horário de trabalho, modelos de dashboard, captura de lead (formulários web), modelos de PDF, webhooks, OAuth |
| Data | Carga, armazenamento e logs | Importação de registros via CSV, anexos, jobs, cofre de segredos de API (App Secrets), **Pipelines (vários funis)** e log da aplicação ★ |
| Misc | Ferramentas | Sandbox de fórmula (editor e testador de scripts) |
| Intelligence | IA, governança e custos | Integração com IA, log de consumo, planos e cotas, tabela de preços de modelos e extrato |
| Workflows e BPM | Automação de rotinas | Workflows (regras por evento ou condição), flowcharts e processos |
| Real Estate | Módulo imobiliário | Localidades e regras de compatibilidade de imóveis |
| Sales Pack | Comercial, faturamento, impostos e cobrança | Regras de preço por fórmula, perfis e regras de imposto, arredondamento, meios e prazos de pagamento e intervalos de assinatura |
| MCP e integrações | Agentes de IA e telefonia | Endpoints MCP e configuração de VoIP e troncos |

### 3.3 Preferências e moeda

![Preferências do usuário](prints/06-preferencias-usuario-moeda.png)

Nas preferências é possível mudar as informações básicas do usuário e da empresa e organizar as informações exibidas em algumas telas. A tela permite escolher idioma (há português do Brasil), fuso horário, formatos de data e hora, moeda padrão e separadores numéricos.

O documento de origem afirma que o sistema funciona nativamente só com dólar (USD), sem suporte a outras moedas. **[A CONFIRMAR]** O menu de Administração lista "Moeda" com moedas base e taxas de câmbio, então vale testar se o real (BRL) pode ser habilitado ali.

---

## 4. Contas (empresas)

![Lista de contas](prints/07-contas-lista.png)

Módulo **Contas** (*Accounts*): cadastro central de empresas, organizações e instituições com as quais há relacionamento comercial (clientes, parceiros, revendedores, investidores e filiais). A lista do teste tem 14 registros.

**Para que serve**

- Centralizar nome, segmento (*Industry*), tipo de relação (*Type*) e país (*Country*).
- Ser a âncora que liga contatos, leads, oportunidades, e-mails, reuniões, ligações, tarefas, atendimentos e documentos.
- Filtrar a base, pesquisar e operar em lote por caixas de seleção.
- Mapear hierarquias, distinguindo matriz e filial. ★

**Como se diferencia dos módulos vizinhos**

| Módulo | Papel |
|---|---|
| Conta | A organização |
| Contato | A pessoa que trabalha nela |
| Lead | Prospecto ainda não qualificado |
| Oportunidade | Negócio específico, com valor e estágio |

### 4.1 Cadastro de conta

![Cadastro de conta](prints/08-conta-cadastro.png)

O cadastro traz as informações padrão do cliente. Pontos observados:

- O telefone exige o código do país, mas o CRM não avisa isso.
- O usuário designado precisa ser preenchido manualmente.
- **Classificação da conta** como cliente, investidor, revendedor ou parceiro. ★

![Tipo de relação da conta](prints/09-conta-tipo-de-relacao.png)

É possível designar um vendedor e um time para tratar a conta.

### 4.2 Página da conta

![Página de detalhe da conta](prints/10-conta-pagina-detalhe.png)

Depois de cadastrada, a conta permite, direto da página:

- Criar oportunidades e atividades (enviar e-mails e registrar horários de ligação, sem poder fazer a ligação a partir dali).
- Ver o histórico de atividades e designar tarefas.
- **Anexar documentos** como ficha cadastral, DRE e outros documentos usados em análise de crédito. ★

### 4.3 Avaliação

- **Pontos positivos:** acesso a todas as informações do cliente na mesma página.
- **Pontos negativos:** faltam muitas informações. O cadastro não pede CPF (pessoa física) nem CNPJ (pessoa jurídica), o telefone é complexo de preencher e o cadastro não é consolidado: é preciso cadastrar a pessoa em Contatos, a empresa em Contas e depois vincular as duas (retrabalho).

---

## 5. Contatos (pessoas)

![Cadastro de contato](prints/11-contato-cadastro.png)

Cadastra as pessoas e é nesta tela que se faz a associação com a empresa. Valem os mesmos pontos positivos e negativos de Contas. Falta ainda:

- CPF.
- Divisão por cargos.
- Termos de aceite de uso de dados, envio de e-mails e contato (LGPD).

---

## 6. Leads

![Cadastro de lead](prints/12-lead-cadastro.png)

Módulo muito simplificado.

- **Retrabalho:** os dados do contato precisam ser selecionados manualmente, e não é possível preencher o CNPJ para puxar as informações da base.
- **Sem produto ou serviço:** não há campo para o item que entrará na oportunidade. O preço é digitado à mão, sem cálculo de impostos e sem consulta de estoque.

**Edição direta no campo.** Clicar no campo permite editar sem abrir um menu de edição; o "V" confirma e salva. ★

![Status do lead em edição direta](prints/13-lead-edicao-inline-status.png)

Status disponíveis: Novo, Atribuído, Em processo, Convertido, Reciclado e Morto.

![Opções de status do lead](prints/14-lead-edicao-inline-opcoes-status.png)

### 6.1 Conversão de lead

Ao cadastrar o lead, o botão **Converter** aparece no cabeçalho. ★

![Botão de converter](prints/15-lead-botao-converter.png)

Na conversão é possível transformar o lead em conta, contato ou oportunidade.

![Opções de conversão](prints/16-lead-conversao-opcoes.png)

![Lead convertido para](prints/17-lead-convertido-para.png)

Uma vez gerada a oportunidade, o cliente vai para o funil.

---

## 7. Oportunidades

![Funil de oportunidades](prints/18-oportunidades-funil.png)

![Página de detalhe da oportunidade](prints/19-oportunidade-pagina-detalhe.png)

A página da oportunidade é mais uma tela de acompanhamento do cliente. Não há informações sobre a venda, o produto, o prazo e o frete, mas é possível registrar os itens negociados e seus valores.

**Materiais (itens)**

![Itens da oportunidade](prints/20-oportunidade-itens-materiais.png)

![Seleção de produtos](prints/21-oportunidade-selecao-de-produtos.png)

- **Ponto negativo:** ao abrir a lista de materiais, a tela é pouco responsiva e não atualiza em tempo real.

---

## 8. Atividades

![Menu de atividades](prints/22-atividades-menu.png)

- **E-mail:** envio direto pelo CRM. ★

![Calendário interativo](prints/23-calendario-interativo.png)

- **Calendário:** interativo, dentro do CRM. ★

![Cadastro de reunião](prints/24-reuniao-cadastro.png)

- **Reuniões:** registro com linha do tempo disponível.

![Cadastro de ligação](prints/25-ligacao-cadastro.png)

- **Ligações:** agendamento e registro de chamadas. Na versão de teste não foi possível ligar direto pelo sistema, mas existe uma extensão de VoIP para isso. ★

![Quadro de tarefas](prints/26-tarefas-quadro.png)

- **Tarefas:** quadro (funil) das tarefas em andamento. ★

![Suporte: atendimentos e base de conhecimento](prints/27-suporte-atendimentos-e-base-de-conhecimento.png)

- **Suporte:** registro de atendimentos e resultados, além de uma base de conhecimento com informações e treinamentos sobre o próprio sistema.

---

## 9. Marketing, workflows e relatórios

![Campanhas e listas de alvo](prints/28-marketing-campanhas-e-listas-alvo.png)

- **Campanhas e listas de alvo:** o CRM dispara e-mails de campanha para listas personalizadas de clientes.

![Workflow de campanha](prints/29-marketing-workflow-de-campanha.png)

- **Automação por workflow:** os disparos podem ser automatizados. ★

![Envio automático de relatórios](prints/30-relatorios-envio-automatico.png)

- **Relatórios automáticos:** é possível agendar o envio de relatórios aos usuários sobre tudo o que acontece no sistema, de chamadas a solicitações de pagamento. ★

---

## 10. Vendas e compras

![Menu de vendas e compras](prints/31-menu-vendas-e-compras.png)

O EspoCRM tem um módulo de vendas "escondido" entre as suas funções. Diferente de todos os CRMs testados, apresenta um módulo dedicado a cotações, disponibilidade de estoque, ordens de venda e envio. ★★

> Este módulo é a extensão paga **Sales Pack** (ver seção 11). Foi acessível no ambiente de teste.

![Submenus de vendas e compras](prints/32-vendas-e-compras-submenus.png)

Os submenus reúnem produtos, cotações, ordens de venda, faturas, ordens de entrega, devoluções, notas de crédito, fornecedores, ordens de compra, ordens de recebimento, contas a pagar, pagamentos, assinaturas, transferências, ajustes de inventário, armazéns, números de inventário e transações de inventário.

### 10.1 Produtos

![Cadastro de produto](prints/33-produto-cadastro.png)

Criação simplificada de produtos. ("Melhor que nada.")

| Pontos positivos | Pontos negativos |
|---|---|
| Cadastro facilitado | Sem campos de NCM, CFOP e origem do produto (nacional ou importado) |
| Já é um diferencial ter o recurso sem comprar um módulo de anexos | Não diferencia produto de serviço |
| | Sem campo de imagem e sem cadastro de materiais alternativos |

### 10.2 Cotações

![Cotação](prints/34-cotacao-detalhe.png)

Sistema de cotação muito completo. **(Copiar, adaptar para o Brasil e melhorar.)** ★★

- **O que tem:** quase todos os campos de uma cotação, custos de frete, condição de pagamento ★★, lista de materiais com escolha entre tabelas de preço, descontos, taxas e emissão de uma cópia para enviar ao cliente.
- **O que falta:**
  - Campo para diferenciar o tipo de imposto pago.
  - Nome do responsável pela venda.
  - Destino do desconto e se ele gera comissão para o responsável ou a equipe.

### 10.3 Faturas e envio

![Fatura](prints/35-fatura-detalhe.png)

- **Faturas:** compras faturadas são registradas e acompanhadas direto no CRM. ★★

![Ordem de envio](prints/36-ordem-de-envio.png)

- **Ordens de envio:** o sistema gera ordens de entrega, mas não foi localizado para onde vão as ordens de separação, embalagem e expedição dos produtos.

### 10.4 Devoluções

![Menu de devoluções](prints/37-devolucoes-menu.png)

Sistema muito completo: trata as devoluções, registra, devolve o dinheiro ou gera crédito para compras futuras do cliente. ★

### 10.5 Suprimentos

![Menu de suprimentos](prints/38-suprimentos-menu.png)

Cobre todo o ressuprimento: fornecedores, ordens de compra, ordens de recebimento, contas a pagar e boletos dos pedidos. ★★

### 10.6 Estoque (WMS)

![Menu de estoque](prints/39-estoque-menu-wms.png)

![Estoque do produto por armazém](prints/40-produto-estoque-por-armazem.png)

> O documento de origem não traz comentário sobre este tópico. Os prints mostram transferências, ajustes de inventário, armazéns, números de inventário e transações, além do estoque do produto por armazém e por número de inventário.

---

## 11. Modelo comercial e preços

### 11.1 Pontos principais

- **Open source modular:** o núcleo gratuito, para auto-hospedagem, cobre leads, contas, contatos, oportunidades, e-mails, chamadas, reuniões, tarefas básicas, atendimentos, base de conhecimento e funil simples. As extensões são módulos que ampliam essas funções.
- **Licença por instância:** as extensões pagas têm licença anual por instância, com **usuários ilimitados** e 1 ano de atualizações, em vez de cobrança por usuário. ★
- **Impostos à parte:** os valores não incluem impostos locais (Sales Tax, VAT ou GST), que podem ser aplicados no checkout conforme o país.
- **Gargalos do plano base:** sem automações complexas (BPM), sem gestão de estoque e faturamento e com sincronização de e-mail básica (IMAP/SMTP).

### 11.2 Extensões

> Valores em dólar (USD), por 1 ano, conforme o documento de origem. **[A CONFIRMAR]** a data da consulta e os valores na página oficial antes de usar em decisão.

**Gestão, automação e produtividade**

| Extensão | Valor (1 ano) | Para que serve |
|---|---|---|
| Advanced Pack | US$ 395 | Relatórios personalizados, BPM e workflows automatizados |
| Sales Pack | US$ 260 | Ciclo comercial completo: produtos, preços, cotações, faturamento, compras e controle de estoque |
| Project Management | US$ 230 | Projetos com tarefas, marcos, quadros e gráfico de Gantt |
| Meeting Scheduler | US$ 195 | Agendamento online (estilo Calendly) e rodízio de reuniões |
| Intelligence | US$ 129 | IA: resumo, colagem inteligente, compositor de e-mails e fórmulas |

**Integrações de comunicação, vendas e marketing**

| Extensão | Valor (1 ano) | Para que serve |
|---|---|---|
| VoIP Integration | US$ 388 | Telefonia nativa compatível com 3CX, Twilio, Asterisk, Starface e Binotel |
| Outlook Integration | US$ 240 | Sincronização de calendário e contatos do Outlook e autenticação segura de e-mail |
| Google Integration | US$ 190 | Sincronização de Google Agenda e Contatos e autenticação segura do Gmail |
| MailChimp Integration | US$ 190 | Sincronização de listas de segmentação e atividade dos contatos |
| Zoom Integration | US$ 110 | Criação de reuniões do Zoom dentro do CRM |
| Stripe Integration | US$ 95 | Canal de pagamentos via Stripe |

**Extensões gratuitas:** MCP Extension (transforma o EspoCRM em servidor MCP para agentes de IA) e Real Estate (módulos de imóveis e solicitações para o setor imobiliário).

### 11.3 Plano base versus com extensões

| Recurso | Plano base (grátis) | Com extensões |
|---|---|---|
| Usuários | Ilimitados | Ilimitados (licença por instância) |
| Funil e contatos | Completo | Completo, com automações |
| Relatórios e automação | Apenas filtros e regras básicas | Relatórios avançados, BPM e workflows (Advanced Pack) |
| Orçamentos e estoque | Não possui | Catálogo, cotações, faturas e estoque (Sales Pack) |
| Projetos | Apenas tarefas simples | Projetos, Gantt, marcos e boards (Project Management) |
| IA e produtividade | Manual (ou via API própria) | Resumos, e-mails e fórmulas com IA (Intelligence) |
| Sincronização externa | IMAP/SMTP padrão | Nativa com Google, Outlook, VoIP, Zoom, Stripe e MailChimp |

### 11.4 Custo versus benefício

| Cenário | Custo anual | Observação |
|---|---|---|
| Gestão, automação e produtividade (5 extensões) | US$ 1.209 | Advanced + Sales + Project Management + Meeting Scheduler + Intelligence |
| Integrações (6 extensões) | US$ 1.213 | VoIP + Outlook + Google + MailChimp + Zoom + Stripe |
| **Todas as 11 extensões pagas** | **US$ 2.422** (cerca de US$ 201,83/mês) | Sem impostos locais nem custos de servidor e hospedagem |
| Essencial: Advanced Pack + Sales Pack | US$ 655 (cerca de US$ 54,58/mês) | Substitui planilhas e dá escala |
| Plano base | US$ 0 | Só para operação enxuta: contatos, funil simples e e-mail manual |

- **Armadilha do "tudo incluso":** contratar tudo gera redundância. Dificilmente uma operação precisa pagar Google (US$ 190) e Outlook (US$ 240) ao mesmo tempo, ou VoIP (US$ 388) sem ligações ativas pelo CRM.
- **Comprar sob demanda** é o segredo do modelo.
- Como a licença cobre usuários ilimitados, mesmo o pacote completo sai bem mais barato que CRMs tradicionais (HubSpot, Salesforce) para equipes médias e grandes, mas exige curadoria para não pagar por módulos sem uso. **[A CONFIRMAR]** (comparação do documento de origem, sem cálculo detalhado).

### 11.5 Leitura para o nosso CRM

- **Modelo de cobrança:** usuários ilimitados e compra de módulos sob demanda é uma alternativa ao salto de preço entre planos, que foi a maior reclamação do HubSpot.
- **Funções essenciais pagas à parte:** cotações, estoque e relatórios avançados ficam fora do plano base. O EnviePro deve entregar cotações e relatórios desde o MVP, como já definido nos benchmarks anteriores.
- **Custo oculto:** o preço das extensões não inclui servidor, hospedagem, manutenção da auto-hospedagem nem impostos.

---

## 12. Avaliações dos usuários (G2 e Software Finder)

> Fonte: avaliações públicas, compiladas no documento de origem. Os números não foram verificados por nós. **[A CONFIRMAR]** antes de usar em decisão ou apresentação externa. Nomes de avaliadores foram omitidos.

**Ressalva de cobertura**

- **Capterra:** o produto principal não tem página própria de avaliações. O único registro ativo ligado ao ecossistema é o pacote de complementos de terceiros [Espo Extensions](https://www.capterra.com/p/10274121/Espo-Extensions/), sem avaliações publicadas.
- **G2:** o EspoCRM soma 29 avaliações verificadas, com nota 4,5/5 (31% de 4 estrelas e 3% de 3 estrelas).
- **Base do levantamento:** as 5 reclamações abaixo vêm dos painéis de contras e das resenhas verificadas do G2, complementadas por relatos coincidentes no Software Finder. Com só 29 avaliações, os volumes são pequenos e indicam tendência, não estatística.

### 12.1 Onde a insatisfação se concentra (G2)

| Critério / tema | Volume no painel de contras | Fonte |
|---|---|---|
| Customização técnica exigida e scripts | 4 menções (contra nº 1) | [G2: Pros & Cons](https://www.g2.com/products/espocrm/reviews?qs=pros-and-cons) |
| Recursos básicos travados em pacotes pagos | 2 menções | [G2: Pros & Cons](https://www.g2.com/products/espocrm/reviews?qs=pros-and-cons) |
| Segmentação limitada de contatos (CSV manual) | 2 menções | [G2: Pros & Cons](https://www.g2.com/products/espocrm/reviews?qs=pros-and-cons) |
| Relatórios nativos limitados entre módulos | 2 menções | [G2: Pros & Cons](https://www.g2.com/products/espocrm/reviews?qs=pros-and-cons) |
| Preparação manual de leads e retrabalho | 2 menções | [G2: Pros & Cons](https://www.g2.com/products/espocrm/reviews?qs=pros-and-cons) |

### 12.2 As cinco reclamações mais comuns

**1. Curva de aprendizado técnica, onboarding lento e documentação fraca**

É o contra nº 1 no G2 (4 menções no resumo consolidado).

- **Dependência técnica para avançar:** o uso básico é acessível, mas configurar automações e personalizações avançadas exige conhecimento técnico, scripts customizados e esforço extra de engenharia.
- **Adoção difícil para novos usuários:** na avaliação "Highly Customizable, But Onboarding Lags" (nota 3/5, junho de 2026), o avaliador relata que não há templates prontos para setores específicos e que os fluxos personalizados não são intuitivos para recém-contratados. A empresa precisa produzir treinamentos internos, e o onboarding se alonga.
- **Instalação trabalhosa e documentação rasa:** processo de instalação tedioso e documentação pouco clara, o que dificulta resolver dúvidas rotineiras sem depender de terceiros.

Fontes: [G2: EspoCRM Pros & Cons](https://www.g2.com/products/espocrm/reviews?qs=pros-and-cons) | [G2: EspoCRM Reviews (Pág. 1)](https://www.g2.com/products/espocrm/reviews) | [G2: EspoCRM Reviews (Pág. 2)](https://www.g2.com/products/espocrm/reviews?page=2&qs=pros-and-cons) | [Software Finder: EspoCRM Reviews](https://softwarefinder.com/crm/espocrm/reviews)

**2. Recursos básicos travados em Extension Packs e novas camadas pagas**

Apesar de ser conhecido como open source gratuito, o modelo de monetização por complementos gera atrito direto nas avaliações.

- **Funções essenciais fora do plano gratuito:** usuários reclamam que ferramentas oferecidas por padrão em concorrentes exigem a compra de Extension Packs ou upgrade de plano. O exemplo citado é algo básico, como disparar um e-mail automaticamente quando um lead envia um formulário.
- **Restrição crescente na customização:** avaliadores apontam que o EspoCRM passou a adicionar novas camadas de pagamento que reduziram a liberdade original de personalizar o software gratuitamente.

Fontes: [G2: EspoCRM Reviews (Pág. 1)](https://www.g2.com/products/espocrm/reviews) | [G2: EspoCRM Pros & Cons](https://www.g2.com/products/espocrm/reviews?qs=pros-and-cons)

**3. Relatórios e analytics nativos limitados**

A capacidade analítica nativa aparece como gargalo claro para equipes que precisam de leitura gerencial mais profunda.

- **Falta de visão cruzada entre módulos:** no painel de contras do G2 (Limited Cross-Module Reporting), usuários destacam que os relatórios embutidos são limitados demais para análises abrangentes. Um deles, na resenha "Tailor-Made for Data Privacy, But Lacks Advanced Analytics" (nota 4/5, junho de 2026), reforça o ponto.
- **Poucos relatórios prontos:** outros relatos no G2 e no Software Finder apontam a ausência de relatórios e dashboards mais detalhados de fábrica, o que obriga a depender de soluções externas para extrair insights comerciais.

Fontes: [G2: EspoCRM Pros & Cons](https://www.g2.com/products/espocrm/reviews?qs=pros-and-cons) | [G2: EspoCRM Reviews (Pág. 2)](https://www.g2.com/products/espocrm/reviews?page=2&qs=pros-and-cons) | [Software Finder: EspoCRM Reviews](https://softwarefinder.com/crm/espocrm/reviews)

**4. Retrabalho manual com leads, segmentação rígida e lacunas em e-mail, SMS e hierarquia**

No uso diário, faltam automações de rotina e integrações prontas que evitem trabalho repetitivo.

- **Exportação manual de CSV e risco de erro:** faltam filtros avançados e segmentação dinâmica de contatos, o que obriga a exportar CSVs para ferramentas externas e a atualizar registros um a um. Em campanhas trimestrais com centenas de prospects, esse fluxo consome várias horas e aumenta os erros de tagging e digitação.
- **E-mail, SMS, integrações e lacunas funcionais:** na avaliação "Intuitive and Customizable CRM for SMBs" (4/5), o avaliador relata problemas no uso de e-mail que exigem processos manuais, ausência de integração pronta para follow-up por SMS e dependência de apps de terceiros para tarefas simples. Outros avaliadores apontam dificuldade para criar hierarquias entre contas e contatos e ausência total de recursos contábeis, mesmo na versão paga.

Fontes: [G2: EspoCRM Pros & Cons](https://www.g2.com/products/espocrm/reviews?qs=pros-and-cons) | [G2: EspoCRM Reviews (Pág. 1)](https://www.g2.com/products/espocrm/reviews) | [G2: EspoCRM Reviews (Pág. 2)](https://www.g2.com/products/espocrm/reviews?page=2&qs=pros-and-cons)

**5. Limites de escalabilidade com grandes volumes de dados, lentidão e suporte inconsistente**

Para empresas em expansão, surgem queixas de infraestrutura, desempenho e atendimento.

- **Queda de desempenho em bases grandes:** avaliadores do G2 e do Software Finder relatam que o EspoCRM sofre com grandes volumes de dados, e a escalabilidade vira obstáculo conforme a operação cresce.
- **Latência, backup e suporte atrasado:** há relatos de latência e travamentos durante o uso, necessidade de melhorar o backup de arquivos e atendimento lento ou indisponível quando necessário. O próprio G2 classifica o suporte como "misto", alternando um fórum ativo com atrasos na resposta.

Fontes: [G2: EspoCRM Reviews (Pág. 1)](https://www.g2.com/products/espocrm/reviews) | [G2: EspoCRM Reviews (Pág. 2)](https://www.g2.com/products/espocrm/reviews?page=2&qs=pros-and-cons) | [Software Finder: EspoCRM Reviews](https://softwarefinder.com/crm/espocrm/reviews)

### 12.3 Lições para o nosso CRM

- **Onboarding e documentação:** o EspoCRM é muito flexível, mas exige conhecimento técnico e treinamento interno. O EnviePro deve vir com modelos prontos, fluxo guiado no primeiro acesso e documentação clara.
- **Funções básicas fora do pago:** disparar um e-mail automático ao receber um lead é considerado básico. Incluir automações simples, relatórios e segmentação no plano de entrada.
- **Relatórios entre módulos:** permitir relatórios que cruzem contas, contatos, oportunidades e vendas, sem depender de ferramentas externas.
- **Segmentação e retrabalho:** segmentação dinâmica de contatos sem exportar CSV e menos preparação manual de leads, em linha com o preenchimento por CNPJ já sugerido.
- **Hierarquia e contabilidade:** facilitar a hierarquia entre contas e contatos (matriz, filial e representantes), que o EspoCRM só atende em parte.
- **Escala e desempenho:** testar o desempenho com bases grandes desde cedo e ter rotina de backup própria.

---

## 13. Síntese: aproveitar, melhorar e ignorar

### Aproveitar

- Criação rápida (+) de qualquer registro na topbar.
- Classificação da conta por tipo de relação (cliente, investidor, revendedor, parceiro) e hierarquia de matriz e filial.
- Anexos no cadastro da empresa (ficha cadastral, DRE e documentos de análise de crédito).
- Edição de campo direto na tela, com confirmação por "V".
- Conversão de lead em conta, contato ou oportunidade em um clique.
- E-mail, calendário interativo, reuniões com linha do tempo, ligações com VoIP e quadro de tarefas dentro do CRM.
- Atendimentos e base de conhecimento.
- Cotação completa: frete, condição de pagamento, lista de materiais com tabelas de preço, descontos e taxas e cópia para o cliente.
- Faturas, ordens de envio, devoluções com reembolso ou crédito, suprimentos e estoque por armazém.
- Vários pipelines, workflows, campanhas para listas de alvo e relatórios enviados automaticamente.
- Administração com trilha de auditoria, regras de permissão por papel e gerenciador de entidades e layouts.
- Modelo de licença com usuários ilimitados.

### Melhorar

- **Cadastro:** unificar pessoa e empresa em um cadastro só, com CPF e CNPJ, telefone com código do país preenchido automaticamente (+55), cargos e termos de aceite (LGPD).
- **Moeda:** entregar o real como padrão. Confirmar se o EspoCRM permite BRL.
- **Lead:** preencher dados por CNPJ, escolher produto ou serviço e calcular impostos e estoque já na entrada.
- **Oportunidade:** incluir produto, prazo e frete, e listas de materiais responsivas e atualizadas em tempo real.
- **Produtos:** incluir NCM, CFOP, origem, diferenciação entre produto e serviço, imagens e materiais alternativos.
- **Cotação:** diferenciar o tipo de imposto, mostrar o responsável pela venda e definir para onde vai o desconto e se gera comissão.
- **Envio:** definir o destino das ordens de separação, embalagem e expedição.
- **Dashboards:** liberar a personalização, que no EspoCRM é limitada a poucos painéis.
- **Onboarding:** guiar o primeiro acesso, que o EspoCRM não faz.

### Ignorar

- Módulo Real Estate (setor imobiliário).
- Regras de imposto europeias (EN 16931, VAT) do Sales Pack.
- Integrações com MailChimp, Zoom e Stripe no MVP.
- IA com cotas e cobrança de consumo (Intelligence), fora do escopo inicial.
- Itens técnicos da auto-hospedagem (cron, limpar cache, reconstruir), que o EnviePro não expõe ao usuário.
- Portais externos para clientes e parceiros, no MVP.
- Gestão de projetos com Gantt, fora do foco de vendas.

---

## Apêndice: índice dos prints

| Arquivo | Conteúdo |
|---|---|
| `01-tela-inicial-home.png` | Tela inicial |
| `02-homepage-abas-dashboards.png` | Homepage com abas e painéis |
| `03-topbar-busca-e-atalhos.png` | Topbar |
| `04-topbar-menu-criar-rapido.png` | Menu de criação rápida |
| `05-topbar-menu-usuario.png` | Menu do usuário |
| `06-preferencias-usuario-moeda.png` | Preferências do usuário |
| `07-contas-lista.png` | Lista de contas |
| `08-conta-cadastro.png` | Cadastro de conta |
| `09-conta-tipo-de-relacao.png` | Tipo de relação da conta |
| `10-conta-pagina-detalhe.png` | Página de detalhe da conta |
| `11-contato-cadastro.png` | Cadastro de contato |
| `12-lead-cadastro.png` | Cadastro de lead |
| `13-lead-edicao-inline-status.png` | Status do lead em edição direta |
| `14-lead-edicao-inline-opcoes-status.png` | Opções de status do lead |
| `15-lead-botao-converter.png` | Botão de converter |
| `16-lead-conversao-opcoes.png` | Opções de conversão |
| `17-lead-convertido-para.png` | Lead convertido para |
| `18-oportunidades-funil.png` | Funil de oportunidades |
| `19-oportunidade-pagina-detalhe.png` | Página de detalhe da oportunidade |
| `20-oportunidade-itens-materiais.png` | Itens da oportunidade |
| `21-oportunidade-selecao-de-produtos.png` | Seleção de produtos |
| `22-atividades-menu.png` | Menu de atividades |
| `23-calendario-interativo.png` | Calendário interativo |
| `24-reuniao-cadastro.png` | Cadastro de reunião |
| `25-ligacao-cadastro.png` | Cadastro de ligação |
| `26-tarefas-quadro.png` | Quadro de tarefas |
| `27-suporte-atendimentos-e-base-de-conhecimento.png` | Atendimentos e base de conhecimento |
| `28-marketing-campanhas-e-listas-alvo.png` | Campanhas e listas de alvo |
| `29-marketing-workflow-de-campanha.png` | Workflow de campanha |
| `30-relatorios-envio-automatico.png` | Relatórios com envio automático |
| `31-menu-vendas-e-compras.png` | Menu de vendas e compras |
| `32-vendas-e-compras-submenus.png` | Submenus de vendas e compras |
| `33-produto-cadastro.png` | Cadastro de produto |
| `34-cotacao-detalhe.png` | Cotação |
| `35-fatura-detalhe.png` | Fatura |
| `36-ordem-de-envio.png` | Ordem de envio |
| `37-devolucoes-menu.png` | Menu de devoluções |
| `38-suprimentos-menu.png` | Menu de suprimentos |
| `39-estoque-menu-wms.png` | Menu de estoque |
| `40-produto-estoque-por-armazem.png` | Estoque do produto por armazém |
