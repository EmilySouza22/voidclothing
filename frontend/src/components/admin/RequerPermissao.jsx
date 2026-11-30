import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function RequerPermissao({ permissao, children }) {
	const { usuario, pode } = useAuth();

	if (!usuario || !Array.isArray(usuario.permissoes)) {
		return <p className="admin__carregando">Carregando...</p>;
	}

	if (!pode(permissao)) {
		return (
			<div className="admin__sem-acesso">
				<h1>Acesso restrito</h1>
				<p>Seu cargo não tem permissão para acessar esta área.</p>
				<Link to="/admin" className="admin__botao">
					Voltar ao painel
				</Link>
			</div>
		);
	}

	return children;
}
