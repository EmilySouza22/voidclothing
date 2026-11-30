const pool = require('../config/db');

const ORDENS = {
	novidades: 'p.criado_em DESC, p.id DESC',
	'mais-vendidos': 'total_vendido DESC, p.id DESC',
	'menor-preco': 'preco_final ASC, p.id ASC',
	'maior-preco': 'preco_final DESC, p.id DESC',
};

const GENEROS = ['masculino', 'feminino', 'unissex'];
const ORDEM_TAMANHOS = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'XGG'];
const HEX_VALIDO = /^#[0-9A-Fa-f]{6}$/;

const DIAS_NOVIDADE = 30;
const LIMITE_PADRAO = 12;
const LIMITE_MAXIMO = 24;
const PAGINA_MAXIMA = 500;
const ITENS_MAXIMOS = 12;

const PADRAO_TEXTO = /^[\p{L}\p{N}][\p{L}\p{N} -]*$/u;
const PADRAO_TAMANHO = /^[\p{L}\p{N}]{1,5}$/u;
const REPETICAO = /(.)\1{4,}/u;
const BUSCA_MIN = 2;
const BUSCA_MAX = 50;
const PALAVRAS_MAX = 6;
const PALAVRA_MAX = 25;
const MENSAGEM_BUSCA =
	'Busca inválida. Use apenas letras, números, espaços e hífen.';

class ParametroInvalido extends Error {
	constructor(mensagem = 'Filtros inválidos') {
		super(mensagem);
	}
}

function lerTexto(valor, maximo) {
	if (valor === undefined || valor === '') return null;
	if (typeof valor !== 'string') throw new ParametroInvalido();
	const limpo = valor.normalize('NFC').trim();
	if (!limpo) return null;
	if (limpo.length > maximo) throw new ParametroInvalido();
	return limpo;
}

function lerLista(valor, maximoPorItem, padrao) {
	const texto = lerTexto(valor, (maximoPorItem + 1) * ITENS_MAXIMOS);
	if (texto === null) return [];
	const itens = [
		...new Set(
			texto
				.split(',')
				.map((item) => item.trim())
				.filter(Boolean),
		),
	];
	if (itens.length > ITENS_MAXIMOS) throw new ParametroInvalido();
	if (
		itens.some(
			(item) => item.length > maximoPorItem || (padrao && !padrao.test(item)),
		)
	) {
		throw new ParametroInvalido();
	}
	return itens;
}

function lerBusca(valor) {
	if (valor === undefined || valor === '') return null;
	if (typeof valor !== 'string' || valor.length > BUSCA_MAX * 2) {
		throw new ParametroInvalido(MENSAGEM_BUSCA);
	}

	const texto = valor.normalize('NFC').replace(/\s+/g, ' ').trim();
	if (!texto) return null;

	const palavras = texto.split(' ');
	const invalida =
		texto.length < BUSCA_MIN ||
		texto.length > BUSCA_MAX ||
		!PADRAO_TEXTO.test(texto) ||
		REPETICAO.test(texto) ||
		palavras.length > PALAVRAS_MAX ||
		palavras.some((palavra) => palavra.length > PALAVRA_MAX);

	if (invalida) throw new ParametroInvalido(MENSAGEM_BUSCA);
	return texto;
}

function paraInteiro(texto, maximo = 2147483647) {
	if (!/^\d+$/.test(texto)) throw new ParametroInvalido();
	const numero = Number(texto);
	if (numero < 1 || numero > maximo) throw new ParametroInvalido();
	return numero;
}

function lerInteiro(valor, maximo) {
	const texto = lerTexto(valor, 10);
	return texto === null ? null : paraInteiro(texto, maximo);
}

function lerPreco(valor) {
	const texto = lerTexto(valor, 10);
	if (texto === null) return null;
	if (!/^\d{1,7}(\.\d{1,2})?$/.test(texto)) throw new ParametroInvalido();
	return Number(texto);
}

function lerBooleano(valor) {
	const texto = lerTexto(valor, 5);
	if (texto === null || texto === '0' || texto === 'false') return false;
	if (texto === '1' || texto === 'true') return true;
	throw new ParametroInvalido();
}

function escaparLike(texto) {
	return texto.replace(/[\\%_]/g, '\\$&');
}

function lerFiltros(query) {
	const ordem = lerTexto(query.ordem, 20);
	const generos = lerLista(query.genero, 10).map((g) => g.toLowerCase());

	if (generos.some((g) => !GENEROS.includes(g))) throw new ParametroInvalido();

	const filtros = {
		categorias: lerLista(query.categoria, 60, PADRAO_TEXTO),
		colecoes: lerLista(query.colecao, 10).map((id) => paraInteiro(id)),
		generos,
		tamanhos: lerLista(query.tamanho, 5, PADRAO_TAMANHO),
		cores: lerLista(query.cor, 30, PADRAO_TEXTO),
		precoMin: lerPreco(query.precoMin),
		precoMax: lerPreco(query.precoMax),
		novidades: lerBooleano(query.novidades),
		promocao: lerBooleano(query.promocao),
		busca: lerBusca(query.busca),
		ordem: ordem && Object.hasOwn(ORDENS, ordem) ? ordem : 'novidades',
		pagina: lerInteiro(query.pagina, PAGINA_MAXIMA) || 1,
		limite: lerInteiro(query.limite, LIMITE_MAXIMO) || LIMITE_PADRAO,
	};

	if (
		filtros.precoMin !== null &&
		filtros.precoMax !== null &&
		filtros.precoMin > filtros.precoMax
	) {
		throw new ParametroInvalido();
	}

	return filtros;
}

function montarCondicoes(filtros) {
	const condicoes = ['p.ativo = TRUE'];
	const valores = [];

	if (filtros.categorias.length) {
		condicoes.push('c.nome IN (?)');
		valores.push(filtros.categorias);
	}

	if (filtros.colecoes.length) {
		condicoes.push('co.id IN (?) AND co.ativa = TRUE');
		valores.push(filtros.colecoes);
	}

	if (filtros.generos.length) {
		condicoes.push('p.genero IN (?)');
		valores.push(filtros.generos);
	}

	if (filtros.busca) {
		condicoes.push('p.nome LIKE ?');
		valores.push(`%${escaparLike(filtros.busca)}%`);
	}

	if (filtros.precoMin !== null) {
		condicoes.push('COALESCE(p.preco_promocional, p.preco) >= ?');
		valores.push(filtros.precoMin);
	}

	if (filtros.precoMax !== null) {
		condicoes.push('COALESCE(p.preco_promocional, p.preco) <= ?');
		valores.push(filtros.precoMax);
	}

	if (filtros.novidades) {
		condicoes.push('p.criado_em >= NOW() - INTERVAL ? DAY');
		valores.push(DIAS_NOVIDADE);
	}

	if (filtros.promocao) {
		condicoes.push('p.preco_promocional IS NOT NULL');
	}

	if (filtros.tamanhos.length || filtros.cores.length) {
		const sub = ['pv.produto_id = p.id', 'pv.estoque > 0'];
		if (filtros.tamanhos.length) {
			sub.push('pv.tamanho IN (?)');
			valores.push(filtros.tamanhos);
		}
		if (filtros.cores.length) {
			sub.push('pv.cor IN (?)');
			valores.push(filtros.cores);
		}
		condicoes.push(
			`EXISTS (SELECT 1 FROM produto_variacoes pv WHERE ${sub.join(' AND ')})`,
		);
	}

	return { where: condicoes.join(' AND '), valores };
}

const BASE = `
  FROM produtos p
  JOIN categorias c ON c.id = p.categoria_id
  LEFT JOIN colecoes co ON co.id = p.colecao_id
`;

const EXTRAS = `
  LEFT JOIN (
    SELECT produto_id, SUM(estoque) AS estoque_total
    FROM produto_variacoes
    GROUP BY produto_id
  ) e ON e.produto_id = p.id
  LEFT JOIN (
    SELECT pv.produto_id, SUM(itens.quantidade) AS total_vendido
    FROM pedido_itens itens
    JOIN produto_variacoes pv ON pv.id = itens.variacao_id
    JOIN pedidos pe ON pe.id = itens.pedido_id
    WHERE pe.status <> 'cancelado'
    GROUP BY pv.produto_id
  ) v ON v.produto_id = p.id
`;

async function listar(req, res) {
	let filtros;

	try {
		filtros = lerFiltros(req.query);
	} catch (erro) {
		if (erro instanceof ParametroInvalido) {
			return res.status(400).json({ erro: erro.message });
		}
		console.error('Erro ao ler filtros do catálogo:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível carregar os produtos' });
	}

	const { where, valores } = montarCondicoes(filtros);
	const offset = (filtros.pagina - 1) * filtros.limite;

	try {
		const [[{ total }]] = await pool.query(
			`SELECT COUNT(*) AS total ${BASE} WHERE ${where}`,
			valores,
		);

		const [linhas] = await pool.query(
			`SELECT
         p.id,
         p.nome,
         p.preco,
         p.preco_promocional,
         p.imagem_url,
         p.genero,
         c.nome AS categoria,
         co.nome AS colecao,
         COALESCE(p.preco_promocional, p.preco) AS preco_final,
         COALESCE(e.estoque_total, 0) AS estoque_total,
         COALESCE(v.total_vendido, 0) AS total_vendido
       ${BASE}
       ${EXTRAS}
       WHERE ${where}
       ORDER BY ${ORDENS[filtros.ordem]}
       LIMIT ? OFFSET ?`,
			[...valores, filtros.limite, offset],
		);

		const produtos = linhas.map((p) => ({
			id: p.id,
			nome: p.nome,
			preco: Number(p.preco),
			precoPromocional:
				p.preco_promocional === null ? null : Number(p.preco_promocional),
			precoFinal: Number(p.preco_final),
			imagem: p.imagem_url,
			genero: p.genero,
			categoria: p.categoria,
			colecao: p.colecao,
			esgotado: Number(p.estoque_total) === 0,
		}));

		return res.json({
			produtos,
			paginacao: {
				pagina: filtros.pagina,
				limite: filtros.limite,
				total,
				totalPaginas: Math.max(1, Math.ceil(total / filtros.limite)),
			},
		});
	} catch (erro) {
		console.error('Erro ao listar produtos:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível carregar os produtos' });
	}
}

async function filtros(req, res) {
	try {
		const [
			[categorias],
			[colecoes],
			[generos],
			[tamanhos],
			[cores],
			[[preco]],
		] = await Promise.all([
			pool.query('SELECT id, nome FROM categorias ORDER BY nome'),
			pool.query(
				'SELECT id, nome FROM colecoes WHERE ativa = TRUE ORDER BY nome',
			),
			pool.query('SELECT DISTINCT genero FROM produtos WHERE ativo = TRUE'),
			pool.query(
				`SELECT DISTINCT pv.tamanho
         FROM produto_variacoes pv
         JOIN produtos p ON p.id = pv.produto_id
         WHERE p.ativo = TRUE`,
			),
			pool.query(
				`SELECT pv.cor AS nome, MAX(pv.cor_hex) AS hex
         FROM produto_variacoes pv
         JOIN produtos p ON p.id = pv.produto_id
         WHERE p.ativo = TRUE
         GROUP BY pv.cor
         ORDER BY pv.cor`,
			),
			pool.query(
				`SELECT
           MIN(COALESCE(preco_promocional, preco)) AS minimo,
           MAX(COALESCE(preco_promocional, preco)) AS maximo
         FROM produtos
         WHERE ativo = TRUE`,
			),
		]);

		const posicao = (tamanho) => {
			const i = ORDEM_TAMANHOS.indexOf(tamanho.toUpperCase());
			return i === -1 ? ORDEM_TAMANHOS.length : i;
		};

		return res.json({
			categorias,
			colecoes,
			generos: GENEROS.filter((g) =>
				generos.some((linha) => linha.genero === g),
			),
			tamanhos: tamanhos
				.map((t) => t.tamanho)
				.sort((a, b) => posicao(a) - posicao(b) || a.localeCompare(b)),
			cores: cores.map((c) => ({
				nome: c.nome,
				hex: HEX_VALIDO.test(c.hex || '') ? c.hex : null,
			})),
			preco: {
				min: Math.floor(Number(preco.minimo) || 0),
				max: Math.ceil(Number(preco.maximo) || 0),
			},
		});
	} catch (erro) {
		console.error('Erro ao carregar filtros:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível carregar os filtros' });
	}
}

function posicaoTamanho(tamanho) {
	const i = ORDEM_TAMANHOS.indexOf(tamanho.toUpperCase());
	return i === -1 ? ORDEM_TAMANHOS.length : i;
}

async function detalhe(req, res) {
	if (!/^\d{1,10}$/.test(req.params.id)) {
		return res.status(404).json({ erro: 'Produto não encontrado.' });
	}

	const id = Number(req.params.id);

	try {
		const [[produto]] = await pool.query(
			`SELECT p.id, p.nome, p.descricao, p.preco, p.preco_promocional, p.imagem_url, p.genero, p.categoria_id,
              c.nome AS categoria, co.id AS colecao_id, co.nome AS colecao_nome
         FROM produtos p
         JOIN categorias c ON c.id = p.categoria_id
         LEFT JOIN colecoes co ON co.id = p.colecao_id AND co.ativa = TRUE
        WHERE p.id = ? AND p.ativo = TRUE`,
			[id],
		);

		if (!produto)
			return res.status(404).json({ erro: 'Produto não encontrado.' });

		const [variacoes] = await pool.query(
			'SELECT id, tamanho, cor, cor_hex, estoque FROM produto_variacoes WHERE produto_id = ?',
			[id],
		);

		const [relacionados] = await pool.query(
			`SELECT id, nome, preco, preco_promocional, imagem_url,
              COALESCE(preco_promocional, preco) AS preco_final
         FROM produtos
        WHERE ativo = TRUE AND id <> ? AND categoria_id = ?
        ORDER BY criado_em DESC
        LIMIT 4`,
			[id, produto.categoria_id],
		);

		const ordenadas = [...variacoes].sort(
			(a, b) =>
				a.cor.localeCompare(b.cor) ||
				posicaoTamanho(a.tamanho) - posicaoTamanho(b.tamanho),
		);

		return res.json({
			id: produto.id,
			nome: produto.nome,
			descricao: produto.descricao,
			preco: Number(produto.preco),
			precoPromocional:
				produto.preco_promocional === null
					? null
					: Number(produto.preco_promocional),
			precoFinal: Number(produto.preco_promocional ?? produto.preco),
			imagem: produto.imagem_url,
			genero: produto.genero,
			categoria: produto.categoria,
			colecao: produto.colecao_id
				? { id: produto.colecao_id, nome: produto.colecao_nome }
				: null,
			variacoes: ordenadas.map((v) => ({
				id: v.id,
				tamanho: v.tamanho,
				cor: v.cor,
				corHex: HEX_VALIDO.test(v.cor_hex || '') ? v.cor_hex : null,
				disponivel: v.estoque > 0,
				ultimas: v.estoque > 0 && v.estoque <= 3,
			})),
			relacionados: relacionados.map((r) => ({
				id: r.id,
				nome: r.nome,
				preco: Number(r.preco),
				precoPromocional:
					r.preco_promocional === null ? null : Number(r.preco_promocional),
				precoFinal: Number(r.preco_final),
				imagem: r.imagem_url,
			})),
		});
	} catch (erro) {
		console.error('Erro ao carregar produto:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível carregar o produto.' });
	}
}

module.exports = { listar, filtros, detalhe };
