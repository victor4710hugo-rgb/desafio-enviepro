# Catálogo de projetos Open Source para o EnviePro

**Data de avaliação:** 14/12/2026  
**Repositório do projeto:** [desafio-enviepro](https://github.com/victor4710hugo-rgb/desafio-enviepro)  
**Issue:** [#18 — Garimpo no GitHub](https://github.com/victor4710hugo-rgb/desafio-enviepro/issues/18)

> Stars e datas de commit são fotografias da pesquisa e podem mudar. As notas representam aderência técnica ao EnviePro, não uma classificação universal da qualidade do projeto. O campo de uso comercial é uma leitura preliminar da licença; não substitui análise jurídica da versão e dos componentes efetivamente utilizados.

## Critérios de avaliação

- **5:** aderência muito alta e possibilidade clara de reaproveitamento técnico.
- **4:** aderência alta, com integração relativamente direta.
- **3:** referência útil, mas exige adaptação significativa.
- **2:** utilidade pontual ou dependência de outra arquitetura.
- **1:** baixa aderência ao escopo atual.

## 1. CRMs completos

### 1.1 Twenty

- **Repositório:** [https://github.com/twentyhq/twenty](https://github.com/twentyhq/twenty)
- **Stars:** aproximadamente 62.215.
- **Último commit observado:** 13/12/2026.
- **Licença:** AGPL-3.0, com exceções e pacotes específicos MIT/comerciais descritos no arquivo de licença.
- **Uso comercial:** permitido pela AGPL, mas uso em rede de versão modificada pode exigir disponibilização do código-fonte correspondente. Existem arquivos Enterprise sob licença comercial. Não copiar partes sem mapear o licenciamento por diretório/pacote.
- **O que reaproveitar:** padrões de CRM, organização de contatos e empresas, pipeline, atividades, arquitetura de interface e experiência de usuário.
- **Nota EnviePro:** **5/5** — referência forte para CRM moderno e modular.
- **Decisão:** estudar funcionalidades e arquitetura; não incorporar código do núcleo AGPL ao produto proprietário sem análise de compatibilidade.
- **Fontes:** [repositório](https://github.com/twentyhq/twenty) · [licença detalhada](https://github.com/twentyhq/twenty/blob/main/LICENSE) · [metadados](https://appsgit.com/apps/twenty)

### 1.2 EspoCRM

- **Repositório:** [https://github.com/espocrm/espocrm](https://github.com/espocrm/espocrm)
- **Stars:** aproximadamente 3.724.
- **Último commit observado:** 12/12/2026.
- **Licença:** AGPL-3.0.
- **Uso comercial:** permitido sob os termos da AGPL; distribuição ou disponibilização em rede de versões modificadas pode gerar obrigações de oferta do código-fonte correspondente. Avaliar módulos/extensões separadamente.
- **O que reaproveitar:** estrutura de entidades CRM, relacionamentos, telas de cadastro, histórico de interações e organização de módulos.
- **Nota EnviePro:** **4/5** — CRM maduro, útil para comparar modelagem e processos.
- **Decisão:** referência funcional; evitar copiar código AGPL sem avaliação jurídica.
- **Fontes:** [repositório](https://github.com/espocrm/espocrm) · [organização e atividade](https://github.com/espocrm)

### 1.3 Frappe CRM

- **Repositório:** [https://github.com/frappe/crm](https://github.com/frappe/crm)
- **Stars:** aproximadamente 4.123.
- **Último commit observado:** 12/12/2026.
- **Licença:** AGPL-3.0.
- **Uso comercial:** permitido sob os termos da AGPL, com obrigações de copyleft aplicáveis a versões modificadas disponibilizadas em rede. Não confundir com licença permissiva.
- **O que reaproveitar:** gestão de leads e oportunidades, atividades, comunicação comercial, filtros e fluxo de vendas.
- **Nota EnviePro:** **5/5** — referência especialmente relevante para CRM de vendas e relacionamento.
- **Decisão:** estudar processos e experiência; não transportar código AGPL ao EnviePro sem análise de licenciamento.
- **Fontes:** [repositório](https://github.com/frappe/crm) · [licença e metadados](https://www.frappemarketplace.com/marketplace/frappe-crm-frappe)

## 2. Componentes de interface

### 2.1 dnd-kit — interação drag-and-drop

- **Repositório:** [https://github.com/clauderic/dnd-kit](https://github.com/clauderic/dnd-kit)
- **Stars:** aproximadamente 17.900.
- **Último commit observado:** 12/12/2026.
- **Licença:** MIT.
- **Uso comercial:** permitido; preservar avisos de copyright e licença.
- **O que reaproveitar:** sensores, sortable, acessibilidade por teclado e mecanismos para mover cards entre colunas do funil.
- **Nota EnviePro:** **5/5** — aderente à interface de Kanban do CRM.
- **Decisão:** candidato para o quadro de oportunidades, após teste de compatibilidade com a versão React/Next.js do projeto.
- **Fontes:** [repositório](https://github.com/clauderic/dnd-kit) · [licença](https://github.com/clauderic/dnd-kit/blob/main/LICENSE)

### 2.2 TanStack Table — tabelas e grids

- **Repositório:** [https://github.com/TanStack/table](https://github.com/TanStack/table)
- **Stars:** aproximadamente 28.800.
- **Último commit observado:** atividade recente em 2026; confirmar o dia exato no histórico do repositório antes do fechamento documental.
- **Licença:** MIT.
- **Uso comercial:** permitido; preservar avisos de licença.
- **O que reaproveitar:** ordenação, filtros, paginação, seleção de linhas, colunas configuráveis e renderização headless.
- **Nota EnviePro:** **5/5** — atende diretamente às tabelas de clientes, usuários e vendas.
- **Decisão:** candidato forte para padronizar grids, sem obrigar o projeto a adotar um visual pronto.
- **Fontes:** [repositório](https://github.com/TanStack/table)

### 2.3 Recharts — gráficos

- **Repositório:** [https://github.com/recharts/recharts](https://github.com/recharts/recharts)
- **Stars:** aproximadamente 27.900.
- **Último commit observado:** 16/11/2026.
- **Licença:** MIT.
- **Uso comercial:** permitido; preservar avisos de licença.
- **O que reaproveitar:** gráficos de barras, linhas e áreas para vendas, ticket médio, evolução mensal e indicadores.
- **Nota EnviePro:** **5/5** — integração natural com React para dashboards.
- **Decisão:** candidato para evolução dos indicadores visuais.
- **Fontes:** [repositório](https://github.com/recharts/recharts) · [atividade da organização](https://github.com/recharts)

## 3. Bibliotecas Go

### 3.1 go-mail — envio de e-mail

- **Repositório:** [https://github.com/wneessen/go-mail](https://github.com/wneessen/go-mail)
- **Stars:** aproximadamente 1.515.
- **Último commit observado:** 23/11/2026.
- **Licença:** MIT.
- **Uso comercial:** permitido; preservar avisos de licença.
- **O que reaproveitar:** composição e envio SMTP, endereços, anexos e mensagens de notificação.
- **Nota EnviePro:** **4/5** — útil para notificações e recuperação de acesso; requer configuração segura de SMTP.
- **Decisão:** candidato para camada de notificações por e-mail.
- **Fontes:** [repositório](https://github.com/wneessen/go-mail) · [metadados](https://githot.net/projects/wneessen/go-mail)

### 3.2 gocsv — importação e exportação CSV

- **Repositório:** [https://github.com/gocarina/gocsv](https://github.com/gocarina/gocsv)
- **Stars:** aproximadamente 2.200.
- **Último commit observado:** o resultado consultado confirmou atividade/histórico, mas não exibiu o dia exato; **[VALIDAR LOCALMENTE no GitHub]**.
- **Licença:** MIT (confirmar no arquivo LICENSE da versão que for adotada).
- **Uso comercial:** permitido sob MIT; preservar avisos.
- **O que reaproveitar:** serialização e desserialização CSV para importação/exportação de clientes, oportunidades e vendas.
- **Nota EnviePro:** **4/5** — resolve uma necessidade prática de troca de dados.
- **Decisão:** candidato, condicionado à confirmação de manutenção, versão e licença no commit escolhido.
- **Fontes:** [repositório](https://github.com/gocarina/gocsv)

### 3.3 go-playground/validator — validação de dados

- **Repositório:** [https://github.com/go-playground/validator](https://github.com/go-playground/validator)
- **Stars:** aproximadamente 20.200.
- **Último commit observado:** novembro de 2026.
- **Licença:** MIT.
- **Uso comercial:** permitido; preservar avisos de licença.
- **O que reaproveitar:** validação declarativa de structs e campos, validações cruzadas e mensagens de erro.
- **Nota EnviePro:** **5/5** — útil para validar DTOs e payloads no backend Go.
- **Decisão:** candidato para padronizar validações de entrada. Não substitui regras de negócio nem autorização RBAC.
- **Fontes:** [repositório](https://github.com/go-playground/validator) · [licença](https://github.com/go-playground/validator)

## 4. Outras categorias relevantes para gestão de serviços

### 4.1 Cal.diy — sistema de agendamento

- **Repositório:** [https://github.com/calcom/cal.diy](https://github.com/calcom/cal.diy)
- **Stars:** aproximadamente 50.800.
- **Último commit observado:** 13/11/2026.
- **Licença:** MIT.
- **Uso comercial:** permitido sob MIT; conferir os avisos e a licença de cada dependência incluída.
- **O que reaproveitar:** fluxo de agendamento, disponibilidade, páginas de reserva, tipos de evento e integração com calendários.
- **Nota EnviePro:** **5/5** — referência para agendamento de serviços com profissionais e recursos.
- **Decisão:** estudar como referência e possível fonte de padrões; avaliar se a complexidade é proporcional ao MVP.
- **Atenção:** a edição comunitária foi relançada como Cal.diy sob MIT. O antigo repositório `cal.com` passou por mudança de licenciamento e contém partes AGPL e comerciais; não assumir que todo o código antigo é MIT.
- **Fontes:** [Cal.diy](https://github.com/calcom/cal.diy) · [anúncio de mudança de licença](https://website.cal.dev/blog/calcom-v6-4) · [organização](https://github.com/calcom)

### 4.2 FullCalendar — calendário de interface

- **Repositório:** [https://github.com/fullcalendar/fullcalendar](https://github.com/fullcalendar/fullcalendar)
- **Stars:** aproximadamente 20.800.
- **Último commit observado:** 12/11/2026.
- **Licença:** MIT para o núcleo; recursos premium podem ter licenciamento comercial separado.
- **Uso comercial:** permitido para o núcleo MIT, respeitando a licença; verificar cada plugin/recurso premium antes de uso.
- **O que reaproveitar:** visualizações mensal, semanal e diária, eventos, interação drag-and-drop e navegação de agenda.
- **Nota EnviePro:** **5/5** — componente diretamente relacionado à futura agenda operacional.
- **Decisão:** candidato para interface de calendário, após delimitar quais funcionalidades pertencem ao núcleo MIT.
- **Fontes:** [repositório](https://github.com/fullcalendar/fullcalendar)

### 4.3 NATS Server — mensageria e eventos

- **Repositório:** [https://github.com/nats-io/nats-server](https://github.com/nats-io/nats-server)
- **Stars:** aproximadamente 21.400.
- **Último commit observado:** 13/12/2026.
- **Licença:** Apache-2.0.
- **Uso comercial:** permitido; observar avisos, atribuição e condições da Apache-2.0.
- **O que reaproveitar:** arquitetura de mensagens/eventos para desacoplar notificações, integrações e tarefas assíncronas em uma futura evolução distribuída.
- **Nota EnviePro:** **3/5** — tecnicamente relevante, mas provavelmente excessivo para o MVP atual.
- **Decisão:** manter no radar; não introduzir infraestrutura de mensageria enquanto o backend monolítico atender ao escopo.
- **Fontes:** [repositório](https://github.com/nats-io/nats-server) · [licença](https://github.com/nats-io/nats-server)

## 5. Repositório adicional estudado: ERPNext

### 5.1 ERPNext — ERP com CRM, agenda e operação

- **Repositório:** [https://github.com/frappe/erpnext](https://github.com/frappe/erpnext)
- **Stars:** aproximadamente 42.127.
- **Último commit observado:** 13/12/2026.
- **Licença:** GPL-3.0.
- **Uso comercial:** permitido pela GPL-3.0, mas a distribuição de versões modificadas/derivadas pode impor disponibilização do código correspondente sob os termos da licença. Não incorporar código ao EnviePro proprietário sem análise jurídica.
- **O que estudar:** organização dos módulos de CRM, vendas, projetos, estoque, compras, suporte e compromissos; relação entre clientes, atividades, profissionais e operação.
- **Nota EnviePro:** **5/5 como referência funcional**, não como dependência para incorporação.
- **Decisão:** escolhido para clone e execução local por sua amplitude funcional e pela possibilidade de observar fluxos integrados.
- **Observação:** ERPNext é um ERP completo, não apenas um CRM. O módulo CRM tradicional do ERPNext tem histórico de descontinuação planejada em favor do Frappe CRM separado; por isso, estudar o ERPNext como referência de agenda/operação e o Frappe CRM como referência de CRM.
- **Fontes:** [repositório](https://github.com/frappe/erpnext) · [licença e metadados](https://www.frappemarketplace.com/marketplace/erpnext-frappe) · [documentação de Appointment](https://docs.frappe.io/erpnext/user/manual/en/appointment)

## 6. Repositórios descartados ou não selecionados por licença

### 6.1 ERPNext — não incorporar código ao EnviePro nesta etapa

O ERPNext é licenciado sob GPL-3.0. A licença **não proíbe uso comercial** nem impede clonar, executar e estudar o software. O motivo para não incorporar seu código ao EnviePro é estratégico: a distribuição de obra derivada pode exigir disponibilização do código correspondente sob GPL. Como o EnviePro não pretende adotar esse modelo de licenciamento neste momento, o ERPNext será usado apenas como referência funcional/arquitetural.

### 6.2 Frappe CRM, EspoCRM e núcleo do Twenty — referências, não dependências

Os projetos possuem AGPL-3.0 no núcleo. A AGPL permite uso comercial, mas acrescenta obrigações relacionadas à disponibilização de código-fonte de versões modificadas usadas por rede. O Twenty possui exceções e pacotes sob outras licenças; é necessário verificar arquivo/pacote específico. Para evitar contaminação de licenciamento e obrigações incompatíveis com a estratégia do produto, não copiar código do núcleo desses projetos sem análise jurídica.

### 6.3 Cal.com legado — atenção à mudança de licença

A edição comunitária foi relançada como Cal.diy sob MIT. O antigo repositório Cal.com tem histórico de mudança de licença, código AGPL e diretórios Enterprise comerciais. Não assumir que todos os diretórios ou versões históricas têm a mesma licença.

## 7. Síntese e recomendações

| Necessidade | Projeto de referência | Licença | Nota |
|---|---|---:|---:|
| Drag-and-drop para Kanban | dnd-kit | MIT | 5 |
| Tabelas e grids | TanStack Table | MIT | 5 |
| Gráficos de dashboard | Recharts | MIT | 5 |
| E-mail no backend Go | go-mail | MIT | 4 |
| CSV no backend Go | gocsv | MIT* | 4 |
| Validação no backend Go | go-playground/validator | MIT | 5 |
| Agendamento de serviços | Cal.diy | MIT | 5 |
| Calendário visual | FullCalendar | MIT (núcleo) | 5 |
| Eventos assíncronos | NATS Server | Apache-2.0 | 3 |

\* Confirmar licença no arquivo LICENSE do commit efetivamente selecionado.

**Diretriz de arquitetura:** o EnviePro deve concluir primeiro o desafio de logística. A visão futura é uma plataforma modular para prestadores de serviços diversos, com núcleo comum de clientes, catálogo de serviços, agenda, recursos/profissionais, execução operacional, financeiro e relacionamento. Os projetos acima devem orientar decisões e evitar reinventar componentes, sem ampliar o escopo imediato.
