import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import RotaPrivada from './components/RotaPrivada';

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
import Exemplo from './pages/Exemplo';
import PaginaEmConstrucao from './components/PaginaEmConstrucao';
import NotFound from './pages/NotFound';

import AdminPainel from './pages/admin/Painel';
import AdminProdutos from './pages/admin/Produtos';
import AdminCategorias from './pages/admin/Categorias';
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
				<Route path="/cadastro" element={<Cadastro />} />
				<Route path="/exemplo" element={<Exemplo />} />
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

				<Route element={<RotaPrivada perfis={EQUIPE} />}>
					<Route path="/admin" element={<AdminPainel />} />
					<Route path="/admin/produtos" element={<AdminProdutos />} />
					<Route path="/admin/categorias" element={<AdminCategorias />} />
					<Route path="/admin/estoque" element={<AdminEstoque />} />
					<Route path="/admin/pedidos" element={<AdminPedidos />} />
					<Route path="/admin/clientes" element={<AdminClientes />} />
				</Route>

				<Route path="*" element={<NotFound />} />
			</Route>
		</Routes>
	);
}
