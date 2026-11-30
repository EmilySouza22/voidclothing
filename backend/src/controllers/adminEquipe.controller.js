const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { registrarAuditoria } = require('../utils/auditoria');
const {
	corpoValido,
	lerNome,
	lerEmail,
	lerTelefone,
} = require('../utils/validacao');
const {
	Invalido,
	lerIdTexto,
	lerPagina,
	lerBusca,
	escaparLike,
	emTransacao,
	responderErro,
} = require('../utils/entrada');

const POR_PAGINA = 10;
const CARGOS = ['direcao', 'financeiro', 'estoque', 'vendas', 'marketing'];
const CARGOS_FUNCIONARIO = ['financeiro', 'estoque', 'vendas', 'marketing'];

function gerarSenhaTemporaria() {
	return `Void-${crypto.randomBytes(9).toString('base64url')}7k`;
}

async function buscarMembroEditavel(conexao, id, usuarioLogadoId) {
	if (id === usuarioLogadoId) {
		throw new Invalido(
			'Você não pode alterar a própria conta por aqui. Use Minha conta.',
			403,
		);
	}

	const [[membro]] = await conexao.query(
		"SELECT id, nome, cargo, ativo FROM usuarios WHERE id = ? AND perfil IN ('admin', 'funcionario') FOR UPDATE",
		[id],
	);

	if (!membro) throw new Invalido('Membro não encontrado.', 404);
	if (membro.cargo === 'direcao')
		throw new Invalido('A conta da Direção não pode ser alterada.', 403);

	return membro;
}

async function listar(req, res) {
	let filtros;
	try {
		const status = req.query.status || '';
		const cargo = req.query.cargo || '';
		if (!['', 'ativo', 'inativo'].includes(status))
			throw new Invalido('Filtros inválidos.');
		if (cargo && !CARGOS.includes(cargo))
			throw new Invalido('Filtros inválidos.');
		filtros = {
			busca: lerBusca(req.query.busca),
			status,
			cargo,
			pagina: lerPagina(req.query.pagina),
		};
	} catch (erro) {
		return responderErro(res, erro, 'Filtros inválidos.');
	}

	const condicoes = ["u.perfil IN ('admin', 'funcionario')"];
	const valores = [];

	if (filtros.busca) {
		const termo = `%${escaparLike(filtros.busca)}%`;
		condicoes.push('(u.nome LIKE ? OR u.email LIKE ?)');
		valores.push(termo, termo);
	}
	if (filtros.cargo) {
		condicoes.push('u.cargo = ?');
		valores.push(filtros.cargo);
	}

	const whereSemStatus = `WHERE ${condicoes.join(' AND ')}`;
	const where = filtros.status
		? `${whereSemStatus} AND u.ativo = ${filtros.status === 'ativo' ? 'TRUE' : 'FALSE'}`
		: whereSemStatus;

	try {
		const [[contagem]] = await pool.query(
			`SELECT COUNT(*) AS total, COALESCE(SUM(u.ativo), 0) AS ativos FROM usuarios u ${whereSemStatus}`,
			valores,
		);
		const [[{ total }]] = await pool.query(
			`SELECT COUNT(*) AS total FROM usuarios u ${where}`,
			valores,
		);

		const [linhas] = await pool.query(
			`SELECT u.id, u.nome, u.email, u.telefone, u.cargo, u.ativo, u.criado_em, a.ultima
         FROM usuarios u
         LEFT JOIN (
           SELECT usuario_id, MAX(criado_em) AS ultima FROM registros_auditoria GROUP BY usuario_id
         ) a ON a.usuario_id = u.id
         ${where}
        ORDER BY u.cargo = 'direcao' DESC, u.nome
        LIMIT ? OFFSET ?`,
			[...valores, POR_PAGINA, (filtros.pagina - 1) * POR_PAGINA],
		);

		const totalGeral = Number(contagem.total);
		const ativos = Number(contagem.ativos);

		return res.json({
			membros: linhas.map((m) => ({
				id: m.id,
				nome: m.nome,
				email: m.email,
				telefone: m.telefone,
				cargo: m.cargo,
				ativo: Boolean(m.ativo),
				criadoEm: m.criado_em,
				ultimaAtividade: m.ultima,
			})),
			contagem: { total: totalGeral, ativos, inativos: totalGeral - ativos },
			paginacao: {
				pagina: filtros.pagina,
				total,
				totalPaginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
			},
		});
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível carregar a equipe.');
	}
}

async function criar(req, res) {
	const corpo = req.body;
	if (!corpoValido(corpo))
		return res.status(400).json({ erro: 'Requisição inválida.' });

	const nome = lerNome(corpo.nome);
	if (!nome)
		return res
			.status(400)
			.json({ erro: 'Informe o nome completo, usando apenas letras.' });

	const email = lerEmail(corpo.email);
	if (!email) return res.status(400).json({ erro: 'E-mail inválido.' });

	const telefone = lerTelefone(corpo.telefone);
	if (!telefone.ok)
		return res
			.status(400)
			.json({ erro: 'Telefone inválido. Informe DDD e número.' });

	if (!CARGOS_FUNCIONARIO.includes(corpo.cargo))
		return res.status(400).json({ erro: 'Escolha um cargo válido.' });

	try {
		const senhaTemporaria = gerarSenhaTemporaria();
		const senhaHash = await bcrypt.hash(senhaTemporaria, 10);

		const [resultado] = await pool.query(
			`INSERT INTO usuarios (nome, email, senha_hash, telefone, perfil, cargo)
       VALUES (?, ?, ?, ?, 'funcionario', ?)`,
			[nome, email, senhaHash, telefone.valor, corpo.cargo],
		);

		await registrarAuditoria(null, {
			usuarioId: req.usuario.id,
			acao: 'equipe.criar',
			entidade: 'usuario',
			entidadeId: resultado.insertId,
			detalhes: { cargo: corpo.cargo },
		});

		res.set('Cache-Control', 'no-store');
		return res.status(201).json({ id: resultado.insertId, senhaTemporaria });
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível cadastrar o membro.', {
			duplicado: 'Já existe uma conta com esse e-mail.',
		});
	}
}

async function atualizar(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Membro não encontrado.' });

	const corpo = req.body;
	if (!corpoValido(corpo))
		return res.status(400).json({ erro: 'Requisição inválida.' });

	const nome = lerNome(corpo.nome);
	if (!nome)
		return res
			.status(400)
			.json({ erro: 'Informe o nome completo, usando apenas letras.' });

	const telefone = lerTelefone(corpo.telefone);
	if (!telefone.ok)
		return res
			.status(400)
			.json({ erro: 'Telefone inválido. Informe DDD e número.' });

	if (!CARGOS_FUNCIONARIO.includes(corpo.cargo))
		return res.status(400).json({ erro: 'Escolha um cargo válido.' });

	try {
		await emTransacao(async (conexao) => {
			const membro = await buscarMembroEditavel(conexao, id, req.usuario.id);

			await conexao.query(
				'UPDATE usuarios SET nome = ?, telefone = ?, cargo = ? WHERE id = ?',
				[nome, telefone.valor, corpo.cargo, id],
			);

			await registrarAuditoria(conexao, {
				usuarioId: req.usuario.id,
				acao:
					membro.cargo !== corpo.cargo ? 'equipe.mudar_cargo' : 'equipe.editar',
				entidade: 'usuario',
				entidadeId: id,
				detalhes:
					membro.cargo !== corpo.cargo
						? { de: membro.cargo, para: corpo.cargo }
						: null,
			});
		});

		return res.json({ id });
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível salvar o membro.');
	}
}

async function alterarStatus(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Membro não encontrado.' });

	const ativo =
		corpoValido(req.body) && typeof req.body.ativo === 'boolean'
			? req.body.ativo
			: null;
	if (ativo === null)
		return res.status(400).json({ erro: 'Requisição inválida.' });

	try {
		await emTransacao(async (conexao) => {
			await buscarMembroEditavel(conexao, id, req.usuario.id);

			await conexao.query(
				'UPDATE usuarios SET ativo = ?, versao_token = versao_token + ? WHERE id = ?',
				[ativo, ativo ? 0 : 1, id],
			);

			await registrarAuditoria(conexao, {
				usuarioId: req.usuario.id,
				acao: ativo ? 'equipe.ativar' : 'equipe.desativar',
				entidade: 'usuario',
				entidadeId: id,
			});
		});

		return res.json({ ativo });
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível alterar o status.');
	}
}

async function redefinirSenha(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Membro não encontrado.' });

	try {
		const senhaTemporaria = gerarSenhaTemporaria();
		const senhaHash = await bcrypt.hash(senhaTemporaria, 10);

		await emTransacao(async (conexao) => {
			await buscarMembroEditavel(conexao, id, req.usuario.id);

			await conexao.query(
				'UPDATE usuarios SET senha_hash = ?, versao_token = versao_token + 1 WHERE id = ?',
				[senhaHash, id],
			);

			await registrarAuditoria(conexao, {
				usuarioId: req.usuario.id,
				acao: 'equipe.redefinir_senha',
				entidade: 'usuario',
				entidadeId: id,
			});
		});

		res.set('Cache-Control', 'no-store');
		return res.json({ senhaTemporaria });
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível redefinir a senha.');
	}
}

module.exports = { listar, criar, atualizar, alterarStatus, redefinirSenha };
