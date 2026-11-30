import '../styles/detalhe-pedido.css';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { mensagemErro } from '../api/api';
import ContaLayout from '../components/ContaLayout';
import Icone from '../components/IconeConta';
import {
	STATUS,
	STATUS_PADRAO,
	FORMAS_PAGAMENTO,
	dataBR,
	formatoPreco,
} from '../constants/pedidos';

const ETAPAS = [
	{ chave: 'pago', titulo: 'Pagamento aprovado' },
	{ chave: 'em_separacao', titulo: 'Pedido em separação' },
	{ chave: 'enviado', titulo: 'Pedido em trânsito' },
	{ chave: 'entregue', titulo: 'Entregue' },
];

const ID_VALIDO = /^\d{1,10}$/;

function textoEndereco(e) {
	if (!e) return null;
	const rua = [e.logradouro || e.rua, e.numero].filter(Boolean).join(', ');
	const linha1 = [rua, e.complemento].filter(Boolean).join(' - ');
	const cidade = [e.cidade, e.estado || e.uf].filter(Boolean).join(' / ');
	const linha2 = [e.bairro, cidade].filter(Boolean).join(' - ');
	return {
		nome: e.destinatario || e.nome || '',
		linha1,
		linha2,
		cep: e.cep ? `CEP ${e.cep}` : '',
	};
}

function Acompanhamento({ status, datas }) {
	if (status === 'cancelado') {
		return <p className="detalhe__cancelado">Este pedido foi cancelado.</p>;
	}

	const atual = ETAPAS.findIndex((e) => e.chave === status);

	return (
		<ol className="detalhe__etapas">
			{ETAPAS.map((etapa, i) => {
				const feita = i <= atual;
				const data = datas && datas[etapa.chave];
				return (
					<li
						key={etapa.chave}
						className={`detalhe__etapa${feita ? ' detalhe__etapa--feita' : ''}`}
					>
						{feita ? (
							<svg
								className="detalhe__marcador detalhe__marcador--feito"
								viewBox="0 0 24 24"
								aria-hidden="true"
							>
								<path d="M12 0C12.8 7.6 16.4 11.2 24 12C16.4 12.8 12.8 16.4 12 24C11.2 16.4 7.6 12.8 0 12C7.6 11.2 11.2 7.6 12 0Z" />
							</svg>
						) : (
							<svg
								className="detalhe__marcador"
								viewBox="0 0 24 24"
								aria-hidden="true"
							>
								<circle cx="12" cy="12" r="8" />
							</svg>
						)}
						<strong>{etapa.titulo}</strong>
						{data && <span>{dataBR(data)}</span>}
					</li>
				);
			})}
		</ol>
	);
}

export default function DetalhePedido() {
	const { id } = useParams();
	const idValido = ID_VALIDO.test(id || '');

	const [dados, setDados] = useState(null);
	const [erro, setErro] = useState('');
	const [carregando, setCarregando] = useState(idValido);

	useEffect(() => {
		if (!idValido) {
			setErro('Pedido não encontrado.');
			setCarregando(false);
			return undefined;
		}

		const controle = new AbortController();
		setCarregando(true);
		setErro('');

		api
			.get(`/pedidos/${encodeURIComponent(id)}`, { signal: controle.signal })
			.then(({ data }) => setDados(data))
			.catch((e) => {
				if (controle.signal.aborted) return;
				if (
					e.response &&
					(e.response.status === 404 || e.response.status === 403)
				) {
					setErro('Pedido não encontrado.');
				} else {
					setErro(mensagemErro(e));
				}
			})
			.finally(() => {
				if (!controle.signal.aborted) setCarregando(false);
			});

		return () => controle.abort();
	}, [id, idValido]);

	const voltar = (
		<Link to="/meus-pedidos" className="conta__voltar">
			<Icone nome="voltar" />
			Voltar para meus pedidos
		</Link>
	);

	if (carregando || erro || !dados) {
		return (
			<ContaLayout titulo={idValido ? `Pedido #${id}` : 'Pedido'}>
				{voltar}
				<p className="conta__aviso" role={erro ? 'alert' : undefined}>
					{carregando
						? 'Carregando pedido...'
						: erro || 'Não foi possível carregar o pedido.'}
				</p>
			</ContaLayout>
		);
	}

	const status = STATUS[dados.status] || STATUS_PADRAO;
	const itens = dados.itens ?? [];
	const qtdItens = itens.reduce(
		(soma, i) => soma + Number(i.quantidade || 0),
		0,
	);
	const endereco = textoEndereco(dados.endereco);
	const pagamento = dados.pagamento;
	const formaTexto =
		pagamento && pagamento.forma ? FORMAS_PAGAMENTO[pagamento.forma] || '' : '';
	const frete = Number(dados.frete || 0);
	const desconto = Number(dados.desconto || 0);

	return (
		<ContaLayout
			titulo={`Pedido #${dados.id}`}
			subtitulo={`Realizado em ${dataBR(dados.criado_em)} · ${formatoPreco.format(Number(dados.total))}`}
		>
			{voltar}

			<div className="detalhe__status">
				<span className={`conta__status conta__status--${status.tipo}`}>
					{status.texto}
				</span>
			</div>

			<div className="detalhe__grade">
				<div className="detalhe__coluna">
					<section
						className="detalhe__bloco"
						aria-labelledby="detalhe-produtos"
					>
						<h2 id="detalhe-produtos" className="detalhe__titulo">
							Produtos
						</h2>
						<ul className="detalhe__itens">
							{itens.map((item) => (
								<li key={item.id} className="detalhe__item">
									<div className="detalhe__foto">
										{item.imagem_url && (
											<img
												src={item.imagem_url}
												alt=""
												loading="lazy"
												decoding="async"
												onError={(e) => {
													e.currentTarget.hidden = true;
												}}
											/>
										)}
									</div>
									<div className="detalhe__item-info">
										<strong>{item.nome}</strong>
										{item.tamanho && <span>Tamanho {item.tamanho}</span>}
									</div>
									<span className="detalhe__qtd">Qtd. {item.quantidade}</span>
									<strong className="detalhe__preco">
										{formatoPreco.format(
											Number(item.preco) * Number(item.quantidade),
										)}
									</strong>
								</li>
							))}
						</ul>
					</section>

					{(endereco || formaTexto) && (
						<section
							className="detalhe__bloco detalhe__info"
							aria-label="Entrega e pagamento"
						>
							{endereco && (
								<div>
									<h3>
										<Icone nome="pin" />
										Endereço de entrega
									</h3>
									{endereco.nome && (
										<p>
											<strong>{endereco.nome}</strong>
										</p>
									)}
									{endereco.linha1 && <p>{endereco.linha1}</p>}
									{endereco.linha2 && <p>{endereco.linha2}</p>}
									{endereco.cep && <p>{endereco.cep}</p>}
								</div>
							)}

							{formaTexto && (
								<div>
									<h3>
										<Icone nome="card" />
										Forma de pagamento
									</h3>
									<p>{formaTexto}</p>
									{pagamento.final && <p>•••• {pagamento.final}</p>}
								</div>
							)}
						</section>
					)}
				</div>

				<div className="detalhe__coluna">
					<section className="detalhe__bloco" aria-labelledby="detalhe-resumo">
						<h2 id="detalhe-resumo" className="detalhe__titulo">
							Resumo
						</h2>
						<dl className="detalhe__resumo">
							<div>
								<dt>
									Subtotal ({qtdItens} {qtdItens === 1 ? 'item' : 'itens'})
								</dt>
								<dd>{formatoPreco.format(Number(dados.subtotal))}</dd>
							</div>
							<div>
								<dt>Frete</dt>
								<dd>{frete > 0 ? formatoPreco.format(frete) : 'Grátis'}</dd>
							</div>
							{desconto > 0 && (
								<div>
									<dt>Desconto</dt>
									<dd>- {formatoPreco.format(desconto)}</dd>
								</div>
							)}
							<div className="detalhe__total">
								<dt>Total</dt>
								<dd>{formatoPreco.format(Number(dados.total))}</dd>
							</div>
						</dl>
					</section>

					<section
						className="detalhe__bloco"
						aria-labelledby="detalhe-acompanhamento"
					>
						<h2 id="detalhe-acompanhamento" className="detalhe__titulo">
							Acompanhamento
						</h2>
						<Acompanhamento status={dados.status} datas={dados.datas} />
					</section>
				</div>
			</div>
		</ContaLayout>
	);
}
