const pool = require('../config/db');
const { corpoValido } = require('../utils/validacao');
const { calcularFrete } = require('../utils/frete');
const { carregarConfiguracoes } = require('../utils/configuracoes');
const { PRAZO_PAGAMENTO_HORAS } = require('../services/pedidosExpirados');

const METODOS = ['pix', 'cartao_credito', 'cartao_debito'];
const INDISPONIVEL = 'Alguns itens ficaram indisponíveis. Revise seu carrinho.';
const LIMITE_PEDIDOS_ABERTOS = 3;

const reais = (centavos) => centavos / 100;

function lerIdTexto(valor) {
	return typeof valor === 'string' && /^\d{1,10}$/.test(valor)
		? Number(valor)
		: null;
}

function lerIdNumero(valor) {
	return Number.isInteger(valor) && valor > 0 && valor <= 2147483647
		? valor
		: null;
}

async function carregarItens(executor, usuarioId, travar) {
	const [linhas] = await executor.query(
		`SELECT ci.variacao_id, ci.quantidade, v.tamanho, v.cor, v.estoque,
		        p.id AS produto_id, p.nome, p.imagem_url, p.ativo,
		        COALESCE(p.preco_promocional, p.preco) AS preco_unitario, p.preco AS preco_original
		   FROM carrinho_itens ci
		   JOIN produto_variacoes v ON v.id = ci.variacao_id
		   JOIN produtos p ON p.id = v.produto_id
		  WHERE ci.usuario_id = ?
		  ORDER BY ci.id${travar ? ' FOR UPDATE' : ''}`,
		[usuarioId],
	);

	return linhas.map((l) => ({
		variacaoId: l.variacao_id,
		produtoId: l.produto_id,
		nome: l.nome,
		imagem: l.imagem_url,
		tamanho: l.tamanho,
		cor: l.cor,
		quantidade: l.quantidade,
		precoCentavos: Math.round(Number(l.preco_unitario) * 100),
		precoOriginalCentavos: Math.round(Number(l.preco_original) * 100),
		disponivel: Boolean(l.ativo) && l.estoque >= l.quantidade,
	}));
}

function calcularConta(itens, estado, configuracoes) {
	const subtotal = itens.reduce(
		(soma, i) => soma + i.precoCentavos * i.quantidade,
		0,
	);
	const frete = calcularFrete(estado, subtotal, configuracoes);
	return {
		subtotal,
		frete,
		total: frete ? subtotal + frete.centavos : subtotal,
	};
}

async function previa(req, res) {
	const enderecoId = lerIdTexto(req.query.enderecoId);
	if (!enderecoId)
		return res.status(400).json({ erro: 'Escolha um endereço de entrega.' });

	try {
		const [[endereco]] = await pool.query(
			'SELECT id, estado FROM enderecos WHERE id = ? AND usuario_id = ?',
			[enderecoId, req.usuario.id],
		);
		if (!endereco)
			return res.status(404).json({ erro: 'Endereço não encontrado.' });

		const itens = await carregarItens(pool, req.usuario.id, false);
		const configuracoes = await carregarConfiguracoes();
		const conta = calcularConta(itens, endereco.estado, configuracoes);

		return res.json({
			itens: itens.map((i) => ({
				variacaoId: i.variacaoId,
				produtoId: i.produtoId,
				nome: i.nome,
				imagem: i.imagem,
				tamanho: i.tamanho,
				cor: i.cor,
				quantidade: i.quantidade,
				precoUnitario: reais(i.precoCentavos),
				subtotal: reais(i.precoCentavos * i.quantidade),
				disponivel: i.disponivel,
			})),
			subtotal: reais(conta.subtotal),
			frete: conta.frete ? reais(conta.frete.centavos) : null,
			prazo: conta.frete ? conta.frete.prazo : null,
			faltaParaFreteGratis: conta.frete
				? reais(conta.frete.faltaParaGratisCentavos)
				: 0,
			total: reais(conta.total),
			podeFinalizar:
				itens.length > 0 &&
				itens.every((i) => i.disponivel) &&
				Boolean(conta.frete),
		});
	} catch (erro) {
		console.error('Erro ao calcular prévia do pedido:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível calcular o pedido.' });
	}
}

async function criar(req, res) {
	const corpo = req.body;
	if (!corpoValido(corpo))
		return res.status(400).json({ erro: 'Requisição inválida.' });

	const enderecoId = lerIdNumero(corpo.enderecoId);
	const metodo =
		typeof corpo.metodo === 'string' && METODOS.includes(corpo.metodo)
			? corpo.metodo
			: null;

	if (!enderecoId || !metodo) {
		return res
			.status(400)
			.json({ erro: 'Escolha um endereço e uma forma de pagamento.' });
	}

	const usuarioId = req.usuario.id;

	let configuracoes;
	try {
		configuracoes = await carregarConfiguracoes();
	} catch (erro) {
		console.error('Erro ao carregar configurações:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível finalizar o pedido. Nada foi cobrado.' });
	}

	const conexao = await pool.getConnection();
	try {
		await conexao.beginTransaction();

		await conexao.query('SELECT id FROM usuarios WHERE id = ? FOR UPDATE', [
			usuarioId,
		]);

		const [[{ abertos }]] = await conexao.query(
			`SELECT COUNT(*) AS abertos
			   FROM pedidos
			  WHERE cliente_id = ?
			    AND status = 'aguardando_pagamento'
			    AND criado_em >= NOW() - INTERVAL ? HOUR`,
			[usuarioId, PRAZO_PAGAMENTO_HORAS],
		);

		if (abertos >= LIMITE_PEDIDOS_ABERTOS) {
			await conexao.rollback();
			return res.status(409).json({
				erro: `Você já tem ${LIMITE_PEDIDOS_ABERTOS} pedidos aguardando pagamento. Conclua o pagamento de um deles antes de fazer outro (pedidos não pagos são cancelados em ${PRAZO_PAGAMENTO_HORAS} horas).`,
			});
		}

		const [[endereco]] = await conexao.query(
			'SELECT id, estado FROM enderecos WHERE id = ? AND usuario_id = ?',
			[enderecoId, usuarioId],
		);

		if (!endereco) {
			await conexao.rollback();
			return res.status(404).json({ erro: 'Endereço não encontrado.' });
		}

		const itens = await carregarItens(conexao, usuarioId, true);

		if (!itens.length) {
			await conexao.rollback();
			return res.status(409).json({ erro: 'Seu carrinho está vazio.' });
		}

		if (itens.some((i) => !i.disponivel)) {
			await conexao.rollback();
			return res.status(409).json({ erro: INDISPONIVEL });
		}

		const conta = calcularConta(itens, endereco.estado, configuracoes);

		if (!conta.frete) {
			await conexao.rollback();
			return res
				.status(400)
				.json({ erro: 'Não conseguimos calcular o frete para este endereço.' });
		}

		const [pedido] = await conexao.query(
			`INSERT INTO pedidos (cliente_id, endereco_id, subtotal, frete, total, status)
			 VALUES (?, ?, ?, ?, ?, 'aguardando_pagamento')`,
			[
				usuarioId,
				endereco.id,
				reais(conta.subtotal),
				reais(conta.frete.centavos),
				reais(conta.total),
			],
		);

		const pedidoId = pedido.insertId;

		await conexao.query(
			'INSERT INTO pedido_itens (pedido_id, variacao_id, quantidade, preco_unitario, preco_original) VALUES ?',
			[
				itens.map((i) => [
					pedidoId,
					i.variacaoId,
					i.quantidade,
					reais(i.precoCentavos),
					reais(i.precoOriginalCentavos),
				]),
			],
		);

		for (const item of itens) {
			const [resultado] = await conexao.query(
				'UPDATE produto_variacoes SET estoque = estoque - ? WHERE id = ? AND estoque >= ?',
				[item.quantidade, item.variacaoId, item.quantidade],
			);
			if (resultado.affectedRows !== 1) {
				await conexao.rollback();
				return res.status(409).json({ erro: INDISPONIVEL });
			}
		}

		await conexao.query(
			"INSERT INTO pagamentos (pedido_id, metodo, status, valor) VALUES (?, ?, 'pendente', ?)",
			[pedidoId, metodo, reais(conta.total)],
		);

		await conexao.query('DELETE FROM carrinho_itens WHERE usuario_id = ?', [
			usuarioId,
		]);

		await conexao.commit();
		return res.status(201).json({ id: pedidoId, total: reais(conta.total) });
	} catch (erro) {
		await conexao.rollback();
		console.error('Erro ao criar pedido:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível finalizar o pedido. Nada foi cobrado.' });
	} finally {
		conexao.release();
	}
}

module.exports = { previa, criar };
