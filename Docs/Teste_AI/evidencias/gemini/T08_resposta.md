1. Testes Unitários no Backend Go
O que testar: Partes isoladas do código, como a criação e verificação de crachás digitais (JWT), regras de validação de texto e o tratamento de erros.
Como funciona: Verificamos se funções específicas respondem exatamente como esperado quando recebem dados certos ou errados, sem precisar ligar um servidor web de verdade.
Vantagem: É a forma mais rápida de achar erros de lógica logo na hora de escrever o código.
2. Testes de Integração no Backend Go
O que testar: O caminho completo de um pedido feito à API, passando pelas rotas, regras de negócio e salvamento no banco de dados.
Como funciona: Usamos um banco de dados temporário na memória do computador para simular o uso real do sistema, testando códigos de resposta como 200, 401 e 403.
Vantagem: Garante que o servidor e o banco de dados conversam perfeitamente sem quebrar as transações.
3. Matriz de Testes de Autenticação e RBAC
Acessos Permitidos: O administrador### Testes Unitários no Backend
Os testes unitários verificam pequenas partes isoladas do código Go, como a validação de regras e a criação de crachás digitais (JWT). Eles rodam super rápido e garantem que funções matemáticas e lógicas funcionem bem sozinhas. Assim, evitamos erros básicos antes mesmo de juntar todas as peças do programa.
Testes de Integração
Esses testes simulam pedidos reais feitos à API usando um banco de dados temporário. Eles verificam se o servidor responde com os códigos certos (200, 401, 403) ao tentar salvar dados ou trocar informações. É como fazer um "teste de colisão" para ver se tudo resiste a um uso real.
Segurança e Permissões (RBAC)
Testamos rigorosamente se pessoas sem permissão são barradas ao tentar mexer onde não devem. Por exemplo, um usuário comum nunca pode alterar dados protegidos, recebendo um erro 403 imediato. Isso garante que as regras de segurança funcionem tanto no servidor quanto na tela.
Testes no Frontend e Automação
No navegador, usamos ferramentas especiais para simular cliques e garantir que os botões e formulários funcionam direitinho. Todo esse processo de testes é executado de forma automática pelo computador antes de aceitar qualquer modificação no sistema.
