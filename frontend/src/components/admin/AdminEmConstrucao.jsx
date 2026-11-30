export default function AdminEmConstrucao({ titulo }) {
	return (
		<div className="admin-pagina">
			<header className="admin-pagina__topo">
				<div>
					<h1 className="admin-pagina__titulo">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M12 0C12.8 7.6 16.4 11.2 24 12C16.4 12.8 12.8 16.4 12 24C11.2 16.4 7.6 12.8 0 12C7.6 11.2 11.2 7.6 12 0Z" />
						</svg>
						{titulo}
					</h1>
					<p className="admin-pagina__subtitulo">
						Esta área está em construção.
					</p>
				</div>
			</header>
		</div>
	);
}
