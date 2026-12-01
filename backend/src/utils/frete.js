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

// Prazo de entrega por região, em dias úteis (contados a partir do dia seguinte)
const PRAZOS = {
	sudeste: { min: 1, max: 4 },
	sul: { min: 1, max: 5 },
	centroOeste: { min: 1, max: 5 },
	nordeste: { min: 2, max: 5 },
	norte: { min: 3, max: 6 },
};

const textoPrazo = ({ min, max }) => `${min} a ${max} dias úteis`;

// "YYYY-MM-DD" no horário local do servidor
function dataISO(data) {
	const m = String(data.getMonth() + 1).padStart(2, '0');
	const d = String(data.getDate()).padStart(2, '0');
	return `${data.getFullYear()}-${m}-${d}`;
}

// Soma dias úteis (pula sábado e domingo; feriados não entram na conta)
function somarDiasUteis(base, dias) {
	const data = new Date(base);
	let faltam = dias;
	while (faltam > 0) {
		data.setDate(data.getDate() + 1);
		const diaSemana = data.getDay();
		if (diaSemana !== 0 && diaSemana !== 6) faltam -= 1;
	}
	return data;
}

// Previsão de entrega para um estado: prazo em texto e as datas mínima e máxima
function previsaoEntrega(estado, base = new Date()) {
	if (typeof estado !== 'string' || !Object.hasOwn(REGIOES, estado))
		return null;

	const prazo = PRAZOS[REGIOES[estado]];
	return {
		prazo: textoPrazo(prazo),
		de: dataISO(somarDiasUteis(base, prazo.min)),
		ate: dataISO(somarDiasUteis(base, prazo.max)),
	};
}

function calcularFrete(estado, subtotalCentavos, configuracoes) {
	if (typeof estado !== 'string' || !Object.hasOwn(REGIOES, estado))
		return null;

	const regiao = REGIOES[estado];
	const minimo = configuracoes.freteGratisMinimoCentavos;
	const gratis = minimo !== null && subtotalCentavos >= minimo;

	return {
		centavos: gratis ? 0 : configuracoes.fretesCentavos[regiao],
		prazo: textoPrazo(PRAZOS[regiao]),
		faltaParaGratisCentavos:
			gratis || minimo === null ? 0 : minimo - subtotalCentavos,
	};
}

module.exports = { calcularFrete, previsaoEntrega };