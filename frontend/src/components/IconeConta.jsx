const ICONES = {
	user: (
		<>
			<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
			<circle cx="12" cy="7" r="4" />
		</>
	),
	box: (
		<>
			<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
			<path d="M3.27 6.96L12 12.01l8.73-5.05" />
			<path d="M12 22.08V12" />
		</>
	),
	heart: (
		<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
	),
	pin: (
		<>
			<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
			<circle cx="12" cy="10" r="3" />
		</>
	),
	card: (
		<>
			<rect x="1" y="4" width="22" height="16" rx="2" />
			<path d="M1 10h22" />
		</>
	),
	seta: (
		<>
			<path d="M5 12h14" />
			<path d="M12 5l7 7-7 7" />
		</>
	),
	voltar: (
		<>
			<path d="M19 12H5" />
			<path d="M12 19l-7-7 7-7" />
		</>
	),
	chevron: <path d="m6 9 6 6 6-6" />,
};

export default function IconeConta({ nome }) {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true">
			{ICONES[nome]}
		</svg>
	);
}
