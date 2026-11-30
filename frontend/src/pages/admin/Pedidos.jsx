import '../../styles/admin-pedidos.css';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { mensagemErro } from '../../api/api';
import {
	STATUS,
	STATUS_PADRAO,
	FORMAS_PAGAMENTO,
	dataBR,
	formatoPreco,
} from '../../constants/pedidos';

const CHAVES = ['status', 'metodo', 'busca', 'dataInicio', 'dataFim', 'pagina'];
const ABAS = [
	{ valor: '', rotulo: 'Todos' },
	...Object.entries(STATUS).map(([valor, s]) => ({ valor, rotulo: s.texto })),
];
const METODOS = Object.entries(FORMAS_PAGAMENTO);
const PROIBIDOS_BUSCA = /[^\p{L}\p{N} .@_+-]/gu;

export function Comprovante({ pagamento }) {
	if (!pagamento) return <span className="ap__suave">—</span>;
	if (pagamento.status === 'aprovado') {
		return (
			<span className="ap__comprovante">
				{pagamento.confirmadoPor
					? `Confirmado por ${pagamento.confirmadoPor.split(' ')[0]}`
					: 'Aprovado'}
				{pagamento.pagoEm && <small>{dataBR(pagamento.pagoEm)}</small>}
			</span>
		);
	}
	const textos = {
		pendente: 'Pendente',
		recusado: 'Recusado',
		estornado: 'Estornado',
	};
	return <span className="ap__suave">{textos[pagamento.status] || '—'}</span>;
}

export default function Pedidos() {
	const [params, setParams] = useSearchParams();
	const [dados, setDados] = useState(null);
	const [carregando, setCarregando] = useState(true);
	const [erro, setErro] = useState('');
	const [busca, setBusca] = useState('');

	const consulta = useMemo(() => {
		const obj = {};
		CHAVES.forEach((chave) => {
			const valor = params.get(chave);
			if (valor) obj[chave] = valor;
		});
		return obj;
	}, [params]);

	useEffect(() => {
		setBusca(params.get('busca') || '');
	}, [params]);

	useEffect(() => {
		const controle = new AbortController();
		setCarregando(true);
		setErro('');

		api
			.get('/admin/pedidos', { params: consulta, signal: controle.signal })
			.then(({ data }) => setDados(data))
			.catch((e) => {
				if (!controle.signal.aborted) setErro(mensagemErro(e));
			})
			.finally(() => {
				if (!controle.signal.aborted) setCarregando(false);
			});

		return () => controle.abort();
	}, [consulta]);

	function alterar(novos, manterPagina = false) {
		const proximo = new URLSearchParams(params);
		Object.entries(novos).forEach(([chave, valor]) => {
			if (valor === null || valor === undefined || valor === '')
				proximo.delete(chave);
			else proximo.set(chave, String(valor));
		});
		if (!manterPagina) proximo.delete('pagina');
		setParams(proximo);
	}

	function buscar(e) {
		e.preventDefault();
		alterar({ busca: busca.trim() });
	}

	function limpar() {
		setParams(new URLSearchParams());
	}

	const temFiltro = Boolean(
		consulta.metodo ||
		consulta.busca ||
		consulta.dataInicio ||
		consulta.dataFim,
	);
	const contagem = dados ? dados.contagem : null;
	const totalGeral = contagem
		? Object.values(contagem).reduce((s, n) => s + n, 0)
		: 0;
	const paginacao = dados ? dados.paginacao : null;

	let conteudo;

	if (erro) {
		conteudo = (
			<p className="ap__aviso ap__aviso--erro" role="alert">
				{erro}
			</p>
		);
	} else if (!dados) {
		conteudo = <p className="ap__aviso">Carregando pedidos...</p>;
	} else if (dados.pedidos.length === 0) {
		conteudo = <p className="ap__aviso">Nenhum pedido encontrado.</p>;
	} else {
		conteudo = (
			<div className="ap__tabela-wrap">
				<table className={`ap__tabela${carregando ? ' carregando' : ''}`}>
					<thead>
						<tr>
							<th scope="col">Pedido</th>
							<th scope="col">Data</th>
							<th scope="col">Cliente</th>
							<th scope="col">Pagamento</th>
							<th scope="col">Comprovante</th>
							<th scope="col">Status</th>
							<th scope="col" className="ap__direita">
								Total
							</th>
							<th scope="col">
								<span className="ap__oculto">Ações</span>
							</th>
						</tr>
					</thead>
					<tbody>
						{dados.pedidos.map((p) => {
							const status = STATUS[p.status] || STATUS_PADRAO;
							return (
								<tr key={p.id}>
									<td>
										<Link to={`/admin/pedidos/${p.id}`} className="ap__numero">
											#{p.id}
										</Link>
									</td>
									<td>{dataBR(p.criadoEm)}</td>
									<td>
										<span className="ap__cliente">
											{p.cliente.nome}
											{p.cliente.email && <small>{p.cliente.email}</small>}
										</span>
									</td>
									<td>
										{p.pagamento
											? FORMAS_PAGAMENTO[p.pagamento.metodo] || '—'
											: '—'}
									</td>
									<td>
										<Comprovante pagamento={p.pagamento} />
									</td>
									<td>
										<span className={`ap__status ap__status--${status.tipo}`}>
											{status.texto}
										</span>
									</td>
									<td className="ap__direita">
										<strong>{formatoPreco.format(p.total)}</strong>
									</td>
									<td className="ap__direita">
										<Link
											to={`/admin/pedidos/${p.id}`}
											className="ap__ver"
											aria-label={`Ver pedido ${p.id}`}
										>
											<svg viewBox="0 0 24 24" aria-hidden="true">
												<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
												<circle cx="12" cy="12" r="3" />
											</svg>
										</Link>
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		);
	}

	return (
		<div className="ap">
			<header className="admin-pagina__topo">
				<div>
					<h1 className="admin-pagina__titulo">Pedidos</h1>
					<p className="admin-pagina__subtitulo">
						Acompanhe, confirme e despache os pedidos da loja.
					</p>
				</div>
			</header>

			<div className="ap__abas" role="tablist" aria-label="Filtrar por status">
				{ABAS.map((aba) => {
					const ativa = (consulta.status || '') === aba.valor;
					const quantidade = contagem
						? aba.valor
							? contagem[aba.valor]
							: totalGeral
						: null;
					return (
						<button
							key={aba.valor || 'todos'}
							type="button"
							role="tab"
							aria-selected={ativa}
							className={`ap__aba${ativa ? ' ativa' : ''}`}
							onClick={() => alterar({ status: aba.valor })}
						>
							{aba.rotulo}
							{quantidade !== null && <span>{quantidade}</span>}
						</button>
					);
				})}
			</div>

			<div className="ap__cartao">
				<form className="ap__filtros" onSubmit={buscar} role="search">
					<label className="ap__campo ap__campo--busca">
						Buscar
						<input
							type="search"
							value={busca}
							maxLength={60}
							placeholder="Número do pedido ou cliente"
							onChange={(e) =>
								setBusca(
									e.target.value.replace(PROIBIDOS_BUSCA, '').slice(0, 60),
								)
							}
						/>
					</label>
					<label className="ap__campo">
						Pagamento
						<select
							value={consulta.metodo || ''}
							onChange={(e) => alterar({ metodo: e.target.value })}
						>
							<option value="">Todos</option>
							{METODOS.map(([valor, rotulo]) => (
								<option key={valor} value={valor}>
									{rotulo}
								</option>
							))}
						</select>
					</label>
					<label className="ap__campo">
						De
						<input
							type="date"
							value={consulta.dataInicio || ''}
							max={consulta.dataFim || undefined}
							onChange={(e) => alterar({ dataInicio: e.target.value })}
						/>
					</label>
					<label className="ap__campo">
						Até
						<input
							type="date"
							value={consulta.dataFim || ''}
							min={consulta.dataInicio || undefined}
							onChange={(e) => alterar({ dataFim: e.target.value })}
						/>
					</label>
					<button type="submit" className="ap__botao">
						Buscar
					</button>
					{temFiltro && (
						<button type="button" className="ap__limpar" onClick={limpar}>
							Limpar filtros
						</button>
					)}
				</form>

				{conteudo}

				{paginacao && paginacao.totalPaginas > 1 && !erro && (
					<nav className="ap__paginas" aria-label="Paginação">
						<span>
							Página {paginacao.pagina} de {paginacao.totalPaginas} ·{' '}
							{paginacao.total} pedidos
						</span>
						<div>
							<button
								type="button"
								disabled={paginacao.pagina <= 1 || carregando}
								onClick={() => alterar({ pagina: paginacao.pagina - 1 }, true)}
							>
								Anterior
							</button>
							<button
								type="button"
								disabled={
									paginacao.pagina >= paginacao.totalPaginas || carregando
								}
								onClick={() => alterar({ pagina: paginacao.pagina + 1 }, true)}
							>
								Próxima
							</button>
						</div>
					</nav>
				)}
			</div>
		</div>
	);
}
