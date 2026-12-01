import '../styles/navbar.css';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api, { EVENTO_CARRINHO } from '../api/api';
import IconeRede from './IconeRede';
import { REDES } from '../constants/redes';

const MENUS = [
	{
		id: 'produtos',
		rotulo: 'Produtos',
		itens: [
			{ rotulo: 'Camisetas', para: '/catalogo?categoria=camisetas' },
			{ rotulo: 'Moletons', para: '/catalogo?categoria=moletons' },
			{ rotulo: 'Ver tudo', para: '/catalogo' },
		],
	},
	{
		id: 'void',
		rotulo: 'Void',
		itens: [
			{ rotulo: 'Sobre a Void', para: '/sobre' },
			{ rotulo: 'Contato', para: '/contato' },
			{ rotulo: 'FAQ', para: '/faq' },
		],
	},
];

const tirarFoco = () => document.activeElement?.blur();

// Até 99 mostra o número; acima disso, "99+" (para caber na bolinha)
const textoQuantidade = (n) => (n > 99 ? '99+' : String(n));

export default function Navbar() {
	const { estaLogado, ehEquipe, logout } = useAuth();
	const navigate = useNavigate();
	const location = useLocation();
	const ehHome = location.pathname === '/';

	let destinoPerfil = '/login';
	if (ehEquipe) destinoPerfil = '/admin';
	else if (estaLogado) destinoPerfil = '/minha-conta';

	const [gavetaAberta, setGavetaAberta] = useState(false);
	const [itensCarrinho, setItensCarrinho] = useState(0);
	const [submenu, setSubmenu] = useState(null);

	const submenuAtual = MENUS.find((m) => m.id === submenu);

	function abrirGaveta() {
		setSubmenu(null);
		setGavetaAberta(true);
	}

	function fecharGaveta() {
		setGavetaAberta(false);
		tirarFoco();
	}

	useEffect(() => {
		setGavetaAberta(false);
	}, [location.key]);

	// Quantidade de itens no carrinho: busca ao entrar, ao trocar de página
	// e sempre que o carrinho muda (evento disparado pelo api.js).
	useEffect(() => {
		if (!estaLogado || ehEquipe) {
			setItensCarrinho(0);
			return undefined;
		}

		let ativo = true;
		const buscar = () =>
			api
				.get('/carrinho', { silencioso: true })
				.then(({ data }) => {
					if (ativo) setItensCarrinho(data.resumo.quantidade);
				})
				.catch(() => { });

		buscar();
		window.addEventListener(EVENTO_CARRINHO, buscar);
		return () => {
			ativo = false;
			window.removeEventListener(EVENTO_CARRINHO, buscar);
		};
	}, [estaLogado, ehEquipe, location.key]);

	useEffect(() => {
		const aoTeclar = (e) => {
			if (e.key === 'Escape') setGavetaAberta(false);
		};
		window.addEventListener('keydown', aoTeclar);
		document.body.style.overflow = gavetaAberta ? 'hidden' : '';
		return () => {
			window.removeEventListener('keydown', aoTeclar);
			document.body.style.overflow = '';
		};
	}, [gavetaAberta]);

	function sair() {
		fecharGaveta();
		logout();
		navigate('/login');
	}

	const menuAtivo = (menu) =>
		menu.itens.some((it) => location.pathname === it.para.split('?')[0]);

	const classes = ['navbar', ehHome && 'navbar--home']
		.filter(Boolean)
		.join(' ');

	return (
		<header className={classes}>
			<div className="navbar__inner">
				<div className="navbar__esquerda">
					<button
						type="button"
						className="navbar__icone navbar__alternar"
						aria-label="Abrir menu"
						aria-expanded={gavetaAberta}
						onClick={abrirGaveta}
					>
						<svg viewBox="0 0 24 24">
							<path d="M3 7h18M3 12h18M3 17h18" />{' '}
						</svg>
					</button>

					<nav className="navbar__menu" aria-label="Principal">
						{MENUS.map((menu) => (
							<div key={menu.id} className="navbar__item">
								<button
									type="button"
									className={`navbar__gatilho${menuAtivo(menu) ? ' ativo' : ''}`}
									aria-haspopup="true"
								>
									{menu.rotulo}
								</button>
								<div className="navbar__dropdown">
									{menu.itens.map((it) => (
										<Link key={it.para} to={it.para} onClick={tirarFoco}>
											{it.rotulo}
										</Link>
									))}
								</div>
							</div>
						))}
					</nav>
				</div>

				<Link
					to="/"
					className="navbar__marca"
					aria-label="Void Clothing, página inicial"
				>
					<img src="/assets/img/logo/logo-void-white.png" alt="Void Clothing" />
				</Link>

				<div className="navbar__acoes">
					<Link to="/catalogo" className="navbar__icone" aria-label="Buscar">
						<svg viewBox="0 0 24 24">
							<circle cx="11" cy="11" r="6.5" />
							<path d="m20 20-4.2-4.2" />
						</svg>
					</Link>
					<Link
						to={destinoPerfil}
						className="navbar__icone"
						aria-label={ehEquipe ? 'Painel administrativo' : 'Minha conta'}
					>
						<svg viewBox="0 0 24 24">
							<circle cx="12" cy="8" r="4" />
							<path d="M4.5 20c1.2-3.5 4-5 7.5-5s6.3 1.5 7.5 5" />
						</svg>
					</Link>
					<Link
						to="/minha-conta/favoritos"
						className="navbar__icone"
						aria-label="Favoritos"
					>
						<svg viewBox="0 0 24 24">
							<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />
						</svg>
					</Link>
					<Link
						to="/carrinho"
						className="navbar__icone navbar__carrinho"
						aria-label={
							itensCarrinho > 0
								? `Carrinho, ${itensCarrinho} ${itensCarrinho === 1 ? 'item' : 'itens'}`
								: 'Carrinho'
						}
					>
						<svg viewBox="0 0 24 24">
							<path d="M5.5 8h13l-1 12h-11z" />
							<path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
						</svg>
						{itensCarrinho > 0 && (
							<span className="navbar__contador" aria-hidden="true">
								{textoQuantidade(itensCarrinho)}
							</span>
						)}
					</Link>
				</div>
			</div>

			<div
				className={`gaveta${gavetaAberta ? ' aberta' : ''}`}
				aria-hidden={!gavetaAberta}
			>
				<div className="gaveta__fundo" onClick={fecharGaveta} />
				<aside
					className="gaveta__painel"
					role="dialog"
					aria-modal="true"
					aria-label="Menu"
					onClick={(e) => {
						if (e.target.closest('a')) fecharGaveta();
					}}
				>
					<div className="gaveta__topo">
						{submenuAtual ? (
							<button
								type="button"
								className="gaveta__voltar"
								onClick={() => setSubmenu(null)}
							>
								<svg viewBox="0 0 24 24">
									<path d="m15 6-6 6 6 6" />
								</svg>
								Voltar
							</button>
						) : (
							<span className="gaveta__rotulo">Menu</span>
						)}
						<button
							type="button"
							className="gaveta__fechar"
							aria-label="Fechar menu"
							onClick={fecharGaveta}
						>
							<svg viewBox="0 0 24 24">
								<path d="M6 6l12 12M18 6 6 18" />
							</svg>
						</button>
					</div>

					{submenuAtual ? (
						<nav className="gaveta__sub" aria-label={submenuAtual.rotulo}>
							<span className="gaveta__subtitulo">{submenuAtual.rotulo}</span>
							{submenuAtual.itens.map((it) => (
								<Link key={it.para} to={it.para}>
									{it.rotulo}
								</Link>
							))}
						</nav>
					) : (
						<>
							<nav className="gaveta__principais" aria-label="Menu principal">
								{MENUS.map((menu) => (
									<button
										key={menu.id}
										type="button"
										className={`gaveta__principal${menuAtivo(menu) ? ' ativo' : ''}`}
										onClick={() => setSubmenu(menu.id)}
									>
										<span>{menu.rotulo}</span>
										<svg viewBox="0 0 24 24">
											<path d="m9 6 6 6-6 6" />
										</svg>
									</button>
								))}
							</nav>

							<div className="gaveta__secao">
								<span className="gaveta__titulo">Área do cliente</span>
								<Link to="/meus-pedidos">Pedidos</Link>
								<Link to="/minha-conta">Perfil</Link>
								<Link to="/minha-conta/favoritos">Favoritos</Link>
								<Link to="/trocas">Faça sua troca</Link>
								{ehEquipe && (
									<Link to="/admin" className="gaveta__admin">
										Painel
										<span>Admin</span>
									</Link>
								)}
								{estaLogado ? (
									<button type="button" onClick={sair}>
										Sair
									</button>
								) : (
									<Link to="/login">Entrar</Link>
								)}
							</div>

							<div className="gaveta__redes">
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
						</>
					)}
				</aside>
			</div>
		</header>
	);
}