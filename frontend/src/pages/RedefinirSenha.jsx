import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api, { mensagemErro } from '../api/api';
import { useAuth } from '../context/AuthContext';
import '../styles/login.css';

const PADRAO_TOKEN = /^[a-f0-9]{64}$/;
const LINK_INVALIDO =
	'Este link é inválido ou expirou. Peça um novo link de recuperação.';

function problemaSenha(senha) {
	if (senha.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.';
	if (new TextEncoder().encode(senha).length > 72)
		return 'A senha está longa demais.';
	if (!/\p{L}/u.test(senha) || !/\d/.test(senha))
		return 'A senha precisa ter pelo menos uma letra e um número.';
	return '';
}

export default function RedefinirSenha() {
	const location = useLocation();
	const navigate = useNavigate();
	const { estaLogado, logout } = useAuth();

	const [token] = useState(() => {
		const valor = location.hash.slice(1);
		return PADRAO_TOKEN.test(valor) ? valor : '';
	});
	const [senha, setSenha] = useState('');
	const [confirmacao, setConfirmacao] = useState('');
	const [mostrarSenha, setMostrarSenha] = useState(false);
	const [erro, setErro] = useState('');
	const [concluido, setConcluido] = useState('');
	const [carregando, setCarregando] = useState(false);
	const [linkInvalido, setLinkInvalido] = useState(false);

	useEffect(() => {
		if (location.hash) navigate(location.pathname, { replace: true });
	}, [location.hash, location.pathname, navigate]);

	async function salvar(e) {
		e.preventDefault();
		if (carregando) return;

		const problema = problemaSenha(senha);
		if (problema) {
			setErro(problema);
			return;
		}
		if (senha !== confirmacao) {
			setErro('As senhas não são iguais.');
			return;
		}

		setCarregando(true);
		setErro('');
		try {
			const { data } = await api.post('/auth/redefinir-senha', {
				token,
				senha,
			});
			if (estaLogado) logout();
			setConcluido(data.mensagem);
		} catch (falha) {
			const mensagem = mensagemErro(falha);
			if (mensagem === LINK_INVALIDO) setLinkInvalido(true);
			else setErro(mensagem);
		} finally {
			setCarregando(false);
		}
	}

	let conteudo;
	if (concluido) {
		conteudo = (
			<>
				<p className="login__sucesso" role="status">
					{concluido}
				</p>
				<Link to="/login" className="login-btn login-btn--primary">
					Ir para o login
				</Link>
			</>
		);
	} else if (!token || linkInvalido) {
		conteudo = (
			<>
				<p className="login__alert" role="alert">
					{LINK_INVALIDO}
				</p>
				<Link to="/recuperar-senha" className="login-btn login-btn--primary">
					Pedir novo link
				</Link>
			</>
		);
	} else {
		conteudo = (
			<>
				<p className="login__subtitle">
					Use pelo menos 8 caracteres, com letras e números.
				</p>

				{erro && (
					<p className="login__alert" role="alert">
						{erro}
					</p>
				)}

				<div className="field">
					<label htmlFor="senha">Nova senha</label>
					<div className="field__password">
						<input
							id="senha"
							type={mostrarSenha ? 'text' : 'password'}
							autoComplete="new-password"
							placeholder="Digite a nova senha"
							value={senha}
							onChange={(e) => {
								setSenha(e.target.value);
								setErro('');
							}}
						/>
						<button
							type="button"
							className="field__toggle"
							onClick={() => setMostrarSenha((v) => !v)}
							aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
						>
							<svg
								viewBox="0 0 24 24"
								width="20"
								height="20"
								fill="none"
								stroke="currentColor"
								strokeWidth="1.8"
								strokeLinecap="round"
								strokeLinejoin="round"
								aria-hidden="true"
							>
								<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
								<circle cx="12" cy="12" r="3" />
								{!mostrarSenha && <path d="M4 4l16 16" />}
							</svg>
						</button>
					</div>
				</div>

				<div className="field">
					<label htmlFor="confirmacao">Confirme a nova senha</label>
					<input
						id="confirmacao"
						type={mostrarSenha ? 'text' : 'password'}
						autoComplete="new-password"
						placeholder="Digite a senha de novo"
						value={confirmacao}
						onChange={(e) => {
							setConfirmacao(e.target.value);
							setErro('');
						}}
					/>
				</div>

				<button
					type="submit"
					className="login-btn login-btn--primary"
					disabled={carregando}
				>
					{carregando ? 'Salvando...' : 'Salvar nova senha'}
				</button>
			</>
		);
	}

	return (
		<div className="login">
			<section className="login__hero" aria-hidden="true">
				<div className="login__hero-text">
					<h2>
						Nova
						<br />
						senha,
						<br />
						mesmo estilo.
					</h2>
					<span className="login__hero-line" />
					<p>Vista sua identidade.</p>
				</div>
			</section>

			<section className="login__panel">
				<form className="login__form" onSubmit={salvar} noValidate>
					<img
						className="login__star"
						src="/assets/img/logo/star-white.png"
						alt=""
						width="36"
						height="36"
					/>
					<h1>Criar nova senha</h1>
					{conteudo}
				</form>
			</section>
		</div>
	);
}
