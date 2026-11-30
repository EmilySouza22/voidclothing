const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const contato = require('../controllers/contato.controller');

const router = Router();

const limiteContato = rateLimit({
	windowMs: 60 * 60 * 1000,
	limit: 5,
	standardHeaders: 'draft-7',
	legacyHeaders: false,
	message: { erro: 'Você enviou muitas mensagens. Tente novamente em 1 hora.' },
});

router.post('/', limiteContato, contato.enviar);

module.exports = router;
