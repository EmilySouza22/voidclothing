const express = require('express');
const rateLimit = require('express-rate-limit');
const { cadastrar, login, me } = require('../controllers/auth.controller');
const autenticar = require('../middlewares/autenticar');
const senha = require('../controllers/senha.controller');

const router = express.Router();

const limiteEsqueci = rateLimit({
	windowMs: 60 * 60 * 1000,
	limit: 5,
	standardHeaders: 'draft-7',
	legacyHeaders: false,
	message: { erro: 'Muitas tentativas. Tente novamente mais tarde.' },
});

const limiteRedefinir = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: 10,
	standardHeaders: 'draft-7',
	legacyHeaders: false,
	message: { erro: 'Muitas tentativas. Tente novamente mais tarde.' },
});

const limiteLogin = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: 10,
	skipSuccessfulRequests: true,
	standardHeaders: 'draft-7',
	legacyHeaders: false,
	message: {
		erro: 'Muitas tentativas de login. Tente novamente em 15 minutos.',
	},
});

const limiteCadastro = rateLimit({
	windowMs: 60 * 60 * 1000,
	limit: 5,
	standardHeaders: 'draft-7',
	legacyHeaders: false,
	message: {
		erro: 'Muitos cadastros a partir desta rede. Tente novamente mais tarde.',
	},
});

router.post('/cadastro', limiteCadastro, cadastrar);
router.post('/login', limiteLogin, login);
router.get('/me', autenticar, me);
router.post('/esqueci-senha', limiteEsqueci, senha.esqueciSenha);
router.post('/redefinir-senha', limiteRedefinir, senha.redefinirSenha);

module.exports = router;
