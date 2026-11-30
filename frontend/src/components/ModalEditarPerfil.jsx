import '../styles/modal-perfil.css';
import { useEffect, useRef, useState } from 'react';
import api, { mensagemErro } from '../api/api';

const PADRAO_NOME = /^[\p{L}][\p{L} .-]*$/u;
const PADRAO_EMAIL =
	/^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[a-z]{2,}$/i;
const PROIBIDOS_NOME = /[^\p{L} .-]/gu;
const REPETICAO = /(.)\1{4,}/u;
const CAMPOS_SERVIDOR = [
	'nome',
	'telefone',
	'email',
	'senhaAtual',
	'novaSenha',
];

const bytes = (texto) => new TextEncoder().encode(texto).length;

const LIMPEZA = {
	nome: (v) =>
		v
			.replace(PROIBIDOS_NOME, '')
			.replace(/\s{2,}/g, ' ')
			.slice(0, 100),
	telefone: (v) => v.replace(/\D/g, '').slice(0, 11),
	email: (v) => v.replace(/\s/g, '').slice(0, 150),
	novaSenha: (v) => v.slice(0, 72),
	confirmar: (v) => v.slice(0, 72),
	senhaAtual: (v) => v.slice(0, 200),
};

function validar(campos, emailOriginal) {
	const erros = {};
	const nome = campos.nome.trim();
	const email = campos.email.trim().toLowerCase();
	const trocaSenha = campos.novaSenha.length > 0;

	if (nome.length < 3) erros.nome = 'Informe seu nome completo.';
	else if (!PADRAO_NOME.test(nome) || REPETICAO.test(nome))
		erros.nome = 'Use apenas letras, espaços, ponto e hífen.';

	if (!PADRAO_EMAIL.test(email)) erros.email = 'Digite um e-mail válido.';

	if (campos.telefone && !/^\d{10,11}$/.test(campos.telefone)) {
		erros.telefone = 'Informe DDD e número, apenas dígitos.';
	}

	if (trocaSenha) {
		if (campos.novaSenha.length < 8)
			erros.novaSenha = 'A senha precisa ter pelo menos 8 caracteres.';
		else if (bytes(campos.novaSenha) > 72)
			erros.novaSenha = 'A senha está longa demais.';
		else if (!/\p{L}/u.test(campos.novaSenha) || !/\d/.test(campos.novaSenha)) {
			erros.novaSenha = 'A senha precisa ter pelo menos uma letra e um número.';
		}
		if (campos.confirmar !== campos.novaSenha)
			erros.confirmar = 'As senhas não são iguais.';
	}

	if ((email !== emailOriginal || trocaSenha) && !campos.senhaAtual) {
		erros.senhaAtual = 'Informe sua senha atual para confirmar.';
	}

	return erros;
}

function Campo({ id, rotulo, erro, children }) {
	return (
		<div className={`modal-perfil__campo${erro ? ' invalido' : ''}`}>
			<label htmlFor={id}>{rotulo}</label>
			{children}
			{erro && (
				<span id={`${id}-erro`} className="modal-perfil__erro" role="alert">
					{erro}
				</span>
			)}
		</div>
	);
}

export default function ModalEditarPerfil({ usuario, onFechar, onSalvo }) {
	const dialogo = useRef(null);
	const emailOriginal = (usuario.email || '').toLowerCase();

	const [campos, setCampos] = useState({
		nome: usuario.nome || '',
		telefone: String(usuario.telefone || '')
			.replace(/\D/g, '')
			.slice(0, 11),
		email: usuario.email || '',
		novaSenha: '',
		confirmar: '',
		senhaAtual: '',
	});
	const [erros, setErros] = useState({});
	const [aviso, setAviso] = useState('');
	const [enviando, setEnviando] = useState(false);

	useEffect(() => {
		const anterior = document.activeElement;
		const elemento = dialogo.current;
		if (elemento && !elemento.open) elemento.showModal();
		return () => {
			if (anterior && typeof anterior.focus === 'function') anterior.focus();
		};
	}, []);

	const emailMudou = campos.email.trim().toLowerCase() !== emailOriginal;
	const pedeSenhaAtual = emailMudou || campos.novaSenha.length > 0;

	function alterar(campo, valor) {
		setCampos((c) => ({ ...c, [campo]: LIMPEZA[campo](valor) }));
		setErros((e) => ({ ...e, [campo]: undefined }));
		setAviso('');
	}

	function propsCampo(campo) {
		return {
			id: `perfil-${campo}`,
			value: campos[campo],
			'aria-invalid': Boolean(erros[campo]),
			'aria-describedby': erros[campo] ? `perfil-${campo}-erro` : undefined,
			onChange: (e) => alterar(campo, e.target.value),
		};
	}

	async function salvar(e) {
		e.preventDefault();
		if (enviando) return;

		const encontrados = validar(campos, emailOriginal);
		setErros(encontrados);
		if (Object.keys(encontrados).length) return;

		setEnviando(true);
		setAviso('');

		const corpo = {
			nome: campos.nome.trim().replace(/\s+/g, ' '),
			email: campos.email.trim().toLowerCase(),
			telefone: campos.telefone || null,
		};
		if (campos.novaSenha) corpo.novaSenha = campos.novaSenha;
		if (pedeSenhaAtual) corpo.senhaAtual = campos.senhaAtual;

		try {
			const { data } = await api.patch('/clientes/me', corpo);
			onSalvo(data);
		} catch (erro) {
			const resposta = erro.response && erro.response.data;
			if (resposta && CAMPOS_SERVIDOR.includes(resposta.campo)) {
				setErros({ [resposta.campo]: resposta.erro });
			} else {
				setAviso(mensagemErro(erro));
			}
		} finally {
			setEnviando(false);
		}
	}

	return (
		<dialog
			ref={dialogo}
			className="modal-perfil"
			aria-labelledby="modal-perfil-titulo"
			onClose={onFechar}
			onClick={(e) => {
				if (e.target === dialogo.current) onFechar();
			}}
		>
			<form className="modal-perfil__form" onSubmit={salvar} noValidate>
				<div className="modal-perfil__topo">
					<h2 id="modal-perfil-titulo" className="modal-perfil__titulo">
						Editar perfil
					</h2>
					<button
						type="button"
						className="modal-perfil__fechar"
						aria-label="Fechar"
						onClick={onFechar}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M6 6l12 12M18 6 6 18" />
						</svg>
					</button>
				</div>

				{aviso && (
					<p className="modal-perfil__aviso" role="alert">
						{aviso}
					</p>
				)}

				<Campo id="perfil-nome" rotulo="Nome completo" erro={erros.nome}>
					<input
						type="text"
						autoComplete="name"
						maxLength={100}
						{...propsCampo('nome')}
					/>
				</Campo>

				<div className="modal-perfil__duas">
					<Campo id="perfil-email" rotulo="E-mail" erro={erros.email}>
						<input
							type="email"
							inputMode="email"
							autoComplete="email"
							maxLength={150}
							{...propsCampo('email')}
						/>
					</Campo>
					<Campo id="perfil-telefone" rotulo="Telefone" erro={erros.telefone}>
						<input
							type="tel"
							inputMode="numeric"
							autoComplete="tel"
							maxLength={11}
							placeholder="DDD + número"
							{...propsCampo('telefone')}
						/>
					</Campo>
				</div>

				<div className="modal-perfil__grupo">
					<p className="modal-perfil__grupo-titulo">Alterar senha</p>
					<p className="modal-perfil__grupo-dica">
						Deixe em branco para manter a senha atual.
					</p>
					<div className="modal-perfil__duas">
						<Campo
							id="perfil-novaSenha"
							rotulo="Nova senha"
							erro={erros.novaSenha}
						>
							<input
								type="password"
								autoComplete="new-password"
								maxLength={72}
								placeholder="Mín. 8, com letra e número"
								{...propsCampo('novaSenha')}
							/>
						</Campo>
						<Campo
							id="perfil-confirmar"
							rotulo="Confirmar nova senha"
							erro={erros.confirmar}
						>
							<input
								type="password"
								autoComplete="new-password"
								maxLength={72}
								{...propsCampo('confirmar')}
							/>
						</Campo>
					</div>
				</div>

				{pedeSenhaAtual && (
					<div className="modal-perfil__grupo">
						<p className="modal-perfil__grupo-titulo">
							Confirme sua identidade
						</p>
						<p className="modal-perfil__grupo-dica">
							Para alterar o e-mail ou a senha, informe sua senha atual.
						</p>
						<Campo
							id="perfil-senhaAtual"
							rotulo="Senha atual"
							erro={erros.senhaAtual}
						>
							<input
								type="password"
								autoComplete="current-password"
								maxLength={200}
								{...propsCampo('senhaAtual')}
							/>
						</Campo>
					</div>
				)}

				<div className="modal-perfil__acoes">
					<button type="submit" className="conta__botao" disabled={enviando}>
						{enviando ? 'Salvando...' : 'Salvar alterações'}
					</button>
					<button
						type="button"
						className="modal-perfil__cancelar"
						onClick={onFechar}
					>
						Cancelar
					</button>
				</div>
			</form>
		</dialog>
	);
}
