const pool = require('../config/db');
const { temPermissao } = require('../utils/permissoes');
const { registrarAuditoria } = require('../utils/auditoria');
const { corpoValido } = require('../utils/validacao');
const { urlImagemValida, apagarImagem } = require('../utils/cloudinary');
const POR_PAGINA = 10;
const PAGINA_MAXIMA = 1000;
const MAX_VARIACOES = 30;
const GENEROS = ['masculino', 'feminino', 'unissex'];

const PADRAO_NOME = /^[\p{L}\p{N}][\p{L}\p{N} .-]*$/u;
const PADRAO_BUSCA = /^[\p{L}\p{N}][\p{L}\p{N} -]*$/u;
const PROIBIDOS_DESCRICAO = /[<>{}[\]`\\$=|^~]/;
const CONTROLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const PADRAO_TAMANHO = /^[\p{L}\p{N}]{1,5}$/u;
const PADRAO_COR = /^[\p{L}][\p{L} -]{0,29}$/u;
const PADRAO_HEX = /^#[0-9A-Fa-f]{6}$/;

const CAMPOS_DADOS = [
	'nome',
	'descricao',
	'categoriaId',
	'colecaoId',
	'genero',
	'imagem',
];
const CAMPOS_PRECO = ['preco', 'precoPromocional'];

class Invalido extends Error {
	constructor(mensagem = 'Dados inválidos.', status = 400) {
		super(mensagem);
		this.status = status;
	}
}

const lerTexto = (valor) =>
	typeof valor === 'string' ? valor.normalize('NFC').trim() : '';
const lerIdTexto = (valor) =>
	typeof valor === 'string' && /^\d{1,10}$/.test(valor) ? Number(valor) : null;
const lerIdNumero = (valor) =>
	Number.isInteger(valor) && valor > 0 && valor <= 2147483647 ? valor : null;
const temAlgum = (corpo, campos) =>
	campos.some((campo) => Object.hasOwn(corpo, campo));
const reais = (centavos) => (centavos === null ? null : centavos / 100);

function lerPagina(valor) {
	if (valor === undefined || valor === '') return 1;
	const pagina = lerIdTexto(valor);
	if (!pagina || pagina > PAGINA_MAXIMA)
		throw new Invalido('Filtros inválidos.');
	return pagina;
}

function lerCentavos(valor) {
	if (typeof valor !== 'number' || !Number.isFinite(valor)) return null;
	const centavos = Math.round(valor * 100);
	if (
		Math.abs(centavos - valor * 100) > 1e-6 ||
		centavos < 1 ||
		centavos > 9999999
	)
		return null;
	return centavos;
}

function lerDados(corpo) {
	const nome = lerTexto(corpo.nome).replace(/\s+/g, ' ');
	if (nome.length < 3 || nome.length > 120 || !PADRAO_NOME.test(nome)) {
		throw new Invalido(
			'Nome inválido. Use letras, números, espaço, ponto e hífen (3 a 120 caracteres).',
		);
	}

	const descricao = lerTexto(corpo.descricao);
	if (
		descricao.length < 10 ||
		descricao.length > 2000 ||
		PROIBIDOS_DESCRICAO.test(descricao) ||
		CONTROLE.test(descricao)
	) {
		throw new Invalido(
			'Descrição inválida (10 a 2000 caracteres, sem símbolos de código).',
		);
	}

	const categoriaId = lerIdNumero(corpo.categoriaId);
	if (!categoriaId) throw new Invalido('Escolha uma categoria.');

	const semColecao = corpo.colecaoId === null || corpo.colecaoId === undefined;
	const colecaoId = semColecao ? null : lerIdNumero(corpo.colecaoId);
	if (!semColecao && !colecaoId) throw new Invalido('Coleção inválida.');

	if (!GENEROS.includes(corpo.genero)) throw new Invalido('Gênero inválido.');

	const semImagem =
		corpo.imagem === null || corpo.imagem === undefined || corpo.imagem === '';
	if (!semImagem && !urlImagemValida(corpo.imagem))
		throw new Invalido('Imagem inválida. Envie a foto pelo botão de upload.');

	return {
		nome,
		descricao: descricao.replace(/\n{3,}/g, '\n\n'),
		categoriaId,
		colecaoId,
		genero: corpo.genero,
		imagem: semImagem ? null : corpo.imagem,
	};
}

function lerPrecos(corpo) {
	const preco = lerCentavos(corpo.preco);
	if (!preco) throw new Invalido('Informe um preço válido.');

	const semPromocao =
		corpo.precoPromocional === null || corpo.precoPromocional === undefined;
	const promocional = semPromocao ? null : lerCentavos(corpo.precoPromocional);
	if (!semPromocao && (!promocional || promocional >= preco)) {
		throw new Invalido('O preço promocional deve ser menor que o preço.');
	}

	return { preco, promocional };
}

function lerVariacoes(lista, comEstoque) {
	if (!Array.isArray(lista) || lista.length > MAX_VARIACOES) {
		throw new Invalido(`Informe até ${MAX_VARIACOES} variações.`);
	}

	const chaves = new Set();

	return lista.map((item) => {
		if (!item || typeof item !== 'object' || Array.isArray(item))
			throw new Invalido('Variação inválida.');

		const semId = item.id === undefined || item.id === null;
		const id = semId ? null : lerIdNumero(item.id);
		if (!semId && !id) throw new Invalido('Variação inválida.');

		const tamanho = lerTexto(item.tamanho);
		const cor = lerTexto(item.cor).replace(/\s+/g, ' ');
		if (!PADRAO_TAMANHO.test(tamanho))
			throw new Invalido('Tamanho inválido (até 5 letras ou números).');
		if (!PADRAO_COR.test(cor))
			throw new Invalido('Cor inválida (apenas letras, espaço e hífen).');

		const semHex =
			item.corHex === null || item.corHex === undefined || item.corHex === '';
		if (
			!semHex &&
			(typeof item.corHex !== 'string' || !PADRAO_HEX.test(item.corHex))
		) {
			throw new Invalido('Tom de cor inválido.');
		}

		const chave = `${tamanho.toLowerCase()}|${cor.toLowerCase()}`;
		if (chaves.has(chave))
			throw new Invalido('Há variações repetidas (mesmo tamanho e cor).');
		chaves.add(chave);

		let estoque = 0;
		if (comEstoque && item.estoque !== undefined) {
			if (
				!Number.isInteger(item.estoque) ||
				item.estoque < 0 ||
				item.estoque > 99999
			) {
				throw new Invalido('Estoque inválido.');
			}
			estoque = item.estoque;
		}

		return {
			id,
			tamanho,
			cor,
			corHex: semHex ? null : item.corHex.toUpperCase(),
			estoque,
		};
	});
}

async function emTransacao(trabalho) {
	const conexao = await pool.getConnection();
	try {
		await conexao.beginTransaction();
		const resultado = await trabalho(conexao);
		await conexao.commit();
		return resultado;
	} catch (erro) {
		await conexao.rollback();
		throw erro;
	} finally {
		conexao.release();
	}
}

async function conferirReferencias(conexao, dados) {
	const [[categoria]] = await conexao.query(
		'SELECT id FROM categorias WHERE id = ?',
		[dados.categoriaId],
	);
	if (!categoria) throw new Invalido('Categoria não encontrada.');

	if (dados.colecaoId) {
		const [[colecao]] = await conexao.query(
			'SELECT id FROM colecoes WHERE id = ?',
			[dados.colecaoId],
		);
		if (!colecao) throw new Invalido('Coleção não encontrada.');
	}
}

function responderErro(res, erro, mensagem) {
	if (erro instanceof Invalido)
		return res.status(erro.status).json({ erro: erro.message });
	if (erro && erro.code === 'ER_DUP_ENTRY') {
		return res
			.status(409)
			.json({ erro: 'Há variações repetidas (mesmo tamanho e cor).' });
	}
	console.error(mensagem, erro);
	return res.status(500).json({ erro: mensagem });
}

async function opcoes(req, res) {
	try {
		const [[categorias], [colecoes]] = await Promise.all([
			pool.query('SELECT id, nome FROM categorias ORDER BY nome'),
			pool.query('SELECT id, nome, ativa FROM colecoes ORDER BY nome'),
		]);
		return res.json({
			categorias,
			colecoes: colecoes.map((c) => ({
				id: c.id,
				nome: c.nome,
				ativa: Boolean(c.ativa),
			})),
		});
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível carregar as opções.');
	}
}

async function listar(req, res) {
	let filtros;

	try {
		const busca = lerTexto(req.query.busca);
		const status = lerTexto(req.query.status);
		if (busca && (busca.length > 60 || !PADRAO_BUSCA.test(busca)))
			throw new Invalido('Filtros inválidos.');
		if (status && !['ativo', 'inativo'].includes(status))
			throw new Invalido('Filtros inválidos.');

		const categoria = req.query.categoria
			? lerIdTexto(req.query.categoria)
			: null;
		const colecao = req.query.colecao ? lerIdTexto(req.query.colecao) : null;
		if ((req.query.categoria && !categoria) || (req.query.colecao && !colecao))
			throw new Invalido('Filtros inválidos.');

		filtros = {
			busca,
			status,
			categoria,
			colecao,
			pagina: lerPagina(req.query.pagina),
		};
	} catch (erro) {
		return responderErro(res, erro, 'Filtros inválidos.');
	}

	const condicoes = [];
	const valores = [];

	if (filtros.busca) {
		condicoes.push('p.nome LIKE ?');
		valores.push(`%${filtros.busca}%`);
	}
	if (filtros.categoria) {
		condicoes.push('p.categoria_id = ?');
		valores.push(filtros.categoria);
	}
	if (filtros.colecao) {
		condicoes.push('p.colecao_id = ?');
		valores.push(filtros.colecao);
	}

	const whereSemStatus = condicoes.length
		? `WHERE ${condicoes.join(' AND ')}`
		: '';
	const condicoesComStatus = filtros.status
		? [
				...condicoes,
				filtros.status === 'ativo' ? 'p.ativo = TRUE' : 'p.ativo = FALSE',
			]
		: condicoes;
	const where = condicoesComStatus.length
		? `WHERE ${condicoesComStatus.join(' AND ')}`
		: '';
	const offset = (filtros.pagina - 1) * POR_PAGINA;

	try {
		const [[contagem]] = await pool.query(
			`SELECT COUNT(*) AS total, COALESCE(SUM(p.ativo), 0) AS ativos FROM produtos p ${whereSemStatus}`,
			valores,
		);

		const [[{ total }]] = await pool.query(
			`SELECT COUNT(*) AS total FROM produtos p ${where}`,
			valores,
		);

		const [linhas] = await pool.query(
			`SELECT p.id, p.nome, p.imagem_url, p.preco, p.preco_promocional, p.ativo,
              c.nome AS categoria, co.nome AS colecao,
              COALESCE(e.total, 0) AS estoque_total, COALESCE(e.quantidade, 0) AS variacoes
         FROM produtos p
         JOIN categorias c ON c.id = p.categoria_id
         LEFT JOIN colecoes co ON co.id = p.colecao_id
         LEFT JOIN (
           SELECT produto_id, SUM(estoque) AS total, COUNT(*) AS quantidade
             FROM produto_variacoes
            GROUP BY produto_id
         ) e ON e.produto_id = p.id
         ${where}
        ORDER BY p.criado_em DESC, p.id DESC
        LIMIT ? OFFSET ?`,
			[...valores, POR_PAGINA, offset],
		);

		const verEstoque = temPermissao(req.usuario.cargo, 'estoque.ver');
		const totalGeral = Number(contagem.total);
		const ativos = Number(contagem.ativos);

		return res.json({
			produtos: linhas.map((l) => ({
				id: l.id,
				nome: l.nome,
				imagem: l.imagem_url,
				categoria: l.categoria,
				colecao: l.colecao,
				preco: Number(l.preco),
				precoPromocional:
					l.preco_promocional === null ? null : Number(l.preco_promocional),
				ativo: Boolean(l.ativo),
				variacoes: Number(l.variacoes),
				estoque: verEstoque ? Number(l.estoque_total) : null,
			})),
			contagem: { total: totalGeral, ativos, inativos: totalGeral - ativos },
			paginacao: {
				pagina: filtros.pagina,
				total,
				totalPaginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
			},
		});
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível carregar os produtos.');
	}
}

async function detalhe(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Produto não encontrado.' });

	try {
		const [[p]] = await pool.query(
			`SELECT id, nome, descricao, preco, preco_promocional, imagem_url, categoria_id, colecao_id, genero, ativo
         FROM produtos WHERE id = ?`,
			[id],
		);
		if (!p) return res.status(404).json({ erro: 'Produto não encontrado.' });

		const [variacoes] = await pool.query(
			`SELECT v.id, v.tamanho, v.cor, v.cor_hex, v.estoque, COALESCE(vendas.total, 0) AS vendidas
         FROM produto_variacoes v
         LEFT JOIN (
           SELECT variacao_id, COUNT(*) AS total FROM pedido_itens GROUP BY variacao_id
         ) vendas ON vendas.variacao_id = v.id
        WHERE v.produto_id = ?
        ORDER BY v.cor, v.id`,
			[id],
		);

		const verEstoque = temPermissao(req.usuario.cargo, 'estoque.ver');

		return res.json({
			id: p.id,
			nome: p.nome,
			descricao: p.descricao,
			preco: Number(p.preco),
			precoPromocional:
				p.preco_promocional === null ? null : Number(p.preco_promocional),
			imagem: p.imagem_url,
			categoriaId: p.categoria_id,
			colecaoId: p.colecao_id,
			genero: p.genero,
			ativo: Boolean(p.ativo),
			variacoes: variacoes.map((v) => ({
				id: v.id,
				tamanho: v.tamanho,
				cor: v.cor,
				corHex: v.cor_hex,
				estoque: verEstoque ? v.estoque : null,
				vendida: Number(v.vendidas) > 0,
			})),
		});
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível carregar o produto.');
	}
}

async function criar(req, res) {
	const corpo = req.body;
	if (!corpoValido(corpo))
		return res.status(400).json({ erro: 'Requisição inválida.' });

	const cargo = req.usuario.cargo;
	const podePrecos = temPermissao(cargo, 'produtos.precos');

	try {
		if (temAlgum(corpo, CAMPOS_PRECO) && !podePrecos) {
			throw new Invalido('Você não tem permissão para definir preços.', 403);
		}

		const dados = lerDados(corpo);
		const precos =
			podePrecos && temAlgum(corpo, CAMPOS_PRECO)
				? lerPrecos(corpo)
				: { preco: 0, promocional: null };
		const variacoes = lerVariacoes(
			corpo.variacoes === undefined ? [] : corpo.variacoes,
			temPermissao(cargo, 'estoque.editar'),
		);

		const id = await emTransacao(async (conexao) => {
			await conferirReferencias(conexao, dados);

			const [resultado] = await conexao.query(
				`INSERT INTO produtos (nome, descricao, preco, preco_promocional, imagem_url, categoria_id, colecao_id, genero, ativo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, FALSE)`,
				[
					dados.nome,
					dados.descricao,
					reais(precos.preco),
					reais(precos.promocional),
					dados.imagem,
					dados.categoriaId,
					dados.colecaoId,
					dados.genero,
				],
			);

			if (variacoes.length) {
				await conexao.query(
					'INSERT INTO produto_variacoes (produto_id, tamanho, cor, cor_hex, estoque) VALUES ?',
					[
						variacoes.map((v) => [
							resultado.insertId,
							v.tamanho,
							v.cor,
							v.corHex,
							v.estoque,
						]),
					],
				);
			}

			await registrarAuditoria(conexao, {
				usuarioId: req.usuario.id,
				acao: 'produto.criar',
				entidade: 'produto',
				entidadeId: resultado.insertId,
				detalhes: { nome: dados.nome },
			});

			return resultado.insertId;
		});

		return res.status(201).json({ id });
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível criar o produto.');
	}
}

async function atualizar(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Produto não encontrado.' });

	const corpo = req.body;
	if (!corpoValido(corpo))
		return res.status(400).json({ erro: 'Requisição inválida.' });

	const cargo = req.usuario.cargo;
	const podeEditar = temPermissao(cargo, 'produtos.editar');
	const podePrecos = temPermissao(cargo, 'produtos.precos');
	const podeExcluir = temPermissao(cargo, 'excluir');

	const querDados = temAlgum(corpo, CAMPOS_DADOS);
	const querPrecos = temAlgum(corpo, CAMPOS_PRECO);
	const querVariacoes = Object.hasOwn(corpo, 'variacoes');

	try {
		if (!querDados && !querPrecos && !querVariacoes)
			throw new Invalido('Nada para atualizar.');
		if ((querDados || querVariacoes) && !podeEditar) {
			throw new Invalido(
				'Você não tem permissão para editar os dados do produto.',
				403,
			);
		}
		if (querPrecos && !podePrecos)
			throw new Invalido('Você não tem permissão para alterar preços.', 403);

		const dados = querDados ? lerDados(corpo) : null;
		const precos = querPrecos ? lerPrecos(corpo) : null;
		const variacoes = querVariacoes
			? lerVariacoes(corpo.variacoes, false)
			: null;
		let imagemAntiga = null;
		await emTransacao(async (conexao) => {
			const [[atual]] = await conexao.query(
				'SELECT id, preco, preco_promocional, ativo, imagem_url FROM produtos WHERE id = ? FOR UPDATE',
				[id],
			);
			if (!atual) throw new Invalido('Produto não encontrado.', 404);

			const partes = [];

			if (dados) {
				await conferirReferencias(conexao, dados);
				await conexao.query(
					`UPDATE produtos
              SET nome = ?, descricao = ?, categoria_id = ?, colecao_id = ?, genero = ?, imagem_url = ?
            WHERE id = ?`,
					[
						dados.nome,
						dados.descricao,
						dados.categoriaId,
						dados.colecaoId,
						dados.genero,
						dados.imagem,
						id,
					],
				);
				if (atual.imagem_url && atual.imagem_url !== dados.imagem) {
					imagemAntiga = atual.imagem_url;
				}
				partes.push('dados');
			}

			if (precos) {
				const de = {
					preco: Number(atual.preco),
					promocional:
						atual.preco_promocional === null
							? null
							: Number(atual.preco_promocional),
				};
				const para = {
					preco: reais(precos.preco),
					promocional: reais(precos.promocional),
				};

				await conexao.query(
					'UPDATE produtos SET preco = ?, preco_promocional = ? WHERE id = ?',
					[para.preco, para.promocional, id],
				);

				await registrarAuditoria(conexao, {
					usuarioId: req.usuario.id,
					acao: 'produto.precos',
					entidade: 'produto',
					entidadeId: id,
					detalhes: { de, para },
				});
			}

			if (variacoes) {
				const [existentes] = await conexao.query(
					'SELECT id FROM produto_variacoes WHERE produto_id = ? FOR UPDATE',
					[id],
				);
				const idsExistentes = new Set(existentes.map((v) => v.id));

				if (variacoes.some((v) => v.id && !idsExistentes.has(v.id)))
					throw new Invalido('Variação inválida.');

				const idsEnviados = new Set(
					variacoes.filter((v) => v.id).map((v) => v.id),
				);
				const removidas = [...idsExistentes].filter(
					(idVariacao) => !idsEnviados.has(idVariacao),
				);

				if (removidas.length) {
					if (!podeExcluir)
						throw new Invalido('Só a Direção pode remover variações.', 403);

					const [[{ vendidas }]] = await conexao.query(
						'SELECT COUNT(*) AS vendidas FROM pedido_itens WHERE variacao_id IN (?)',
						[removidas],
					);
					if (Number(vendidas) > 0) {
						throw new Invalido(
							'Uma das variações removidas já foi vendida e não pode ser excluída.',
							409,
						);
					}

					await conexao.query(
						'DELETE FROM produto_variacoes WHERE produto_id = ? AND id IN (?)',
						[id, removidas],
					);
				}

				if (atual.ativo && variacoes.length === 0) {
					throw new Invalido(
						'Um produto ativo precisa ter pelo menos uma variação.',
						409,
					);
				}

				for (const v of variacoes.filter((item) => item.id)) {
					await conexao.query(
						'UPDATE produto_variacoes SET tamanho = ?, cor = ?, cor_hex = ? WHERE id = ? AND produto_id = ?',
						[v.tamanho, v.cor, v.corHex, v.id, id],
					);
				}

				const novas = variacoes.filter((item) => !item.id);
				if (novas.length) {
					await conexao.query(
						'INSERT INTO produto_variacoes (produto_id, tamanho, cor, cor_hex, estoque) VALUES ?',
						[novas.map((v) => [id, v.tamanho, v.cor, v.corHex, 0])],
					);
				}

				partes.push('variacoes');
			}

			if (partes.length) {
				await registrarAuditoria(conexao, {
					usuarioId: req.usuario.id,
					acao: 'produto.editar',
					entidade: 'produto',
					entidadeId: id,
					detalhes: { partes },
				});
			}
		});

		if (imagemAntiga) apagarImagem(imagemAntiga);
		return res.json({ id });
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível salvar o produto.');
	}
}

async function alterarStatus(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Produto não encontrado.' });

	const ativo =
		corpoValido(req.body) && typeof req.body.ativo === 'boolean'
			? req.body.ativo
			: null;
	if (ativo === null)
		return res.status(400).json({ erro: 'Requisição inválida.' });

	try {
		await emTransacao(async (conexao) => {
			const [[produto]] = await conexao.query(
				'SELECT id, preco FROM produtos WHERE id = ? FOR UPDATE',
				[id],
			);
			if (!produto) throw new Invalido('Produto não encontrado.', 404);

			if (ativo) {
				if (Number(produto.preco) <= 0) {
					throw new Invalido('Defina o preço antes de ativar o produto.', 409);
				}
				const [[{ total }]] = await conexao.query(
					'SELECT COUNT(*) AS total FROM produto_variacoes WHERE produto_id = ?',
					[id],
				);
				if (!Number(total))
					throw new Invalido(
						'Cadastre pelo menos uma variação antes de ativar.',
						409,
					);
			}

			await conexao.query('UPDATE produtos SET ativo = ? WHERE id = ?', [
				ativo,
				id,
			]);

			await registrarAuditoria(conexao, {
				usuarioId: req.usuario.id,
				acao: ativo ? 'produto.ativar' : 'produto.desativar',
				entidade: 'produto',
				entidadeId: id,
			});
		});

		return res.json({ ativo });
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível alterar o status.');
	}
}

async function excluir(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Produto não encontrado.' });

	try {
		let imagem = null;
		await emTransacao(async (conexao) => {
			const [[produto]] = await conexao.query(
				'SELECT id, nome, imagem_url FROM produtos WHERE id = ? FOR UPDATE',
				[id],
			);
			if (!produto) throw new Invalido('Produto não encontrado.', 404);
			imagem = produto.imagem_url;

			const [[{ vendidas }]] = await conexao.query(
				`SELECT COUNT(*) AS vendidas
           FROM pedido_itens pi
           JOIN produto_variacoes v ON v.id = pi.variacao_id
          WHERE v.produto_id = ?`,
				[id],
			);
			if (Number(vendidas) > 0) {
				throw new Invalido(
					'Este produto já foi vendido e não pode ser excluído. Desative-o.',
					409,
				);
			}

			await conexao.query(
				'DELETE FROM produto_variacoes WHERE produto_id = ?',
				[id],
			);
			await conexao.query('DELETE FROM produtos WHERE id = ?', [id]);

			await registrarAuditoria(conexao, {
				usuarioId: req.usuario.id,
				acao: 'produto.excluir',
				entidade: 'produto',
				entidadeId: id,
				detalhes: { nome: produto.nome },
			});
		});

		if (imagem) apagarImagem(imagem);
		return res.status(204).end();
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível excluir o produto.');
	}
}

module.exports = {
	opcoes,
	listar,
	detalhe,
	criar,
	atualizar,
	alterarStatus,
	excluir,
};
