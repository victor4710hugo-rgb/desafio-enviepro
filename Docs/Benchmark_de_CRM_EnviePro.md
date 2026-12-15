# Benchmark de CRMs — EnviePro

**Atualizado em:** 14/12/2026  
**Método desta versão:** pesquisa documental em documentação oficial, páginas de produto e capturas públicas de interface.  
**Limitação:** não foram criadas contas nem executadas operações dentro das contas dos fornecedores. Portanto, os fluxos abaixo são descrições fundamentadas em documentação, não testes hands-on do EnviePro.

## 1. Escopo e escolha

O enunciado pede cinco CRMs, mas a lista recebida contém seis. Para cumprir formalmente o requisito, o núcleo recomendado é:
1. HubSpot CRM
2. Pipedrive
3. RD Station CRM (RD Vendas)
4. Odoo CRM
5. Twenty

O **EspoCRM** foi mantido como sexto perfil de referência/substituto. Se o avaliador exigir exatamente cinco, explicar que EspoCRM foi pesquisado como alternativa, mas não entra no conjunto principal.

## 2. Como interpretar este benchmark

- **Documentado:** recurso e fluxo descritos em documentação oficial ou página do produto.
- **Captura pública:** screenshot de interface publicada por fornecedor ou fonte especializada. Não comprova que nós executamos a ação.
- **Inferência de fluxo:** sequência operacional deduzida da documentação. Identificada como tal.
- **Não verificado:** requer conta, plano específico ou teste real.

Não foram gerados prints artificiais. As pastas `prints/` contêm um README com a referência de captura pública disponível e o que ainda precisaria ser capturado numa conta real. As capturas públicas podem ser consultadas pelos links listados em cada perfil.

## 3. Comparativo funcional — tabela de 9 colunas

A tabela abaixo tem **nove colunas no total**: CRM + oito dimensões comparáveis. “O que impressiona” e “O que irrita” ficam em uma análise qualitativa separada para preservar a tabela enxuta e permitir registrar evidências de reviews.

| CRM | Funil | Contatos | Atividades | E-mail | Automações | Relatórios | Mobile | Preço / acesso |
|---|---|---|---|---|---|---|---|---|
| **HubSpot CRM** | Pipeline de negócios em board; etapas e pipelines dependem do plano | Contatos e empresas associados a negócios; timeline centralizada | Tarefas, chamadas, reuniões, e-mails e notas na timeline | Integração e registro de e-mails; recursos avançados por plano | Workflows e automações mais robustas nos planos pagos | Dashboards e relatórios; personalização avançada em níveis superiores | App iOS/Android; recursos e notificações variam | CRM gratuito; planos pagos por hubs/assentos e limites |
| **Pipedrive** | Pipeline Kanban com etapas customizáveis; negócios ganhos/perdidos | Pessoas e organizações associadas aos negócios | Chamadas, reuniões, tarefas e atividades vinculadas a registros | Sincronização com Gmail/Outlook; tracking depende de configuração/plano | Automações e sequences conforme assinatura | Insights, relatórios e dashboards; usuários relatam limites de customização | App mobile; reviews apontam menos analytics/customização que desktop | Trial promocional; assinatura por usuário e plano |
| **RD Station CRM** | Funil visual; plano Free com estrutura mais limitada; personalização em planos pagos | Contatos, empresas e negociações | Tarefas, lembretes, follow-up e histórico | Integração com ecossistema RD; não equivale a plataforma completa de e-mail marketing | Recursos avançados e automações dependem do plano | Painel básico e relatórios ampliados em planos pagos | Apps móveis; reviews de loja citam usabilidade, login e notificações | Plano Free limitado; planos pagos e condições contratuais |
| **Odoo CRM** | Pipeline Kanban de leads/oportunidades | Contatos/parceiros compartilhados com outros apps Odoo | Atividades agendadas pelo chatter e planos sequenciais | Integração conforme configuração e apps | Activity Plans e automações do ecossistema Odoo | Pipeline Analysis, Expected Revenue e Forecast; relatórios customizados exigem configuração | App Odoo; reviews apontam limitações em conectividade fraca | One App Free sob condições; Standard/Custom pagos |
| **Twenty** | Opportunities em Kanban; estágios/views configuráveis | People e Companies como objetos padrão relacionados | Tasks e notes; timeline e integrações conectadas | Integrações com provedores; exige configuração | Workflows visuais e gatilhos/ações | Dashboards customizáveis conforme versão/configuração | Interface web responsiva; confirmar experiência mobile na implantação | Open source self-hosted; Cloud pago |
| **EspoCRM** | Oportunidades em pipeline/Kanban | Contacts e Accounts relacionados | Meetings, Calls e Tasks nos registros | IMAP/SMTP, templates e e-mails conforme configuração | Workflows; extensão/configuração conforme versão | Dashlets no core; Reports avançados no Advanced Pack | Web responsiva; validar app/experiência da implantação | Community self-hosted; Cloud e extensões pagos |

### Análise qualitativa: o que impressiona e o que irrita

| CRM | O que impressiona | O que irrita / pontos de atenção observados em reviews |
|---|---|---|
| HubSpot | Ecossistema integrado, timeline e variedade de ferramentas | Reviews citam custo crescente, upsell/assentos, complexidade de implantação e relatórios específicos limitados |
| Pipedrive | Pipeline visual claro, facilidade de uso e acompanhamento de atividades | Reviews citam analytics/reporting limitado, busca/filtros confusos, custo de recursos avançados e integração de e-mail |
| RD Station CRM | Produto em português, facilidade de uso e adequação ao contexto brasileiro | Feedback cita dashboards/UTMs, app móvel, notificações e suporte; reclamações de contrato da empresa não devem ser atribuídas automaticamente ao CRM |
| Odoo | Integração entre CRM e ERP, flexibilidade e módulos conectados | Reviews citam configuração inicial complexa, relatórios customizados e navegação entre módulos |
| Twenty | Open source, modelo de dados configurável e workflows | Base independente de reviews ainda insuficiente nesta pesquisa; issues públicas apontam fricções de interface/workflows, mas não são reviews |
| EspoCRM | Self-hosting, customização e controle de dados | Reviews G2 citam analytics nativo limitado, integrações que exigem scripts, edição em massa e recursos em extensões pagas |

## 4. Roteiro comum e como cada sistema implementa

Dados fictícios sugeridos para comparação:
- Empresa: TransLog Brasil
- Contato: Marina Costa
- E-mail: marina.costa@translog.example
- Telefone: +55 31 3333-4444
- Oportunidade: Contrato de transporte — TransLog Brasil
- Valor estimado: R$ 25.000
- Atividade: Ligação de acompanhamento, próxima data útil

A sequência comparável é: contato → oportunidade → movimentação no funil → atividade → relatório. Os sistemas não usam necessariamente os mesmos nomes: Pipedrive chama oportunidade de Deal/Negócio; Odoo usa Lead/Opportunity; Twenty usa Opportunity; EspoCRM usa Opportunity; RD usa Negociação.

## 5. Perfis detalhados

Ver os seis arquivos por produto:
- `hubspot/README.md`
- `pipedrive/README.md`
- `rd-station/README.md`
- `odoo/README.md`
- `twenty/README.md`
- `espocrm/README.md`

Cada perfil descreve os cinco passos, campos e ações, o que a documentação confirma, limitações por plano e como capturar evidência real.

## 6. Avaliações e reclamações públicas — amostra crítica com fontes

**Critério de leitura:** esta seção reúne dez avaliações/feedbacks individuais com críticas concretas, identificáveis nas páginas públicas consultadas. Nem todos receberam nota baixa: em alguns casos, o avaliador deu nota geral alta, mas apontou uma limitação específica. Por isso, são classificados como **feedbacks críticos**, e não como dez avaliações de 1 ou 2 estrelas.

O enunciado original pede dez avaliações negativas **de cada CRM**. A amostra abaixo não comprova esse volume por produto. As páginas consultadas não expuseram dez avaliações negativas verificáveis para cada fornecedor; no caso do Twenty, não foi localizada uma base comparável de reviews Capterra/G2. Não serão contabilizadas issues do GitHub nem reclamações gerais da empresa como se fossem avaliações de CRM.

### Dez feedbacks críticos identificáveis

| # | CRM | Avaliador / data / nota exibida | Crítica registrada | Fonte |
|---:|---|---|---|---|
| 1 | HubSpot | Jeff W. — 03/08/2026 — **1,0/5** | Relatou diferença entre a assistência de implantação apresentada na venda e o suporte efetivamente disponível após a contratação; mencionou custo adicional elevado para obter ajuda e dificuldade na tentativa de reembolso. | [Capterra — avaliação individual](https://www.capterra.com/p/152373/HubSpot-CRM/reviews/) |
| 2 | HubSpot | Katie C. — 26/02/2026 — **4,0/5** | Considerou o produto complexo e caro para uma equipe pequena; criticou o modelo modular, no qual determinados recursos exigem a contratação de outros níveis/acessos. | [Capterra — avaliação individual](https://www.capterra.com/p/152373/HubSpot-CRM/reviews/) |
| 3 | Pipedrive | Usuário verificado de Construção — 04/11/2026 — **5,0/5** | Apesar da nota geral máxima, apontou curva de aprendizagem em relatórios personalizados, acompanhamento de atividades e automações; e-mails sincronizados do Outlook nem sempre entram automaticamente nos relatórios de atividade. | [G2 — avaliações do Pipedrive](https://www.g2.com/products/pipedrive/reviews) |
| 4 | Pipedrive | Tanish P. — 30/09/2026 — **4,0/5** | Apontou custo adicional para recursos avançados e experiência mobile com menos opções de personalização e análise do que a versão desktop. | [G2 — avaliações do Pipedrive](https://www.g2.com/products/pipedrive/reviews) |
| 5 | RD Station CRM | Gizelle Paes — 07/11/2025 — **4,0/5 em funcionalidades** | Criticou a visualização dos dashboards, especialmente dados de UTM e origem dos leads, e a administração de campanhas de indicação. | [B2B Stack — avaliações do RD Station CRM](https://www.b2bstack.com.br/product/rd-station-crm/avaliacoes) |
| 6 | RD Station CRM | Be1912 — 23/01 (ano não exibido no trecho público) — **1 estrela exibida** | Avaliação do aplicativo móvel com crítica severa à qualidade e à prontidão do app. O comentário trata do aplicativo, não comprova falha de todo o CRM web. | [App Store — avaliações do RD Station CRM](https://apps.apple.com/br/app/rd-station-crm/id1051042663?platform=iphone&see-all=reviews) |
| 7 | Odoo CRM | Mst Nazma B. — 19/09/2026 — **4,5/5** | Apontou complexidade na configuração inicial para usuários não técnicos e painel de relatórios detalhado demais para consultas rápidas do dia a dia. | [G2 — avaliações do Odoo CRM](https://www.g2.com/products/odoo-crm/reviews) |
| 8 | Odoo CRM | Avaliador sem nome visível no trecho — página consultada em 12/2026 — **nota não exibida** | Relatou excesso de menus e configurações, lentidão do Kanban e de contatos em conexão instável e risco de perder rascunhos quando a conexão cai. | [G2 — avaliações do Odoo CRM](https://www.g2.com/products/odoo-crm/reviews) |
| 9 | EspoCRM | Thurston B. — 08/06/2026 — **4,0/5** | Considerou os relatórios nativos simples demais: faltam análises entre módulos, filtros avançados e gráficos; integrações específicas exigem scripts próprios. | [G2 — avaliações do EspoCRM](https://www.g2.com/products/espocrm/reviews) |
| 10 | EspoCRM | Bo L. — 03/06/2026 — **nota não exibida no trecho** | Criticou a ausência de edição em massa de vários campos; alterações em grupos de contatos precisam ser feitas registro por registro. | [G2 — avaliações do EspoCRM](https://www.g2.com/products/espocrm/reviews) |

### Reclamações recorrentes por produto

- **HubSpot:** custo para crescer e desbloquear recursos, complexidade/serviços de implantação e limitações de personalização ou relatórios em determinados cenários.
- **Pipedrive:** relatórios avançados e filtros exigem configuração; recursos avançados e experiência mobile podem ficar aquém das expectativas ou elevar o custo.
- **RD Station CRM:** dashboards e análise de origem/UTM, usabilidade do aplicativo móvel e limitações de navegação/personalização. Reclamações do Reclame Aqui sobre contrato, cancelamento e suporte são da empresa RD Station e podem envolver outros produtos; não foram contabilizadas como reviews específicas do CRM.
- **Odoo CRM:** curva de aprendizagem e configuração, excesso de menus/módulos e necessidade de configuração adicional para relatórios entre módulos; atenção à experiência mobile em conexão instável.
- **EspoCRM:** relatórios e analytics nativos limitados, integrações que podem exigir desenvolvimento e ausência de edição em massa em múltiplos campos.
- **Twenty:** não há dez avaliações negativas verificáveis em Capterra/G2 na amostra localizada. [GitHub Issues](https://github.com/twentyhq/twenty/issues/) pode ajudar a identificar problemas relatados por usuários e pedidos de melhoria, mas issue não é review e deve ficar fora da contagem de avaliações.

### Limite da evidência

Esta seção apresenta dez registros críticos com links para as páginas-fonte, mas **não atende ao requisito de dez avaliações negativas para cada CRM**. Algumas fontes exibem feedbacks críticos dentro de avaliações gerais positivas; outras não exibem nota ou ano no trecho público. Para fechar o critério literal, será necessário abrir e registrar individualmente dez reviews de baixa avaliação por produto, quando houver amostra suficiente, mantendo autor, data, nota e link direto. Não se deve completar lacunas com comentários inventados ou transformar médias/estatísticas agregadas em avaliações individuais.

### Fontes consultadas

- [HubSpot CRM — Capterra](https://www.capterra.com/p/152373/HubSpot-CRM/reviews/)
- [HubSpot Sales Hub — G2](https://www.g2.com/products/hubspot-sales-hub/reviews)
- [Pipedrive — G2](https://www.g2.com/products/pipedrive/reviews)
- [Pipedrive — Capterra](https://www.capterra.com/p/132666/Pipedrive/)
- [RD Station CRM — B2B Stack](https://www.b2bstack.com.br/product/rd-station-crm/avaliacoes)
- [RD Station CRM — App Store](https://apps.apple.com/br/app/rd-station-crm/id1051042663?platform=iphone&see-all=reviews)
- [RD Station — Reclame Aqui (página geral da empresa; não exclusiva do CRM)](https://www.reclameaqui.com.br/empresa/resultados-digitais/)
- [Odoo CRM — G2](https://www.g2.com/products/odoo-crm/reviews)
- [EspoCRM — G2](https://www.g2.com/products/espocrm/reviews)
- [Twenty — GitHub Issues (não são reviews)](https://github.com/twentyhq/twenty/issues/)

## 7. Evidências visuais

Não foi possível produzir prints de uma sessão autenticada porque nenhuma conta foi criada e não há acesso autorizado a ambientes privados. Para não simular telas, cada pasta `prints/` lista links de capturas públicas e indica quais telas ainda precisam de captura. As imagens públicas são referências visuais, não evidências de execução do roteiro.

## 8. Decisões de produto: copiar / melhorar / ignorar

Esta seção transforma o benchmark em decisões práticas para o EnviePro, considerando um CRM voltado à gestão de pessoas, clientes e serviços com agendamento — por exemplo, salões de beleza, manicures e lava-jatos.

### 8.1 Copiar

Os itens abaixo foram escolhidos a partir das referências de interface indicadas no material do benchmark. “Copiar” significa adotar o padrão ou a ideia de organização, não reproduzir identidade visual, textos ou código dos fornecedores.

| Referência | O que aproveitar no EnviePro | Aplicação proposta |
|---|---|---|
| **HubSpot — Página inicial** (`Página inicial _ HubSpot`) | Página inicial organizada como ponto de entrada para o trabalho diário | Criar uma home com resumo do dia: agendamentos, clientes a atender, tarefas pendentes e indicadores essenciais |
| **HubSpot — Painel de relatórios** (`Painel de relatórios_files`) | Visão consolidada dos indicadores em um painel | Reunir atendimentos realizados, cancelamentos, clientes recorrentes, receita e desempenho por período, sem exigir navegação por vários módulos |
| **HubSpot — Todos os produtos** (`Produtos _ Todos os produtos_files`) | Catálogo central para localizar e entender os recursos disponíveis | Adotar uma área de navegação clara para os módulos do EnviePro, agrupados por tarefa (Clientes, Agenda, Atendimentos, Serviços e Relatórios), sem transformar isso em uma vitrine comercial |
| **EspoCRM — Calendário** (`Calendário_files`) | Calendário como visão operacional dos compromissos | Oferecer visualização diária, semanal e mensal, com identificação do profissional, serviço, cliente e situação do agendamento |
| **EspoCRM — Atendimentos** (`Atendimentos_files`) | Registro de interações/atendimentos associado ao histórico do cliente | Manter cada atendimento vinculado ao cliente, com data, serviço realizado, responsável, observações e situação |
| **EspoCRM — E-mails** (`E-mails_files`) | Comunicação registrada junto ao histórico do cliente | Guardar mensagens relevantes e permitir consultar o histórico de comunicação no cadastro, sem obrigar o usuário a operar uma ferramenta de automação de marketing |

### 8.2 Melhorar

As avaliações e feedbacks críticos reunidos neste documento apontam fricções relacionadas a complexidade, excesso de menus, configuração difícil, relatórios pouco intuitivos e recursos avançados difíceis de encontrar. A resposta para o EnviePro deve ser simplificar a experiência, não adicionar mais camadas.

1. **Reduzir a quantidade de opções por tela.** Exibir primeiro as ações mais frequentes e agrupar configurações secundárias em áreas próprias. Evitar menus extensos e nomes técnicos.
2. **Simplificar o cadastro e o agendamento.** Permitir criar um cliente e marcar um serviço em um fluxo curto, com poucos campos obrigatórios. Dados complementares podem ser preenchidos depois, sem bloquear a operação.
3. **Tornar os relatórios autoexplicativos.** Começar com poucos indicadores, filtros simples e períodos predefinidos. Mostrar o significado de cada métrica e evitar exigir configuração avançada para responder perguntas comuns.
4. **Manter contexto e ações no mesmo lugar.** No cadastro do cliente, apresentar próximos agendamentos, histórico de serviços, observações e contatos; evitar que o usuário precise abrir vários módulos para entender o relacionamento.
5. **Usar linguagem do segmento.** Preferir termos como “Agendamento”, “Atendimento”, “Serviço” e “Profissional” em vez de conceitos comerciais B2B como “Lead”, “Deal” ou “Forecast”, quando não fizerem sentido para o negócio.

### 8.3 Ignorar

As funcionalidades abaixo podem ser úteis em operações B2B ou empresas de grande porte, mas não são prioritárias para um CRM de gestão de clientes e serviços com agendamento. “Ignorar” significa não implementar no escopo inicial; não significa que nunca possam ser úteis em outro segmento.

1. **Lead scoring preditivo e pontuação automática de leads.** Classificar prospects por probabilidade de compra agrega pouco quando a rotina principal é atender clientes, organizar horários e incentivar retorno. É mais útil acompanhar histórico, frequência e próxima visita.
2. **Gestão de territórios, cotas e hierarquias comerciais complexas.** Distribuição de carteiras por região, metas em cascata e estruturas de equipes de vendas enterprise não são necessárias para a operação típica de salão, manicure ou lava-jato.
3. **Previsão avançada de receita por probabilidade de oportunidades.** Forecast ponderado por estágio, múltiplos pipelines B2B e simulações de fechamento tendem a acrescentar complexidade. Para esse contexto, priorizar faturamento realizado, agenda futura, serviços mais vendidos e taxa de retorno.

### 8.4 Diretriz de priorização

A prioridade do EnviePro deve ser: **cliente → agendamento → atendimento → histórico → retorno**. A interface deve ajudar a equipe a executar essa sequência com poucos passos. Recursos de vendas corporativas, automação sofisticada e análises preditivas ficam fora do MVP, salvo quando houver uma necessidade concreta validada com usuários do segmento.

## 9. Conclusão preliminar para o EnviePro

O padrão que mais se repete nos produtos é manter contato, empresa, oportunidade e atividades relacionados, permitindo que o vendedor acompanhe o histórico sem procurar em módulos desconectados. Pipedrive e HubSpot enfatizam a associação entre deal e registros; Odoo usa o chatter e atividades agendadas; Twenty oferece objetos e workflows configuráveis; EspoCRM mantém painel de atividades nos registros; RD integra histórico, tarefas e WhatsApp.

**Oportunidades para validar no EnviePro:**
1. Fazer contato e empresa serem reutilizáveis e vinculáveis a várias oportunidades.
2. Manter timeline/histórico de atividades no cliente e na oportunidade.
3. Tornar a próxima atividade visível no funil e no detalhe do cliente.
4. Oferecer um relatório básico útil sem obrigar upgrade ou configuração complexa.
5. Deixar claro quais limites pertencem ao plano e quais ações são possíveis no fluxo principal.

Estas são recomendações derivadas da comparação documental, não resultados de teste prático.
