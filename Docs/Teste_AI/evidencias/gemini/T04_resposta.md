1. Segurança da Assinatura e Claims
O uso de jwt.WithValidMethods(["HS256"]) barra ataques perigosos como alg=none ou a troca indevida de algoritmos de criptografia. Como a biblioteca exige dados de validade (exp e iat), tokens sem essas informações são rejeitados imediatamente. Além disso, consultar o banco de dados a cada requisição garante que alterações de papel feitas por um administrador sejam aplicadas sem esperar o token expirar.
2. Revogação e Ciclo de Vida do Token
O campo token_version funciona como uma chave mestra de controle: se o usuário altera a senha ou é bloqueado, o número no banco muda e invalida todos os tokens gerados anteriormente. Contudo, essa checagem global derruba todas as sessões ativas do usuário de uma só vez, sem permitir encerrar apenas uma aba específica. O sistema também não utiliza um token de atualização (refresh token), o que obriga o usuário a fazer login novamente após o limite de 8 horas.
3. Armazenamento: sessionStorage vs Cookies
Guardar o token no sessionStorage facilita o envio automatizado pelo cabeçalho Bearer nas chamadas da API. No entanto, essa abordagem deixa o token acessível a scripts maliciosos que eventualmente rodem na página (ataques XSS). O uso de cookies protegidos (HttpOnly e SameSite) impede que códigos JavaScript leiam o segredo, oferecendo maior proteção.
4. Melhorias e Pontos de Atenção
Proteção contra força bruta: A tela de login (/auth/login) precisa de um limite de tentativas para evitar que robôs tentem adivinhar senhas rapidamente.
Campos de contexto adicionais: Incluir informações como emissor (iss) no token ajuda a garantir que ele veio realmente do servidor oficial do EnviePro.
Rotas públicas: Garantir que apenas o necessário fique aberto sem autenticação evita vazamentos acidentais de dados internos.
