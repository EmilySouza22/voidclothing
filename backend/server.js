require('dotenv').config();

// Segredo que está no .env.example (público no GitHub). Nunca pode ser usado de verdade.
const SEGREDO_DE_EXEMPLO = 'troque_por_uma_chave_jwt';
const segredo = process.env.JWT_SECRET;

if (!segredo || segredo === SEGREDO_DE_EXEMPLO || segredo.length < 32) {
  console.error(
    '\n[ERRO] JWT_SECRET ausente, fraco ou igual ao do .env.example.\n' +
    'Gere um novo com o comando abaixo e cole no backend/.env:\n' +
    '  node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"\n'
  );
  process.exit(1);
}

const app = require('./src/app');
const { iniciarCancelamentoAutomatico } = require('./src/services/pedidosExpirados');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Void Clothing rodando em http://localhost:${PORT}`);
  // Cancela pedidos não pagos em 24 h e devolve as peças ao estoque
  iniciarCancelamentoAutomatico();
});