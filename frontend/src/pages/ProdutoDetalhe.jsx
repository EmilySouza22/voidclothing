import '../styles/produto.css';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api, { mensagemErro } from '../api/api';
import { useAuth } from '../context/AuthContext';
import BotaoFavorito from '../components/BotaoFavorito';
import useFavoritos from '../hooks/useFavoritos';
import { formatoPreco } from '../constants/pedidos';

const ID_VALIDO = /^\d{1,10}$/;
const HEX_VALIDO = /^#[0-9a-f]{6}$/i;
const QUANTIDADE_MAXIMA = 10;

function Estrela({ className }) {
	return (
		<svg className={className} viewBox="0 0 24 24" aria-hidden="true">
			<path d="M12 0C12.8 7.6 16.4 11.2 24 12C16.4 12.8 12.8 16.4 12 24C11.2 16.4 7.6 12.8 0 12C7.6 11.2 11.2 7.6 12 0Z" />
		</svg>
	);
}

function Mais() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<path d="M12 5v14M5 12h14" />
		</svg>
	);
}

function Foto({ src, alt, className }) {
	const [falhou, setFalhou] = useState(false);

	if (!src || falhou) {
		return (
			<span className={`${className} produto__sem-foto`} aria-hidden="true">
				Void
			</span>
		);
	}

	return (
		<img
			className={className}
			src={src}
			alt={alt}
			decoding="async"
			onError={() => setFalhou(true)}
		/>
	);
}

function Preco({ preco, precoPromocional, precoFinal }) {
	return (
		<>
			{precoPromocional !== null && <s>{formatoPreco.format(preco)}</s>}
			<span>{formatoPreco.format(precoFinal)}</span>
		</>
	);
}

export default function ProdutoDetalhe() {
	const { id } = useParams();
	const idValido = ID_VALIDO.test(id || '');
	const navigate = useNavigate();
	const location = useLocation();
	const { estaLogado } = useAuth();
	const {
		favoritos,
		alternar: alternarFavorito,
		aviso: avisoFavorito,
	} = useFavoritos();

	const [produto, setProduto] = useState(null);
	const [carregando, setCarregando] = useState(idValido);
	const [erro, setErro] = useState('');
	const [cor, setCor] = useState('');
	const [tamanho, setTamanho] = useState('');
	const [quantidade, setQuantidade] = useState(1);
	const [erroSelecao, setErroSelecao] = useState('');
	const [enviando, setEnviando] = useState(false);
	const [retorno, setRetorno] = useState(null);

	useEffect(() => {
		setProduto(null);
		setTamanho('');
		setQuantidade(1);
		setErroSelecao('');
		setRetorno(null);

		if (!idValido) {
			setErro('Produto não encontrado.');
			setCarregando(false);
			return undefined;
		}

		const controle = new AbortController();
		setCarregando(true);
		setErro('');

		api
			.get(`/produtos/${id}`, { signal: controle.signal })
			.then(({ data }) => {
				setProduto(data);
				const inicial =
					data.variacoes.find((v) => v.disponivel) || data.variacoes[0];
				setCor(inicial ? inicial.cor : '');
				window.scrollTo(0, 0);
			})
			.catch((e) => {
				if (controle.signal.aborted) return;
				setErro(
					e.response && e.response.status === 404
						? 'Produto não encontrado.'
						: mensagemErro(e),
				);
			})
			.finally(() => {
				if (!controle.signal.aborted) setCarregando(false);
			});

		return () => controle.abort();
	}, [id, idValido]);

	useEffect(() => {
		if (!produto) return undefined;
		const anterior = document.title;
		document.title = `${produto.nome} | Void Clothing`;
		return () => {
			document.title = anterior;
		};
	}, [produto]);

	const cores = useMemo(() => {
		if (!produto) return [];
		const mapa = new Map();
		produto.variacoes.forEach((v) => {
			const atual = mapa.get(v.cor);
			mapa.set(v.cor, {
				nome: v.cor,
				hex: v.corHex,
				disponivel: Boolean(atual && atual.disponivel) || v.disponivel,
			});
		});
		return [...mapa.values()];
	}, [produto]);

	if (carregando) {
		return (
			<div className="produto-pagina">
				<div className="produto produto--carregando" aria-busy="true">
					<div className="produto__esqueleto-foto" />
					<div className="produto__esqueleto-info">
						<span />
						<span />
						<span />
					</div>
				</div>
			</div>
		);
	}

	if (erro || !produto) {
		return (
			<div className="produto-pagina">
				<div className="produto__vazio">
					<p>{erro || 'Produto não encontrado.'}</p>
					<Link to="/catalogo" className="produto__botao">
						Voltar ao catálogo
					</Link>
				</div>
			</div>
		);
	}

	const tamanhos = produto.variacoes.filter((v) => v.cor === cor);
	const variacao = tamanhos.find((v) => v.tamanho === tamanho) || null;
	const esgotado = produto.variacoes.every((v) => !v.disponivel);
	const temPromocao = produto.precoPromocional !== null;
	const desconto = temPromocao
		? Math.round((1 - produto.precoFinal / produto.preco) * 100)
		: 0;
	const paragrafos = String(produto.descricao || '')
		.split(/\n+/)
		.filter(Boolean);

	function escolherCor(nome) {
		setCor(nome);
		setTamanho('');
		setErroSelecao('');
		setRetorno(null);
	}

	function escolherTamanho(v) {
		if (!v.disponivel) return;
		setTamanho(v.tamanho);
		setErroSelecao('');
		setRetorno(null);
	}

	async function adicionar() {
		setRetorno(null);

		if (!variacao) {
			setErroSelecao('Selecione um tamanho.');
			return;
		}

		if (!estaLogado) {
			navigate('/login', { state: { from: { pathname: location.pathname } } });
			return;
		}

		setEnviando(true);
		try {
			await api.post('/carrinho/itens', {
				variacaoId: variacao.id,
				quantidade,
			});
			setRetorno({ tipo: 'sucesso', texto: 'Produto adicionado ao carrinho.' });
		} catch (e) {
			setRetorno({ tipo: 'erro', texto: mensagemErro(e) });
		} finally {
			setEnviando(false);
		}
	}

	let textoBotao = 'Adicionar ao carrinho';
	if (esgotado) textoBotao = 'Esgotado';
	else if (enviando) textoBotao = 'Adicionando...';

	return (
		<div className="produto-pagina">
			<div className="produto">
				<nav className="produto__trilha" aria-label="Você está em">
					<Link to="/catalogo">Catálogo</Link>
					<span aria-hidden="true">/</span>
					<Link
						to={`/catalogo?categoria=${encodeURIComponent(produto.categoria)}`}
					>
						{produto.categoria}
					</Link>
					<span aria-hidden="true">/</span>
					<span aria-current="page">{produto.nome}</span>
				</nav>

				<div className="produto__grade">
					<div className="produto__foto">
						<Foto
							key={produto.imagem}
							src={produto.imagem}
							alt={produto.nome}
							className="produto__imagem"
						/>
						{esgotado ? (
							<span className="produto__selo">Esgotado</span>
						) : (
							temPromocao && <span className="produto__selo">-{desconto}%</span>
						)}
						<BotaoFavorito
							ativo={favoritos.has(produto.id)}
							nome={produto.nome}
							onClick={() => alternarFavorito(produto.id)}
							className="produto__favorito"
						/>
					</div>

					<div className="produto__info">
						{produto.colecao && (
							<Link
								className="produto__colecao"
								to={`/catalogo?colecao=${produto.colecao.id}`}
							>
								Coleção {produto.colecao.nome}
							</Link>
						)}

						<h1 className="produto__nome">{produto.nome}</h1>

						<p className="produto__preco">
							<Preco {...produto} />
						</p>

						{avisoFavorito && (
							<p
								className="produto__retorno produto__retorno--erro"
								role="alert"
							>
								{avisoFavorito}
							</p>
						)}

						{cores.length > 0 && (
							<fieldset className="produto__opcoes">
								<legend>
									Cor: <strong>{cor}</strong>
								</legend>
								<div className="produto__cores">
									{cores.map((c) => (
										<button
											key={c.nome}
											type="button"
											className={`produto__cor${c.nome === cor ? ' ativa' : ''}${c.disponivel ? '' : ' indisponivel'}`}
											style={{
												'--cor': HEX_VALIDO.test(c.hex || '')
													? c.hex
													: '#d4d4d4',
											}}
											aria-pressed={c.nome === cor}
											aria-label={
												c.disponivel ? c.nome : `${c.nome} (esgotada)`
											}
											title={c.nome}
											onClick={() => escolherCor(c.nome)}
										/>
									))}
								</div>
							</fieldset>
						)}

						<fieldset className="produto__opcoes">
							<legend>
								Tamanho
								{tamanho && (
									<>
										: <strong>{tamanho}</strong>
									</>
								)}
							</legend>
							<div className="produto__tamanhos">
								{tamanhos.map((v) => (
									<button
										key={v.id}
										type="button"
										className={`produto__tamanho${v.tamanho === tamanho ? ' ativo' : ''}`}
										aria-pressed={v.tamanho === tamanho}
										aria-label={
											v.disponivel ? v.tamanho : `${v.tamanho} (esgotado)`
										}
										disabled={!v.disponivel}
										onClick={() => escolherTamanho(v)}
									>
										{v.tamanho}
									</button>
								))}
							</div>
							{erroSelecao && (
								<p
									className="produto__retorno produto__retorno--erro"
									role="alert"
								>
									{erroSelecao}
								</p>
							)}
							{variacao && variacao.ultimas && (
								<p className="produto__ultimas">Últimas unidades</p>
							)}
						</fieldset>

						<div className="produto__compra">
							<div
								className="produto__quantidade"
								role="group"
								aria-label="Quantidade"
							>
								<button
									type="button"
									aria-label="Diminuir quantidade"
									disabled={quantidade <= 1 || esgotado}
									onClick={() => setQuantidade((q) => Math.max(1, q - 1))}
								>
									−
								</button>
								<span aria-live="polite">{quantidade}</span>
								<button
									type="button"
									aria-label="Aumentar quantidade"
									disabled={quantidade >= QUANTIDADE_MAXIMA || esgotado}
									onClick={() =>
										setQuantidade((q) => Math.min(QUANTIDADE_MAXIMA, q + 1))
									}
								>
									+
								</button>
							</div>

							<button
								type="button"
								className="produto__adicionar"
								disabled={esgotado || enviando}
								onClick={adicionar}
							>
								{textoBotao}
							</button>
						</div>

						{retorno && (
							<p
								className={`produto__retorno produto__retorno--${retorno.tipo}`}
								role="status"
							>
								{retorno.texto}
								{retorno.tipo === 'sucesso' && (
									<>
										{' '}
										<Link to="/carrinho">Ver carrinho</Link>
									</>
								)}
							</p>
						)}

						{paragrafos.length > 0 && (
							<div className="produto__descricao">
								{paragrafos.map((texto, i) => (
									<p key={i}>{texto}</p>
								))}
							</div>
						)}

						<div className="produto__detalhes">
							<details>
								<summary>
									<span>Entrega</span>
									<Mais />
								</summary>
								<p>
									O frete e o prazo são calculados no checkout com base no seu
									CEP. <Link to="/faq">Ver prazos por região</Link>.
								</p>
							</details>
							<details>
								<summary>
									<span>Trocas e devoluções</span>
									<Mais />
								</summary>
								<p>
									Você tem até 7 dias corridos após o recebimento para desistir
									da compra. <Link to="/faq">Saiba mais</Link>.
								</p>
							</details>
						</div>
					</div>
				</div>

				{produto.relacionados.length > 0 && (
					<section
						className="produto__relacionados"
						aria-labelledby="produto-relacionados"
					>
						<div className="produto__relacionados-topo">
							<Estrela className="produto__estrela" />
							<h2 id="produto-relacionados">Você também pode gostar</h2>
							<span className="produto__linha" aria-hidden="true" />
						</div>
						<ul className="produto__relacionados-grade">
							{produto.relacionados.map((r) => (
								<li key={r.id}>
									<Link to={`/produto/${r.id}`} className="produto__card">
										<div className="produto__card-foto">
											<Foto
												key={r.imagem}
												src={r.imagem}
												alt={r.nome}
												className="produto__imagem"
											/>
										</div>
										<span className="produto__card-nome">{r.nome}</span>
										<span className="produto__card-preco">
											<Preco {...r} />
										</span>
									</Link>
								</li>
							))}
						</ul>
					</section>
				)}
			</div>
		</div>
	);
}
