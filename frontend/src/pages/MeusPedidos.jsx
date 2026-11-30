import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { mensagemErro } from '../api/api';
import ContaLayout from '../components/ContaLayout';
import ListaPedidos from '../components/ListaPedidos';
import Icone from '../components/IconeConta';
import { STATUS } from '../constants/pedidos';

const FILTROS = [
	{ valor: 'todos', texto: 'Todos os pedidos' },
	...Object.entries(STATUS).map(([valor, { texto }]) => ({ valor, texto })),
];

export default function MeusPedidos() {
	const [pedidos, setPedidos] = useState([]);
	const [filtro, setFiltro] = useState('todos');
	const [erro, setErro] = useState('');
	const [carregando, setCarregando] = useState(true);
	const [tentativa, setTentativa] = useState(0);

	useEffect(() => {
		const controle = new AbortController();
		setCarregando(true);
		setErro('');

		api
			.get('/clientes/me/resumo', { signal: controle.signal })
			.then(({ data }) => setPedidos(data.pedidos ?? []))
			.catch((e) => {
				if (!controle.signal.aborted) setErro(mensagemErro(e));
			})
			.finally(() => {
				if (!controle.signal.aborted) setCarregando(false);
			});

		return () => controle.abort();
	}, [tentativa]);

	const visiveis =
		filtro === 'todos' ? pedidos : pedidos.filter((p) => p.status === filtro);

	let conteudo;

	if (carregando) {
		conteudo = <p className="conta__aviso">Carregando pedidos...</p>;
	} else if (erro) {
		conteudo = (
			<div className="conta__aviso" role="alert">
				<p>{erro}</p>
				<button
					type="button"
					className="conta__botao"
					onClick={() => setTentativa((t) => t + 1)}
				>
					Tentar novamente
				</button>
			</div>
		);
	} else if (pedidos.length === 0) {
		conteudo = (
			<div className="conta__aviso">
				<p>Você ainda não fez nenhum pedido.</p>
				<Link to="/catalogo" className="conta__botao">
					Ver produtos
				</Link>
			</div>
		);
	} else if (visiveis.length === 0) {
		conteudo = <p className="conta__aviso">Nenhum pedido com esse status.</p>;
	} else {
		conteudo = <ListaPedidos pedidos={visiveis} />;
	}

	return (
		<ContaLayout
			titulo="Meus pedidos"
			subtitulo="Acompanhe o status de todas as suas compras."
		>
			<section className="conta__secao" aria-label="Lista de pedidos">
				<div className="conta__secao-topo">
					<span className="conta__contagem">
						{visiveis.length} {visiveis.length === 1 ? 'pedido' : 'pedidos'}
					</span>
					<span className="conta__select">
						<select
							value={filtro}
							onChange={(e) => setFiltro(e.target.value)}
							aria-label="Filtrar pedidos por status"
						>
							{FILTROS.map((f) => (
								<option key={f.valor} value={f.valor}>
									{f.texto}
								</option>
							))}
						</select>
						<Icone nome="chevron" />
					</span>
				</div>
				{conteudo}
			</section>
		</ContaLayout>
	);
}
