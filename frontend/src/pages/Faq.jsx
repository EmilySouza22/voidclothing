import '../styles/faq.css';
import { Link } from 'react-router-dom';

const EMAIL_SAC = 'sac@voidclothing.com.br';

const PRAZOS = [
	['Sudeste', '1 a 4 dias úteis'],
	['Sul', '1 a 5 dias úteis'],
	['Centro-Oeste', '1 a 5 dias úteis'],
	['Nordeste', '2 a 5 dias úteis'],
	['Norte', '3 a 6 dias úteis'],
];

function EmailSac() {
	return <a href={`mailto:${EMAIL_SAC}`}>{EMAIL_SAC}</a>;
}

const GRUPOS = [
	{
		titulo: 'Pedidos',
		perguntas: [
			{
				pergunta: 'Como faço um pedido?',
				resposta: (
					<p>
						Escolha o produto e o tamanho, adicione ao carrinho e finalize a
						compra. Você recebe um e-mail de confirmação em seguida.
					</p>
				),
			},
			{
				pergunta: 'Não recebi o e-mail de confirmação.',
				resposta: (
					<p>
						Verifique a caixa de spam. Se não encontrar, escreva para{' '}
						<EmailSac /> informando nome completo, CPF e o e-mail usado na
						compra.
					</p>
				),
			},
			{
				pergunta: 'Posso cancelar meu pedido?',
				resposta: (
					<p>
						Sim, antes do envio, solicitando pelo SAC. Após o envio, o caminho é
						a devolução por arrependimento.
					</p>
				),
			},
		],
	},
	{
		titulo: 'Pagamento',
		perguntas: [
			{
				pergunta: 'Quais formas de pagamento vocês aceitam?',
				resposta: (
					<p>
						Cartão de crédito, Pix e boleto. As opções disponíveis aparecem no
						checkout.
					</p>
				),
			},
			{
				pergunta: 'O site é seguro?',
				resposta: (
					<p>
						Sim. A conexão é criptografada e os dados de pagamento são
						processados pelo nosso provedor. A Void não armazena os dados do seu
						cartão.
					</p>
				),
			},
		],
	},
	{
		titulo: 'Envio e entrega',
		perguntas: [
			{
				pergunta: 'Em quanto tempo meu pedido é enviado?',
				resposta: (
					<p>
						No prazo de envio informado na página de cada produto no momento da
						compra. Em lançamentos e pré-vendas, os envios são feitos de forma
						gradual.
					</p>
				),
			},
			{
				pergunta: 'Quanto custa o frete?',
				resposta: (
					<p>
						Calculado no checkout com base no CEP, peso e dimensões do pedido.
						Frete grátis em compras acima de R$ 249,90.
					</p>
				),
			},
			{
				pergunta: 'Qual o prazo de entrega?',
				resposta: (
					<>
						<p>Contado em dias úteis após a postagem:</p>
						<dl className="faq__prazos">
							{PRAZOS.map(([regiao, prazo]) => (
								<div key={regiao}>
									<dt>{regiao}</dt>
									<dd>{prazo}</dd>
								</div>
							))}
						</dl>
						<p>
							São estimativas e podem variar conforme a transportadora e a
							localidade de destino.
						</p>
					</>
				),
			},
			{
				pergunta: 'Como acompanho meu pedido?',
				resposta: (
					<p>
						Você recebe um e-mail com o código de rastreio quando o pedido for
						enviado. Aguarde até 48 horas para as informações aparecerem
						atualizadas no site da transportadora.
					</p>
				),
			},
		],
	},
	{
		titulo: 'Trocas e devoluções',
		perguntas: [
			{
				pergunta: 'Mudei de ideia, posso devolver?',
				resposta: (
					<p>
						Sim. Você tem até 7 dias corridos após o recebimento para desistir
						da compra, conforme o artigo 49 do Código de Defesa do Consumidor.
					</p>
				),
			},
			{
				pergunta: 'Como recebo o reembolso?',
				resposta: (
					<p>
						Na mesma forma de pagamento da compra. No cartão de crédito, o
						estorno é solicitado à administradora e pode levar até duas faturas
						para constar, sempre de uma só vez, independentemente do número de
						parcelas. No Pix, o depósito é feito em até 7 dias úteis, somente em
						conta de titularidade do comprador.
					</p>
				),
			},
			{
				pergunta: 'Meu produto chegou danificado.',
				resposta: (
					<p>
						Escreva o quanto antes para <EmailSac /> com o número do pedido e
						fotos do item. O frete de ida e o reenvio da nova peça são por nossa
						conta.
					</p>
				),
			},
		],
	},
];

export default function Faq() {
	return (
		<div className="faq-pagina">
			<div className="faq">
				<header className="faq__topo">
					<svg className="faq__estrela" viewBox="0 0 24 24" aria-hidden="true">
						<path d="M12 0C12.8 7.6 16.4 11.2 24 12C16.4 12.8 12.8 16.4 12 24C11.2 16.4 7.6 12.8 0 12C7.6 11.2 11.2 7.6 12 0Z" />
					</svg>
					<h1 className="faq__titulo">Perguntas frequentes</h1>
				</header>

				{GRUPOS.map((grupo) => (
					<section
						key={grupo.titulo}
						className="faq__grupo"
						aria-label={grupo.titulo}
					>
						<h2 className="faq__grupo-titulo">{grupo.titulo}</h2>
						{grupo.perguntas.map((item) => (
							<details key={item.pergunta} className="faq__item">
								<summary>
									<span>{item.pergunta}</span>
									<svg viewBox="0 0 24 24" aria-hidden="true">
										<path d="M12 5v14M5 12h14" />
									</svg>
								</summary>
								<div className="faq__resposta">{item.resposta}</div>
							</details>
						))}
					</section>
				))}

				<div className="faq__contato">
					<p>Não encontrou o que procurava?</p>
					<Link to="/contato" className="faq__botao">
						Fale com a gente
					</Link>
				</div>
			</div>
		</div>
	);
}
