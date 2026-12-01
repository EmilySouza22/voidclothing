const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const autenticar = require('../middlewares/autenticar');
const enderecos = require('../controllers/enderecos.controller');

const router = Router();

const limiteEscrita = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: 30,
	standardHeaders: 'draft-7',
	legacyHeaders: false,
	message: {
		erro: 'Muitas alterações seguidas. Tente novamente em alguns minutos.',
	},
});

router.use(autenticar);

router.get('/', enderecos.listar);
router.get('/previsao', enderecos.previsao);
router.post('/', limiteEscrita, enderecos.criar);
router.put('/:id', limiteEscrita, enderecos.atualizar);
router.delete('/:id', limiteEscrita, enderecos.remover);
router.patch('/:id/principal', limiteEscrita, enderecos.tornarPrincipal);

module.exports = router;