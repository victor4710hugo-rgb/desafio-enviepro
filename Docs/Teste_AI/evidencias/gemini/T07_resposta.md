1. Causas Mais Comuns do Erro 401
O erro 401 (Não Autorizado) acontece quando o sistema não reconhece o crachá digital (token) de quem está tentando acessar a página. Isso pode acontecer por problemas no navegador ou no servidor.
No Frontend: Como usamos o sessionStorage, cada aba do navegador vive em seu próprio mundo isolado. Se você abrir uma nova aba, ela não sabe que você já fez login na primeira.
No Backend: Se alguém reiniciar o programa e apagar o banco de dados (crm.db), os números dos usuários mudam e os crachás antigos deixam de funcionar. Alterar a chave secreta do sistema também estraga todos os tokens anteriores.
2. Como Descobrir o Problema (Passo a Passo)
Para achar a causa exata do erro rapidamente, siga estes passos simples:
Abra o Inspetor: Aperte F12 no navegador e vá na aba Network (Rede) para ver qual pedido recebeu a resposta 401.
Olhe o Armazenamento: Vá na aba Application (Aplicação) e clique em Session Storage para ver se o seu token de acesso está guardado lá.
Verifique os Logs: Leia as mensagens pretas no terminal do servidor Go para ver qual dos motivos de segurança barrou a sua entrada.
3. Como Corrigir e Proteger o Sistema
Para evitar que o usuário seja desconectado à toa, precisamos ajustar alguns detalhes no código:
Bloqueio de Carregamento: No frontend, impeça que as páginas façam pedidos ao servidor antes de o sistema terminar de confirmar se o usuário está logado (loading).
Estabilidade do Servidor: Mantenha o arquivo de configuração (.env) e o banco de dados sempre salvos e seguros para não invalidar os acessos válidos.
Mensagens Claras: Melhore os registros do servidor para indicar exatamente qual regra falhou, facilitando a vida de quem programa.
