import '../../styles/admin-pedidos.css';
import '../../styles/admin-produtos.css';
import '../../styles/admin-gestao.css';
import { useEffect, useState } from 'react';
import api, { mensagemErro } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import ModalAdmin from '../../components/admin/ModalAdmin';
import { enviarImagem } from '../../utils/enviarImagem';

const PROIBIDOS_NOME = /[^\p{L}\p{N} -]/gu;
const PROIBIDOS_TEXTO = /[<>{}[\]`\\$=|^~]/g;

function Retorno({ aviso }) {
	if (!aviso) return null;
	return (
		<p
			className={`ap__retorno ap__retorno--${aviso.tipo}`}
			role={aviso.tipo === 'erro' ? 'alert' : 'status'}
		>
			{aviso.texto}
		</p>
	);
}

function FormColecao({ inicial, onSalvo, onFechar }) {
	const [campos, setCampos] = useState({
		nome: inicial ? inicial.nome : '',
		descricao: inicial && inicial.descricao ? inicial.descricao : '',
		capa: inicial && inicial.capa ? inicial.capa : '',
		ordem: inicial ? String(inicial.ordem) : '0',
		ativa: inicial ? inicial.ativa : true,
		destaque: inicial ? inicial.destaque : false,
	});
	const [erro, setErro] = useState('');
	const [enviando, setEnviando] = useState(false);
	const [enviandoCapa, setEnviandoCapa] = useState(false);

	const alterar = (campo, valor) =>
		setCampos((c) => ({ ...c, [campo]: valor }));

	async function escolherCapa(e) {
		const arquivo = e.target.files && e.target.files[0];
		e.target.value = '';
		if (!arquivo) return;
		setEnviandoCapa(true);
		setErro('');
		try {
			alterar('capa', await enviarImagem(arquivo, 'colecoes'));
		} catch (falha) {
			setErro(falha.message);
		} finally {
			setEnviandoCapa(false);
		}
	}

	async function salvar(e) {
		e.preventDefault();
		if (enviando || enviandoCapa) return;

		const corpo = {
			nome: campos.nome.trim(),
			descricao: campos.descricao.trim() || null,
			capa: campos.capa || null,
			ordem: Number(campos.ordem) || 0,
			ativa: campos.ativa,
			destaque: campos.destaque,
		};

		if (corpo.nome.length < 2) {
			setErro('Informe o nome da coleção.');
			return;
		}

		setEnviando(true);
		setErro('');
		try {
			if (inicial) await api.put(`/admin/colecoes/${inicial.id}`, corpo);
			else await api.post('/admin/colecoes', corpo);
			onSalvo(inicial ? 'Coleção salva.' : 'Coleção criada.');
		} catch (falha) {
			setErro(mensagemErro(falha));
		} finally {
			setEnviando(false);
		}
	}

	return (
		<ModalAdmin
			titulo={inicial ? 'Editar coleção' : 'Nova coleção'}
			onFechar={onFechar}
		>
			<form className="am__form" onSubmit={salvar} noValidate>
				{erro && (
					<p className="am__erro" role="alert">
						{erro}
					</p>
				)}

				<div className="ag__upload">
					<div className="ag__previa">
						{campos.capa ? (
							<img src={campos.capa} alt="Capa da coleção" />
						) : (
							<span>Sem capa</span>
						)}
					</div>
					<div>
						<label className="ap__botao ap__botao--secundario apr__botao-link">
							{enviandoCapa
								? 'Enviando...'
								: campos.capa
									? 'Trocar capa'
									: 'Enviar capa'}
							<input
								type="file"
								accept="image/jpeg,image/png,image/webp"
								className="ap__oculto"
								disabled={enviandoCapa}
								onChange={escolherCapa}
							/>
						</label>
						{campos.capa && (
							<button
								type="button"
								className="ap__limpar"
								onClick={() => alterar('capa', '')}
							>
								Remover capa
							</button>
						)}
						<p className="ap__nota">Quadrada, JPG, PNG ou WEBP, até 2 MB.</p>
					</div>
				</div>

				<label className="ap__campo">
					Nome
					<input
						type="text"
						value={campos.nome}
						maxLength={60}
						onChange={(e) =>
							alterar(
								'nome',
								e.target.value.replace(PROIBIDOS_NOME, '').slice(0, 60),
							)
						}
					/>
				</label>

				<label className="ap__campo">
					Descrição
					<textarea
						rows={3}
						value={campos.descricao}
						maxLength={255}
						onChange={(e) =>
							alterar(
								'descricao',
								e.target.value.replace(PROIBIDOS_TEXTO, '').slice(0, 255),
							)
						}
					/>
				</label>

				<label className="ap__campo">
					Ordem na Home (menor aparece primeiro)
					<input
						type="number"
						min={0}
						max={999}
						value={campos.ordem}
						onChange={(e) =>
							alterar('ordem', e.target.value.replace(/\D/g, '').slice(0, 3))
						}
					/>
				</label>

				<label className="am__check">
					<input
						type="checkbox"
						checked={campos.ativa}
						onChange={(e) => alterar('ativa', e.target.checked)}
					/>
					Coleção ativa (aparece na loja)
				</label>
				<label className="am__check">
					<input
						type="checkbox"
						checked={campos.destaque}
						onChange={(e) => alterar('destaque', e.target.checked)}
					/>
					Mostrar na seção de coleções da Home
				</label>

				<div className="am__acoes">
					<button
						type="button"
						className="ap__botao ap__botao--secundario"
						onClick={onFechar}
					>
						Cancelar
					</button>
					<button
						type="submit"
						className="ap__botao"
						disabled={enviando || enviandoCapa}
					>
						{enviando ? 'Salvando...' : 'Salvar'}
					</button>
				</div>
			</form>
		</ModalAdmin>
	);
}

function FormCategoria({ inicial, onSalvo, onFechar }) {
	const [nome, setNome] = useState(inicial ? inicial.nome : '');
	const [descricao, setDescricao] = useState(
		inicial && inicial.descricao ? inicial.descricao : '',
	);
	const [erro, setErro] = useState('');
	const [enviando, setEnviando] = useState(false);

	async function salvar(e) {
		e.preventDefault();
		if (enviando) return;
		if (nome.trim().length < 2) {
			setErro('Informe o nome da categoria.');
			return;
		}

		setEnviando(true);
		setErro('');
		const corpo = { nome: nome.trim(), descricao: descricao.trim() || null };
		try {
			if (inicial) await api.put(`/admin/categorias/${inicial.id}`, corpo);
			else await api.post('/admin/categorias', corpo);
			onSalvo(inicial ? 'Categoria salva.' : 'Categoria criada.');
		} catch (falha) {
			setErro(mensagemErro(falha));
		} finally {
			setEnviando(false);
		}
	}

	return (
		<ModalAdmin
			titulo={inicial ? 'Editar categoria' : 'Nova categoria'}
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
						value={nome}
						maxLength={60}
						onChange={(e) =>
							setNome(e.target.value.replace(PROIBIDOS_NOME, '').slice(0, 60))
						}
					/>
				</label>
				<label className="ap__campo">
					Descrição
					<textarea
						rows={3}
						value={descricao}
						maxLength={255}
						onChange={(e) =>
							setDescricao(
								e.target.value.replace(PROIBIDOS_TEXTO, '').slice(0, 255),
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

function AbaColecoes({ podeExcluir }) {
	const [colecoes, setColecoes] = useState(null);
	const [erro, setErro] = useState('');
	const [aviso, setAviso] = useState(null);
	const [editando, setEditando] = useState(null);
	const [versao, setVersao] = useState(0);

	useEffect(() => {
		const controle = new AbortController();
		api
			.get('/admin/colecoes', { signal: controle.signal })
			.then(({ data }) => setColecoes(data))
			.catch((e) => {
				if (!controle.signal.aborted) setErro(mensagemErro(e));
			});
		return () => controle.abort();
	}, [versao]);

	async function excluir(colecao) {
		if (!window.confirm(`Excluir a coleção "${colecao.nome}"?`)) return;
		setAviso(null);
		try {
			await api.delete(`/admin/colecoes/${colecao.id}`);
			setAviso({ tipo: 'sucesso', texto: 'Coleção excluída.' });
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

	return (
		<>
			<div className="ap__cabecalho">
				<button
					type="button"
					className="ap__botao"
					onClick={() => setEditando('nova')}
				>
					Nova coleção
				</button>
			</div>
			<Retorno aviso={aviso} />

			{erro && (
				<p className="ap__aviso ap__aviso--erro" role="alert">
					{erro}
				</p>
			)}
			{!erro && !colecoes && (
				<p className="ap__aviso">Carregando coleções...</p>
			)}
			{colecoes && colecoes.length === 0 && (
				<p className="ap__aviso">Nenhuma coleção cadastrada.</p>
			)}

			{colecoes && colecoes.length > 0 && (
				<ul className="ag__colecoes">
					{colecoes.map((c) => (
						<li key={c.id} className="ap__cartao ag__colecao">
							<div className="ag__capa">
								{c.capa ? (
									<img src={c.capa} alt="" loading="lazy" />
								) : (
									<span>Sem capa</span>
								)}
								<span className="ag__selos">
									{!c.ativa && <span className="ap__status">Inativa</span>}
									{c.destaque && (
										<span className="ap__status ap__status--entregue">
											Na Home
										</span>
									)}
								</span>
							</div>
							<div className="ag__colecao-corpo">
								<strong>{c.nome}</strong>
								{c.descricao && <p>{c.descricao}</p>}
								<small>
									{c.produtos} {c.produtos === 1 ? 'produto' : 'produtos'} ·
									ordem {c.ordem}
								</small>
								<div className="ag__colecao-acoes">
									<button
										type="button"
										className="ap__botao ap__botao--secundario"
										onClick={() => setEditando(c)}
									>
										Editar
									</button>
									{podeExcluir && (
										<button
											type="button"
											className="ap__botao ap__botao--perigo"
											onClick={() => excluir(c)}
										>
											Excluir
										</button>
									)}
								</div>
							</div>
						</li>
					))}
				</ul>
			)}

			{editando && (
				<FormColecao
					inicial={editando === 'nova' ? null : editando}
					onSalvo={aoSalvar}
					onFechar={() => setEditando(null)}
				/>
			)}
		</>
	);
}

function AbaCategorias({ podeExcluir }) {
	const [categorias, setCategorias] = useState(null);
	const [erro, setErro] = useState('');
	const [aviso, setAviso] = useState(null);
	const [editando, setEditando] = useState(null);
	const [versao, setVersao] = useState(0);

	useEffect(() => {
		const controle = new AbortController();
		api
			.get('/admin/categorias', { signal: controle.signal })
			.then(({ data }) => setCategorias(data))
			.catch((e) => {
				if (!controle.signal.aborted) setErro(mensagemErro(e));
			});
		return () => controle.abort();
	}, [versao]);

	async function excluir(categoria) {
		if (!window.confirm(`Excluir a categoria "${categoria.nome}"?`)) return;
		setAviso(null);
		try {
			await api.delete(`/admin/categorias/${categoria.id}`);
			setAviso({ tipo: 'sucesso', texto: 'Categoria excluída.' });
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

	return (
		<>
			<div className="ap__cabecalho">
				<button
					type="button"
					className="ap__botao"
					onClick={() => setEditando('nova')}
				>
					Nova categoria
				</button>
			</div>
			<Retorno aviso={aviso} />

			<div className="ap__cartao">
				{erro && (
					<p className="ap__aviso ap__aviso--erro" role="alert">
						{erro}
					</p>
				)}
				{!erro && !categorias && (
					<p className="ap__aviso">Carregando categorias...</p>
				)}
				{categorias && (
					<div className="ap__tabela-wrap">
						<table className="ap__tabela">
							<thead>
								<tr>
									<th scope="col">Categoria</th>
									<th scope="col">Descrição</th>
									<th scope="col">Produtos</th>
									<th scope="col" className="ap__direita">
										Ações
									</th>
								</tr>
							</thead>
							<tbody>
								{categorias.map((c) => (
									<tr key={c.id}>
										<td>
											<strong>{c.nome}</strong>
										</td>
										<td className="ap__suave">{c.descricao || '—'}</td>
										<td>{c.produtos}</td>
										<td className="ap__direita">
											<span className="apr__acoes-linha">
												<button
													type="button"
													className="ap__botao ap__botao--secundario"
													onClick={() => setEditando(c)}
												>
													Editar
												</button>
												{podeExcluir && (
													<button
														type="button"
														className="ap__botao ap__botao--perigo"
														onClick={() => excluir(c)}
													>
														Excluir
													</button>
												)}
											</span>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</div>

			{editando && (
				<FormCategoria
					inicial={editando === 'nova' ? null : editando}
					onSalvo={aoSalvar}
					onFechar={() => setEditando(null)}
				/>
			)}
		</>
	);
}

export default function Colecoes() {
	const { pode } = useAuth();
	const [aba, setAba] = useState('colecoes');
	const podeExcluir = pode('excluir');

	return (
		<div className="ap">
			<header className="admin-pagina__topo">
				<div>
					<h1 className="admin-pagina__titulo">Coleções</h1>
					<p className="admin-pagina__subtitulo">
						Organize as coleções e categorias da loja.
					</p>
				</div>
			</header>

			<div
				className="ap__abas ag__abas-pagina"
				role="tablist"
				aria-label="Catálogo"
			>
				<button
					type="button"
					role="tab"
					aria-selected={aba === 'colecoes'}
					className={`ap__aba${aba === 'colecoes' ? ' ativa' : ''}`}
					onClick={() => setAba('colecoes')}
				>
					Coleções
				</button>
				<button
					type="button"
					role="tab"
					aria-selected={aba === 'categorias'}
					className={`ap__aba${aba === 'categorias' ? ' ativa' : ''}`}
					onClick={() => setAba('categorias')}
				>
					Categorias
				</button>
			</div>

			{aba === 'colecoes' ? (
				<AbaColecoes podeExcluir={podeExcluir} />
			) : (
				<AbaCategorias podeExcluir={podeExcluir} />
			)}
		</div>
	);
}
