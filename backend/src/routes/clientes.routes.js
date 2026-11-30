const express = require('express');
const rateLimit = require('express-rate-limit');
const autenticar = require('../middlewares/autenticar');
const {
	resumo,
	atualizarPerfil,
} = require('../controllers/clientes.controller');

const router = express.Router();

const limitePerfil = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: 10,
	skipSuccessfulRequests: true,
	standardHeaders: 'draft-7',
	legacyHeaders: false,
	message: { erro: 'Muitas tentativas. Tente novamente em 15 minutos.' },
});

router.get('/me/resumo', autenticar, resumo);
router.patch('/me', autenticar, limitePerfil, atualizarPerfil);

module.exports = router;
