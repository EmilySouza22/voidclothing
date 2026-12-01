import { useEffect, useRef, useState } from 'react';
import './../styles/HeroCarousel.css';

const SLIDES = [
	{
		imagem: '/assets/img/logo/collection-void.png',
		alt: 'Void Clothing streetwear',
		subtitulo: 'Streetwear',
		titulo: 'Vista sua identidade',
	},
	{
		imagem: '/assets/img/logo/collection-void2.png',
		alt: 'Coleção Void',
		subtitulo: 'Drop I',
		titulo: 'Void',
	},
	{
		imagem: '/assets/img/logo/collection-void4.png',
		alt: 'Coleção Eclipse',
		subtitulo: 'Novidades',
		titulo: 'Em breve',
	},
	{
		imagem: '/assets/img/logo/collection-void3.png',
		alt: 'Coleção Blue Flame',
		subtitulo: 'Novidades',
		titulo: 'Em breve',
	},
];

export default function HeroCarousel({ slides = SLIDES, intervalo = 5000 }) {
	const [atual, setAtual] = useState(0);
	const toqueX = useRef(null);
	const total = slides.length;

	const irPara = (i) => setAtual((i + total) % total);

	useEffect(() => {
		if (total < 2) return;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const id = setTimeout(() => setAtual((a) => (a + 1) % total), intervalo);
		return () => clearTimeout(id);
	}, [atual, total, intervalo]);

	function fimDoToque(e) {
		if (toqueX.current === null) return;
		const dx = e.changedTouches[0].clientX - toqueX.current;
		if (Math.abs(dx) > 50) irPara(atual + (dx < 0 ? 1 : -1));
		toqueX.current = null;
	}

	return (
		<section
			className="hero"
			aria-roledescription="carrossel"
			aria-label="Destaques"
			onTouchStart={(e) => {
				toqueX.current = e.touches[0].clientX;
			}}
			onTouchEnd={fimDoToque}
		>
			{slides.map((s, i) => (
				<div
					key={s.imagem}
					className={`hero__slide${i === atual ? ' ativo' : ''}`}
					aria-hidden={i !== atual}
				>
					<img
						src={s.imagem}
						alt={s.alt}
						loading={i === 0 ? 'eager' : 'lazy'}
					/>
					{(s.titulo || s.subtitulo) && (
						<div className="hero__texto">
							{s.subtitulo && (
								<span className="hero__subtitulo">{s.subtitulo}</span>
							)}
							{s.titulo && <h2 className="hero__titulo">{s.titulo}</h2>}
						</div>
					)}
				</div>
			))}

			{total > 1 && (
				<>
					<button
						type="button"
						className="hero__seta hero__seta--ant"
						aria-label="Slide anterior"
						onClick={() => irPara(atual - 1)}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M15 5l-7 7 7 7" />
						</svg>
					</button>
					<button
						type="button"
						className="hero__seta hero__seta--prox"
						aria-label="Próximo slide"
						onClick={() => irPara(atual + 1)}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M9 5l7 7-7 7" />
						</svg>
					</button>

					<div className="hero__pontos">
						{slides.map((_, i) => (
							<button
								key={i}
								type="button"
								className={i === atual ? 'ativo' : undefined}
								aria-label={`Ir para o slide ${i + 1}`}
								aria-current={i === atual}
								onClick={() => irPara(i)}
							/>
						))}
					</div>
				</>
			)}
		</section>
	);
}
