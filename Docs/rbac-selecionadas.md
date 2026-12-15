# Três bibliotecas selecionadas para o Desafio RBAC — Issue #4

**Issue de referência:** [#4 — RBAC: controle de acesso por papel (admin / vendedor)](https://github.com/victor4710hugo-rgb/desafio-enviepro/issues/4)  
**Data da avaliação:** 14/12/2026

## Decisão

As três bibliotecas selecionadas são:

1. **shadcn/ui** — componentes de interface.
2. **React Hook Form** — gerenciamento de formulários.
3. **Zod** — validação de dados no frontend.

As três possuem licença MIT e atividade/commit dentro dos 12 meses anteriores à data de avaliação (14/12/2026).

> Estas bibliotecas apoiam a implementação da interface e dos formulários de administração de usuários. Elas **não implementam autorização RBAC no backend**. A fonte de verdade das permissões continua sendo o backend Go, com middleware, validação de JWT e verificação do papel do usuário em cada rota protegida.

## 1. shadcn/ui

- **Repositório:** [https://github.com/shadcn-ui/ui](https://github.com/shadcn-ui/ui)
- **Stars observadas:** aproximadamente 130.500.
- **Último commit/atividade observada:** 10/12/2026.
- **Licença:** MIT.
- **Uso comercial:** permitido; preservar avisos de copyright e licença.
- **Aplicação na Issue #4:**
  - Dialog/AlertDialog para confirmação de exclusão de usuário.
  - Form controls, Select e componentes de formulário para papel/perfil.
  - Table para listagem de usuários, se compatível com a arquitetura de tabela escolhida.
  - Toast/feedback para sucesso e falha de operações.
  - Componentes acessíveis e customizáveis alinhados ao design system existente.
- **Justificativa:** reduz o esforço de construção de componentes visuais e permite manter controle sobre o CSS/tema do EnviePro.
- **Cuidado:** shadcn/ui não é um pacote de componentes fechado tradicional; os componentes são adicionados ao projeto e passam a ser código mantido pelo próprio projeto.

## 2. React Hook Form

- **Repositório:** [https://github.com/react-hook-form/react-hook-form](https://github.com/react-hook-form/react-hook-form)
- **Stars observadas:** aproximadamente 44.900.
- **Último commit/atividade observada:** novembro de 2026.
- **Licença:** MIT.
- **Uso comercial:** permitido; preservar avisos de copyright e licença.
- **Aplicação na Issue #4:**
  - Formulário de criação de usuário.
  - Formulário de edição de nome/e-mail.
  - Controle de campos de senha e confirmação, quando aplicável.
  - Estado de envio, erros por campo e prevenção de submissões duplicadas.
- **Justificativa:** oferece gerenciamento eficiente de formulários React, reduzindo estado manual e renderizações desnecessárias.
- **Cuidado:** não enviar credenciais para logs; tratar erros do servidor sem expor detalhes internos.

## 3. Zod

- **Repositório:** [https://github.com/colinhacks/zod](https://github.com/colinhacks/zod)
- **Stars observadas:** aproximadamente 44.500.
- **Último commit/atividade observada:** novembro de 2026.
- **Licença:** MIT.
- **Uso comercial:** permitido; preservar avisos de copyright e licença.
- **Aplicação na Issue #4:**
  - Validar formato de e-mail.
  - Validar campos obrigatórios.
  - Restringir valores de papel aceitos na interface (`admin` e `vendedor`).
  - Validar regras de senha no formulário, conforme os requisitos reais do backend.
  - Integrar schemas com React Hook Form por resolver.
- **Justificativa:** validação declarativa com inferência de tipos TypeScript, reduzindo divergências entre os dados do formulário e os tipos esperados pelo frontend.
- **Cuidado:** a validação no frontend melhora a experiência, mas o backend Go deve repetir as validações relevantes e rejeitar qualquer papel não autorizado.

## 4. Como as três peças se complementam

```text
shadcn/ui
  └── Componentes visuais: tabela, diálogos, campos, botões e feedback

React Hook Form
  └── Estado e submissão dos formulários de usuário

Zod
  └── Schema e validação dos dados antes do envio

Frontend Next.js
  └── Envia requisição autenticada com Bearer token

Backend Go
  ├── Valida JWT e assinatura
  ├── Identifica usuário e papel
  ├── Aplica middleware RequireRole
  ├── Valida novamente os dados
  └── Autoriza ou nega a operação
```

## 5. Limites de segurança — o que essas bibliotecas NÃO fazem

- Não armazenam nem protegem segredos JWT.
- Não substituem autenticação.
- Não autorizam operações no servidor.
- Não impedem que um usuário altere manualmente o payload HTTP.
- Não substituem `RequireRole(PapelAdmin)` nas rotas administrativas.
- Não substituem validação de entrada no backend Go.
- Não devem ser tratadas como barreira de segurança quando o servidor não valida a operação.

O frontend pode ocultar botões de administração para usuários `vendedor`, mas a API deve negar a operação mesmo se a requisição for enviada manualmente.

## 6. Critério dos últimos 12 meses

Janela considerada: **14/12/2025 a 14/12/2026**.

| Biblioteca | Licença | Evidência de atividade observada | Dentro da janela? |
|---|---|---|---|
| shadcn/ui | MIT | atividade/commit em 10/12/2026 | Sim |
| React Hook Form | MIT | commits/releases em novembro de 2026 | Sim |
| Zod | MIT | commits em novembro de 2026; release v4.6.7 em outubro de 2026 | Sim |

## 7. Fontes

- [shadcn/ui — repositório e licença](https://github.com/shadcn-ui/ui)
- [shadcn/ui — releases](https://github.com/shadcn-ui/ui/releases)
- [React Hook Form — repositório](https://github.com/react-hook-form/react-hook-form)
- [Zod — repositório](https://github.com/colinhacks/zod)
- [Zod — licença MIT](https://github.com/colinhacks/zod/blob/main/LICENSE)
- [Zod — releases](https://github.com/colinhacks/zod/releases)

## 8. Conclusão

A seleção é adequada para a camada frontend do gerenciamento de usuários do RBAC: shadcn/ui padroniza a interface, React Hook Form gerencia os formulários e Zod valida os dados antes do envio. A segurança efetiva permanece no backend Go, que deve validar JWT, identificar o usuário autenticado e aplicar autorização por papel em todas as rotas administrativas.
