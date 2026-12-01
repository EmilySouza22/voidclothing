import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api';
import '../styles/vitrine-produtos.css';

const PARCELAS = 6;

const formatoPreco = new Intl.NumberFormat('pt-BR', {
	style: 'currency',
	currency: 'BRL',
});

const IMAGEM_PADRAO = '/assets/img/produtos/modelo2-void.png';
const QTD_POR_BLOCO = 6;

// Os produtos vêm da API (banco de dados). Antes eram fixos aqui no código,
// com ids que não batiam com o banco: clicar em "Calça Cargo Preta" abria outro produto.
const BLOCOS = [
	{
		id: 'mais-vendidos',
		titulo: 'Peças mais vendidas',
		ordem: 'mais-vendidos',
		selo: 'Mais vendido',
		verMais: {
			para: '/catalogo?ordem=mais-vendidos',
			imagem: IMAGEM_PADRAO,
		},
	},
	{
		id: 'novidades',
		titulo: 'Novidades',
		ordem: 'novidades',
		selo: 'Novo',
		verMais: {
			para: '/catalogo?ordem=novidades',
			imagem: IMAGEM_PADRAO,
		},
	},
];

// Converte o produto da API para o formato que o card usa
function paraCard(produto, seloDoBloco, posicao) {
	const emPromocao =
		produto.precoPromocional !== null &&
		produto.precoPromocional < produto.preco;
	let selo = null;
	if (produto.esgotado) selo = 'Esgotado';
	else if (seloDoBloco === 'Novo' || posicao === 0) selo = seloDoBloco;

	return {
		id: produto.id,
		nome: produto.nome,
		preco: produto.precoFinal,
		precoAntigo: emPromocao ? produto.preco : null,
		selo,
		imagem: produto.imagem || IMAGEM_PADRAO,
	};
}

function seloDoProduto(p) {
	if (p.precoAntigo && p.precoAntigo > p.preco) {
		const desconto = Math.round((1 - p.preco / p.precoAntigo) * 100);
		return { texto: `-${desconto}%`, promo: true };
	}
	if (p.selo) return { texto: p.selo, promo: false };
	return null;
}

function BlocoVitrine({ id, titulo, produtos, verMais }) {
	const tituloId = `vitrine-${id}`;
	const gradeRef = useRef(null);
	const [podeAnt, setPodeAnt] = useState(false);
	const [podeProx, setPodeProx] = useState(false);

	const atualizarSetas = useCallback(() => {
		const el = gradeRef.current;
		if (!el) return;
		setPodeAnt(el.scrollLeft > 1);
		setPodeProx(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
	}, []);

	useEffect(() => {
		const el = gradeRef.current;
		if (!el) return;
		atualizarSetas();
		el.addEventListener('scroll', atualizarSetas, { passive: true });
		window.addEventListener('resize', atualizarSetas);
		return () => {
			el.removeEventListener('scroll', atualizarSetas);
			window.removeEventListener('resize', atualizarSetas);
		};
	}, [atualizarSetas]);

	function rolar(direcao) {
		const el = gradeRef.current;
		if (!el) return;
		const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
		const reduzido = window.matchMedia(
			'(prefers-reduced-motion: reduce)',
		).matches;
		el.scrollBy({
			left: direcao * (el.clientWidth + gap),
			behavior: reduzido ? 'auto' : 'smooth',
		});
	}

	return (
		<section className="vitrine__bloco" aria-labelledby={tituloId}>
			<div className="vitrine__topo">
				<svg
					className="vitrine__marcador"
					viewBox="0 0 24 24"
					aria-hidden="true"
				>
					<path d="M12 0C12.8 7.6 16.4 11.2 24 12C16.4 12.8 12.8 16.4 12 24C11.2 16.4 7.6 12.8 0 12C7.6 11.2 11.2 7.6 12 0Z" />
				</svg>
				<h2 id={tituloId} className="vitrine__titulo">
					{titulo}
				</h2>
				<span className="vitrine__linha" aria-hidden="true" />
			</div>

			<div className="vitrine__carrossel">
				{podeAnt && (
					<button
						type="button"
						className="vitrine__seta vitrine__seta--ant"
						aria-label={`${titulo}: anteriores`}
						onClick={() => rolar(-1)}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M15 5l-7 7 7 7" />
						</svg>
					</button>
				)}

				<ul className="vitrine__grade" ref={gradeRef}>
					{produtos.map((p) => {
						const selo = seloDoProduto(p);
						return (
							<li key={p.id}>
								<Link
									to={`/produto/${encodeURIComponent(p.id)}`}
									className="vitrine__card"
								>
									<div className="vitrine__foto">
										<img
											src={p.imagem}
											alt={p.nome}
											loading="lazy"
											decoding="async"
										/>
										{selo && (
											<span
												className={`vitrine__selo${selo.promo ? ' vitrine__selo--promo' : ''}`}
											>
												{selo.texto}
											</span>
										)}
									</div>
									<span className="vitrine__nome">{p.nome}</span>
									<span className="vitrine__precos">
										<span className="vitrine__preco">
											{formatoPreco.format(p.preco)}
										</span>
										{p.precoAntigo && (
											<span className="vitrine__preco-antigo">
												{formatoPreco.format(p.precoAntigo)}
											</span>
										)}
									</span>
									<span className="vitrine__parcela">
										ou {PARCELAS}x de {formatoPreco.format(p.preco / PARCELAS)}
									</span>
								</Link>
							</li>
						);
					})}

					<li className="vitrine__item-mais">
						<Link
							to={verMais.para}
							className="vitrine__mais"
							aria-label={`Ver mais: ${titulo}`}
						>
							<div className="vitrine__foto">
								<img
									src={verMais.imagem}
									alt=""
									loading="lazy"
									decoding="async"
								/>
								<span className="vitrine__mais-conteudo">
									<span className="vitrine__mais-icone">
										<svg viewBox="0 0 24 24">
											<path d="M12 5v14M5 12h14" />
										</svg>
									</span>
									<span>Ver mais</span>
								</span>
							</div>
						</Link>
					</li>
				</ul>

				{podeProx && (
					<button
						type="button"
						className="vitrine__seta vitrine__seta--prox"
						aria-label={`${titulo}: próximos`}
						onClick={() => rolar(1)}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M9 5l7 7-7 7" />
						</svg>
					</button>
				)}
			</div>
		</section>
	);
}

export default function VitrineProdutos({ blocos = BLOCOS }) {
	const [produtos, setProdutos] = useState({});
	const [erro, setErro] = useState(false);
	const [tentativa, setTentativa] = useState(0);

	useEffect(() => {
		const controle = new AbortController();
		setErro(false);

		Promise.all(
			blocos.map((bloco) =>
				api
					.get('/produtos', {
						params: { ordem: bloco.ordem, limite: QTD_POR_BLOCO },
						signal: controle.signal,
					})
					.then(({ data }) => [
						bloco.id,
						data.produtos.map((p, i) => paraCard(p, bloco.selo, i)),
					]),
			),
		)
			.then((pares) => setProdutos(Object.fromEntries(pares)))
			.catch(() => {
				if (!controle.signal.aborted) setErro(true);
			});

		return () => controle.abort();
	}, [blocos, tentativa]);

	if (erro) {
		return (
			<div className="vitrine">
				<p className="vitrine__erro">
					Não foi possível carregar os produtos.{' '}
					<button type="button" onClick={() => setTentativa((t) => t + 1)}>
						Tentar de novo
					</button>
				</p>
			</div>
		);
	}

	return (
		<div className="vitrine">
			{blocos.map((bloco) =>
				produtos[bloco.id] && produtos[bloco.id].length > 0 ? (
					<BlocoVitrine
						key={bloco.id}
						id={bloco.id}
						titulo={bloco.titulo}
						verMais={bloco.verMais}
						produtos={produtos[bloco.id]}
					/>
				) : null,
			)}
		</div>
	);
}