const pool = require('../config/db');

const PADRAO_NOME = /^[\p{L}][\p{L} .-]*$/u;
const PADRAO_EMAIL =
	/^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[a-z]{2,}$/i;
const PADRAO_TELEFONE = /^\d{10,11}$/;
const PROIBIDOS_MENSAGEM = /[<>{}[\]`\\$=|^~]/;
const CONTROLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const REPETICAO = /(.)\1{9,}/u;

const SUCESSO = 'Mensagem enviada! Retornaremos em breve.';

function lerTexto(valor) {
	return typeof valor === 'string' ? valor.normalize('NFC').trim() : null;
}

function validar(corpo) {
	const erros = {};
	const nome = lerTexto(corpo.nome);
	const email = lerTexto(corpo.email);
	const mensagem = lerTexto(corpo.mensagem);
	const semTelefone =
		corpo.telefone === undefined ||
		corpo.telefone === null ||
		corpo.telefone === '';
	const telefone = semTelefone ? null : lerTexto(corpo.telefone);

	if (
		!nome ||
		nome.length < 2 ||
		nome.length > 100 ||
		!PADRAO_NOME.test(nome) ||
		REPETICAO.test(nome)
	) {
		erros.nome = 'Nome inválido.';
	}

	if (!email || email.length > 150 || !PADRAO_EMAIL.test(email)) {
		erros.email = 'E-mail inválido.';
	}

	if (!semTelefone && (!telefone || !PADRAO_TELEFONE.test(telefone))) {
		erros.telefone = 'Telefone inválido.';
	}

	if (
		!mensagem ||
		mensagem.length < 10 ||
		mensagem.length > 1000 ||
		PROIBIDOS_MENSAGEM.test(mensagem) ||
		CONTROLE.test(mensagem) ||
		REPETICAO.test(mensagem)
	) {
		erros.mensagem = 'Mensagem inválida.';
	}

	return {
		erros,
		dados: {
			nome: nome && nome.replace(/\s+/g, ' '),
			email: email && email.toLowerCase(),
			telefone,
			mensagem: mensagem && mensagem.replace(/\n{3,}/g, '\n\n'),
		},
	};
}

async function enviar(req, res) {
	const corpo = req.body;

	if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) {
		return res.status(400).json({ erro: 'Requisição inválida.' });
	}

	if (corpo.site !== undefined && corpo.site !== '') {
		return res.status(201).json({ mensagem: SUCESSO });
	}

	const { erros, dados } = validar(corpo);

	if (Object.keys(erros).length) {
		return res
			.status(400)
			.json({ erro: 'Verifique os campos destacados.', campos: erros });
	}

	try {
		await pool.query(
			'INSERT INTO contato_mensagens (nome, email, telefone, mensagem) VALUES (?, ?, ?, ?)',
			[dados.nome, dados.email, dados.telefone, dados.mensagem],
		);
		return res.status(201).json({ mensagem: SUCESSO });
	} catch (erro) {
		console.error('Erro ao salvar mensagem de contato:', erro);
		return res
			.status(500)
			.json({
				erro: 'Não foi possível enviar a mensagem. Tente novamente mais tarde.',
			});
	}
}

module.exports = { enviar };
