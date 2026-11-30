import '../styles/favoritos.css';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { mensagemErro } from '../api/api';
import ContaLayout from '../components/ContaLayout';
import BotaoFavorito from '../components/BotaoFavorito';
import { formatoPreco } from '../constants/pedidos';

export default function Favoritos() {
	const [produtos, setProdutos] = useState([]);
	const [carregando, setCarregando] = useState(true);
	const [erro, setErro] = useState('');
	const [aviso, setAviso] = useState('');
	const [tentativa, setTentativa] = useState(0);

	useEffect(() => {
		const controle = new AbortController();
		setErro('');

		api
			.get('/favoritos', { signal: controle.signal })
			.then(({ data }) => setProdutos(data))
			.catch((e) => {
				if (!controle.signal.aborted) setErro(mensagemErro(e));
			})
			.finally(() => {
				if (!controle.signal.aborted) setCarregando(false);
			});

		return () => controle.abort();
	}, [tentativa]);

	async function remover(produto) {
		setAviso('');
		setProdutos((lista) => lista.filter((p) => p.id !== produto.id));
		try {
			await api.delete(`/favoritos/${produto.id}`);
		} catch (e) {
			setAviso(mensagemErro(e));
			setTentativa((t) => t + 1);
		}
	}

	let conteudo;

	if (carregando) {
		conteudo = <p className="conta__aviso">Carregando favoritos...</p>;
	} else if (erro) {
		conteudo = (
			<div className="conta__aviso" role="alert">
				<p>{erro}</p>
				<button
					type="button"
					className="conta__botao"
					onClick={() => setTentativa((t) => t + 1)}
				>
					Tentar novamente
				</button>
			</div>
		);
	} else if (produtos.length === 0) {
		conteudo = (
			<div className="conta__aviso">
				<p>Você ainda não favoritou nenhum produto.</p>
				<Link to="/catalogo" className="conta__botao">
					Ver produtos
				</Link>
			</div>
		);
	} else {
		conteudo = (
			<ul className="favoritos__grade">
				{produtos.map((p) => (
					<li key={p.id} className="favoritos__item">
						<Link
							to={`/produto/${encodeURIComponent(p.id)}`}
							className="favoritos__card"
						>
							<div className="favoritos__foto">
								{p.imagem && (
									<img
										src={p.imagem}
										alt={p.nome}
										loading="lazy"
										decoding="async"
										onError={(e) => {
											e.currentTarget.hidden = true;
										}}
									/>
								)}
								{p.esgotado && (
									<span className="favoritos__selo">Esgotado</span>
								)}
							</div>
							<span className="favoritos__nome">{p.nome}</span>
							<span className="favoritos__preco">
								{p.precoPromocional !== null && (
									<s>{formatoPreco.format(p.preco)}</s>
								)}
								<span>{formatoPreco.format(p.precoFinal)}</span>
							</span>
						</Link>
						<BotaoFavorito
							ativo
							nome={p.nome}
							onClick={() => remover(p)}
							className="favoritos__botao"
						/>
					</li>
				))}
			</ul>
		);
	}

	return (
		<ContaLayout
			titulo="Favoritos"
			subtitulo="As peças que você salvou para depois."
		>
			<section className="conta__secao" aria-label="Produtos favoritos">
				<div className="conta__secao-topo">
					<span className="conta__contagem">
						{produtos.length} {produtos.length === 1 ? 'produto' : 'produtos'}
					</span>
				</div>
				{aviso && (
					<p className="favoritos__aviso" role="alert">
						{aviso}
					</p>
				)}
				{conteudo}
			</section>
		</ContaLayout>
	);
}
