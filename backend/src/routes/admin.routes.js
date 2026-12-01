const express = require('express');
const rateLimit = require('express-rate-limit');
const autenticar = require('../middlewares/autenticar');
const exigirPermissao = require('../middlewares/exigirPermissao');
const { temPermissao } = require('../utils/permissoes');
const { painel } = require('../controllers/painel.controller');
const pedidos = require('../controllers/adminPedidos.controller');
const produtos = require('../controllers/adminProdutos.controller');
const estoque = require('../controllers/adminEstoque.controller');
const uploads = require('../controllers/uploads.controller');
const catalogo = require('../controllers/adminCatalogo.controller');
const clientes = require('../controllers/adminClientes.controller');
const fornecedores = require('../controllers/adminFornecedores.controller');
const equipe = require('../controllers/adminEquipe.controller');
const financeiro = require('../controllers/adminFinanceiro.controller');
const configuracoes = require('../controllers/adminConfiguracoes.controller');
const trocas = require('../controllers/adminTrocas.controller');

const router = express.Router();

const limiteEscrita = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: 120,
	standardHeaders: 'draft-7',
	legacyHeaders: false,
	message: {
		erro: 'Muitas alterações seguidas. Tente novamente em alguns minutos.',
	},
});

const limiteUpload = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: 30,
	standardHeaders: 'draft-7',
	legacyHeaders: false,
	message: {
		erro: 'Muitos envios seguidos. Tente novamente em alguns minutos.',
	},
});

function podeEnviarImagens(req, res, next) {
	const cargo = req.usuario && req.usuario.cargo;
	const autorizado =
		req.usuario &&
		req.usuario.perfil !== 'cliente' &&
		(temPermissao(cargo, 'produtos.editar') ||
			temPermissao(cargo, 'catalogo.editar'));

	if (!autorizado)
		return res.status(403).json({ erro: 'Você não tem permissão para isso.' });
	return next();
}

router.use(autenticar);

router.get('/painel', exigirPermissao('dashboard.ver'), painel);

router.get('/trocas', exigirPermissao('trocas.ver'), trocas.listar);
router.patch(
	'/trocas/:id/status',
	exigirPermissao('trocas.responder'),
	limiteEscrita,
	trocas.alterarStatus,
);

router.get('/pedidos', exigirPermissao('pedidos.ver'), pedidos.listar);
router.get('/pedidos/:id', exigirPermissao('pedidos.ver'), pedidos.detalhe);
router.patch(
	'/pedidos/:id/status',
	exigirPermissao('pedidos.ver'),
	limiteEscrita,
	pedidos.alterarStatus,
);

router.get(
	'/produtos/opcoes',
	exigirPermissao('produtos.ver'),
	produtos.opcoes,
);
router.get('/produtos', exigirPermissao('produtos.ver'), produtos.listar);
router.post(
	'/produtos',
	exigirPermissao('produtos.editar'),
	limiteEscrita,
	produtos.criar,
);
router.get('/produtos/:id', exigirPermissao('produtos.ver'), produtos.detalhe);
router.put(
	'/produtos/:id',
	exigirPermissao('produtos.ver'),
	limiteEscrita,
	produtos.atualizar,
);
router.patch(
	'/produtos/:id/status',
	exigirPermissao('produtos.editar'),
	limiteEscrita,
	produtos.alterarStatus,
);
router.delete(
	'/produtos/:id',
	exigirPermissao('excluir'),
	limiteEscrita,
	produtos.excluir,
);

router.get('/estoque', exigirPermissao('estoque.ver'), estoque.listar);
router.patch(
	'/estoque/:id',
	exigirPermissao('estoque.editar'),
	limiteEscrita,
	estoque.ajustar,
);

router.post('/uploads', podeEnviarImagens, limiteUpload, uploads.enviar);

router.get(
	'/colecoes',
	exigirPermissao('catalogo.editar'),
	catalogo.listarColecoes,
);
router.post(
	'/colecoes',
	exigirPermissao('catalogo.editar'),
	limiteEscrita,
	catalogo.criarColecao,
);
router.put(
	'/colecoes/:id',
	exigirPermissao('catalogo.editar'),
	limiteEscrita,
	catalogo.atualizarColecao,
);
router.delete(
	'/colecoes/:id',
	exigirPermissao('excluir'),
	limiteEscrita,
	catalogo.excluirColecao,
);

router.get(
	'/categorias',
	exigirPermissao('catalogo.editar'),
	catalogo.listarCategorias,
);
router.post(
	'/categorias',
	exigirPermissao('catalogo.editar'),
	limiteEscrita,
	catalogo.criarCategoria,
);
router.put(
	'/categorias/:id',
	exigirPermissao('catalogo.editar'),
	limiteEscrita,
	catalogo.atualizarCategoria,
);
router.delete(
	'/categorias/:id',
	exigirPermissao('excluir'),
	limiteEscrita,
	catalogo.excluirCategoria,
);

router.get('/clientes', exigirPermissao('clientes.ver'), clientes.listar);
router.get('/clientes/:id', exigirPermissao('clientes.ver'), clientes.detalhe);
router.patch(
	'/clientes/:id/status',
	exigirPermissao('clientes.bloquear'),
	limiteEscrita,
	clientes.alterarStatus,
);
router.post(
	'/clientes/:id/anonimizar',
	exigirPermissao('excluir'),
	limiteEscrita,
	clientes.anonimizar,
);

router.get(
	'/fornecedores',
	exigirPermissao('fornecedores.ver'),
	fornecedores.listar,
);
router.post(
	'/fornecedores',
	exigirPermissao('fornecedores.editar'),
	limiteEscrita,
	fornecedores.criar,
);
router.put(
	'/fornecedores/:id',
	exigirPermissao('fornecedores.editar'),
	limiteEscrita,
	fornecedores.atualizar,
);
router.patch(
	'/fornecedores/:id/status',
	exigirPermissao('fornecedores.editar'),
	limiteEscrita,
	fornecedores.alterarStatus,
);
router.delete(
	'/fornecedores/:id',
	exigirPermissao('excluir'),
	limiteEscrita,
	fornecedores.excluir,
);

router.get('/equipe', exigirPermissao('equipe.gerenciar'), equipe.listar);
router.post(
	'/equipe',
	exigirPermissao('equipe.gerenciar'),
	limiteEscrita,
	equipe.criar,
);
router.put(
	'/equipe/:id',
	exigirPermissao('equipe.gerenciar'),
	limiteEscrita,
	equipe.atualizar,
);
router.patch(
	'/equipe/:id/status',
	exigirPermissao('equipe.gerenciar'),
	limiteEscrita,
	equipe.alterarStatus,
);
router.post(
	'/equipe/:id/senha',
	exigirPermissao('equipe.gerenciar'),
	limiteEscrita,
	equipe.redefinirSenha,
);

router.get('/financeiro', exigirPermissao('financeiro.ver'), financeiro.resumo);
router.get(
	'/configuracoes',
	exigirPermissao('configuracoes.gerenciar'),
	configuracoes.obter,
);
router.put(
	'/configuracoes',
	exigirPermissao('configuracoes.gerenciar'),
	limiteEscrita,
	configuracoes.salvar,
);

module.exports = router;