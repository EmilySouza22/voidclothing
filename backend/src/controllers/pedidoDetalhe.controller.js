const db = require('../config/db');

async function detalhe(req, res) {
	if (!/^\d{1,10}$/.test(req.params.id)) {
		return res.status(404).json({ erro: 'Pedido não encontrado.' });
	}

	const id = Number(req.params.id);

	try {
		const [[pedido]] = await db.execute(
			`SELECT id, cliente_id, endereco_id, subtotal, frete, total, status, codigo_rastreio, criado_em,
              separado_em, enviado_em, entregue_em, cancelado_em
         FROM pedidos
        WHERE id = ? AND cliente_id = ?`,
			[id, req.usuario.id],
		);

		if (!pedido) {
			return res.status(404).json({ erro: 'Pedido não encontrado.' });
		}

		const [itens] = await db.execute(
			`SELECT pi.id, pi.quantidade, pi.preco_unitario, pr.nome, pr.imagem_url, v.tamanho
         FROM pedido_itens pi
         JOIN produto_variacoes v ON v.id = pi.variacao_id
         JOIN produtos pr ON pr.id = v.produto_id
        WHERE pi.pedido_id = ?
        ORDER BY pi.id`,
			[id],
		);

		const [[endereco]] = await db.execute(
			`SELECT cep, logradouro, numero, complemento, bairro, cidade, estado
         FROM enderecos
        WHERE id = ? AND usuario_id = ?`,
			[pedido.endereco_id, pedido.cliente_id],
		);

		const [[pagamento]] = await db.execute(
			'SELECT metodo, pago_em FROM pagamentos WHERE pedido_id = ?',
			[id],
		);

		return res.json({
			id: pedido.id,
			status: pedido.status,
			criado_em: pedido.criado_em,
			codigo_rastreio: pedido.codigo_rastreio,
			itens: itens.map((i) => ({
				id: i.id,
				nome: i.nome,
				imagem_url: i.imagem_url,
				tamanho: i.tamanho,
				quantidade: Number(i.quantidade),
				preco: Number(i.preco_unitario),
			})),
			subtotal: Number(pedido.subtotal),
			frete: Number(pedido.frete),
			desconto: 0,
			total: Number(pedido.total),
			endereco: endereco || null,
			pagamento: pagamento ? { forma: pagamento.metodo, final: null } : null,
			datas: {
				pago: pagamento ? pagamento.pago_em : null,
				em_separacao: pedido.separado_em,
				enviado: pedido.enviado_em,
				entregue: pedido.entregue_em,
				cancelado: pedido.cancelado_em,
			},
		});
	} catch (erro) {
		console.error('Erro ao carregar pedido:', erro);
		return res.status(500).json({ erro: 'Erro no servidor. Tente novamente.' });
	}
}

module.exports = { detalhe };
