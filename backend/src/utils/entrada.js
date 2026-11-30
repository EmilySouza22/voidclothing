const pool = require('../config/db');

const PROIBIDOS_TEXTO = /[<>{}[\]`\\$=|^~]/;
const CONTROLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const PADRAO_BUSCA = /^[\p{L}\p{N}][\p{L}\p{N} .@_+-]*$/u;

class Invalido extends Error {
	constructor(mensagem = 'Dados inválidos.', status = 400) {
		super(mensagem);
		this.status = status;
	}
}

function lerIdTexto(valor) {
	return typeof valor === 'string' && /^\d{1,10}$/.test(valor)
		? Number(valor)
		: null;
}

function lerPagina(valor, maxima = 1000) {
	if (valor === undefined || valor === '') return 1;
	const pagina = lerIdTexto(valor);
	if (!pagina || pagina > maxima) throw new Invalido('Filtros inválidos.');
	return pagina;
}

function lerTexto(
	valor,
	{
		min = 0,
		max,
		obrigatorio = true,
		padrao = null,
		mensagem = 'Dados inválidos.',
	},
) {
	if (valor === undefined || valor === null || valor === '') {
		if (obrigatorio) throw new Invalido(mensagem);
		return null;
	}
	if (typeof valor !== 'string') throw new Invalido(mensagem);

	const limpo = valor
		.normalize('NFC')
		.trim()
		.replace(/[ \t]+/g, ' ');
	if (!limpo) {
		if (obrigatorio) throw new Invalido(mensagem);
		return null;
	}

	const invalido =
		limpo.length < min ||
		limpo.length > max ||
		CONTROLE.test(limpo) ||
		PROIBIDOS_TEXTO.test(limpo) ||
		(padrao && !padrao.test(limpo));

	if (invalido) throw new Invalido(mensagem);
	return limpo;
}

function lerBusca(valor) {
	if (valor === undefined || valor === '') return null;
	if (typeof valor !== 'string') throw new Invalido('Filtros inválidos.');
	const limpo = valor.normalize('NFC').trim();
	if (!limpo) return null;
	if (limpo.length > 60 || !PADRAO_BUSCA.test(limpo))
		throw new Invalido('Filtros inválidos.');
	return limpo;
}

function escaparLike(texto) {
	return texto.replace(/[\\%_]/g, '\\$&');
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

function responderErro(res, erro, mensagem, { duplicado } = {}) {
	if (erro instanceof Invalido)
		return res.status(erro.status).json({ erro: erro.message });
	if (erro && erro.code === 'ER_DUP_ENTRY' && duplicado)
		return res.status(409).json({ erro: duplicado });
	console.error(mensagem, erro);
	return res.status(500).json({ erro: mensagem });
}

module.exports = {
	Invalido,
	lerIdTexto,
	lerPagina,
	lerTexto,
	lerBusca,
	escaparLike,
	emTransacao,
	responderErro,
};
