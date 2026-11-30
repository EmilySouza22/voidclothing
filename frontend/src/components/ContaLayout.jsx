import '../styles/conta.css';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icone from './IconeConta';

const MENU = [
	{ nome: 'Meu perfil', icone: 'user', para: '/minha-conta' },
	{ nome: 'Meus pedidos', icone: 'box', para: '/meus-pedidos' },
	{ nome: 'Favoritos', icone: 'heart', para: '/minha-conta/favoritos' },
	{ nome: 'Endereços', icone: 'pin', para: '/minha-conta/enderecos' },
];

export default function ContaLayout({ titulo, subtitulo, children }) {
	const navigate = useNavigate();
	const { logout } = useAuth();

	function sair() {
		logout();
		navigate('/login', { replace: true });
	}

	return (
		<div className="conta-pagina">
			<div className="conta">
				<header className="conta__topo">
					<div className="conta__cabecalho">
						<svg
							className="conta__estrela"
							viewBox="0 0 24 24"
							aria-hidden="true"
						>
							<path d="M12 0C12.8 7.6 16.4 11.2 24 12C16.4 12.8 12.8 16.4 12 24C11.2 16.4 7.6 12.8 0 12C7.6 11.2 11.2 7.6 12 0Z" />
						</svg>
						<div>
							<h1 className="conta__titulo">{titulo}</h1>
							{subtitulo && <p className="conta__subtitulo">{subtitulo}</p>}
						</div>
					</div>
					<button type="button" className="conta__sair" onClick={sair}>
						Sair da conta
						<Icone nome="seta" />
					</button>
				</header>

				<div className="conta__corpo">
					<nav className="conta__menu" aria-label="Menu da conta">
						{MENU.map((item) =>
							item.emBreve ? (
								<span
									key={item.nome}
									className="conta__menu-item conta__menu-item--off"
									aria-disabled="true"
								>
									<Icone nome={item.icone} />
									<span>{item.nome}</span>
									<small className="conta__em-breve">Em breve</small>
								</span>
							) : (
								<NavLink
									key={item.nome}
									to={item.para}
									end={item.para === '/minha-conta'}
									className={({ isActive }) =>
										`conta__menu-item${isActive ? ' conta__menu-item--ativo' : ''}`
									}
								>
									<Icone nome={item.icone} />
									<span>{item.nome}</span>
								</NavLink>
							),
						)}
					</nav>

					<div className="conta__conteudo">{children}</div>
				</div>
			</div>
		</div>
	);
}
