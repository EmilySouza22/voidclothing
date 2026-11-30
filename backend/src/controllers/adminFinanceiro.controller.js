const pool = require('../config/db');
const { Invalido, responderErro } = require('../utils/entrada');

const STATUS_VENDA = ['pago', 'em_separacao', 'enviado', 'entregue'];
const PERIODOS = { 7: 7, 30: 30, 90: 90 };
const FORMATOS = { dia: '%Y-%m-%d', mes: '%Y-%m' };
const MESES = [
	'jan',
	'fev',
	'mar',
	'abr',
	'mai',
	'jun',
	'jul',
	'ago',
	'set',
	'out',
	'nov',
	'dez',
];
const DIA_MS = 86400000;

function chave(data) {
	const m = String(data.getMonth() + 1).padStart(2, '0');
	const d = String(data.getDate()).padStart(2, '0');
	return `${data.getFullYear()}-${m}-${d}`;
}

function somarDias(data, dias) {
	const copia = new Date(data);
	copia.setDate(copia.getDate() + dias);
	return copia;
}

function lerData(texto) {
	if (typeof texto !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texto))
		throw new Invalido('Período inválido.');
	const [ano, mes, dia] = texto.split('-').map(Number);
	const data = new Date(ano, mes - 1, dia);
	if (
		data.getFullYear() !== ano ||
		data.getMonth() !== mes - 1 ||
		data.getDate() !== dia
	) {
		throw new Invalido('Período inválido.');
	}
	return data;
}

function lerPeriodo(query) {
	const periodo = typeof query.periodo === 'string' ? query.periodo : '30';
	const hoje = new Date();
	hoje.setHours(0, 0, 0, 0);

	let inicio;
	let fim = hoje;

	if (Object.hasOwn(PERIODOS, periodo)) {
		inicio = somarDias(hoje, -(PERIODOS[periodo] - 1));
	} else if (periodo === 'ano') {
		inicio = new Date(hoje.getFullYear(), 0, 1);
	} else if (periodo === 'personalizado') {
		inicio = lerData(query.inicio);
		fim = lerData(query.fim);
		if (fim > hoje) fim = hoje;
		if (inicio > fim)
			throw new Invalido('A data inicial deve ser anterior à final.');
		if ((fim - inicio) / DIA_MS > 366)
			throw new Invalido('O período pode ter no máximo 1 ano.');
	} else {
		throw new Invalido('Período inválido.');
	}

	const dias = Math.round((fim - inicio) / DIA_MS) + 1;
	const anteriorFim = somarDias(inicio, -1);
	const anteriorInicio = somarDias(anteriorFim, -(dias - 1));

	return {
		inicio,
		fim,
		anteriorInicio,
		anteriorFim,
		agrupamento: dias <= 92 ? 'dia' : 'mes',
	};
}

function variacao(atual, anterior) {
	if (!anterior) return null;
	return Math.round(((atual - anterior) / anterior) * 1000) / 10;
}

const FILTRO_DATA =
	'p.criado_em >= ? AND p.criado_em < DATE_ADD(?, INTERVAL 1 DAY)';

async function totais(inicio, fim) {
	const [[linha]] = await pool.query(
		`SELECT COUNT(*) AS pedidos, COALESCE(SUM(p.total), 0) AS faturamento, COALESCE(SUM(p.frete), 0) AS frete
       FROM pedidos p
      WHERE p.status IN (?) AND ${FILTRO_DATA}`,
		[STATUS_VENDA, chave(inicio), chave(fim)],
	);
	return {
		pedidos: Number(linha.pedidos),
		faturamento: Number(linha.faturamento),
		frete: Number(linha.frete),
	};
}

function montarSerie(linhas, periodo) {
	const mapa = new Map(linhas.map((l) => [l.chave, Number(l.total)]));
	const serie = [];

	if (periodo.agrupamento === 'dia') {
		for (
			let d = new Date(periodo.inicio);
			d <= periodo.fim;
			d = somarDias(d, 1)
		) {
			const k = chave(d);
			serie.push({
				chave: k,
				rotulo: `${k.slice(8)}/${k.slice(5, 7)}`,
				valor: mapa.get(k) || 0,
			});
		}
	} else {
		const d = new Date(
			periodo.inicio.getFullYear(),
			periodo.inicio.getMonth(),
			1,
		);
		while (d <= periodo.fim) {
			const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
			serie.push({
				chave: k,
				rotulo: `${MESES[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`,
				valor: mapa.get(k) || 0,
			});
			d.setMonth(d.getMonth() + 1);
		}
	}

	return serie;
}

async function resumo(req, res) {
	let periodo;
	try {
		periodo = lerPeriodo(req.query);
	} catch (erro) {
		return responderErro(res, erro, 'Período inválido.');
	}

	const datas = [chave(periodo.inicio), chave(periodo.fim)];

	try {
		const [atual, anterior] = await Promise.all([
			totais(periodo.inicio, periodo.fim),
			totais(periodo.anteriorInicio, periodo.anteriorFim),
		]);

		const [
			[[descontos]],
			[[aguardando]],
			[[cancelados]],
			[linhasSerie],
			[porMetodo],
			[maisVendidos],
		] = await Promise.all([
			pool.query(
				`SELECT COALESCE(SUM((pi.preco_original - pi.preco_unitario) * pi.quantidade), 0) AS total
           FROM pedido_itens pi
           JOIN pedidos p ON p.id = pi.pedido_id
          WHERE p.status IN (?) AND ${FILTRO_DATA}
            AND pi.preco_original IS NOT NULL AND pi.preco_original > pi.preco_unitario`,
				[STATUS_VENDA, ...datas],
			),
			pool.query(
				`SELECT COUNT(*) AS quantidade, COALESCE(SUM(p.total), 0) AS valor
           FROM pedidos p WHERE p.status = 'aguardando_pagamento' AND ${FILTRO_DATA}`,
				datas,
			),
			pool.query(
				`SELECT COUNT(*) AS quantidade, COALESCE(SUM(p.total), 0) AS valor
           FROM pedidos p WHERE p.status = 'cancelado' AND ${FILTRO_DATA}`,
				datas,
			),
			pool.query(
				`SELECT DATE_FORMAT(p.criado_em, ?) AS chave, SUM(p.total) AS total
           FROM pedidos p
          WHERE p.status IN (?) AND ${FILTRO_DATA}
          GROUP BY chave`,
				[FORMATOS[periodo.agrupamento], STATUS_VENDA, ...datas],
			),
			pool.query(
				`SELECT pg.metodo, COUNT(*) AS pedidos, COALESCE(SUM(p.total), 0) AS valor
           FROM pedidos p
           JOIN pagamentos pg ON pg.pedido_id = p.id
          WHERE p.status IN (?) AND ${FILTRO_DATA}
          GROUP BY pg.metodo
          ORDER BY valor DESC`,
				[STATUS_VENDA, ...datas],
			),
			pool.query(
				`SELECT pr.id, pr.nome, pr.imagem_url,
                SUM(pi.quantidade) AS quantidade, SUM(pi.quantidade * pi.preco_unitario) AS receita
           FROM pedido_itens pi
           JOIN pedidos p ON p.id = pi.pedido_id
           JOIN produto_variacoes v ON v.id = pi.variacao_id
           JOIN produtos pr ON pr.id = v.produto_id
          WHERE p.status IN (?) AND ${FILTRO_DATA}
          GROUP BY pr.id
          ORDER BY quantidade DESC, receita DESC
          LIMIT 5`,
				[STATUS_VENDA, ...datas],
			),
		]);

		const ticketAtual = atual.pedidos ? atual.faturamento / atual.pedidos : 0;
		const ticketAnterior = anterior.pedidos
			? anterior.faturamento / anterior.pedidos
			: 0;

		return res.json({
			periodo: {
				inicio: datas[0],
				fim: datas[1],
				agrupamento: periodo.agrupamento,
			},
			resumo: {
				faturamento: atual.faturamento,
				variacaoFaturamento: variacao(atual.faturamento, anterior.faturamento),
				pedidos: atual.pedidos,
				variacaoPedidos: variacao(atual.pedidos, anterior.pedidos),
				ticketMedio: Math.round(ticketAtual * 100) / 100,
				variacaoTicket: variacao(ticketAtual, ticketAnterior),
				frete: atual.frete,
				descontos: Number(descontos.total),
				aguardando: {
					quantidade: Number(aguardando.quantidade),
					valor: Number(aguardando.valor),
				},
				cancelados: {
					quantidade: Number(cancelados.quantidade),
					valor: Number(cancelados.valor),
				},
			},
			serie: montarSerie(linhasSerie, periodo),
			porMetodo: porMetodo.map((m) => ({
				metodo: m.metodo,
				pedidos: Number(m.pedidos),
				valor: Number(m.valor),
			})),
			maisVendidos: maisVendidos.map((m) => ({
				id: m.id,
				nome: m.nome,
				imagem: m.imagem_url,
				quantidade: Number(m.quantidade),
				receita: Number(m.receita),
			})),
		});
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível carregar o financeiro.');
	}
}

module.exports = { resumo };
