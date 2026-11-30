import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api, { mensagemErro } from '../api/api';
import { useAuth } from '../context/AuthContext';

export default function useFavoritos() {
	const { estaLogado } = useAuth();
	const navigate = useNavigate();
	const location = useLocation();
	const [favoritos, setFavoritos] = useState(() => new Set());
	const [aviso, setAviso] = useState('');

	useEffect(() => {
		if (!estaLogado) {
			setFavoritos(new Set());
			return undefined;
		}

		const controle = new AbortController();
		api
			.get('/favoritos/ids', { signal: controle.signal })
			.then(({ data }) => setFavoritos(new Set(data)))
			.catch(() => {});

		return () => controle.abort();
	}, [estaLogado]);

	const alternar = useCallback(
		async (produtoId) => {
			if (!estaLogado) {
				navigate('/login', {
					state: { from: { pathname: location.pathname + location.search } },
				});
				return;
			}

			const ativo = favoritos.has(produtoId);
			const trocar = (lista) => {
				const nova = new Set(lista);
				if (ativo) nova.delete(produtoId);
				else nova.add(produtoId);
				return nova;
			};

			setAviso('');
			setFavoritos(trocar);

			try {
				if (ativo) await api.delete(`/favoritos/${produtoId}`);
				else await api.post(`/favoritos/${produtoId}`);
			} catch (erro) {
				setFavoritos((lista) => {
					const nova = new Set(lista);
					if (ativo) nova.add(produtoId);
					else nova.delete(produtoId);
					return nova;
				});
				setAviso(mensagemErro(erro));
			}
		},
		[estaLogado, favoritos, navigate, location.pathname, location.search],
	);

	return { favoritos, alternar, aviso };
}
