import '../../styles/admin-pedidos.css';
import '../../styles/admin-produtos.css';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api, { mensagemErro } from '../../api/api';
import { useAuth } from '../../context/AuthContext';

const GENEROS = [
	['unissex', 'Unissex'],
	['masculino', 'Masculino'],
	['feminino', 'Feminino'],
];
const TIPOS_IMAGEM = ['image/jpeg', 'image/png', 'image/webp'];
const TAMANHO_MAXIMO = 2 * 1024 * 1024;
const PROIBIDOS_NOME = /[^\p{L}\p{N} .-]/gu;
const PROIBIDOS_DESCRICAO = /[<>{}[\]`\\$=|^~]/g;
const PROIBIDOS_COR = /[^\p{L} -]/gu;
const PROIBIDOS_TAMANHO = /[^\p{L}\p{N}]/gu;
const HEX_VALIDO = /^#[0-9a-f]{6}$/i;

const VAZIO = {
	nome: '',
	descricao: '',
	categoriaId: '',
	colecaoId: '',
	genero: 'unissex',
	imagem: '',
	preco: '',
	precoPromocional: '',
};

let contador = 0;
const novaVariacao = () => ({
	chave: `nova-${++contador}`,
	id: null,
	tamanho: '',
	cor: '',
	corHex: '#111111',
	estoque: 0,
	vendida: false,
});

const precoParaTexto = (valor) =>
	valor > 0 ? valor.toFixed(2).replace('.', ',') : '';

function limparPreco(valor) {
	const soDigitosEVirgula = valor.replace(/[^\d,]/g, '');
	const umaVirgula = soDigitosEVirgula.replace(/,(?=.*,)/g, '');
	return umaVirgula.replace(/,(\d{0,2}).*/, ',$1').slice(0, 9);
}

function textoParaPreco(texto) {
	if (!texto) return null;
	const numero = Number(texto.replace(',', '.'));
	return Number.isFinite(numero) && numero > 0
		? Math.round(numero * 100) / 100
		: null;
}

export default function ProdutoForm() {
	const { id } = useParams();
	const novo = id === undefined;
	const idValido = novo || /^\d{1,10}$/.test(id);
	const navigate = useNavigate();
	const location = useLocation();
	const { pode } = useAuth();

	const podeEditar = pode('produtos.editar');
	const podePrecos = pode('produtos.precos');
	const podeEstoque = pode('estoque.editar');
	const podeExcluir = pode('excluir');

	const [opcoes, setOpcoes] = useState({ categorias: [], colecoes: [] });
	const [campos, setCampos] = useState(VAZIO);
	const [variacoes, setVariacoes] = useState(() =>
		novo ? [novaVariacao()] : [],
	);
	const [ativo, setAtivo] = useState(false);
	const [carregando, setCarregando] = useState(!novo && idValido);
	const [erro, setErro] = useState(idValido ? '' : 'Produto não encontrado.');
	const [aviso, setAviso] = useState(
		location.state && location.state.criado
			? {
					tipo: 'sucesso',
					texto:
						'Produto criado. Ele fica inativo até ter preço e ser ativado.',
				}
			: null,
	);
	const [enviando, setEnviando] = useState(false);
	const [enviandoImagem, setEnviandoImagem] = useState(false);
	const [versao, setVersao] = useState(0);

	useEffect(() => {
		const controle = new AbortController();
		api
			.get('/admin/produtos/opcoes', { signal: controle.signal })
			.then(({ data }) => setOpcoes(data))
			.catch(() => {});
		return () => controle.abort();
	}, []);

	useEffect(() => {
		if (novo || !idValido) return undefined;

		const controle = new AbortController();
		api
			.get(`/admin/produtos/${id}`, { signal: controle.signal })
			.then(({ data }) => {
				setCampos({
					nome: data.nome,
					descricao: data.descricao,
					categoriaId: String(data.categoriaId),
					colecaoId: data.colecaoId ? String(data.colecaoId) : '',
					genero: data.genero,
					imagem: data.imagem || '',
					preco: precoParaTexto(data.preco),
					precoPromocional: data.precoPromocional
						? precoParaTexto(data.precoPromocional)
						: '',
				});
				setVariacoes(
					data.variacoes.map((v) => ({
						...v,
						chave: `v-${v.id}`,
						corHex: HEX_VALIDO.test(v.corHex || '') ? v.corHex : '#111111',
					})),
				);
				setAtivo(data.ativo);
			})
			.catch((e) => {
				if (controle.signal.aborted) return;
				setErro(
					e.response && e.response.status === 404
						? 'Produto não encontrado.'
						: mensagemErro(e),
				);
			})
			.finally(() => {
				if (!controle.signal.aborted) setCarregando(false);
			});

		return () => controle.abort();
	}, [id, novo, idValido, versao]);

	function alterar(campo, valor) {
		setCampos((c) => ({ ...c, [campo]: valor }));
	}

	function alterarVariacao(chave, campo, valor) {
		setVariacoes((lista) =>
			lista.map((v) => (v.chave === chave ? { ...v, [campo]: valor } : v)),
		);
	}

	async function escolherImagem(e) {
		const arquivo = e.target.files && e.target.files[0];
		e.target.value = '';
		if (!arquivo) return;

		if (!TIPOS_IMAGEM.includes(arquivo.type)) {
			setAviso({ tipo: 'erro', texto: 'Envie uma imagem JPG, PNG ou WEBP.' });
			return;
		}
		if (arquivo.size > TAMANHO_MAXIMO) {
			setAviso({ tipo: 'erro', texto: 'A imagem deve ter no máximo 2 MB.' });
			return;
		}

		const dados = new FormData();
		dados.append('pasta', 'produtos');
		dados.append('imagem', arquivo);

		setEnviandoImagem(true);
		setAviso(null);
		try {
			const { data } = await api.post('/admin/uploads', dados);
			alterar('imagem', data.url);
		} catch (erroEnvio) {
			setAviso({ tipo: 'erro', texto: mensagemErro(erroEnvio) });
		} finally {
			setEnviandoImagem(false);
		}
	}

	async function salvar(e) {
		e.preventDefault();
		if (enviando || enviandoImagem) return;

		const corpo = {};

		if (podeEditar) {
			if (!campos.categoriaId) {
				setAviso({ tipo: 'erro', texto: 'Escolha uma categoria.' });
				return;
			}
			Object.assign(corpo, {
				nome: campos.nome.trim(),
				descricao: campos.descricao.trim(),
				categoriaId: Number(campos.categoriaId),
				colecaoId: campos.colecaoId ? Number(campos.colecaoId) : null,
				genero: campos.genero,
				imagem: campos.imagem || null,
			});
			corpo.variacoes = variacoes.map((v) => {
				const item = {
					tamanho: v.tamanho.trim(),
					cor: v.cor.trim(),
					corHex: v.corHex,
				};
				if (v.id) item.id = v.id;
				if (novo && podeEstoque) item.estoque = Number(v.estoque) || 0;
				return item;
			});
		}

		if (podePrecos && campos.preco) {
			const preco = textoParaPreco(campos.preco);
			const promocional = textoParaPreco(campos.precoPromocional);
			if (!preco) {
				setAviso({ tipo: 'erro', texto: 'Informe um preço válido.' });
				return;
			}
			if (campos.precoPromocional && (!promocional || promocional >= preco)) {
				setAviso({
					tipo: 'erro',
					texto: 'O preço promocional deve ser menor que o preço.',
				});
				return;
			}
			corpo.preco = preco;
			corpo.precoPromocional = promocional;
		}

		if (!Object.keys(corpo).length) return;

		setEnviando(true);
		setAviso(null);

		try {
			if (novo) {
				const { data } = await api.post('/admin/produtos', corpo);
				navigate(`/admin/produtos/${data.id}`, {
					replace: true,
					state: { criado: true },
				});
			} else {
				await api.put(`/admin/produtos/${id}`, corpo);
				setAviso({ tipo: 'sucesso', texto: 'Produto salvo.' });
				setVersao((v) => v + 1);
			}
		} catch (erroSalvar) {
			setAviso({ tipo: 'erro', texto: mensagemErro(erroSalvar) });
		} finally {
			setEnviando(false);
		}
	}

	async function alternarAtivo() {
		setAviso(null);
		try {
			await api.patch(`/admin/produtos/${id}/status`, { ativo: !ativo });
			setAviso({
				tipo: 'sucesso',
				texto: ativo ? 'Produto desativado.' : 'Produto ativado.',
			});
			setVersao((v) => v + 1);
		} catch (e) {
			setAviso({ tipo: 'erro', texto: mensagemErro(e) });
		}
	}

	async function excluir() {
		if (!window.confirm('Excluir este produto definitivamente?')) return;
		setAviso(null);
		try {
			await api.delete(`/admin/produtos/${id}`);
			navigate('/admin/produtos', { replace: true });
		} catch (e) {
			setAviso({ tipo: 'erro', texto: mensagemErro(e) });
		}
	}

	const voltar = (
		<Link to="/admin/produtos" className="ap__voltar">
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path d="M19 12H5" />
				<path d="M12 19l-7-7 7-7" />
			</svg>
			Voltar para produtos
		</Link>
	);

	if (carregando || erro) {
		return (
			<div className="ap">
				{voltar}
				<p
					className={`ap__aviso${erro ? ' ap__aviso--erro' : ''}`}
					role={erro ? 'alert' : undefined}
				>
					{erro || 'Carregando produto...'}
				</p>
			</div>
		);
	}

	const bloqueado = !podeEditar;

	return (
		<div className="ap">
			{voltar}

			<header className="admin-pagina__topo">
				<div>
					<div className="ap__cabecalho">
						<h1 className="admin-pagina__titulo">
							{novo ? 'Novo produto' : campos.nome || 'Produto'}
						</h1>
						{!novo && (
							<span
								className={`ap__status${ativo ? ' ap__status--entregue' : ''}`}
							>
								{ativo ? 'Ativo' : 'Inativo'}
							</span>
						)}
					</div>
					<p className="admin-pagina__subtitulo">
						{novo
							? 'Novos produtos começam inativos. Ative quando estiverem prontos para venda.'
							: 'Informações, preço e variações do produto.'}
					</p>
				</div>
				{!novo && (podeEditar || podeExcluir) && (
					<div className="apr__acoes-topo">
						{podeEditar && (
							<button
								type="button"
								className="ap__botao ap__botao--secundario"
								onClick={alternarAtivo}
							>
								{ativo ? 'Desativar' : 'Ativar'}
							</button>
						)}
						{podeExcluir && (
							<button
								type="button"
								className="ap__botao ap__botao--perigo"
								onClick={excluir}
							>
								Excluir
							</button>
						)}
					</div>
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

			<form className="apr__grade" onSubmit={salvar} noValidate>
				<div className="ap__coluna">
					<section className="ap__cartao ap__bloco" aria-labelledby="apr-info">
						<h2 id="apr-info">Informações</h2>
						{bloqueado && (
							<p className="apr__nota">
								Seu cargo pode apenas visualizar estas informações.
							</p>
						)}
						<div className="apr__campos">
							<label className="ap__campo apr__campo-largo">
								Nome
								<input
									type="text"
									value={campos.nome}
									maxLength={120}
									disabled={bloqueado}
									onChange={(e) =>
										alterar(
											'nome',
											e.target.value.replace(PROIBIDOS_NOME, '').slice(0, 120),
										)
									}
								/>
							</label>
							<label className="ap__campo apr__campo-largo">
								Descrição
								<textarea
									rows={5}
									value={campos.descricao}
									maxLength={2000}
									disabled={bloqueado}
									onChange={(e) =>
										alterar(
											'descricao',
											e.target.value
												.replace(PROIBIDOS_DESCRICAO, '')
												.slice(0, 2000),
										)
									}
								/>
							</label>
							<label className="ap__campo">
								Categoria
								<select
									value={campos.categoriaId}
									disabled={bloqueado}
									onChange={(e) => alterar('categoriaId', e.target.value)}
								>
									<option value="">Escolha</option>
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
									value={campos.colecaoId}
									disabled={bloqueado}
									onChange={(e) => alterar('colecaoId', e.target.value)}
								>
									<option value="">Nenhuma</option>
									{opcoes.colecoes.map((c) => (
										<option key={c.id} value={c.id}>
											{c.nome}
											{c.ativa ? '' : ' (inativa)'}
										</option>
									))}
								</select>
							</label>
							<label className="ap__campo">
								Gênero
								<select
									value={campos.genero}
									disabled={bloqueado}
									onChange={(e) => alterar('genero', e.target.value)}
								>
									{GENEROS.map(([valor, rotulo]) => (
										<option key={valor} value={valor}>
											{rotulo}
										</option>
									))}
								</select>
							</label>
						</div>
					</section>

					<section
						className="ap__cartao ap__bloco"
						aria-labelledby="apr-variacoes"
					>
						<h2 id="apr-variacoes">Variações</h2>
						{!novo && (
							<p className="apr__nota">
								As quantidades são alteradas na tela de{' '}
								<Link to="/admin/estoque">Estoque</Link>.
								{!podeExcluir &&
									' Só a Direção pode remover variações já cadastradas.'}
							</p>
						)}
						<div className="ap__tabela-wrap">
							<table className="apr__variacoes">
								<thead>
									<tr>
										<th scope="col">Tamanho</th>
										<th scope="col">Cor</th>
										<th scope="col">Tom</th>
										<th scope="col">Estoque</th>
										<th scope="col">
											<span className="ap__oculto">Remover</span>
										</th>
									</tr>
								</thead>
								<tbody>
									{variacoes.map((v) => {
										const podeRemover =
											podeEditar && (!v.id || (podeExcluir && !v.vendida));
										return (
											<tr key={v.chave}>
												<td>
													<input
														type="text"
														value={v.tamanho}
														maxLength={5}
														disabled={bloqueado}
														aria-label="Tamanho"
														onChange={(e) =>
															alterarVariacao(
																v.chave,
																'tamanho',
																e.target.value
																	.replace(PROIBIDOS_TAMANHO, '')
																	.slice(0, 5),
															)
														}
													/>
												</td>
												<td>
													<input
														type="text"
														value={v.cor}
														maxLength={30}
														disabled={bloqueado}
														aria-label="Cor"
														onChange={(e) =>
															alterarVariacao(
																v.chave,
																'cor',
																e.target.value
																	.replace(PROIBIDOS_COR, '')
																	.slice(0, 30),
															)
														}
													/>
												</td>
												<td>
													<input
														type="color"
														className="apr__cor-input"
														value={v.corHex}
														disabled={bloqueado}
														aria-label="Tom da cor"
														onChange={(e) =>
															alterarVariacao(v.chave, 'corHex', e.target.value)
														}
													/>
												</td>
												<td>
													{novo && podeEstoque ? (
														<input
															type="number"
															min={0}
															max={99999}
															value={v.estoque}
															aria-label="Estoque inicial"
															onChange={(e) =>
																alterarVariacao(
																	v.chave,
																	'estoque',
																	e.target.value.replace(/\D/g, '').slice(0, 5),
																)
															}
														/>
													) : (
														<span className="ap__suave">
															{v.id ? (v.estoque ?? '—') : 0}
														</span>
													)}
												</td>
												<td className="ap__direita">
													{podeRemover && (
														<button
															type="button"
															className="apr__icone-botao apr__icone-botao--perigo"
															aria-label="Remover variação"
															onClick={() =>
																setVariacoes((lista) =>
																	lista.filter(
																		(item) => item.chave !== v.chave,
																	),
																)
															}
														>
															<svg viewBox="0 0 24 24" aria-hidden="true">
																<path d="M6 6l12 12M18 6 6 18" />
															</svg>
														</button>
													)}
												</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						</div>
						{podeEditar && variacoes.length < 30 && (
							<button
								type="button"
								className="ap__botao ap__botao--secundario apr__adicionar"
								onClick={() =>
									setVariacoes((lista) => [...lista, novaVariacao()])
								}
							>
								Adicionar variação
							</button>
						)}
					</section>
				</div>

				<div className="ap__coluna">
					<section className="ap__cartao ap__bloco" aria-labelledby="apr-foto">
						<h2 id="apr-foto">Foto</h2>
						<div className="apr__imagem">
							{campos.imagem ? (
								<img src={campos.imagem} alt="Foto do produto" />
							) : (
								<span>Sem foto</span>
							)}
						</div>
						{podeEditar && (
							<div className="apr__upload">
								<label className="ap__botao ap__botao--secundario apr__botao-link">
									{enviandoImagem
										? 'Enviando...'
										: campos.imagem
											? 'Trocar foto'
											: 'Enviar foto'}
									<input
										type="file"
										accept="image/jpeg,image/png,image/webp"
										className="ap__oculto"
										disabled={enviandoImagem}
										onChange={escolherImagem}
									/>
								</label>
								{campos.imagem && (
									<button
										type="button"
										className="ap__limpar"
										onClick={() => alterar('imagem', '')}
									>
										Remover
									</button>
								)}
							</div>
						)}
						<p className="ap__nota">
							JPG, PNG ou WEBP, até 2 MB. Proporção 3:4 (retrato).
						</p>
					</section>

					<section className="ap__cartao ap__bloco" aria-labelledby="apr-preco">
						<h2 id="apr-preco">Preço</h2>
						{!podePrecos && (
							<p className="apr__nota">
								Somente a Direção e o Financeiro alteram preços.
							</p>
						)}
						<div className="apr__campos apr__campos--dois">
							<label className="ap__campo">
								Preço (R$)
								<input
									type="text"
									inputMode="decimal"
									placeholder="0,00"
									value={campos.preco}
									disabled={!podePrecos}
									onChange={(e) =>
										alterar('preco', limparPreco(e.target.value))
									}
								/>
							</label>
							<label className="ap__campo">
								Promocional (R$)
								<input
									type="text"
									inputMode="decimal"
									placeholder="Opcional"
									value={campos.precoPromocional}
									disabled={!podePrecos}
									onChange={(e) =>
										alterar('precoPromocional', limparPreco(e.target.value))
									}
								/>
							</label>
						</div>
					</section>

					{(podeEditar || podePrecos) && (
						<button
							type="submit"
							className="ap__botao apr__salvar"
							disabled={enviando || enviandoImagem}
						>
							{enviando
								? 'Salvando...'
								: novo
									? 'Cadastrar produto'
									: 'Salvar alterações'}
						</button>
					)}
				</div>
			</form>
		</div>
	);
}
