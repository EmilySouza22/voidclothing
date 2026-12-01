import axios from 'axios';

export const CHAVE_TOKEN = 'voidclothing_token';
export const CHAVE_USUARIO = 'voidclothing_usuario';

const api = axios.create({
	baseURL: import.meta.env.VITE_API_URL || '/api',
});

api.interceptors.request.use((config) => {
	const token = localStorage.getItem(CHAVE_TOKEN);
	if (token) {
		config.headers.Authorization = `Bearer ${token}`;
	}
	return config;
});

// Avisa a navbar sempre que o carrinho muda (adicionar, alterar, remover ou finalizar pedido),
// para o número em cima do ícone do carrinho ficar sempre certo.
export const EVENTO_CARRINHO = 'carrinho:alterado';

function mudouCarrinho(config) {
	if (!config || !config.url || config.method === 'get') return false;
	return config.url.startsWith('/carrinho') || config.url === '/pedidos';
}

api.interceptors.response.use(
	(resposta) => {
		if (mudouCarrinho(resposta.config)) {
			window.dispatchEvent(new Event(EVENTO_CARRINHO));
		}
		return resposta;
	},
	(erro) => {
		const status = erro.response && erro.response.status;
		const ehLogin =
			erro.config && erro.config.url && erro.config.url.includes('/auth/login');
		// Pedidos feitos "por trás" (como o contador do carrinho) não mandam para o login
		const silencioso = erro.config && erro.config.silencioso;

		if (status === 401 && !ehLogin && !silencioso) {
			localStorage.removeItem(CHAVE_TOKEN);
			localStorage.removeItem(CHAVE_USUARIO);
			window.location.href = '/login';
		}
		return Promise.reject(erro);
	},
);

export function mensagemErro(erro) {
	if (erro.response && erro.response.data && erro.response.data.erro) {
		return erro.response.data.erro;
	}
	return 'Não foi possível conectar ao servidor';
}

export default api;