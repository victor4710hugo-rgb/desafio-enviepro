1. Server vs Client Components
O App Router do Next.js separa o código em duas partes: o servidor e o navegador. Como o sessionStorage só existe no navegador, o servidor não consegue ler o token JWT durante a renderização inicial (SSR).
Por isso, usamos um arquivo page.tsx simples no servidor e um arquivo com "use client" para toda a lógica da tela.
Isso evita erros de carregamento e impede que telas protegidas apareçam antes de o sistema confirmar quem está logado.
2. Gerenciamento de Estado e Dados
Para buscar dados sem travar a tela, usamos ganchos personalizados (custom hooks) em conjunto com o AbortController. Ele cancela pedidos antigos se o usuário trocar de página rapidamente.
O TypeScript usa validações de tipo (type guards) para garantir que os dados recebidos do servidor correspondem exatamente ao esperado.
Após salvar ou atualizar um cliente, a lista de dados é atualizada de forma automática na tela.
3. Integração com apiFetch e AuthProvider
Para corrigir a divergência do papel "consulta", precisamos atualizar a regra isAuthUser para aceitar "admin" | "vendedor" | "consulta".
Quando o servidor retorna um erro 401 (não autorizado), o sistema limpa os dados e redireciona o usuário para a página de login.
Se o erro for 403 (proibido), a aplicação exibe um aviso na tela sem deslogar o usuário.
4. Acessibilidade e Formulários
Os formulários de cadastro possuem validações simples antes de enviar os dados para o servidor, evitando erros básicos.
O botão de envio é desativado temporariamente durante o salvamento para evitar cliques duplos acidentais.
Campos opcionais, como telefones e datas de último contato, são tratados com cuidado para não quebrar o sistema se estiverem vazios.
