const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { gerarToken } = require('./auth.controller');
const {
	corpoValido,
	lerNome,
	lerEmail,
	lerTelefone,
	erroSenha,
} = require('../utils/validacao');

async function resumo(req, res) {
	try {
		const clienteId = req.usuario.id;

		const [pedidos] = await db.execute(
			`SELECT p.id, p.total, p.status, p.criado_em,
              (SELECT pr.imagem_url
                 FROM pedido_itens pi
                 JOIN produto_variacoes v ON v.id = pi.variacao_id
                 JOIN produtos pr ON pr.id = v.produto_id
                WHERE pi.pedido_id = p.id
                ORDER BY pi.id
                LIMIT 1) AS imagem_url
         FROM pedidos p
        WHERE p.cliente_id = ?
        ORDER BY p.criado_em DESC
        LIMIT 20`,
			[clienteId],
		);

		const [[qtdPedidos]] = await db.execute(
			'SELECT COUNT(*) AS total FROM pedidos WHERE cliente_id = ?',
			[clienteId],
		);
		const [[qtdEnderecos]] = await db.execute(
			'SELECT COUNT(*) AS total FROM enderecos WHERE usuario_id = ?',
			[clienteId],
		);

		return res.json({
			totalPedidos: qtdPedidos.total,
			totalEnderecos: qtdEnderecos.total,
			pedidos,
		});
	} catch (err) {
		console.error(err);
		return res.status(500).json({ erro: 'Erro no servidor. Tente novamente.' });
	}
}

function invalido(res, campo, erro) {
	return res.status(400).json({ erro, campo });
}

async function atualizarPerfil(req, res) {
	const corpo = req.body;
	if (!corpoValido(corpo))
		return res.status(400).json({ erro: 'Requisição inválida.' });

	const nome = lerNome(corpo.nome);
	if (!nome)
		return invalido(
			res,
			'nome',
			'Informe o nome completo, usando apenas letras.',
		);

	const email = lerEmail(corpo.email);
	if (!email) return invalido(res, 'email', 'E-mail inválido.');

	const telefone = lerTelefone(corpo.telefone);
	if (!telefone.ok)
		return invalido(
			res,
			'telefone',
			'Telefone inválido. Informe DDD e número.',
		);

	const trocaSenha =
		corpo.novaSenha !== undefined &&
		corpo.novaSenha !== null &&
		corpo.novaSenha !== '';
	if (trocaSenha) {
		const mensagem = erroSenha(corpo.novaSenha);
		if (mensagem) return invalido(res, 'novaSenha', mensagem);
	}

	try {
		const [[atual]] = await db.execute(
			'SELECT id, email, senha_hash, perfil, versao_token FROM usuarios WHERE id = ? AND ativo = TRUE',
			[req.usuario.id],
		);

		if (!atual)
			return res
				.status(401)
				.json({ erro: 'Sessão inválida. Faça login novamente.' });

		const emailMudou = email !== atual.email;

		if (emailMudou || trocaSenha) {
			const { senhaAtual } = corpo;
			if (
				typeof senhaAtual !== 'string' ||
				!senhaAtual ||
				senhaAtual.length > 200
			) {
				return invalido(
					res,
					'senhaAtual',
					'Informe sua senha atual para confirmar.',
				);
			}

			const senhaOk = await bcrypt.compare(senhaAtual, atual.senha_hash);
			if (!senhaOk)
				return invalido(res, 'senhaAtual', 'Senha atual incorreta.');

			if (
				trocaSenha &&
				(await bcrypt.compare(corpo.novaSenha, atual.senha_hash))
			) {
				return invalido(
					res,
					'novaSenha',
					'A nova senha precisa ser diferente da atual.',
				);
			}
		}

		const versao = trocaSenha ? atual.versao_token + 1 : atual.versao_token;

		if (trocaSenha) {
			const senhaHash = await bcrypt.hash(corpo.novaSenha, 10);
			await db.execute(
				'UPDATE usuarios SET nome = ?, email = ?, telefone = ?, senha_hash = ?, versao_token = ? WHERE id = ?',
				[nome, email, telefone.valor, senhaHash, versao, atual.id],
			);
		} else {
			await db.execute(
				'UPDATE usuarios SET nome = ?, email = ?, telefone = ? WHERE id = ?',
				[nome, email, telefone.valor, atual.id],
			);
		}

		return res.json({
			token: gerarToken({
				id: atual.id,
				perfil: atual.perfil,
				versao_token: versao,
			}),
			usuario: {
				id: atual.id,
				nome,
				email,
				telefone: telefone.valor,
				perfil: atual.perfil,
			},
		});
	} catch (err) {
		if (err.code === 'ER_DUP_ENTRY') {
			return res
				.status(409)
				.json({ erro: 'Este e-mail já está em uso.', campo: 'email' });
		}
		console.error(err);
		return res.status(500).json({ erro: 'Erro no servidor. Tente novamente.' });
	}
}

module.exports = { resumo, atualizarPerfil };
