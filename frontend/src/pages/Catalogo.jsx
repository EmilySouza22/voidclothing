import '../styles/catalogo.css';
import { useEffect, useId, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { mensagemErro } from '../api/api';
import BotaoFavorito from '../components/BotaoFavorito';
import useFavoritos from '../hooks/useFavoritos';

const CHAVES = [
	'categoria',
	'colecao',
	'genero',
	'tamanho',
	'cor',
	'precoMin',
	'precoMax',
	'novidades',
	'promocao',
	'busca',
	'ordem',
	'pagina',
];

const ORDENS = [
	{ valor: 'novidades', rotulo: 'Novidades' },
	{ valor: 'mais-vendidos', rotulo: 'Mais vendidos' },
	{ valor: 'menor-preco', rotulo: 'Menor preço' },
	{ valor: 'maior-preco', rotulo: 'Maior preço' },
];

const ROTULOS_GENERO = {
	masculino: 'Masculino',
	feminino: 'Feminino',
	unissex: 'Unissex',
};

const OPCOES_VAZIAS = {
	categorias: [],
	colecoes: [],
	generos: [],
	tamanhos: [],
	cores: [],
	preco: null,
};

const HEX_VALIDO = /^#[0-9a-f]{6}$/i;
const BUSCA_MAX = 50;
const CARACTERES_PROIBIDOS = /[^\p{L}\p{N} -]/gu;
const PADRAO_BUSCA = /^[\p{L}\p{N}][\p{L}\p{N} -]*$/u;
const REPETICAO = /(.)\1{4,}/u;

function validarBusca(texto) {
	if (!texto) return '';
	if (texto.length < 2) return 'Digite pelo menos 2 caracteres.';
	if (!PADRAO_BUSCA.test(texto))
		return 'Use apenas letras, números, espaços e hífen.';
	if (REPETICAO.test(texto)) return 'Busca inválida.';
	const palavras = texto.split(' ');
	if (palavras.length > 6 || palavras.some((p) => p.length > 25))
		return 'Busca muito longa.';
	return '';
}

const formatoPreco = new Intl.NumberFormat('pt-BR', {
	style: 'currency',
	currency: 'BRL',
});
const formatoPrecoCurto = new Intl.NumberFormat('pt-BR', {
	style: 'currency',
	currency: 'BRL',
	minimumFractionDigits: 0,
	maximumFractionDigits: 0,
});

const mesmoTexto = (a, b) =>
	typeof a === 'string' &&
	typeof b === 'string' &&
	a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }) === 0;

const dividir = (valor) =>
	valor
		? valor
				.split(',')
				.map((v) => v.trim())
				.filter(Boolean)
		: [];

const limitar = (valor, min, max) => Math.min(Math.max(valor, min), max);

function Secao({ titulo, children }) {
	const [aberta, setAberta] = useState(true);
	const id = useId();

	return (
		<div className="filtro">
			<button
				type="button"
				className="filtro__cabecalho"
				aria-expanded={aberta}
				aria-controls={id}
				onClick={() => setAberta((a) => !a)}
			>
				<span>{titulo}</span>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="m6 15 6-6 6 6" />
				</svg>
			</button>
			<div id={id} className="filtro__corpo" hidden={!aberta}>
				{children}
			</div>
		</div>
	);
}

function FotoProduto({ src, alt }) {
	const [falhou, setFalhou] = useState(false);

	if (!src || falhou) {
		return (
			<span className="catalogo__sem-foto" aria-hidden="true">
				Void
			</span>
		);
	}

	return (
		<img
			src={src}
			alt={alt}
			loading="lazy"
			decoding="async"
			onError={() => setFalhou(true)}
		/>
	);
}

function Caixa({ rotulo, marcada, aoAlternar }) {
	return (
		<label className="filtro__caixa">
			<input type="checkbox" checked={marcada} onChange={aoAlternar} />
			<span>{rotulo}</span>
		</label>
	);
}

function FaixaPreco({ limite, minAtual, maxAtual, aoAplicar }) {
	const inicialMin =
		minAtual === null ? limite.min : limitar(minAtual, limite.min, limite.max);
	const inicialMax =
		maxAtual === null ? limite.max : limitar(maxAtual, limite.min, limite.max);

	const [min, setMin] = useState(inicialMin);
	const [max, setMax] = useState(inicialMax);

	useEffect(() => {
		setMin(inicialMin);
		setMax(inicialMax);
	}, [inicialMin, inicialMax]);

	const total = limite.max - limite.min;
	const inicio = ((min - limite.min) / total) * 100;
	const fim = ((max - limite.min) / total) * 100;
	const aplicar = () => aoAplicar(min, max);

	return (
		<div className="faixa">
			<span className="faixa__rotulo">
				{formatoPrecoCurto.format(min)} – {formatoPrecoCurto.format(max)}
			</span>
			<div
				className="faixa__trilho"
				style={{ '--inicio': `${inicio}%`, '--fim': `${fim}%` }}
			>
				<input
					type="range"
					min={limite.min}
					max={limite.max}
					step="1"
					value={min}
					aria-label="Preço mínimo"
					className={inicio > 90 ? 'na-frente' : undefined}
					onChange={(e) => setMin(Math.min(Number(e.target.value), max))}
					onPointerUp={aplicar}
					onKeyUp={aplicar}
				/>
				<input
					type="range"
					min={limite.min}
					max={limite.max}
					step="1"
					value={max}
					aria-label="Preço máximo"
					onChange={(e) => setMax(Math.max(Number(e.target.value), min))}
					onPointerUp={aplicar}
					onKeyUp={aplicar}
				/>
			</div>
		</div>
	);
}

export default function Catalogo() {
	const [params, setParams] = useSearchParams();
	const [resultado, setResultado] = useState({ produtos: [], paginacao: null });
	const [opcoes, setOpcoes] = useState(OPCOES_VAZIAS);
	const [carregando, setCarregando] = useState(true);
	const [erro, setErro] = useState('');
	const [painelAberto, setPainelAberto] = useState(false);
	const [busca, setBusca] = useState('');
	const [erroBusca, setErroBusca] = useState('');
	const {
		favoritos,
		alternar: alternarFavorito,
		aviso: avisoFavorito,
	} = useFavoritos();

	const consulta = useMemo(() => {
		const obj = {};
		CHAVES.forEach((chave) => {
			const valor = params.get(chave);
			if (valor) obj[chave] = valor;
		});
		return obj;
	}, [params]);

	const listas = useMemo(
		() => ({
			categoria: dividir(consulta.categoria),
			colecao: dividir(consulta.colecao),
			genero: dividir(consulta.genero),
			tamanho: dividir(consulta.tamanho),
			cor: dividir(consulta.cor),
		}),
		[consulta],
	);

	const quantidadeFiltros =
		Object.values(listas).reduce((soma, lista) => soma + lista.length, 0) +
		(consulta.precoMin || consulta.precoMax ? 1 : 0) +
		(consulta.novidades === '1' ? 1 : 0) +
		(consulta.promocao === '1' ? 1 : 0) +
		(consulta.busca ? 1 : 0);

	useEffect(() => {
		setBusca(params.get('busca') || '');
	}, [params]);

	useEffect(() => {
		const controle = new AbortController();
		api
			.get('/produtos/filtros', { signal: controle.signal })
			.then((r) => setOpcoes({ ...OPCOES_VAZIAS, ...r.data }))
			.catch(() => {});
		return () => controle.abort();
	}, []);

	useEffect(() => {
		const controle = new AbortController();
		setCarregando(true);
		setErro('');
		api
			.get('/produtos', { params: consulta, signal: controle.signal })
			.then((r) => setResultado(r.data))
			.catch((e) => {
				if (!controle.signal.aborted) setErro(mensagemErro(e));
			})
			.finally(() => {
				if (!controle.signal.aborted) setCarregando(false);
			});
		return () => controle.abort();
	}, [consulta]);

	useEffect(() => {
		const aoTeclar = (e) => {
			if (e.key === 'Escape') setPainelAberto(false);
		};
		window.addEventListener('keydown', aoTeclar);
		document.body.style.overflow = painelAberto ? 'hidden' : '';
		return () => {
			window.removeEventListener('keydown', aoTeclar);
			document.body.style.overflow = '';
		};
	}, [painelAberto]);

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

	function alternar(chave, valor, comparar = (a, b) => a === b) {
		const atual = listas[chave];
		const existe = atual.some((v) => comparar(v, valor));
		const proxima = existe
			? atual.filter((v) => !comparar(v, valor))
			: [...atual, valor];
		alterar({ [chave]: proxima.join(',') });
	}

	function aplicarPreco(min, max) {
		const { preco } = opcoes;
		alterar({
			precoMin: min > preco.min ? min : null,
			precoMax: max < preco.max ? max : null,
		});
	}

	function limpar() {
		const proximo = new URLSearchParams();
		if (consulta.ordem) proximo.set('ordem', consulta.ordem);
		setParams(proximo);
	}

	function irParaPagina(pagina) {
		alterar({ pagina }, true);
		window.scrollTo({ top: 0, behavior: 'smooth' });
	}

	function buscar(e) {
		e.preventDefault();
		const limpo = busca.trim();
		const mensagem = validarBusca(limpo);
		if (mensagem) {
			setErroBusca(mensagem);
			return;
		}
		setErroBusca('');
		alterar({ busca: limpo || null });
	}

	function limparBusca() {
		setBusca('');
		setErroBusca('');
		alterar({ busca: null });
	}

	function digitarBusca(valor) {
		setBusca(
			valor
				.replace(CARACTERES_PROIBIDOS, '')
				.replace(/\s{2,}/g, ' ')
				.slice(0, BUSCA_MAX),
		);
		setErroBusca('');
	}

	const titulo = useMemo(() => {
		if (listas.colecao.length === 1) {
			const colecao = opcoes.colecoes.find(
				(c) => String(c.id) === listas.colecao[0],
			);
			if (colecao) return colecao.nome;
		}
		if (listas.categoria.length === 1) {
			const categoria = opcoes.categorias.find((c) =>
				mesmoTexto(c.nome, listas.categoria[0]),
			);
			if (categoria) return categoria.nome;
		}
		if (consulta.busca) return 'Busca';
		if (consulta.promocao === '1') return 'Promoções';
		if (consulta.novidades === '1' || consulta.ordem === 'novidades')
			return 'Novidades';
		if (consulta.ordem === 'mais-vendidos') return 'Mais vendidos';
		return 'Catálogo';
	}, [consulta, listas, opcoes]);

	const { produtos, paginacao } = resultado;
	const faixaPreco =
		opcoes.preco && opcoes.preco.max > opcoes.preco.min ? opcoes.preco : null;

	return (
		<div className="catalogo-pagina">
			<div className="catalogo">
				<div className="catalogo__topo">
					<div className="catalogo__cabecalho">
						<svg
							className="catalogo__estrela"
							viewBox="0 0 24 24"
							aria-hidden="true"
						>
							<path d="M12 0C12.8 7.6 16.4 11.2 24 12C16.4 12.8 12.8 16.4 12 24C11.2 16.4 7.6 12.8 0 12C7.6 11.2 11.2 7.6 12 0Z" />
						</svg>
						<h1 className="catalogo__titulo">{titulo}</h1>
						{consulta.busca && !validarBusca(consulta.busca) && (
							<span className="catalogo__termo" title={consulta.busca}>
								“{consulta.busca}”
							</span>
						)}
						{paginacao && (
							<>
								<span className="catalogo__divisor" aria-hidden="true">
									|
								</span>
								<span className="catalogo__total">
									{paginacao.total}{' '}
									{paginacao.total === 1 ? 'produto' : 'produtos'}
								</span>
							</>
						)}
					</div>

					<div className="catalogo__controles">
						<form
							className={`catalogo__busca${erroBusca ? ' invalida' : ''}`}
							role="search"
							onSubmit={buscar}
							noValidate
						>
							<svg
								className="catalogo__busca-icone"
								viewBox="0 0 24 24"
								aria-hidden="true"
							>
								<circle cx="11" cy="11" r="6.5" />
								<path d="m20 20-4.2-4.2" />
							</svg>
							<input
								type="search"
								value={busca}
								maxLength={BUSCA_MAX}
								enterKeyHint="search"
								autoComplete="off"
								spellCheck={false}
								placeholder="Buscar produtos"
								aria-label="Buscar produtos"
								aria-invalid={Boolean(erroBusca)}
								aria-describedby={erroBusca ? 'erro-busca' : undefined}
								onChange={(e) => digitarBusca(e.target.value)}
							/>
							{busca && (
								<button
									type="button"
									className="catalogo__busca-limpar"
									aria-label="Limpar busca"
									onClick={limparBusca}
								>
									<svg viewBox="0 0 24 24">
										<path d="M6 6l12 12M18 6 6 18" />
									</svg>
								</button>
							)}
							{erroBusca && (
								<span
									id="erro-busca"
									className="catalogo__busca-erro"
									role="alert"
								>
									{erroBusca}
								</span>
							)}
						</form>

						<button
							type="button"
							className="catalogo__filtrar"
							aria-expanded={painelAberto}
							onClick={() => setPainelAberto(true)}
						>
							Filtrar{quantidadeFiltros > 0 ? ` (${quantidadeFiltros})` : ''}
						</button>

						<label className="catalogo__ordem">
							<span>Ordenar por</span>
							<span className="catalogo__select">
								<select
									value={consulta.ordem || 'novidades'}
									onChange={(e) => alterar({ ordem: e.target.value })}
								>
									{ORDENS.map((o) => (
										<option key={o.valor} value={o.valor}>
											{o.rotulo}
										</option>
									))}
								</select>
								<svg viewBox="0 0 24 24" aria-hidden="true">
									<path d="m6 9 6 6 6-6" />
								</svg>
							</span>
						</label>
					</div>
				</div>

				<div className="catalogo__corpo">
					<aside
						className={`catalogo__filtros${painelAberto ? ' aberto' : ''}`}
						aria-label="Filtros"
					>
						<div className="catalogo__filtros-topo">
							<span>Filtros</span>
							<button
								type="button"
								className="catalogo__fechar"
								aria-label="Fechar filtros"
								onClick={() => setPainelAberto(false)}
							>
								<svg viewBox="0 0 24 24">
									<path d="M6 6l12 12M18 6 6 18" />
								</svg>
							</button>
						</div>

						<Secao titulo="Categorias">
							<Caixa
								rotulo="Todos os produtos"
								marcada={listas.categoria.length === 0}
								aoAlternar={() => alterar({ categoria: null })}
							/>
							{opcoes.categorias.map((c) => (
								<Caixa
									key={c.id}
									rotulo={c.nome}
									marcada={listas.categoria.some((v) => mesmoTexto(v, c.nome))}
									aoAlternar={() => alternar('categoria', c.nome, mesmoTexto)}
								/>
							))}
						</Secao>

						{faixaPreco && (
							<Secao titulo="Preço">
								<FaixaPreco
									limite={faixaPreco}
									minAtual={
										consulta.precoMin ? Number(consulta.precoMin) : null
									}
									maxAtual={
										consulta.precoMax ? Number(consulta.precoMax) : null
									}
									aoAplicar={aplicarPreco}
								/>
							</Secao>
						)}

						{opcoes.cores.length > 0 && (
							<Secao titulo="Cores">
								<div className="filtro__cores">
									{opcoes.cores.map((c) => {
										const ativa = listas.cor.some((v) => mesmoTexto(v, c.nome));
										const hex = HEX_VALIDO.test(c.hex || '')
											? c.hex
											: '#d4d4d4';
										return (
											<button
												key={c.nome}
												type="button"
												className={`filtro__cor${ativa ? ' ativa' : ''}`}
												style={{ '--cor': hex }}
												aria-pressed={ativa}
												aria-label={c.nome}
												title={c.nome}
												onClick={() => alternar('cor', c.nome, mesmoTexto)}
											/>
										);
									})}
								</div>
							</Secao>
						)}

						{opcoes.generos.length > 0 && (
							<Secao titulo="Gênero">
								{opcoes.generos.map((g) => (
									<Caixa
										key={g}
										rotulo={ROTULOS_GENERO[g] || g}
										marcada={listas.genero.includes(g)}
										aoAlternar={() => alternar('genero', g)}
									/>
								))}
							</Secao>
						)}

						{opcoes.tamanhos.length > 0 && (
							<Secao titulo="Tamanho">
								{opcoes.tamanhos.map((t) => (
									<Caixa
										key={t}
										rotulo={t}
										marcada={listas.tamanho.includes(t)}
										aoAlternar={() => alternar('tamanho', t)}
									/>
								))}
							</Secao>
						)}

						{opcoes.colecoes.length > 0 && (
							<Secao titulo="Coleções">
								{opcoes.colecoes.map((c) => (
									<Caixa
										key={c.id}
										rotulo={c.nome}
										marcada={listas.colecao.includes(String(c.id))}
										aoAlternar={() => alternar('colecao', String(c.id))}
									/>
								))}
							</Secao>
						)}

						<Secao titulo="Novidades e promoções">
							<Caixa
								rotulo="Novidades"
								marcada={consulta.novidades === '1'}
								aoAlternar={() =>
									alterar({ novidades: consulta.novidades === '1' ? null : 1 })
								}
							/>
							<Caixa
								rotulo="Em promoção"
								marcada={consulta.promocao === '1'}
								aoAlternar={() =>
									alterar({ promocao: consulta.promocao === '1' ? null : 1 })
								}
							/>
						</Secao>

						<button
							type="button"
							className="catalogo__limpar"
							disabled={quantidadeFiltros === 0}
							onClick={limpar}
						>
							<svg viewBox="0 0 24 24" aria-hidden="true">
								<path d="M20 12a8 8 0 1 1-2.3-5.7" />
								<path d="M20 4v5h-5" />
							</svg>
							Limpar filtros
						</button>

						<button
							type="button"
							className="catalogo__ver"
							onClick={() => setPainelAberto(false)}
						>
							Ver {paginacao ? paginacao.total : 0}{' '}
							{paginacao && paginacao.total === 1 ? 'produto' : 'produtos'}
						</button>
					</aside>

					{painelAberto && (
						<div
							className="catalogo__fundo"
							onClick={() => setPainelAberto(false)}
						/>
					)}

					<section
						className="catalogo__resultado"
						aria-live="polite"
						aria-busy={carregando}
					>
						{avisoFavorito && (
							<p className="catalogo__aviso-favorito" role="alert">
								{avisoFavorito}
							</p>
						)}
						{erro ? (
							<div className="catalogo__aviso">
								<p>{erro}</p>
								{quantidadeFiltros > 0 && (
									<button
										type="button"
										className="catalogo__limpar catalogo__limpar--inline"
										onClick={limpar}
									>
										Limpar filtros
									</button>
								)}
							</div>
						) : carregando && produtos.length === 0 ? (
							<ul className="catalogo__grade" aria-hidden="true">
								{Array.from({ length: 6 }, (_, i) => (
									<li key={i} className="catalogo__esqueleto" />
								))}
							</ul>
						) : produtos.length === 0 ? (
							<div className="catalogo__vazio">
								<p>Nenhum produto encontrado.</p>
								{quantidadeFiltros > 0 && (
									<button
										type="button"
										className="catalogo__limpar catalogo__limpar--inline"
										onClick={limpar}
									>
										Limpar filtros
									</button>
								)}
							</div>
						) : (
							<ul
								className={`catalogo__grade${carregando ? ' carregando' : ''}`}
							>
								{produtos.map((p) => (
									<li key={p.id} className="catalogo__item">
										<Link
											to={`/produto/${encodeURIComponent(p.id)}`}
											className="catalogo__card"
										>
											<div className="catalogo__foto">
												<FotoProduto src={p.imagem} alt={p.nome} />
												{p.esgotado ? (
													<span className="catalogo__selo">Esgotado</span>
												) : (
													p.precoPromocional !== null && (
														<span className="catalogo__selo">Promoção</span>
													)
												)}
											</div>
											<span className="catalogo__nome">{p.nome}</span>
											<span className="catalogo__preco">
												{p.precoPromocional !== null && (
													<s>{formatoPreco.format(p.preco)}</s>
												)}
												<span>{formatoPreco.format(p.precoFinal)}</span>
											</span>
										</Link>
										<BotaoFavorito
											ativo={favoritos.has(p.id)}
											nome={p.nome}
											onClick={() => alternarFavorito(p.id)}
											className="catalogo__favorito"
										/>
									</li>
								))}
							</ul>
						)}

						{!erro && paginacao && paginacao.totalPaginas > 1 && (
							<nav className="catalogo__paginas" aria-label="Paginação">
								<button
									type="button"
									disabled={paginacao.pagina <= 1 || carregando}
									onClick={() => irParaPagina(paginacao.pagina - 1)}
								>
									Anterior
								</button>
								<span>
									Página {paginacao.pagina} de {paginacao.totalPaginas}
								</span>
								<button
									type="button"
									disabled={
										paginacao.pagina >= paginacao.totalPaginas || carregando
									}
									onClick={() => irParaPagina(paginacao.pagina + 1)}
								>
									Próxima
								</button>
							</nav>
						)}
					</section>
				</div>
			</div>
		</div>
	);
}
