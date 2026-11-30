import '../../styles/admin-pedidos.css';
import '../../styles/admin-produtos.css';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { mensagemErro } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import { formatoPreco } from '../../constants/pedidos';

const CHAVES = ['busca', 'categoria', 'colecao', 'status', 'pagina'];
const ABAS = [
	{ valor: '', rotulo: 'Todos', chave: 'total' },
	{ valor: 'ativo', rotulo: 'Ativos', chave: 'ativos' },
	{ valor: 'inativo', rotulo: 'Inativos', chave: 'inativos' },
];
const PROIBIDOS_BUSCA = /[^\p{L}\p{N} -]/gu;

export function FotoProduto({ src }) {
	const [falhou, setFalhou] = useState(false);
	return (
		<span className="apr__foto">
			{src && !falhou && (
				<img src={src} alt="" loading="lazy" onError={() => setFalhou(true)} />
			)}
		</span>
	);
}

function IconeEditar() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<path d="M12 20h9" />
			<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
		</svg>
	);
}

function IconeEnergia() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<path d="M12 2v10" />
			<path d="M18.4 6.6a9 9 0 1 1-12.8 0" />
		</svg>
	);
}

function IconeLixeira() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<path d="M3 6h18" />
			<path d="M8 6V4h8v2" />
			<path d="M19 6l-1 14H6L5 6" />
		</svg>
	);
}

export default function Produtos() {
	const { pode } = useAuth();
	const [params, setParams] = useSearchParams();
	const [dados, setDados] = useState(null);
	const [opcoes, setOpcoes] = useState({ categorias: [], colecoes: [] });
	const [carregando, setCarregando] = useState(true);
	const [erro, setErro] = useState('');
	const [aviso, setAviso] = useState(null);
	const [busca, setBusca] = useState('');
	const [versao, setVersao] = useState(0);
	const [ocupado, setOcupado] = useState(null);

	const podeEditar = pode('produtos.editar');
	const podeExcluir = pode('excluir');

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
		api
			.get('/admin/produtos/opcoes', { signal: controle.signal })
			.then(({ data }) => setOpcoes(data))
			.catch(() => {});
		return () => controle.abort();
	}, []);

	useEffect(() => {
		const controle = new AbortController();
		setCarregando(true);
		setErro('');

		api
			.get('/admin/produtos', { params: consulta, signal: controle.signal })
			.then(({ data }) => setDados(data))
			.catch((e) => {
				if (!controle.signal.aborted) setErro(mensagemErro(e));
			})
			.finally(() => {
				if (!controle.signal.aborted) setCarregando(false);
			});

		return () => controle.abort();
	}, [consulta, versao]);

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

	async function alternarAtivo(produto) {
		setOcupado(produto.id);
		setAviso(null);
		try {
			await api.patch(`/admin/produtos/${produto.id}/status`, {
				ativo: !produto.ativo,
			});
			setAviso({
				tipo: 'sucesso',
				texto: produto.ativo ? 'Produto desativado.' : 'Produto ativado.',
			});
			setVersao((v) => v + 1);
		} catch (e) {
			setAviso({ tipo: 'erro', texto: mensagemErro(e) });
		} finally {
			setOcupado(null);
		}
	}

	async function excluir(produto) {
		if (!window.confirm(`Excluir "${produto.nome}" definitivamente?`)) return;
		setOcupado(produto.id);
		setAviso(null);
		try {
			await api.delete(`/admin/produtos/${produto.id}`);
			setAviso({ tipo: 'sucesso', texto: 'Produto excluído.' });
			setVersao((v) => v + 1);
		} catch (e) {
			setAviso({ tipo: 'erro', texto: mensagemErro(e) });
		} finally {
			setOcupado(null);
		}
	}

	const temFiltro = Boolean(
		consulta.busca || consulta.categoria || consulta.colecao,
	);
	const paginacao = dados ? dados.paginacao : null;

	let conteudo;

	if (erro) {
		conteudo = (
			<p className="ap__aviso ap__aviso--erro" role="alert">
				{erro}
			</p>
		);
	} else if (!dados) {
		conteudo = <p className="ap__aviso">Carregando produtos...</p>;
	} else if (dados.produtos.length === 0) {
		conteudo = <p className="ap__aviso">Nenhum produto encontrado.</p>;
	} else {
		conteudo = (
			<div className="ap__tabela-wrap">
				<table className={`ap__tabela${carregando ? ' carregando' : ''}`}>
					<thead>
						<tr>
							<th scope="col">Produto</th>
							<th scope="col">Coleção</th>
							<th scope="col">Preço</th>
							<th scope="col">Estoque</th>
							<th scope="col">Status</th>
							<th scope="col" className="ap__direita">
								Ações
							</th>
						</tr>
					</thead>
					<tbody>
						{dados.produtos.map((p) => {
							let classeEstoque = '';
							if (p.estoque === 0) classeEstoque = ' apr__estoque--zero';
							else if (p.estoque !== null && p.estoque <= 5)
								classeEstoque = ' apr__estoque--baixo';

							return (
								<tr key={p.id}>
									<td>
										<Link
											to={`/admin/produtos/${p.id}`}
											className="apr__produto"
										>
											<FotoProduto src={p.imagem} />
											<span className="apr__produto-texto">
												<strong>{p.nome}</strong>
												<small>{p.categoria}</small>
											</span>
										</Link>
									</td>
									<td>{p.colecao || <span className="ap__suave">—</span>}</td>
									<td>
										{p.preco <= 0 ? (
											<span className="ap__status ap__status--pendente">
												Sem preço
											</span>
										) : (
											<span className="apr__preco">
												{p.precoPromocional !== null && (
													<s>{formatoPreco.format(p.preco)}</s>
												)}
												{formatoPreco.format(p.precoPromocional ?? p.preco)}
											</span>
										)}
									</td>
									<td className={classeEstoque}>
										{p.estoque === null ? (
											<span className="ap__suave">—</span>
										) : (
											`${p.estoque} un.`
										)}
									</td>
									<td>
										<span
											className={`ap__status${p.ativo ? ' ap__status--entregue' : ''}`}
										>
											{p.ativo ? 'Ativo' : 'Inativo'}
										</span>
									</td>
									<td className="ap__direita">
										<span className="apr__acoes-linha">
											<Link
												to={`/admin/produtos/${p.id}`}
												className="apr__icone-botao"
												title="Abrir"
												aria-label={`Abrir ${p.nome}`}
											>
												<IconeEditar />
											</Link>
											{podeEditar && (
												<button
													type="button"
													className="apr__icone-botao"
													title={p.ativo ? 'Desativar' : 'Ativar'}
													aria-label={`${p.ativo ? 'Desativar' : 'Ativar'} ${p.nome}`}
													disabled={ocupado === p.id}
													onClick={() => alternarAtivo(p)}
												>
													<IconeEnergia />
												</button>
											)}
											{podeExcluir && (
												<button
													type="button"
													className="apr__icone-botao apr__icone-botao--perigo"
													title="Excluir"
													aria-label={`Excluir ${p.nome}`}
													disabled={ocupado === p.id}
													onClick={() => excluir(p)}
												>
													<IconeLixeira />
												</button>
											)}
										</span>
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
					<h1 className="admin-pagina__titulo">Produtos</h1>
					<p className="admin-pagina__subtitulo">
						Cadastre, edite e controle os produtos da loja.
					</p>
				</div>
				{podeEditar && (
					<Link to="/admin/produtos/novo" className="ap__botao apr__botao-link">
						Novo produto
					</Link>
				)}
			</header>

			{aviso && (
				<p
					className={`ap__retorno ap__retorno--${aviso.tipo}`}
					role={aviso.tipo === 'erro' ? 'alert' : 'status'}
				>
					{aviso.texto}
				</p>
			)}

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
							placeholder="Nome do produto"
							onChange={(e) =>
								setBusca(
									e.target.value.replace(PROIBIDOS_BUSCA, '').slice(0, 60),
								)
							}
						/>
					</label>
					<label className="ap__campo">
						Categoria
						<select
							value={consulta.categoria || ''}
							onChange={(e) => alterar({ categoria: e.target.value })}
						>
							<option value="">Todas</option>
							{opcoes.categorias.map((c) => (
								<option key={c.id} value={c.id}>
									{c.nome}
								</option>
							))}
						</select>
					</label>
					<label className="ap__campo">
						Coleção
						<select
							value={consulta.colecao || ''}
							onChange={(e) => alterar({ colecao: e.target.value })}
						>
							<option value="">Todas</option>
							{opcoes.colecoes.map((c) => (
								<option key={c.id} value={c.id}>
									{c.nome}
								</option>
							))}
						</select>
					</label>
					<button type="submit" className="ap__botao">
						Buscar
					</button>
					{temFiltro && (
						<button
							type="button"
							className="ap__limpar"
							onClick={() => setParams(new URLSearchParams())}
						>
							Limpar filtros
						</button>
					)}
				</form>

				{conteudo}

				{paginacao && paginacao.totalPaginas > 1 && !erro && (
					<nav className="ap__paginas" aria-label="Paginação">
						<span>
							Página {paginacao.pagina} de {paginacao.totalPaginas} ·{' '}
							{paginacao.total} produtos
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
