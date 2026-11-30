const PADRAO_NOME = /^[\p{L}][\p{L} .-]*$/u;
const PADRAO_EMAIL =
	/^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[a-z]{2,}$/i;
const REPETICAO = /(.)\1{4,}/u;

function corpoValido(corpo) {
	return Boolean(corpo) && typeof corpo === 'object' && !Array.isArray(corpo);
}

function lerTexto(valor) {
	return typeof valor === 'string' ? valor.normalize('NFC').trim() : null;
}

function lerNome(valor) {
	const texto = lerTexto(valor);
	const nome = texto && texto.replace(/\s+/g, ' ');
	if (
		!nome ||
		nome.length < 3 ||
		nome.length > 100 ||
		!PADRAO_NOME.test(nome) ||
		REPETICAO.test(nome)
	) {
		return null;
	}
	return nome;
}

function lerEmail(valor) {
	const texto = lerTexto(valor);
	const email = texto && texto.toLowerCase();
	if (!email || email.length > 150 || !PADRAO_EMAIL.test(email)) return null;
	return email;
}

function lerTelefone(valor) {
	if (valor === undefined || valor === null || valor === '')
		return { ok: true, valor: null };
	if (typeof valor !== 'string' || valor.length > 20) return { ok: false };
	const digitos = valor.replace(/\D/g, '');
	return /^\d{10,11}$/.test(digitos)
		? { ok: true, valor: digitos }
		: { ok: false };
}

function erroSenha(senha) {
	if (
		typeof senha !== 'string' ||
		senha.length < 8 ||
		Buffer.byteLength(senha, 'utf8') > 72
	) {
		return 'A senha precisa ter entre 8 e 72 caracteres.';
	}
	if (!/\p{L}/u.test(senha) || !/\d/.test(senha)) {
		return 'A senha precisa ter pelo menos uma letra e um número.';
	}
	return null;
}

module.exports = {
	corpoValido,
	lerTexto,
	lerNome,
	lerEmail,
	lerTelefone,
	erroSenha,
};
