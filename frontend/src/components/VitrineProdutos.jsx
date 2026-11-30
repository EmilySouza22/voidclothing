import { Link } from 'react-router-dom';
import '../styles/vitrine-produtos.css';

const formatoPreco = new Intl.NumberFormat('pt-BR', {
	style: 'currency',
	currency: 'BRL',
});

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
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 2,
				nome: 'Camiseta Void Eclipse',
				preco: 149.9,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 3,
				nome: 'Jaqueta Blue Flame',
				preco: 459.9,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 4,
				nome: 'Calça Cargo Void Preta',
				preco: 329.9,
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
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 6,
				nome: 'Camiseta Espiritual Off-White',
				preco: 159.9,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 7,
				nome: 'Hoodie Void Verde',
				preco: 299.9,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
			{
				id: 8,
				nome: 'Camiseta Void Grafite',
				preco: 139.9,
				imagem: '/assets/img/produtos/modelo2-void.png',
			},
		],
	},
];

function BlocoVitrine({ id, titulo, produtos, verMais }) {
	const tituloId = `vitrine-${id}`;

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

			<ul className="vitrine__grade">
				{produtos.map((p) => (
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
							</div>
							<span className="vitrine__nome">{p.nome}</span>
							<span className="vitrine__preco">
								{formatoPreco.format(p.preco)}
							</span>
						</Link>
					</li>
				))}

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
