import '../../styles/admin-pedidos.css';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { mensagemErro } from '../../api/api';
import {
	STATUS,
	STATUS_PADRAO,
	FORMAS_PAGAMENTO,
	dataBR,
	formatoPreco,
} from '../../constants/pedidos';
import { Comprovante } from './Pedidos';

const ID_VALIDO = /^\d{1,10}$/;
const PROIBIDOS_RASTREIO = /[^A-Za-z0-9]/g;
const PROIBIDOS_MOTIVO = /[<>{}[\]`\\$=|^~@#%&*_+]/g;

const ROTULOS_ACAO = {
	confirmar_pagamento: 'Confirmar pagamento',
	separar: 'Iniciar separação',
	enviar: 'Marcar como enviado',
	entregar: 'Marcar como entregue',
	cancelar: 'Cancelar pedido',
};

const ROTULOS_HISTORICO = {
	'pedido.confirmar_pagamento': 'Pagamento confirmado',
	'pedido.separar': 'Separação iniciada',
	'pedido.enviar': 'Pedido enviado',
	'pedido.entregar': 'Pedido entregue',
	'pedido.cancelar': 'Pedido cancelado',
};

function dataHora(valor) {
	if (!valor) return '';
	const data = new Date(String(valor).replace(' ', 'T'));
	if (Number.isNaN(data.getTime())) return '';
	return data.toLocaleString('pt-BR', {
		dateStyle: 'short',
		timeStyle: 'short',
	});
}

function formatarCep(cep) {
	return cep && cep.length === 8 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep;
}

export default function PedidoDetalhe() {
	const { id } = useParams();
	const idValido = ID_VALIDO.test(id || '');

	const [pedido, setPedido] = useState(null);
	const [carregando, setCarregando] = useState(idValido);
	const [erro, setErro] = useState(idValido ? '' : 'Pedido não encontrado.');
	const [aviso, setAviso] = useState(null);
	const [formulario, setFormulario] = useState(null);
	const [rastreio, setRastreio] = useState('');
	const [motivo, setMotivo] = useState('');
	const [enviando, setEnviando] = useState(false);
	const [versao, setVersao] = useState(0);

	useEffect(() => {
		if (!idValido) return undefined;

		const controle = new AbortController();
		setErro('');

		api
			.get(`/admin/pedidos/${id}`, { signal: controle.signal })
			.then(({ data }) => setPedido(data))
			.catch((e) => {
				if (controle.signal.aborted) return;
				setErro(
					e.response && e.response.status === 404
						? 'Pedido não encontrado.'
						: mensagemErro(e),
				);
			})
			.finally(() => {
				if (!controle.signal.aborted) setCarregando(false);
			});

		return () => controle.abort();
	}, [id, idValido, versao]);

	async function executar(acao) {
		if (enviando) return;

		const corpo = { acao };

		if (acao === 'enviar') {
			if (!/^[A-Z0-9]{8,30}$/.test(rastreio)) {
				setAviso({
					tipo: 'erro',
					texto: 'Informe um código de rastreio com 8 a 30 letras e números.',
				});
				return;
			}
			corpo.codigoRastreio = rastreio;
		}

		if (acao === 'cancelar') {
			const texto = motivo.trim();
			if (texto.length < 5) {
				setAviso({
					tipo: 'erro',
					texto: 'Informe o motivo do cancelamento (mínimo de 5 caracteres).',
				});
				return;
			}
			corpo.motivo = texto;
		}

		if (acao === 'confirmar_pagamento') {
			const valor = formatoPreco.format(pedido.valores.total);
			if (
				!window.confirm(
					`Confirmar o recebimento de ${valor} do pedido #${pedido.id}?`,
				)
			)
				return;
		}

		setEnviando(true);
		setAviso(null);

		try {
			await api.patch(`/admin/pedidos/${pedido.id}/status`, corpo);
			setFormulario(null);
			setRastreio('');
			setMotivo('');
			setAviso({ tipo: 'sucesso', texto: 'Pedido atualizado.' });
			setVersao((v) => v + 1);
		} catch (e) {
			setAviso({ tipo: 'erro', texto: mensagemErro(e) });
			setVersao((v) => v + 1);
		} finally {
			setEnviando(false);
		}
	}

	function clicarAcao(acao) {
		setAviso(null);
		if (acao === 'enviar' || acao === 'cancelar') {
			setFormulario(formulario === acao ? null : acao);
			return;
		}
		executar(acao);
	}

	const voltar = (
		<Link to="/admin/pedidos" className="ap__voltar">
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path d="M19 12H5" />
				<path d="M12 19l-7-7 7-7" />
			</svg>
			Voltar para pedidos
		</Link>
	);

	if (carregando || erro || !pedido) {
		return (
			<div className="ap">
				{voltar}
				<p
					className={`ap__aviso${erro ? ' ap__aviso--erro' : ''}`}
					role={erro ? 'alert' : undefined}
				>
					{erro || 'Carregando pedido...'}
				</p>
			</div>
		);
	}

	const status = STATUS[pedido.status] || STATUS_PADRAO;
	const quantidadeItens = pedido.itens.reduce((s, i) => s + i.quantidade, 0);

	return (
		<div className="ap">
			{voltar}

			<header className="admin-pagina__topo">
				<div>
					<div className="ap__cabecalho">
						<h1 className="admin-pagina__titulo">Pedido #{pedido.id}</h1>
						<span className={`ap__status ap__status--${status.tipo}`}>
							{status.texto}
						</span>
					</div>
					<p className="admin-pagina__subtitulo">
						Realizado em {dataHora(pedido.criadoEm)}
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
					<section className="ap__cartao ap__bloco" aria-labelledby="ap-itens">
						<h2 id="ap-itens">Itens ({quantidadeItens})</h2>
						<ul className="ap__itens">
							{pedido.itens.map((item) => (
								<li key={item.id}>
									<span className="ap__foto">
										{item.imagem && (
											<img
												src={item.imagem}
												alt=""
												loading="lazy"
												onError={(e) => {
													e.currentTarget.hidden = true;
												}}
											/>
										)}
									</span>
									<span className="ap__item-info">
										<strong>{item.nome}</strong>
										<small>
											{item.cor} · {item.tamanho}
										</small>
									</span>
									<span className="ap__suave">
										{item.quantidade} ×{' '}
										{formatoPreco.format(item.precoUnitario)}
									</span>
									<strong>
										{formatoPreco.format(item.quantidade * item.precoUnitario)}
									</strong>
								</li>
							))}
						</ul>
						<dl className="ap__valores">
							<div>
								<dt>Subtotal</dt>
								<dd>{formatoPreco.format(pedido.valores.subtotal)}</dd>
							</div>
							<div>
								<dt>Frete</dt>
								<dd>
									{pedido.valores.frete === 0
										? 'Grátis'
										: formatoPreco.format(pedido.valores.frete)}
								</dd>
							</div>
							<div className="ap__total">
								<dt>Total</dt>
								<dd>{formatoPreco.format(pedido.valores.total)}</dd>
							</div>
						</dl>
					</section>

					<section
						className="ap__cartao ap__bloco"
						aria-labelledby="ap-historico"
					>
						<h2 id="ap-historico">Histórico</h2>
						<ol className="ap__historico">
							{pedido.historico.map((h) => (
								<li key={h.id}>
									<strong>{ROTULOS_HISTORICO[h.acao] || 'Atualização'}</strong>
									<span>
										{dataHora(h.criadoEm)} · por {h.usuario}
									</span>
									{h.codigoRastreio && (
										<span>Rastreio: {h.codigoRastreio}</span>
									)}
									{h.motivo && <span>Motivo: {h.motivo}</span>}
								</li>
							))}
							<li>
								<strong>Pedido realizado</strong>
								<span>{dataHora(pedido.criadoEm)} · pelo cliente</span>
							</li>
						</ol>
					</section>
				</div>

				<div className="ap__coluna">
					{pedido.acoes.length > 0 && (
						<section
							className="ap__cartao ap__bloco"
							aria-labelledby="ap-acoes"
						>
							<h2 id="ap-acoes">Ações</h2>
							<div className="ap__acoes">
								{pedido.acoes.map((acao) => (
									<button
										key={acao}
										type="button"
										className={`ap__botao${acao === 'cancelar' ? ' ap__botao--perigo' : ''}${formulario === acao ? ' ativo' : ''}`}
										disabled={enviando}
										onClick={() => clicarAcao(acao)}
									>
										{ROTULOS_ACAO[acao]}
									</button>
								))}
							</div>

							{formulario === 'enviar' && (
								<div className="ap__formulario">
									<label className="ap__campo">
										Código de rastreio
										<input
											type="text"
											value={rastreio}
											maxLength={30}
											placeholder="Ex.: AB123456789BR"
											autoComplete="off"
											onChange={(e) =>
												setRastreio(
													e.target.value
														.replace(PROIBIDOS_RASTREIO, '')
														.toUpperCase()
														.slice(0, 30),
												)
											}
										/>
									</label>
									<button
										type="button"
										className="ap__botao"
										disabled={enviando}
										onClick={() => executar('enviar')}
									>
										{enviando ? 'Salvando...' : 'Confirmar envio'}
									</button>
								</div>
							)}

							{formulario === 'cancelar' && (
								<div className="ap__formulario">
									<label className="ap__campo">
										Motivo do cancelamento
										<textarea
											rows={3}
											value={motivo}
											maxLength={200}
											onChange={(e) =>
												setMotivo(
													e.target.value
														.replace(PROIBIDOS_MOTIVO, '')
														.slice(0, 200),
												)
											}
										/>
									</label>
									<p className="ap__nota">As peças voltam para o estoque.</p>
									<button
										type="button"
										className="ap__botao ap__botao--perigo"
										disabled={enviando}
										onClick={() => executar('cancelar')}
									>
										{enviando ? 'Cancelando...' : 'Confirmar cancelamento'}
									</button>
								</div>
							)}
						</section>
					)}

					<section
						className="ap__cartao ap__bloco"
						aria-labelledby="ap-cliente"
					>
						<h2 id="ap-cliente">Cliente e entrega</h2>
						<p className="ap__linha">
							<strong>{pedido.cliente.nome}</strong>
						</p>
						{pedido.cliente.email && (
							<p className="ap__linha">{pedido.cliente.email}</p>
						)}
						{pedido.cliente.telefone && (
							<p className="ap__linha">{pedido.cliente.telefone}</p>
						)}
						{pedido.endereco ? (
							<div className="ap__endereco">
								<p className="ap__linha">
									{pedido.endereco.logradouro}, {pedido.endereco.numero}
									{pedido.endereco.complemento
										? ` - ${pedido.endereco.complemento}`
										: ''}
								</p>
								<p className="ap__linha">
									{pedido.endereco.bairro} - {pedido.endereco.cidade} /{' '}
									{pedido.endereco.estado}
								</p>
								<p className="ap__linha">
									CEP {formatarCep(pedido.endereco.cep)}
								</p>
							</div>
						) : (
							<p className="ap__linha ap__suave">Endereço não encontrado.</p>
						)}
						{pedido.codigoRastreio && (
							<p className="ap__linha ap__rastreio">
								Rastreio: <strong>{pedido.codigoRastreio}</strong>
							</p>
						)}
					</section>

					<section
						className="ap__cartao ap__bloco"
						aria-labelledby="ap-pagamento"
					>
						<h2 id="ap-pagamento">Pagamento</h2>
						{pedido.pagamento ? (
							<>
								<p className="ap__linha">
									{FORMAS_PAGAMENTO[pedido.pagamento.metodo] || '—'}
								</p>
								<p className="ap__linha">
									<Comprovante pagamento={pedido.pagamento} />
								</p>
							</>
						) : (
							<p className="ap__linha ap__suave">Sem registro de pagamento.</p>
						)}
					</section>
				</div>
			</div>
		</div>
	);
}
