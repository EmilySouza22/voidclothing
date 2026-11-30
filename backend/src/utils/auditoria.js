const pool = require('../config/db');

async function registrarAuditoria(
	executor,
	{ usuarioId, acao, entidade, entidadeId = null, detalhes = null },
) {
	const texto =
		detalhes === null ? null : JSON.stringify(detalhes).slice(0, 2000);
	await (executor || pool).query(
		'INSERT INTO registros_auditoria (usuario_id, acao, entidade, entidade_id, detalhes) VALUES (?, ?, ?, ?, ?)',
		[usuarioId, acao, entidade, entidadeId, texto],
	);
}

module.exports = { registrarAuditoria };
