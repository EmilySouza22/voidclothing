<h1 align="center">
  <a href="https://voidclothing.up.railway.app">
    <img src="frontend/public/assets/img/logo/Metallic-Void.png" alt="Void Clothing" width="320">
  </a>
</h1>

<p align="center"><b>Void Clothing</b> · E-commerce de streetwear</p>

![React](https://img.shields.io/badge/React-DBDBDB?style=for-the-badge&logo=react&logoColor=000000)
![Vite](https://img.shields.io/badge/Vite-B8B8B8?style=for-the-badge&logo=vite&logoColor=000000)
![Axios](https://img.shields.io/badge/Axios-949494?style=for-the-badge&logo=axios&logoColor=000000)
![Node.js](https://img.shields.io/badge/Node.js-707070?style=for-the-badge&logo=nodedotjs&logoColor=FFFFFF)
![Express](https://img.shields.io/badge/Express-4D4D4D?style=for-the-badge&logo=express&logoColor=FFFFFF)
![MySQL](https://img.shields.io/badge/MySQL-292929?style=for-the-badge&logo=mysql&logoColor=FFFFFF)
![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=FFFFFF)
![Cloudinary](https://img.shields.io/badge/Cloudinary-000000?style=for-the-badge&logo=cloudinary&logoColor=FFFFFF)
![Railway](https://img.shields.io/badge/Railway-111111?style=for-the-badge&logo=railway&logoColor=FFFFFF)

## Sobre o projeto

Aplicação fullstack de e-commerce para a **Void Clothing**, uma marca de streetwear. O sistema reúne em um só lugar a **loja online** (coleções, catálogo, carrinho, checkout e área do cliente) e um **painel administrativo** para a equipe cuidar de produtos, estoque, pedidos, trocas, clientes, fornecedores, financeiro e configurações da loja.

Projeto acadêmico desenvolvido em dupla por Emily de Souza e Emilie Pessoa, com dois colegas como clientes.

## Em produção

| Parte    | Endereço                                          |
| -------- | ------------------------------------------------- |
| Site     | https://voidclothing.up.railway.app               |
| API      | https://voidclothing-production.up.railway.app/api |
| Saúde    | https://voidclothing-production.up.railway.app/api/health |

O deploy é feito no [Railway](https://railway.com), em três serviços (MySQL, backend e frontend) dentro do mesmo projeto. Cada `push` na branch `main` publica automaticamente. Veja a seção [Deploy](#deploy).

## Funcionalidades

### Loja (cliente)

- Cadastro com aceite dos termos, login e **recuperação de senha por e-mail**
- Home com carrossel, coleções em destaque e vitrine de produtos, tudo vindo do banco
- Catálogo com filtros e página de detalhe do produto (tamanho e cor com estoque por variação)
- Favoritos e carrinho, com contador de itens na barra de navegação
- Checkout com endereço, frete por região e **previsão de entrega** (dias úteis)
- Frete grátis acima de um valor configurável pela loja
- Pagamento por Pix, cartão de crédito e cartão de débito (confirmado pela equipe)
- Minha conta: perfil, endereços, favoritos, lista e detalhe dos pedidos, com acompanhamento e código de rastreio
- **Trocas e devoluções**: o cliente abre a solicitação sobre itens de pedidos já entregues e acompanha a resposta
- Páginas institucionais: Sobre, Contato (formulário), FAQ, Política de Privacidade, de Frete, de Troca e Termos de Serviço

### Painel administrativo (equipe)

- **Painel**: resumo da operação
- **Pedidos**: lista, detalhe, confirmação de pagamento, separação, envio com rastreio, entrega e cancelamento
- **Trocas**: fila de solicitações dos clientes, com resposta e andamento (em análise, aprovada, recusada, concluída)
- **Produtos**: cadastro, edição, ativação e exclusão, com variações de tamanho e cor e upload de fotos
- **Estoque**: consulta e ajuste por variação
- **Coleções e categorias**: cadastro, ordem, destaque na home e upload de capa
- **Clientes**: consulta, bloqueio e anonimização (LGPD)
- **Fornecedores**: cadastro com CNPJ validado
- **Equipe**: criação de contas de funcionários, troca de cargo, desativação e redefinição de senha
- **Financeiro**: resumo de receitas e pagamentos
- **Configurações**: dados da loja, redes sociais, valores de frete por região e valor mínimo para frete grátis
- **Auditoria**: as ações sensíveis ficam registradas (quem fez, o quê e quando)

## Acesso e permissões

Cada conta tem um **perfil** (`cliente`, `funcionario` ou `admin`) e, para a equipe, um **cargo**. Cada cargo recebe só o que precisa para trabalhar (princípio do menor privilégio). A checagem é feita no backend, em cada rota, em `backend/src/utils/permissoes.js`.

| Cargo      | O que pode fazer                                                                                   |
| ---------- | -------------------------------------------------------------------------------------------------- |
| Direção    | Tudo: inclui equipe, configurações, bloquear e anonimizar clientes e excluir registros              |
| Financeiro | Painel, financeiro, preços dos produtos, pedidos (pagamento e cancelamento), fornecedores, trocas (ver) |
| Estoque    | Painel, produtos e estoque (editar), pedidos (envio), fornecedores, trocas (ver)                    |
| Vendas     | Painel, produtos e estoque (ver), pedidos (ver), clientes (ver), mensagens e **responder trocas**   |
| Marketing  | Painel, produtos (editar), coleções e categorias                                                     |

O menu do painel mostra apenas as telas a que o cargo tem acesso, mas quem decide é sempre a API: sem permissão, a resposta é `403`.

## Regras de negócio

- **Preço e frete** são sempre calculados no servidor, nunca vêm do navegador.
- **Estoque** é conferido e baixado dentro de uma transação, então nunca se vende peça sem estoque.
- **Pagamento** confirmado manualmente pela equipe (não há gateway). O pedido nasce como `aguardando_pagamento` e segue por `pago`, `em_separacao`, `enviado`, `entregue` (ou `cancelado`).
- **Pedidos não pagos são cancelados em 24 horas**, e as peças voltam ao estoque (rotina automática a cada 10 minutos, em `services/pedidosExpirados.js`).
- Cada cliente pode ter no máximo **3 pedidos aguardando pagamento** ao mesmo tempo.
- **Frete** por região (Sudeste, Sul, Centro-Oeste, Nordeste e Norte), configurável no painel. A previsão de entrega conta dias úteis, pulando fins de semana.
- **Trocas e devoluções**: só para pedidos entregues e do próprio cliente. Prazos contados a partir da entrega:

| Motivo                  | Prazo   | Tipo permitido      |
| ----------------------- | ------- | ------------------- |
| Arrependimento (CDC)    | 7 dias  | Devolução           |
| Tamanho ou cor errados  | 30 dias | Troca               |
| Defeito                 | 90 dias | Troca ou devolução  |

## Tecnologias utilizadas

- **Frontend:** React 19, Vite 8, React Router 7 e Axios
- **Backend:** Node.js e Express 5
- **Banco de dados:** MySQL 8 (driver `mysql2`)
- **Autenticação:** JWT e bcrypt
- **Segurança:** Helmet, CORS por origem e `express-rate-limit`
- **Imagens:** Cloudinary (upload com `multer`)
- **E-mail:** Nodemailer (recuperação de senha)
- **Hospedagem:** Railway

## Prototipação

O layout das telas foi prototipado no Figma antes do desenvolvimento.

[![Figma](https://img.shields.io/badge/Ver_protótipo_no_Figma-000000?style=for-the-badge&logo=figma&logoColor=FFFFFF)](https://www.figma.com/design/SulDYgCUK81IAmuAcRHY5r/Void?node-id=0-1&t=EKTI0P7aAESgEbg3-1)
[![Canva](https://img.shields.io/badge/Ver_no_Canva-000000?style=for-the-badge&logo=canva&logoColor=FFFFFF)](https://canva.link/z0rdnu25jbjgxau)

## Design

Identidade visual moderna, limpa e minimalista, com estética streetwear e urbana. Nada de cores vibrantes: o destaque fica por conta das fotos dos produtos.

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
 
- [**Nike**](https://www.nike.com/): apresentação visual dos produtos, identidade da marca e organização das coleções
- [**Shopee**](https://shopee.com.br/): facilidade de navegação, organização dos produtos e processo de compra
- [**Amazon**](https://www.amazon.com.br/): filtros do catálogo, página de produto, carrinho, checkout e acompanhamento de pedidos
- [**ORDO**](https://ordostudios.com/): marca de roupas com lançamentos organizados por coleção
- [**The Coffee**](https://thecoffee.jp/): estética streetwear e apresentação das peças
- [**Stüssy**](https://www.stussy.com/): streetwear clássico, com layout limpo e tipografia forte
- [**Off-White**](https://www.off---white.com/): estética preta e branca, bem próxima da identidade da Void
- [**Fear of God Essentials**](https://fearofgod.com/collections/essentials): minimalismo e fotos de produto em destaque
- [**Cavalera**](https://www.cavalera.com.br/): streetwear brasileiro, referência para o público nacional
- [**Onbongo**](https://www.onbongo.com.br/): streetwear brasileiro, referência para o público nacional
- [**Adidas**](https://www.adidas.com/): filtros do catálogo, página de produto e checkout
- [**Zara**](https://www.zara.com/): filtros do catálogo, página de produto e checkout

### Imagens

As fotos dos produtos e as capas das coleções ficam no **Cloudinary** e são enviadas pelo painel. O logo, o carrossel e os banners institucionais ficam em `frontend/public/assets/img/`, por decisão de design.

## Estrutura

```text
voidclothing/
├── backend/
│   ├── server.js            # valida o JWT_SECRET, sobe a API e o cancelamento automático
│   └── src/
│       ├── app.js           # Helmet, CORS, rate limit geral e rotas
│       ├── config/          # conexão com o banco
│       ├── controllers/     # regras de cada recurso (loja e admin)
│       ├── middlewares/     # autenticar, exigirPerfil, exigirPermissao
│       ├── routes/          # rotas da API (/api)
│       ├── services/        # rotinas em segundo plano (pedidos expirados)
│       └── utils/           # permissões, validação, frete, CNPJ, e-mail, Cloudinary, auditoria
├── frontend/
│   ├── railway.json         # configuração de build e start no Railway
│   └── src/
│       ├── api/             # instância do Axios (baseURL e token)
│       ├── components/      # componentes da loja e do painel (components/admin)
│       ├── context/         # AuthContext
│       ├── pages/           # páginas da loja e do painel (pages/admin)
│       └── styles/          # CSS por página, com tokens de design
├── database/
│   ├── db_voidclothing.sql  # cria o banco e as tabelas
│   └── seed.sql             # dados de exemplo
└── README.md
```

## Banco de dados

O banco se chama `db_voidclothing`. Importe os scripts da pasta `database/` nesta ordem, a partir da raiz do projeto:

```bash
mysql -u root -p -e "source database/db_voidclothing.sql"
mysql -u root -p -e "source database/seed.sql"
```

- `db_voidclothing.sql`: cria o banco e as tabelas (**apaga e recria o banco**, então os dados existentes são perdidos).
- `seed.sql`: insere os dados de exemplo (usuários da equipe e clientes, 6 categorias, 8 coleções, 17 produtos com variações, pedidos e pagamentos).

Alternativa: abra cada arquivo no MySQL Workbench e execute tudo, na mesma ordem.

**Tabelas:** `usuarios`, `enderecos`, `categorias`, `colecoes`, `produtos`, `produto_variacoes`, `carrinho_itens`, `pedidos`, `pedido_itens`, `pagamentos`, `favoritos`, `contato_mensagens`, `solicitacoes_troca`, `fornecedores`, `configuracoes` (linha única), `redefinicoes_senha` e `registros_auditoria`.

### Usuários de teste

A senha dos usuários de teste é informada pela equipe na apresentação.

| Perfil / cargo         | E-mail                       |
| ---------------------- | ---------------------------- |
| admin (Direção)        | admin@voidclothing.com       |
| funcionario (Financeiro) | financeiro@voidclothing.com |
| funcionario (Estoque)  | estoque@voidclothing.com     |
| funcionario (Vendas)   | funcionario@voidclothing.com |
| funcionario (Marketing) | marketing@voidclothing.com  |
| cliente                | lucas@email.com              |
| cliente                | marina@email.com             |
| cliente                | pedro@email.com              |

## Como rodar

Pré-requisitos: **Node.js 22+** e **MySQL 8+**. Antes, importe o banco (seção acima).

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

A API roda em `http://localhost:3000`. Para conferir: `http://localhost:3000/api/health`.

**Frontend** (terminal 2):

```bash
cd frontend
npm install
npm run dev
```

Acesse `http://localhost:5173`. Em desenvolvimento, o Vite repassa as chamadas `/api` para o backend, então os dois precisam estar rodando.

### Variáveis de ambiente do backend

| Variável                                                        | Para que serve                                                                 |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `NODE_ENV`, `PORT`                                              | Ambiente e porta (padrão `3000`)                                               |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`       | Conexão com o MySQL                                                            |
| `FRONTEND_URL`                                                  | Origem(ns) liberada(s) no CORS, separadas por vírgula. Também usada nos links de e-mail |
| `JWT_SECRET`, `JWT_EXPIRES_IN`                                  | Segredo (mínimo 32 caracteres) e validade do token (padrão `2h`)               |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Só necessárias para **enviar ou trocar** fotos pelo painel. As fotos já cadastradas aparecem sem configurar nada |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_REMETENTE` | Envio do e-mail de recuperação de senha                                  |

No frontend, a única variável é `VITE_API_URL` (endereço da API, usado no build de produção). Sem ela, o Axios usa `/api`.

Nunca coloque chaves ou senhas no GitHub: o `.env` já está no `.gitignore`.

## Deploy

Projeto no Railway com três serviços:

1. **MySQL:** banco gerenciado. Os scripts de `database/` são carregados uma vez (por exemplo, via `railway connect MySQL`), sem as linhas `DROP DATABASE`, `CREATE DATABASE` e `USE`.
2. **Backend:** *Root Directory* `backend`, com as variáveis da tabela acima (`DB_*` apontando para o MySQL do Railway e `FRONTEND_URL` com o endereço do site).
3. **Frontend:** *Root Directory* `frontend`. O `railway.json` define o build (com `VITE_API_URL` apontando para a API) e o start (`npx serve -s dist -l $PORT`). Como o Vite 8 exige Node 20.19 ou superior, defina `NIXPACKS_NODE_VERSION=22`.

## Segurança

As regras de negócio e as permissões são verificadas no **backend**; o frontend só melhora a experiência.

- **Senhas:** guardadas com bcrypt e nunca devolvidas pela API. Mínimo de 8 caracteres, com letra e número, e senhas fáceis de adivinhar (como `qwerty2024`) são recusadas.
- **Login:** a mesma mensagem e o mesmo tempo de resposta para e-mail inexistente e senha errada, para não revelar quem tem conta.
- **Recuperação de senha:** o token é aleatório (256 bits), guardado só como hash SHA-256, vale 30 minutos e é de uso único. Vai no fragmento (`#`) do link, que não passa por servidores nem logs. A resposta é a mesma para e-mail existente ou não, e trocar a senha encerra todas as sessões.
- **Sessão (JWT):** algoritmo fixo e segredo obrigatório. A cada requisição, o servidor confere o token, a versão da sessão e se a conta continua ativa no banco, então trocar a senha ou desativar a conta tem efeito na hora.
- **Permissões:** cliente só acessa os próprios dados. A equipe só acessa o que o cargo permite (veja [Acesso e permissões](#acesso-e-permissões)). Todo cadastro pelo site cria um `cliente`.
- **Limite de requisições (rate limit):** limite geral por IP e limites específicos em login, cadastro, contato, pedidos, trocas, recuperação de senha, uploads e alterações do painel.
- **Cabeçalhos e CORS:** Helmet ativo e CORS restrito às origens de `FRONTEND_URL`.
- **Injeção de SQL:** todas as consultas usam parâmetros (`?`). Os poucos valores escritos direto no SQL (como a ordenação) vêm de listas fixas no código.
- **Dados enviados:** tipo, tamanho e formato validados em cada rota, CNPJ validado pelos dígitos, JSON inválido recebe erro 400 e o corpo é limitado a 20 KB. Erros internos devolvem mensagem genérica, sem detalhes do servidor.
- **Auditoria:** ações sensíveis do painel ficam registradas na tabela `registros_auditoria`.
- **LGPD:** a data em que o cliente aceitou os termos fica registrada, e a Direção pode anonimizar os dados de um cliente.

## Equipe
 
Projeto desenvolvido em dupla por:
 
[![EmilySouza22](https://img.shields.io/badge/EmilySouza22-000000?style=for-the-badge&logo=github&logoColor=FFFFFF)](https://github.com/EmilySouza22)
[![Lwbane](https://img.shields.io/badge/Lwbane-000000?style=for-the-badge&logo=github&logoColor=FFFFFF)](https://github.com/Lwbane)
 
