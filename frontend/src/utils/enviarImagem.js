import api, { mensagemErro } from '../api/api';

const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];
const TAMANHO_MAXIMO = 2 * 1024 * 1024;

export async function enviarImagem(arquivo, pasta) {
	if (!TIPOS.includes(arquivo.type))
		throw new Error('Envie uma imagem JPG, PNG ou WEBP.');
	if (arquivo.size > TAMANHO_MAXIMO)
		throw new Error('A imagem deve ter no máximo 2 MB.');

	const dados = new FormData();
	dados.append('pasta', pasta);
	dados.append('imagem', arquivo);

	try {
		const { data } = await api.post('/admin/uploads', dados);
		return data.url;
	} catch (erro) {
		throw new Error(mensagemErro(erro));
	}
}
