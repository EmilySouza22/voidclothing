import '../../styles/admin-pedidos.css';
import '../../styles/admin-produtos.css';
import '../../styles/admin-gestao.css';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { mensagemErro } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import ModalAdmin from '../../components/admin/ModalAdmin';
import { CARGOS } from '../../components/admin/AdminLayout';
import { dataBR } from '../../constants/pedidos';

const CHAVES = ['busca', 'cargo', 'status', 'pagina'];
const CARGOS_EDITAVEIS = ['financeiro', 'estoque', 'vendas', 'marketing'];
const ACESSOS = {
	direcao: ['Acesso total'],
	financeiro: ['Financeiro', 'Preços', 'Pedidos', 'Fornecedores'],
	estoque: ['Estoque', 'Produtos', 'Envios', 'Fornecedores'],
	vendas: ['Pedidos', 'Clientes'],
	marketing: ['Produtos', 'Coleções'],
};
const ABAS = [
	{ valor: '', rotulo: 'Todos', chave: 'total' },
	{ valor: 'ativo', rotulo: 'Ativos', chave: 'ativos' },
	{ valor: 'inativo', rotulo: 'Inativos', chave: 'inativos' },
];
const PROIBIDOS_BUSCA = /[^\p{L}\p{N} .@_+-]/gu;
const PROIBIDOS_NOME = /[^\p{L} .-]/gu;

function FormMembro({ inicial, onSalvo, onFechar }) {
	const [campos, setCampos] = useState({
		nome: inicial ? inicial.nome : '',
		email: inicial ? inicial.email : '',
		telefone: inicial && inicial.telefone ? inicial.telefone : '',
		cargo: inicial ? inicial.cargo : 'vendas',
	});
	const [erro, setErro] = useState('');
	const [enviando, setEnviando] = useState(false);

	const alterar = (campo, valor) =>
		setCampos((c) => ({ ...c, [campo]: valor }));

	async function salvar(e) {
		e.preventDefault();
		if (enviando) return;
		if (campos.nome.trim().length < 3) {
			setErro('Informe o nome completo.');
			return;
		}

		setEnviando(true);
		setErro('');
		const corpo = {
			nome: campos.nome.trim(),
			telefone: campos.telefone || null,
			cargo: campos.cargo,
		};

		try {
			if (inicial) {
				await api.put(`/admin/equipe/${inicial.id}`, corpo);
				onSalvo({ texto: 'Membro salvo.' });
			} else {
				const { data } = await api.post('/admin/equipe', {
					...corpo,
					email: campos.email.trim().toLowerCase(),
				});
				onSalvo({
					texto: 'Membro cadastrado.',
					senha: data.senhaTemporaria,
					nome: corpo.nome,
				});
			}
		} catch (falha) {
			setErro(mensagemErro(falha));
		} finally {
			setEnviando(false);
		}
	}

	return (
		<ModalAdmin
			titulo={inicial ? 'Editar membro' : 'Novo membro'}
			onFechar={onFechar}
		>
			<form className="am__form" onSubmit={salvar} noValidate>
				{erro && (
					<p className="am__erro" role="alert">
						{erro}
					</p>
				)}

				<label className="ap__campo">
					Nome completo
					<input
						type="text"
						value={campos.nome}
						maxLength={100}
						onChange={(e) =>
							alterar(
								'nome',
								e.target.value.replace(PROIBIDOS_NOME, '').slice(0, 100),
							)
						}
					/>
				</label>

				{!inicial && (
					<label className="ap__campo">
						E-mail de acesso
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
				)}

				<div className="am__linha">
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
					<label className="ap__campo">
						Cargo
						<select
							value={campos.cargo}
							onChange={(e) => alterar('cargo', e.target.value)}
						>
							{CARGOS_EDITAVEIS.map((c) => (
								<option key={c} value={c}>
									{CARGOS[c]}
								</option>
							))}
						</select>
					</label>
				</div>

				<p className="apr__nota">
					Acesso deste cargo: {ACESSOS[campos.cargo].join(', ')}.
				</p>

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

function ModalSenha({ nome, senha, onFechar }) {
	const [copiado, setCopiado] = useState(false);

	async function copiar() {
		try {
			await navigator.clipboard.writeText(senha);
			setCopiado(true);
		} catch {
			setCopiado(false);
		}
	}

	return (
		<ModalAdmin titulo="Senha temporária" onFechar={onFechar}>
			<p className="apr__nota">
				Passe esta senha para <strong>{nome}</strong> de forma segura. Ela{' '}
				<strong>não será mostrada de novo</strong>. Peça para a pessoa trocar a
				senha no primeiro acesso, em Minha conta &gt; Editar perfil.
			</p>
			<code className="ag__senha">{senha}</code>
			<div className="am__acoes">
				<button
					type="button"
					className="ap__botao ap__botao--secundario"
					onClick={copiar}
				>
					{copiado ? 'Copiada!' : 'Copiar senha'}
				</button>
				<button type="button" className="ap__botao" onClick={onFechar}>
					Concluir
				</button>
			</div>
		</ModalAdmin>
	);
}

export default function Equipe() {
	const { usuario } = useAuth();
	const [params, setParams] = useSearchParams();
	const [dados, setDados] = useState(null);
	const [carregando, setCarregando] = useState(true);
	const [erro, setErro] = useState('');
	const [aviso, setAviso] = useState(null);
	const [busca, setBusca] = useState('');
	const [editando, setEditando] = useState(null);
	const [senhaGerada, setSenhaGerada] = useState(null);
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
			.get('/admin/equipe', { params: consulta, signal: controle.signal })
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

	function aoSalvar(resultado) {
		setEditando(null);
		setAviso({ tipo: 'sucesso', texto: resultado.texto });
		if (resultado.senha)
			setSenhaGerada({ nome: resultado.nome, senha: resultado.senha });
		setVersao((v) => v + 1);
	}

	async function alternarAtivo(membro) {
		if (
			membro.ativo &&
			!window.confirm(
				`Desativar ${membro.nome}? A pessoa perde o acesso na hora.`,
			)
		)
			return;
		setAviso(null);
		try {
			await api.patch(`/admin/equipe/${membro.id}/status`, {
				ativo: !membro.ativo,
			});
			setAviso({
				tipo: 'sucesso',
				texto: membro.ativo ? 'Membro desativado.' : 'Membro ativado.',
			});
			setVersao((v) => v + 1);
		} catch (e) {
			setAviso({ tipo: 'erro', texto: mensagemErro(e) });
		}
	}

	async function redefinirSenha(membro) {
		if (
			!window.confirm(
				`Gerar uma nova senha para ${membro.nome}? A senha atual deixa de funcionar.`,
			)
		)
			return;
		setAviso(null);
		try {
			const { data } = await api.post(`/admin/equipe/${membro.id}/senha`);
			setSenhaGerada({ nome: membro.nome, senha: data.senhaTemporaria });
		} catch (e) {
			setAviso({ tipo: 'erro', texto: mensagemErro(e) });
		}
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
		conteudo = <p className="ap__aviso">Carregando equipe...</p>;
	} else if (dados.membros.length === 0) {
		conteudo = <p className="ap__aviso">Nenhum membro encontrado.</p>;
	} else {
		conteudo = (
			<div className="ap__tabela-wrap">
				<table className={`ap__tabela${carregando ? ' carregando' : ''}`}>
					<thead>
						<tr>
							<th scope="col">Membro</th>
							<th scope="col">Cargo</th>
							<th scope="col">Acesso</th>
							<th scope="col">Última atividade</th>
							<th scope="col">Status</th>
							<th scope="col" className="ap__direita">
								Ações
							</th>
						</tr>
					</thead>
					<tbody>
						{dados.membros.map((m) => {
							const ehVoce = usuario && m.id === usuario.id;
							const protegido = ehVoce || m.cargo === 'direcao';
							return (
								<tr key={m.id}>
									<td>
										<span className="ap__cliente">
											<strong>
												{m.nome}
												{ehVoce && ' (você)'}
											</strong>
											<small>{m.email}</small>
										</span>
									</td>
									<td>{CARGOS[m.cargo] || '—'}</td>
									<td>
										<span className="ag__acessos">
											{(ACESSOS[m.cargo] || []).map((a) => (
												<span key={a}>{a}</span>
											))}
										</span>
									</td>
									<td className="ap__suave">
										{m.ultimaAtividade ? dataBR(m.ultimaAtividade) : '—'}
									</td>
									<td>
										<span
											className={`ap__status${m.ativo ? ' ap__status--entregue' : ''}`}
										>
											{m.ativo ? 'Ativo' : 'Inativo'}
										</span>
									</td>
									<td className="ap__direita">
										{protegido ? (
											<span className="ap__suave">—</span>
										) : (
											<span className="apr__acoes-linha">
												<button
													type="button"
													className="ap__botao ap__botao--secundario"
													onClick={() => setEditando(m)}
												>
													Editar
												</button>
												<button
													type="button"
													className="ap__botao ap__botao--secundario"
													onClick={() => redefinirSenha(m)}
												>
													Nova senha
												</button>
												<button
													type="button"
													className={`ap__botao ${m.ativo ? 'ap__botao--perigo' : 'ap__botao--secundario'}`}
													onClick={() => alternarAtivo(m)}
												>
													{m.ativo ? 'Desativar' : 'Ativar'}
												</button>
											</span>
										)}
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
					<h1 className="admin-pagina__titulo">Equipe</h1>
					<p className="admin-pagina__subtitulo">
						Contas da equipe, cargos e acessos ao painel.
					</p>
				</div>
				<button
					type="button"
					className="ap__botao"
					onClick={() => setEditando('novo')}
				>
					Novo membro
				</button>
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
							placeholder="Nome ou e-mail"
							onChange={(e) =>
								setBusca(
									e.target.value.replace(PROIBIDOS_BUSCA, '').slice(0, 60),
								)
							}
						/>
					</label>
					<label className="ap__campo">
						Cargo
						<select
							value={consulta.cargo || ''}
							onChange={(e) => alterar({ cargo: e.target.value })}
						>
							<option value="">Todos</option>
							{Object.entries(CARGOS).map(([valor, rotulo]) => (
								<option key={valor} value={valor}>
									{rotulo}
								</option>
							))}
						</select>
					</label>
					<button type="submit" className="ap__botao">
						Buscar
					</button>
				</form>

				{conteudo}

				{paginacao && paginacao.totalPaginas > 1 && !erro && (
					<nav className="ap__paginas" aria-label="Paginação">
						<span>
							Página {paginacao.pagina} de {paginacao.totalPaginas} ·{' '}
							{paginacao.total} membros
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
				<FormMembro
					inicial={editando === 'novo' ? null : editando}
					onSalvo={aoSalvar}
					onFechar={() => setEditando(null)}
				/>
			)}

			{senhaGerada && (
				<ModalSenha
					nome={senhaGerada.nome}
					senha={senhaGerada.senha}
					onFechar={() => setSenhaGerada(null)}
				/>
			)}
		</div>
	);
}
