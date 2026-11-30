const { temPermissao } = require('../utils/permissoes');
const db = require('../config/db');

const STATUS_FORA_DAS_VENDAS = "('aguardando_pagamento', 'cancelado')";
const LIMITE_ESTOQUE_BAIXO = 5;
const PERIODOS_VALIDOS = [7, 30, 90];
const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function variacao(atual, anterior) {
	if (!anterior) return null;
	return Math.round(((atual - anterior) / anterior) * 1000) / 10;
}

function chaveDia(data) {
	const m = String(data.getMonth() + 1).padStart(2, '0');
	const d = String(data.getDate()).padStart(2, '0');
	return `${data.getFullYear()}-${m}-${d}`;
}

async function buscarVendasSemana() {
	const [linhas] = await db.execute(
		`SELECT DATE_FORMAT(criado_em, '%Y-%m-%d') AS dia, SUM(total) AS total
		   FROM pedidos
		  WHERE status NOT IN ${STATUS_FORA_DAS_VENDAS}
		    AND criado_em >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
		  GROUP BY dia`,
	);
	const totalPorDia = new Map(linhas.map((l) => [l.dia, Number(l.total)]));

	const semana = [];
	for (let i = 6; i >= 0; i--) {
		const data = new Date();
		data.setDate(data.getDate() - i);
		semana.push({
			dia: DIAS_SEMANA[data.getDay()],
			total: totalPorDia.get(chaveDia(data)) || 0,
		});
	}
	return semana;
}

async function painel(req, res) {
	try {
		const podeVerFinanceiro = temPermissao(req.usuario.cargo, 'financeiro.ver');

		const pedido = Number(req.query.dias);
		const dias = PERIODOS_VALIDOS.includes(pedido) ? pedido : 30;

		const [[pedidosAgg]] = await db.execute(
			`SELECT
			   COALESCE(SUM(CASE WHEN criado_em >= DATE_SUB(NOW(), INTERVAL ${dias} DAY) THEN total END), 0) AS vendas_atual,
			   COUNT(CASE WHEN criado_em >= DATE_SUB(NOW(), INTERVAL ${dias} DAY) THEN 1 END) AS pedidos_atual,
			   COALESCE(SUM(CASE WHEN criado_em < DATE_SUB(NOW(), INTERVAL ${dias} DAY) THEN total END), 0) AS vendas_anterior,
			   COUNT(CASE WHEN criado_em < DATE_SUB(NOW(), INTERVAL ${dias} DAY) THEN 1 END) AS pedidos_anterior
			 FROM pedidos
			WHERE status NOT IN ${STATUS_FORA_DAS_VENDAS}
			  AND criado_em >= DATE_SUB(NOW(), INTERVAL ${dias * 2} DAY)`,
		);

		const pedidosAtual = Number(pedidosAgg.pedidos_atual);
		const pedidosAnterior = Number(pedidosAgg.pedidos_anterior);

		const [[clientesAgg]] = await db.execute(
			`SELECT
			   COUNT(CASE WHEN criado_em >= DATE_SUB(NOW(), INTERVAL ${dias} DAY) THEN 1 END) AS atual,
			   COUNT(CASE WHEN criado_em < DATE_SUB(NOW(), INTERVAL ${dias} DAY) THEN 1 END) AS anterior
			 FROM usuarios
			WHERE perfil = 'cliente'
			  AND criado_em >= DATE_SUB(NOW(), INTERVAL ${dias * 2} DAY)`,
		);

		const [pedidosRecentes] = await db.execute(
			`SELECT p.id, p.status, p.criado_em,
			        (SELECT pr.imagem_url
			           FROM pedido_itens pi
			           JOIN produto_variacoes v ON v.id = pi.variacao_id
			           JOIN produtos pr ON pr.id = v.produto_id
			          WHERE pi.pedido_id = p.id
			          ORDER BY pi.id
			          LIMIT 1) AS imagem_url
			   FROM pedidos p
			  ORDER BY p.criado_em DESC
			  LIMIT 4`,
		);

		const [estoqueBaixo] = await db.execute(
			`SELECT v.id, pr.nome, v.tamanho, v.estoque, pr.imagem_url
			   FROM produto_variacoes v
			   JOIN produtos pr ON pr.id = v.produto_id
			  WHERE v.estoque <= ?
			  ORDER BY v.estoque ASC, pr.nome ASC
			  LIMIT 5`,
			[LIMITE_ESTOQUE_BAIXO],
		);

		const resposta = {
			financeiro: podeVerFinanceiro,
			pedidosRealizados: pedidosAtual,
			variacaoPedidos: variacao(pedidosAtual, pedidosAnterior),
			novosClientes: Number(clientesAgg.atual),
			variacaoClientes: variacao(
				Number(clientesAgg.atual),
				Number(clientesAgg.anterior),
			),
			pedidosRecentes,
			estoqueBaixo,
		};

		if (podeVerFinanceiro) {
			const vendasAtual = Number(pedidosAgg.vendas_atual);
			const vendasAnterior = Number(pedidosAgg.vendas_anterior);
			const ticketAtual = pedidosAtual ? vendasAtual / pedidosAtual : 0;
			const ticketAnterior = pedidosAnterior
				? vendasAnterior / pedidosAnterior
				: 0;

			resposta.totalVendas = vendasAtual;
			resposta.variacaoVendas = variacao(vendasAtual, vendasAnterior);
			resposta.ticketMedio = Math.round(ticketAtual * 100) / 100;
			resposta.variacaoTicket = variacao(ticketAtual, ticketAnterior);
			resposta.vendasSemana = await buscarVendasSemana();
		}

		return res.json(resposta);
	} catch (err) {
		console.error(err);
		return res.status(500).json({ erro: 'Erro no servidor. Tente novamente.' });
	}
}

module.exports = { painel };
