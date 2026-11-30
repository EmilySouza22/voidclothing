const REGIOES = {
	SP: 'sudeste',
	RJ: 'sudeste',
	MG: 'sudeste',
	ES: 'sudeste',
	PR: 'sul',
	SC: 'sul',
	RS: 'sul',
	DF: 'centroOeste',
	GO: 'centroOeste',
	MT: 'centroOeste',
	MS: 'centroOeste',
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

const PRAZOS = {
	sudeste: '1 a 4 dias úteis',
	sul: '1 a 5 dias úteis',
	centroOeste: '1 a 5 dias úteis',
	nordeste: '2 a 5 dias úteis',
	norte: '3 a 6 dias úteis',
};

function calcularFrete(estado, subtotalCentavos, configuracoes) {
	if (typeof estado !== 'string' || !Object.hasOwn(REGIOES, estado))
		return null;

	const regiao = REGIOES[estado];
	const minimo = configuracoes.freteGratisMinimoCentavos;
	const gratis = minimo !== null && subtotalCentavos >= minimo;

	return {
		centavos: gratis ? 0 : configuracoes.fretesCentavos[regiao],
		prazo: PRAZOS[regiao],
		faltaParaGratisCentavos:
			gratis || minimo === null ? 0 : minimo - subtotalCentavos,
	};
}

module.exports = { calcularFrete };
