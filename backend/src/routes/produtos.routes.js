const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const produtos = require('../controllers/produtos.controller');

const router = Router();

const limiteCatalogo = rateLimit({
	windowMs: 60 * 1000,
	limit: 120,
	standardHeaders: 'draft-7',
	legacyHeaders: false,
	message: { erro: 'Muitas requisições. Tente novamente em instantes.' },
});

router.get('/filtros', limiteCatalogo, produtos.filtros);
router.get('/:id', limiteCatalogo, produtos.detalhe);
router.get('/', limiteCatalogo, produtos.listar);

module.exports = router;
