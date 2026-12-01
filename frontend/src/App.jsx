import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import RotaPrivada from './components/RotaPrivada';
import AdminLayout from './components/admin/AdminLayout';
import RequerPermissao from './components/admin/RequerPermissao';
import Home from './pages/Home';
import Catalogo from './pages/Catalogo';
import ProdutoDetalhe from './pages/ProdutoDetalhe';
import Login from './pages/Login';
import Cadastro from './pages/Cadastro';
import Carrinho from './pages/Carrinho';
import Checkout from './pages/Checkout';
import MeusPedidos from './pages/MeusPedidos';
import DetalhePedido from './pages/DetalhePedido';
import MinhaConta from './pages/MinhaConta';
import NotFound from './pages/NotFound';
import AdminProdutoForm from './pages/admin/ProdutoForm';
import AdminColecoes from './pages/admin/Colecoes';
import AdminClienteDetalhe from './pages/admin/ClienteDetalhe';
import AdminFornecedores from './pages/admin/Fornecedores';
import AdminEquipe from './pages/admin/Equipe';
import AdminFinanceiro from './pages/admin/Financeiro';
import AdminConfiguracoes from './pages/admin/Configuracoes';
import EsqueciSenha from './pages/EsqueciSenha';
import RedefinirSenha from './pages/RedefinirSenha';
import AdminPainel from './pages/admin/Painel';
import AdminProdutos from './pages/admin/Produtos';
import AdminEstoque from './pages/admin/Estoque';
import AdminPedidos from './pages/admin/Pedidos';
import AdminClientes from './pages/admin/Clientes';
import Sobre from './pages/Sobre';
import Contato from './pages/Contato';
import Faq from './pages/Faq';
import Favoritos from './pages/Favoritos';
import Enderecos from './pages/Enderecos';
import PaginaDocumento from './components/PaginaDocumento';
import Trocas from './pages/Trocas';
import AdminPedidoDetalhe from './pages/admin/PedidoDetalhe';
import AdminTrocas from './pages/admin/Trocas';
import {
	PRIVACIDADE,
	POLITICA_FRETE,
	POLITICA_TROCA,
	TERMOS,
} from './content/documentos';

const EQUIPE = ['admin', 'funcionario'];

export default function App() {
	return (
		<Routes>
			<Route element={<Layout />}>
				<Route path="/" element={<Home />} />
				<Route path="/catalogo" element={<Catalogo />} />
				<Route path="/produto/:id" element={<ProdutoDetalhe />} />
				<Route path="/login" element={<Login />} />
				<Route path="/recuperar-senha" element={<EsqueciSenha />} />
				<Route path="/redefinir-senha" element={<RedefinirSenha />} />
				<Route path="/cadastro" element={<Cadastro />} />
				<Route path="/sobre" element={<Sobre />} />
				<Route path="/contato" element={<Contato />} />
				<Route path="/faq" element={<Faq />} />
				<Route path="/trocas" element={<Trocas />} />
				<Route
					path="/politica-de-privacidade"
					element={<PaginaDocumento documento={PRIVACIDADE} />}
				/>
				<Route
					path="/politica-de-frete"
					element={<PaginaDocumento documento={POLITICA_FRETE} />}
				/>
				<Route
					path="/politica-de-troca"
					element={<PaginaDocumento documento={POLITICA_TROCA} />}
				/>
				<Route
					path="/termos-de-servico"
					element={<PaginaDocumento documento={TERMOS} />}
				/>

				<Route element={<RotaPrivada />}>
					<Route path="/carrinho" element={<Carrinho />} />
					<Route path="/checkout" element={<Checkout />} />
					<Route path="/meus-pedidos" element={<MeusPedidos />} />
					<Route path="/meus-pedidos/:id" element={<DetalhePedido />} />
					<Route path="/minha-conta" element={<MinhaConta />} />
					<Route path="/minha-conta/favoritos" element={<Favoritos />} />
					<Route path="/minha-conta/enderecos" element={<Enderecos />} />
				</Route>

				<Route path="*" element={<NotFound />} />
			</Route>
			<Route element={<RotaPrivada perfis={EQUIPE} />}>
				<Route element={<AdminLayout />}>
					<Route
						path="/admin"
						element={
							<RequerPermissao permissao="dashboard.ver">
								<AdminPainel />
							</RequerPermissao>
						}
					/>
					<Route
						path="/admin/pedidos"
						element={
							<RequerPermissao permissao="pedidos.ver">
								<AdminPedidos />
							</RequerPermissao>
						}
					/>
					<Route
						path="/admin/trocas"
						element={
							<RequerPermissao permissao="trocas.ver">
								<AdminTrocas />
							</RequerPermissao>
						}
					/>
					<Route
						path="/admin/pedidos/:id"
						element={
							<RequerPermissao permissao="pedidos.ver">
								<AdminPedidoDetalhe />
							</RequerPermissao>
						}
					/>
					<Route
						path="/admin/produtos"
						element={
							<RequerPermissao permissao="produtos.ver">
								<AdminProdutos />
							</RequerPermissao>
						}
					/>
					<Route
						path="/admin/produtos/novo"
						element={
							<RequerPermissao permissao="produtos.editar">
								<AdminProdutoForm />
							</RequerPermissao>
						}
					/>
					<Route
						path="/admin/produtos/:id"
						element={
							<RequerPermissao permissao="produtos.ver">
								<AdminProdutoForm />
							</RequerPermissao>
						}
					/>
					<Route
						path="/admin/estoque"
						element={
							<RequerPermissao permissao="estoque.ver">
								<AdminEstoque />
							</RequerPermissao>
						}
					/>
					<Route
						path="/admin/colecoes"
						element={
							<RequerPermissao permissao="catalogo.editar">
								<AdminColecoes />
							</RequerPermissao>
						}
					/>
					<Route
						path="/admin/clientes"
						element={
							<RequerPermissao permissao="clientes.ver">
								<AdminClientes />
							</RequerPermissao>
						}
					/>
					<Route
						path="/admin/clientes/:id"
						element={
							<RequerPermissao permissao="clientes.ver">
								<AdminClienteDetalhe />
							</RequerPermissao>
						}
					/>
					<Route
						path="/admin/equipe"
						element={
							<RequerPermissao permissao="equipe.gerenciar">
								<AdminEquipe />
							</RequerPermissao>
						}
					/>
					<Route
						path="/admin/financeiro"
						element={
							<RequerPermissao permissao="financeiro.ver">
								<AdminFinanceiro />
							</RequerPermissao>
						}
					/>
					<Route
						path="/admin/fornecedores"
						element={
							<RequerPermissao permissao="fornecedores.ver">
								<AdminFornecedores />
							</RequerPermissao>
						}
					/>
					<Route
						path="/admin/configuracoes"
						element={
							<RequerPermissao permissao="configuracoes.gerenciar">
								<AdminConfiguracoes />
							</RequerPermissao>
						}
					/>
				</Route>
			</Route>
		</Routes>
	);
}