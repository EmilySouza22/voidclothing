import '../styles/documento.css';
import '../styles/trocas.css';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import FormularioTroca from '../components/FormularioTroca';

const EMAIL = 'sac@voidclothing.com.br';

const PRAZOS = [
	{
		prazo: '7 dias',
		titulo: 'Arrependimento',
		texto: 'Para desistir da compra, contados a partir do recebimento.',
	},
	{
		prazo: '30 dias',
		titulo: 'Tamanho ou cor',
		texto: 'Peça sem uso e com etiqueta, de acordo com o estoque.',
	},
	{
		prazo: '90 dias',
		titulo: 'Defeito',
		texto: 'Para produtos com defeito ou diferentes do pedido.',
	},
];

const PASSOS = [
	{
		titulo: 'Encontre o número do pedido',
		texto: (
			<>
				Ele aparece em <Link to="/meus-pedidos">Meus pedidos</Link>, junto com
				os itens comprados.
			</>
		),
	},
	{
		titulo: 'Preencha o formulário',
		texto: (
			<>
				Logo abaixo, escolha o produto, o motivo e se prefere troca ou
				devolução. Em caso de defeito, você também pode enviar fotos para{' '}
				<a href={`mailto:${EMAIL}`}>{EMAIL}</a> com o número da solicitação.
			</>
		),
	},
	{
		titulo: 'Aguarde as instruções',
		texto: 'Respondemos com as orientações para o envio da peça.',
	},
	{
		titulo: 'Análise e retorno',
		texto:
			'Quando a peça chegar, conferimos e enviamos a troca ou fazemos o reembolso.',
	},
];

export default function Trocas() {
	useEffect(() => {
		const anterior = document.title;
		document.title = 'Trocas e devoluções | Void Clothing';
		window.scrollTo(0, 0);
		return () => {
			document.title = anterior;
		};
	}, []);

	return (
		<div className="documento-pagina">
			<article className="documento documento--estreito">
				<header className="documento__topo">
					<div className="documento__cabecalho">
						<svg
							className="documento__estrela"
							viewBox="0 0 24 24"
							aria-hidden="true"
						>
							<path d="M12 0C12.8 7.6 16.4 11.2 24 12C16.4 12.8 12.8 16.4 12 24C11.2 16.4 7.6 12.8 0 12C7.6 11.2 11.2 7.6 12 0Z" />
						</svg>
						<h1 className="documento__titulo">Trocas e devoluções</h1>
					</div>
					<div className="documento__introducao">
						<p>
							Veja os prazos e o passo a passo para solicitar uma troca ou
							devolução.
						</p>
					</div>
				</header>

				<ul className="trocas__prazos">
					{PRAZOS.map((p) => (
						<li key={p.titulo} className="trocas__prazo">
							<strong>{p.prazo}</strong>
							<span>{p.titulo}</span>
							<p>{p.texto}</p>
						</li>
					))}
				</ul>

				<section aria-labelledby="trocas-passos">
					<h2 id="trocas-passos" className="trocas__titulo">
						Como solicitar
					</h2>
					<ol className="trocas__passos">
						{PASSOS.map((passo) => (
							<li key={passo.titulo} className="trocas__passo">
								<div>
									<h3>{passo.titulo}</h3>
									<p>{passo.texto}</p>
								</div>
							</li>
						))}
					</ol>
				</section>

				<FormularioTroca />

				<div className="trocas__acoes">
					<Link to="/meus-pedidos" className="documento__link">
						Ver meus pedidos
					</Link>
					<Link to="/politica-de-troca" className="documento__link">
						Ler a política de troca
					</Link>
				</div>
			</article>
		</div>
	);
}