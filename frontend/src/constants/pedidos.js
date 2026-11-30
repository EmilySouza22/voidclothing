export const STATUS = {
	aguardando_pagamento: { texto: 'Aguardando pagamento', tipo: 'pendente' },
	pago: { texto: 'Pago', tipo: 'pago' },
	em_separacao: { texto: 'Em separação', tipo: 'separando' },
	enviado: { texto: 'Em trânsito', tipo: 'transito' },
	entregue: { texto: 'Entregue', tipo: 'entregue' },
	cancelado: { texto: 'Cancelado', tipo: 'cancelado' },
};

export const STATUS_PADRAO = { texto: 'Em análise', tipo: 'pendente' };

export const FORMAS_PAGAMENTO = {
	cartao_credito: 'Cartão de crédito',
	cartao_debito: 'Cartão de débito',
	pix: 'Pix',
	boleto: 'Boleto',
};

export const formatoPreco = new Intl.NumberFormat('pt-BR', {
	style: 'currency',
	currency: 'BRL',
});

export function dataBR(valor) {
	if (!valor) return '';
	const data = new Date(String(valor).replace(' ', 'T'));
	return Number.isNaN(data.getTime()) ? '' : data.toLocaleDateString('pt-BR');
}
