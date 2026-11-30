export default function IconeRede({ id }) {
	const traco = { stroke: 'var(--rede-traco, #fff)' };

	return (
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<circle cx="12" cy="12" r="12" fill="currentColor" />
			<g
				fill="none"
				strokeWidth="1.6"
				strokeLinecap="round"
				strokeLinejoin="round"
				style={traco}
			>
				{id === 'instagram' && (
					<>
						<rect x="7" y="7" width="10" height="10" rx="3" />
						<circle cx="12" cy="12" r="2.4" />
						<circle cx="14.9" cy="9.1" r="0.3" />
					</>
				)}
				{id === 'tiktok' && (
					<>
						<path d="M12.5 6.5v8a2.3 2.3 0 1 1-2.3-2.3" />
						<path d="M12.5 6.5c.3 1.6 1.5 2.7 3 2.9" />
					</>
				)}
				{id === 'x' && <path d="M8 7.5l8 9M16 7.5l-8 9" />}
			</g>
		</svg>
	);
}
