const pool = require('../config/db');
const { registrarAuditoria } = require('../utils/auditoria');
const { corpoValido } = require('../utils/validacao');
const { urlImagemValida, apagarImagem } = require('../utils/cloudinary');
const {
	Invalido,
	lerIdTexto,
	lerTexto,
	emTransacao,
	responderErro,
} = require('../utils/entrada');

const PADRAO_NOME = /^[\p{L}\p{N}][\p{L}\p{N} -]*$/u;
const MENSAGEM_NOME =
	'Nome inválido. Use letras, números, espaço e hífen (2 a 60 caracteres).';
const MENSAGEM_DESCRICAO =
	'Descrição inválida (até 255 caracteres, sem símbolos de código).';

function lerColecao(corpo) {
	if (!corpoValido(corpo)) throw new Invalido('Requisição inválida.');

	const nome = lerTexto(corpo.nome, {
		min: 2,
		max: 60,
		padrao: PADRAO_NOME,
		mensagem: MENSAGEM_NOME,
	});
	const descricao = lerTexto(corpo.descricao, {
		max: 255,
		obrigatorio: false,
		mensagem: MENSAGEM_DESCRICAO,
	});

	const semCapa =
		corpo.capa === null || corpo.capa === undefined || corpo.capa === '';
	if (!semCapa && !urlImagemValida(corpo.capa)) {
		throw new Invalido('Capa inválida. Envie a imagem pelo botão de upload.');
	}

	if (typeof corpo.ativa !== 'boolean' || typeof corpo.destaque !== 'boolean') {
		throw new Invalido('Requisição inválida.');
	}

	if (!Number.isInteger(corpo.ordem) || corpo.ordem < 0 || corpo.ordem > 999) {
		throw new Invalido('A ordem deve ser um número de 0 a 999.');
	}

	return {
		nome,
		descricao,
		capa: semCapa ? null : corpo.capa,
		ativa: corpo.ativa,
		destaque: corpo.destaque,
		ordem: corpo.ordem,
	};
}

function lerCategoria(corpo) {
	if (!corpoValido(corpo)) throw new Invalido('Requisição inválida.');
	return {
		nome: lerTexto(corpo.nome, {
			min: 2,
			max: 60,
			padrao: PADRAO_NOME,
			mensagem: MENSAGEM_NOME,
		}),
		descricao: lerTexto(corpo.descricao, {
			max: 255,
			obrigatorio: false,
			mensagem: MENSAGEM_DESCRICAO,
		}),
	};
}

async function listarColecoes(req, res) {
	try {
		const [linhas] = await pool.query(
			`SELECT c.id, c.nome, c.descricao, c.capa_url, c.ativa, c.destaque, c.ordem,
              COALESCE(pc.total, 0) AS produtos
         FROM colecoes c
         LEFT JOIN (SELECT colecao_id, COUNT(*) AS total FROM produtos GROUP BY colecao_id) pc
           ON pc.colecao_id = c.id
        ORDER BY c.ordem, c.nome`,
		);
		return res.json(
			linhas.map((c) => ({
				id: c.id,
				nome: c.nome,
				descricao: c.descricao,
				capa: c.capa_url,
				ativa: Boolean(c.ativa),
				destaque: Boolean(c.destaque),
				ordem: c.ordem,
				produtos: Number(c.produtos),
			})),
		);
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível carregar as coleções.');
	}
}

async function criarColecao(req, res) {
	try {
		const dados = lerColecao(req.body);
		const [resultado] = await pool.query(
			'INSERT INTO colecoes (nome, descricao, capa_url, ativa, destaque, ordem) VALUES (?, ?, ?, ?, ?, ?)',
			[
				dados.nome,
				dados.descricao,
				dados.capa,
				dados.ativa,
				dados.destaque,
				dados.ordem,
			],
		);
		await registrarAuditoria(null, {
			usuarioId: req.usuario.id,
			acao: 'colecao.criar',
			entidade: 'colecao',
			entidadeId: resultado.insertId,
			detalhes: { nome: dados.nome },
		});
		return res.status(201).json({ id: resultado.insertId });
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível criar a coleção.', {
			duplicado: 'Já existe uma coleção com esse nome.',
		});
	}
}

async function atualizarColecao(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Coleção não encontrada.' });

	try {
		const dados = lerColecao(req.body);
		const [[anterior]] = await pool.query(
			'SELECT capa_url FROM colecoes WHERE id = ?',
			[id],
		);
		const [resultado] = await pool.query(
			'UPDATE colecoes SET nome = ?, descricao = ?, capa_url = ?, ativa = ?, destaque = ?, ordem = ? WHERE id = ?',
			[
				dados.nome,
				dados.descricao,
				dados.capa,
				dados.ativa,
				dados.destaque,
				dados.ordem,
				id,
			],
		);
		if (!resultado.affectedRows)
			return res.status(404).json({ erro: 'Coleção não encontrada.' });
		if (anterior && anterior.capa_url && anterior.capa_url !== dados.capa) {
			apagarImagem(anterior.capa_url);
		}
		await registrarAuditoria(null, {
			usuarioId: req.usuario.id,
			acao: 'colecao.editar',
			entidade: 'colecao',
			entidadeId: id,
			detalhes: {
				nome: dados.nome,
				ativa: dados.ativa,
				destaque: dados.destaque,
			},
		});
		return res.json({ id });
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível salvar a coleção.', {
			duplicado: 'Já existe uma coleção com esse nome.',
		});
	}
}

async function excluirColecao(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Coleção não encontrada.' });

	try {
		let capa = null;
		await emTransacao(async (conexao) => {
			const [[colecao]] = await conexao.query(
				'SELECT id, nome, capa_url FROM colecoes WHERE id = ? FOR UPDATE',
				[id],
			);
			if (!colecao) throw new Invalido('Coleção não encontrada.', 404);
			capa = colecao.capa_url;

			const [[{ total }]] = await conexao.query(
				'SELECT COUNT(*) AS total FROM produtos WHERE colecao_id = ?',
				[id],
			);
			if (Number(total) > 0) {
				throw new Invalido(
					'Esta coleção tem produtos. Mova os produtos para outra coleção ou desative-a.',
					409,
				);
			}

			await conexao.query('DELETE FROM colecoes WHERE id = ?', [id]);
			await registrarAuditoria(conexao, {
				usuarioId: req.usuario.id,
				acao: 'colecao.excluir',
				entidade: 'colecao',
				entidadeId: id,
				detalhes: { nome: colecao.nome },
			});
		});
		if (capa) apagarImagem(capa);
		return res.status(204).end();
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível excluir a coleção.');
	}
}

async function listarCategorias(req, res) {
	try {
		const [linhas] = await pool.query(
			`SELECT c.id, c.nome, c.descricao, COALESCE(pc.total, 0) AS produtos
         FROM categorias c
         LEFT JOIN (SELECT categoria_id, COUNT(*) AS total FROM produtos GROUP BY categoria_id) pc
           ON pc.categoria_id = c.id
        ORDER BY c.nome`,
		);
		return res.json(
			linhas.map((c) => ({ ...c, produtos: Number(c.produtos) })),
		);
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível carregar as categorias.');
	}
}

async function criarCategoria(req, res) {
	try {
		const dados = lerCategoria(req.body);
		const [resultado] = await pool.query(
			'INSERT INTO categorias (nome, descricao) VALUES (?, ?)',
			[dados.nome, dados.descricao],
		);
		await registrarAuditoria(null, {
			usuarioId: req.usuario.id,
			acao: 'categoria.criar',
			entidade: 'categoria',
			entidadeId: resultado.insertId,
			detalhes: { nome: dados.nome },
		});
		return res.status(201).json({ id: resultado.insertId });
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível criar a categoria.', {
			duplicado: 'Já existe uma categoria com esse nome.',
		});
	}
}

async function atualizarCategoria(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Categoria não encontrada.' });

	try {
		const dados = lerCategoria(req.body);
		const [resultado] = await pool.query(
			'UPDATE categorias SET nome = ?, descricao = ? WHERE id = ?',
			[dados.nome, dados.descricao, id],
		);
		if (!resultado.affectedRows)
			return res.status(404).json({ erro: 'Categoria não encontrada.' });

		await registrarAuditoria(null, {
			usuarioId: req.usuario.id,
			acao: 'categoria.editar',
			entidade: 'categoria',
			entidadeId: id,
			detalhes: { nome: dados.nome },
		});
		return res.json({ id });
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível salvar a categoria.', {
			duplicado: 'Já existe uma categoria com esse nome.',
		});
	}
}

async function excluirCategoria(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Categoria não encontrada.' });

	try {
		await emTransacao(async (conexao) => {
			const [[categoria]] = await conexao.query(
				'SELECT id, nome FROM categorias WHERE id = ? FOR UPDATE',
				[id],
			);
			if (!categoria) throw new Invalido('Categoria não encontrada.', 404);

			const [[{ total }]] = await conexao.query(
				'SELECT COUNT(*) AS total FROM produtos WHERE categoria_id = ?',
				[id],
			);
			if (Number(total) > 0) {
				throw new Invalido(
					'Esta categoria tem produtos. Mova os produtos para outra categoria antes de excluir.',
					409,
				);
			}

			await conexao.query('DELETE FROM categorias WHERE id = ?', [id]);
			await registrarAuditoria(conexao, {
				usuarioId: req.usuario.id,
				acao: 'categoria.excluir',
				entidade: 'categoria',
				entidadeId: id,
				detalhes: { nome: categoria.nome },
			});
		});
		return res.status(204).end();
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível excluir a categoria.');
	}
}

async function colecoesPublicas(req, res) {
	try {
		const [linhas] = await pool.query(
			'SELECT id, nome, descricao, capa_url, destaque FROM colecoes WHERE ativa = TRUE ORDER BY ordem, nome',
		);
		return res.json(
			linhas.map((c) => ({
				id: c.id,
				nome: c.nome,
				descricao: c.descricao,
				capa: c.capa_url,
				destaque: Boolean(c.destaque),
			})),
		);
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível carregar as coleções.');
	}
}

module.exports = {
	listarColecoes,
	criarColecao,
	atualizarColecao,
	excluirColecao,
	listarCategorias,
	criarCategoria,
	atualizarCategoria,
	excluirCategoria,
	colecoesPublicas,
};
