const express = require('express');
const cors = require('cors');
const routes = require('./routes');

const app = express();
app.set('trust proxy', 1);

const origensPermitidas = (process.env.FRONTEND_URL || '')
	.split(',')
	.map((url) => url.trim())
	.filter(Boolean);

app.use(
	cors({
		origin(origem, retorno) {
			if (!origem || origensPermitidas.includes(origem))
				return retorno(null, true);
			return retorno(new Error('Origem não permitida pelo CORS.'));
		},
		credentials: true,
	}),
);

app.use(express.json({ limit: '20kb' }));

app.use('/api', routes);

app.use('/api', (req, res) => {
	res.status(404).json({ erro: 'Rota não encontrada' });
});

app.use((err, req, res, next) => {
	console.error(err);
	res.status(500).json({ erro: 'Erro interno do servidor' });
});

module.exports = app;
