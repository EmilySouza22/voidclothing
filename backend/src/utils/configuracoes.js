const pool = require('../config/db');

const VALIDADE_MS = 30 * 1000;

let cache = null;
let carregadoEm = 0;

const centavos = (valor) =>
	valor === null ? null : Math.round(Number(valor) * 100);

async function carregarConfiguracoes() {
	if (cache && Date.now() - carregadoEm < VALIDADE_MS) return cache;

	const [[linha]] = await pool.query(
		`SELECT c.nome_loja, c.cnpj, c.email_sac, c.telefone, c.whatsapp,
            c.instagram_url, c.tiktok_url, c.x_url,
            c.frete_sudeste, c.frete_sul, c.frete_centro_oeste, c.frete_nordeste, c.frete_norte,
            c.frete_gratis_minimo, c.atualizado_em, u.nome AS atualizado_por
       FROM configuracoes c
       LEFT JOIN usuarios u ON u.id = c.atualizado_por
      WHERE c.id = 1`,
	);

	if (!linha)
		throw new Error('A linha de configurações da loja não existe no banco.');

	cache = {
		nomeLoja: linha.nome_loja,
		cnpj: linha.cnpj,
		emailSac: linha.email_sac,
		telefone: linha.telefone,
		whatsapp: linha.whatsapp,
		instagramUrl: linha.instagram_url,
		tiktokUrl: linha.tiktok_url,
		xUrl: linha.x_url,
		fretesCentavos: {
			sudeste: centavos(linha.frete_sudeste),
			sul: centavos(linha.frete_sul),
			centroOeste: centavos(linha.frete_centro_oeste),
			nordeste: centavos(linha.frete_nordeste),
			norte: centavos(linha.frete_norte),
		},
		freteGratisMinimoCentavos: centavos(linha.frete_gratis_minimo),
		atualizadoEm: linha.atualizado_em,
		atualizadoPor: linha.atualizado_por,
	};
	carregadoEm = Date.now();

	return cache;
}

function invalidarConfiguracoes() {
	cache = null;
}

module.exports = { carregarConfiguracoes, invalidarConfiguracoes };
