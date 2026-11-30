import '../styles/botao-favorito.css';

export default function BotaoFavorito({
	ativo,
	nome,
	onClick,
	className = '',
}) {
	return (
		<button
			type="button"
			className={`botao-favorito${ativo ? ' ativo' : ''} ${className}`}
			aria-pressed={ativo}
			aria-label={
				ativo
					? `Remover ${nome} dos favoritos`
					: `Adicionar ${nome} aos favoritos`
			}
			onClick={onClick}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
			</svg>
		</button>
	);
}
