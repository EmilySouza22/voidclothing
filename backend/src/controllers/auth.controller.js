const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { permissoesDoCargo } = require('../utils/permissoes');
const {
	corpoValido,
	lerTexto,
	lerNome,
	lerEmail,
	lerTelefone,
	erroSenha,
} = require('../utils/validacao');

const HASH_FALSO = bcrypt.hashSync('void-usuario-inexistente', 10);

function gerarToken(usuario) {
	return jwt.sign(
		{ id: usuario.id, perfil: usuario.perfil, v: usuario.versao_token || 0 },
		process.env.JWT_SECRET,
		{ algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRES_IN || '8h' },
	);
}

async function cadastrar(req, res) {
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

	const mensagemSenha = erroSenha(corpo.senha);
	if (mensagemSenha) return res.status(400).json({ erro: mensagemSenha });

	const telefone = lerTelefone(corpo.telefone);
	if (!telefone.ok)
		return res
			.status(400)
			.json({ erro: 'Telefone inválido. Informe DDD e número.' });

	if (corpo.aceitouTermos !== true) {
		return res.status(400).json({
			erro: 'É preciso aceitar os Termos de Uso e a Política de Privacidade.',
		});
	}

	try {
		const senhaHash = await bcrypt.hash(corpo.senha, 10);

		const [resultado] = await db.execute(
			`INSERT INTO usuarios (nome, email, senha_hash, telefone, perfil, consentimento_em)
       VALUES (?, ?, ?, ?, 'cliente', NOW())`,
			[nome, email, senhaHash, telefone.valor],
		);

		const usuario = {
			id: resultado.insertId,
			perfil: 'cliente',
			versao_token: 0,
		};
		return res.status(201).json({
			token: gerarToken(usuario),
			usuario: { id: usuario.id, nome, email, perfil: 'cliente' },
		});
	} catch (err) {
		if (err.code === 'ER_DUP_ENTRY') {
			return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' });
		}
		console.error(err);
		return res.status(500).json({ erro: 'Erro no servidor. Tente novamente.' });
	}
}

async function login(req, res) {
	const corpo = req.body;
	const email = corpoValido(corpo) ? lerTexto(corpo.email) : null;
	const senha = corpoValido(corpo) ? corpo.senha : null;

	if (
		!email ||
		email.length > 150 ||
		typeof senha !== 'string' ||
		!senha ||
		senha.length > 200
	) {
		return res.status(400).json({ erro: 'Informe e-mail e senha.' });
	}

	try {
		const [linhas] = await db.execute(
			'SELECT id, nome, email, senha_hash, perfil, cargo, ativo, versao_token FROM usuarios WHERE email = ?',
			[email.toLowerCase()],
		);
		const usuario = linhas[0];

		const senhaOk = await bcrypt.compare(
			senha,
			usuario ? usuario.senha_hash : HASH_FALSO,
		);
		if (!usuario || !senhaOk) {
			return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
		}

		if (!usuario.ativo) {
			return res
				.status(403)
				.json({ erro: 'Conta desativada. Fale com a loja.' });
		}

		return res.json({
			token: gerarToken(usuario),
			usuario: {
				id: usuario.id,
				nome: usuario.nome,
				email: usuario.email,
				perfil: usuario.perfil,
				cargo: usuario.cargo,
				permissoes: permissoesDoCargo(usuario.cargo),
			},
		});
	} catch (err) {
		console.error(err);
		return res.status(500).json({ erro: 'Erro no servidor. Tente novamente.' });
	}
}

async function me(req, res) {
	try {
		const [linhas] = await db.execute(
			'SELECT id, nome, email, telefone, perfil, cargo FROM usuarios WHERE id = ? AND ativo = TRUE',
			[req.usuario.id],
		);
		if (!linhas[0]) return res.status(401).json({ erro: 'Sessão inválida.' });
		return res.json({
			...linhas[0],
			permissoes: permissoesDoCargo(linhas[0].cargo),
		});
	} catch (err) {
		console.error(err);
		return res.status(500).json({ erro: 'Erro no servidor. Tente novamente.' });
	}
}

module.exports = { cadastrar, login, me, gerarToken };
