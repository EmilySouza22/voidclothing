const { Router } = require('express');
const pool = require('../config/db');

const router = Router();

router.get('/health', async (req, res) => {
	try {
		await pool.query('SELECT 1');
		res.json({ status: 'ok', api: 'ok', banco: 'ok' });
	} catch (erro) {
		console.error('Falha ao conectar no banco:', erro.message);
		res.status(503).json({ status: 'erro', api: 'ok', banco: 'falha' });
	}
});

router.use('/auth', require('./auth.routes'));
router.use('/produtos', require('./produtos.routes'));
router.use('/categorias', require('./categorias.routes'));
router.use('/carrinho', require('./carrinho.routes'));
router.use('/pedidos', require('./pedidos.routes'));
router.use('/pagamentos', require('./pagamentos.routes'));
router.use('/clientes', require('./clientes.routes'));
router.use('/dashboard', require('./dashboard.routes'));
router.use('/admin', require('./admin.routes'));
router.use('/contato', require('./contato.routes'));
router.use('/enderecos', require('./enderecos.routes'));
router.use('/favoritos', require('./favoritos.routes'));
router.use('/trocas', require('./trocas.routes'));
router.use('/colecoes', require('./colecoes.routes'));
router.use('/configuracoes', require('./configuracoes.routes'));

module.exports = router;