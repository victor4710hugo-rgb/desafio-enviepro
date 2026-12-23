1. Organização de Camadas
Para deixar o código limpo e fácil de manter, dividimos o sistema em três partes principais:
Handler: Cuida da internet, recebendo os pedidos da página web e devolvendo as respostas.
Service: Cuida das regras do programa, como verificar se um cliente existe antes de salvar algo.
Repository: Cuida exclusivamente de conversar com o banco de dados SQLite.
Essa separação evita que tudo fique misturado em um único arquivo gigante, facilitando os testes automáticos.
2. Transações e o Caso de Uso
Quando alguém registra uma nova interação (como uma ligação ou reunião), precisamos fazer duas alterações no banco ao mesmo tempo: salvar a interação e atualizar a data do último contato do cliente.
Usamos uma transação para garantir que essas duas ações aconteçam juntas.
Se qualquer erro acontecer no meio do caminho, a transação desfaz tudo (Rollback), evitando dados incompletos.
O uso de context.Context garante que pedidos cancelados parem de gastar recursos do servidor imediatamente.
3. Tratamento de Erros
Em vez de mostrar erros feios do banco de dados para quem está usando o sistema, usamos erros sentinela (etiquetas de erro padronizadas).
O serviço retorna erros simples como "cliente não encontrado" ou "dados inválidos".
Uma função centralizada traduz esses erros em códigos HTTP corretos, como 404 ou 400.
Isso impede que informações internas do banco de dados vazem para o navegador.
4. Observabilidade e Banco de Dados
Ativamos a regra de chaves estrangeiras no SQLite (PRAGMA foreign_keys = ON) para impedir que interações sejam salvas para clientes que não existem.
Nos logs do servidor, usamos um código de rastreio (request_id) para seguir cada pedido do início ao fim.
Dados sensíveis, como e-mails e senhas, nunca aparecem nos registros de log por motivos de segurança.
