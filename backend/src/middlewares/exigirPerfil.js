module.exports = function exigirPerfil(...perfisPermitidos) {
	return (req, res, next) => {
		if (!req.usuario || !perfisPermitidos.includes(req.usuario.perfil)) {
			return res
				.status(403)
				.json({ erro: 'Você não tem permissão para isso.' });
		}
		return next();
	};
};
