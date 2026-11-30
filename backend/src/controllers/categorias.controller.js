const pool = require('../config/db');

async function listar(req, res) {
	try {
		const [categorias] = await pool.query(
			'SELECT id, nome, descricao FROM categorias ORDER BY nome',
		);
		return res.json(categorias);
	} catch (erro) {
		console.error('Erro ao listar categorias:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível carregar as categorias' });
	}
}

module.exports = { listar };
