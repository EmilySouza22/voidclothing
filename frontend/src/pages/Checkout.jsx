import '../styles/checkout.css';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { mensagemErro } from '../api/api';
import { formatoPreco } from '../constants/pedidos';

const METODOS = [
	{ valor: 'pix', rotulo: 'Pix' },
	{ valor: 'cartao_credito', rotulo: 'Cartão de crédito' },
	{ valor: 'cartao_debito', rotulo: 'Cartão de débito' },
	{ valor: 'boleto', rotulo: 'Boleto' },
];

const formatarCep = (cep) =>
	cep && cep.length === 8 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep;

function Estrela({ className }) {
	return (
		<svg className={className} viewBox="0 0 24 24" aria-hidden="true">
			<path d="M12 0C12.8 7.6 16.4 11.2 24 12C16.4 12.8 12.8 16.4 12 24C11.2 16.4 7.6 12.8 0 12C7.6 11.2 11.2 7.6 12 0Z" />
		</svg>
	);
}

export default function Checkout() {
	const [enderecos, setEnderecos] = useState([]);
	const [enderecoId, setEnderecoId] = useState(null);
	const [metodo, setMetodo] = useState('');
	const [previa, setPrevia] = useState(null);
	const [carregando, setCarregando] = useState(true);
	const [calculando, setCalculando] = useState(false);
	const [erro, setErro] = useState('');
	const [aviso, setAviso] = useState('');
	const [enviando, setEnviando] = useState(false);
	const [pedidoCriado, setPedidoCriado] = useState(null);
	const [versaoPrevia, setVersaoPrevia] = useState(0);

	useEffect(() => {
		const controle = new AbortController();

		api
			.get('/enderecos', { signal: controle.signal })
			.then(({ data }) => {
				setEnderecos(data);
				const inicial = data.find((e) => e.principal) || data[0];
				if (inicial) setEnderecoId(inicial.id);
			})
			.catch((e) => {
				if (!controle.signal.aborted) setErro(mensagemErro(e));
			})
			.finally(() => {
				if (!controle.signal.aborted) setCarregando(false);
			});

		return () => controle.abort();
	}, []);

	useEffect(() => {
		if (!enderecoId) {
			setPrevia(null);
			return undefined;
		}

		const controle = new AbortController();
		setCalculando(true);

		api
			.get('/pedidos/previa', {
				params: { enderecoId },
				signal: controle.signal,
			})
			.then(({ data }) => setPrevia(data))
			.catch((e) => {
				if (!controle.signal.aborted) setAviso(mensagemErro(e));
			})
			.finally(() => {
				if (!controle.signal.aborted) setCalculando(false);
			});

		return () => controle.abort();
	}, [enderecoId, versaoPrevia]);

	async function finalizar() {
		if (enviando) return;

		if (!enderecoId) {
			setAviso('Escolha um endereço de entrega.');
			return;
		}

		if (!metodo) {
			setAviso('Escolha uma forma de pagamento.');
			return;
		}

		setEnviando(true);
		setAviso('');

		try {
			const { data } = await api.post('/pedidos', { enderecoId, metodo });
			setPedidoCriado(data);
			window.scrollTo(0, 0);
		} catch (e) {
			setAviso(mensagemErro(e));
			setVersaoPrevia((v) => v + 1);
		} finally {
			setEnviando(false);
		}
	}

	let conteudo;

	if (pedidoCriado) {
		conteudo = (
			<div className="checkout__confirmacao">
				<Estrela className="checkout__confirmacao-estrela" />
				<h2>Pedido #{pedidoCriado.id} recebido</h2>
				<p>
					Seu pedido foi registrado e está aguardando a confirmação do
					pagamento. Você pode acompanhar o status em Meus pedidos.
				</p>
				<div className="checkout__confirmacao-acoes">
					<Link
						to={`/meus-pedidos/${pedidoCriado.id}`}
						className="checkout__botao"
					>
						Ver pedido
					</Link>
					<Link to="/catalogo" className="checkout__link">
						Continuar comprando
					</Link>
				</div>
			</div>
		);
	} else if (carregando) {
		conteudo = <p className="checkout__vazio">Carregando...</p>;
	} else if (erro) {
		conteudo = (
			<div className="checkout__vazio" role="alert">
				<p>{erro}</p>
				<Link to="/carrinho" className="checkout__botao">
					Voltar ao carrinho
				</Link>
			</div>
		);
	} else if (previa && previa.itens.length === 0) {
		conteudo = (
			<div className="checkout__vazio">
				<p>Seu carrinho está vazio.</p>
				<Link to="/catalogo" className="checkout__botao">
					Ver produtos
				</Link>
			</div>
		);
	} else {
		conteudo = (
			<div className="checkout__grade">
				<div className="checkout__etapas">
					<section className="checkout__etapa" aria-labelledby="etapa-endereco">
						<h2 id="etapa-endereco">
							<span className="checkout__numero" aria-hidden="true">
								1
							</span>
							Endereço de entrega
						</h2>

						{enderecos.length === 0 ? (
							<div className="checkout__sem-endereco">
								<p>Você ainda não tem um endereço cadastrado.</p>
								<Link to="/minha-conta/enderecos" className="checkout__botao">
									Cadastrar endereço
								</Link>
							</div>
						) : (
							<>
								<div
									className="checkout__opcoes"
									role="radiogroup"
									aria-labelledby="etapa-endereco"
								>
									{enderecos.map((e) => (
										<label
											key={e.id}
											className={`checkout__opcao${enderecoId === e.id ? ' ativa' : ''}`}
										>
											<input
												type="radio"
												name="endereco"
												checked={enderecoId === e.id}
												onChange={() => {
													setEnderecoId(e.id);
													setAviso('');
												}}
											/>
											<span className="checkout__opcao-texto">
												<strong>
													{e.logradouro}, {e.numero}
													{e.complemento ? ` - ${e.complemento}` : ''}
												</strong>
												<span>
													{e.bairro} - {e.cidade} / {e.estado}
												</span>
												<span>CEP {formatarCep(e.cep)}</span>
											</span>
											{e.principal && (
												<span className="checkout__selo">Principal</span>
											)}
										</label>
									))}
								</div>
								<Link to="/minha-conta/enderecos" className="checkout__link">
									Gerenciar endereços
								</Link>
							</>
						)}
					</section>

					<section
						className="checkout__etapa"
						aria-labelledby="etapa-pagamento"
					>
						<h2 id="etapa-pagamento">
							<span className="checkout__numero" aria-hidden="true">
								2
							</span>
							Forma de pagamento
						</h2>

						<div
							className="checkout__opcoes checkout__opcoes--metodos"
							role="radiogroup"
							aria-labelledby="etapa-pagamento"
						>
							{METODOS.map((m) => (
								<label
									key={m.valor}
									className={`checkout__opcao${metodo === m.valor ? ' ativa' : ''}`}
								>
									<input
										type="radio"
										name="metodo"
										value={m.valor}
										checked={metodo === m.valor}
										onChange={() => {
											setMetodo(m.valor);
											setAviso('');
										}}
									/>
									<span className="checkout__opcao-texto">
										<strong>{m.rotulo}</strong>
									</span>
								</label>
							))}
						</div>

						<p className="checkout__nota">
							O pagamento é confirmado pela equipe Void depois que o pedido é
							registrado.
						</p>
					</section>
				</div>

				<aside className="checkout__resumo" aria-labelledby="checkout-resumo">
					<h2 id="checkout-resumo">Resumo do pedido</h2>

					{previa ? (
						<>
							<ul className="checkout__itens">
								{previa.itens.map((i) => (
									<li
										key={i.variacaoId}
										className={i.disponivel ? '' : 'indisponivel'}
									>
										<span className="checkout__item-nome">
											{i.quantidade}× {i.nome}
											<small>
												{i.cor} · {i.tamanho}
												{!i.disponivel && ' · Indisponível'}
											</small>
										</span>
										<span>{formatoPreco.format(i.subtotal)}</span>
									</li>
								))}
							</ul>

							<dl
								className={`checkout__valores${calculando ? ' calculando' : ''}`}
							>
								<div>
									<dt>Subtotal</dt>
									<dd>{formatoPreco.format(previa.subtotal)}</dd>
								</div>
								<div>
									<dt>
										Frete
										{previa.prazo && <small>{previa.prazo}</small>}
									</dt>
									<dd>
										{previa.frete === 0
											? 'Grátis'
											: formatoPreco.format(previa.frete)}
									</dd>
								</div>
								<div className="checkout__total">
									<dt>Total</dt>
									<dd>{formatoPreco.format(previa.total)}</dd>
								</div>
							</dl>

							{previa.faltaParaFreteGratis > 0 && (
								<p className="checkout__nota">
									Faltam {formatoPreco.format(previa.faltaParaFreteGratis)} para
									o frete grátis.
								</p>
							)}

							{!previa.podeFinalizar && previa.itens.length > 0 && (
								<p className="checkout__aviso">
									Alguns itens estão indisponíveis.{' '}
									<Link to="/carrinho">Revise seu carrinho</Link>.
								</p>
							)}
						</>
					) : (
						<p className="checkout__nota">
							{calculando
								? 'Calculando...'
								: 'Escolha um endereço para calcular o frete.'}
						</p>
					)}

					{aviso && (
						<p className="checkout__aviso" role="alert">
							{aviso}
						</p>
					)}

					<button
						type="button"
						className="checkout__finalizar"
						disabled={
							enviando || calculando || !previa || !previa.podeFinalizar
						}
						onClick={finalizar}
					>
						{enviando ? 'Finalizando...' : 'Confirmar pedido'}
					</button>

					<Link
						to="/carrinho"
						className="checkout__link checkout__link--centro"
					>
						Voltar ao carrinho
					</Link>
				</aside>
			</div>
		);
	}

	return (
		<div className="checkout-pagina">
			<div className="checkout">
				<header className="checkout__topo">
					<Estrela className="checkout__estrela" />
					<h1>{pedidoCriado ? 'Pedido confirmado' : 'Finalizar pedido'}</h1>
				</header>
				{conteudo}
			</div>
		</div>
	);
}
