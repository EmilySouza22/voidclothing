const pool = require('../config/db');

const PRAZO_PAGAMENTO_HORAS = 24;
const INTERVALO_MINUTOS = 10;
const LOTE = 100;

async function cancelarPedidosExpirados() {
	let conexao;
	try {
		conexao = await pool.getConnection();
		await conexao.beginTransaction();

		const [vencidos] = await conexao.query(
			`SELECT id
			   FROM pedidos
			  WHERE status = 'aguardando_pagamento'
			    AND criado_em < NOW() - INTERVAL ? HOUR
			  ORDER BY id
			  LIMIT ?
			  FOR UPDATE`,
			[PRAZO_PAGAMENTO_HORAS, LOTE],
		);

		if (!vencidos.length) {
			await conexao.rollback();
			return 0;
		}

		const ids = vencidos.map((p) => p.id);

		await conexao.query(
			`UPDATE produto_variacoes v
			   JOIN (SELECT variacao_id, SUM(quantidade) AS quantidade
			           FROM pedido_itens
			          WHERE pedido_id IN (?)
			          GROUP BY variacao_id) devolvido ON devolvido.variacao_id = v.id
			    SET v.estoque = v.estoque + devolvido.quantidade`,
			[ids],
		);

		await conexao.query(
			"UPDATE pedidos SET status = 'cancelado', cancelado_em = NOW() WHERE id IN (?)",
			[ids],
		);

		await conexao.query(
			"UPDATE pagamentos SET status = 'recusado' WHERE pedido_id IN (?) AND status = 'pendente'",
			[ids],
		);

		await conexao.commit();
		console.log(`Pedidos cancelados por falta de pagamento: ${ids.join(', ')}`);
		return ids.length;
	} catch (erro) {
		if (conexao) await conexao.rollback().catch(() => {});
		console.error('Erro ao cancelar pedidos expirados:', erro.message);
		return 0;
	} finally {
		if (conexao) conexao.release();
	}
}

function iniciarCancelamentoAutomatico() {
	cancelarPedidosExpirados();
	setInterval(cancelarPedidosExpirados, INTERVALO_MINUTOS * 60 * 1000);
}

module.exports = {
	PRAZO_PAGAMENTO_HORAS,
	cancelarPedidosExpirados,
	iniciarCancelamentoAutomatico,
};
