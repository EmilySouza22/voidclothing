const jwt = require('jsonwebtoken');
const db = require('../config/db');

module.exports = async function autenticar(req, res, next) {
	const cabecalho = req.headers.authorization;

	if (typeof cabecalho !== 'string' || cabecalho.length > 2048) {
		return res.status(401).json({ erro: 'Faça login para continuar.' });
	}

	const [tipo, token, ...resto] = cabecalho.split(' ');

	if (tipo !== 'Bearer' || !token || resto.length) {
		return res.status(401).json({ erro: 'Faça login para continuar.' });
	}

	let dados;
	try {
		dados = jwt.verify(token, process.env.JWT_SECRET, {
			algorithms: ['HS256'],
		});
	} catch {
		return res
			.status(401)
			.json({ erro: 'Sessão expirada. Faça login novamente.' });
	}

	if (!dados || !Number.isInteger(dados.id) || dados.id < 1) {
		return res
			.status(401)
			.json({ erro: 'Sessão inválida. Faça login novamente.' });
	}

	const versaoDoToken = Number.isInteger(dados.v) ? dados.v : 0;

	try {
		const [linhas] = await db.execute(
			'SELECT id, perfil, cargo, versao_token FROM usuarios WHERE id = ? AND ativo = TRUE',
			[dados.id],
		);

		if (!linhas[0] || linhas[0].versao_token !== versaoDoToken) {
			return res
				.status(401)
				.json({ erro: 'Sessão inválida. Faça login novamente.' });
		}

		req.usuario = {
			id: linhas[0].id,
			perfil: linhas[0].perfil,
			cargo: linhas[0].cargo,
		};
		return next();
	} catch (erro) {
		console.error('Erro ao validar sessão:', erro);
		return res.status(500).json({ erro: 'Erro no servidor. Tente novamente.' });
	}
};
