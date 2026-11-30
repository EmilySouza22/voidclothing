const REGIOES = {
	SP: 'sudeste',
	RJ: 'sudeste',
	MG: 'sudeste',
	ES: 'sudeste',
	PR: 'sul',
	SC: 'sul',
	RS: 'sul',
	DF: 'centro-oeste',
	GO: 'centro-oeste',
	MT: 'centro-oeste',
	MS: 'centro-oeste',
	BA: 'nordeste',
	SE: 'nordeste',
	AL: 'nordeste',
	PE: 'nordeste',
	PB: 'nordeste',
	RN: 'nordeste',
	CE: 'nordeste',
	PI: 'nordeste',
	MA: 'nordeste',
	PA: 'norte',
	AM: 'norte',
	AP: 'norte',
	RR: 'norte',
	RO: 'norte',
	AC: 'norte',
	TO: 'norte',
};

const TABELA = {
	sudeste: { centavos: 1990, prazo: '1 a 4 dias úteis' },
	sul: { centavos: 2490, prazo: '1 a 5 dias úteis' },
	'centro-oeste': { centavos: 2990, prazo: '1 a 5 dias úteis' },
	nordeste: { centavos: 3490, prazo: '2 a 5 dias úteis' },
	norte: { centavos: 3990, prazo: '3 a 6 dias úteis' },
};

const FRETE_GRATIS_CENTAVOS = 24990;

function calcularFrete(estado, subtotalCentavos) {
	if (typeof estado !== 'string' || !Object.hasOwn(REGIOES, estado))
		return null;
	const { centavos, prazo } = TABELA[REGIOES[estado]];
	const gratis = subtotalCentavos >= FRETE_GRATIS_CENTAVOS;
	return {
		centavos: gratis ? 0 : centavos,
		prazo,
		faltaParaGratisCentavos: gratis
			? 0
			: FRETE_GRATIS_CENTAVOS - subtotalCentavos,
	};
}

module.exports = { calcularFrete };
