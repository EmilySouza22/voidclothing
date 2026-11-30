const multer = require('multer');
const { configurado, enviarImagem } = require('../utils/cloudinary');

const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];
const PASTAS = ['produtos', 'colecoes'];
const ASSINATURA_PNG = Buffer.from([
	0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

const receber = multer({
	storage: multer.memoryStorage(),
	limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 2 },
	fileFilter: (req, arquivo, aceitar) =>
		aceitar(null, TIPOS.includes(arquivo.mimetype)),
}).single('imagem');

function assinaturaValida(buffer) {
	if (!buffer || buffer.length < 12) return false;
	const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
	const png = buffer.subarray(0, 8).equals(ASSINATURA_PNG);
	const webp =
		buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
		buffer.subarray(8, 12).toString('ascii') === 'WEBP';
	return jpeg || png || webp;
}

function enviar(req, res) {
	if (!configurado()) {
		return res
			.status(503)
			.json({ erro: 'O envio de imagens não está configurado.' });
	}

	return receber(req, res, async (erro) => {
		if (erro) {
			if (erro.code === 'LIMIT_FILE_SIZE') {
				return res
					.status(413)
					.json({ erro: 'A imagem deve ter no máximo 2 MB.' });
			}
			return res.status(400).json({ erro: 'Envio inválido.' });
		}

		if (!req.file || !assinaturaValida(req.file.buffer)) {
			return res
				.status(400)
				.json({ erro: 'Envie uma imagem JPG, PNG ou WEBP.' });
		}

		const pasta = PASTAS.includes(req.body && req.body.pasta)
			? req.body.pasta
			: 'produtos';

		try {
			const resultado = await enviarImagem(req.file.buffer, pasta);
			return res.status(201).json({ url: resultado.secure_url });
		} catch (falha) {
			console.error('Erro ao enviar imagem para o Cloudinary:', falha);
			return res
				.status(502)
				.json({ erro: 'Não foi possível enviar a imagem. Tente novamente.' });
		}
	});
}

module.exports = { enviar };
