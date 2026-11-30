import '../../styles/admin-pedidos.css';
import '../../styles/admin-produtos.css';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { mensagemErro } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import { FotoProduto } from './Produtos';

const CHAVES = ['busca', 'categoria', 'situacao', 'pagina'];
const ABAS = [
	{ valor: '', rotulo: 'Todos', chave: 'total' },
	{ valor: 'esgotado', rotulo: 'Esgotados', chave: 'esgotado' },
	{ valor: 'baixo', rotulo: 'Estoque baixo', chave: 'baixo' },
	{ valor: 'ok', rotulo: 'Normal', chave: 'ok' },
];
const MOTIVOS = [
	['entrada', 'Entrada (fornecedor)'],
	['ajuste', 'Ajuste de contagem'],
	['avaria', 'Avaria ou perda'],
	['devolucao', 'Devolução'],
];
const PROIBIDOS_BUSCA = /[^\p{L}\p{N} -]/gu;
const HEX_VALIDO = /^#[0-9a-f]{6}$/i;

export default function Estoque() {
	const { pode } = useAuth();
	const podeEditar = pode('estoque.editar');

	const [params, setParams] = useSearchParams();
	const [dados, setDados] = useState(null);
	const [categorias, setCategorias] = useState([]);
	const [carregando, setCarregando] = useState(true);
	const [erro, setErro] = useState('');
	const [aviso, setAviso] = useState(null);
	const [busca, setBusca] = useState('');
	const [edicoes, setEdicoes] = useState({});
	const [salvando, setSalvando] = useState(null);
	const [versao, setVersao] = useState(0);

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
			.then(({ data }) => setCategorias(data.categorias))
			.catch(() => {});
		return () => controle.abort();
	}, []);

	useEffect(() => {
		const controle = new AbortController();
		setCarregando(true);
		setErro('');

		api
			.get('/admin/estoque', { params: consulta, signal: controle.signal })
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

	function editar(item, campo, valor) {
		setEdicoes((atual) => ({
			...atual,
			[item.id]: {
				valor: String(item.estoque),
				motivo: 'entrada',
				...atual[item.id],
				[campo]: valor,
			},
		}));
	}

	async function salvar(item) {
		const edicao = edicoes[item.id];
		const valor = Number(edicao.valor);

		if (!Number.isInteger(valor) || valor < 0 || valor > 99999) {
			setAviso({
				tipo: 'erro',
				texto: 'Informe uma quantidade entre 0 e 99999.',
			});
			return;
		}

		setSalvando(item.id);
		setAviso(null);
		try {
			await api.patch(`/admin/estoque/${item.id}`, {
				estoque: valor,
				motivo: edicao.motivo,
			});
			setEdicoes((atual) => {
				const proximo = { ...atual };
				delete proximo[item.id];
				return proximo;
			});
			setAviso({
				tipo: 'sucesso',
				texto: `Estoque de ${item.produto} (${item.cor} · ${item.tamanho}) atualizado.`,
			});
			setVersao((v) => v + 1);
		} catch (e) {
			setAviso({ tipo: 'erro', texto: mensagemErro(e) });
		} finally {
			setSalvando(null);
		}
	}

	const paginacao = dados ? dados.paginacao : null;
	const temFiltro = Boolean(consulta.busca || consulta.categoria);

	let conteudo;

	if (erro) {
		conteudo = (
			<p className="ap__aviso ap__aviso--erro" role="alert">
				{erro}
			</p>
		);
	} else if (!dados) {
		conteudo = <p className="ap__aviso">Carregando estoque...</p>;
	} else if (dados.itens.length === 0) {
		conteudo = <p className="ap__aviso">Nenhuma variação encontrada.</p>;
	} else {
		conteudo = (
			<div className="ap__tabela-wrap">
				<table className={`ap__tabela${carregando ? ' carregando' : ''}`}>
					<thead>
						<tr>
							<th scope="col">Produto</th>
							<th scope="col">Cor</th>
							<th scope="col">Tamanho</th>
							<th scope="col">{podeEditar ? 'Quantidade' : 'Estoque'}</th>
							{podeEditar && (
								<th scope="col">
									<span className="ap__oculto">Salvar</span>
								</th>
							)}
						</tr>
					</thead>
					<tbody>
						{dados.itens.map((item) => {
							const edicao = edicoes[item.id];
							const alterado = edicao && edicao.valor !== String(item.estoque);
							let classe = '';
							if (item.estoque === 0) classe = 'apr__estoque--zero';
							else if (item.estoque <= 5) classe = 'apr__estoque--baixo';

							return (
								<tr key={item.id}>
									<td>
										<Link
											to={`/admin/produtos/${item.produtoId}`}
											className="apr__produto"
										>
											<FotoProduto src={item.imagem} />
											<span className="apr__produto-texto">
												<strong>{item.produto}</strong>
												<small>
													{item.categoria}
													{item.ativo ? '' : ' · inativo'}
												</small>
											</span>
										</Link>
									</td>
									<td>
										<span
											className="apr__swatch"
											style={{
												'--cor': HEX_VALIDO.test(item.corHex || '')
													? item.corHex
													: '#d4d4d4',
											}}
											aria-hidden="true"
										/>
										{item.cor}
									</td>
									<td>{item.tamanho}</td>
									<td>
										{podeEditar ? (
											<span className="apr__estoque-edicao">
												<input
													type="number"
													min={0}
													max={99999}
													className={classe}
													value={edicao ? edicao.valor : String(item.estoque)}
													aria-label={`Quantidade de ${item.produto} ${item.cor} ${item.tamanho}`}
													onChange={(e) =>
														editar(
															item,
															'valor',
															e.target.value.replace(/\D/g, '').slice(0, 5),
														)
													}
												/>
												{alterado && (
													<select
														value={edicao.motivo}
														aria-label="Motivo do ajuste"
														onChange={(e) =>
															editar(item, 'motivo', e.target.value)
														}
													>
														{MOTIVOS.map(([valor, rotulo]) => (
															<option key={valor} value={valor}>
																{rotulo}
															</option>
														))}
													</select>
												)}
											</span>
										) : (
											<strong className={classe}>{item.estoque} un.</strong>
										)}
									</td>
									{podeEditar && (
										<td className="ap__direita">
											<button
												type="button"
												className="ap__botao"
												disabled={!alterado || salvando === item.id}
												onClick={() => salvar(item)}
											>
												{salvando === item.id ? 'Salvando...' : 'Salvar'}
											</button>
										</td>
									)}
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
					<h1 className="admin-pagina__titulo">Estoque</h1>
					<p className="admin-pagina__subtitulo">
						{podeEditar
							? 'Atualize as quantidades de cada tamanho e cor.'
							: 'Consulte as quantidades de cada tamanho e cor.'}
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

			<div
				className="ap__abas"
				role="tablist"
				aria-label="Filtrar por situação"
			>
				{ABAS.map((aba) => {
					const ativa = (consulta.situacao || '') === aba.valor;
					return (
						<button
							key={aba.chave}
							type="button"
							role="tab"
							aria-selected={ativa}
							className={`ap__aba${ativa ? ' ativa' : ''}`}
							onClick={() => alterar({ situacao: aba.valor })}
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
							{categorias.map((c) => (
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
							{paginacao.total} variações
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
