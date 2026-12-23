1. Injeção de Código no Banco (SQL Injection)
Severidade: Média (baixa hoje, mas alta em futuras modificações).
Explicação: O sistema usa interrogações (?) nas consultas, o que funciona como uma cerca que impede comandos maliciosos de se misturarem com os dados. Se alguém tentar digitar códigos estranhos no campo de busca, o banco de dados lê tudo apenas como um texto comum.
Mitigação: Nunca junte textos diretamente para formar comandos SQL e sempre revise buscas complexas para manter o uso de parâmetros seguros.
2. Vazamento de Segredos e Dados Sensíveis
Severidade: Alta.
Explicação: Arquivos de configuração e chaves secretas nunca devem ser publicados na internet por engano. Se a chave principal do sistema ou senhas criptografadas vazarem, invasores podem criar crachás falsos e entrar no CRM.
Mitigação: Use etiquetas especiais (como json:"-") para esconder dados confidenciais nas respostas e mantenha o arquivo .env fora do controle de código público.
3. Segurança dos Crachás Digitais (JWT)
Severidade: Média.
Explicação: Como o crachá digital vale por 8 horas, se alguém usar o seu computador desbloqueado, poderá acessar o sistema. O armazenamento em sessionStorage ajuda porque apaga o token assim que a aba do navegador é fechada.
Mitigação: Considere diminuir o tempo de validade do crachá ou adicionar uma forma rápida de cancelar sessões antigas.
4. Códigos Maliciosos na Tela (XSS)
Severidade: Média.
Explicação: O React já protege a maior parte do site contra textos maliciosos, mas exibir dados digitados por usuários sem cuidado pode abrir brechas. Se alguém injetar um código escondido no nome de um cliente, ele pode rodar no navegador de outra pessoa.
Mitigação: Evite usar funções que inserem código HTML direto nas páginas e adicione regras de segurança nos cabeçalhos do navegador.
5. Falsificação de Pedidos (CSRF)
Severidade: Baixa no modelo atual.
Explicação: Como o sistema guarda o crachá digital no armazenamento da sessão e o envia pelo cabeçalho do pedido, sites maliciosos externos não conseguem roubá-lo facilmente para fazer ações escondidas.
Mitigação: Caso o sistema mude para usar cookies no futuro, será obrigatório configurar barreiras rígidas para impedir que outros sites aproveitem a sua conexão.
6. Regras de Entrada e Proteção do Servidor (CORS & Hardening)
Severidade: Média se publicado na internet.
Explicação: O servidor aceita pedidos apenas de endereços confiáveis. Se essas regras forem apagadas no futuro, qualquer site malicioso na web poderá roubar informações da sua API.
Mitigação: Mantenha a lista de endereços permitidos sempre restrita e adicione escudos extras de segurança nas respostas do servidor para proteger o navegador.
