import '../../styles/admin-pedidos.css';
import '../../styles/admin-produtos.css';
import { useEffect, useState } from 'react';
import api, { mensagemErro } from '../../api/api';
import { formatoPreco } from '../../constants/pedidos';
import { limparPreco, precoParaTexto, textoParaPreco } from '../../utils/preco';

const REGIOES = [
	['sudeste', 'Sudeste'],
	['sul', 'Sul'],
	['centroOeste', 'Centro-Oeste'],
	['nordeste', 'Nordeste'],
	['norte', 'Norte'],
];

const REDES = [
	['instagramUrl', 'Instagram', 'https://www.instagram.com/voidclothing'],
	['tiktokUrl', 'TikTok', 'https://www.tiktok.com/@voidclothing'],
	['xUrl', 'X', 'https://x.com/voidclothing'],
];

const PROIBIDOS_NOME = /[^\p{L}\p{N} .&-]/gu;

function dataHora(valor) {
	if (!valor) return '';
	const data = new Date(String(valor).replace(' ', 'T'));
	return Number.isNaN(data.getTime())
		? ''
		: data.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function paraCampos(dados) {
	return {
		nomeLoja: dados.nomeLoja || '',
		cnpj: dados.cnpj || '',
		emailSac: dados.emailSac || '',
		telefone: dados.telefone || '',
		whatsapp: dados.whatsapp ? dados.whatsapp.replace(/^55/, '') : '',
		instagramUrl: dados.instagramUrl || '',
		tiktokUrl: dados.tiktokUrl || '',
		xUrl: dados.xUrl || '',
		fretes: Object.fromEntries(
			REGIOES.map(([chave]) => [chave, precoParaTexto(dados.fretes[chave])]),
		),
		freteGratisAtivo: dados.freteGratisMinimo !== null,
		freteGratisMinimo:
			dados.freteGratisMinimo !== null
				? precoParaTexto(dados.freteGratisMinimo)
				: '',
	};
}

export default function Configuracoes() {
	const [campos, setCampos] = useState(null);
	const [info, setInfo] = useState(null);
	const [erro, setErro] = useState('');
	const [aviso, setAviso] = useState(null);
	const [enviando, setEnviando] = useState(false);

	useEffect(() => {
		const controle = new AbortController();
		api
			.get('/admin/configuracoes', { signal: controle.signal })
			.then(({ data }) => {
				setCampos(paraCampos(data));
				setInfo({
					atualizadoEm: data.atualizadoEm,
					atualizadoPor: data.atualizadoPor,
				});
			})
			.catch((e) => {
				if (!controle.signal.aborted) setErro(mensagemErro(e));
			});
		return () => controle.abort();
	}, []);

	const alterar = (campo, valor) =>
		setCampos((c) => ({ ...c, [campo]: valor }));
	const alterarFrete = (regiao, valor) =>
		setCampos((c) => ({ ...c, fretes: { ...c.fretes, [regiao]: valor } }));

	async function salvar(e) {
		e.preventDefault();
		if (enviando) return;

		const fretes = Object.fromEntries(
			REGIOES.map(([chave]) => [chave, textoParaPreco(campos.fretes[chave])]),
		);
		if (Object.values(fretes).some((valor) => valor === null)) {
			setAviso({
				tipo: 'erro',
				texto: 'Preencha o valor do frete de todas as regiões.',
			});
			return;
		}

		const freteGratisMinimo = campos.freteGratisAtivo
			? textoParaPreco(campos.freteGratisMinimo)
			: null;
		if (campos.freteGratisAtivo && !freteGratisMinimo) {
			setAviso({
				tipo: 'erro',
				texto: 'Informe o valor mínimo para o frete grátis.',
			});
			return;
		}

		const corpo = {
			nomeLoja: campos.nomeLoja.trim(),
			cnpj: campos.cnpj || null,
			emailSac: campos.emailSac.trim().toLowerCase(),
			telefone: campos.telefone || null,
			whatsapp: campos.whatsapp ? `55${campos.whatsapp}` : null,
			instagramUrl: campos.instagramUrl.trim() || null,
			tiktokUrl: campos.tiktokUrl.trim() || null,
			xUrl: campos.xUrl.trim() || null,
			fretes,
			freteGratisMinimo,
		};

		setEnviando(true);
		setAviso(null);
		try {
			const { data } = await api.put('/admin/configuracoes', corpo);
			setCampos(paraCampos(data));
			setInfo({
				atualizadoEm: data.atualizadoEm,
				atualizadoPor: data.atualizadoPor,
			});
			setAviso({
				tipo: 'sucesso',
				texto: 'Configurações salvas. O checkout já usa os novos valores.',
			});
		} catch (falha) {
			setAviso({ tipo: 'erro', texto: mensagemErro(falha) });
		} finally {
			setEnviando(false);
		}
	}

	if (erro || !campos) {
		return (
			<div className="ap">
				<p
					className={`ap__aviso${erro ? ' ap__aviso--erro' : ''}`}
					role={erro ? 'alert' : undefined}
				>
					{erro || 'Carregando configurações...'}
				</p>
			</div>
		);
	}

	const minimoTexto = textoParaPreco(campos.freteGratisMinimo);

	return (
		<div className="ap">
			<header className="admin-pagina__topo">
				<div>
					<h1 className="admin-pagina__titulo">Configurações</h1>
					<p className="admin-pagina__subtitulo">
						{info && info.atualizadoPor
							? `Última alteração em ${dataHora(info.atualizadoEm)} por ${info.atualizadoPor}.`
							: 'Dados da loja, contato, redes sociais e frete.'}
					</p>
				</div>
			</header>

			{aviso && (
				<p
					className={`ap__retorno ap__retorno--${aviso.tipo}`}
					role={aviso.tipo === 'erro' ? 'alert' : 'status'}
				>
					{aviso.texto}
				</p>
			)}

			<form className="ap__grade" onSubmit={salvar} noValidate>
				<div className="ap__coluna">
					<section className="ap__cartao ap__bloco" aria-labelledby="cf-loja">
						<h2 id="cf-loja">Dados da loja</h2>
						<div className="apr__campos apr__campos--dois">
							<label className="ap__campo">
								Nome da loja
								<input
									type="text"
									value={campos.nomeLoja}
									maxLength={60}
									onChange={(e) =>
										alterar(
											'nomeLoja',
											e.target.value.replace(PROIBIDOS_NOME, '').slice(0, 60),
										)
									}
								/>
							</label>
							<label className="ap__campo">
								CNPJ
								<input
									type="text"
									inputMode="numeric"
									placeholder="Somente números"
									value={campos.cnpj}
									maxLength={14}
									onChange={(e) =>
										alterar(
											'cnpj',
											e.target.value.replace(/\D/g, '').slice(0, 14),
										)
									}
								/>
							</label>
						</div>
					</section>

					<section
						className="ap__cartao ap__bloco"
						aria-labelledby="cf-contato"
					>
						<h2 id="cf-contato">Contato</h2>
						<div className="apr__campos">
							<label className="ap__campo apr__campo-largo">
								E-mail do SAC
								<input
									type="email"
									value={campos.emailSac}
									maxLength={150}
									onChange={(e) =>
										alterar(
											'emailSac',
											e.target.value.replace(/\s/g, '').slice(0, 150),
										)
									}
								/>
							</label>
							<label className="ap__campo">
								Telefone
								<input
									type="tel"
									inputMode="numeric"
									placeholder="DDD + número"
									value={campos.telefone}
									maxLength={11}
									onChange={(e) =>
										alterar(
											'telefone',
											e.target.value.replace(/\D/g, '').slice(0, 11),
										)
									}
								/>
							</label>
							<label className="ap__campo">
								WhatsApp
								<input
									type="tel"
									inputMode="numeric"
									placeholder="DDD + número"
									value={campos.whatsapp}
									maxLength={11}
									onChange={(e) =>
										alterar(
											'whatsapp',
											e.target.value.replace(/\D/g, '').slice(0, 11),
										)
									}
								/>
							</label>
						</div>
					</section>

					<section className="ap__cartao ap__bloco" aria-labelledby="cf-redes">
						<h2 id="cf-redes">Redes sociais</h2>
						<p className="apr__nota">
							Use o endereço completo do perfil, começando com https://. Deixe
							em branco para não exibir.
						</p>
						<div className="apr__campos">
							{REDES.map(([chave, rotulo, exemplo]) => (
								<label key={chave} className="ap__campo apr__campo-largo">
									{rotulo}
									<input
										type="url"
										placeholder={exemplo}
										value={campos[chave]}
										maxLength={255}
										onChange={(e) =>
											alterar(
												chave,
												e.target.value.replace(/\s/g, '').slice(0, 255),
											)
										}
									/>
								</label>
							))}
						</div>
					</section>
				</div>

				<div className="ap__coluna">
					<section className="ap__cartao ap__bloco" aria-labelledby="cf-frete">
						<h2 id="cf-frete">Frete por região</h2>
						<div className="apr__campos apr__campos--dois">
							{REGIOES.map(([chave, rotulo]) => (
								<label key={chave} className="ap__campo">
									{rotulo} (R$)
									<input
										type="text"
										inputMode="decimal"
										placeholder="0,00"
										value={campos.fretes[chave]}
										onChange={(e) =>
											alterarFrete(chave, limparPreco(e.target.value))
										}
									/>
								</label>
							))}
						</div>
					</section>

					<section className="ap__cartao ap__bloco" aria-labelledby="cf-gratis">
						<h2 id="cf-gratis">Frete grátis</h2>
						<label className="am__check">
							<input
								type="checkbox"
								checked={campos.freteGratisAtivo}
								onChange={(e) => alterar('freteGratisAtivo', e.target.checked)}
							/>
							Oferecer frete grátis acima de um valor
						</label>
						{campos.freteGratisAtivo && (
							<label className="ap__campo">
								Valor mínimo em produtos (R$)
								<input
									type="text"
									inputMode="decimal"
									placeholder="249,90"
									value={campos.freteGratisMinimo}
									onChange={(e) =>
										alterar('freteGratisMinimo', limparPreco(e.target.value))
									}
								/>
							</label>
						)}
						<p className="ap__nota">
							{campos.freteGratisAtivo && minimoTexto
								? `Compras a partir de ${formatoPreco.format(minimoTexto)} não pagam frete.`
								: 'O frete será cobrado em todas as compras.'}
						</p>
					</section>

					<button
						type="submit"
						className="ap__botao apr__salvar"
						disabled={enviando}
					>
						{enviando ? 'Salvando...' : 'Salvar configurações'}
					</button>
				</div>
			</form>
		</div>
	);
}
