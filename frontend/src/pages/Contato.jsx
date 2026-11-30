import '../styles/contato.css';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { mensagemErro } from '../api/api';
import BannerPagina from '../components/BannerPagina';

const EMAIL_SAC = 'sac@voidclothing.com.br';
const TELEFONE = '99999999999';
const WHATSAPP = 'https://wa.me/5599999999999';

const LIMITES = {
	nome: 100,
	email: 150,
	telefone: 11,
	mensagem: 1000,
	site: 100,
};

const PADRAO_NOME = /^[\p{L}][\p{L} .-]*$/u;
const PADRAO_EMAIL =
	/^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[a-z]{2,}$/i;
const PROIBIDOS_NOME = /[^\p{L} .-]/gu;
const PROIBIDOS_MENSAGEM = /[<>{}[\]`\\$=|^~]/g;
const REPETICAO = /(.)\1{9,}/u;

const VAZIO = { nome: '', email: '', telefone: '', mensagem: '', site: '' };

const LIMPEZA = {
	nome: (v) => v.replace(PROIBIDOS_NOME, '').replace(/\s{2,}/g, ' '),
	email: (v) => v.replace(/\s/g, ''),
	telefone: (v) => v.replace(/\D/g, ''),
	mensagem: (v) => v.replace(PROIBIDOS_MENSAGEM, ''),
	site: (v) => v,
};

function validar(campos) {
	const erros = {};
	const nome = campos.nome.trim();
	const email = campos.email.trim();
	const mensagem = campos.mensagem.trim();

	if (nome.length < 2) erros.nome = 'Informe seu nome.';
	else if (!PADRAO_NOME.test(nome) || REPETICAO.test(nome))
		erros.nome = 'Use apenas letras, espaços, ponto e hífen.';

	if (!email) erros.email = 'Informe seu e-mail.';
	else if (!PADRAO_EMAIL.test(email)) erros.email = 'E-mail inválido.';

	if (campos.telefone && !/^\d{10,11}$/.test(campos.telefone)) {
		erros.telefone = 'Informe DDD e número, apenas dígitos.';
	}

	if (mensagem.length < 10)
		erros.mensagem = 'Escreva pelo menos 10 caracteres.';
	else if (REPETICAO.test(mensagem)) erros.mensagem = 'Mensagem inválida.';

	return erros;
}

function Campo({ id, rotulo, obrigatorio, erro, children }) {
	return (
		<div className={`contato__campo${erro ? ' invalido' : ''}`}>
			<label htmlFor={id}>
				{rotulo}
				{obrigatorio && <span aria-hidden="true">*</span>}
			</label>
			{children}
			{erro && (
				<span id={`${id}-erro`} className="contato__erro" role="alert">
					{erro}
				</span>
			)}
		</div>
	);
}

export default function Contato() {
	const [campos, setCampos] = useState(VAZIO);
	const [erros, setErros] = useState({});
	const [estado, setEstado] = useState('ocioso');
	const [aviso, setAviso] = useState('');

	function alterar(campo, valor) {
		const limpo = LIMPEZA[campo](valor).slice(0, LIMITES[campo]);
		setCampos((c) => ({ ...c, [campo]: limpo }));
		setErros((e) => ({ ...e, [campo]: undefined }));
	}

	function propsDoCampo(campo) {
		return {
			id: `contato-${campo}`,
			value: campos[campo],
			maxLength: LIMITES[campo],
			'aria-invalid': Boolean(erros[campo]),
			'aria-describedby': erros[campo] ? `contato-${campo}-erro` : undefined,
			onChange: (e) => alterar(campo, e.target.value),
		};
	}

	async function enviar(e) {
		e.preventDefault();
		if (estado === 'enviando') return;

		const encontrados = validar(campos);
		setErros(encontrados);
		if (Object.keys(encontrados).length) return;

		setEstado('enviando');
		setAviso('');

		try {
			const { data } = await api.post('/contato', {
				nome: campos.nome.trim(),
				email: campos.email.trim().toLowerCase(),
				telefone: campos.telefone || null,
				mensagem: campos.mensagem.trim(),
				site: campos.site,
			});
			setCampos(VAZIO);
			setEstado('sucesso');
			setAviso(data.mensagem);
		} catch (erro) {
			setEstado('erro');
			setAviso(mensagemErro(erro));
			const doServidor =
				erro.response && erro.response.data && erro.response.data.campos;
			if (doServidor) setErros(doServidor);
		}
	}

	return (
		<div className="contato-pagina">
			<BannerPagina
				titulo="Contato"
				imagem="/assets/img/banners/background-contact.png"
			/>

			<section className="contato">
				<div className="contato__inner">
					<div className="contato__info">
						<h2 className="contato__titulo">Atendimento ao cliente</h2>

						<h3 className="contato__subtitulo">
							Informações necessárias no primeiro contato
						</h3>
						<ul className="contato__lista">
							<li>Nome completo e CPF do titular do pedido</li>
							<li>Número do pedido</li>
							<li>Descrição objetiva da solicitação</li>
							<li>
								Fotografias do produto e da embalagem, quando se tratar de
								avaria, defeito ou item divergente
							</li>
						</ul>

						<h3 className="contato__subtitulo">Contato</h3>
						<a href={`mailto:${EMAIL_SAC}`} className="contato__link">
							{EMAIL_SAC}
						</a>
						<a href={`tel:+55${TELEFONE}`} className="contato__link">
							{TELEFONE}
						</a>
						<p className="contato__horario">
							De segunda a sexta-feira, das 9h às 18h (horário de Brasília),
							exceto feriados nacionais.
						</p>

						<a
							href={WHATSAPP}
							target="_blank"
							rel="noopener noreferrer"
							className="contato__whatsapp"
						>
							Nosso WhatsApp
						</a>
					</div>

					<form className="contato__form" onSubmit={enviar} noValidate>
						<h2 className="contato__form-titulo">
							Entre em contato pelo formulário
						</h2>

						<Campo
							id="contato-nome"
							rotulo="Nome"
							obrigatorio
							erro={erros.nome}
						>
							<input
								type="text"
								autoComplete="name"
								{...propsDoCampo('nome')}
							/>
						</Campo>

						<Campo
							id="contato-email"
							rotulo="E-mail"
							obrigatorio
							erro={erros.email}
						>
							<input
								type="email"
								autoComplete="email"
								inputMode="email"
								{...propsDoCampo('email')}
							/>
						</Campo>

						<Campo
							id="contato-telefone"
							rotulo="Telefone"
							erro={erros.telefone}
						>
							<input
								type="tel"
								autoComplete="tel"
								inputMode="numeric"
								placeholder="DDD + número"
								{...propsDoCampo('telefone')}
							/>
						</Campo>

						<Campo
							id="contato-mensagem"
							rotulo="Mensagem"
							obrigatorio
							erro={erros.mensagem}
						>
							<textarea rows={5} {...propsDoCampo('mensagem')} />
							<span className="contato__contador" aria-hidden="true">
								{campos.mensagem.length}/{LIMITES.mensagem}
							</span>
						</Campo>

						<div className="contato__isca" aria-hidden="true">
							<label htmlFor="contato-site">Site</label>
							<input
								id="contato-site"
								type="text"
								tabIndex={-1}
								autoComplete="off"
								value={campos.site}
								onChange={(e) => alterar('site', e.target.value)}
							/>
						</div>

						<button
							type="submit"
							className="contato__enviar"
							disabled={estado === 'enviando'}
						>
							{estado === 'enviando' ? 'Enviando...' : 'Enviar mensagem'}
						</button>

						{aviso && (
							<p
								className={`contato__aviso contato__aviso--${estado}`}
								role="status"
							>
								{aviso}
							</p>
						)}

						<p className="contato__legal">
							Ao enviar, você concorda com a{' '}
							<Link to="/politica-de-privacidade">Política de privacidade</Link>
							.
						</p>
					</form>
				</div>
			</section>
		</div>
	);
}
