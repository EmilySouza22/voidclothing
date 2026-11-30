const { temPermissao } = require('../utils/permissoes');

module.exports = function exigirPermissao(...necessarias) {
	return (req, res, next) => {
		const usuario = req.usuario;
		const autorizado =
			usuario &&
			usuario.perfil !== 'cliente' &&
			necessarias.every((permissao) => temPermissao(usuario.cargo, permissao));

		if (!autorizado) {
			return res
				.status(403)
				.json({ erro: 'Você não tem permissão para isso.' });
		}
		return next();
	};
};
