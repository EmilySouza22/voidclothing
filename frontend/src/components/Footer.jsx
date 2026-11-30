import { Link } from 'react-router-dom';
import '../styles/footer.css';
import IconeRede from './IconeRede';
import { REDES } from '../constants/redes';

const LOGO = '/assets/img/logo/Metallic-Void.png';

const COLUNAS = [
	{
		titulo: 'Void',
		links: [
			{ rotulo: 'Quem somos', para: '/sobre' },
			{ rotulo: 'Contato', para: '/contato' },
			{ rotulo: 'Solicite sua troca ou devolução', para: '/trocas' },
		],
	},
	{
		titulo: 'Políticas',
		links: [
			{ rotulo: 'Política de privacidade', para: '/politica-de-privacidade' },
			{ rotulo: 'Política de frete', para: '/politica-de-frete' },
			{ rotulo: 'Política de troca', para: '/politica-de-troca' },
			{ rotulo: 'Termos de serviço', para: '/termos-de-servico' },
			{ rotulo: 'FAQ', para: '/faq' },
		],
	},
	{
		titulo: 'Área do cliente',
		links: [
			{ rotulo: 'Minha conta', para: '/minha-conta' },
			{ rotulo: 'Meus pedidos', para: '/meus-pedidos' },
			{ rotulo: 'Carrinho', para: '/carrinho' },
		],
	},
];

function voltarAoTopo() {
	const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	window.scrollTo({ top: 0, behavior: reduzir ? 'auto' : 'smooth' });
}

export default function Footer() {
	const ano = new Date().getFullYear();

	return (
		<footer className="rodape">
			<div className="rodape__inner">
				<div className="rodape__marca">
					<Link to="/" aria-label="Void Clothing, página inicial">
						<img src={LOGO} alt="Void Clothing" />
					</Link>

					<div className="rodape__redes">
						{REDES.map((rede) => (
							<a
								key={rede.id}
								href={rede.href}
								target="_blank"
								rel="noopener noreferrer"
								aria-label={rede.rotulo}
							>
								<IconeRede id={rede.id} />
							</a>
						))}
					</div>
				</div>

				{COLUNAS.map((coluna) => (
					<nav
						key={coluna.titulo}
						className="rodape__coluna"
						aria-label={coluna.titulo}
					>
						<h2 className="rodape__titulo">{coluna.titulo}</h2>
						<ul>
							{coluna.links.map((link) => (
								<li key={link.para}>
									<Link to={link.para}>{link.rotulo}</Link>
								</li>
							))}
						</ul>
					</nav>
				))}
			</div>

			<div className="rodape__base">
				<p>Copyright © {ano} | Void Clothing | 99999999999</p>
				<button type="button" className="rodape__topo" onClick={voltarAoTopo}>
					<span>Voltar ao topo</span>
					<span className="rodape__circulo" aria-hidden="true">
						<svg viewBox="0 0 24 24">
							<path d="M12 18V6M6.5 11.5 12 6l5.5 5.5" />
						</svg>
					</span>
				</button>
			</div>
		</footer>
	);
}
