const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { temPermissao } = require('../utils/permissoes');
const { registrarAuditoria } = require('../utils/auditoria');
const { corpoValido } = require('../utils/validacao');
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
const DOMINIO_ANONIMO = '@void.invalid';

const anonimizado = (email) =>
	typeof email === 'string' && email.endsWith(DOMINIO_ANONIMO);

async function listar(req, res) {
	let filtros;
	try {
		const status = req.query.status || '';
		if (!['', 'ativo', 'bloqueado'].includes(status))
			throw new Invalido('Filtros inválidos.');
		filtros = {
			busca: lerBusca(req.query.busca),
			status,
			pagina: lerPagina(req.query.pagina),
		};
	} catch (erro) {
		return responderErro(res, erro, 'Filtros inválidos.');
	}

	const condicoes = ["u.perfil = 'cliente'"];
	const valores = [];

	if (filtros.busca) {
		const termo = `%${escaparLike(filtros.busca)}%`;
		condicoes.push('(u.nome LIKE ? OR u.email LIKE ?)');
		valores.push(termo, termo);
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
			`SELECT u.id, u.nome, u.email, u.telefone, u.ativo, u.criado_em,
              COALESCE(pe.total, 0) AS pedidos, pe.ultimo
         FROM usuarios u
         LEFT JOIN (
           SELECT cliente_id, COUNT(*) AS total, MAX(criado_em) AS ultimo FROM pedidos GROUP BY cliente_id
         ) pe ON pe.cliente_id = u.id
         ${where}
        ORDER BY u.criado_em DESC, u.id DESC
        LIMIT ? OFFSET ?`,
			[...valores, POR_PAGINA, (filtros.pagina - 1) * POR_PAGINA],
		);

		const totalGeral = Number(contagem.total);
		const ativos = Number(contagem.ativos);

		return res.json({
			clientes: linhas.map((c) => ({
				id: c.id,
				nome: c.nome,
				email: anonimizado(c.email) ? null : c.email,
				telefone: c.telefone,
				ativo: Boolean(c.ativo),
				anonimizado: anonimizado(c.email),
				criadoEm: c.criado_em,
				pedidos: Number(c.pedidos),
				ultimoPedido: c.ultimo,
			})),
			contagem: { total: totalGeral, ativos, bloqueados: totalGeral - ativos },
			paginacao: {
				pagina: filtros.pagina,
				total,
				totalPaginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
			},
		});
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível carregar os clientes.');
	}
}

async function detalhe(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Cliente não encontrado.' });

	try {
		const [[cliente]] = await pool.query(
			`SELECT id, nome, email, telefone, ativo, criado_em, consentimento_em
         FROM usuarios WHERE id = ? AND perfil = 'cliente'`,
			[id],
		);
		if (!cliente)
			return res.status(404).json({ erro: 'Cliente não encontrado.' });

		const [enderecos] = await pool.query(
			`SELECT id, cep, logradouro, numero, complemento, bairro, cidade, estado, principal
         FROM enderecos WHERE usuario_id = ? ORDER BY principal DESC, id DESC`,
			[id],
		);

		const [pedidos] = await pool.query(
			'SELECT id, status, total, criado_em FROM pedidos WHERE cliente_id = ? ORDER BY criado_em DESC LIMIT 20',
			[id],
		);

		const cargo = req.usuario.cargo;
		const ehAnonimo = anonimizado(cliente.email);

		return res.json({
			id: cliente.id,
			nome: cliente.nome,
			email: ehAnonimo ? null : cliente.email,
			telefone: cliente.telefone,
			ativo: Boolean(cliente.ativo),
			anonimizado: ehAnonimo,
			criadoEm: cliente.criado_em,
			consentimentoEm: cliente.consentimento_em,
			enderecos: enderecos.map((e) => ({
				...e,
				principal: Boolean(e.principal),
			})),
			pedidos: pedidos.map((p) => ({
				id: p.id,
				status: p.status,
				total: Number(p.total),
				criadoEm: p.criado_em,
			})),
			podeBloquear: temPermissao(cargo, 'clientes.bloquear') && !ehAnonimo,
			podeAnonimizar: temPermissao(cargo, 'excluir') && !ehAnonimo,
		});
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível carregar o cliente.');
	}
}

async function alterarStatus(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Cliente não encontrado.' });

	const ativo =
		corpoValido(req.body) && typeof req.body.ativo === 'boolean'
			? req.body.ativo
			: null;
	if (ativo === null)
		return res.status(400).json({ erro: 'Requisição inválida.' });

	try {
		await emTransacao(async (conexao) => {
			const [[cliente]] = await conexao.query(
				"SELECT id, email FROM usuarios WHERE id = ? AND perfil = 'cliente' FOR UPDATE",
				[id],
			);
			if (!cliente) throw new Invalido('Cliente não encontrado.', 404);
			if (anonimizado(cliente.email))
				throw new Invalido('Uma conta anonimizada não pode ser alterada.', 409);

			await conexao.query(
				'UPDATE usuarios SET ativo = ?, versao_token = versao_token + ? WHERE id = ?',
				[ativo, ativo ? 0 : 1, id],
			);

			await registrarAuditoria(conexao, {
				usuarioId: req.usuario.id,
				acao: ativo ? 'cliente.desbloquear' : 'cliente.bloquear',
				entidade: 'cliente',
				entidadeId: id,
			});
		});
		return res.json({ ativo });
	} catch (erro) {
		return responderErro(
			res,
			erro,
			'Não foi possível alterar o status do cliente.',
		);
	}
}

async function anonimizar(req, res) {
	const id = lerIdTexto(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Cliente não encontrado.' });

	if (!corpoValido(req.body) || req.body.confirmacao !== 'ANONIMIZAR') {
		return res.status(400).json({ erro: 'Digite ANONIMIZAR para confirmar.' });
	}

	try {
		const senhaAleatoria = await bcrypt.hash(
			crypto.randomBytes(32).toString('hex'),
			10,
		);

		await emTransacao(async (conexao) => {
			const [[cliente]] = await conexao.query(
				"SELECT id, email FROM usuarios WHERE id = ? AND perfil = 'cliente' FOR UPDATE",
				[id],
			);
			if (!cliente) throw new Invalido('Cliente não encontrado.', 404);
			if (anonimizado(cliente.email))
				throw new Invalido('Este cliente já foi anonimizado.', 409);

			await conexao.query(
				`UPDATE usuarios
            SET nome = 'Cliente removido', email = ?, telefone = NULL, senha_hash = ?,
                ativo = FALSE, versao_token = versao_token + 1
          WHERE id = ?`,
				[`removido-${id}${DOMINIO_ANONIMO}`, senhaAleatoria, id],
			);

			await conexao.query('DELETE FROM favoritos WHERE usuario_id = ?', [id]);
			await conexao.query('DELETE FROM carrinho_itens WHERE usuario_id = ?', [
				id,
			]);
			await conexao.query('DELETE FROM contato_mensagens WHERE email = ?', [
				cliente.email,
			]);
			await conexao.query(
				`DELETE e FROM enderecos e
           LEFT JOIN pedidos p ON p.endereco_id = e.id
          WHERE e.usuario_id = ? AND p.id IS NULL`,
				[id],
			);

			await registrarAuditoria(conexao, {
				usuarioId: req.usuario.id,
				acao: 'cliente.anonimizar',
				entidade: 'cliente',
				entidadeId: id,
			});
		});

		return res.status(204).end();
	} catch (erro) {
		return responderErro(res, erro, 'Não foi possível anonimizar o cliente.');
	}
}

module.exports = { listar, detalhe, alterarStatus, anonimizar };
