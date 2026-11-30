const pool = require('../config/db');

const LIMITE_FAVORITOS = 100;

function lerId(valor) {
	return /^\d{1,10}$/.test(valor) ? Number(valor) : null;
}

async function listar(req, res) {
	try {
		const [linhas] = await pool.query(
			`SELECT p.id, p.nome, p.preco, p.preco_promocional, p.imagem_url,
              COALESCE(p.preco_promocional, p.preco) AS preco_final,
              COALESCE(e.estoque_total, 0) AS estoque_total
         FROM favoritos f
         JOIN produtos p ON p.id = f.produto_id AND p.ativo = TRUE
         LEFT JOIN (
           SELECT produto_id, SUM(estoque) AS estoque_total
             FROM produto_variacoes
            GROUP BY produto_id
         ) e ON e.produto_id = p.id
        WHERE f.usuario_id = ?
        ORDER BY f.criado_em DESC`,
			[req.usuario.id],
		);

		return res.json(
			linhas.map((p) => ({
				id: p.id,
				nome: p.nome,
				preco: Number(p.preco),
				precoPromocional:
					p.preco_promocional === null ? null : Number(p.preco_promocional),
				precoFinal: Number(p.preco_final),
				imagem: p.imagem_url,
				esgotado: Number(p.estoque_total) === 0,
			})),
		);
	} catch (erro) {
		console.error('Erro ao listar favoritos:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível carregar os favoritos.' });
	}
}

async function ids(req, res) {
	try {
		const [linhas] = await pool.query(
			`SELECT f.produto_id
         FROM favoritos f
         JOIN produtos p ON p.id = f.produto_id AND p.ativo = TRUE
        WHERE f.usuario_id = ?`,
			[req.usuario.id],
		);
		return res.json(linhas.map((l) => l.produto_id));
	} catch (erro) {
		console.error('Erro ao listar ids de favoritos:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível carregar os favoritos.' });
	}
}

async function adicionar(req, res) {
	const produtoId = lerId(req.params.produtoId);
	if (!produtoId)
		return res.status(404).json({ erro: 'Produto não encontrado.' });

	try {
		const [[produto]] = await pool.query(
			'SELECT id FROM produtos WHERE id = ? AND ativo = TRUE',
			[produtoId],
		);
		if (!produto)
			return res.status(404).json({ erro: 'Produto não encontrado.' });

		const [[{ total }]] = await pool.query(
			'SELECT COUNT(*) AS total FROM favoritos WHERE usuario_id = ?',
			[req.usuario.id],
		);
		if (total >= LIMITE_FAVORITOS) {
			return res
				.status(409)
				.json({
					erro: `Você atingiu o limite de ${LIMITE_FAVORITOS} favoritos.`,
				});
		}

		await pool.query(
			'INSERT IGNORE INTO favoritos (usuario_id, produto_id) VALUES (?, ?)',
			[req.usuario.id, produtoId],
		);
		return res.status(204).end();
	} catch (erro) {
		console.error('Erro ao adicionar favorito:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível salvar o favorito.' });
	}
}

async function remover(req, res) {
	const produtoId = lerId(req.params.produtoId);
	if (!produtoId)
		return res.status(404).json({ erro: 'Produto não encontrado.' });

	try {
		await pool.query(
			'DELETE FROM favoritos WHERE usuario_id = ? AND produto_id = ?',
			[req.usuario.id, produtoId],
		);
		return res.status(204).end();
	} catch (erro) {
		console.error('Erro ao remover favorito:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível remover o favorito.' });
	}
}

module.exports = { listar, ids, adicionar, remover };
