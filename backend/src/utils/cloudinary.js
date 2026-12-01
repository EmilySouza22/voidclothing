const cloudinary = require('cloudinary').v2;

cloudinary.config({
	cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
	api_key: process.env.CLOUDINARY_API_KEY,
	api_secret: process.env.CLOUDINARY_API_SECRET,
	secure: true,
});

const PADRAO_LOCAL = /^\/assets\/img\/[a-z0-9/_.-]+\.(png|jpe?g|webp)$/i;
const PADRAO_CAMINHO_CLOUDINARY = /^[A-Za-z0-9/_.,:-]+$/;

function configurado() {
	return Boolean(
		process.env.CLOUDINARY_CLOUD_NAME &&
		process.env.CLOUDINARY_API_KEY &&
		process.env.CLOUDINARY_API_SECRET,
	);
}

function enviarImagem(buffer, pasta) {
	return new Promise((resolve, reject) => {
		const envio = cloudinary.uploader.upload_stream(
			{
				folder: `voidclothing/${pasta}`,
				resource_type: 'image',
				allowed_formats: ['jpg', 'png', 'webp'],
				unique_filename: true,
				use_filename: false,
				overwrite: false,
				transformation: [{ width: 1600, height: 1600, crop: 'limit' }],
			},
			(erro, resultado) => (erro ? reject(erro) : resolve(resultado)),
		);
		envio.end(buffer);
	});
}

function urlImagemValida(url) {
	if (typeof url !== 'string' || url.length > 255) return false;
	if (PADRAO_LOCAL.test(url) && !url.includes('..')) return true;
	if (!process.env.CLOUDINARY_CLOUD_NAME) return false;
	const prefixo = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`;
	return (
		url.startsWith(prefixo) &&
		PADRAO_CAMINHO_CLOUDINARY.test(url.slice(prefixo.length))
	);
}

function publicIdDaUrl(url) {
	if (typeof url !== 'string' || !process.env.CLOUDINARY_CLOUD_NAME)
		return null;
	const prefixo = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`;
	if (!url.startsWith(prefixo)) return null;
	const caminho = url.slice(prefixo.length).replace(/^v\d+\//, '');
	const id = caminho.replace(/\.[a-z0-9]+$/i, '');
	return id.startsWith('voidclothing/') && !id.includes('..') ? id : null;
}

async function apagarImagem(url) {
	if (!configurado()) return;
	const id = publicIdDaUrl(url);
	if (!id) return;
	try {
		await cloudinary.uploader.destroy(id, {
			resource_type: 'image',
			invalidate: true,
		});
	} catch (erro) {
		console.error('Erro ao apagar imagem do Cloudinary:', erro.message);
	}
}

module.exports = { configurado, enviarImagem, urlImagemValida, apagarImagem };
