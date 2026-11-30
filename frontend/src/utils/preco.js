export function precoParaTexto(valor) {
	return typeof valor === 'number' && valor >= 0
		? valor.toFixed(2).replace('.', ',')
		: '';
}

export function limparPreco(valor) {
	const soDigitosEVirgula = valor.replace(/[^\d,]/g, '');
	const umaVirgula = soDigitosEVirgula.replace(/,(?=.*,)/g, '');
	return umaVirgula.replace(/,(\d{0,2}).*/, ',$1').slice(0, 9);
}

export function textoParaPreco(texto) {
	if (texto === '' || texto === null || texto === undefined) return null;
	const numero = Number(String(texto).replace(',', '.'));
	return Number.isFinite(numero) && numero >= 0
		? Math.round(numero * 100) / 100
		: null;
}
