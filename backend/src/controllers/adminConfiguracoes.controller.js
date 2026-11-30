const pool = require('../config/db');
const { registrarAuditoria } = require('../utils/auditoria');
const { corpoValido, lerEmail, lerTelefone } = require('../utils/validacao');
const { Invalido, lerTexto, responderErro } = require('../utils/entrada');
const { cnpjValido } = require('../utils/cnpj');
const {
	carregarConfiguracoes,
	invalidarConfiguracoes,
} = require('../utils/configuracoes');

const PADRAO_NOME_LOJA = /^[\p{L}\p{N}][\p{L}\p{N} .&-]*$/u;

const REDES = {
	instagramUrl: {
		rotulo: 'Instagram',
		hosts: ['instagram.com', 'www.instagram.com'],
	},
	tiktokUrl: { rotulo: 'TikTok', hosts: ['tiktok.com', 'www.tiktok.com'] },
	xUrl: {
		rotulo: 'X',
		hosts: ['x.com', 'www.x.com', 'twitter.com', 'www.twitter.com'],
	},
};

const REGIOES = ['sudeste', 'sul', 'centroOeste', 'nordeste', 'norte'];

function lerCentavos(valor, maximo, mensagem) {
	if (typeof valor !== 'number' || !Number.isFinite(valor))
		throw new Invalido(mensagem);
	const centavos = Math.round(valor * 100);
	if (
		Math.abs(centavos - valor * 100) > 1e-6 ||
		centavos < 0 ||
		centavos > maximo
	)
		throw new Invalido(mensagem);
	return centavos;
}

function lerUrlRede(valor, { rotulo, hosts }) {
	if (valor === null || valor === undefined || valor === '') return null;

	const mensagem = `Link do ${rotulo} inválido. Use o endereço completo do perfil, começando com https://.`;
	if (typeof valor !== 'string' || valor.length > 255)
		throw new Invalido(mensagem);

	let url;
	try {
		url = new URL(valor.trim());
	} catch {
		throw new Invalido(mensagem);
	}

	if (
		url.protocol !== 'https:' ||
		!hosts.includes(url.hostname) ||
		url.username ||
		url.password ||
		url.port
	) {
		throw new Invalido(mensagem);
	}

	return url.toString();
}

function lerConfiguracoes(corpo) {
	if (!corpoValido(corpo)) throw new Invalido('Requisição inválida.');

	const nomeLoja = lerTexto(corpo.nomeLoja, {
		min: 2,
		max: 60,
		padrao: PADRAO_NOME_LOJA,
		mensagem: 'Nome da loja inválido (2 a 60 caracteres).',
	});

	let cnpj = null;
	if (corpo.cnpj !== null && corpo.cnpj !== undefined && corpo.cnpj !== '') {
		if (typeof corpo.cnpj !== 'string') throw new Invalido('CNPJ inválido.');
		cnpj = corpo.cnpj.replace(/\D/g, '');
		if (!cnpjValido(cnpj)) throw new Invalido('CNPJ inválido.');
	}

	const emailSac = lerEmail(corpo.emailSac);
	if (!emailSac) throw new Invalido('E-mail do SAC inválido.');

	const telefone = lerTelefone(corpo.telefone);
	if (!telefone.ok)
		throw new Invalido('Telefone inválido. Informe DDD e número.');

	let whatsapp = null;
	if (
		corpo.whatsapp !== null &&
		corpo.whatsapp !== undefined &&
		corpo.whatsapp !== ''
	) {
		if (
			typeof corpo.whatsapp !== 'string' ||
			!/^55\d{10,11}$/.test(corpo.whatsapp)
		) {
			throw new Invalido('WhatsApp inválido. Informe DDD e número.');
		}
		whatsapp = corpo.whatsapp;
	}

	const redes = Object.fromEntries(
		Object.entries(REDES).map(([chave, regra]) => [
			chave,
			lerUrlRede(corpo[chave], regra),
		]),
	);

	if (
		!corpo.fretes ||
		typeof corpo.fretes !== 'object' ||
		Array.isArray(corpo.fretes)
	) {
		throw new Invalido('Valores de frete inválidos.');
	}
	const fretes = Object.fromEntries(
		REGIOES.map((regiao) => [
			regiao,
			lerCentavos(
				corpo.fretes[regiao],
				99999,
				'Valor de frete inválido (de R$ 0,00 a R$ 999,99).',
			),
		]),
	);

	const freteGratisMinimo =
		corpo.freteGratisMinimo === null
			? null
			: lerCentavos(
					corpo.freteGratisMinimo,
					9999999,
					'Valor mínimo do frete grátis inválido.',
				);

	return {
		nomeLoja,
		cnpj,
		emailSac,
		telefone: telefone.valor,
		whatsapp,
		...redes,
		fretes,
		freteGratisMinimo,
	};
}

function paraResposta(config) {
	const reais = (centavos) => (centavos === null ? null : centavos / 100);
	return {
		nomeLoja: config.nomeLoja,
		cnpj: config.cnpj,
		emailSac: config.emailSac,
		telefone: config.telefone,
		whatsapp: config.whatsapp,
		instagramUrl: config.instagramUrl,
		tiktokUrl: config.tiktokUrl,
		xUrl: config.xUrl,
		fretes: Object.fromEntries(
			REGIOES.map((r) => [r, reais(config.fretesCentavos[r])]),
		),
		freteGratisMinimo: reais(config.freteGratisMinimoCentavos),
		atualizadoEm: config.atualizadoEm,
		atualizadoPor: config.atualizadoPor,
	};
}

async function obter(req, res) {
	try {
		invalidarConfiguracoes();
		return res.json(paraResposta(await carregarConfiguracoes()));
	} catch (erro) {
		return responderErro(
			res,
			erro,
			'Não foi possível carregar as configurações.',
		);
	}
}

async function salvar(req, res) {
	try {
		const dados = lerConfiguracoes(req.body);
		const anterior = paraResposta(await carregarConfiguracoes());

		await pool.query(
			`UPDATE configuracoes
          SET nome_loja = ?, cnpj = ?, email_sac = ?, telefone = ?, whatsapp = ?,
              instagram_url = ?, tiktok_url = ?, x_url = ?,
              frete_sudeste = ?, frete_sul = ?, frete_centro_oeste = ?, frete_nordeste = ?, frete_norte = ?,
              frete_gratis_minimo = ?, atualizado_por = ?
        WHERE id = 1`,
			[
				dados.nomeLoja,
				dados.cnpj,
				dados.emailSac,
				dados.telefone,
				dados.whatsapp,
				dados.instagramUrl,
				dados.tiktokUrl,
				dados.xUrl,
				dados.fretes.sudeste / 100,
				dados.fretes.sul / 100,
				dados.fretes.centroOeste / 100,
				dados.fretes.nordeste / 100,
				dados.fretes.norte / 100,
				dados.freteGratisMinimo === null ? null : dados.freteGratisMinimo / 100,
				req.usuario.id,
			],
		);

		invalidarConfiguracoes();
		const atual = paraResposta(await carregarConfiguracoes());

		const campos = Object.keys(atual).filter(
			(chave) =>
				!['atualizadoEm', 'atualizadoPor'].includes(chave) &&
				JSON.stringify(atual[chave]) !== JSON.stringify(anterior[chave]),
		);

		if (campos.length) {
			await registrarAuditoria(null, {
				usuarioId: req.usuario.id,
				acao: 'configuracoes.editar',
				entidade: 'configuracoes',
				entidadeId: 1,
				detalhes: { campos },
			});
		}

		return res.json(atual);
	} catch (erro) {
		return responderErro(
			res,
			erro,
			'Não foi possível salvar as configurações.',
		);
	}
}

async function publicas(req, res) {
	try {
		const config = await carregarConfiguracoes();
		return res.json({
			nomeLoja: config.nomeLoja,
			cnpj: config.cnpj,
			emailSac: config.emailSac,
			telefone: config.telefone,
			whatsapp: config.whatsapp,
			redes: {
				instagram: config.instagramUrl,
				tiktok: config.tiktokUrl,
				x: config.xUrl,
			},
			freteGratisMinimo:
				config.freteGratisMinimoCentavos === null
					? null
					: config.freteGratisMinimoCentavos / 100,
		});
	} catch (erro) {
		return responderErro(
			res,
			erro,
			'Não foi possível carregar as informações da loja.',
		);
	}
}

module.exports = { obter, salvar, publicas };
