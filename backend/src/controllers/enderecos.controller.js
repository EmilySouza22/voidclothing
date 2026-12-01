const pool = require('../config/db');
const { previsaoEntrega } = require('../utils/frete');

const UFS = [
	'AC',
	'AL',
	'AP',
	'AM',
	'BA',
	'CE',
	'DF',
	'ES',
	'GO',
	'MA',
	'MT',
	'MS',
	'MG',
	'PA',
	'PB',
	'PR',
	'PE',
	'PI',
	'RJ',
	'RN',
	'RS',
	'RO',
	'RR',
	'SC',
	'SP',
	'SE',
	'TO',
];
const PADRAO_TEXTO = /^[\p{L}\p{N}][\p{L}\p{N} .,'ºª°/-]*$/u;
const PADRAO_NUMERO = /^(\d{1,6}[A-Z]?|S\/N)$/;
const LIMITE_ENDERECOS = 5;
const CAMPOS =
	'id, cep, logradouro, numero, complemento, bairro, cidade, estado, principal';

class EnderecoInvalido extends Error {
	constructor(mensagem = 'Verifique os dados do endereço.') {
		super(mensagem);
	}
}

function lerId(valor) {
	return /^\d{1,10}$/.test(valor) ? Number(valor) : null;
}

function lerTexto(valor, minimo, maximo, obrigatorio = true) {
	if (valor === undefined || valor === null || valor === '') {
		if (obrigatorio) throw new EnderecoInvalido();
		return null;
	}
	if (typeof valor !== 'string') throw new EnderecoInvalido();
	const limpo = valor.normalize('NFC').trim().replace(/\s+/g, ' ');
	if (!limpo) {
		if (obrigatorio) throw new EnderecoInvalido();
		return null;
	}
	if (
		limpo.length < minimo ||
		limpo.length > maximo ||
		!PADRAO_TEXTO.test(limpo)
	) {
		throw new EnderecoInvalido();
	}
	return limpo;
}

function lerEndereco(corpo) {
	if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo))
		throw new EnderecoInvalido();

	const cep = typeof corpo.cep === 'string' ? corpo.cep.replace(/\D/g, '') : '';
	if (!/^\d{8}$/.test(cep)) throw new EnderecoInvalido('CEP inválido.');

	const numero =
		typeof corpo.numero === 'string' ? corpo.numero.trim().toUpperCase() : '';
	if (!PADRAO_NUMERO.test(numero))
		throw new EnderecoInvalido('Número inválido.');

	const estado =
		typeof corpo.estado === 'string' ? corpo.estado.trim().toUpperCase() : '';
	if (!UFS.includes(estado)) throw new EnderecoInvalido('Estado inválido.');

	return {
		cep,
		logradouro: lerTexto(corpo.logradouro, 2, 150),
		numero,
		complemento: lerTexto(corpo.complemento, 1, 80, false),
		bairro: lerTexto(corpo.bairro, 2, 80),
		cidade: lerTexto(corpo.cidade, 2, 80),
		estado,
		principal: corpo.principal === true,
	};
}

function formatar(linha) {
	return { ...linha, principal: Boolean(linha.principal) };
}

function lerOuResponder(req, res) {
	try {
		return lerEndereco(req.body);
	} catch (erro) {
		if (erro instanceof EnderecoInvalido) {
			res.status(400).json({ erro: erro.message });
			return null;
		}
		throw erro;
	}
}

async function listar(req, res) {
	try {
		const [linhas] = await pool.query(
			`SELECT ${CAMPOS} FROM enderecos WHERE usuario_id = ? ORDER BY principal DESC, id DESC`,
			[req.usuario.id],
		);
		// Cada endereço já vem com a previsão de entrega para o estado dele
		return res.json(
			linhas.map((linha) => ({
				...formatar(linha),
				entrega: previsaoEntrega(linha.estado),
			})),
		);
	} catch (erro) {
		console.error('Erro ao listar endereços:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível carregar os endereços.' });
	}
}

// GET /api/enderecos/previsao?estado=SP
// Usado no formulário: mostra a previsão antes mesmo de salvar o endereço.
function previsao(req, res) {
	const estado =
		typeof req.query.estado === 'string'
			? req.query.estado.trim().toUpperCase()
			: '';
	const resultado = UFS.includes(estado) ? previsaoEntrega(estado) : null;
	if (!resultado) return res.status(400).json({ erro: 'Estado inválido.' });
	return res.json(resultado);
}

async function criar(req, res) {
	const dados = lerOuResponder(req, res);
	if (!dados) return undefined;

	const usuarioId = req.usuario.id;
	const conexao = await pool.getConnection();

	try {
		await conexao.beginTransaction();

		const [[{ total }]] = await conexao.query(
			'SELECT COUNT(*) AS total FROM enderecos WHERE usuario_id = ? FOR UPDATE',
			[usuarioId],
		);

		if (total >= LIMITE_ENDERECOS) {
			await conexao.rollback();
			return res
				.status(409)
				.json({
					erro: `Você já tem ${LIMITE_ENDERECOS} endereços. Exclua um para cadastrar outro.`,
				});
		}

		const principal = dados.principal || total === 0;

		if (principal) {
			await conexao.query(
				'UPDATE enderecos SET principal = FALSE WHERE usuario_id = ?',
				[usuarioId],
			);
		}

		const [resultado] = await conexao.query(
			`INSERT INTO enderecos (usuario_id, cep, logradouro, numero, complemento, bairro, cidade, estado, principal)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			[
				usuarioId,
				dados.cep,
				dados.logradouro,
				dados.numero,
				dados.complemento,
				dados.bairro,
				dados.cidade,
				dados.estado,
				principal,
			],
		);

		await conexao.commit();
		return res.status(201).json({ id: resultado.insertId });
	} catch (erro) {
		await conexao.rollback();
		console.error('Erro ao criar endereço:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível salvar o endereço.' });
	} finally {
		conexao.release();
	}
}

async function atualizar(req, res) {
	const id = lerId(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Endereço não encontrado.' });

	const dados = lerOuResponder(req, res);
	if (!dados) return undefined;

	const usuarioId = req.usuario.id;
	const conexao = await pool.getConnection();

	try {
		await conexao.beginTransaction();

		const [[atual]] = await conexao.query(
			'SELECT id, principal FROM enderecos WHERE id = ? AND usuario_id = ? FOR UPDATE',
			[id, usuarioId],
		);

		if (!atual) {
			await conexao.rollback();
			return res.status(404).json({ erro: 'Endereço não encontrado.' });
		}

		// Endereço já usado em pedido não pode mudar: o pedido passaria a mostrar (e entregar em) outro lugar.
		const [[usado]] = await conexao.query(
			'SELECT 1 AS usado FROM pedidos WHERE endereco_id = ? LIMIT 1',
			[id],
		);
		if (usado) {
			await conexao.rollback();
			return res.status(409).json({
				erro: 'Este endereço já foi usado em um pedido e não pode ser alterado. Cadastre um novo endereço.',
			});
		}

		if (dados.principal) {
			await conexao.query(
				'UPDATE enderecos SET principal = FALSE WHERE usuario_id = ?',
				[usuarioId],
			);
		}

		await conexao.query(
			`UPDATE enderecos
          SET cep = ?, logradouro = ?, numero = ?, complemento = ?, bairro = ?, cidade = ?, estado = ?, principal = ?
        WHERE id = ? AND usuario_id = ?`,
			[
				dados.cep,
				dados.logradouro,
				dados.numero,
				dados.complemento,
				dados.bairro,
				dados.cidade,
				dados.estado,
				dados.principal || Boolean(atual.principal),
				id,
				usuarioId,
			],
		);

		await conexao.commit();
		return res.json({ id });
	} catch (erro) {
		await conexao.rollback();
		console.error('Erro ao atualizar endereço:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível salvar o endereço.' });
	} finally {
		conexao.release();
	}
}

async function remover(req, res) {
	const id = lerId(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Endereço não encontrado.' });

	const usuarioId = req.usuario.id;
	const conexao = await pool.getConnection();

	try {
		await conexao.beginTransaction();

		const [[atual]] = await conexao.query(
			'SELECT id, principal FROM enderecos WHERE id = ? AND usuario_id = ? FOR UPDATE',
			[id, usuarioId],
		);

		if (!atual) {
			await conexao.rollback();
			return res.status(404).json({ erro: 'Endereço não encontrado.' });
		}

		await conexao.query(
			'DELETE FROM enderecos WHERE id = ? AND usuario_id = ?',
			[id, usuarioId],
		);

		if (atual.principal) {
			await conexao.query(
				'UPDATE enderecos SET principal = TRUE WHERE usuario_id = ? ORDER BY id DESC LIMIT 1',
				[usuarioId],
			);
		}

		await conexao.commit();
		return res.status(204).end();
	} catch (erro) {
		await conexao.rollback();
		if (erro.code === 'ER_ROW_IS_REFERENCED_2') {
			return res
				.status(409)
				.json({
					erro: 'Este endereço está vinculado a um pedido e não pode ser excluído.',
				});
		}
		console.error('Erro ao excluir endereço:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível excluir o endereço.' });
	} finally {
		conexao.release();
	}
}

async function tornarPrincipal(req, res) {
	const id = lerId(req.params.id);
	if (!id) return res.status(404).json({ erro: 'Endereço não encontrado.' });

	const usuarioId = req.usuario.id;
	const conexao = await pool.getConnection();

	try {
		await conexao.beginTransaction();

		const [[atual]] = await conexao.query(
			'SELECT id FROM enderecos WHERE id = ? AND usuario_id = ? FOR UPDATE',
			[id, usuarioId],
		);

		if (!atual) {
			await conexao.rollback();
			return res.status(404).json({ erro: 'Endereço não encontrado.' });
		}

		await conexao.query(
			'UPDATE enderecos SET principal = (id = ?) WHERE usuario_id = ?',
			[id, usuarioId],
		);

		await conexao.commit();
		return res.status(204).end();
	} catch (erro) {
		await conexao.rollback();
		console.error('Erro ao definir endereço principal:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível atualizar o endereço.' });
	} finally {
		conexao.release();
	}
}

module.exports = {
	listar,
	previsao,
	criar,
	atualizar,
	remover,
	tornarPrincipal,
};