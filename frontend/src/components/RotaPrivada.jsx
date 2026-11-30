import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RotaPrivada({ perfis }) {
	const { estaLogado, usuario } = useAuth();
	const location = useLocation();

	if (!estaLogado) {
		return (
			<Navigate
				to="/login"
				replace
				state={{ from: { pathname: location.pathname } }}
			/>
		);
	}

	if (perfis && !perfis.includes(usuario.perfil)) {
		return <Navigate to="/" replace />;
	}

	return <Outlet />;
}
