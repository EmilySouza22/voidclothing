import '../styles/sobre.css';
import BannerPagina from '../components/BannerPagina';

const MARCOS = [
	{
		ano: '2022',
		titulo: 'O primeiro passo',
		texto:
			'Depois de vender roupas de forma independente, surgiu a vontade de criar uma marca própria e construir algo que pudesse crescer.',
	},
	{
		ano: 'A CONSTRUÇÃO',
		titulo: 'Uma identidade própria',
		texto:
			'Aos poucos, a ideia ganhou forma. Vieram as escolhas, os fornecedores, os primeiros projetos e a construção da identidade da VOID.',
	},
	{
		ano: 'NOVA FASE',
		titulo: 'Além das vendas',
		texto:
			'O projeto deixou de ser apenas uma forma de vender roupas e passou a representar uma marca com personalidade, conceito e propósito.',
	},
	{
		ano: 'HOJE',
		titulo: 'Um projeto em evolução',
		texto:
			'A VOID segue crescendo, levando sua identidade para novos lugares e construindo sua história a cada coleção.',
	},
];

const IMAGENS = [
	{ src: '/assets/img/banners/void-estoque.webp', alt: 'Bastidores da Void' },
];

function Estrela({ className }) {
	return (
		<svg className={className} viewBox="0 0 24 24" aria-hidden="true">
			<path d="M12 0C12.8 7.6 16.4 11.2 24 12C16.4 12.8 12.8 16.4 12 24C11.2 16.4 7.6 12.8 0 12C7.6 11.2 11.2 7.6 12 0Z" />
		</svg>
	);
}

export default function Sobre() {
	return (
		<div className="sobre-pagina">
			<BannerPagina
				titulo="Sobre a Void"
				imagem="/assets/img/banners/background-sobre.png"
			/>

			<section className="sobre">
				<div className="sobre__conteudo">
					<div className="sobre__intro">
						<h2 className="sobre__titulo">O início de tudo</h2>

						<p className="sobre__texto">
							A VOID começou pequena, com algumas peças vendidas pelo WhatsApp
							para conhecidos da cidade. Em 2022, surgiu a vontade de
							transformar aquelas vendas em algo próprio.
						</p>
					</div>

					<ol className="linha-tempo">
						{MARCOS.map((marco) => (
							<li key={marco.titulo} className="linha-tempo__item">
								<Estrela className="linha-tempo__marcador" />

								<span className="linha-tempo__ano">{marco.ano}</span>

								<h3 className="linha-tempo__titulo">{marco.titulo}</h3>

								<p className="linha-tempo__texto">{marco.texto}</p>
							</li>
						))}
					</ol>
				</div>

				<div className="sobre__imagens">
					{IMAGENS.map((imagem) => (
						<figure key={imagem.src} className="sobre__imagem">
							<img
								src={imagem.src}
								alt={imagem.alt}
								loading="lazy"
								decoding="async"
							/>
						</figure>
					))}
					<img
						src="/assets/img/banners/effect.png"
						alt=""
						aria-hidden="true"
						className="sobre__enfeite"
						loading="lazy"
						decoding="async"
						onError={(e) => {
							e.currentTarget.hidden = true;
						}}
					/>
				</div>
			</section>
		</div>
	);
}
