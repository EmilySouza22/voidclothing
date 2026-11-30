const pool = require('../config/db');
const { registrarAuditoria } = require('../utils/auditoria');
const { corpoValido } = require('../utils/validacao');

const POR_PAGINA = 10;
const PAGINA_MAXIMA = 1000;
const LIMITE_BAIXO = 5;
const MOTIVOS = ['entrada', 'ajuste', 'avaria', 'devolucao'];
const PADRAO_BUSCA = /^[\p{L}\p{N}][\p{L}\p{N} -]*$/u;

const SITUACOES = {
	esgotado: 'v.estoque = 0',
	baixo: `v.estoque BETWEEN 1 AND ${LIMITE_BAIXO}`,
	ok: `v.estoque > ${LIMITE_BAIXO}`,
};

const lerIdTexto = (valor) =>
	typeof valor === 'string' && /^\d{1,10}$/.test(valor) ? Number(valor) : null;

const BASE = `
  FROM produto_variacoes v
  JOIN produtos p ON p.id = v.produto_id
  JOIN categorias c ON c.id = p.categoria_id
`;

async function listar(req, res) {
	const busca =
		typeof req.query.busca === 'string'
			? req.query.busca.normalize('NFC').trim()
			: '';
	const situacao =
		typeof req.query.situacao === 'string' ? req.query.situacao : '';
	const categoria = req.query.categoria
		? lerIdTexto(req.query.categoria)
		: null;
	const pagina = req.query.pagina ? lerIdTexto(req.query.pagina) : 1;

	const invalido =
		(req.query.busca !== undefined && typeof req.query.busca !== 'string') ||
		(busca && (busca.length > 60 || !PADRAO_BUSCA.test(busca))) ||
		(situacao && !Object.hasOwn(SITUACOES, situacao)) ||
		(req.query.categoria && !categoria) ||
		!pagina ||
		pagina > PAGINA_MAXIMA;

	if (invalido) return res.status(400).json({ erro: 'Filtros inválidos.' });

	const condicoes = [];
	const valores = [];

	if (busca) {
		condicoes.push('p.nome LIKE ?');
		valores.push(`%${busca}%`);
	}
	if (categoria) {
		condicoes.push('p.categoria_id = ?');
		valores.push(categoria);
	}

	const whereSemSituacao = condicoes.length
		? `WHERE ${condicoes.join(' AND ')}`
		: '';
	const condicoesComSituacao = situacao
		? [...condicoes, SITUACOES[situacao]]
		: condicoes;
	const where = condicoesComSituacao.length
		? `WHERE ${condicoesComSituacao.join(' AND ')}`
		: '';

	try {
		const [[contagem]] = await pool.query(
			`SELECT COUNT(*) AS total,
              COALESCE(SUM(v.estoque = 0), 0) AS esgotado,
              COALESCE(SUM(v.estoque BETWEEN 1 AND ${LIMITE_BAIXO}), 0) AS baixo,
              COALESCE(SUM(v.estoque > ${LIMITE_BAIXO}), 0) AS ok
         ${BASE} ${whereSemSituacao}`,
			valores,
		);

		const [[{ total }]] = await pool.query(
			`SELECT COUNT(*) AS total ${BASE} ${where}`,
			valores,
		);

		const [linhas] = await pool.query(
			`SELECT v.id, v.tamanho, v.cor, v.cor_hex, v.estoque,
              p.id AS produto_id, p.nome, p.imagem_url, p.ativo, c.nome AS categoria
         ${BASE} ${where}
        ORDER BY v.estoque ASC, p.nome ASC, v.id ASC
        LIMIT ? OFFSET ?`,
			[...valores, POR_PAGINA, (pagina - 1) * POR_PAGINA],
		);

		return res.json({
			itens: linhas.map((l) => ({
				id: l.id,
				produtoId: l.produto_id,
				produto: l.nome,
				imagem: l.imagem_url,
				categoria: l.categoria,
				ativo: Boolean(l.ativo),
				tamanho: l.tamanho,
				cor: l.cor,
				corHex: l.cor_hex,
				estoque: l.estoque,
			})),
			contagem: {
				total: Number(contagem.total),
				esgotado: Number(contagem.esgotado),
				baixo: Number(contagem.baixo),
				ok: Number(contagem.ok),
			},
			paginacao: {
				pagina,
				total,
				totalPaginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
			},
		});
	} catch (erro) {
		console.error('Erro ao listar estoque:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível carregar o estoque.' });
	}
}

async function ajustar(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Variação não encontrada.' });

	const corpo = req.body;
	if (!corpoValido(corpo))
		return res.status(400).json({ erro: 'Requisição inválida.' });

	const { estoque, motivo } = corpo;
	if (!Number.isInteger(estoque) || estoque < 0 || estoque > 99999) {
		return res
			.status(400)
			.json({ erro: 'Informe uma quantidade entre 0 e 99999.' });
	}
	if (!MOTIVOS.includes(motivo))
		return res.status(400).json({ erro: 'Escolha o motivo do ajuste.' });

	const conexao = await pool.getConnection();

	try {
		await conexao.beginTransaction();

		const [[variacao]] = await conexao.query(
			'SELECT id, produto_id, estoque FROM produto_variacoes WHERE id = ? FOR UPDATE',
			[id],
		);

		if (!variacao) {
			await conexao.rollback();
			return res.status(404).json({ erro: 'Variação não encontrada.' });
		}

		if (variacao.estoque !== estoque) {
			await conexao.query(
				'UPDATE produto_variacoes SET estoque = ? WHERE id = ?',
				[estoque, id],
			);
			await registrarAuditoria(conexao, {
				usuarioId: req.usuario.id,
				acao: 'estoque.ajustar',
				entidade: 'variacao',
				entidadeId: id,
				detalhes: {
					produtoId: variacao.produto_id,
					de: variacao.estoque,
					para: estoque,
					motivo,
				},
			});
		}

		await conexao.commit();
		return res.json({ estoque });
	} catch (erro) {
		await conexao.rollback();
		console.error('Erro ao ajustar estoque:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível ajustar o estoque.' });
	} finally {
		conexao.release();
	}
}

module.exports = { listar, ajustar };
