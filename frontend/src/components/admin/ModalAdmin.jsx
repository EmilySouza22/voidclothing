import { useEffect, useRef } from 'react';

export default function ModalAdmin({ titulo, onFechar, children }) {
	const dialogo = useRef(null);

	useEffect(() => {
		const anterior = document.activeElement;
		const elemento = dialogo.current;
		if (elemento && !elemento.open) elemento.showModal();
		return () => {
			if (anterior && typeof anterior.focus === 'function') anterior.focus();
		};
	}, []);

	return (
		<dialog
			ref={dialogo}
			className="am"
			aria-labelledby="am-titulo"
			onClose={onFechar}
			onClick={(e) => {
				if (e.target === dialogo.current) onFechar();
			}}
		>
			<div className="am__conteudo">
				<div className="am__topo">
					<h2 id="am-titulo">{titulo}</h2>
					<button
						type="button"
						className="apr__icone-botao"
						aria-label="Fechar"
						onClick={onFechar}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M6 6l12 12M18 6 6 18" />
						</svg>
					</button>
				</div>
				{children}
			</div>
		</dialog>
	);
}
