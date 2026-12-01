import '../../styles/admin.css';
import { useEffect, useState } from 'react';
import {
	Link,
	NavLink,
	Outlet,
	useLocation,
	useNavigate,
} from 'react-router-dom';
import api from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import Icone from './IconeAdmin';

const MENU = [
	{
		nome: 'Dashboard',
		icone: 'home',
		para: '/admin',
		permissao: 'dashboard.ver',
		exato: true,
	},
	{
		nome: 'Pedidos',
		icone: 'bag',
		para: '/admin/pedidos',
		permissao: 'pedidos.ver',
	},
	{
		nome: 'Trocas',
		icone: 'troca',
		para: '/admin/trocas',
		permissao: 'trocas.ver',
	},
	{
		nome: 'Produtos',
		icone: 'tag',
		para: '/admin/produtos',
		permissao: 'produtos.ver',
	},
	{
		nome: 'Estoque',
		icone: 'box',
		para: '/admin/estoque',
		permissao: 'estoque.ver',
	},
	{
		nome: 'Coleções',
		icone: 'grade',
		para: '/admin/colecoes',
		permissao: 'catalogo.editar',
	},
	{
		nome: 'Clientes',
		icone: 'user',
		para: '/admin/clientes',
		permissao: 'clientes.ver',
	},
	{
		nome: 'Equipe',
		icone: 'users',
		para: '/admin/equipe',
		permissao: 'equipe.gerenciar',
	},
	{
		nome: 'Financeiro',
		icone: 'dolar',
		para: '/admin/financeiro',
		permissao: 'financeiro.ver',
	},
	{
		nome: 'Fornecedores',
		icone: 'truck',
		para: '/admin/fornecedores',
		permissao: 'fornecedores.ver',
	},
];

export const CARGOS = {
	direcao: 'Direção',
	financeiro: 'Financeiro',
	estoque: 'Estoque e logística',
	vendas: 'Vendas',
	marketing: 'Marketing',
};

const CHAVE_MENU = 'void_admin_menu_recolhido';

function lerRecolhido() {
	try {
		return localStorage.getItem(CHAVE_MENU) === '1';
	} catch {
		return false;
	}
}

export default function AdminLayout() {
	const { usuario, pode, logout, atualizarUsuario } = useAuth();
	const navigate = useNavigate();
	const location = useLocation();

	const [recolhido, setRecolhido] = useState(lerRecolhido);
	const [aberto, setAberto] = useState(false);

	useEffect(() => {
		const controle = new AbortController();
		api
			.get('/auth/me', { signal: controle.signal })
			.then(({ data }) =>
				atualizarUsuario({
					id: data.id,
					nome: data.nome,
					email: data.email,
					perfil: data.perfil,
					cargo: data.cargo,
					permissoes: data.permissoes,
				}),
			)
			.catch(() => { });
		return () => controle.abort();
	}, [atualizarUsuario]);

	useEffect(() => {
		setAberto(false);
	}, [location.pathname]);

	useEffect(() => {
		try {
			localStorage.setItem(CHAVE_MENU, recolhido ? '1' : '0');
		} catch {
			return;
		}
	}, [recolhido]);

	function alternarMenu() {
		if (window.matchMedia('(max-width: 900px)').matches) setAberto((a) => !a);
		else setRecolhido((r) => !r);
	}

	function sair() {
		logout();
		navigate('/login', { replace: true });
	}

	const itens = MENU.filter((item) => pode(item.permissao));
	const nome = (usuario && usuario.nome) || '';
	const primeiroNome = nome.split(' ')[0] || 'equipe';
	const inicial = (nome.trim()[0] || 'V').toUpperCase();
	const menuExpandido = aberto || !recolhido;
	const dica = (texto) => (recolhido && !aberto ? texto : undefined);
	const podeConfigurar = pode('configuracoes.gerenciar');

	return (
		<div
			className={`admin${recolhido ? ' admin--recolhido' : ''}${aberto ? ' admin--aberto' : ''}`}
		>
			<header className="admin__topo">
				<button
					type="button"
					className="admin__alternar"
					aria-label={menuExpandido ? 'Recolher menu' : 'Abrir menu'}
					aria-expanded={menuExpandido}
					aria-controls="admin-menu"
					onClick={alternarMenu}
				>
					<Icone nome="menu" />
				</button>

				<Link
					to="/admin"
					className="admin__marca"
					aria-label="Painel Void Clothing"
				>
					<img src="/assets/img/logo/logo-void-black.png" alt="Void Clothing" />
				</Link>

				<div className="admin__acoes">
					<Link
						to="/"
						className="admin__ver-loja"
						aria-label="Ver loja"
						title="Abrir a loja"
					>
						<Icone nome="loja" />
						<span>Ver loja</span>
						<Icone nome="externo" />
					</Link>

					{podeConfigurar && (
						<>
							<span className="admin__divisor" aria-hidden="true" />
							<NavLink
								to="/admin/configuracoes"
								className={({ isActive }) =>
									`admin__config${isActive ? ' ativo' : ''}`
								}
								aria-label="Configurações do painel"
								title="Configurações do painel (somente admin)"
							>
								<Icone nome="engrenagem" />
							</NavLink>
						</>
					)}
				</div>
			</header>

			<nav id="admin-menu" className="admin__menu" aria-label="Menu do painel">
				<div className="admin__usuario" title={dica(nome)}>
					<span className="admin__inicial" aria-hidden="true">
						{inicial}
					</span>
					<span className="admin__usuario-texto">
						<strong>Olá, {primeiroNome}!</strong>
						<small>{CARGOS[usuario && usuario.cargo] || 'Equipe'}</small>
					</span>
				</div>

				<ul className="admin__lista">
					{itens.map((item) => (
						<li key={item.para}>
							<NavLink
								to={item.para}
								end={item.exato}
								title={dica(item.nome)}
								className={({ isActive }) =>
									`admin__item${isActive ? ' ativo' : ''}`
								}
							>
								<Icone nome={item.icone} />
								<span>{item.nome}</span>
							</NavLink>
						</li>
					))}
				</ul>

				<div className="admin__rodape-menu">
					<button
						type="button"
						className="admin__item"
						title={dica('Sair')}
						onClick={sair}
					>
						<Icone nome="sair" />
						<span>Sair</span>
					</button>
				</div>
			</nav>

			{aberto && (
				<div className="admin__fundo" onClick={() => setAberto(false)} />
			)}

			<main className="admin__conteudo">
				<Outlet />
			</main>
		</div>
	);
}