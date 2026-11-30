import { Link } from 'react-router-dom';
import Icone from './IconeConta';
import {
	STATUS,
	STATUS_PADRAO,
	dataBR,
	formatoPreco,
} from '../constants/pedidos';

export default function ListaPedidos({ pedidos }) {
	return (
		<ul className="conta__lista">
			{pedidos.map((p) => {
				const status = STATUS[p.status] || STATUS_PADRAO;
				return (
					<li key={p.id} className="conta__pedido">
						<div className="conta__pedido-img">
							{p.imagem_url && (
								<img
									src={p.imagem_url}
									alt=""
									loading="lazy"
									decoding="async"
									onError={(e) => {
										e.currentTarget.hidden = true;
									}}
								/>
							)}
						</div>

						<div className="conta__pedido-info">
							<strong>Pedido #{p.id}</strong>
							<span>
								{dataBR(p.criado_em)} · {formatoPreco.format(Number(p.total))}
							</span>
						</div>

						<span className={`conta__status conta__status--${status.tipo}`}>
							{status.texto}
						</span>

						<Link
							className="conta__detalhes"
							to={`/meus-pedidos/${encodeURIComponent(p.id)}`}
						>
							Ver detalhes
							<Icone nome="seta" />
						</Link>
					</li>
				);
			})}
		</ul>
	);
}
