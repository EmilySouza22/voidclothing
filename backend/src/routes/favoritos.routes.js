const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const autenticar = require('../middlewares/autenticar');
const favoritos = require('../controllers/favoritos.controller');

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

router.get('/', favoritos.listar);
router.get('/ids', favoritos.ids);
router.post('/:produtoId', limiteEscrita, favoritos.adicionar);
router.delete('/:produtoId', limiteEscrita, favoritos.remover);

module.exports = router;
