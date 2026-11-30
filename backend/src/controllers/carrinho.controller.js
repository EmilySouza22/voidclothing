const pool = require('../config/db');
const { corpoValido } = require('../utils/validacao');

const QUANTIDADE_MAXIMA = 10;
const ITENS_MAXIMOS = 30;

function lerIdCorpo(valor) {
	return Number.isInteger(valor) && valor > 0 && valor <= 2147483647
		? valor
		: null;
}

function lerIdParam(valor) {
	return /^\d{1,10}$/.test(valor) ? Number(valor) : null;
}

function lerQuantidade(valor) {
	return Number.isInteger(valor) && valor >= 1 && valor <= QUANTIDADE_MAXIMA
		? valor
		: null;
}

function arredondar(valor) {
	return Math.round(valor * 100) / 100;
}

async function buscarVariacao(conexao, variacaoId) {
	const [[variacao]] = await conexao.query(
		`SELECT v.id, v.estoque
       FROM produto_variacoes v
       JOIN produtos p ON p.id = v.produto_id AND p.ativo = TRUE
      WHERE v.id = ?
      FOR UPDATE`,
		[variacaoId],
	);
	return variacao || null;
}

async function listar(req, res) {
	try {
		const [linhas] = await pool.query(
			`SELECT ci.variacao_id, ci.quantidade, v.tamanho, v.cor, v.estoque,
              p.id AS produto_id, p.nome, p.imagem_url, p.ativo, p.preco,
              COALESCE(p.preco_promocional, p.preco) AS preco_unitario
         FROM carrinho_itens ci
         JOIN produto_variacoes v ON v.id = ci.variacao_id
         JOIN produtos p ON p.id = v.produto_id
        WHERE ci.usuario_id = ?
        ORDER BY ci.id DESC`,
			[req.usuario.id],
		);

		const itens = linhas.map((l) => {
			const precoUnitario = Number(l.preco_unitario);
			const disponivel = Boolean(l.ativo) && l.estoque > 0;
			return {
				variacaoId: l.variacao_id,
				produtoId: l.produto_id,
				nome: l.nome,
				imagem: l.imagem_url,
				tamanho: l.tamanho,
				cor: l.cor,
				quantidade: l.quantidade,
				precoUnitario,
				precoOriginal: Number(l.preco),
				subtotal: arredondar(precoUnitario * l.quantidade),
				disponivel,
				estoqueInsuficiente: disponivel && l.quantidade > l.estoque,
			};
		});

		const validos = itens.filter((i) => i.disponivel && !i.estoqueInsuficiente);

		return res.json({
			itens,
			resumo: {
				quantidade: itens.reduce((soma, i) => soma + i.quantidade, 0),
				subtotal: arredondar(validos.reduce((soma, i) => soma + i.subtotal, 0)),
				podeFinalizar: itens.length > 0 && validos.length === itens.length,
			},
		});
	} catch (erro) {
		console.error('Erro ao carregar carrinho:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível carregar o carrinho.' });
	}
}

async function adicionar(req, res) {
	const corpo = req.body;
	if (!corpoValido(corpo))
		return res.status(400).json({ erro: 'Requisição inválida.' });

	const variacaoId = lerIdCorpo(corpo.variacaoId);
	const quantidade = lerQuantidade(corpo.quantidade);

	if (!variacaoId || !quantidade) {
		return res
			.status(400)
			.json({
				erro: `Informe um produto e uma quantidade entre 1 e ${QUANTIDADE_MAXIMA}.`,
			});
	}

	const usuarioId = req.usuario.id;
	const conexao = await pool.getConnection();

	try {
		await conexao.beginTransaction();

		const variacao = await buscarVariacao(conexao, variacaoId);
		if (!variacao) {
			await conexao.rollback();
			return res.status(404).json({ erro: 'Produto não encontrado.' });
		}

		const [[existente]] = await conexao.query(
			'SELECT quantidade FROM carrinho_itens WHERE usuario_id = ? AND variacao_id = ? FOR UPDATE',
			[usuarioId, variacaoId],
		);

		if (!existente) {
			const [[{ total }]] = await conexao.query(
				'SELECT COUNT(*) AS total FROM carrinho_itens WHERE usuario_id = ?',
				[usuarioId],
			);
			if (total >= ITENS_MAXIMOS) {
				await conexao.rollback();
				return res
					.status(409)
					.json({
						erro: `Seu carrinho atingiu o limite de ${ITENS_MAXIMOS} produtos diferentes.`,
					});
			}
		}

		const novaQuantidade = (existente ? existente.quantidade : 0) + quantidade;

		if (novaQuantidade > QUANTIDADE_MAXIMA) {
			await conexao.rollback();
			return res
				.status(409)
				.json({ erro: `Limite de ${QUANTIDADE_MAXIMA} unidades por produto.` });
		}

		if (novaQuantidade > variacao.estoque) {
			await conexao.rollback();
			return res
				.status(409)
				.json({ erro: 'Quantidade indisponível em estoque.' });
		}

		if (existente) {
			await conexao.query(
				'UPDATE carrinho_itens SET quantidade = ? WHERE usuario_id = ? AND variacao_id = ?',
				[novaQuantidade, usuarioId, variacaoId],
			);
		} else {
			await conexao.query(
				'INSERT INTO carrinho_itens (usuario_id, variacao_id, quantidade) VALUES (?, ?, ?)',
				[usuarioId, variacaoId, novaQuantidade],
			);
		}

		await conexao.commit();
		return res.status(201).json({ quantidade: novaQuantidade });
	} catch (erro) {
		await conexao.rollback();
		console.error('Erro ao adicionar ao carrinho:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível adicionar o produto.' });
	} finally {
		conexao.release();
	}
}

async function atualizar(req, res) {
	const variacaoId = lerIdParam(req.params.variacaoId);
	const quantidade = corpoValido(req.body)
		? lerQuantidade(req.body.quantidade)
		: null;

	if (!variacaoId)
		return res.status(404).json({ erro: 'Item não encontrado.' });
	if (!quantidade) {
		return res
			.status(400)
			.json({ erro: `A quantidade deve ser entre 1 e ${QUANTIDADE_MAXIMA}.` });
	}

	const usuarioId = req.usuario.id;
	const conexao = await pool.getConnection();

	try {
		await conexao.beginTransaction();

		const [[item]] = await conexao.query(
			'SELECT id FROM carrinho_itens WHERE usuario_id = ? AND variacao_id = ? FOR UPDATE',
			[usuarioId, variacaoId],
		);

		if (!item) {
			await conexao.rollback();
			return res.status(404).json({ erro: 'Item não encontrado.' });
		}

		const variacao = await buscarVariacao(conexao, variacaoId);
		if (!variacao) {
			await conexao.rollback();
			return res
				.status(409)
				.json({ erro: 'Este produto não está mais disponível.' });
		}

		if (quantidade > variacao.estoque) {
			await conexao.rollback();
			return res
				.status(409)
				.json({ erro: 'Quantidade indisponível em estoque.' });
		}

		await conexao.query(
			'UPDATE carrinho_itens SET quantidade = ? WHERE usuario_id = ? AND variacao_id = ?',
			[quantidade, usuarioId, variacaoId],
		);

		await conexao.commit();
		return res.json({ quantidade });
	} catch (erro) {
		await conexao.rollback();
		console.error('Erro ao atualizar carrinho:', erro);
		return res.status(500).json({ erro: 'Não foi possível atualizar o item.' });
	} finally {
		conexao.release();
	}
}

async function remover(req, res) {
	const variacaoId = lerIdParam(req.params.variacaoId);
	if (!variacaoId)
		return res.status(404).json({ erro: 'Item não encontrado.' });

	try {
		await pool.query(
			'DELETE FROM carrinho_itens WHERE usuario_id = ? AND variacao_id = ?',
			[req.usuario.id, variacaoId],
		);
		return res.status(204).end();
	} catch (erro) {
		console.error('Erro ao remover do carrinho:', erro);
		return res.status(500).json({ erro: 'Não foi possível remover o item.' });
	}
}

module.exports = { listar, adicionar, atualizar, remover };
