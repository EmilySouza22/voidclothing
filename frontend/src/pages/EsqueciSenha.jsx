import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { mensagemErro } from '../api/api';
import '../styles/login.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EsqueciSenha() {
	const [email, setEmail] = useState('');
	const [erro, setErro] = useState('');
	const [enviado, setEnviado] = useState('');
	const [carregando, setCarregando] = useState(false);

	async function enviar(e) {
		e.preventDefault();
		if (carregando) return;

		const limpo = email.trim().toLowerCase();
		if (!EMAIL_REGEX.test(limpo)) {
			setErro('Digite um e-mail válido, como nome@email.com.');
			return;
		}

		setCarregando(true);
		setErro('');
		try {
			const { data } = await api.post('/auth/esqueci-senha', { email: limpo });
			setEnviado(data.mensagem);
		} catch (falha) {
			setErro(mensagemErro(falha));
		} finally {
			setCarregando(false);
		}
	}

	return (
		<div className="login">
			<section className="login__hero" aria-hidden="true">
				<div className="login__hero-text">
					<h2>
						Esqueceu
						<br />
						sua
						<br />
						senha?
					</h2>
					<span className="login__hero-line" />
					<p>A gente te ajuda a voltar.</p>
				</div>
			</section>

			<section className="login__panel">
				<form className="login__form" onSubmit={enviar} noValidate>
					<img
						className="login__star"
						src="/assets/img/logo/star-white.png"
						alt=""
						width="36"
						height="36"
					/>
					<h1>Recuperar senha</h1>

					{enviado ? (
						<>
							<p className="login__sucesso" role="status">
								{enviado}
							</p>
							<Link to="/login" className="login-btn login-btn--primary">
								Voltar para o login
							</Link>
						</>
					) : (
						<>
							<p className="login__subtitle">
								Informe o e-mail da sua conta e enviaremos um link para criar
								uma nova senha.
							</p>

							{erro && (
								<p className="login__alert" role="alert">
									{erro}
								</p>
							)}

							<div className="field">
								<label htmlFor="email">E-mail</label>
								<input
									id="email"
									name="email"
									type="email"
									autoComplete="email"
									placeholder="Digite seu e-mail"
									maxLength={150}
									value={email}
									onChange={(e) => {
										setEmail(e.target.value.replace(/\s/g, ''));
										setErro('');
									}}
								/>
							</div>

							<button
								type="submit"
								className="login-btn login-btn--primary"
								disabled={carregando}
							>
								{carregando ? 'Enviando...' : 'Enviar link'}
							</button>

							<Link to="/login" className="login__link">
								Lembrei a senha, voltar para o login
							</Link>
						</>
					)}
				</form>
			</section>
		</div>
	);
}
