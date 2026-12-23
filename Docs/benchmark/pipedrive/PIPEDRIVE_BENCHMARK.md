# Benchmark: Pipedrive

> Local no repositório: `docs/benchmark/pipedrive/PIPEDRIVE_BENCHMARK.md`
> Prints: `docs/benchmark/pipedrive/prints/` (caminho local: `C:\projetos\desafio-enviepro\docs\benchmark\pipedrive\prints`)
> Conta usada no teste: período de avaliação gratuito (14 dias, sem cartão).

## 1. Visão geral do produto

O Pipedrive é um CRM de vendas completo e fácil de usar. Neste teste foram avaliados a tela inicial, o assistente de IA, contatos (pessoas e organizações), atividades, caixa de entrada de vendas, campanhas, projetos, negócios (funil), leads, produtos, automações, Insights (relatórios), avaliações de usuários e preços.

**Pontos de destaque**

- Pessoas e organizações aglutinadas no mesmo cadastro, mas com possibilidade de cadastrar separadamente. É o único dos CRMs testados até agora que faz isso. ★★
- Caixa de entrada de vendas com vários canais (WhatsApp, e-mail, Teams e outras redes) num só lugar. ★★
- Chatbot e live chat vinculados direto ao CRM (o chat é colocado no site, e as mensagens chegam como leads). ★★
- Funil totalmente personalizável, com automações por etapa. ★★
- Módulo de projetos, com plano estratégico, etapas e prazos. ★★
- Insights: criação de gráficos, tabelas e relatórios com IA, o grande diferencial do sistema. ★★
- Atende todas as etapas do negócio, da geração de leads ao acompanhamento de propostas, fechamento do pedido e controle de fatura (pela extensão QuickBooks). ★

**Pontos fracos gerais**

- Cadastros simplificados demais para o nosso caso (sem CNPJ, regime tributário, cargo e data de nascimento).
- IA que só consulta e orienta, sem executar tarefas no sistema.
- Campanhas limitadas a e-mails para até 500 contatos, sem direcionamento por IA.

> ★ = ponto forte, algo que vale considerar aproveitar. ★★ = ponto muito forte.

---

## 2. Tela inicial e IA

![Tela inicial com guia de configuração](prints/01-tela-inicial-guia-de-configuracao.png)

- **Sem tutorial de apresentação** das funcionalidades. Em vez disso, há uma **trilha de tarefas de configuração** que ensina o básico do sistema ao usuário. ★
- O sistema já vem integrado com inteligência artificial e possui um **MCP**, que permite conectar o nosso próprio modelo de IA ao sistema. ★

![Assistente de IA (Sales Assistant)](prints/02-assistente-ia-sales-assistant.png)

- **Limitação:** a IA do Pipedrive atua como consultora de informações rápidas sobre o sistema, mas **não executa atividades**, como criar workflows ou dashboards.

---

## 3. Contatos (pessoas e organizações)

![Lista de contatos (pessoas e organizações)](prints/03-contatos-lista-pessoas-e-organizacoes.png)

Diferente de todos os CRMs testados, é o único que já traz empresas e pessoas aglutinadas no mesmo cadastro, podendo cadastrar separadamente. ★★

### 3.1 Pessoas

![Cadastro de pessoa](prints/04-pessoa-cadastro.png)

Formulário simplificado, com as informações básicas. **Faltam** o cargo da pessoa na organização e a data de nascimento (útil para a LGPD).

![Página de detalhe da pessoa](prints/05-pessoa-pagina-detalhe.png)

No detalhe do cadastro é possível:

- Monitorar todas as atividades do cliente: conversas, e-mails e negócios (linha do tempo de contatos). ★
- Criar tarefas com acesso facilitado: ligações, e-mails, reuniões e **mensagens no WhatsApp**. ★ **[A CONFIRMAR]** se há notificações.

### 3.2 Organizações

![Cadastro de organização](prints/06-organizacao-cadastro.png)

Cadastro ainda mais simplificado que o de pessoas.

![Página de detalhe da organização](prints/07-organizacao-pagina-detalhe.png)

No detalhamento só se informa tipo, setor, número de funcionários, receita anual e poucas outras informações.

- **Faltam** o CNPJ e o tipo de regime tributário (Lucro Real, Lucro Presumido, Simples e MEI).
- É possível anexar documentos, mas eles servem **só como banco de informações para consulta**.

### 3.3 Calendário e linha do tempo

![Visão de calendário e linha do tempo das atividades](prints/08-atividades-visao-calendario-linha-do-tempo.png)

O calendário mostra as atividades marcadas com os clientes. ★

---

## 4. Atividades

![Lista de atividades](prints/09-atividades-lista.png)

Há um módulo próprio para atividades, que também podem ser acessadas direto no cadastro da pessoa ou da empresa.

---

## 5. Caixa de entrada de vendas

![Caixa de entrada de vendas](prints/10-caixa-de-entrada-de-vendas.png)

Dá acesso a vários canais de comunicação (WhatsApp, e-mail, Teams e muitas outras redes), tudo num só lugar. ★★ **Com certeza existirá no nosso CRM.**

---

## 6. Campanhas

![Campanhas](prints/11-campanhas.png)

- As campanhas se resumem a **disparos de e-mail** para uma lista de contatos (**até 500 contatos**).
- **Lacuna:** não há ferramenta para ajudar no direcionamento com IA, por exemplo mapear um tipo de cliente e enviar o e-mail com base no comportamento dele.

---

## 7. Projetos

![Página de um projeto](prints/12-projetos-detalhe.png)

Permite desenvolver um plano estratégico para atingir um objetivo, com etapas e prazos acompanhados dentro do sistema. ★★

---

## 8. Negócios (funil)

![Funil de negócios](prints/13-negocios-funil.png)

- O funil é **totalmente personalizável**.
- O card é simples. Ao clicar, o usuário vai para o cadastro da empresa ou da pessoa. Serve basicamente para ver em que etapa está a negociação.
- **Automação por etapa:** quando o negócio entra em uma etapa, o sistema pode criar uma atividade ou enviar um e-mail automaticamente. ★★

---

## 9. Leads

![Caixa de entrada de leads com LeadBooster](prints/14-leads-caixa-de-entrada-leadbooster.png)

Interativo e diferente dos outros CRMs testados: é o único que permite **vincular chatbots e live chats direto ao CRM**. O usuário cria um chat, coloca no site, e as mensagens chegam direto ao CRM. ★★

O menu do LeadBooster traz Live Chat, Chatbot, Formulários digitais e Prospector, além da extensão Visitantes da web e da integração com LinkedIn. Os formulários automatizados criados aqui podem ser colocados no chat.

![Cadastro de lead](prints/15-lead-cadastro.png)

- O lead criado aqui vai para a opção de cadastro e, depois de qualificado, segue para o funil.
- O formulário de lead tem pessoa de contato, organização, título, valor, etiquetas, proprietário, data de fechamento esperada, canal de origem e visibilidade. O campo de valor aceita **real brasileiro**. ★

---

## 10. Produtos

![Página de detalhe do produto](prints/17-produto-detalhe.png)

Cadastro de produto simplificado, com descrição e fotos.

| Pontos positivos | Pontos de melhoria |
|---|---|
| Cadastro de **materiais alternativos** ★ | Sem origem do material |
| No detalhe, mostra **em quais propostas** o produto aparece ★ | Sem impostos separados |
| Descrição e fotos | |

---

## 11. Automações e módulos extras

![Menu Mais: módulos extras](prints/16-menu-mais-modulos.png)

O menu Mais reúne Produtos, Marketplace, Automações, Pulse (beta), Atribuição automática, Sequências, Documentos e as ferramentas de importar, exportar e restaurar dados.

![Atribuição automática e sequências](prints/18-automacoes-atribuicao-e-sequencias.png)

As automações ajudam muito no dia a dia: é possível cadastrar várias etapas do tipo "se isso, então aquilo". **Com certeza teremos isso no nosso sistema.** ★★

---

## 12. Insights (diferencial)

![Insights: relatórios com IA](prints/19-insights-relatorios-com-ia.png)

Para o autor do benchmark, é o diferencial do sistema. Nessa tela é possível visualizar qualquer informação da forma que se quiser. O sistema de criação de gráficos, tabelas e relatórios com IA é incrível e funcional. ★★ **Com certeza teremos no nosso sistema.**

---

## 13. Avaliações dos usuários (G2 e Capterra)

> Fonte: avaliações verificadas e painéis de contras do G2 e do Capterra (registros de 2025 e 2026), compiladas no documento de origem. Os números não foram verificados por nós. **[A CONFIRMAR]** antes de usar em decisão ou apresentação externa. Nomes de avaliadores foram omitidos.

### 13.1 Onde a insatisfação se concentra

| Plataforma | Critério / tema | Volume ou índice negativo | Fonte |
|---|---|---|---|
| Capterra | Relatórios e analytics | 40% de avaliações negativas (em 186 sobre o tema) | [Capterra: Pipedrive](https://www.capterra.com/p/132666/Pipedrive/) |
| G2 | Relatórios superficiais e difíceis de personalizar | 190 menções (contra nº 1) | [G2: Pros & Cons](https://www.g2.com/products/pipedrive/reviews?qs=pros-and-cons) |
| G2 | Campos, layouts e fluxos rígidos | 172 menções | [G2: Pros & Cons](https://www.g2.com/products/pipedrive/reviews?qs=pros-and-cons) |
| G2 | Uso diário pouco intuitivo e cliques extras | 134 menções | [G2: Pros & Cons](https://www.g2.com/products/pipedrive/reviews?qs=pros-and-cons) |
| G2 | Falta de integrações nativas | 128 menções | [G2: Pros & Cons](https://www.g2.com/products/pipedrive/reviews?qs=pros-and-cons) |
| G2 | Recursos úteis travados em planos caros ou add-ons | 113 menções | [G2: Pros & Cons](https://www.g2.com/products/pipedrive/reviews?qs=pros-and-cons) |

### 13.2 As cinco reclamações mais comuns

**1. Relatórios rasos, ausência de histórico de etapas e dependência do Excel**

É o contra nº 1 no G2 (190 menções) e gera 40% de avaliações negativas sobre o tema no Capterra.

- **Sem histórico completo do funil:** avaliadores de 2026 no G2 dizem que os relatórios são pouco intuitivos porque os negócios mostram apenas a **etapa atual**, e não o histórico de passagem por cada estágio.
- **Rigidez para cruzar dados e dashboards:** falta flexibilidade para montar painéis customizados, é preciso criar filtros separados para cada tipo de registro e não é possível ocultar campos padrão.
- **Exportação obrigatória para análise real:** equipes não conseguem analisar demografia, retenção ou serviços usados dentro do CRM, nem consultar esses dados com IA, e precisam exportar tudo para o Excel. Métricas e dashboards mais profundos ficam restritos aos planos mais caros.

Fontes: [G2: Pipedrive Pros & Cons](https://www.g2.com/products/pipedrive/reviews?qs=pros-and-cons) | [G2: Pipedrive Reviews (Pág. 2)](https://www.g2.com/products/pipedrive/reviews?page=2) | [G2: Pipedrive Reviews (Pág. 3)](https://www.g2.com/products/pipedrive/reviews?page=3) | [G2: Pipedrive Reviews (Pág. 9)](https://www.g2.com/products/pipedrive/reviews?page=9) | [Capterra: Pipedrive Overview](https://www.capterra.com/p/132666/Pipedrive/)

**2. Modelagem rígida de contatos e empresas e atritos de usabilidade no dia a dia**

O segundo e o terceiro maiores contras no G2 somam 172 menções a campos e layouts engessados e 134 menções a fluxos diários com cliques extras.

- **Um contato só pode pertencer a uma organização:** isso quebra operações com consultores ou contatos que representam vários negócios, obrigando a criar empresas fictícias, gerando centenas de registros duplicados e bagunçando a sincronização de e-mails. No Capterra há queixa semelhante sobre gerenciar clientes com várias unidades ou localizações.
- **Telas fragmentadas e inconsistências de interface:** separação entre Atividades e Tarefas em telas distintas (sem uma lista única de pendências do dia), etiquetas com lógicas diferentes entre pessoas e negócios, pop-ups forçados que travam a tela no login e calendários inconsistentes dentro do mesmo módulo (início da semana alternando entre domingo e segunda).
- **Retrabalho operacional:** gestão de documentos repetitiva (reselecionar campos editáveis toda vez), ausência de roteamento nativo de territórios, atualização manual de cotas e metas em times grandes e problemas ao reativar contas inativas ou mesclar registros.

Fontes: [G2: Pipedrive Pros & Cons](https://www.g2.com/products/pipedrive/reviews?qs=pros-and-cons) | [G2: Pipedrive Reviews (Pág. 2)](https://www.g2.com/products/pipedrive/reviews?page=2) | [G2: Pipedrive Reviews (Pág. 9)](https://www.g2.com/products/pipedrive/reviews?page=9) | [G2: Pipedrive Reviews (Pág. 10)](https://www.g2.com/products/pipedrive/reviews?page=10) | [Capterra: Pipedrive Reviews](https://www.capterra.com/p/132666/Pipedrive/reviews/)

**3. Recursos essenciais travados em planos superiores e cobrança por add-ons**

São 113 menções no painel de contras do G2: funções básicas de CRM exigem upgrades ou complementos pagos à parte.

- **Custo fatiado em módulos extras:** além da assinatura base, recursos como campanhas de e-mail, chat ao vivo e funções premium são cobrados separadamente, o que pesa para equipes pequenas.
- **Automações presas em camadas caras e lógica linear:** avaliadores de outubro de 2026 no G2 dizem que os melhores recursos de automação ficam atrás de paywalls nos planos superiores e que o motor se limita a regras lineares do tipo se/então.
- **Perda inesperada de recurso após reconexão:** em relato verificado no Capterra (maio de 2026), após seguir as instruções do suporte para reconectar a conta por uma falha de envio de e-mail, a funcionalidade foi removida e passou a exigir upgrade para um plano mais caro.

Fontes: [G2: Pipedrive Pros & Cons](https://www.g2.com/products/pipedrive/reviews?qs=pros-and-cons) | [G2: Pipedrive Reviews (Pág. 1)](https://www.g2.com/products/pipedrive/reviews) | [G2: Pipedrive Reviews (Pág. 2)](https://www.g2.com/products/pipedrive/reviews?page=2) | [G2: Pipedrive Reviews (Pág. 6)](https://www.g2.com/products/pipedrive/reviews?page=6) | [Capterra: Pipedrive Reviews](https://www.capterra.com/p/132666/Pipedrive/reviews/)

**4. Integrações nativas limitadas, e-mail problemático e marketing muito básico**

No G2, 128 menções apontam ausência de integrações nativas e dependência de conectores externos.

- **Atrasos com ERP, e-mail caótico e limite de carga:** lentidão de sincronização ao integrar com ERPs, erros de mapeamento na importação e exportação que geram dados inconsistentes ou campos perdidos, integração de e-mail descrita como "caótica" e editor de e-mails travado. No Capterra, administradores citam um limite diário de **10 mil atualizações** (*rate limit*), que força a equipe a frear atualizações em massa na base de leads.
- **Campanhas e e-mail marketing rudimentares:** o módulo nativo de campanhas e envio em massa é muito básico ou ausente. Um relato de outubro de 2026 no G2 critica a falta de *double opt-in* automatizado para newsletters, o que obriga a fazer o processo manualmente.

Fontes: [G2: Pipedrive Pros & Cons](https://www.g2.com/products/pipedrive/reviews?qs=pros-and-cons) | [G2: Pipedrive Reviews (Pág. 1)](https://www.g2.com/products/pipedrive/reviews) | [G2: Pipedrive Reviews (Pág. 2)](https://www.g2.com/products/pipedrive/reviews?page=2) | [Capterra: Pipedrive Reviews](https://www.capterra.com/p/132666/Pipedrive/reviews/)

**5. App mobile capado, recursos de IA pouco úteis e atrito no suporte**

Nas avaliações mais recentes (2025 e 2026), três frentes geram frustração recorrente.

- **Falta de paridade no aplicativo mobile:** bem menos opções de customização e relatórios no app que na versão web (Capterra). No G2, há reclamação direta de que o **Smart Docs** não funciona em celulares ou tablets, o que impede montar propostas em campo ou até abrir ofertas já criadas.
- **IA imatura e pouco transparente:** avaliações de outubro de 2026 no G2 classificam as recomendações do AI Sales Assistant como pouco úteis e os resumos de IA como genéricos ou incompletos (exigindo conferência manual). Criticam também a falta de acesso a dados externos mais profundos e a pouca clareza sobre controles de privacidade e sobre quando o sistema aplica IA ou regras fixas.
- **Suporte frustrante em momentos críticos:** no Capterra, um usuário (março de 2025) ficou dias bloqueado fora da conta principal sem solução do atendimento, e outro (maio de 2026) criticou a experiência de suporte e a falta de transparência sobre recursos. No G2, clientes com contas de US$ 700/mês também descreveram o suporte e o acompanhamento técnico como frustrantes.

Fontes: [Capterra: Pipedrive Reviews](https://www.capterra.com/p/132666/Pipedrive/reviews/) | [G2: Pipedrive Reviews (Pág. 2)](https://www.g2.com/products/pipedrive/reviews?page=2) | [G2: Pipedrive Reviews (Pág. 3)](https://www.g2.com/products/pipedrive/reviews?page=3) | [G2: Pipedrive Reviews (Pág. 6)](https://www.g2.com/products/pipedrive/reviews?page=6)

### 13.3 Lições para o nosso CRM

- **Relatórios:** registrar o histórico de passagem por etapa desde o início, permitir cruzar dados e montar painéis sem exportar para o Excel.
- **Cadastro:** permitir que uma pessoa se vincule a mais de uma organização, evitando empresas fictícias e duplicatas.
- **Rotina:** juntar atividades e tarefas numa lista única de pendências do dia.
- **Preço:** manter automações e relatórios fora de camadas caras e evitar add-ons para funções básicas.
- **Integrações:** conexão com ERP estável e sem limite diário baixo de atualizações em massa.
- **Mobile:** paridade com a versão web, inclusive para montar e abrir propostas em campo.
- **IA:** deixar claro quando a IA atua e quando são regras fixas, e fazer resumos que não exijam conferência manual.

---

## 14. Preços e planos

> Valores em dólar (USD), sem impostos locais e IOF, conforme o documento de origem. Não há print desta tela. **[A CONFIRMAR]** a data da consulta e os valores na página oficial antes de usar em decisão.

**Resumo da recomendação do documento de origem:** o **Growth (US$ 24/licença)** entrega o melhor custo-benefício para operações enxutas, pois destrava automações e sincronização real de e-mail por apenas US$ 10 a mais que o plano de entrada. O **Premium (US$ 49/licença)** é a escolha mais inteligente para times que precisam de propostas com assinatura eletrônica, captação de leads e governança de dados, e muitas vezes sai mais barato que o Growth somado às extensões avulsas.

### 14.1 Comparativo geral dos planos

Valores para **cobrança anual**, pagos por licença por ano, com economia de até 26% sobre o faturamento mensal.

| Plano | Preço/mês (anual) | Total/ano por licença | Diferença vs. anterior | Principal diferencial desbloqueado |
|---|---|---|---|---|
| Lite | US$ 14 | US$ 168 | n/a | Funil visual, +500 integrações, relatórios com IA e Pipedrive Nova (resumo e transcrição de reuniões) |
| Growth | US$ 24 | US$ 288 | +US$ 10/mês | Sincronização completa de e-mail com rastreamento, automações de follow-up e previsão de receita recorrente |
| Premium (popular) | US$ 49 | US$ 588 | +US$ 25/mês | LeadBooster, contratos com assinatura eletrônica, e-mail com IA, campos de fórmula e obrigatórios e permissões avançadas |
| Ultimate | US$ 69 | US$ 828 | +US$ 20/mês | Segurança avançada (IP e horário), enriquecimento de telefone e e-mail, ambiente Sandbox e suporte telefônico estendido |

### 14.2 O que cada plano proporciona na prática

- **Lite (US$ 14/mês), organização básica sem automação:** substitui planilhas por um funil visual com calendário, gestão de contatos e mais de 500 integrações (como Zapier e Zoom). O destaque é o **Pipedrive Nova**, que prepara resumos antes das reuniões, transcreve ligações e sugere atualizações no CRM. *Limitação crítica:* não sincroniza e-mails nativamente nem automatiza tarefas repetitivas, então o vendedor ainda faz o trabalho braçal.
- **Growth (US$ 24/mês), produtividade comercial real:** sincroniza Gmail, Outlook ou e-mail corporativo, com envio em lote e alertas em tempo real de abertura e cliques. Permite criar **sequências automáticas de nutrição e follow-up**, agendador de reuniões para clientes, linha do tempo unificada de contatos e relatórios de previsão para vendas recorrentes ou parceladas.
- **Premium (US$ 49/mês), controle de ponta a ponta e escala:** geração e roteamento automático de leads (**LeadBooster**), pontuação personalizada (*lead scoring*), enriquecimento de dados de empresas (porte, setor, faturamento), caixas de entrada compartilhadas e redação e resumo de e-mails com IA. No fechamento, permite enviar **orçamentos, propostas e contratos com assinatura eletrônica nativa**. Na gestão, libera campos obrigatórios por funil, **campos de fórmula** para cálculos automáticos e controle granular de permissões por equipe.
- **Ultimate (US$ 69/mês), governança corporativa e testes seguros:** alertas de atividade suspeita, políticas de senha e restrição de acesso por IP e horário. Inclui enriquecimento de dados de contato (telefone e e-mail), **conta Sandbox** para testar automações sem quebrar a operação real, suporte telefônico estendido (segunda a sexta, 7h às 23h CET/CEST) e descontos em parceiros (20% no PandaDoc e no CloudTalk; 15% no Surfe).

### 14.3 Simulação de cotação (faturamento anual)

Investimento fixo anual em licenças, sem extensões.

| Equipe | Lite | Growth | Premium | Ultimate |
|---|---|---|---|---|
| 1 usuário | US$ 168 | US$ 288 | US$ 588 | US$ 828 |
| 3 usuários | US$ 504 | US$ 864 | US$ 1.764 | US$ 2.484 |
| 5 usuários | US$ 840 | US$ 1.440 | US$ 2.940 | US$ 4.140 |
| 10 usuários | US$ 1.680 | US$ 2.880 | US$ 5.880 | US$ 8.280 |

### 14.4 Extensões (add-ons)

Módulos extras que aumentam a fatura mensal (valores iniciais por conta).

| Extensão | Valor inicial/mês | O que entrega | Observação |
|---|---|---|---|
| Campaigns | US$ 13,33 | E-mail marketing integrado ao CRM | Útil se não houver outra ferramenta de disparo |
| Projects | US$ 16,00 | Gestão de projetos e entregas pós-venda | Faz sentido para serviços ou implantações complexas |
| LeadBooster | US$ 32,50 | Captação de leads inbound e outbound | **Já incluso no Premium** |
| Smart Docs | US$ 32,50 | Gestão de documentos, propostas e contratos | **Recursos equivalentes nativos no Premium** |
| Visitantes da web | US$ 41,00 | Identifica empresas navegando no site | Indicado só se o site tiver bom volume de tráfego B2B |

**A conta que muda a decisão:** contratando o Growth com LeadBooster (US$ 32,50) e Smart Docs (US$ 32,50), são US$ 65/mês só em extensões.

- **1 a 2 usuários:** o Premium (US$ 49 ou US$ 98/mês) sai mais barato que o Growth com essas duas extensões (US$ 89 ou US$ 113/mês).
- **3 usuários:** a diferença cai para US$ 10/mês (US$ 147 no Premium contra US$ 137 no Growth com extensões), e o Premium leva de brinde campos de fórmula, permissões, *lead scoring* e IA para e-mails.
- **Recomendação do documento de origem:** evitar o Lite (a falta de sincronização de e-mail e de automação cobra caro em tempo operacional) e considerar o Ultimate só se Sandbox ou restrição por IP forem obrigatórios.
- **Riscos de custo:** a cobrança em dólar traz risco cambial, e o pagamento mensal anula o desconto de até 26%. O teste grátis de 14 dias, sem cartão, serve para validar se as automações do Growth bastam ou se as propostas e os campos de fórmula do Premium serão indispensáveis.

### 14.5 Leitura para o nosso CRM

- **Automações e e-mail sincronizado** ficam no Growth, não no plano de entrada. No EnviePro, devem vir no plano base.
- **Propostas, assinatura eletrônica e campos de fórmula** ficam no Premium. É o que o benchmark do EspoCRM chamou de cotação completa, que o EnviePro deve entregar desde o MVP.
- **Add-ons:** o custo fatiado em módulos extras foi a terceira maior reclamação dos usuários (113 menções no G2).

---

## 15. Síntese: aproveitar, melhorar e ignorar

### Aproveitar

- Cadastro que aglutina pessoa e organização, com possibilidade de cadastrar separadamente.
- Linha do tempo do cliente (conversas, e-mails e negócios) e criação rápida de tarefas, incluindo WhatsApp.
- Calendário com as atividades dos clientes.
- Caixa de entrada de vendas com vários canais (WhatsApp, e-mail, Teams e outros).
- Live chat, chatbot e formulários digitais que geram leads direto no CRM.
- Funil personalizável, com ações automáticas por etapa (criar atividade ou enviar e-mail).
- Módulo de projetos, com plano, etapas e prazos.
- Automações "se isso, então aquilo", atribuição automática e sequências.
- Produtos com descrição, fotos, materiais alternativos e lista das propostas em que aparecem.
- Insights: gráficos, tabelas e relatórios criados com IA.
- Guia de configuração em tarefas e MCP para conectar o nosso próprio modelo de IA.
- Moeda em real brasileiro no valor do lead.
- Controle de fatura, hoje via extensão QuickBooks.

### Melhorar

- **Cadastro de organização:** incluir CNPJ e regime tributário (Lucro Real, Lucro Presumido, Simples e MEI).
- **Cadastro de pessoa:** incluir cargo na organização e data de nascimento, com consentimento (LGPD).
- **Vínculo:** permitir que uma pessoa pertença a mais de uma organização.
- **Anexos:** usar os documentos no fluxo (por exemplo, análise de crédito), e não só como banco de consulta.
- **IA:** além de consultar, executar tarefas, como criar workflows e dashboards.
- **Campanhas:** direcionamento por IA com base no comportamento do cliente e sem o limite de 500 contatos.
- **Produtos:** incluir origem do material e impostos separados.
- **Relatórios:** guardar o histórico de etapas do funil e evitar a dependência de exportação.
- **Atividades e tarefas:** numa lista única de pendências.
- **Preço:** automações, relatórios e propostas no plano base, sem add-ons para funções essenciais.

### Ignorar

- Marketplace e módulos em beta (Pulse).
- Descontos em parceiros estrangeiros (PandaDoc, CloudTalk, Surfe) e suporte telefônico com horário em CET.
- Segurança por IP e horário e ambiente Sandbox, fora do MVP.
- Extensão Visitantes da web (identificar empresas pelo tráfego do site) e Prospector, fora do escopo inicial.
- Integração específica com QuickBooks, pouco comum no Brasil. O controle de fatura continua desejável, com outra solução.

---

## Apêndice: índice dos prints

| Arquivo | Conteúdo |
|---|---|
| `01-tela-inicial-guia-de-configuracao.png` | Tela inicial com guia de configuração |
| `02-assistente-ia-sales-assistant.png` | Assistente de IA |
| `03-contatos-lista-pessoas-e-organizacoes.png` | Lista de pessoas e organizações |
| `04-pessoa-cadastro.png` | Cadastro de pessoa |
| `05-pessoa-pagina-detalhe.png` | Página de detalhe da pessoa |
| `06-organizacao-cadastro.png` | Cadastro de organização |
| `07-organizacao-pagina-detalhe.png` | Página de detalhe da organização |
| `08-atividades-visao-calendario-linha-do-tempo.png` | Calendário e linha do tempo das atividades |
| `09-atividades-lista.png` | Lista de atividades |
| `10-caixa-de-entrada-de-vendas.png` | Caixa de entrada de vendas |
| `11-campanhas.png` | Campanhas |
| `12-projetos-detalhe.png` | Página de um projeto |
| `13-negocios-funil.png` | Funil de negócios |
| `14-leads-caixa-de-entrada-leadbooster.png` | Caixa de entrada de leads e LeadBooster |
| `15-lead-cadastro.png` | Cadastro de lead |
| `16-menu-mais-modulos.png` | Menu Mais |
| `17-produto-detalhe.png` | Detalhe do produto |
| `18-automacoes-atribuicao-e-sequencias.png` | Atribuição automática e sequências |
| `19-insights-relatorios-com-ia.png` | Insights |
