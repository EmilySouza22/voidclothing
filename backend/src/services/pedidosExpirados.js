const pool = require('../config/db');

// Regra definida com o cliente: pedido não pago em 24 horas é cancelado
// e as peças voltam para o estoque.
const PRAZO_PAGAMENTO_HORAS = 24;

// De quanto em quanto tempo o servidor procura pedidos vencidos
const INTERVALO_MINUTOS = 10;

// Quantos pedidos cancelar por rodada (evita uma transação gigante)
const LOTE = 100;

async function cancelarPedidosExpirados() {
    // Fica dentro do try: se o banco estiver fora do ar, só registra o erro
    // e tenta de novo na próxima rodada, sem derrubar o servidor.
    let conexao;
    try {
        conexao = await pool.getConnection();
        await conexao.beginTransaction();

        // FOR UPDATE trava esses pedidos: ninguém aprova o pagamento de um pedido
        // enquanto ele está sendo cancelado aqui.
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

        // Devolve as peças. O SUM agrupa a mesma peça que aparece em pedidos diferentes,
        // senão o MySQL somaria só uma vez.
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
            "UPDATE pedidos SET status = 'cancelado' WHERE id IN (?)",
            [ids],
        );

        // O pagamento pendente vira "recusado": assim ninguém aprova depois
        // o pagamento de um pedido cujas peças já voltaram para o estoque.
        await conexao.query(
            "UPDATE pagamentos SET status = 'recusado' WHERE pedido_id IN (?) AND status = 'pendente'",
            [ids],
        );

        await conexao.commit();
        console.log(`Pedidos cancelados por falta de pagamento: ${ids.join(', ')}`);
        return ids.length;
    } catch (erro) {
        if (conexao) await conexao.rollback().catch(() => { });
        console.error('Erro ao cancelar pedidos expirados:', erro.message);
        return 0;
    } finally {
        if (conexao) conexao.release();
    }
}

// Roda uma vez quando o servidor sobe e depois a cada INTERVALO_MINUTOS
function iniciarCancelamentoAutomatico() {
    cancelarPedidosExpirados();
    setInterval(cancelarPedidosExpirados, INTERVALO_MINUTOS * 60 * 1000);
}

module.exports = {
    PRAZO_PAGAMENTO_HORAS,
    cancelarPedidosExpirados,
    iniciarCancelamentoAutomatico,
};