import '../styles/minhaconta.css';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { mensagemErro } from '../api/api';
import { useAuth } from '../context/AuthContext';
import ContaLayout from '../components/ContaLayout';
import ListaPedidos from '../components/ListaPedidos';
import ModalEditarPerfil from '../components/ModalEditarPerfil';
import Icone from '../components/IconeConta';

function iniciais(nome) {
	const partes = nome.trim().split(/\s+/).filter(Boolean);
	if (!partes.length) return '';
	const primeira = partes[0][0];
	const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
	return `${primeira}${ultima}`.toUpperCase();
}

function formatarTelefone(telefone) {
	const d = String(telefone || '').replace(/\D/g, '');
	if (d.length === 11)
		return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
	if (d.length === 10)
		return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
	return d;
}

export default function MinhaConta() {
	const { usuario: usuarioSessao, login } = useAuth();

	const [usuario, setUsuario] = useState(null);
	const [resumo, setResumo] = useState(null);
	const [erro, setErro] = useState('');
	const [carregando, setCarregando] = useState(true);
	const [tentativa, setTentativa] = useState(0);
	const [editando, setEditando] = useState(false);
	const [avisoPerfil, setAvisoPerfil] = useState('');

	useEffect(() => {
		const controle = new AbortController();
		setCarregando(true);
		setErro('');

		Promise.all([
			api.get('/auth/me', { signal: controle.signal }),
			api.get('/clientes/me/resumo', { signal: controle.signal }),
		])
			.then(([resUsuario, resResumo]) => {
				setUsuario(resUsuario.data);
				setResumo(resResumo.data);
			})
			.catch((e) => {
				if (!controle.signal.aborted) setErro(mensagemErro(e));
			})
			.finally(() => {
				if (!controle.signal.aborted) setCarregando(false);
			});

		return () => controle.abort();
	}, [tentativa]);

	function aoSalvar({ token, usuario: atualizado }) {
		login(token, {
			id: atualizado.id,
			nome: atualizado.nome,
			email: atualizado.email,
			perfil: atualizado.perfil,
		});
		setUsuario((u) => ({ ...u, ...atualizado }));
		setEditando(false);
		setAvisoPerfil('Perfil atualizado.');
	}

	const nome =
		(usuario && usuario.nome) || (usuarioSessao && usuarioSessao.nome) || '';
	const primeiroNome = nome.split(' ')[0];

	let conteudo;

	if (carregando) {
		conteudo = <p className="conta__aviso">Carregando sua conta...</p>;
	} else if (erro || !usuario || !resumo) {
		conteudo = (
			<div className="conta__aviso" role="alert">
				<p>{erro || 'Não foi possível carregar sua conta.'}</p>
				<button
					type="button"
					className="conta__botao"
					onClick={() => setTentativa((t) => t + 1)}
				>
					Tentar novamente
				</button>
			</div>
		);
	} else {
		const pedidos = resumo.pedidos ?? [];
		conteudo = (
			<>
				<section className="conta__secao conta__perfil" aria-label="Perfil">
					<div className="conta__avatar" aria-hidden="true">
						{iniciais(nome) || <Icone nome="user" />}
					</div>

					<div className="conta__dados">
						<h2 className="conta__nome">{nome}</h2>
						<p className="conta__email">{usuario.email}</p>
						{usuario.telefone && (
							<p className="conta__email">
								{formatarTelefone(usuario.telefone)}
							</p>
						)}
						<button
							type="button"
							className="conta__editar"
							onClick={() => {
								setAvisoPerfil('');
								setEditando(true);
							}}
						>
							Editar perfil
						</button>
						{avisoPerfil && (
							<p className="conta__sucesso" role="status">
								{avisoPerfil}
							</p>
						)}
					</div>

					<dl className="conta__numeros">
						<div>
							<dt>Pedidos</dt>
							<dd>{resumo.totalPedidos ?? pedidos.length}</dd>
						</div>
						<div>
							<dt>Endereços</dt>
							<dd>{resumo.totalEnderecos ?? 0}</dd>
						</div>
					</dl>
				</section>

				<section
					className="conta__secao"
					aria-labelledby="conta-ultimos-pedidos"
				>
					<div className="conta__secao-topo">
						<h2 id="conta-ultimos-pedidos">Últimos pedidos</h2>
						{pedidos.length > 0 && (
							<Link to="/meus-pedidos" className="conta__ver-todos">
								Ver todos
								<Icone nome="seta" />
							</Link>
						)}
					</div>

					{pedidos.length === 0 ? (
						<div className="conta__aviso">
							<p>Você ainda não fez nenhum pedido.</p>
							<Link to="/catalogo" className="conta__botao">
								Ver produtos
							</Link>
						</div>
					) : (
						<ListaPedidos pedidos={pedidos.slice(0, 3)} />
					)}
				</section>

				{editando && (
					<ModalEditarPerfil
						usuario={usuario}
						onFechar={() => setEditando(false)}
						onSalvo={aoSalvar}
					/>
				)}
			</>
		);
	}

	return (
		<ContaLayout
			titulo={primeiroNome ? `Olá, ${primeiroNome}` : 'Olá'}
			subtitulo="Gerencie seus dados, pedidos e preferências por aqui."
		>
			{conteudo}
		</ContaLayout>
	);
}
