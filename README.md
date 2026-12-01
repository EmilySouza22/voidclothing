<h1 align="center">
  <img src="frontend/public/assets/img/logo/Metallic-Void.png" alt="Void Clothing" width="320">
</h1>

<p align="center"><b>Void Clothing</b> · E-commerce de streetwear</p>

![React](https://img.shields.io/badge/React-DBDBDB?style=for-the-badge&logo=react&logoColor=000000)
![Vite](https://img.shields.io/badge/Vite-B8B8B8?style=for-the-badge&logo=vite&logoColor=000000)
![Axios](https://img.shields.io/badge/Axios-949494?style=for-the-badge&logo=axios&logoColor=000000)
![Node.js](https://img.shields.io/badge/Node.js-707070?style=for-the-badge&logo=nodedotjs&logoColor=FFFFFF)
![Express](https://img.shields.io/badge/Express-4D4D4D?style=for-the-badge&logo=express&logoColor=FFFFFF)
![MySQL](https://img.shields.io/badge/MySQL-292929?style=for-the-badge&logo=mysql&logoColor=FFFFFF)
![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=FFFFFF)

## Sobre o Projeto

Este projeto consiste no desenvolvimento de uma aplicação fullstack de e-commerce para a Void Clothing, uma marca de streetwear. O sistema tem como objetivo oferecer uma plataforma online para divulgação de coleções, visualização de produtos e realização de compras, além de um ambiente administrativo para gerenciamento de produtos, estoque, clientes, pedidos e operações da loja.

A proposta é centralizar os principais processos da loja em um único ambiente, proporcionando uma experiência de compra simples, moderna e segura para os clientes, enquanto facilita o controle e a organização das atividades administrativas.

## Funcionalidades

- Cadastro e autenticação de usuários
- Controle de acesso por perfil (administrador, funcionário e cliente)
- Cadastro e gerenciamento de produtos
- Organização de categorias e coleções
- Controle de estoque por tamanho e cor
- Catálogo com filtros de produtos
- Carrinho de compras
- Cálculo de frete
- Finalização de pedidos
- Gerenciamento e acompanhamento de pedidos
- Controle de pagamentos
- Cadastro e gerenciamento de clientes
- Painel administrativo

## Tecnologias utilizadas

- Frontend: React (Vite), React Router e Axios
- Backend: Node.js e Express
- Banco de dados: MySQL
- Autenticação: JWT
- Imagens dos produtos: Cloudinary

## Design

Identidade visual moderna, limpa e minimalista, com estética streetwear e urbana. Nada de cores vibrantes: o destaque fica por conta das fotos dos produtos.

[![Figma](https://img.shields.io/badge/Ver_protótipo_no_Figma-000000?style=for-the-badge&logo=figma&logoColor=FFFFFF)](https://www.figma.com/design/SulDYgCUK81IAmuAcRHY5r/Void?node-id=0-1&t=EKTI0P7aAESgEbg3-1)

### Paleta de cores

| Cor                                                                                     | Código    | Uso                                 |
| --------------------------------------------------------------------------------------- | --------- | ----------------------------------- |
| ![#111111](https://img.shields.io/badge/%20%20%20%20%20%20%20-111111?style=flat-square) | `#111111` | Textos, botões e fundos escuros     |
| ![#000000](https://img.shields.io/badge/%20%20%20%20%20%20%20-000000?style=flat-square) | `#000000` | Títulos e estados de destaque       |
| ![#8c8c8c](https://img.shields.io/badge/%20%20%20%20%20%20%20-8c8c8c?style=flat-square) | `#8c8c8c` | Textos secundários e detalhes       |
| ![#FFFFFF](https://img.shields.io/badge/%20%20%20%20%20%20%20-FFFFFF?style=flat-square) | `#FFFFFF` | Fundos e textos sobre áreas escuras |

### Tipografia

- **Archivo** (larga e pesada): títulos e destaques
- **Inter**: textos, formulários e botões

### Referências

- **Shopee:** facilidade de navegação, organização dos produtos e processo de compra
- **Nike:** apresentação visual dos produtos, identidade da marca e organização das coleções

## Estrutura

```text
voidclothing/
├── backend/
├── frontend/
├── database/
├── docs/
├── .gitignore
└── README.md
```

## Banco de dados

O banco se chama `db_voidclothing`. Importe os scripts da pasta `database/` nesta ordem, a partir da raiz do projeto:

```bash
mysql -u root -p -e "source database/db_voidclothing.sql"
mysql -u root -p -e "source database/seed.sql"
mysql -u root -p -e "source database/seed-produtos.sql"
```

- `db_voidclothing.sql`: cria o banco e as tabelas (apaga e recria o banco, então os dados existentes são perdidos).
- `seed.sql` e `seed-produtos.sql`: inserem os dados de teste.

Alternativa: abra cada arquivo no MySQL Workbench e execute tudo, na mesma ordem dos comandos acima.

### Usuários de teste

Senha de todos: `Senha@123` (só para testes: essa senha é recusada no cadastro de contas novas).

| Perfil      | E-mail                       |
| ----------- | ---------------------------- |
| admin       | admin@voidclothing.com       |
| funcionario | funcionario@voidclothing.com |
| cliente     | lucas@email.com              |

## Como rodar

Pré-requisitos: Node.js 20+ e MySQL 8+. Antes, importe o banco (seção acima).

São dois terminais, um para o backend e outro para o frontend.

**Backend** (terminal 1):

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

No Windows, use `copy .env.example .env`. Abra o `.env` e preencha `DB_USER`, `DB_PASSWORD` e `JWT_SECRET`. O servidor não inicia com o `JWT_SECRET` de exemplo nem com um menor que 32 caracteres; gere um com:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**Fotos dos produtos (Cloudinary):** as fotos ficam hospedadas no Cloudinary e já aparecem no site sem configurar nada. As chaves só são necessárias para **enviar ou trocar** fotos pelo painel admin. Nesse caso, preencha no `.env` (os valores ficam em *Settings → API Keys*, no site do Cloudinary):

```env
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Nunca coloque essas chaves no GitHub: o `.env` já está no `.gitignore`.

A API roda em `http://localhost:3000`.

**Frontend** (terminal 2):

```bash
cd frontend
npm install
npm run dev
```

Acesse `http://localhost:5173`. O frontend repassa as chamadas `/api` para o backend, então os dois precisam estar rodando.

Para testar a conexão: `http://localhost:5173/exemplo`.

## Segurança

As regras de negócio e as permissões são verificadas no **backend**; o frontend só melhora a experiência.

- **Senhas:** guardadas com bcrypt e nunca devolvidas pela API. Mínimo de 8 caracteres, com letra e número, e senhas fáceis de adivinhar (como `Senha@123` ou `qwerty2024`) são recusadas.
- **Login:** a mesma mensagem e o mesmo tempo de resposta para e-mail inexistente e senha errada, para não revelar quem tem conta. Limite de 10 tentativas erradas a cada 15 minutos por IP; cadastro limitado a 5 por hora.
- **Sessão (JWT):** algoritmo fixo e segredo obrigatório (o servidor não inicia com o segredo de exemplo). O perfil é lido do banco a cada requisição; trocar a senha encerra as sessões antigas e contas desativadas perdem o acesso na hora.
- **Injeção de SQL:** todas as consultas usam parâmetros (`?`). Os poucos valores escritos direto no SQL vêm de listas fixas no código.
- **Permissões:** cliente só acessa os próprios dados (carrinho, endereços, pedidos). Funcionário não recebe dados financeiros. Todo cadastro pelo site cria um `cliente`.
- **Regras de compra:** preço e frete calculados no servidor; o estoque é baixado dentro de uma transação que confere a quantidade, então nunca se vende sem estoque; o pedido nasce como "aguardando pagamento" e cada pedido aceita um único pagamento.
- **Dados enviados:** tipo, tamanho e formato validados em cada rota; JSON inválido recebe erro 400 e o corpo é limitado a 100 KB. Erros internos devolvem mensagem genérica, sem detalhes do servidor.
- **LGPD:** a data em que o cliente aceitou os termos fica registrada.