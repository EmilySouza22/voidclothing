import '../styles/enderecos.css';
import { useEffect, useState } from 'react';
import api, { mensagemErro } from '../api/api';
import ContaLayout from '../components/ContaLayout';

const UFS = [
	'AC',
	'AL',
	'AP',
	'AM',
	'BA',
	'CE',
	'DF',
	'ES',
	'GO',
	'MA',
	'MT',
	'MS',
	'MG',
	'PA',
	'PB',
	'PR',
	'PE',
	'PI',
	'RJ',
	'RN',
	'RS',
	'RO',
	'RR',
	'SC',
	'SP',
	'SE',
	'TO',
];
const LIMITE = 5;
const PROIBIDOS_TEXTO = /[^\p{L}\p{N} .,'ºª°/-]/gu;
const PADRAO_TEXTO = /^[\p{L}\p{N}][\p{L}\p{N} .,'ºª°/-]*$/u;
const PADRAO_NUMERO = /^(\d{1,6}[A-Z]?|S\/N)$/i;
const LIMITES = { logradouro: 150, complemento: 80, bairro: 80, cidade: 80 };

const VAZIO = {
	cep: '',
	logradouro: '',
	numero: '',
	complemento: '',
	bairro: '',
	cidade: '',
	estado: '',
	principal: false,
};

const limparTexto = (valor, maximo) =>
	String(valor || '')
		.replace(PROIBIDOS_TEXTO, '')
		.replace(/\s{2,}/g, ' ')
		.slice(0, maximo);

const formatarCep = (cep) =>
	cep.length > 5 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep;

function validar(campos) {
	const erros = {};

	if (!/^\d{8}$/.test(campos.cep)) erros.cep = 'Informe um CEP com 8 dígitos.';

	['logradouro', 'bairro', 'cidade'].forEach((campo) => {
		const valor = campos[campo].trim();
		if (valor.length < 2 || !PADRAO_TEXTO.test(valor))
			erros[campo] = 'Preencha este campo.';
	});

	if (!PADRAO_NUMERO.test(campos.numero.trim()))
		erros.numero = 'Use números ou S/N.';

	const complemento = campos.complemento.trim();
	if (complemento && !PADRAO_TEXTO.test(complemento))
		erros.complemento = 'Complemento inválido.';

	if (!UFS.includes(campos.estado)) erros.estado = 'Selecione o estado.';

	return erros;
}

const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

// "2026-12-02" -> "qua, 02/12" (monta a data no horário local para não "voltar" um dia)
function formatarData(iso) {
	const [ano, mes, dia] = iso.split('-').map(Number);
	const data = new Date(ano, mes - 1, dia);
	return `${DIAS_SEMANA[data.getDay()]}, ${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}`;
}

// Previsão de entrega calculada pelo backend a partir do estado do endereço
function PrevisaoEntrega({ entrega }) {
	if (!entrega) return null;
	return (
		<p className="enderecos__entrega">
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" />
				<circle cx="7" cy="17.5" r="1.5" />
				<circle cx="17" cy="17.5" r="1.5" />
			</svg>
			<span>
				Previsão de entrega: <strong>{entrega.prazo}</strong>
				{' · '}chega entre {formatarData(entrega.de)} e {formatarData(entrega.ate)}
			</span>
		</p>
	);
}

function Campo({ id, rotulo, erro, dica, largo, children }) {
	return (
		<div
			className={`enderecos__campo${largo ? ' enderecos__campo--largo' : ''}${erro ? ' invalido' : ''}`}
		>
			<label htmlFor={id}>
				{rotulo}
				{dica && <span className="enderecos__dica">{dica}</span>}
			</label>
			{children}
			{erro && (
				<span id={`${id}-erro`} className="enderecos__erro" role="alert">
					{erro}
				</span>
			)}
		</div>
	);
}

export default function Enderecos() {
	const [enderecos, setEnderecos] = useState([]);
	const [carregando, setCarregando] = useState(true);
	const [erro, setErro] = useState('');
	const [tentativa, setTentativa] = useState(0);
	const [editando, setEditando] = useState(null);
	const [campos, setCampos] = useState(VAZIO);
	const [erros, setErros] = useState({});
	const [enviando, setEnviando] = useState(false);
	const [aviso, setAviso] = useState('');
	const [buscandoCep, setBuscandoCep] = useState(false);
	const [previsaoForm, setPrevisaoForm] = useState(null);

	// Previsão no formulário: atualiza sempre que o estado escolhido muda
	useEffect(() => {
		setPrevisaoForm(null);
		if (editando === null || !UFS.includes(campos.estado)) return undefined;

		const controle = new AbortController();
		api
			.get('/enderecos/previsao', {
				params: { estado: campos.estado },
				signal: controle.signal,
			})
			.then(({ data }) => setPrevisaoForm(data))
			.catch(() => { });
		return () => controle.abort();
	}, [editando, campos.estado]);

	useEffect(() => {
		const controle = new AbortController();
		setErro('');

		api
			.get('/enderecos', { signal: controle.signal })
			.then(({ data }) => setEnderecos(data))
			.catch((e) => {
				if (!controle.signal.aborted) setErro(mensagemErro(e));
			})
			.finally(() => {
				if (!controle.signal.aborted) setCarregando(false);
			});

		return () => controle.abort();
	}, [tentativa]);

	const recarregar = () => setTentativa((t) => t + 1);

	function abrirNovo() {
		setCampos({ ...VAZIO, principal: enderecos.length === 0 });
		setErros({});
		setAviso('');
		setEditando('novo');
	}

	function abrirEdicao(endereco) {
		setCampos({
			cep: endereco.cep,
			logradouro: endereco.logradouro,
			numero: endereco.numero,
			complemento: endereco.complemento || '',
			bairro: endereco.bairro,
			cidade: endereco.cidade,
			estado: endereco.estado,
			principal: endereco.principal,
		});
		setErros({});
		setAviso('');
		setEditando(endereco.id);
	}

	function fechar() {
		setEditando(null);
		setErros({});
	}

	async function buscarCep(cep) {
		setBuscandoCep(true);
		try {
			const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
				signal: AbortSignal.timeout(5000),
			});
			if (!resposta.ok) throw new Error('falha');
			const dados = await resposta.json();

			if (dados.erro) {
				setErros((e) => ({ ...e, cep: 'CEP não encontrado.' }));
				return;
			}

			setCampos((c) => ({
				...c,
				logradouro:
					limparTexto(dados.logradouro, LIMITES.logradouro) || c.logradouro,
				bairro: limparTexto(dados.bairro, LIMITES.bairro) || c.bairro,
				cidade: limparTexto(dados.localidade, LIMITES.cidade) || c.cidade,
				estado: UFS.includes(dados.uf) ? dados.uf : c.estado,
			}));
		} catch {
			setErros((e) => ({
				...e,
				cep: 'Não foi possível buscar o CEP. Preencha manualmente.',
			}));
		} finally {
			setBuscandoCep(false);
		}
	}

	function alterar(campo, valor) {
		let novo;
		if (campo === 'cep') novo = valor.replace(/\D/g, '').slice(0, 8);
		else if (campo === 'numero')
			novo = valor.replace(/[^0-9A-Za-z/]/g, '').slice(0, 10);
		else if (campo === 'estado' || campo === 'principal') novo = valor;
		else novo = limparTexto(valor, LIMITES[campo]);

		setCampos((c) => ({ ...c, [campo]: novo }));
		setErros((e) => ({ ...e, [campo]: undefined }));

		if (campo === 'cep' && novo.length === 8 && novo !== campos.cep)
			buscarCep(novo);
	}

	async function salvar(e) {
		e.preventDefault();
		if (enviando) return;

		const encontrados = validar(campos);
		setErros(encontrados);
		if (Object.keys(encontrados).length) return;

		setEnviando(true);
		setAviso('');

		const corpo = {
			cep: campos.cep,
			logradouro: campos.logradouro.trim(),
			numero: campos.numero.trim(),
			complemento: campos.complemento.trim(),
			bairro: campos.bairro.trim(),
			cidade: campos.cidade.trim(),
			estado: campos.estado,
			principal: campos.principal,
		};

		try {
			if (editando === 'novo') await api.post('/enderecos', corpo);
			else await api.put(`/enderecos/${editando}`, corpo);
			fechar();
			recarregar();
		} catch (erro) {
			setAviso(mensagemErro(erro));
		} finally {
			setEnviando(false);
		}
	}

	async function tornarPrincipal(id) {
		setAviso('');
		try {
			await api.patch(`/enderecos/${id}/principal`);
			recarregar();
		} catch (erro) {
			setAviso(mensagemErro(erro));
		}
	}

	async function excluir(id) {
		if (!window.confirm('Excluir este endereço?')) return;
		setAviso('');
		try {
			await api.delete(`/enderecos/${id}`);
			if (editando === id) fechar();
			recarregar();
		} catch (erro) {
			setAviso(mensagemErro(erro));
		}
	}

	function propsCampo(campo) {
		return {
			id: `end-${campo}`,
			value: campos[campo],
			'aria-invalid': Boolean(erros[campo]),
			'aria-describedby': erros[campo] ? `end-${campo}-erro` : undefined,
			onChange: (e) => alterar(campo, e.target.value),
		};
	}

	let lista;

	if (carregando) {
		lista = <p className="conta__aviso">Carregando endereços...</p>;
	} else if (erro) {
		lista = (
			<div className="conta__aviso" role="alert">
				<p>{erro}</p>
				<button type="button" className="conta__botao" onClick={recarregar}>
					Tentar novamente
				</button>
			</div>
		);
	} else if (enderecos.length === 0 && editando === null) {
		lista = (
			<div className="conta__aviso">
				<p>Você ainda não cadastrou nenhum endereço.</p>
				<button type="button" className="conta__botao" onClick={abrirNovo}>
					Adicionar endereço
				</button>
			</div>
		);
	} else {
		lista = (
			<ul className="enderecos__lista">
				{enderecos.map((endereco) => (
					<li
						key={endereco.id}
						className={`enderecos__card${endereco.principal ? ' principal' : ''}`}
					>
						{endereco.principal && (
							<span className="enderecos__selo">Principal</span>
						)}
						<p>
							<strong>
								{endereco.logradouro}, {endereco.numero}
							</strong>
							{endereco.complemento && ` - ${endereco.complemento}`}
						</p>
						<p>
							{endereco.bairro} - {endereco.cidade} / {endereco.estado}
						</p>
						<p>CEP {formatarCep(endereco.cep)}</p>
						<PrevisaoEntrega entrega={endereco.entrega} />
						<div className="enderecos__card-acoes">
							<button type="button" onClick={() => abrirEdicao(endereco)}>
								Editar
							</button>
							{!endereco.principal && (
								<button
									type="button"
									onClick={() => tornarPrincipal(endereco.id)}
								>
									Tornar principal
								</button>
							)}
							<button
								type="button"
								className="perigo"
								onClick={() => excluir(endereco.id)}
							>
								Excluir
							</button>
						</div>
					</li>
				))}
			</ul>
		);
	}

	return (
		<ContaLayout
			titulo="Endereços"
			subtitulo="Gerencie os endereços de entrega da sua conta."
		>
			<section className="conta__secao" aria-label="Endereços cadastrados">
				<div className="conta__secao-topo">
					<span className="conta__contagem">
						{enderecos.length} de {LIMITE} endereços
					</span>
					{editando === null &&
						!carregando &&
						!erro &&
						enderecos.length > 0 &&
						enderecos.length < LIMITE && (
							<button
								type="button"
								className="conta__botao"
								onClick={abrirNovo}
							>
								Adicionar endereço
							</button>
						)}
				</div>

				{aviso && (
					<p className="enderecos__aviso" role="alert">
						{aviso}
					</p>
				)}

				{editando !== null && (
					<form className="enderecos__form" onSubmit={salvar} noValidate>
						<h2 className="enderecos__form-titulo">
							{editando === 'novo' ? 'Novo endereço' : 'Editar endereço'}
						</h2>

						<div className="enderecos__grade">
							<Campo
								id="end-cep"
								rotulo="CEP"
								erro={erros.cep}
								dica={buscandoCep ? 'Buscando...' : ''}
							>
								<input
									{...propsCampo('cep')}
									value={formatarCep(campos.cep)}
									inputMode="numeric"
									autoComplete="postal-code"
									maxLength={9}
									placeholder="00000-000"
								/>
							</Campo>

							<Campo
								id="end-logradouro"
								rotulo="Rua"
								erro={erros.logradouro}
								largo
							>
								<input
									{...propsCampo('logradouro')}
									autoComplete="address-line1"
									maxLength={LIMITES.logradouro}
								/>
							</Campo>

							<Campo id="end-numero" rotulo="Número" erro={erros.numero}>
								<input
									{...propsCampo('numero')}
									maxLength={10}
									placeholder="123 ou S/N"
								/>
							</Campo>

							<Campo
								id="end-complemento"
								rotulo="Complemento"
								erro={erros.complemento}
								largo
							>
								<input
									{...propsCampo('complemento')}
									autoComplete="address-line2"
									maxLength={LIMITES.complemento}
									placeholder="Opcional"
								/>
							</Campo>

							<Campo id="end-bairro" rotulo="Bairro" erro={erros.bairro}>
								<input {...propsCampo('bairro')} maxLength={LIMITES.bairro} />
							</Campo>

							<Campo id="end-cidade" rotulo="Cidade" erro={erros.cidade}>
								<input
									{...propsCampo('cidade')}
									autoComplete="address-level2"
									maxLength={LIMITES.cidade}
								/>
							</Campo>

							<Campo id="end-estado" rotulo="Estado" erro={erros.estado}>
								<select {...propsCampo('estado')}>
									<option value="">Selecione</option>
									{UFS.map((uf) => (
										<option key={uf} value={uf}>
											{uf}
										</option>
									))}
								</select>
							</Campo>
						</div>

						<PrevisaoEntrega entrega={previsaoForm} />

						<label className="enderecos__check">
							<input
								type="checkbox"
								checked={campos.principal}
								onChange={(e) => alterar('principal', e.target.checked)}
							/>
							Usar como endereço principal
						</label>

						<div className="enderecos__acoes">
							<button
								type="submit"
								className="conta__botao"
								disabled={enviando}
							>
								{enviando ? 'Salvando...' : 'Salvar endereço'}
							</button>
							<button
								type="button"
								className="enderecos__cancelar"
								onClick={fechar}
							>
								Cancelar
							</button>
						</div>
					</form>
				)}

				{lista}
			</section>
		</ContaLayout>
	);
}