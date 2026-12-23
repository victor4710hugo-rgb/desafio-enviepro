1. Concorrência e Conexão Única
A ponte de uma pista só: Usar SetMaxOpenConns(1) é como ter uma ponte de uma única pista. Apenas um carro (requisição) pode passar por vez, o que evita batidas, mas deixa o trânsito lento se muita gente tentar passar junta.
Modo de espera: Ativar o modo de arquivo especial (WAL) e um tempo de espera (busy timeout) ajuda os carros a esperarem educadamente na fila sem dar erro no sistema.
2. Regras de Dados e Chaves
A regra de ouro: O banco de dados precisa de um comando especial (PRAGMA foreign_keys = ON) para lembrar que não devemos apagar um cliente que ainda tem vendas registradas.
Cuidado com o dinheiro: Guardar valores em dinheiro com números quebrados comuns (REAL) pode causar pequenos erros de conta devido à forma como o computador lê decimais. É melhor guardar os valores em centavos usando números inteiros.
3. Índices de Busca
O índice do livro: Imagine procurar uma palavra em um livro de mil páginas sem sumário. Criar índices em colunas importantes (como o e-mail do usuário) funciona como um índice no final do livro, achando a informação na hora.
Sem esses índices, o computador precisa ler a tabela inteira toda vez que alguém faz uma busca, deixando o sistema cansado.
4. Atualizações Seguras (Migrations)
Reformando a casa: Mudar a estrutura das tabelas manualmente é como trocar o piso da sala com a família morando dentro. Pode dar errado e quebrar as coisas.
Número de versão: Usar um controle de versão ajuda o sistema a saber exatamente qual é a "planta da casa" atual, atualizando tudo passo a passo sem perder os dados salvos.
