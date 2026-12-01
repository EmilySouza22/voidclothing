const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const autenticar = require('../middlewares/autenticar');
const trocas = require('../controllers/trocas.controller');

const router = Router();

// Evita que alguém encha o sistema de solicitações falsas
const limiteSolicitacoes = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { erro: 'Muitas solicitações seguidas. Tente novamente mais tarde.' },
});

router.use(autenticar);

router.get('/', trocas.listar);
router.get('/itens', trocas.itensElegiveis);
router.post('/', limiteSolicitacoes, trocas.criar);

module.exports = router;