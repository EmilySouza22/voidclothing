import '../styles/carrinho.css';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { mensagemErro } from '../api/api';
import { formatoPreco } from '../constants/pedidos';

const QUANTIDADE_MAXIMA = 10;

function Foto({ src, alt }) {
	const [falhou, setFalhou] = useState(false);

	if (!src || falhou) {
		return <span className="carrinho__sem-foto">Void</span>;
	}

	return (
		<img
			src={src}
			alt={alt}
			loading="lazy"
			decoding="async"
			onError={() => setFalhou(true)}
		/>
	);
}

function problemaDoItem(item) {
	if (!item.disponivel) return 'Produto indisponível. Remova para continuar.';
	if (item.estoqueInsuficiente)
		return 'Quantidade indisponível em estoque. Reduza a quantidade.';
	return '';
}

export default function Carrinho() {
	const navigate = useNavigate();

	const [dados, setDados] = useState(null);
	const [carregando, setCarregando] = useState(true);
	const [erro, setErro] = useState('');
	const [aviso, setAviso] = useState('');
	const [ocupado, setOcupado] = useState(null);
	const [tentativa, setTentativa] = useState(0);

	useEffect(() => {
		const controle = new AbortController();
		setErro('');

		api
			.get('/carrinho', { signal: controle.signal })
			.then(({ data }) => setDados(data))
			.catch((e) => {
				if (!controle.signal.aborted) setErro(mensagemErro(e));
			})
			.finally(() => {
				if (!controle.signal.aborted) setCarregando(false);
			});

		return () => controle.abort();
	}, [tentativa]);

	const recarregar = () => setTentativa((t) => t + 1);

	async function mudarQuantidade(item, quantidade) {
		if (ocupado || quantidade < 1 || quantidade > QUANTIDADE_MAXIMA) return;
		setOcupado(item.variacaoId);
		setAviso('');
		try {
			await api.patch(`/carrinho/itens/${item.variacaoId}`, { quantidade });
			recarregar();
		} catch (e) {
			setAviso(mensagemErro(e));
		} finally {
			setOcupado(null);
		}
	}

	async function remover(item) {
		if (ocupado) return;
		setOcupado(item.variacaoId);
		setAviso('');
		try {
			await api.delete(`/carrinho/itens/${item.variacaoId}`);
			recarregar();
		} catch (e) {
			setAviso(mensagemErro(e));
		} finally {
			setOcupado(null);
		}
	}

	const itens = dados ? dados.itens : [];
	const resumo = dados ? dados.resumo : null;

	let conteudo;

	if (carregando) {
		conteudo = <p className="carrinho__vazio">Carregando carrinho...</p>;
	} else if (erro) {
		conteudo = (
			<div className="carrinho__vazio" role="alert">
				<p>{erro}</p>
				<button type="button" className="carrinho__botao" onClick={recarregar}>
					Tentar novamente
				</button>
			</div>
		);
	} else if (itens.length === 0) {
		conteudo = (
			<div className="carrinho__vazio">
				<p>Seu carrinho está vazio.</p>
				<Link to="/catalogo" className="carrinho__botao">
					Ver produtos
				</Link>
			</div>
		);
	} else {
		conteudo = (
			<div className="carrinho__grade">
				<section aria-label="Itens do carrinho">
					{aviso && (
						<p className="carrinho__aviso" role="alert">
							{aviso}
						</p>
					)}

					<ul className="carrinho__lista">
						{itens.map((item) => {
							const problema = problemaDoItem(item);
							const bloqueado = ocupado === item.variacaoId;
							const temPromocao = item.precoOriginal > item.precoUnitario;

							return (
								<li
									key={item.variacaoId}
									className={`carrinho__item${problema ? ' com-problema' : ''}`}
								>
									<Link
										to={`/produto/${item.produtoId}`}
										className="carrinho__foto"
										tabIndex={-1}
										aria-hidden="true"
									>
										<Foto src={item.imagem} alt="" />
									</Link>

									<div className="carrinho__info">
										<Link
											to={`/produto/${item.produtoId}`}
											className="carrinho__nome"
										>
											{item.nome}
										</Link>
										<span className="carrinho__variacao">
											{item.cor} · {item.tamanho}
										</span>
										<span className="carrinho__unitario">
											{temPromocao && (
												<s>{formatoPreco.format(item.precoOriginal)}</s>
											)}
											<span>{formatoPreco.format(item.precoUnitario)}</span>
										</span>
										{problema && (
											<span className="carrinho__problema">{problema}</span>
										)}
									</div>

									<div
										className="carrinho__quantidade"
										role="group"
										aria-label={`Quantidade de ${item.nome}`}
									>
										<button
											type="button"
											aria-label="Diminuir quantidade"
											disabled={
												bloqueado || !item.disponivel || item.quantidade <= 1
											}
											onClick={() => mudarQuantidade(item, item.quantidade - 1)}
										>
											−
										</button>
										<span aria-live="polite">{item.quantidade}</span>
										<button
											type="button"
											aria-label="Aumentar quantidade"
											disabled={
												bloqueado ||
												!item.disponivel ||
												item.estoqueInsuficiente ||
												item.quantidade >= QUANTIDADE_MAXIMA
											}
											onClick={() => mudarQuantidade(item, item.quantidade + 1)}
										>
											+
										</button>
									</div>

									<strong className="carrinho__subtotal">
										{formatoPreco.format(item.subtotal)}
									</strong>

									<button
										type="button"
										className="carrinho__remover"
										aria-label={`Remover ${item.nome} do carrinho`}
										disabled={bloqueado}
										onClick={() => remover(item)}
									>
										<svg viewBox="0 0 24 24" aria-hidden="true">
											<path d="M6 6l12 12M18 6 6 18" />
										</svg>
									</button>
								</li>
							);
						})}
					</ul>

					<Link to="/catalogo" className="carrinho__continuar">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M19 12H5" />
							<path d="M12 19l-7-7 7-7" />
						</svg>
						Continuar comprando
					</Link>
				</section>

				<aside className="carrinho__resumo" aria-labelledby="carrinho-resumo">
					<h2 id="carrinho-resumo">Resumo</h2>
					<dl>
						<div>
							<dt>Subtotal</dt>
							<dd>{formatoPreco.format(resumo.subtotal)}</dd>
						</div>
						<div>
							<dt>Frete</dt>
							<dd>Calculado no checkout</dd>
						</div>
						<div className="carrinho__total">
							<dt>Total</dt>
							<dd>{formatoPreco.format(resumo.subtotal)}</dd>
						</div>
					</dl>

					{!resumo.podeFinalizar && (
						<p className="carrinho__problema">
							Resolva os itens destacados para continuar.
						</p>
					)}

					<button
						type="button"
						className="carrinho__finalizar"
						disabled={!resumo.podeFinalizar || Boolean(ocupado)}
						onClick={() => navigate('/checkout')}
					>
						Finalizar compra
					</button>

					<p className="carrinho__seguro">
						Os preços e o estoque são confirmados no fechamento do pedido.
					</p>
				</aside>
			</div>
		);
	}

	return (
		<div className="carrinho-pagina">
			<div className="carrinho">
				<header className="carrinho__topo">
					<svg
						className="carrinho__estrela"
						viewBox="0 0 24 24"
						aria-hidden="true"
					>
						<path d="M12 0C12.8 7.6 16.4 11.2 24 12C16.4 12.8 12.8 16.4 12 24C11.2 16.4 7.6 12.8 0 12C7.6 11.2 11.2 7.6 12 0Z" />
					</svg>
					<h1>Carrinho</h1>
					{resumo && resumo.quantidade > 0 && (
						<>
							<span className="carrinho__divisor" aria-hidden="true">
								|
							</span>
							<span className="carrinho__contagem">
								{resumo.quantidade} {resumo.quantidade === 1 ? 'item' : 'itens'}
							</span>
						</>
					)}
				</header>

				{conteudo}
			</div>
		</div>
	);
}
