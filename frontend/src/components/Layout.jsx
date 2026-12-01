import { useLayoutEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

export default function Layout() {
	const { pathname, hash } = useLocation();

	// Ao trocar de página, volta para o topo na hora (sem animação).
	useLayoutEffect(() => {
		if (hash) return; // links com #âncora cuidam da própria rolagem
		window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
	}, [pathname, hash]);

	return (
		<>
			<Navbar />
			<main>
				<Outlet />
			</main>
			<Footer />
		</>
	);
}