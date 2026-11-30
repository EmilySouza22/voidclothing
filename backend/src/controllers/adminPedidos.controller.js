const pool = require('../config/db');
const { temPermissao } = require('../utils/permissoes');
const { registrarAuditoria } = require('../utils/auditoria');
const { corpoValido } = require('../utils/validacao');

const STATUS = [
	'aguardando_pagamento',
	'pago',
	'em_separacao',
	'enviado',
	'entregue',
	'cancelado',
];
const METODOS = ['pix', 'cartao_credito', 'cartao_debito', 'boleto'];
const POR_PAGINA = 10;
const PAGINA_MAXIMA = 1000;

const PADRAO_BUSCA = /^[\p{L}\p{N} .@_+-]+$/u;
const PADRAO_DATA = /^\d{4}-\d{2}-\d{2}$/;
const PADRAO_RASTREIO = /^[A-Z0-9]{8,30}$/;
const PADRAO_MOTIVO = /^[\p{L}\p{N}][\p{L}\p{N} .,;:!?()'"/-]*$/u;

const ACOES = {
	confirmar_pagamento: {
		permissao: 'pedidos.pagamento',
		de: ['aguardando_pagamento'],
		para: 'pago',
	},
	separar: { permissao: 'pedidos.envio', de: ['pago'], para: 'em_separacao' },
	enviar: { permissao: 'pedidos.envio', de: ['em_separacao'], para: 'enviado' },
	entregar: { permissao: 'pedidos.envio', de: ['enviado'], para: 'entregue' },
	cancelar: {
		permissao: 'pedidos.cancelar',
		de: ['aguardando_pagamento', 'pago', 'em_separacao'],
		para: 'cancelado',
	},
};

const COLUNA_DATA = {
	em_separacao: 'separado_em',
	entregue: 'entregue_em',
	cancelado: 'cancelado_em',
};

class FiltroInvalido extends Error {}

function lerTexto(valor, maximo) {
	if (valor === undefined || valor === '') return null;
	if (typeof valor !== 'string') throw new FiltroInvalido();
	const limpo = valor.normalize('NFC').trim();
	if (!limpo) return null;
	if (limpo.length > maximo) throw new FiltroInvalido();
	return limpo;
}

function lerData(valor) {
	const texto = lerTexto(valor, 10);
	if (texto === null) return null;
	if (!PADRAO_DATA.test(texto)) throw new FiltroInvalido();
	const data = new Date(`${texto}T00:00:00Z`);
	if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== texto)
		throw new FiltroInvalido();
	return texto;
}

function lerPagina(valor) {
	const texto = lerTexto(valor, 4);
	if (texto === null) return 1;
	if (!/^\d+$/.test(texto)) throw new FiltroInvalido();
	const numero = Number(texto);
	if (numero < 1 || numero > PAGINA_MAXIMA) throw new FiltroInvalido();
	return numero;
}

function lerId(valor) {
	return /^\d{1,10}$/.test(valor) ? Number(valor) : null;
}

function escaparLike(texto) {
	return texto.replace(/[\\%_]/g, '\\$&');
}

function lerDetalhes(texto) {
	try {
		const dados = JSON.parse(texto);
		return dados && typeof dados === 'object' ? dados : {};
	} catch {
		return {};
	}
}

const BASE = `
  FROM pedidos p
  JOIN usuarios u ON u.id = p.cliente_id
  LEFT JOIN pagamentos pg ON pg.pedido_id = p.id
  LEFT JOIN usuarios c ON c.id = pg.confirmado_por
`;

async function listar(req, res) {
	let filtros;

	try {
		const status = lerTexto(req.query.status, 30);
		const metodo = lerTexto(req.query.metodo, 20);
		const busca = lerTexto(req.query.busca, 60);

		if (status && !STATUS.includes(status)) throw new FiltroInvalido();
		if (metodo && !METODOS.includes(metodo)) throw new FiltroInvalido();
		if (busca && !PADRAO_BUSCA.test(busca)) throw new FiltroInvalido();

		filtros = {
			status,
			metodo,
			busca,
			inicio: lerData(req.query.dataInicio),
			fim: lerData(req.query.dataFim),
			pagina: lerPagina(req.query.pagina),
		};

		if (filtros.inicio && filtros.fim && filtros.inicio > filtros.fim)
			throw new FiltroInvalido();
	} catch (erro) {
		if (erro instanceof FiltroInvalido)
			return res.status(400).json({ erro: 'Filtros inválidos.' });
		throw erro;
	}

	const verContato = temPermissao(req.usuario.cargo, 'clientes.ver');
	const condicoes = [];
	const valores = [];

	if (filtros.metodo) {
		condicoes.push('pg.metodo = ?');
		valores.push(filtros.metodo);
	}

	if (filtros.busca) {
		if (/^\d{1,10}$/.test(filtros.busca)) {
			condicoes.push('p.id = ?');
			valores.push(Number(filtros.busca));
		} else {
			const termo = `%${escaparLike(filtros.busca)}%`;
			if (verContato) {
				condicoes.push('(u.nome LIKE ? OR u.email LIKE ?)');
				valores.push(termo, termo);
			} else {
				condicoes.push('u.nome LIKE ?');
				valores.push(termo);
			}
		}
	}

	if (filtros.inicio) {
		condicoes.push('p.criado_em >= ?');
		valores.push(`${filtros.inicio} 00:00:00`);
	}

	if (filtros.fim) {
		condicoes.push('p.criado_em < DATE_ADD(?, INTERVAL 1 DAY)');
		valores.push(filtros.fim);
	}

	const whereSemStatus = condicoes.length
		? `WHERE ${condicoes.join(' AND ')}`
		: '';
	const condicoesComStatus = filtros.status
		? [...condicoes, 'p.status = ?']
		: condicoes;
	const valoresComStatus = filtros.status
		? [...valores, filtros.status]
		: valores;
	const where = condicoesComStatus.length
		? `WHERE ${condicoesComStatus.join(' AND ')}`
		: '';
	const offset = (filtros.pagina - 1) * POR_PAGINA;

	try {
		const [contagens] = await pool.query(
			`SELECT p.status, COUNT(*) AS total ${BASE} ${whereSemStatus} GROUP BY p.status`,
			valores,
		);

		const [[{ total }]] = await pool.query(
			`SELECT COUNT(*) AS total ${BASE} ${where}`,
			valoresComStatus,
		);

		const [linhas] = await pool.query(
			`SELECT p.id, p.status, p.total, p.criado_em,
              u.nome AS cliente_nome, u.email AS cliente_email,
              pg.metodo, pg.status AS pagamento_status, pg.pago_em,
              c.nome AS confirmado_por
         ${BASE}
         ${where}
        ORDER BY p.criado_em DESC, p.id DESC
        LIMIT ? OFFSET ?`,
			[...valoresComStatus, POR_PAGINA, offset],
		);

		const contagem = Object.fromEntries(STATUS.map((s) => [s, 0]));
		contagens.forEach((linha) => {
			contagem[linha.status] = Number(linha.total);
		});

		return res.json({
			pedidos: linhas.map((l) => ({
				id: l.id,
				status: l.status,
				total: Number(l.total),
				criadoEm: l.criado_em,
				cliente: {
					nome: l.cliente_nome,
					email: verContato ? l.cliente_email : null,
				},
				pagamento: l.metodo
					? {
							metodo: l.metodo,
							status: l.pagamento_status,
							pagoEm: l.pago_em,
							confirmadoPor: l.confirmado_por,
						}
					: null,
			})),
			contagem,
			paginacao: {
				pagina: filtros.pagina,
				porPagina: POR_PAGINA,
				total,
				totalPaginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
			},
		});
	} catch (erro) {
		console.error('Erro ao listar pedidos (admin):', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível carregar os pedidos.' });
	}
}

async function detalhe(req, res) {
	const id = lerId(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Pedido não encontrado.' });

	try {
		const [[p]] = await pool.query(
			`SELECT p.id, p.status, p.subtotal, p.frete, p.total, p.codigo_rastreio, p.criado_em,
              p.separado_em, p.enviado_em, p.entregue_em, p.cancelado_em,
              u.nome AS cliente_nome, u.email AS cliente_email, u.telefone AS cliente_telefone,
              e.cep, e.logradouro, e.numero, e.complemento, e.bairro, e.cidade, e.estado,
              pg.metodo, pg.status AS pagamento_status, pg.pago_em,
              c.nome AS confirmado_por
         FROM pedidos p
         JOIN usuarios u ON u.id = p.cliente_id
         LEFT JOIN enderecos e ON e.id = p.endereco_id
         LEFT JOIN pagamentos pg ON pg.pedido_id = p.id
         LEFT JOIN usuarios c ON c.id = pg.confirmado_por
        WHERE p.id = ?`,
			[id],
		);

		if (!p) return res.status(404).json({ erro: 'Pedido não encontrado.' });

		const [itens] = await pool.query(
			`SELECT pi.id, pi.quantidade, pi.preco_unitario, v.tamanho, v.cor,
              pr.id AS produto_id, pr.nome, pr.imagem_url
         FROM pedido_itens pi
         JOIN produto_variacoes v ON v.id = pi.variacao_id
         JOIN produtos pr ON pr.id = v.produto_id
        WHERE pi.pedido_id = ?
        ORDER BY pi.id`,
			[id],
		);

		const [historico] = await pool.query(
			`SELECT a.id, a.acao, a.detalhes, a.criado_em, u.nome
         FROM registros_auditoria a
         JOIN usuarios u ON u.id = a.usuario_id
        WHERE a.entidade = 'pedido' AND a.entidade_id = ?
        ORDER BY a.criado_em DESC, a.id DESC
        LIMIT 50`,
			[id],
		);

		const cargo = req.usuario.cargo;
		const verContato = temPermissao(cargo, 'clientes.ver');

		return res.json({
			id: p.id,
			status: p.status,
			criadoEm: p.criado_em,
			codigoRastreio: p.codigo_rastreio,
			datas: {
				separado: p.separado_em,
				enviado: p.enviado_em,
				entregue: p.entregue_em,
				cancelado: p.cancelado_em,
			},
			valores: {
				subtotal: Number(p.subtotal),
				frete: Number(p.frete),
				total: Number(p.total),
			},
			cliente: {
				nome: p.cliente_nome,
				email: verContato ? p.cliente_email : null,
				telefone: verContato ? p.cliente_telefone : null,
			},
			endereco: p.cep
				? {
						cep: p.cep,
						logradouro: p.logradouro,
						numero: p.numero,
						complemento: p.complemento,
						bairro: p.bairro,
						cidade: p.cidade,
						estado: p.estado,
					}
				: null,
			pagamento: p.metodo
				? {
						metodo: p.metodo,
						status: p.pagamento_status,
						pagoEm: p.pago_em,
						confirmadoPor: p.confirmado_por,
					}
				: null,
			itens: itens.map((i) => ({
				id: i.id,
				produtoId: i.produto_id,
				nome: i.nome,
				imagem: i.imagem_url,
				tamanho: i.tamanho,
				cor: i.cor,
				quantidade: i.quantidade,
				precoUnitario: Number(i.preco_unitario),
			})),
			historico: historico.map((h) => {
				const dados = lerDetalhes(h.detalhes);
				return {
					id: h.id,
					acao: h.acao,
					usuario: h.nome,
					criadoEm: h.criado_em,
					motivo: typeof dados.motivo === 'string' ? dados.motivo : null,
					codigoRastreio:
						typeof dados.codigoRastreio === 'string'
							? dados.codigoRastreio
							: null,
				};
			}),
			acoes: Object.entries(ACOES)
				.filter(
					([, regra]) =>
						regra.de.includes(p.status) && temPermissao(cargo, regra.permissao),
				)
				.map(([chave]) => chave),
		});
	} catch (erro) {
		console.error('Erro ao carregar pedido (admin):', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível carregar o pedido.' });
	}
}

async function alterarStatus(req, res) {
	const id = lerId(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Pedido não encontrado.' });

	const corpo = req.body;
	if (!corpoValido(corpo))
		return res.status(400).json({ erro: 'Requisição inválida.' });

	const acao =
		typeof corpo.acao === 'string' && Object.hasOwn(ACOES, corpo.acao)
			? corpo.acao
			: null;
	if (!acao) return res.status(400).json({ erro: 'Ação inválida.' });

	const regra = ACOES[acao];
	if (!temPermissao(req.usuario.cargo, regra.permissao)) {
		return res.status(403).json({ erro: 'Você não tem permissão para isso.' });
	}

	let codigoRastreio = null;
	let motivo = null;

	if (acao === 'enviar') {
		const texto =
			typeof corpo.codigoRastreio === 'string'
				? corpo.codigoRastreio.trim().toUpperCase()
				: '';
		if (!PADRAO_RASTREIO.test(texto)) {
			return res
				.status(400)
				.json({
					erro: 'Informe um código de rastreio com 8 a 30 letras e números.',
				});
		}
		codigoRastreio = texto;
	}

	if (acao === 'cancelar') {
		const texto =
			typeof corpo.motivo === 'string'
				? corpo.motivo.normalize('NFC').trim().replace(/\s+/g, ' ')
				: '';
		if (texto.length < 5 || texto.length > 200 || !PADRAO_MOTIVO.test(texto)) {
			return res
				.status(400)
				.json({
					erro: 'Informe o motivo do cancelamento (5 a 200 caracteres, sem símbolos especiais).',
				});
		}
		motivo = texto;
	}

	const conexao = await pool.getConnection();

	try {
		await conexao.beginTransaction();

		const [[pedido]] = await conexao.query(
			'SELECT id, status FROM pedidos WHERE id = ? FOR UPDATE',
			[id],
		);

		if (!pedido) {
			await conexao.rollback();
			return res.status(404).json({ erro: 'Pedido não encontrado.' });
		}

		if (!regra.de.includes(pedido.status)) {
			await conexao.rollback();
			return res
				.status(409)
				.json({
					erro: 'O status deste pedido mudou. Atualize a página e tente de novo.',
				});
		}

		if (acao === 'enviar') {
			await conexao.query(
				'UPDATE pedidos SET status = ?, codigo_rastreio = ?, enviado_em = NOW() WHERE id = ?',
				[regra.para, codigoRastreio, id],
			);
		} else if (Object.hasOwn(COLUNA_DATA, regra.para)) {
			await conexao.query(
				`UPDATE pedidos SET status = ?, ${COLUNA_DATA[regra.para]} = NOW() WHERE id = ?`,
				[regra.para, id],
			);
		} else {
			await conexao.query('UPDATE pedidos SET status = ? WHERE id = ?', [
				regra.para,
				id,
			]);
		}

		if (acao === 'confirmar_pagamento') {
			await conexao.query(
				"UPDATE pagamentos SET status = 'aprovado', pago_em = NOW(), confirmado_por = ? WHERE pedido_id = ?",
				[req.usuario.id, id],
			);
		}

		if (acao === 'cancelar') {
			await conexao.query(
				`UPDATE produto_variacoes v
           JOIN pedido_itens pi ON pi.variacao_id = v.id
            SET v.estoque = v.estoque + pi.quantidade
          WHERE pi.pedido_id = ?`,
				[id],
			);
			await conexao.query(
				"UPDATE pagamentos SET status = IF(status = 'aprovado', 'estornado', 'recusado') WHERE pedido_id = ?",
				[id],
			);
		}

		const detalhes = { de: pedido.status, para: regra.para };
		if (codigoRastreio) detalhes.codigoRastreio = codigoRastreio;
		if (motivo) detalhes.motivo = motivo;

		await registrarAuditoria(conexao, {
			usuarioId: req.usuario.id,
			acao: `pedido.${acao}`,
			entidade: 'pedido',
			entidadeId: id,
			detalhes,
		});

		await conexao.commit();
		return res.json({ status: regra.para });
	} catch (erro) {
		await conexao.rollback();
		console.error('Erro ao alterar status do pedido:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível atualizar o pedido.' });
	} finally {
		conexao.release();
	}
}

module.exports = { listar, detalhe, alterarStatus };
