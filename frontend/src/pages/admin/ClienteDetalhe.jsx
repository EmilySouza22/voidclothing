import '../../styles/admin-pedidos.css';
import '../../styles/admin-produtos.css';
import '../../styles/admin-gestao.css';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { mensagemErro } from '../../api/api';
import {
	STATUS,
	STATUS_PADRAO,
	dataBR,
	formatoPreco,
} from '../../constants/pedidos';
import ModalAdmin from '../../components/admin/ModalAdmin';
import { formatarTelefone } from './Clientes';

const ID_VALIDO = /^\d{1,10}$/;

export default function ClienteDetalhe() {
	const { id } = useParams();
	const idValido = ID_VALIDO.test(id || '');

	const [cliente, setCliente] = useState(null);
	const [carregando, setCarregando] = useState(idValido);
	const [erro, setErro] = useState(idValido ? '' : 'Cliente não encontrado.');
	const [aviso, setAviso] = useState(null);
	const [confirmando, setConfirmando] = useState(false);
	const [confirmacao, setConfirmacao] = useState('');
	const [enviando, setEnviando] = useState(false);
	const [versao, setVersao] = useState(0);

	useEffect(() => {
		if (!idValido) return undefined;
		const controle = new AbortController();
		api
			.get(`/admin/clientes/${id}`, { signal: controle.signal })
			.then(({ data }) => setCliente(data))
			.catch((e) => {
				if (controle.signal.aborted) return;
				setErro(
					e.response && e.response.status === 404
						? 'Cliente não encontrado.'
						: mensagemErro(e),
				);
			})
			.finally(() => {
				if (!controle.signal.aborted) setCarregando(false);
			});
		return () => controle.abort();
	}, [id, idValido, versao]);

	async function alternarBloqueio() {
		const bloquear = cliente.ativo;
		if (
			bloquear &&
			!window.confirm(
				`Bloquear a conta de ${cliente.nome}? A pessoa será desconectada na hora.`,
			)
		)
			return;
		setAviso(null);
		try {
			await api.patch(`/admin/clientes/${cliente.id}/status`, {
				ativo: !cliente.ativo,
			});
			setAviso({
				tipo: 'sucesso',
				texto: bloquear ? 'Conta bloqueada.' : 'Conta desbloqueada.',
			});
			setVersao((v) => v + 1);
		} catch (e) {
			setAviso({ tipo: 'erro', texto: mensagemErro(e) });
		}
	}

	async function anonimizar(e) {
		e.preventDefault();
		if (enviando || confirmacao !== 'ANONIMIZAR') return;
		setEnviando(true);
		try {
			await api.post(`/admin/clientes/${cliente.id}/anonimizar`, {
				confirmacao,
			});
			setConfirmando(false);
			setConfirmacao('');
			setAviso({
				tipo: 'sucesso',
				texto:
					'Dados pessoais removidos. Os pedidos foram mantidos sem identificação.',
			});
			setVersao((v) => v + 1);
		} catch (falha) {
			setAviso({ tipo: 'erro', texto: mensagemErro(falha) });
			setConfirmando(false);
		} finally {
			setEnviando(false);
		}
	}

	const voltar = (
		<Link to="/admin/clientes" className="ap__voltar">
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path d="M19 12H5" />
				<path d="M12 19l-7-7 7-7" />
			</svg>
			Voltar para clientes
		</Link>
	);

	if (carregando || erro || !cliente) {
		return (
			<div className="ap">
				{voltar}
				<p
					className={`ap__aviso${erro ? ' ap__aviso--erro' : ''}`}
					role={erro ? 'alert' : undefined}
				>
					{erro || 'Carregando cliente...'}
				</p>
			</div>
		);
	}

	let rotuloStatus = 'Ativo';
	if (cliente.anonimizado) rotuloStatus = 'Anonimizado';
	else if (!cliente.ativo) rotuloStatus = 'Bloqueado';

	return (
		<div className="ap">
			{voltar}

			<header className="admin-pagina__topo">
				<div>
					<div className="ap__cabecalho">
						<h1 className="admin-pagina__titulo">{cliente.nome}</h1>
						<span
							className={`ap__status${cliente.ativo ? ' ap__status--entregue' : ' ap__status--cancelado'}`}
						>
							{rotuloStatus}
						</span>
					</div>
					<p className="admin-pagina__subtitulo">
						Cliente desde {dataBR(cliente.criadoEm)}
					</p>
				</div>
			</header>

			{aviso && (
				<p
					className={`ap__retorno ap__retorno--${aviso.tipo}`}
					role={aviso.tipo === 'erro' ? 'alert' : 'status'}
				>
					{aviso.texto}
				</p>
			)}

			<div className="ap__grade">
				<div className="ap__coluna">
					<section
						className="ap__cartao ap__bloco"
						aria-labelledby="ac-pedidos"
					>
						<h2 id="ac-pedidos">Pedidos</h2>
						{cliente.pedidos.length === 0 ? (
							<p className="ap__suave">Nenhum pedido.</p>
						) : (
							<div className="ap__tabela-wrap">
								<table className="ap__tabela">
									<thead>
										<tr>
											<th scope="col">Pedido</th>
											<th scope="col">Data</th>
											<th scope="col">Status</th>
											<th scope="col" className="ap__direita">
												Total
											</th>
										</tr>
									</thead>
									<tbody>
										{cliente.pedidos.map((p) => {
											const status = STATUS[p.status] || STATUS_PADRAO;
											return (
												<tr key={p.id}>
													<td>
														<Link
															to={`/admin/pedidos/${p.id}`}
															className="ap__numero"
														>
															#{p.id}
														</Link>
													</td>
													<td>{dataBR(p.criadoEm)}</td>
													<td>
														<span
															className={`ap__status ap__status--${status.tipo}`}
														>
															{status.texto}
														</span>
													</td>
													<td className="ap__direita">
														{formatoPreco.format(p.total)}
													</td>
												</tr>
											);
										})}
									</tbody>
								</table>
							</div>
						)}
					</section>
				</div>

				<div className="ap__coluna">
					<section className="ap__cartao ap__bloco" aria-labelledby="ac-dados">
						<h2 id="ac-dados">Dados</h2>
						<dl className="ag__dados">
							<dt>E-mail</dt>
							<dd>{cliente.email || '—'}</dd>
							<dt>Telefone</dt>
							<dd>{formatarTelefone(cliente.telefone)}</dd>
							<dt>Aceite dos termos</dt>
							<dd>
								{cliente.consentimentoEm
									? dataBR(cliente.consentimentoEm)
									: '—'}
							</dd>
						</dl>
					</section>

					<section
						className="ap__cartao ap__bloco"
						aria-labelledby="ac-enderecos"
					>
						<h2 id="ac-enderecos">Endereços</h2>
						{cliente.enderecos.length === 0 ? (
							<p className="ap__suave">Nenhum endereço.</p>
						) : (
							<ul className="ag__lista">
								{cliente.enderecos.map((e) => (
									<li key={e.id}>
										{e.principal && (
											<span className="ap__status ap__status--entregue">
												Principal
											</span>
										)}
										<p>
											{e.logradouro}, {e.numero}
											{e.complemento ? ` - ${e.complemento}` : ''}
										</p>
										<p className="ap__suave">
											{e.bairro} - {e.cidade} / {e.estado} · CEP {e.cep}
										</p>
									</li>
								))}
							</ul>
						)}
					</section>

					{(cliente.podeBloquear || cliente.podeAnonimizar) && (
						<section
							className="ap__cartao ap__bloco ag__perigo"
							aria-labelledby="ac-acoes"
						>
							<h2 id="ac-acoes">Ações da Direção</h2>
							<div className="ap__acoes">
								{cliente.podeBloquear && (
									<button
										type="button"
										className="ap__botao ap__botao--secundario"
										onClick={alternarBloqueio}
									>
										{cliente.ativo ? 'Bloquear conta' : 'Desbloquear conta'}
									</button>
								)}
								{cliente.podeAnonimizar && (
									<button
										type="button"
										className="ap__botao ap__botao--perigo"
										onClick={() => setConfirmando(true)}
									>
										Anonimizar dados (LGPD)
									</button>
								)}
							</div>
						</section>
					)}
				</div>
			</div>

			{confirmando && (
				<ModalAdmin
					titulo="Anonimizar dados do cliente"
					onFechar={() => setConfirmando(false)}
				>
					<form className="am__form" onSubmit={anonimizar}>
						<p className="apr__nota">
							Nome, e-mail, telefone, carrinho, favoritos, mensagens de contato
							e endereços não usados em pedidos serão removidos. Os pedidos
							continuam registrados, sem identificar a pessoa. Essa ação não
							pode ser desfeita.
						</p>
						<label className="ap__campo">
							Digite ANONIMIZAR para confirmar
							<input
								type="text"
								value={confirmacao}
								autoComplete="off"
								onChange={(e) =>
									setConfirmacao(
										e.target.value
											.toUpperCase()
											.replace(/[^A-Z]/g, '')
											.slice(0, 10),
									)
								}
							/>
						</label>
						<div className="am__acoes">
							<button
								type="button"
								className="ap__botao ap__botao--secundario"
								onClick={() => setConfirmando(false)}
							>
								Cancelar
							</button>
							<button
								type="submit"
								className="ap__botao ap__botao--perigo"
								disabled={enviando || confirmacao !== 'ANONIMIZAR'}
							>
								{enviando ? 'Anonimizando...' : 'Anonimizar'}
							</button>
						</div>
					</form>
				</ModalAdmin>
			)}
		</div>
	);
}
