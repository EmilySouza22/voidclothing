const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const autenticar = require('../middlewares/autenticar');
const { detalhe } = require('../controllers/pedidoDetalhe.controller');
const pedidos = require('../controllers/pedidos.controller');

const router = Router();

const limitePedidos = rateLimit({
	windowMs: 60 * 60 * 1000,
	limit: 20,
	standardHeaders: 'draft-7',
	legacyHeaders: false,
	message: { erro: 'Muitos pedidos seguidos. Tente novamente mais tarde.' },
});

router.get('/previa', autenticar, pedidos.previa);
router.post('/', autenticar, limitePedidos, pedidos.criar);
router.get('/:id', autenticar, detalhe);

module.exports = router;
