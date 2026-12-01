const nodemailer = require('nodemailer');

let transporte = null;

function emailConfigurado() {
	return Boolean(
		process.env.SMTP_HOST &&
		process.env.SMTP_USER &&
		process.env.SMTP_PASS &&
		process.env.EMAIL_REMETENTE,
	);
}

function obterTransporte() {
	if (!transporte) {
		const porta = Number(process.env.SMTP_PORT) || 465;
		transporte = nodemailer.createTransport({
			host: process.env.SMTP_HOST,
			port: porta,
			secure: porta === 465,
			requireTLS: porta !== 465,
			auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
		});
	}
	return transporte;
}

function enviarEmail({ para, assunto, texto, html }) {
	return obterTransporte().sendMail({
		from: process.env.EMAIL_REMETENTE,
		to: para,
		subject: assunto,
		text: texto,
		html,
	});
}

function escaparHtml(texto) {
	const mapa = {
		'&': '&amp;',
		'<': '&lt;',
		'>': '&gt;',
		'"': '&quot;',
		"'": '&#39;',
	};
	return String(texto).replace(/[&<>"']/g, (c) => mapa[c]);
}

module.exports = { emailConfigurado, enviarEmail, escaparHtml };
