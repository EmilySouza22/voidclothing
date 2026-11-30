const pool = require('../config/db');
const { registrarAuditoria } = require('../utils/auditoria');
const { cnpjValido } = require('../utils/cnpj');
const { corpoValido, lerEmail, lerTelefone } = require('../utils/validacao');
const {
	Invalido,
	lerIdTexto,
	lerPagina,
	lerTexto,
	lerBusca,
	escaparLike,
	emTransacao,
	responderErro,
} = require('../utils/entrada');

const POR_PAGINA = 10;
const PADRAO_CONTATO = /^[\p{L}][\p{L} .'-]*$/u;

function lerFornecedor(corpo) {
	if (!corpoValido(corpo)) throw new Invalido('Requisição inválida.');

	const nome = lerTexto(corpo.nome, {
		min: 2,
		max: 120,
		mensagem: 'Nome inválido (2 a 120 caracteres, sem símbolos de código).',
	});

	let cnpj = null;
	if (corpo.cnpj !== undefined && corpo.cnpj !== null && corpo.cnpj !== '') {
		if (typeof corpo.cnpj !== 'string') throw new Invalido('CNPJ inválido.');
		cnpj = corpo.cnpj.replace(/\D/g, '');
		if (!cnpjValido(cnpj)) throw new Invalido('CNPJ inválido.');
	}

	const contato = lerTexto(corpo.contato, {
		max: 100,
		obrigatorio: false,
		padrao: PADRAO_CONTATO,
		mensagem: 'Nome do contato inválido (apenas letras).',
	});

	let email = null;
	if (corpo.email !== undefined && corpo.email !== null && corpo.email !== '') {
		email = lerEmail(corpo.email);
		if (!email) throw new Invalido('E-mail inválido.');
	}

	const telefone = lerTelefone(corpo.telefone);
	if (!telefone.ok)
		throw new Invalido('Telefone inválido. Informe DDD e número.');

	const fornece = lerTexto(corpo.fornece, {
		max: 150,
		obrigatorio: false,
		mensagem: 'Campo "o que fornece" inválido (até 150 caracteres).',
	});
	const observacoes = lerTexto(corpo.observacoes, {
		max: 1000,
		obrigatorio: false,
		mensagem:
			'Observações inválidas (até 1000 caracteres, sem símbolos de código).',
	});

	return {
		nome,
		cnpj,
		contato,
		email,
		telefone: telefone.valor,
		fornece,
		observacoes,
	};
}

async function listar(req, res) {
	let filtros;
	try {
		const status = req.query.status || '';
		if (!['', 'ativo', 'inativo'].includes(status))
			throw new Invalido('Filtros inválidos.');
		filtros = {
			busca: lerBusca(req.query.busca),
			status,
			pagina: lerPagina(req.query.pagina),
		};
	} catch (erro) {
		return responderErro(res, erro, 'Filtros inválidos.');
	}

	const condicoes = [];
	const valores = [];

	if (filtros.busca) {
		const digitos = filtros.busca.replace(/\D/g, '');
		const termo = `%${escaparLike(filtros.busca)}%`;
		if (digitos.length === 14) {
			condicoes.push('f.cnpj = ?');
			valores.push(digitos);
		} else {
			condicoes.push('(f.nome LIKE ? OR f.fornece LIKE ?)');
			valores.push(termo, termo);
		}
	}

	const whereSemStatus = condicoes.length
		? `WHERE ${condicoes.join(' AND ')}`
		: '';
	const condicoesComStatus = filtros.status
		? [
				...condicoes,
				filtros.status === 'ativo' ? 'f.ativo = TRUE' : 'f.ativo = FALSE',
			]
		: condicoes;
	const where = condicoesComStatus.length
		? `WHERE ${condicoesComStatus.join(' AND ')}`
		: '';

	try {
		const [[contagem]] = await pool.query(
			`SELECT COUNT(*) AS total, COALESCE(SUM(f.ativo), 0) AS ativos FROM fornecedores f ${whereSemStatus}`,
			valores,
		);
		const [[{ total }]] = await pool.query(
			`SELECT COUNT(*) AS total FROM fornecedores f ${where}`,
			valores,
		);
		const [linhas] = await pool.query(
			`SELECT f.id, f.nome, f.cnpj, f.contato, f.email, f.telefone, f.fornece, f.observacoes, f.ativo
         FROM fornecedores f ${where}
        ORDER BY f.nome
        LIMIT ? OFFSET ?`,
			[...valores, POR_PAGINA, (filtros.pagina - 1) * POR_PAGINA],
		);

		const totalGeral = Number(contagem.total);
		const ativos = Number(contagem.ativos);

		return res.json({
			fornecedores: linhas.map((f) => ({ ...f, ativo: Boolean(f.ativo) })),
			contagem: { total: totalGeral, ativos, inativos: totalGeral - ativos },
			paginacao: {
				pagina: filtros.pagina,
				total,
				totalPaginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
			},
		});
	} catch (erro) {
		return responderErro(
			res,
			erro,
			'Não foi possível carregar os fornecedores.',
		);
	}
}

async function criar(req, res) {
	try {
		const dados = lerFornecedor(req.body);
		const [resultado] = await pool.query(
			`INSERT INTO fornecedores (nome, cnpj, contato, email, telefone, fornece, observacoes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
			[
				dados.nome,
				dados.cnpj,
				dados.contato,
				dados.email,
				dados.telefone,
				dados.fornece,
				dados.observacoes,
			],
		);
		await registrarAuditoria(null, {
			usuarioId: req.usuario.id,
			acao: 'fornecedor.criar',
			entidade: 'fornecedor',
			entidadeId: resultado.insertId,
			detalhes: { nome: dados.nome },
		});
		return res.status(201).json({ id: resultado.insertId });
	} catch (erro) {
		return responderErro(
			res,
			erro,
			'Não foi possível cadastrar o fornecedor.',
			{
				duplicado: 'Já existe um fornecedor com esse CNPJ.',
			},
		);
	}
}

async function atualizar(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Fornecedor não encontrado.' });

	try {
		const dados = lerFornecedor(req.body);
		const [resultado] = await pool.query(
			`UPDATE fornecedores
          SET nome = ?, cnpj = ?, contato = ?, email = ?, telefone = ?, fornece = ?, observacoes = ?
        WHERE id = ?`,
			[
				dados.nome,
				dados.cnpj,
				dados.contato,
				dados.email,
				dados.telefone,
				dados.fornece,
				dados.observacoes,
				id,
			],
		);
		if (!resultado.affectedRows)
			return res.status(404).json({ erro: 'Fornecedor não encontrado.' });

		await registrarAuditoria(null, {
			usuarioId: req.usuario.id,
			acao: 'fornecedor.editar',
			entidade: 'fornecedor',
			entidadeId: id,
			detalhes: { nome: dados.nome },
		});
		return res.json({ id });
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível salvar o fornecedor.', {
			duplicado: 'Já existe um fornecedor com esse CNPJ.',
		});
	}
}

async function alterarStatus(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Fornecedor não encontrado.' });

	const ativo =
		corpoValido(req.body) && typeof req.body.ativo === 'boolean'
			? req.body.ativo
			: null;
	if (ativo === null)
		return res.status(400).json({ erro: 'Requisição inválida.' });

	try {
		const [resultado] = await pool.query(
			'UPDATE fornecedores SET ativo = ? WHERE id = ?',
			[ativo, id],
		);
		if (!resultado.affectedRows)
			return res.status(404).json({ erro: 'Fornecedor não encontrado.' });

		await registrarAuditoria(null, {
			usuarioId: req.usuario.id,
			acao: ativo ? 'fornecedor.ativar' : 'fornecedor.desativar',
			entidade: 'fornecedor',
			entidadeId: id,
		});
		return res.json({ ativo });
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível alterar o status.');
	}
}

async function excluir(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Fornecedor não encontrado.' });

	try {
		await emTransacao(async (conexao) => {
			const [[fornecedor]] = await conexao.query(
				'SELECT id, nome FROM fornecedores WHERE id = ? FOR UPDATE',
				[id],
			);
			if (!fornecedor) throw new Invalido('Fornecedor não encontrado.', 404);

			await conexao.query('DELETE FROM fornecedores WHERE id = ?', [id]);
			await registrarAuditoria(conexao, {
				usuarioId: req.usuario.id,
				acao: 'fornecedor.excluir',
				entidade: 'fornecedor',
				entidadeId: id,
				detalhes: { nome: fornecedor.nome },
			});
		});
		return res.status(204).end();
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível excluir o fornecedor.');
	}
}

module.exports = { listar, criar, atualizar, alterarStatus, excluir };
