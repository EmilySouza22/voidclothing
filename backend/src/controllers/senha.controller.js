const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { corpoValido, lerEmail, erroSenha } = require('../utils/validacao');
const { registrarAuditoria } = require('../utils/auditoria');
const {
	emailConfigurado,
	enviarEmail,
	escaparHtml,
} = require('../utils/email');

const VALIDADE_MINUTOS = 30;
const LIMITE_POR_HORA = 3;
const PADRAO_TOKEN = /^[a-f0-9]{64}$/;
const RESPOSTA_PADRAO =
	'Se este e-mail estiver cadastrado, você vai receber um link para criar uma nova senha em alguns minutos. Confira também a caixa de spam.';
const LINK_INVALIDO =
	'Este link é inválido ou expirou. Peça um novo link de recuperação.';

const hashToken = (token) =>
	crypto.createHash('sha256').update(token).digest('hex');

function origemFrontend() {
	try {
		const url = new URL(process.env.FRONTEND_URL);
		return ['http:', 'https:'].includes(url.protocol) ? url.origin : null;
	} catch {
		return null;
	}
}

function montarEmail(nome, link) {
	const primeiroNome = String(nome).split(' ')[0];

	const texto = [
		`Olá, ${primeiroNome}!`,
		'',
		'Recebemos um pedido para redefinir a senha da sua conta na Void Clothing.',
		`Para criar uma nova senha, acesse o link abaixo. Ele vale por ${VALIDADE_MINUTOS} minutos e só pode ser usado uma vez:`,
		link,
		'',
		'Se não foi você, ignore este e-mail. Sua senha continua a mesma.',
		'',
		'Void Clothing',
	].join('\n');

	const html = `
<div style="background:#ffffff;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#111111;">
  <div style="max-width:480px;margin:0 auto;border:1px solid #e5e5e5;border-radius:12px;padding:32px;">
    <p style="margin:0 0 24px;font-size:20px;font-weight:bold;letter-spacing:4px;">VOID</p>
    <p style="margin:0 0 16px;font-size:16px;">Olá, ${escaparHtml(primeiroNome)}!</p>
    <p style="margin:0 0 24px;font-size:14px;line-height:1.6;">
      Recebemos um pedido para redefinir a senha da sua conta na Void Clothing.
      O link abaixo vale por ${VALIDADE_MINUTOS} minutos e só pode ser usado uma vez.
    </p>
    <a href="${escaparHtml(link)}" style="display:inline-block;background:#111111;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:bold;">
      Criar nova senha
    </a>
    <p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#666666;">
      Se não foi você, ignore este e-mail. Sua senha continua a mesma.
    </p>
  </div>
</div>`;

	return { texto, html };
}

function despacharEmail(usuario, link) {
	if (!emailConfigurado()) {
		if (process.env.NODE_ENV !== 'production') {
			console.log(
				`\n[DEV] Envio de e-mail não configurado. Link de redefinição para ${usuario.email}:\n${link}\n`,
			);
		} else {
			console.error(
				'Envio de e-mail não configurado: preencha as variáveis SMTP_* e EMAIL_REMETENTE.',
			);
		}
		return;
	}

	const { texto, html } = montarEmail(usuario.nome, link);
	enviarEmail({
		para: usuario.email,
		assunto: 'Redefinição de senha - Void Clothing',
		texto,
		html,
	}).catch((erro) =>
		console.error('Erro ao enviar e-mail de redefinição:', erro.message),
	);
}

async function esqueciSenha(req, res) {
	if (!corpoValido(req.body))
		return res.status(400).json({ erro: 'Requisição inválida.' });

	const email = lerEmail(req.body.email);
	if (!email)
		return res.status(400).json({ erro: 'Informe um e-mail válido.' });

	const origem = origemFrontend();
	if (!origem) {
		console.error('FRONTEND_URL ausente ou inválida no .env do backend.');
		return res
			.status(500)
			.json({
				erro: 'Não foi possível enviar o link agora. Tente novamente mais tarde.',
			});
	}

	try {
		await pool.query(
			'DELETE FROM redefinicoes_senha WHERE expira_em < NOW() - INTERVAL 1 DAY',
		);

		const [[usuario]] = await pool.query(
			'SELECT id, nome, email FROM usuarios WHERE email = ? AND ativo = TRUE',
			[email],
		);

		if (usuario) {
			const [[{ recentes }]] = await pool.query(
				'SELECT COUNT(*) AS recentes FROM redefinicoes_senha WHERE usuario_id = ? AND criado_em > NOW() - INTERVAL 1 HOUR',
				[usuario.id],
			);

			if (Number(recentes) < LIMITE_POR_HORA) {
				const token = crypto.randomBytes(32).toString('hex');

				await pool.query(
					'UPDATE redefinicoes_senha SET usado_em = NOW() WHERE usuario_id = ? AND usado_em IS NULL',
					[usuario.id],
				);
				await pool.query(
					'INSERT INTO redefinicoes_senha (usuario_id, token_hash, expira_em) VALUES (?, ?, NOW() + INTERVAL ? MINUTE)',
					[usuario.id, hashToken(token), VALIDADE_MINUTOS],
				);

				despacharEmail(usuario, `${origem}/redefinir-senha#${token}`);
			}
		}

		return res.json({ mensagem: RESPOSTA_PADRAO });
	} catch (erro) {
		console.error('Erro ao pedir redefinição de senha:', erro);
		return res
			.status(500)
			.json({
				erro: 'Não foi possível enviar o link agora. Tente novamente mais tarde.',
			});
	}
}

async function redefinirSenha(req, res) {
	if (!corpoValido(req.body))
		return res.status(400).json({ erro: 'Requisição inválida.' });

	const { token, senha } = req.body;
	if (typeof token !== 'string' || !PADRAO_TOKEN.test(token)) {
		return res.status(400).json({ erro: LINK_INVALIDO });
	}

	const problemaSenha = erroSenha(senha);
	if (problemaSenha) return res.status(400).json({ erro: problemaSenha });

	const conexao = await pool.getConnection();
	try {
		await conexao.beginTransaction();

		const [[pedido]] = await conexao.query(
			`SELECT r.id, r.usuario_id
			   FROM redefinicoes_senha r
			   JOIN usuarios u ON u.id = r.usuario_id
			  WHERE r.token_hash = ?
			    AND r.usado_em IS NULL
			    AND r.expira_em > NOW()
			    AND u.ativo = TRUE
			  FOR UPDATE`,
			[hashToken(token)],
		);

		if (!pedido) {
			await conexao.rollback();
			return res.status(400).json({ erro: LINK_INVALIDO });
		}

		const senhaHash = await bcrypt.hash(senha, 10);

		await conexao.query(
			'UPDATE usuarios SET senha_hash = ?, versao_token = versao_token + 1 WHERE id = ?',
			[senhaHash, pedido.usuario_id],
		);
		await conexao.query(
			'UPDATE redefinicoes_senha SET usado_em = NOW() WHERE usuario_id = ? AND usado_em IS NULL',
			[pedido.usuario_id],
		);
		await registrarAuditoria(conexao, {
			usuarioId: pedido.usuario_id,
			acao: 'senha.redefinir',
			entidade: 'usuario',
			entidadeId: pedido.usuario_id,
		});

		await conexao.commit();
		return res.json({
			mensagem: 'Senha alterada! Agora é só entrar com a nova senha.',
		});
	} catch (erro) {
		await conexao.rollback();
		console.error('Erro ao redefinir senha:', erro);
		return res
			.status(500)
			.json({ erro: 'Não foi possível alterar a senha. Tente novamente.' });
	} finally {
		conexao.release();
	}
}

module.exports = { esqueciSenha, redefinirSenha };
