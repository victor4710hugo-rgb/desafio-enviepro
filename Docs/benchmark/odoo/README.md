# Odoo CRM

**Tipo de análise:** pesquisa documental; não houve execução autenticada.

## Como o fluxo funciona
### Cadastrar contato
Abra o app Contatos ou crie o parceiro a partir do campo Organização/Contato no lead/oportunidade. Cadastre nome, e-mail, telefone e empresa. Odoo usa parceiros/contatos compartilhados entre os aplicativos, então o mesmo registro pode ser usado em CRM, Vendas e outros módulos.

### Criar oportunidade
Abra CRM > Vendas > Meu Pipeline e clique Novo para criar um cartão de oportunidade. Informe Organização/Contato, nome da oportunidade, e-mail/telefone se necessário e Receita Esperada (valor estimado). A documentação oficial descreve a criação manual diretamente no pipeline.

### Mover no funil
Na visualização Kanban, mova o cartão para a coluna/etapa desejada. O pipeline organiza oportunidades por estágio; relatórios de pipeline e previsão usam os dados e etapas. Odoo também permite gerir etapas/equipes conforme permissões/configuração.

### Registrar atividade
Abra o cartão da oportunidade e clique Atividade/Agendar atividade no chatter. Selecione tipo, resumo, data limite e responsável; clique Agendar. Pode-se iniciar um Plano de Atividades, que cria uma sequência de tarefas com prazos calculados a partir da data do plano.

### Ver relatório
No app CRM, abra Relatórios/Reporting e use Pipeline Analysis, Expected Revenue ou Forecast. A documentação oficial lista análise de pipeline, receita esperada e previsão. Os menus e relatórios disponíveis podem depender de versão, módulos instalados e permissões.

## Observações comparativas
Diferencial é a integração do CRM ao ERP e o uso de parceiros/contatos compartilhados. A oportunidade pode alimentar previsão de receita e relatórios. O custo de flexibilidade é maior necessidade de configuração: módulos, permissões, etapas, atividades e integrações precisam ser ajustados ao processo da empresa.

## Plano / acesso
Odoo oferece modelo One App Free sob determinadas condições, além de planos Standard/Custom. Não assumir que todos os apps de ERP estão incluídos gratuitamente; verificar condições atuais em https://www.odoo.com/pricing.

## Fontes consultadas
- [Documentação CRM Odoo 20](https://www.odoo.com/documentation/20.0/applications/sales/crm.html)
- [Criar leads e oportunidades manualmente](https://www.odoo.com/documentation/18.0/applications/sales/crm/acquire_leads/email_manual.html)
- [Atividades e planos de atividades (pt-BR)](https://www.odoo.com/documentation/19.0/pt_BR/applications/sales/crm/optimize/utilize_activities.html)
- [Atividades gerais e Kanban](https://www.odoo.com/documentation/18.0/applications/essentials/activities.html)
- [Reviews comparativas Capterra](https://www.capterra.com/compare/135618-152373/Odoo-vs-HubSpot-CRM)

## Evidência visual
A documentação oficial inclui imagens de criação de oportunidade e janela de Agendar Atividade: https://www.odoo.com/documentation/18.0/applications/sales/crm/acquire_leads/email_manual.html ; https://www.odoo.com/documentation/19.0/pt_BR/applications/sales/crm/optimize/utilize_activities.html. Abrir as páginas para ver as imagens incorporadas.

## Status das cinco etapas
- [x] Fluxo descrito com base em fontes públicas.
- [ ] Teste prático em conta própria.
- [ ] Prints próprios das cinco etapas.

## O que impressiona
Preencher/validar após teste prático; ver observações documentais acima.

## O que irrita
Não atribuir irritações sem teste ou review específico. Ver limitações documentadas e reviews citadas acima.
