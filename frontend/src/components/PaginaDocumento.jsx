import '../styles/documento.css';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';

const numero = (i) => String(i + 1).padStart(2, '0');

export default function PaginaDocumento({ documento }) {
	const { titulo, atualizadoEm, introducao, secoes } = documento;

	useEffect(() => {
		const anterior = document.title;
		document.title = `${titulo} | Void Clothing`;
		window.scrollTo(0, 0);
		return () => {
			document.title = anterior;
		};
	}, [titulo]);

	return (
		<div className="documento-pagina">
			<article className="documento">
				<header className="documento__topo">
					<div className="documento__cabecalho">
						<svg
							className="documento__estrela"
							viewBox="0 0 24 24"
							aria-hidden="true"
						>
							<path d="M12 0C12.8 7.6 16.4 11.2 24 12C16.4 12.8 12.8 16.4 12 24C11.2 16.4 7.6 12.8 0 12C7.6 11.2 11.2 7.6 12 0Z" />
						</svg>
						<h1 className="documento__titulo">{titulo}</h1>
					</div>
					<p className="documento__data">Última atualização: {atualizadoEm}</p>
					{introducao && (
						<div className="documento__introducao">{introducao}</div>
					)}
				</header>

				<div className="documento__corpo">
					<nav className="documento__sumario" aria-label="Nesta página">
						<span className="documento__sumario-titulo">Nesta página</span>
						<ol>
							{secoes.map((secao, i) => (
								<li key={secao.id}>
									<a href={`#${secao.id}`}>
										<span>{numero(i)}</span>
										{secao.titulo}
									</a>
								</li>
							))}
						</ol>
					</nav>

					<div>
						{secoes.map((secao, i) => (
							<section
								key={secao.id}
								id={secao.id}
								className="documento__secao"
								aria-labelledby={`${secao.id}-titulo`}
							>
								<h2 id={`${secao.id}-titulo`}>
									<span className="documento__numero">{numero(i)}</span>
									{secao.titulo}
								</h2>
								<div className="documento__texto">{secao.conteudo}</div>
							</section>
						))}

						<aside className="documento__contato">
							<p>Ficou com alguma dúvida?</p>
							<Link to="/contato" className="documento__botao">
								Fale com a gente
							</Link>
						</aside>
					</div>
				</div>
			</article>
		</div>
	);
}
