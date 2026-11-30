import '../../styles/admin-pedidos.css';
import '../../styles/admin-produtos.css';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { mensagemErro } from '../../api/api';
import { dataBR } from '../../constants/pedidos';

const CHAVES = ['busca', 'status', 'pagina'];
const ABAS = [
	{ valor: '', rotulo: 'Todos', chave: 'total' },
	{ valor: 'ativo', rotulo: 'Ativos', chave: 'ativos' },
	{ valor: 'bloqueado', rotulo: 'Bloqueados', chave: 'bloqueados' },
];
const PROIBIDOS_BUSCA = /[^\p{L}\p{N} .@_+-]/gu;

export function formatarTelefone(telefone) {
	const d = String(telefone || '').replace(/\D/g, '');
	if (d.length === 11)
		return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
	if (d.length === 10)
		return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
	return d || '—';
}

export default function Clientes() {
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
			.get('/admin/clientes', { params: consulta, signal: controle.signal })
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

	const paginacao = dados ? dados.paginacao : null;

	let conteudo;
	if (erro) {
		conteudo = (
			<p className="ap__aviso ap__aviso--erro" role="alert">
				{erro}
			</p>
		);
	} else if (!dados) {
		conteudo = <p className="ap__aviso">Carregando clientes...</p>;
	} else if (dados.clientes.length === 0) {
		conteudo = <p className="ap__aviso">Nenhum cliente encontrado.</p>;
	} else {
		conteudo = (
			<div className="ap__tabela-wrap">
				<table className={`ap__tabela${carregando ? ' carregando' : ''}`}>
					<thead>
						<tr>
							<th scope="col">Cliente</th>
							<th scope="col">Telefone</th>
							<th scope="col">Cadastro</th>
							<th scope="col">Pedidos</th>
							<th scope="col">Status</th>
							<th scope="col">
								<span className="ap__oculto">Ações</span>
							</th>
						</tr>
					</thead>
					<tbody>
						{dados.clientes.map((c) => (
							<tr key={c.id}>
								<td>
									<span className="ap__cliente">
										<Link to={`/admin/clientes/${c.id}`} className="ap__numero">
											{c.nome}
										</Link>
										{c.email && <small>{c.email}</small>}
									</span>
								</td>
								<td>{formatarTelefone(c.telefone)}</td>
								<td>{dataBR(c.criadoEm)}</td>
								<td>
									{c.pedidos}
									{c.ultimoPedido && (
										<small className="ap__suave">
											{' '}
											· último {dataBR(c.ultimoPedido)}
										</small>
									)}
								</td>
								<td>
									<span
										className={`ap__status${c.ativo ? ' ap__status--entregue' : ' ap__status--cancelado'}`}
									>
										{c.anonimizado
											? 'Anonimizado'
											: c.ativo
												? 'Ativo'
												: 'Bloqueado'}
									</span>
								</td>
								<td className="ap__direita">
									<Link
										to={`/admin/clientes/${c.id}`}
										className="ap__ver"
										aria-label={`Ver ${c.nome}`}
									>
										<svg viewBox="0 0 24 24" aria-hidden="true">
											<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
											<circle cx="12" cy="12" r="3" />
										</svg>
									</Link>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		);
	}

	return (
		<div className="ap">
			<header className="admin-pagina__topo">
				<div>
					<h1 className="admin-pagina__titulo">Clientes</h1>
					<p className="admin-pagina__subtitulo">
						Consulte os clientes cadastrados e o histórico de compras.
					</p>
				</div>
			</header>

			<div className="ap__abas" role="tablist" aria-label="Filtrar por status">
				{ABAS.map((aba) => {
					const ativa = (consulta.status || '') === aba.valor;
					return (
						<button
							key={aba.chave}
							type="button"
							role="tab"
							aria-selected={ativa}
							className={`ap__aba${ativa ? ' ativa' : ''}`}
							onClick={() => alterar({ status: aba.valor })}
						>
							{aba.rotulo}
							{dados && <span>{dados.contagem[aba.chave]}</span>}
						</button>
					);
				})}
			</div>

			<div className="ap__cartao">
				<form
					className="ap__filtros"
					role="search"
					onSubmit={(e) => {
						e.preventDefault();
						alterar({ busca: busca.trim() });
					}}
				>
					<label className="ap__campo ap__campo--busca">
						Buscar
						<input
							type="search"
							value={busca}
							maxLength={60}
							placeholder="Nome ou e-mail"
							onChange={(e) =>
								setBusca(
									e.target.value.replace(PROIBIDOS_BUSCA, '').slice(0, 60),
								)
							}
						/>
					</label>
					<button type="submit" className="ap__botao">
						Buscar
					</button>
					{consulta.busca && (
						<button
							type="button"
							className="ap__limpar"
							onClick={() => alterar({ busca: '' })}
						>
							Limpar busca
						</button>
					)}
				</form>

				{conteudo}

				{paginacao && paginacao.totalPaginas > 1 && !erro && (
					<nav className="ap__paginas" aria-label="Paginação">
						<span>
							Página {paginacao.pagina} de {paginacao.totalPaginas} ·{' '}
							{paginacao.total} clientes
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
