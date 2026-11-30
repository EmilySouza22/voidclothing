function cnpjValido(cnpj) {
	if (!/^\d{14}$/.test(cnpj) || /^(\d)\1{13}$/.test(cnpj)) return false;

	const digito = (base) => {
		const pesos =
			base.length === 12
				? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
				: [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
		const soma = base
			.split('')
			.reduce((total, d, i) => total + Number(d) * pesos[i], 0);
		const resto = soma % 11;
		return resto < 2 ? 0 : 11 - resto;
	};

	const primeiro = digito(cnpj.slice(0, 12));
	const segundo = digito(cnpj.slice(0, 12) + primeiro);
	return cnpj.endsWith(`${primeiro}${segundo}`);
}

module.exports = { cnpjValido };
