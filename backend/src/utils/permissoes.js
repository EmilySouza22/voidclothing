const PERMISSOES_POR_CARGO = {
	financeiro: [
		'dashboard.ver',
		'financeiro.ver',
		'produtos.ver',
		'produtos.precos',
		'estoque.ver',
		'pedidos.ver',
		'pedidos.pagamento',
		'pedidos.cancelar',
		'trocas.ver',
		'fornecedores.ver',
		'fornecedores.editar',
	],
	estoque: [
		'dashboard.ver',
		'produtos.ver',
		'produtos.editar',
		'estoque.ver',
		'estoque.editar',
		'pedidos.ver',
		'pedidos.envio',
		'trocas.ver',
		'fornecedores.ver',
		'fornecedores.editar',
	],
	vendas: [
		'dashboard.ver',
		'produtos.ver',
		'estoque.ver',
		'pedidos.ver',
		'clientes.ver',
		'mensagens.ver',
		'trocas.ver',
		'trocas.responder',
	],
	marketing: [
		'dashboard.ver',
		'produtos.ver',
		'produtos.editar',
		'catalogo.editar',
	],
};

const TODAS = [
	...new Set(Object.values(PERMISSOES_POR_CARGO).flat()),
	'equipe.gerenciar',
	'configuracoes.gerenciar',
	'clientes.bloquear',
	'excluir',
];

function permissoesDoCargo(cargo) {
	if (cargo === 'direcao') return TODAS;
	if (typeof cargo === 'string' && Object.hasOwn(PERMISSOES_POR_CARGO, cargo)) {
		return PERMISSOES_POR_CARGO[cargo];
	}
	return [];
}

function temPermissao(cargo, permissao) {
	return permissoesDoCargo(cargo).includes(permissao);
}

module.exports = { permissoesDoCargo, temPermissao };