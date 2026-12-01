import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api';
import '../styles/colecoes-destaque.css';

const LOGO = '/assets/img/logo/Metallic-Void.png';

export default function ColecoesDestaque() {
	const [colecoes, setColecoes] = useState([]);

	useEffect(() => {
		const controle = new AbortController();
		api
			.get('/colecoes', { signal: controle.signal })
			.then(({ data }) => setColecoes(data.filter((c) => c.destaque && c.capa)))
			.catch(() => {});
		return () => controle.abort();
	}, []);

	if (colecoes.length === 0) return null;

	return (
		<section className="colecoes" aria-labelledby="colecoes-titulo">
			<div className="colecoes__topo">
				<svg
					className="colecoes__marcador"
					viewBox="0 0 24 24"
					aria-hidden="true"
				>
					<path d="M12 0C12.8 7.6 16.4 11.2 24 12C16.4 12.8 12.8 16.4 12 24C11.2 16.4 7.6 12.8 0 12C7.6 11.2 11.2 7.6 12 0Z" />
				</svg>
				<h2 id="colecoes-titulo" className="colecoes__titulo">
					Coleção Void
				</h2>
				<span className="colecoes__linha" aria-hidden="true" />
				<Link to="/catalogo" className="colecoes__ver">
					<span>Ver todos</span>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M5 12h14M13 6l6 6-6 6" />
					</svg>
				</Link>
			</div>

			<div className="colecoes__palco">
				<ul className="colecoes__grade">
					{colecoes.map((c) => (
						<li key={c.id}>
							<Link
								to={`/catalogo?colecao=${encodeURIComponent(c.id)}`}
								className="colecoes__card"
								aria-label={`Ver coleção ${c.nome}`}
							>
								<div className="colecoes__moldura">
									<img src={c.capa} alt="" loading="lazy" decoding="async" />
									<span className="colecoes__nome" aria-hidden="true">
										{c.nome}
									</span>
								</div>
							</Link>
						</li>
					))}
				</ul>

				<div className="colecoes__logo">
					<img src={LOGO} alt="Void" />
				</div>
			</div>
		</section>
	);
}
