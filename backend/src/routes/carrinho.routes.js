const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const autenticar = require('../middlewares/autenticar');
const carrinho = require('../controllers/carrinho.controller');

const router = Router();

const limiteEscrita = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: 120,
	standardHeaders: 'draft-7',
	legacyHeaders: false,
	message: {
		erro: 'Muitas alterações seguidas. Tente novamente em alguns minutos.',
	},
});

router.use(autenticar);

router.get('/', carrinho.listar);
router.post('/itens', limiteEscrita, carrinho.adicionar);
router.patch('/itens/:variacaoId', limiteEscrita, carrinho.atualizar);
router.delete('/itens/:variacaoId', limiteEscrita, carrinho.remover);

module.exports = router;
