import '../../styles/admin-pedidos.css';
import '../../styles/admin-produtos.css';
import '../../styles/admin-gestao.css';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { mensagemErro } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import ModalAdmin from '../../components/admin/ModalAdmin';
import { formatarTelefone } from './Clientes';

const CHAVES = ['busca', 'status', 'pagina'];
const ABAS = [
	{ valor: '', rotulo: 'Todos', chave: 'total' },
	{ valor: 'ativo', rotulo: 'Ativos', chave: 'ativos' },
	{ valor: 'inativo', rotulo: 'Inativos', chave: 'inativos' },
];
const PROIBIDOS_BUSCA = /[^\p{L}\p{N} .@_+-]/gu;
const PROIBIDOS_TEXTO = /[<>{}[\]`\\$=|^~]/g;
const PROIBIDOS_CONTATO = /[^\p{L} .'-]/gu;

const VAZIO = {
	nome: '',
	cnpj: '',
	contato: '',
	email: '',
	telefone: '',
	fornece: '',
	observacoes: '',
};

function formatarCnpj(cnpj) {
	const d = String(cnpj || '').replace(/\D/g, '');
	if (d.length !== 14) return d || '—';
	return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

function FormFornecedor({ inicial, onSalvo, onFechar }) {
	const [campos, setCampos] = useState(
		inicial
			? Object.fromEntries(
					Object.keys(VAZIO).map((chave) => [chave, inicial[chave] || '']),
				)
			: VAZIO,
	);
	const [erro, setErro] = useState('');
	const [enviando, setEnviando] = useState(false);

	const alterar = (campo, valor) =>
		setCampos((c) => ({ ...c, [campo]: valor }));

	async function salvar(e) {
		e.preventDefault();
		if (enviando) return;
		if (campos.nome.trim().length < 2) {
			setErro('Informe o nome do fornecedor.');
			return;
		}

		const corpo = Object.fromEntries(
			Object.entries(campos).map(([chave, valor]) => [
				chave,
				valor.trim() ? valor.trim() : null,
			]),
		);

		setEnviando(true);
		setErro('');
		try {
			if (inicial) await api.put(`/admin/fornecedores/${inicial.id}`, corpo);
			else await api.post('/admin/fornecedores', corpo);
			onSalvo(inicial ? 'Fornecedor salvo.' : 'Fornecedor cadastrado.');
		} catch (falha) {
			setErro(mensagemErro(falha));
		} finally {
			setEnviando(false);
		}
	}

	return (
		<ModalAdmin
			titulo={inicial ? 'Editar fornecedor' : 'Novo fornecedor'}
			onFechar={onFechar}
		>
			<form className="am__form" onSubmit={salvar} noValidate>
				{erro && (
					<p className="am__erro" role="alert">
						{erro}
					</p>
				)}

				<label className="ap__campo">
					Nome
					<input
						type="text"
						value={campos.nome}
						maxLength={120}
						onChange={(e) =>
							alterar(
								'nome',
								e.target.value.replace(PROIBIDOS_TEXTO, '').slice(0, 120),
							)
						}
					/>
				</label>

				<div className="am__linha">
					<label className="ap__campo">
						CNPJ
						<input
							type="text"
							inputMode="numeric"
							placeholder="Somente números"
							value={campos.cnpj}
							maxLength={14}
							onChange={(e) =>
								alterar('cnpj', e.target.value.replace(/\D/g, '').slice(0, 14))
							}
						/>
					</label>
					<label className="ap__campo">
						Pessoa de contato
						<input
							type="text"
							value={campos.contato}
							maxLength={100}
							onChange={(e) =>
								alterar(
									'contato',
									e.target.value.replace(PROIBIDOS_CONTATO, '').slice(0, 100),
								)
							}
						/>
					</label>
				</div>

				<div className="am__linha">
					<label className="ap__campo">
						E-mail
						<input
							type="email"
							value={campos.email}
							maxLength={150}
							onChange={(e) =>
								alterar(
									'email',
									e.target.value.replace(/\s/g, '').slice(0, 150),
								)
							}
						/>
					</label>
					<label className="ap__campo">
						Telefone
						<input
							type="tel"
							inputMode="numeric"
							placeholder="DDD + número"
							value={campos.telefone}
							maxLength={11}
							onChange={(e) =>
								alterar(
									'telefone',
									e.target.value.replace(/\D/g, '').slice(0, 11),
								)
							}
						/>
					</label>
				</div>

				<label className="ap__campo">
					O que fornece
					<input
						type="text"
						placeholder="Ex.: tecidos, etiquetas, embalagens"
						value={campos.fornece}
						maxLength={150}
						onChange={(e) =>
							alterar(
								'fornece',
								e.target.value.replace(PROIBIDOS_TEXTO, '').slice(0, 150),
							)
						}
					/>
				</label>

				<label className="ap__campo">
					Observações
					<textarea
						rows={3}
						value={campos.observacoes}
						maxLength={1000}
						onChange={(e) =>
							alterar(
								'observacoes',
								e.target.value.replace(PROIBIDOS_TEXTO, '').slice(0, 1000),
							)
						}
					/>
				</label>

				<div className="am__acoes">
					<button
						type="button"
						className="ap__botao ap__botao--secundario"
						onClick={onFechar}
					>
						Cancelar
					</button>
					<button type="submit" className="ap__botao" disabled={enviando}>
						{enviando ? 'Salvando...' : 'Salvar'}
					</button>
				</div>
			</form>
		</ModalAdmin>
	);
}

export default function Fornecedores() {
	const { pode } = useAuth();
	const podeEditar = pode('fornecedores.editar');
	const podeExcluir = pode('excluir');

	const [params, setParams] = useSearchParams();
	const [dados, setDados] = useState(null);
	const [carregando, setCarregando] = useState(true);
	const [erro, setErro] = useState('');
	const [aviso, setAviso] = useState(null);
	const [busca, setBusca] = useState('');
	const [editando, setEditando] = useState(null);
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
		setCarregando(true);
		setErro('');
		api
			.get('/admin/fornecedores', { params: consulta, signal: controle.signal })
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

	async function alternarAtivo(fornecedor) {
		setAviso(null);
		try {
			await api.patch(`/admin/fornecedores/${fornecedor.id}/status`, {
				ativo: !fornecedor.ativo,
			});
			setAviso({
				tipo: 'sucesso',
				texto: fornecedor.ativo
					? 'Fornecedor desativado.'
					: 'Fornecedor ativado.',
			});
			setVersao((v) => v + 1);
		} catch (e) {
			setAviso({ tipo: 'erro', texto: mensagemErro(e) });
		}
	}

	async function excluir(fornecedor) {
		if (!window.confirm(`Excluir o fornecedor "${fornecedor.nome}"?`)) return;
		setAviso(null);
		try {
			await api.delete(`/admin/fornecedores/${fornecedor.id}`);
			setAviso({ tipo: 'sucesso', texto: 'Fornecedor excluído.' });
			setVersao((v) => v + 1);
		} catch (e) {
			setAviso({ tipo: 'erro', texto: mensagemErro(e) });
		}
	}

	function aoSalvar(texto) {
		setEditando(null);
		setAviso({ tipo: 'sucesso', texto });
		setVersao((v) => v + 1);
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
		conteudo = <p className="ap__aviso">Carregando fornecedores...</p>;
	} else if (dados.fornecedores.length === 0) {
		conteudo = <p className="ap__aviso">Nenhum fornecedor encontrado.</p>;
	} else {
		conteudo = (
			<div className="ap__tabela-wrap">
				<table className={`ap__tabela${carregando ? ' carregando' : ''}`}>
					<thead>
						<tr>
							<th scope="col">Fornecedor</th>
							<th scope="col">CNPJ</th>
							<th scope="col">Contato</th>
							<th scope="col">Fornece</th>
							<th scope="col">Status</th>
							{podeEditar && (
								<th scope="col" className="ap__direita">
									Ações
								</th>
							)}
						</tr>
					</thead>
					<tbody>
						{dados.fornecedores.map((f) => (
							<tr key={f.id}>
								<td>
									<strong>{f.nome}</strong>
								</td>
								<td>{formatarCnpj(f.cnpj)}</td>
								<td>
									<span className="ap__cliente">
										{f.contato || '—'}
										{(f.email || f.telefone) && (
											<small>
												{[f.email, f.telefone && formatarTelefone(f.telefone)]
													.filter(Boolean)
													.join(' · ')}
											</small>
										)}
									</span>
								</td>
								<td className="ap__suave">{f.fornece || '—'}</td>
								<td>
									<span
										className={`ap__status${f.ativo ? ' ap__status--entregue' : ''}`}
									>
										{f.ativo ? 'Ativo' : 'Inativo'}
									</span>
								</td>
								{podeEditar && (
									<td className="ap__direita">
										<span className="apr__acoes-linha">
											<button
												type="button"
												className="ap__botao ap__botao--secundario"
												onClick={() => setEditando(f)}
											>
												Editar
											</button>
											<button
												type="button"
												className="ap__botao ap__botao--secundario"
												onClick={() => alternarAtivo(f)}
											>
												{f.ativo ? 'Desativar' : 'Ativar'}
											</button>
											{podeExcluir && (
												<button
													type="button"
													className="ap__botao ap__botao--perigo"
													onClick={() => excluir(f)}
												>
													Excluir
												</button>
											)}
										</span>
									</td>
								)}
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
					<h1 className="admin-pagina__titulo">Fornecedores</h1>
					<p className="admin-pagina__subtitulo">
						Controle interno dos fornecedores da Void.
					</p>
				</div>
				{podeEditar && (
					<button
						type="button"
						className="ap__botao"
						onClick={() => setEditando('novo')}
					>
						Novo fornecedor
					</button>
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
							placeholder="Nome, o que fornece ou CNPJ"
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
							{paginacao.total} fornecedores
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

			{editando && (
				<FormFornecedor
					inicial={editando === 'novo' ? null : editando}
					onSalvo={aoSalvar}
					onFechar={() => setEditando(null)}
				/>
			)}
		</div>
	);
}
