1. Quem Pode Fazer O quê?
Admin: É o "chefe" do sistema. Ele pode gerenciar usuários, cadastrar, alterar e apagar clientes, vendas e relatórios sem restrições.
Vendedor: É quem atende os clientes no dia a dia. Ele pode cadastrar e atualizar dados de clientes e vendas, mas não mexe nos usuários do sistema.
Consulta: É um papel apenas de leitura. Ele serve para ver os relatórios e dados na tela, mas não pode alterar ou apagar nada.
2. Riscos e Falhas de Segurança
Portas abertas na API: Algumas rotas de clientes no backend deixam qualquer usuário logado alterar dados, esquecendo de verificar se ele é um vendedor ou admin. Isso significa que alguém com o papel de "consulta" poderia usar um programa externo para apagar clientes.
O perigo do último chefe: Se o sistema permitir que o único administrador ativo seja apagado ou rebaixado, a empresa perde o controle total do programa.
Falta de divisão de carteiras: Atualmente, qualquer vendedor pode ver e alterar os clientes de todos os outros vendedores, sem restrição de quem é o dono de cada atendimento.
3. A Diferença entre Tela e Servidor
O papel de "consulta" existe no banco de dados, mas o site (frontend) ainda não o conhece. Quando o sistema tenta checar as permissões na tela, ele se confunde.
Esconder um botão na tela não protege o sistema. Se o servidor não bloquear a ação, qualquer pessoa mal intencionada consegue burlar a tela e enviar comandos direto para o sistema.
4. Como Corrigir e Testar a Segurança
Travas nas rotas: Adicionar a regra de verificação (RequireRole) em todas as rotas sensíveis do backend, garantindo que ninguém acesse o que não deve.
Proteção do Admin: Criar uma regra que impede apagar ou rebaixar o último administrador cadastrado.
Testes automáticos: Escrever códigos de teste que tentam invadir o sistema de propósito para garantir que o servidor devolve o erro correto (401 ou 403) quando alguém tenta fazer algo proibido.
