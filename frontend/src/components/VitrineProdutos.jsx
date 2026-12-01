import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/vitrine-produtos.css';

const PARCELAS = 6;

const formatoPreco = new Intl.NumberFormat('pt-BR', {
	style: 'currency',
	currency: 'BRL',
});

const TAMANHOS = ['P', 'M', 'G', 'GG'];

const BLOCOS = [
	{
		id: 'mais-vendidos',
		titulo: 'Peças mais vendidas',
		verMais: {
			para: '/catalogo?ordem=mais-vendidos',
			imagem: '/assets/img/produtos/modelo2-void.png',
		},
		produtos: [
			{
				id: 1,
				nome: 'Moletom Void Azul',
				preco: 299.9,
				selo: 'Mais vendido',
				tamanhos: TAMANHOS,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 2,
				nome: 'Camiseta Void Eclipse',
				preco: 149.9,
				tamanhos: TAMANHOS,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 3,
				nome: 'Jaqueta Blue Flame',
				preco: 459.9,
				precoAntigo: 549.9,
				tamanhos: TAMANHOS,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 4,
				nome: 'Calça Cargo Void Preta',
				preco: 329.9,
				tamanhos: TAMANHOS,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 9,
				nome: 'Moletom Void Preto',
				preco: 279.9,
				tamanhos: TAMANHOS,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 10,
				nome: 'Boné Void Eclipse',
				preco: 99.9,
				tamanhos: ['Único'],
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
		],
	},
	{
		id: 'novidades',
		titulo: 'Novidades',
		verMais: {
			para: '/catalogo?ordem=novidades',
			imagem: '/assets/img/produtos/modelo2-void.png',
		},
		produtos: [
			{
				id: 5,
				nome: 'Moletom Inferno Vermelho',
				preco: 319.9,
				selo: 'Novo',
				tamanhos: TAMANHOS,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 6,
				nome: 'Camiseta Espiritual Off-White',
				preco: 159.9,
				selo: 'Novo',
				tamanhos: TAMANHOS,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 7,
				nome: 'Hoodie Void Verde',
				preco: 299.9,
				selo: 'Novo',
				tamanhos: TAMANHOS,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 8,
				nome: 'Camiseta Void Grafite',
				preco: 139.9,
				selo: 'Novo',
				tamanhos: TAMANHOS,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 11,
				nome: 'Jaqueta Void Cinza',
				preco: 429.9,
				selo: 'Novo',
				tamanhos: TAMANHOS,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 12,
				nome: 'Calça Void Jogger',
				preco: 249.9,
				selo: 'Novo',
				tamanhos: TAMANHOS,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
		],
	},
];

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
										{p.tamanhos && p.tamanhos.length > 0 && (
											<span className="vitrine__tamanhos" aria-hidden="true">
												{p.tamanhos.map((t) => (
													<span key={t}>{t}</span>
												))}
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
	return (
		<div className="vitrine">
			{blocos.map((bloco) => (
				<BlocoVitrine key={bloco.id} {...bloco} />
			))}
		</div>
	);
}
