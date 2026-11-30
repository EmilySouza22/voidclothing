import { Link } from 'react-router-dom';

const EMAIL = 'sac@voidclothing.com.br';
const ATUALIZADO = 'novembro de 2026';

function Email() {
	return <a href={`mailto:${EMAIL}`}>{EMAIL}</a>;
}

export const FRETES = [
	{ regiao: 'Sudeste', valor: 'R$ 19,90', prazo: '1 a 4 dias úteis' },
	{ regiao: 'Sul', valor: 'R$ 24,90', prazo: '1 a 5 dias úteis' },
	{ regiao: 'Centro-Oeste', valor: 'R$ 29,90', prazo: '1 a 5 dias úteis' },
	{ regiao: 'Nordeste', valor: 'R$ 34,90', prazo: '2 a 5 dias úteis' },
	{ regiao: 'Norte', valor: 'R$ 39,90', prazo: '3 a 6 dias úteis' },
];

export const PRIVACIDADE = {
	titulo: 'Política de privacidade',
	atualizadoEm: ATUALIZADO,
	introducao: (
		<p>
			Esta política explica quais dados pessoais a Void Clothing coleta, por que
			coleta, como protege e quais são os seus direitos, de acordo com a Lei
			Geral de Proteção de Dados (Lei nº 13.709/2018).
		</p>
	),
	secoes: [
		{
			id: 'quem-somos',
			titulo: 'Quem somos',
			conteudo: (
				<p>
					A Void Clothing (CNPJ 99999999999) é a controladora dos dados pessoais
					tratados nesta loja virtual. Dúvidas sobre esta política podem ser
					enviadas para <Email />.
				</p>
			),
		},
		{
			id: 'dados',
			titulo: 'Dados que coletamos',
			conteudo: (
				<>
					<ul>
						<li>
							<strong>Cadastro:</strong> nome, e-mail, telefone (opcional) e
							senha. A senha é guardada apenas em formato criptografado, nunca
							em texto.
						</li>
						<li>
							<strong>Endereços</strong> de entrega que você cadastra.
						</li>
						<li>
							<strong>Pedidos:</strong> produtos, valores, forma de pagamento
							escolhida e status de cada compra.
						</li>
						<li>
							<strong>Favoritos e carrinho:</strong> os produtos que você salva
							ou adiciona.
						</li>
						<li>
							<strong>Atendimento:</strong> as mensagens enviadas pelo
							formulário de contato.
						</li>
						<li>
							<strong>Consentimento:</strong> a data em que você aceitou os
							Termos de serviço e esta política.
						</li>
					</ul>
					<p>
						Não coletamos nem armazenamos dados de cartão de crédito ou débito.
					</p>
				</>
			),
		},
		{
			id: 'uso',
			titulo: 'Como usamos seus dados',
			conteudo: (
				<ul>
					<li>Criar e manter a sua conta.</li>
					<li>Processar pedidos, entregas, trocas e devoluções.</li>
					<li>Responder às suas solicitações de atendimento.</li>
					<li>
						Proteger a loja e os clientes contra fraudes e acessos indevidos.
					</li>
					<li>Cumprir obrigações legais, como as fiscais.</li>
				</ul>
			),
		},
		{
			id: 'bases-legais',
			titulo: 'Bases legais',
			conteudo: (
				<p>
					Tratamos seus dados para a execução do contrato de compra, com o seu
					consentimento, para o cumprimento de obrigações legais e com base no
					legítimo interesse de manter a loja segura.
				</p>
			),
		},
		{
			id: 'compartilhamento',
			titulo: 'Compartilhamento',
			conteudo: (
				<>
					<p>
						Não vendemos seus dados. Compartilhamos apenas o necessário com as
						transportadoras responsáveis pela entrega (nome, endereço e
						telefone) e com autoridades, quando exigido por lei.
					</p>
					<p>
						Ao digitar um CEP no cadastro de endereço, apenas o número do CEP é
						consultado no serviço público ViaCEP para preencher o endereço
						automaticamente. Nenhum outro dado é enviado.
					</p>
				</>
			),
		},
		{
			id: 'navegador',
			titulo: 'Armazenamento no navegador',
			conteudo: (
				<p>
					Usamos o armazenamento local do navegador apenas para manter você
					conectado. A sessão expira automaticamente em até 8 horas. Não usamos
					cookies de publicidade nem ferramentas de rastreamento de terceiros.
				</p>
			),
		},
		{
			id: 'seguranca',
			titulo: 'Segurança',
			conteudo: (
				<p>
					Protegemos seus dados com conexão criptografada, senhas armazenadas em
					formato criptografado, acesso restrito por perfil, limite de
					tentativas de login e validação de todas as informações recebidas pela
					loja.
				</p>
			),
		},
		{
			id: 'retencao',
			titulo: 'Por quanto tempo guardamos',
			conteudo: (
				<p>
					Os dados da conta ficam guardados enquanto ela estiver ativa. Os dados
					de pedidos são mantidos pelo prazo exigido pela legislação fiscal e de
					defesa do consumidor. As mensagens de atendimento ficam guardadas pelo
					tempo necessário para resolver a sua solicitação.
				</p>
			),
		},
		{
			id: 'direitos',
			titulo: 'Seus direitos',
			conteudo: (
				<>
					<p>De acordo com o art. 18 da LGPD, você pode solicitar:</p>
					<ul>
						<li>Confirmação de que tratamos seus dados e acesso a eles.</li>
						<li>
							Correção de dados incompletos ou desatualizados. Nome, e-mail e
							telefone podem ser editados em{' '}
							<Link to="/minha-conta">Minha conta</Link>.
						</li>
						<li>
							Anonimização, bloqueio ou eliminação de dados desnecessários.
						</li>
						<li>Portabilidade dos dados.</li>
						<li>
							Eliminação dos dados tratados com o seu consentimento e revogação
							desse consentimento.
						</li>
						<li>Informação sobre com quem compartilhamos seus dados.</li>
					</ul>
					<p>
						Para exercer qualquer um desses direitos, escreva para <Email />.
						Respondemos em até 15 dias.
					</p>
				</>
			),
		},
		{
			id: 'alteracoes',
			titulo: 'Alterações nesta política',
			conteudo: (
				<p>
					Esta política pode ser atualizada. A data da última atualização fica
					sempre no topo da página.
				</p>
			),
		},
	],
};

export const POLITICA_FRETE = {
	titulo: 'Política de frete',
	atualizadoEm: ATUALIZADO,
	introducao: (
		<p>
			Entregamos para todo o Brasil. Veja como calculamos o frete e os prazos de
			entrega.
		</p>
	),
	secoes: [
		{
			id: 'calculo',
			titulo: 'Cálculo do frete',
			conteudo: (
				<>
					<p>
						O frete é calculado no checkout, de acordo com a região do endereço
						de entrega:
					</p>
					<dl className="documento__tabela">
						{FRETES.map((f) => (
							<div key={f.regiao}>
								<dt>{f.regiao}</dt>
								<dd>{f.valor}</dd>
								<dd>{f.prazo}</dd>
							</div>
						))}
					</dl>
				</>
			),
		},
		{
			id: 'frete-gratis',
			titulo: 'Frete grátis',
			conteudo: (
				<p>
					Compras a partir de <strong>R$ 249,90</strong> em produtos têm frete
					grátis para todo o Brasil.
				</p>
			),
		},
		{
			id: 'prazos',
			titulo: 'Prazos de envio e entrega',
			conteudo: (
				<>
					<p>
						O prazo de envio (postagem) é informado na página de cada produto. O
						prazo de entrega começa a contar a partir da postagem, em dias
						úteis.
					</p>
					<p>
						Os prazos são estimativas e podem variar conforme a transportadora e
						a localidade. Em lançamentos e pré-vendas, os envios são feitos de
						forma gradual.
					</p>
				</>
			),
		},
		{
			id: 'rastreio',
			titulo: 'Rastreamento',
			conteudo: (
				<p>
					Quando o pedido é enviado, você recebe um e-mail com o código de
					rastreio. As informações podem levar até 48 horas para aparecer no
					site da transportadora. O status também fica disponível em{' '}
					<Link to="/meus-pedidos">Meus pedidos</Link>.
				</p>
			),
		},
		{
			id: 'endereco',
			titulo: 'Endereço e tentativas de entrega',
			conteudo: (
				<p>
					Confira o endereço antes de finalizar o pedido. Se a entrega voltar
					por endereço incorreto ou por ausência de quem possa receber,
					entraremos em contato. Um novo envio pode ter um novo custo de frete.
				</p>
			),
		},
		{
			id: 'avarias',
			titulo: 'Problemas na entrega',
			conteudo: (
				<p>
					Se a embalagem chegar violada ou danificada, recuse o recebimento ou
					registre a ocorrência com o entregador. Depois, escreva para <Email />{' '}
					em até 7 dias, com o número do pedido e fotos.
				</p>
			),
		},
	],
};

export const POLITICA_TROCA = {
	titulo: 'Política de troca',
	atualizadoEm: ATUALIZADO,
	introducao: (
		<p>
			Queremos que você goste de cada peça. Se algo não estiver certo, veja
			abaixo como funcionam as trocas e devoluções. Para fazer uma solicitação,
			acesse <Link to="/trocas">Solicite sua troca ou devolução</Link>.
		</p>
	),
	secoes: [
		{
			id: 'arrependimento',
			titulo: 'Direito de arrependimento',
			conteudo: (
				<p>
					Você tem até <strong>7 dias corridos</strong> após o recebimento para
					desistir da compra, conforme o artigo 49 do Código de Defesa do
					Consumidor. A peça deve estar sem uso. O reembolso é integral,
					incluindo o frete, e o custo da devolução é por nossa conta.
				</p>
			),
		},
		{
			id: 'defeito',
			titulo: 'Produto com defeito ou divergente',
			conteudo: (
				<p>
					Para defeitos aparentes ou produto diferente do pedido, o prazo é de{' '}
					<strong>até 90 dias</strong> após o recebimento, conforme o artigo 26
					do Código de Defesa do Consumidor. Envie fotos do item e da embalagem.
					O frete de ida e de volta é por nossa conta.
				</p>
			),
		},
		{
			id: 'tamanho',
			titulo: 'Troca de tamanho ou cor',
			conteudo: (
				<p>
					Você pode trocar o tamanho ou a cor em até <strong>30 dias</strong>{' '}
					após o recebimento, com a peça sem uso, com etiqueta e na embalagem
					original. A troca depende da disponibilidade em estoque. Se não houver
					o tamanho ou a cor desejada, você pode escolher outra peça ou receber
					o reembolso.
				</p>
			),
		},
		{
			id: 'condicoes',
			titulo: 'Condições da peça',
			conteudo: (
				<p>
					Para trocas que não sejam por defeito, a peça não pode ter sinais de
					uso, lavagem, odores ou manchas, e deve estar com todas as etiquetas.
				</p>
			),
		},
		{
			id: 'reembolso',
			titulo: 'Reembolso',
			conteudo: (
				<p>
					O reembolso é feito na mesma forma de pagamento da compra. No cartão
					de crédito, o estorno é solicitado à administradora e pode levar até
					duas faturas para aparecer, sempre de uma só vez, independentemente do
					número de parcelas. No Pix, o depósito é feito em até 7 dias úteis,
					somente em conta do titular da compra.
				</p>
			),
		},
	],
};

export const TERMOS = {
	titulo: 'Termos de serviço',
	atualizadoEm: ATUALIZADO,
	introducao: (
		<p>
			Estes termos explicam as regras de uso da loja virtual da Void Clothing
			(CNPJ 99999999999). Ao criar uma conta ou fazer um pedido, você concorda
			com eles.
		</p>
	),
	secoes: [
		{
			id: 'cadastro',
			titulo: 'Cadastro',
			conteudo: (
				<p>
					Para comprar, é preciso criar uma conta com informações verdadeiras.
					Você é responsável por manter a sua senha em sigilo e por todas as
					ações feitas na sua conta.
				</p>
			),
		},
		{
			id: 'produtos',
			titulo: 'Produtos e preços',
			conteudo: (
				<>
					<p>
						As fotos são ilustrativas e as cores podem variar conforme a tela.
						Os preços e a disponibilidade podem mudar sem aviso. Vale o preço
						exibido no momento em que o pedido é finalizado.
					</p>
					<p>
						Em caso de erro evidente de preço, podemos cancelar o pedido e
						reembolsar o valor pago.
					</p>
				</>
			),
		},
		{
			id: 'pedidos',
			titulo: 'Pedidos e pagamento',
			conteudo: (
				<p>
					Depois de finalizado, o pedido fica aguardando a confirmação do
					pagamento. As peças ficam reservadas durante esse período. Pedidos sem
					pagamento confirmado podem ser cancelados.
				</p>
			),
		},
		{
			id: 'entrega-trocas',
			titulo: 'Entrega, trocas e devoluções',
			conteudo: (
				<p>
					As regras de entrega estão na{' '}
					<Link to="/politica-de-frete">Política de frete</Link>, e as de trocas
					e devoluções na <Link to="/politica-de-troca">Política de troca</Link>
					.
				</p>
			),
		},
		{
			id: 'uso',
			titulo: 'Uso do site',
			conteudo: (
				<>
					<p>Não é permitido:</p>
					<ul>
						<li>Tentar acessar áreas restritas ou contas de outras pessoas.</li>
						<li>
							Explorar falhas de segurança ou tentar burlar as regras da loja.
						</li>
						<li>
							Sobrecarregar o site ou usar programas para fazer compras ou
							acessos automáticos.
						</li>
					</ul>
					<p>Contas envolvidas nessas práticas podem ser bloqueadas.</p>
				</>
			),
		},
		{
			id: 'propriedade',
			titulo: 'Propriedade intelectual',
			conteudo: (
				<p>
					A marca, a logo, as fotos, os textos e as estampas da Void Clothing
					são protegidos por direitos de propriedade intelectual e não podem ser
					usados sem autorização.
				</p>
			),
		},
		{
			id: 'privacidade',
			titulo: 'Privacidade',
			conteudo: (
				<p>
					O tratamento dos seus dados pessoais está descrito na{' '}
					<Link to="/politica-de-privacidade">Política de privacidade</Link>.
				</p>
			),
		},
		{
			id: 'alteracoes',
			titulo: 'Alterações nestes termos',
			conteudo: (
				<p>
					Estes termos podem ser atualizados. A versão em vigor é sempre a
					publicada nesta página, com a data da última atualização no topo.
				</p>
			),
		},
		{
			id: 'legislacao',
			titulo: 'Legislação aplicável',
			conteudo: (
				<p>
					Estes termos seguem as leis brasileiras, em especial o Código de
					Defesa do Consumidor. Fica eleito o foro do domicílio do consumidor
					para resolver eventuais conflitos.
				</p>
			),
		},
	],
};
