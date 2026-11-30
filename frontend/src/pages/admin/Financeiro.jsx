import '../../styles/admin-pedidos.css';
import '../../styles/admin-produtos.css';
import '../../styles/admin-financeiro.css';
import { useEffect, useState } from 'react';
import api, { mensagemErro } from '../../api/api';
import { FORMAS_PAGAMENTO, formatoPreco } from '../../constants/pedidos';
import { FotoProduto } from './Produtos';

const PERIODOS = [
	{ valor: '7', rotulo: 'Últimos 7 dias' },
	{ valor: '30', rotulo: 'Últimos 30 dias' },
	{ valor: '90', rotulo: 'Últimos 90 dias' },
	{ valor: 'ano', rotulo: 'Este ano' },
	{ valor: 'personalizado', rotulo: 'Personalizado' },
];

function escalaBonita(maximo) {
	if (maximo <= 0) return 100;
	const potencia = 10 ** Math.floor(Math.log10(maximo));
	const fracao = maximo / potencia;
	let passo = 10;
	if (fracao <= 1) passo = 1;
	else if (fracao <= 2) passo = 2;
	else if (fracao <= 5) passo = 5;
	return passo * potencia;
}

function compacto(valor) {
	if (valor >= 1000)
		return `${(valor / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}k`;
	return String(Math.round(valor));
}

function Variacao({ valor }) {
	if (valor === null || valor === undefined)
		return <span className="af__variacao">sem comparação</span>;
	const sobe = valor >= 0;
	return (
		<span className={`af__variacao af__variacao--${sobe ? 'sobe' : 'desce'}`}>
			{sobe ? '↑ +' : '↓ '}
			{valor.toLocaleString('pt-BR')}% vs. período anterior
		</span>
	);
}

function GraficoBarras({ dados }) {
	const LARGURA = 680;
	const ALTURA = 240;
	const ESQ = 48;
	const DIR = 8;
	const TOPO = 12;
	const BASE = 28;
	const areaL = LARGURA - ESQ - DIR;
	const areaA = ALTURA - TOPO - BASE;

	const maximo = Math.max(...dados.map((d) => d.valor), 0);
	const topo = escalaBonita(maximo);
	const largura = areaL / dados.length;
	const barra = Math.max(2, largura * 0.62);
	const intervalo = Math.ceil(dados.length / 12);

	return (
		<svg
			className="af__grafico"
			viewBox={`0 0 ${LARGURA} ${ALTURA}`}
			role="img"
			aria-label="Faturamento no período"
		>
			{[0, 0.25, 0.5, 0.75, 1].map((fracao) => {
				const y = TOPO + areaA - fracao * areaA;
				return (
					<g key={fracao}>
						<line
							className="af__grade"
							x1={ESQ}
							x2={LARGURA - DIR}
							y1={y}
							y2={y}
						/>
						<text className="af__eixo" x={ESQ - 8} y={y + 4} textAnchor="end">
							{compacto(topo * fracao)}
						</text>
					</g>
				);
			})}

			{dados.map((d, i) => {
				const altura = topo ? (d.valor / topo) * areaA : 0;
				const x = ESQ + i * largura + (largura - barra) / 2;
				return (
					<g key={d.chave}>
						<rect
							className="af__barra"
							x={x}
							y={TOPO + areaA - altura}
							width={barra}
							height={Math.max(altura, 0)}
							rx="3"
						>
							<title>
								{d.rotulo}: {formatoPreco.format(d.valor)}
							</title>
						</rect>
						{i % intervalo === 0 && (
							<text
								className="af__eixo"
								x={x + barra / 2}
								y={ALTURA - 8}
								textAnchor="middle"
							>
								{d.rotulo}
							</text>
						)}
					</g>
				);
			})}
		</svg>
	);
}

export default function Financeiro() {
	const [periodo, setPeriodo] = useState('30');
	const [datas, setDatas] = useState({ inicio: '', fim: '' });
	const [aplicado, setAplicado] = useState({ periodo: '30' });
	const [dados, setDados] = useState(null);
	const [carregando, setCarregando] = useState(true);
	const [erro, setErro] = useState('');

	useEffect(() => {
		const controle = new AbortController();
		setCarregando(true);
		setErro('');
		api
			.get('/admin/financeiro', { params: aplicado, signal: controle.signal })
			.then(({ data }) => setDados(data))
			.catch((e) => {
				if (!controle.signal.aborted) setErro(mensagemErro(e));
			})
			.finally(() => {
				if (!controle.signal.aborted) setCarregando(false);
			});
		return () => controle.abort();
	}, [aplicado]);

	function escolherPeriodo(valor) {
		setPeriodo(valor);
		if (valor !== 'personalizado') setAplicado({ periodo: valor });
	}

	function aplicarPersonalizado(e) {
		e.preventDefault();
		if (!datas.inicio || !datas.fim) return;
		setAplicado({
			periodo: 'personalizado',
			inicio: datas.inicio,
			fim: datas.fim,
		});
	}

	const resumo = dados ? dados.resumo : null;
	const totalMetodos = dados
		? dados.porMetodo.reduce((s, m) => s + m.valor, 0)
		: 0;

	return (
		<div className="ap">
			<header className="admin-pagina__topo">
				<div>
					<h1 className="admin-pagina__titulo">Financeiro</h1>
					<p className="admin-pagina__subtitulo">
						{dados
							? `De ${dados.periodo.inicio.split('-').reverse().join('/')} a ${dados.periodo.fim.split('-').reverse().join('/')}`
							: 'Faturamento e indicadores de venda.'}
					</p>
				</div>
				<form className="af__periodo" onSubmit={aplicarPersonalizado}>
					<label className="ap__campo">
						Período
						<select
							value={periodo}
							onChange={(e) => escolherPeriodo(e.target.value)}
						>
							{PERIODOS.map((p) => (
								<option key={p.valor} value={p.valor}>
									{p.rotulo}
								</option>
							))}
						</select>
					</label>
					{periodo === 'personalizado' && (
						<>
							<label className="ap__campo">
								De
								<input
									type="date"
									value={datas.inicio}
									max={datas.fim || undefined}
									onChange={(e) =>
										setDatas((d) => ({ ...d, inicio: e.target.value }))
									}
								/>
							</label>
							<label className="ap__campo">
								Até
								<input
									type="date"
									value={datas.fim}
									min={datas.inicio || undefined}
									onChange={(e) =>
										setDatas((d) => ({ ...d, fim: e.target.value }))
									}
								/>
							</label>
							<button type="submit" className="ap__botao">
								Aplicar
							</button>
						</>
					)}
				</form>
			</header>

			{erro && (
				<p className="ap__retorno ap__retorno--erro" role="alert">
					{erro}
				</p>
			)}
			{!erro && !dados && <p className="ap__aviso">Carregando financeiro...</p>}

			{resumo && (
				<div className={`af${carregando ? ' carregando' : ''}`}>
					<section className="af__kpis" aria-label="Indicadores">
						<article className="ap__cartao af__kpi af__kpi--destaque">
							<span>Faturamento</span>
							<strong>{formatoPreco.format(resumo.faturamento)}</strong>
							<Variacao valor={resumo.variacaoFaturamento} />
						</article>
						<article className="ap__cartao af__kpi">
							<span>Pedidos pagos</span>
							<strong>{resumo.pedidos}</strong>
							<Variacao valor={resumo.variacaoPedidos} />
						</article>
						<article className="ap__cartao af__kpi">
							<span>Ticket médio</span>
							<strong>{formatoPreco.format(resumo.ticketMedio)}</strong>
							<Variacao valor={resumo.variacaoTicket} />
						</article>
						<article className="ap__cartao af__kpi">
							<span>Descontos concedidos</span>
							<strong>{formatoPreco.format(resumo.descontos)}</strong>
							<span className="af__variacao">em promoções</span>
						</article>
						<article className="ap__cartao af__kpi">
							<span>Frete arrecadado</span>
							<strong>{formatoPreco.format(resumo.frete)}</strong>
						</article>
						<article className="ap__cartao af__kpi">
							<span>Aguardando pagamento</span>
							<strong>{formatoPreco.format(resumo.aguardando.valor)}</strong>
							<span className="af__variacao">
								{resumo.aguardando.quantidade} pedidos
							</span>
						</article>
						<article className="ap__cartao af__kpi">
							<span>Cancelados</span>
							<strong>{formatoPreco.format(resumo.cancelados.valor)}</strong>
							<span className="af__variacao af__variacao--desce">
								{resumo.cancelados.quantidade} pedidos
							</span>
						</article>
					</section>

					<section
						className="ap__cartao ap__bloco"
						aria-labelledby="af-grafico"
					>
						<h2 id="af-grafico">
							Faturamento{' '}
							{dados.periodo.agrupamento === 'dia' ? 'por dia' : 'por mês'}
						</h2>
						{resumo.faturamento === 0 ? (
							<p className="ap__suave">Nenhuma venda paga no período.</p>
						) : (
							<GraficoBarras dados={dados.serie} />
						)}
					</section>

					<div className="ap__grade">
						<section
							className="ap__cartao ap__bloco"
							aria-labelledby="af-vendidos"
						>
							<h2 id="af-vendidos">Mais vendidos</h2>
							{dados.maisVendidos.length === 0 ? (
								<p className="ap__suave">Nenhuma venda no período.</p>
							) : (
								<ol className="af__ranking">
									{dados.maisVendidos.map((p, i) => (
										<li key={p.id}>
											<span className="af__posicao">{i + 1}</span>
											<FotoProduto src={p.imagem} />
											<span className="apr__produto-texto">
												<strong>{p.nome}</strong>
												<small>
													{p.quantidade}{' '}
													{p.quantidade === 1 ? 'unidade' : 'unidades'}
												</small>
											</span>
											<strong>{formatoPreco.format(p.receita)}</strong>
										</li>
									))}
								</ol>
							)}
						</section>

						<section
							className="ap__cartao ap__bloco"
							aria-labelledby="af-metodos"
						>
							<h2 id="af-metodos">Formas de pagamento</h2>
							{dados.porMetodo.length === 0 ? (
								<p className="ap__suave">Nenhum pagamento no período.</p>
							) : (
								<ul className="af__metodos">
									{dados.porMetodo.map((m) => {
										const porcentagem = totalMetodos
											? Math.round((m.valor / totalMetodos) * 100)
											: 0;
										return (
											<li key={m.metodo}>
												<span className="af__metodo-topo">
													<strong>
														{FORMAS_PAGAMENTO[m.metodo] || m.metodo}
													</strong>
													<span>
														{formatoPreco.format(m.valor)} · {porcentagem}%
													</span>
												</span>
												<span className="af__trilho" aria-hidden="true">
													<span style={{ width: `${porcentagem}%` }} />
												</span>
												<small className="ap__suave">
													{m.pedidos} {m.pedidos === 1 ? 'pedido' : 'pedidos'}
												</small>
											</li>
										);
									})}
								</ul>
							)}
						</section>
					</div>
				</div>
			)}
		</div>
	);
}
