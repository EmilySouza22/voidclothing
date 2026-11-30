const PADRAO_NOME = /^[\p{L}][\p{L} .-]*$/u;
const PADRAO_EMAIL =
	/^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[a-z]{2,}$/i;
const REPETICAO = /(.)\1{4,}/u;

// Palavras que aparecem nas listas de senhas mais vazadas (e o nome da loja).
// Se, tirando números e símbolos, a senha for só uma delas, ela é recusada.
// Ex.: "Senha@123" vira "senha", "qwerty2024" vira "qwerty", "VoidClothing1" vira "voidclothing".
const PALAVRAS_OBVIAS = new Set([
	'senha',
	'senhas',
	'minhasenha',
	'password',
	'pass',
	'admin',
	'administrador',
	'teste',
	'test',
	'mudar',
	'mudarsenha',
	'trocar',
	'qwerty',
	'qwert',
	'asdf',
	'asdfgh',
	'zxcvbn',
	'abc',
	'abcd',
	'abcde',
	'abcdef',
	'abcdefg',
	'iloveyou',
	'teamo',
	'amor',
	'brasil',
	'flamengo',
	'corinthians',
	'palmeiras',
	'gremio',
	'login',
	'usuario',
	'user',
	'void',
	'voidclothing',
	'clothing',
]);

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

// Só as letras da senha, em minúsculo e sem acento ("Señha@123" -> "senha")
function letrasDaSenha(senha) {
	return senha
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^\p{L}]/gu, '');
}

function senhaObvia(senha) {
	const letras = letrasDaSenha(senha);
	return (
		letras.length < 3 || // "a1234567", "ab123456": quase só números
		PALAVRAS_OBVIAS.has(letras) || // "Senha@123", "qwerty2024"
		/(.)\1{3,}/u.test(senha) // "aaaa1111": mesmo caractere 4 vezes seguidas
	);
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
	if (senhaObvia(senha)) {
		return 'Essa senha é fácil de adivinhar. Evite palavras comuns (como "senha" ou o nome da loja), sequências e caracteres repetidos.';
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