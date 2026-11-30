import '../styles/banner-pagina.css';

export default function BannerPagina({ titulo, imagem }) {
	return (
		<section className="banner-pagina">
			{imagem && (
				<img
					src={imagem}
					alt=""
					className="banner-pagina__imagem"
					onError={(e) => {
						e.currentTarget.hidden = true;
					}}
				/>
			)}
			<div className="banner-pagina__conteudo">
				<svg
					className="banner-pagina__estrela"
					viewBox="0 0 24 24"
					aria-hidden="true"
				>
					<path d="M12 0C12.8 7.6 16.4 11.2 24 12C16.4 12.8 12.8 16.4 12 24C11.2 16.4 7.6 12.8 0 12C7.6 11.2 11.2 7.6 12 0Z" />
				</svg>
				<h1 className="banner-pagina__titulo">{titulo}</h1>
			</div>
		</section>
	);
}
