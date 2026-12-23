# Benchmark: HubSpot CRM

> Local no repositório: `docs/benchmark/hubspot/HUBSPOT_BENCHMARK.md`
> Prints: `docs/benchmark/hubspot/prints/` (caminho local: `C:\projetos\desafio-enviepro\docs\benchmark\hubspot\prints`)
> Conta usada no teste: avaliação do Sales Hub Professional, com 14 dias restantes.

## 1. Visão geral do produto

O HubSpot é uma plataforma de CRM organizada em "Hubs" (Marketing, Vendas, Serviço, Conteúdo, Dados e Receita) sobre uma base de dados única, o Smart CRM. Neste teste foram avaliados contatos, empresas, pipelines, produtos, negócios, segmentos, automação, marketing (AEO), dashboards e planos.

**Pontos de destaque**

- Configuração automatizada, com suporte a vários tipos de negócio. ★
- Tutoriais interativos que percorrem as etapas padrão de um CRM, ensinando o uso correto do sistema enquanto ele é apresentado. ★
- O sistema se ajusta ao objetivo do contratante (aumentar receita, gerar mais leads etc.). ★
- Personalização quase total: layout das páginas, colunas, formulários, cards e dashboards.

> ★ = ponto forte, algo que vale considerar aproveitar.

---

## 2. Tela de início

![Tela de início do HubSpot](prints/01-tela-inicio-onboarding.png)

**O que a tela mostra**

- Assistente de configuração que guia o usuário a expandir o pipeline, com passos de importação e conexão de e-mail e calendário.
- Onboarding adaptado ao objetivo escolhido pelo usuário. ★

---

## 3. Navegação e layout

### 3.1 Topbar

![Ferramentas da topbar](prints/02-topbar-ferramentas.png)

Recursos configuráveis a partir da topbar:

| Recurso | Descrição |
|---|---|
| E-mail | Registrar, rastrear, enviar e receber e-mails dentro do CRM |
| Telefone | Ligações pelo CRM, com número novo ou um número já existente |
| Agenda | Enviar convites de reunião, registrar automaticamente as reuniões realizadas e permitir que contatos agendem horários. Exige sincronização do calendário. Ver tarefas na agenda exige sincronização adicional (Sales Starter ou superior) |

### 3.2 Notificações

![Central de notificações com prévia](prints/03-notificacoes-previa.png)

- Sistema de notificações personalizável, com canais: pop-up, navegador, sino, e-mail e celular.
- **Ponto forte:** é possível ver uma prévia da notificação sem abri-la. ★

---

## 4. Contatos

### 4.1 Lista e modos de visualização

![Lista de contatos com filtros predefinidos](prints/04-contatos-lista-filtros-predefinidos.png)

A página abre com visões predefinidas:

| Visão | Função |
|---|---|
| Todos os contatos | Exibição geral da base |
| Meus contatos | Contatos atribuídos ao vendedor, que não precisa ter acesso a toda a base ★ |
| Contatos não atribuídos | Contatos sem vendedor responsável |
| Contatos do Prospecting Agent | Clientes cadastrados pelo robô de prospecção do HubSpot ★ |

É possível criar outras visões. O alternador no canto superior direito troca entre tabela e quadro:

![Alternador entre quadro e tabela](prints/05-contatos-alternador-visualizacao.png)

**Visualização em tabela.** Totalmente configurável: o usuário adiciona, remove e trava colunas. ★

![Contatos em tabela](prints/06-contatos-visualizacao-tabela.png)

![Seleção de colunas visíveis](prints/07-contatos-selecao-de-colunas.png)

**Visualização em quadro (funil).** É nesta tela que fica o funil de vendas. O usuário adiciona etapas, e os clientes são movidos manualmente ou automaticamente entre elas.

![Contatos em quadro (funil)](prints/08-contatos-visualizacao-quadro-funil.png)

### 4.2 Cadastro de pessoa

**Cadastro simplificado** ★

![Formulário de criação de contato](prints/09-contatos-cadastro-simplificado.png)

**Editor do formulário de criação** (Object Manager Settings). Define quais campos aparecem no cadastro manual. Há botões para Visualizar, Redefinir, Salvar e Salvar e fechar. O e-mail, o nome e o sobrenome são fixos, e os demais campos podem ser reordenados por arrastar e soltar.

![Editor do formulário de criação de contato](prints/10-contatos-editor-formulario-criacao.png)

A barra lateral do editor tem três abas:

| Aba | Função |
|---|---|
| Adicionar propriedades | Escolhe os campos do cadastro (cidade, origem do lead, campos personalizados). Evita formulários longos no cadastro rápido |
| Lógica condicional | Regras "se... então". Exemplo: se o ciclo de vida for "Cliente", exibir e exigir a data de início do contrato ★ |
| Associações | Define a quais objetos o contato pode ser vinculado na criação (empresas, negócios, tickets, tarefas), sem precisar de outra tela |

### 4.3 Página do contato

Depois do cadastro, abre uma página completa sobre o cliente. ★

![Página completa do contato](prints/11-contato-pagina-completa.png)

**Ações disponíveis** (menu de atividades): criar contrato, link de pagamento, orçamento e fatura, e inscrever o contato em uma sequência. O usuário pode reordenar os botões.

![Menu de ações do contato](prints/12-contato-menu-acoes.png)

**Informações importantes.** Card com proprietário do contato, telefone, cidade, fase do ciclo de vida, status do lead e último contato.

![Card de informações importantes](prints/13-contato-informacoes-importantes.png)

**Cards laterais**

![Cards laterais do contato](prints/14-contato-cards-laterais.png)

- **Empresas:** empresa vinculada ao contato.
- **Negócios:** negócios abertos e registro de novos. Na prática, são as cotações em aberto. ★
- **Anexos:** documentos do cliente, como ficha de cadastro ou demonstrativos financeiros. ★
- **Prospecting Agent:** personalização de contatos por IA (exige configuração).
- Todos os cards podem ser movidos, adicionados ou excluídos.

**Aba Sobre.** Resumo do registro, perfil, identidade do cliente, desafios, feedback, qualidade dos dados e histórico de atividades. ★

![Aba Sobre do contato](prints/15-contato-aba-sobre-resumo.png)

**Aba Receita.** Concentra cobrança, orçamentos, contratos e faturas, incluindo **métodos de pagamento**. ★

![Aba Receita do contato](prints/16-contato-aba-receita-pagamentos.png)

**Personalização do layout.** O usuário organiza o layout como achar pertinente.

![Personalização do layout do contato](prints/17-contato-personalizacao-layout.png)

### 4.4 Avaliação

- **Pontos positivos:** personalização, informação completa sobre o cliente, metadados para gerar indicadores, histórico de comportamento e inclusão de métodos de pagamento.
- **Pontos negativos:** excesso de informação na tela. O sistema separa contatos e empresas, mas em um CRM B2B o foco são as empresas e, depois, seus representantes.

### 4.5 Sugestões para o nosso CRM

- Manter o cadastro único de pessoa e empresa, já definido no benchmark do RD Vendas.
- Aproveitar a ideia de formulário configurável com lógica condicional e de associação já na criação.
- **[DECISÃO PENDENTE]** O HubSpot permite cadastrar a empresa e um representante direto no contato. Avaliar se o cadastro de representante no mesmo fluxo faz sentido para o EnviePro.

---

## 5. Empresas

![Lista de empresas e formulário de criação](prints/18-empresas-lista-e-cadastro.png)

Funciona como em Contatos: cadastro simplificado, com formulário editável.

![Cadastro de empresa com campo Tipo](prints/19-empresas-cadastro-tipo-de-empresa.png)

**Tipo de empresa** ★. Permite diferenciar clientes de fornecedores, como no CIGAM. As opções visíveis no print são Prospect, Parceiro, Revendedor, Fornecedor e Outro, e a lista rola.

![Página de resumo da empresa](prints/20-empresa-pagina-resumo.png)

Depois do cadastro, a página é a mesma do contato. A diferença é o campo **Setor**, que personaliza ainda mais o cadastro.

---

## 6. Pipelines

![Configuração de pipelines](prints/21-pipelines-configuracao.png)

- Até 100 pipelines totalmente configuráveis, por exemplo um para B2B, outro para B2C e outro para B2B2C. ★

---

## 7. Cadastro de produtos

![Cadastro de produto](prints/22-produtos-cadastro.png)

O cadastro é muito simplificado, e o formulário pode ser personalizado.

![Editor do formulário de produto](prints/23-produtos-editor-formulario.png)

**Tipos de produto**

![Tipos de produto e frequência de cobrança](prints/24-produtos-tipos-e-cobranca.png)

- **Inventário:** produtos imobilizados.
- **Não relacionado a inventário:** produtos comuns.
- **Serviço.**

| Pontos positivos | Pontos de melhoria |
|---|---|
| Cadastro simplificado | Sem alíquotas de impostos, NCM, CFOP e diferenciação fiscal entre produto e serviço, mesmo personalizando o formulário |
| Controle de SKU e imagem do produto | Preço de venda digitado manualmente: mesmo com o custo informado, o sistema não calcula o valor do produto |
| Serviços com cobrança por período (mensal, anual, trimestral etc.) e renovação automática ★ | SKU digitado manualmente, sem máscara ou regra de geração (péssimo) |
| Diferenciação entre custo unitário e valor de custo | O sistema exibe a margem, mas não oferece o que fazer com ela (margem de negociação, comissão do vendedor) |

---

## 8. Negócios (funil de vendas)

![Kanban de negócios e formulário de criação](prints/25-negocios-kanban-cadastro.png)

Tem todas as etapas padrão de um funil, com personalização por tipo de cliente ou negócio. O cadastro é manual: não é possível escolher produto e quantidade para o sistema calcular o total da venda. Tudo é digitado.

![Página de detalhe do negócio](prints/26-negocio-detalhe.png)

Depois do registro, o negócio abre em uma tela própria.

| Pontos positivos | Pontos negativos |
|---|---|
| Automatização de contatos e follow-ups, com acompanhamento do tempo que a proposta está em andamento | Cotação simplificada, sem comparação de CFOP de origem e destino |
| Possibilidade de registrar pagamento | Sem tabela de pagamentos faturados e de acréscimos por despesas financeiras |
| | Sem controle de estoque ou consulta de viabilidade do produto |
| | Sem impostos para ajustar a proposta |
| | Sem diferenciar tipo de venda (serviço, consumo, industrialização e revenda) |

---

## 9. Segmentos

![Página de segmentos](prints/27-segmentos.png)

Página para filtrar contatos e empresas e acompanhar o desempenho em cada segmento atendido. ★ O print mostra um segmento recém-criado e vazio.

---

## 10. IA e automação

### 10.1 Agent Hub

> Não há print desta tela no material de origem.

- **Janela de medição:** últimos 30 dias.
- **Organização por resultado de negócio:** quatro pilares (Gerar demanda, Fechar negócios, Encantar clientes e Escalar o crescimento), em vez de uma lista de módulos técnicos. ★
- **Navegação:** Visão geral, Agentes, Fluxos de trabalho, Precisa de atenção e Contexto, além de Caixa de entrada do agente e Criar.
- **Higiene de dados acionável:** sugestões de fluxo de trabalho geradas a partir de lacunas reais da base. ★

| Pilar | Agente / recurso | Indicador exibido | Leitura |
|---|---|---|---|
| Gerar demanda | Nurture Agent | 20% de CTR | Engajamento inicial mensurável |
| Gerar demanda | Campaign Agent | 25% a mais | Ganho relativo, sem unidade explícita |
| Gerar demanda | Criação de conteúdo | 14% a mais | Ganho relativo, sem unidade explícita |
| Fechar negócios | Prospecting Agent | 0% | Ponto de atenção: nenhum resultado registrado |
| Fechar negócios | Progressão de negócio | 4,3 dias | Tempo de avanço na etapa |
| Encantar clientes | Customer Agent | 67% resolvidos | Autonomia de atendimento |
| Encantar clientes | Agente de base de conhecimento | 30% mais atualizado | Manutenção documental assistida |
| Escalar o crescimento | Data Agent | 10x mais rápido | Velocidade operacional em dados |
| Escalar o crescimento | Revenue Agent | 16 horas | Tempo associado à operação de receita |

**Prontidão operacional** (alertas gerados pela base de teste)

- 1 negócio sem atividade recente (sugestão de alerta e follow-up). ★
- 1 empresa sem proprietário (sugestão de atribuição automática). ★
- 2 contatos sem proprietário (sugestão de roteamento com revisão humana). ★

### 10.2 Automação

![Visão geral de automação](prints/28-automacao-visao-geral.png)

- **Organização:** Visão geral, Fluxos de trabalho, Analisar e Saúde, com atalhos para revisar problemas de automação, editar propriedades e criar fluxo de trabalho.
- **Criação assistida:** sugestões prontas (como "Automatizar pipelines de leads") e um assistente de IA em linguagem natural ("Quando um evento ocorrer, faça uma ação"). ★
- **Onboarding integrado:** vídeo de 3 minutos da HubSpot Academy.
- **Telemetria da conta de teste:** 3 automações de ciclo de vida de contato; 0 fluxos, sequências, fluxos de chat e outros; 0 inscrições de fluxo nos últimos 6 meses; nenhuma ação consolidada.
- **Ecossistema de integrações** (instalações exibidas na tela): Zoom (89 mil), Slack (79 mil), Microsoft Teams (66 mil), Google Sheets Workflows (34 mil), Google Drive (23 mil), Aircall (16 mil) e QuickBooks Online (15 mil). Esses números indicam a força do ecossistema, não o desempenho da conta.

**Critérios para comparar com outros CRMs**

- Definir base e unidade dos percentuais relativos ("25% a mais" em relação a quê?).
- Verificar se o CRM explica por que um indicador está em 0%.
- Exigir aprovação humana antes de ações externas ou troca de proprietário.
- Medir quantos fluxos entram em produção durante o período de teste.
- Avaliar o que é nativo e o que exige app de terceiros (planilhas, telefonia, ERP).

**Limitações do recorte:** a conta de avaliação tem histórico zerado, e as telas não mostram metodologia de cálculo, amostra nem metas internas. Não foi possível medir latência, taxa de erro ou retorno real da automação.

---

## 11. Marketing e AEO

![Painel de AEO (Answer Engine Optimization)](prints/29-marketing-aeo-painel.png)

O AEO (Beta) mede a presença da marca em respostas de IA. Janela semanal de 22/11/2026 a 20/12/2026.

**Linha de base da conta de teste**

- 10 de 25 prompts ativos, 3 mecanismos de IA (ChatGPT, Gemini e Perplexity) e 8% de progresso no onboarding.
- 0% das respostas de IA mencionam a marca de teste.
- *Share of voice* dos concorrentes: Salesforce 44%, Adobe 25%, Microsoft 25% e Zoho 6%.
- Domínios mais citados nas respostas: google.com (15), brightspot.com (8), flint.com (7), pr.co (7), toolnimba.com (7) e hubspot.com (5).

**Pontos fortes**

- Integração nativa entre Marketing, CRM e IA, reduzindo o atrito entre topo de funil e vendas.
- Sugestões apoiadas no contexto do CRM, com gancho direto para criar conteúdo.
- Separação por *share of voice*, mecanismo, domínio e URL.
- Interface madura e ferramenta gratuita (AI Search Grader) para uma linha de base rápida.

**Pontos fracos** (parte vem de análises de mercado citadas no documento de origem, não da tela)

- Monitora só 3 mecanismos e limita a 25 prompts na base padrão.
- Em Beta e com amostra pequena, o 0% pode refletir pouca configuração, e não falha do produto.
- Depende de fontes de terceiros (diretórios, avaliações, portais editoriais).
- O custo total sobe rápido nos níveis Professional e Enterprise.

| Critério | HubSpot | Salesforce | Zoho |
|---|---|---|---|
| Alinhamento CRM + Marketing | Muito alto (modelo unificado) | Condicionado à integração entre clouds | Bom, com foco em processo de vendas |
| Descoberta em IA (AEO) | Nativo em Beta | Depende de ferramentas externas | Menor ênfase pública |
| Velocidade de implantação | Alta | Baixa a média | Alta a média |
| Risco de custo total no crescimento | Médio-alto | Alto | Baixo-médio |

> Avaliação qualitativa do documento de origem. **[A CONFIRMAR]** antes de usar em decisão.

---

## 12. Dashboards

![Visão geral dos dados do CRM](prints/30-dashboard-visao-geral-crm.png)

O painel mostra os principais indicadores do negócio e é totalmente personalizável. ★

**Relatórios padrão:** recentemente visualizados, negócios criados, negócios fechados, negócios por status, resumo de leads, leads por fonte e funil de leads.

![Biblioteca de relatórios](prints/31-dashboard-biblioteca-relatorios.png)

**Limitação:** não há como criar indicadores personalizados nem KPIs sincronizados para acompanhar os marcos do negócio.

---

## 13. Preços e planos

> Valores em dólar (USD), sujeitos a impostos, conforme a tela de planos da conta de avaliação. Não há print desta tela no material de origem. **[A CONFIRMAR]** a data da consulta e os valores na página oficial antes de usar em decisão.

### 13.1 Plataforma de Cliente

| Plano | Preço | Licenças e contatos | Créditos | O que inclui |
|---|---|---|---|---|
| Starter (recomendado) | US$ 10/mês por licença (oferta de 50% para novos clientes; normal US$ 20) | Sem contrato anual; 1.000 contatos de marketing | 500 | Ferramentas gratuitas e os Hubs de Marketing, Vendas, Serviço, Conteúdo e Dados na versão Starter |
| Professional | US$ 1.450/mês (compromisso anual) | 6 licenças (extras a partir de US$ 50/mês); 2.000 contatos de marketing | 5.000 | Tudo do Starter, com os Hubs em versão Professional e o Revenue Hub |
| Enterprise | A partir de US$ 4.700/mês | 8 licenças (extras a partir de US$ 75/mês); 10.000 contatos de marketing | 10.000 | Tudo do Professional, com versão Enterprise de todos os Hubs e limites maiores de automação e relatórios |

- **Créditos HubSpot:** acionam os agentes de IA (como o Customer Agent, que responde clientes em chat, e-mail, formulários e chamadas). Podem ser comprados em pacotes ou cobrados por uso, com limite de gastos.

### 13.2 Como o menu de planos se organiza

| Seção | O que oferece |
|---|---|
| Recomendado | Sugestões de plano ou pacote com base no uso da conta |
| Soluções de plataforma | Pacotes com vários produtos e desconto: Plataforma de Clientes, Ferramentas gratuitas e HubSpot for Marketers |
| Produtos (Hubs individuais) | Contratação de um módulo por vez |

**Hubs individuais**

| Hub | Cobre |
|---|---|
| Smart CRM | Gestão centralizada de contatos e dados |
| Marketing | E-mail, anúncios, SEO, redes sociais, automação e AEO |
| Vendas | Pipelines, sequências, chamadas, reuniões e previsões |
| Serviço | Tickets, help desk, base de conhecimento e pesquisas (NPS, CSAT, CES) |
| Conteúdo | Site, blog, landing pages e tradução/geração por IA |
| Dados | Sincronização, qualidade de dados e webhooks |
| Receita | Biblioteca de produtos, orçamentos, contratos, faturas e assinaturas |

### 13.3 Leitura para o nosso CRM

- **Salto de preço:** do Starter (US$ 10 por licença) para o Professional (US$ 1.450/mês) é muito grande, e as funções avançadas de funil e relatórios ficam do lado caro.
- **Licenças incluídas:** o Professional inclui 6 licenças e o Enterprise inclui 8, então equipes pequenas pagam por vagas que talvez não usem.
- **Cobrança por créditos de IA:** adiciona um custo variável difícil de prever.
- **Mínimo de licenças e salto de plano:** pontos a evitar na precificação do EnviePro, como já apontado no benchmark do RD Vendas.

---

## 14. Principais reclamações dos usuários (G2 e Capterra)

> Fonte: avaliações públicas em G2 e Capterra (2026), compiladas no documento de origem. Os números não foram verificados por nós. **[A CONFIRMAR]** antes de usar em decisão ou apresentação externa. Nomes de avaliadores foram omitidos.

### 14.1 Onde a insatisfação se concentra

| Plataforma | Módulo / critério | Volume ou índice negativo |
|---|---|---|
| Capterra | Desempenho (lentidão, travamentos e bugs) | 77% de avaliações negativas (em 339 sobre o tema) |
| Capterra | Construção de relatórios | 43% negativas (em 282 sobre o tema) |
| Capterra | Custo ao crescer | 35% negativas (em 889 sobre o tema) |
| G2 | Sales Hub: preço em escala e recursos presos em planos caros | 258 e 201 menções, respectivamente |
| G2 | Sales Hub: interface confusa, relatórios rígidos e customização | 177, 170 e 157 menções, respectivamente |
| G2 | Smart CRM: interface poluída, custo e mudanças disruptivas | 14, 10 e 7 menções (top 3 de contras) |

### 14.2 As cinco reclamações mais comuns

**1. Custo que escala de forma abrupta, pacotes fechados e despesas extras de implantação**

É a crítica mais frequente nas duas plataformas, sobretudo entre pequenas e médias empresas.

- **Salto entre planos:** o plano gratuito ou Starter é elogiado, mas o custo sobe rápido ao adicionar licenças, ampliar contatos de marketing ou precisar de automações, permissões e relatórios avançados. Do Starter para o Professional, o valor por usuário aumenta muito, somado a taxas de onboarding que podem chegar a US$ 1.500 ou US$ 3.500.
- **Pagar pelo que não usa:** as funções são liberadas em camadas rígidas, e a empresa paga por recursos excedentes só para destravar uma função específica.
- **Custos após o contrato:** há relato (julho de 2026) de implantação bem mais complexa do que o prometido, com a assistência esperada exigindo milhares de dólares em serviços. Também há críticas à pouca flexibilidade contratual e de licenciamento, e à percepção de que a empresa passou a priorizar contas Enterprise em detrimento das PMEs.

**2. Lentidão, alto consumo de recursos e falhas de organização e busca de dados**

No Capterra, desempenho é o tema com maior rejeição entre os que o mencionam (77%).

- **Travamentos e consumo de RAM:** telas lentas, congelamentos e fechamentos inesperados. No G2 (novembro de 2026), há relatos de sistema pesado, dependendo do notebook, com muito uso de memória.
- **Busca interna imprecisa:** em avaliação de dezembro de 2026 no G2, mesmo digitando os dados corretos de uma empresa ou contato, o registro não aparece entre as primeiras sugestões.
- **Base duplicada e migração trabalhosa:** acúmulo desorganizado de empresas duplicadas, sem forma simples de limpeza. Usuários em fase inicial relatam dificuldade de migrar dados antigos e manter a base consistente quando mais de uma equipe comercial usa o sistema.

**3. Limitações técnicas em relatórios, automações e personalização**

- **Relatórios engessados e falhas em cálculos:** no Capterra (43% negativas), painéis impossíveis de montar nativamente, exigindo cálculo manual externo. No G2 (Smart CRM), equações de campos calculados deixam de funcionar quando encontram valor nulo, em vez de tratá-lo como zero.
- **Gargalos em vendas e marketing (G2, 2026):** o agendamento de reuniões não roteia leads por localização ou território, mesmo nos planos superiores, obrigando a criar contornos com formulários e vários links. As sequências de e-mail atingem limites de envio. Personalizar e-mails ou landing pages fora dos modelos padrão é frustrante sem um desenvolvedor que domine HubL.
- **Automações proprietárias e difíceis de manter:** os fluxos low-code ficam presos ao jeito da plataforma. Fluxos grandes, com muitas ramificações, ficam confusos de ler e manter no editor.

**4. Interface sobrecarregada, curva de aprendizado e mudanças frequentes**

É a crítica nº 1 no G2 Smart CRM e a 3ª maior no Sales Hub.

- **Configurações escondidas:** menus inchados e opções enterradas em vários níveis. Um avaliador (G2, novembro de 2026) disse recorrer à IA só para descobrir onde estão certas configurações. Fichas de registro com muitos cards e propriedades ficam poluídas, e os dashboards ocupam espaço excessivo.
- **Abandono e implantação mais longa que o previsto:** equipes que levaram muito mais tempo que o planejado para se adaptar (Capterra, junho de 2026) e usuários que importaram os contatos e abandonaram o sistema após uma semana por dificuldade de navegação.
- **Atualizações que desorganizam a rotina:** alterações frequentes e lançamentos simultâneos pouco comunicados fazem ferramentas do dia a dia mudarem de lugar de repente.

**5. Suporte, permissões restritas, app mobile limitado e IA imatura**

- **Suporte irregular e burocracia de cobrança e contrato:** entre 765 avaliações sobre suporte no Capterra, há queixas de demora, respostas genéricas, documentação desatualizada e dificuldade para resolver faturamento e implantação. Um usuário de 3 a 5 anos relatou semanas de transferências entre Vendas, Suporte, Cobrança e Contratos. No G2, há inconsistência no chat ao vivo, excesso de dependência de artigos de autoatendimento e falta de apoio de Customer Success para extrair valor dos módulos contratados. No Capterra Brasil, avaliadores relatam implantações "dolorosas" e insatisfação com suporte e contratos longos de 2 anos.
- **Segurança e permissões:** em 59 avaliações sobre segurança no Capterra, usuários citam permissões granulares e por campo travadas em planos caros. Há também o relato de e-mails confidenciais do Outlook enviados inesperadamente para uma caixa compartilhada da equipe.
- **Integrações, mobile e IA:** conexões instáveis com aplicativos de terceiros, aplicativo mobile com bem menos recursos que o desktop e funções de IA (incluindo o Breeze) descritas como imaturas, pouco claras ou abaixo de modelos dedicados.

### 14.3 Lições para o nosso CRM

- **Preço e plano:** evitar o salto entre planos, a liberação de funções em camadas e as taxas de implantação. Funções essenciais (relatórios, permissões por campo, automações) no plano de entrada.
- **Desempenho:** tratar velocidade de carregamento e uso de memória como requisito, não como detalhe.
- **Busca e dados:** busca que traga o registro correto no topo e ferramenta simples de detecção e mesclagem de duplicados, junto com a validação de duplicidade já prevista.
- **Relatórios:** campos calculados que tratem valor nulo como zero e opção de montar indicadores sem cálculo externo.
- **Interface:** manter as telas enxutas, com configurações fáceis de achar. Comunicar mudanças de interface antes de lançá-las.
- **Implantação e suporte:** importação de dados simples e suporte com ponto único de contato, inclusive para cobrança e contrato.

---

## 15. Síntese: aproveitar, melhorar e ignorar

### Aproveitar

- Onboarding guiado e adaptado ao objetivo do cliente, com tutoriais interativos.
- Visões predefinidas na lista (todos, meus contatos, não atribuídos), com o vendedor enxergando só a sua carteira.
- Lista em tabela configurável (adicionar, remover e travar colunas) e alternância tabela/quadro.
- Formulário de cadastro configurável, com lógica condicional e associações na criação.
- Página completa do cliente com cards personalizáveis, anexos, histórico de atividades e aba de receita com métodos de pagamento.
- Tipo de empresa (cliente, fornecedor, parceiro, revendedor), como no CIGAM.
- Vários pipelines configuráveis por tipo de cliente.
- Serviços com cobrança por período e renovação automática, e distinção entre custo unitário e valor de custo.
- Segmentos com acompanhamento de desempenho por segmento.
- Alertas de higiene de dados (negócio sem atividade, registro sem proprietário) com sugestão de ação e revisão humana.
- Prévia da notificação sem abrir e escolha de canais.
- Dashboard personalizável com relatórios padrão (negócios criados e fechados, leads por fonte, funil).

### Melhorar

- **Cadastro:** unir pessoa e empresa em um só cadastro, com foco na empresa e seus representantes (B2B). Evitar o excesso de informação na tela.
- **Produtos:** incluir NCM, CFOP, alíquotas, diferenciação fiscal entre produto e serviço, SKU com máscara automática e cálculo do preço a partir do custo e da margem.
- **Negócios e cotações:** selecionar produto e quantidade com cálculo automático do total, impostos, tipo de venda (consumo, serviço, revenda, industrialização), estoque, margem de negociação e comissão.
- **Pagamentos:** controlar pagamentos faturados e acréscimos por despesas financeiras.
- **Dashboards:** permitir indicadores personalizados e KPIs sincronizados com os marcos do negócio.
- **Precificação:** evitar o salto entre planos e o pagamento por licenças não utilizadas.

### Ignorar

- Módulo de Marketing e AEO (visibilidade em respostas de IA): fora do escopo de um CRM de vendas B2B.
- Agentes de IA cobrados por créditos (nurture, campanha, conteúdo, base de conhecimento): fora do escopo inicial.
- Venda de Hubs avulsos para outras áreas (Serviço, Conteúdo): o foco do EnviePro é vendas.
- Pacotes de planos com muitos Hubs, que encarecem a entrada.
- Recursos que dependem de telefonia ou calendário externos para o MVP.

---

## Apêndice: índice dos prints

| Arquivo | Conteúdo |
|---|---|
| `01-tela-inicio-onboarding.png` | Tela inicial com onboarding |
| `02-topbar-ferramentas.png` | Ícones da topbar |
| `03-notificacoes-previa.png` | Central de notificações com prévia |
| `04-contatos-lista-filtros-predefinidos.png` | Lista de contatos com visões predefinidas |
| `05-contatos-alternador-visualizacao.png` | Alternador tabela/quadro |
| `06-contatos-visualizacao-tabela.png` | Contatos em tabela |
| `07-contatos-selecao-de-colunas.png` | Seleção de colunas visíveis |
| `08-contatos-visualizacao-quadro-funil.png` | Contatos em quadro (funil) |
| `09-contatos-cadastro-simplificado.png` | Formulário de criação de contato |
| `10-contatos-editor-formulario-criacao.png` | Editor do formulário de criação |
| `11-contato-pagina-completa.png` | Página completa do contato |
| `12-contato-menu-acoes.png` | Menu de ações do contato |
| `13-contato-informacoes-importantes.png` | Card de informações importantes |
| `14-contato-cards-laterais.png` | Cards laterais (empresas, negócios, anexos) |
| `15-contato-aba-sobre-resumo.png` | Aba Sobre |
| `16-contato-aba-receita-pagamentos.png` | Aba Receita |
| `17-contato-personalizacao-layout.png` | Personalização do layout |
| `18-empresas-lista-e-cadastro.png` | Lista de empresas e cadastro |
| `19-empresas-cadastro-tipo-de-empresa.png` | Campo Tipo de empresa |
| `20-empresa-pagina-resumo.png` | Página de resumo da empresa |
| `21-pipelines-configuracao.png` | Configuração de pipelines |
| `22-produtos-cadastro.png` | Cadastro de produto |
| `23-produtos-editor-formulario.png` | Editor do formulário de produto |
| `24-produtos-tipos-e-cobranca.png` | Tipos de produto e frequência de cobrança |
| `25-negocios-kanban-cadastro.png` | Kanban de negócios e formulário |
| `26-negocio-detalhe.png` | Detalhe do negócio |
| `27-segmentos.png` | Página de segmentos |
| `28-automacao-visao-geral.png` | Visão geral de automação |
| `29-marketing-aeo-painel.png` | Painel de AEO |
| `30-dashboard-visao-geral-crm.png` | Dashboard de visão geral do CRM |
| `31-dashboard-biblioteca-relatorios.png` | Biblioteca de relatórios do dashboard |
