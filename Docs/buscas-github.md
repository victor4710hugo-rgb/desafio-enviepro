# Registro das 10 buscas realizadas no GitHub

**Data de referência:** 14/12/2026  
**Issue:** [#18 — Garimpo no GitHub](https://github.com/victor4710hugo-rgb/desafio-enviepro/issues/18)

As queries abaixo foram preservadas conforme o registro das pesquisas. Os resultados são uma síntese dos repositórios úteis identificados, não uma lista exaustiva de todos os resultados do GitHub.

## 1. CRMs e aplicações de gestão

**Query exata**

```text
topic:crm stars:>500 pushed:>2025-06-14
```

**Resultados úteis**
- [`twentyhq/twenty`](https://github.com/twentyhq/twenty) — CRM moderno, self-hosted, com interface em TypeScript/React e modelo de dados configurável.
- [`frappe/erpnext`](https://github.com/frappe/erpnext) — ERP amplo com CRM, vendas, projetos, estoque, compras e compromissos; útil como referência de processos integrados.
- [`hcengineering/platform`](https://github.com/hcengineering/platform) — plataforma modular de colaboração e gestão.
- [`monicahq/monica`](https://github.com/monicahq/monica) — gestão de relacionamento e histórico de contatos.
- [`nocobase/nocobase`](https://github.com/nocobase/nocobase) — plataforma extensível de aplicações de negócio.
- [`krayin/laravel-crm`](https://github.com/krayin/laravel-crm) — CRM open source voltado a vendas.

**Utilidade para o EnviePro:** identificar padrões de entidades, relacionamento com clientes, pipeline comercial e modularização.

## 2. CRMs em TypeScript

**Query exata**

```text
CRM in:name,description language:TypeScript stars:>500
```

**Resultados úteis**
- [`trycompai/crm`](https://github.com/trycompai/crm)
- [`idurar/idurar-erp-crm`](https://github.com/idurar/idurar-erp-crm)
- [`melgarafael/DeskcommCRM`](https://github.com/melgarafael/DeskcommCRM)
- [`marmelab/atomic-crm`](https://github.com/marmelab/atomic-crm)
- [`kargulstudio/sales-crm`](https://github.com/kargulstudio/sales-crm)
- [`kevinrivm/vocero-crm`](https://github.com/kevinrivm/vocero-crm)

**Utilidade para o EnviePro:** localizar exemplos próximos da stack frontend TypeScript/React e avaliar componentes e organização de telas. Os resultados precisam ser avaliados individualmente antes de qualquer reaproveitamento.

## 3. CRMs em PHP

**Query exata**

```text
CRM in:name,description language:PHP stars:>500
```

**Resultados úteis**
- [`ChurchCRM/CRM`](https://github.com/ChurchCRM/CRM)
- [`oroinc/crm`](https://github.com/oroinc/crm)
- [`crmeb/CRMEB`](https://github.com/crmeb/CRMEB)
- [`krayin/laravel-crm`](https://github.com/krayin/laravel-crm)
- [`SuiteCRM/SuiteCRM`](https://github.com/SuiteCRM/SuiteCRM)
- [`espocrm/espocrm`](https://github.com/espocrm/espocrm)

**Utilidade para o EnviePro:** comparar módulos CRM completos, fluxos de vendas e organização de funcionalidades. A linguagem diferente não impede estudo funcional, mas reduz a possibilidade de reaproveitar código diretamente na stack Go/Next.js.

## 4. Kanban com React e arrastar/soltar

**Query exata**

```text
kanban react drag drop stars:>500 pushed:>2025-06-14
```

**Resultado útil**
- A pesquisa inicial não retornou resultados relevantes com essa combinação restritiva de termos e filtros.

**Refinamento recomendado**
```text
kanban language:TypeScript stars:>100 pushed:>2025-12-14
```

**Achado aproveitável na investigação:** [`clauderic/dnd-kit`](https://github.com/clauderic/dnd-kit), toolkit de arrastar/soltar para interfaces React. É uma biblioteca de interação, não um quadro Kanban pronto.

**Utilidade para o EnviePro:** implementar movimentação de oportunidades entre etapas do funil sem desenvolver toda a mecânica de drag-and-drop do zero.

## 5. Tabelas e grids React

**Query exata**

```text
react table data grid stars:>1000 pushed:>2025-06-14
```

**Resultados úteis**
- [`ag-grid/ag-grid`](https://github.com/ag-grid/ag-grid) — grid de dados com recursos avançados.
- [`nick-keller/react-datasheet-grid`](https://github.com/nick-keller/react-datasheet-grid) — grade editável com experiência semelhante a planilha.
- [`tabulator-tables/tabulator`](https://github.com/tabulator-tables/tabulator) — tabelas interativas.
- [`glideapps/glide-data-grid`](https://github.com/glideapps/glide-data-grid) — data grid de alto desempenho.
- [`sadmann7/tablecn`](https://github.com/sadmann7/tablecn) — componentes de tabela com shadcn/ui.
- [`handsontable/handsontable`](https://github.com/handsontable/handsontable) — planilha/grid avançado; avaliar condições comerciais da edição utilizada.

**Utilidade para o EnviePro:** ordenar, filtrar, paginar e editar cadastros como clientes e usuários.

## 6. Gráficos e dashboards React

**Query exata**

```text
react charts dashboard stars:>1000 pushed:>2025-06-14
```

**Resultados úteis**
- [`chart-kit/react-native-chart-kit`](https://github.com/indiespirit/react-native-chart-kit) — gráficos para React Native; não é a primeira opção para o frontend web do EnviePro.
- [`TailAdmin/free-react-tailwind-admin-dashboard`](https://github.com/TailAdmin/free-react-tailwind-admin-dashboard) — referência de dashboard React/Tailwind.
- [`chartbrew/chartbrew`](https://github.com/chartbrew/chartbrew) — plataforma de visualização de dados.
- [`perspective-dev/perspective`](https://github.com/finos/perspective) — engine de análise e visualização de dados.
- [`Litlyx/litlyx`](https://github.com/Litlyx/litlyx) — analytics.
- `cirosantilli/china-dictatorship` apareceu nos resultados por correspondência de filtros, mas foi descartado como irrelevante ao objetivo.

**Utilidade para o EnviePro:** identificar bibliotecas e padrões para gráficos de vendas, funil e indicadores operacionais.

## 7. Bibliotecas de e-mail em Go

**Query exata**

```text
email library language:Go stars:>500 pushed:>2025-06-14
```

**Resultados úteis**
- [`AfterShip/email-verifier`](https://github.com/AfterShip/email-verifier) — validação/verificação de endereços; não é um cliente SMTP genérico.
- [`mailgun/mailgun-go`](https://github.com/mailgun/mailgun-go) — SDK para serviço Mailgun.
- [`sendgrid/sendgrid-go`](https://github.com/sendgrid/sendgrid-go) — SDK para serviço SendGrid.
- [`go-pkgz/auth`](https://github.com/go-pkgz/auth) — autenticação, não biblioteca principal de envio de e-mail.
- [`wneessen/go-mail`](https://github.com/wneessen/go-mail) — biblioteca Go para composição e envio SMTP.
- [`nikoksr/notify`](https://github.com/nikoksr/notify) — notificações por diferentes canais.

**Utilidade para o EnviePro:** envio de notificações de cadastro, recuperação de senha e eventos de atendimento.

## 8. Bibliotecas CSV em Go

**Query exata**

```text
CSV library language:Go stars:>500 pushed:>2025-06-14
```

**Resultado útil**
- [`jf-tech/omniparser`](https://github.com/jf-tech/omniparser) apareceu como resultado relacionado, mas não foi confirmado como a melhor biblioteca CSV genérica para o caso.

**Refinamentos recomendados**
```text
gocsv language:Go
```
```text
gocarina/gocsv
```

**Achado para o catálogo:** [`gocarina/gocsv`](https://github.com/gocarina/gocsv), biblioteca para serialização e desserialização CSV em Go.

**Utilidade para o EnviePro:** importar/exportar clientes, oportunidades, vendas e relatórios.

## 9. Bibliotecas de validação em Go

**Query exata**

```text
validation library language:Go stars:>500 pushed:>2025-06-14
```

**Resultados úteis**
- [`AfterShip/email-verifier`](https://github.com/AfterShip/email-verifier) — validação específica de e-mail.
- [`praetorian-inc/titus`](https://github.com/praetorian-inc/titus) — ferramenta de segurança/validação de configuração, não validador genérico de structs.
- [`cohesivestack/valgo`](https://github.com/cohesivestack/valgo) — biblioteca de validação em Go.
- [`pb33f/libopenapi`](https://github.com/pb33f/libopenapi) — parser e ferramentas para OpenAPI, não validador de regras de negócio genéricas.

**Refinamento recomendado**
```text
go-playground/validator
```

**Achado para o catálogo:** [`go-playground/validator`](https://github.com/go-playground/validator), validação de campos e structs em Go.

**Utilidade para o EnviePro:** validar payloads no backend, sem substituir validações de negócio nem regras de autorização.

## 10. Ecossistema React e componentes

**Query exata**

```text
language:TypeScript topic:react stars:>1000 pushed:>2025-06-14
```

**Resultados úteis**
- [`morluto/rea`](https://github.com/morluto/rea) — biblioteca/componentes de interface.
- [`freeCodeCamp/freeCodeCamp`](https://github.com/freeCodeCamp/freeCodeCamp) — plataforma educacional; resultado amplo, pouco específico para reaproveitamento.
- [`shadcn-ui/ui`](https://github.com/shadcn-ui/ui) — componentes acessíveis e customizáveis.
- [`ant-design/ant-design`](https://github.com/ant-design/ant-design) — biblioteca ampla de componentes React.
- [`storybookjs/storybook`](https://github.com/storybookjs/storybook) — desenvolvimento e documentação isolada de componentes.
- [`ChatGPTNextWeb/NextChat`](https://github.com/ChatGPTNextWeb/NextChat) — aplicação Next.js de chat; resultado de ecossistema, não componente de CRM.

**Utilidade para o EnviePro:** identificar componentes prontos, padrões de acessibilidade e ferramentas para padronização visual.

## 11. Integração com WhatsApp em Go (busca complementar)

**Objetivo da busca:** avaliar se o EnviePro pode centralizar conversas do WhatsApp dentro do CRM, incluindo mensagens de texto, imagens, documentos, áudio, vídeos, eventos de entrega/leitura, contatos e chamadas de voz. Esta é uma busca complementar às 10 buscas originais exigidas pela Issue #18; não substitui nem altera o registro anterior.

**Queries pesquisadas**

```text
whatsapp language:Go stars:>50 pushed:>2025-12-14
```

```text
topic:whatsapp-business-api language:Go pushed:>2025-12-14
```

```text
whatsmeow language:Go
```

**Repositórios identificados**

- [`tulir/whatsmeow`](https://github.com/tulir/whatsmeow) — biblioteca Go para o protocolo multi-device do WhatsApp Web. Envia e recebe mensagens privadas e em grupos, texto e mídia; oferece eventos de mensagens, recibos, grupos, presença e sincronização de estado. **Não implementa chamadas (calls)**, conforme o próprio README. Licença MPL-2.0; cerca de 8,1 mil stars na consulta. É uma integração não oficial baseada no protocolo do WhatsApp Web.
- [`piusalfred/whatsapp`](https://github.com/piusalfred/whatsapp) — SDK Go da WhatsApp Business Cloud API. Abrange envio de mensagens, mídia, templates, webhooks, grupos, gerenciamento da conta e recursos de chamadas da Cloud API. Licença MIT; cerca de 114 stars na consulta. O README o identifica como projeto de terceiros, não mantido pela Meta.
- [`wapikit/wapi.go`](https://github.com/wapikit/wapi.go) — SDK Go para WhatsApp Business Platform: mensagens de texto e mídia (incluindo áudio), mensagens interativas, templates, webhooks, mídia e Business Management API. Licença Apache-2.0; cerca de 96 stars na consulta. A documentação consultada descreve recursos de mensagens e gestão; validar separadamente o suporte a chamadas antes de escolhê-lo para esse requisito.
- [`evolution-foundation/evolution-go`](https://github.com/evolution-foundation/evolution-go) — serviço/API REST em Go sobre whatsmeow, com eventos em tempo real via WebSocket, webhooks, AMQP/RabbitMQ e NATS, além de suporte a mídia. Cerca de 1 mil stars na consulta. Pode ser avaliado como serviço separado integrado ao backend por HTTP; confirmar licença, recursos exatos, maturidade e manutenção antes de qualquer adoção.

**Descoberta importante sobre chamadas**

A documentação oficial da [WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/) informa que a Cloud API contempla envio/recebimento de mensagens e chamadas do WhatsApp. Isso não significa acesso irrestrito a todos os recursos do aplicativo pessoal: a Calling API é um recurso empresarial sujeito a elegibilidade, consentimento/permissões do usuário, configuração por número e disponibilidade regional. É necessário validar também o suporte específico a áudio, vídeo e chamadas iniciadas pela empresa na documentação vigente da Meta.

A biblioteca `whatsmeow`, apesar de ser a opção Go mais conhecida entre as encontradas para WhatsApp Web, declara expressamente que chamadas não estão implementadas. Portanto, ela não atende sozinha ao requisito de mensagens **e** ligações.

**O que isso significa para o EnviePro**

A ideia de “ter todas as funcionalidades do WhatsApp dentro do sistema” deve ser tratada como uma integração de atendimento/comunicação, não como uma cópia integral do aplicativo. Uma primeira versão realista pode centralizar conversas, mensagens recebidas e enviadas, áudio/mídia, anexos, histórico por cliente, status de entrega/leitura, templates, notificações e registro de chamadas suportadas pela API empresarial. Recursos como chamadas de voz dependem da API oficial e de suas regras; chamadas de vídeo, sincronização completa de conta pessoal e outros recursos do aplicativo não devem ser prometidos sem comprovação técnica.

**Direção recomendada para estudo:** priorizar a API oficial WhatsApp Business Cloud API para um produto comercial, usando um SDK Go como `piusalfred/whatsapp` ou `wapi.go` após validar cobertura, licença, versão da Graph API e manutenção. Avaliar `whatsmeow`/Evolution Go apenas como alternativa técnica não oficial, com análise de risco de mudanças no protocolo, bloqueios, estabilidade e termos aplicáveis. Não armazenar tokens/sessões em texto puro; proteger webhooks, validar assinaturas, controlar acesso por usuário/empresa e registrar consentimentos.

**Utilidade para o EnviePro:** transformar o cadastro de clientes em uma caixa de entrada integrada ao CRM, vinculando conversas e mídias ao histórico do cliente e às oportunidades, sem depender de alternar entre o CRM e o WhatsApp.

---

## Conclusão das buscas

As pesquisas identificaram opções reutilizáveis em quatro áreas prioritárias:

1. **Interface:** shadcn/ui, dnd-kit, TanStack Table e Recharts.
2. **Backend Go:** go-mail, gocsv e go-playground/validator.
3. **Agenda e operação:** Cal.diy e FullCalendar.
4. **Infraestrutura:** NATS para comunicação assíncrona entre serviços, caso a arquitetura futura exija esse nível de integração.
5. **Comunicação com clientes:** WhatsApp Business Cloud API e SDKs Go para centralizar mensagens, mídia, templates, webhooks e, quando elegível, chamadas de voz.

A busca exploratória não equivale a uma auditoria de segurança, compatibilidade ou licença de cada dependência. A decisão de incorporar qualquer pacote exige leitura da licença da versão exata, avaliação de manutenção, dependências transitivas e testes no projeto.
