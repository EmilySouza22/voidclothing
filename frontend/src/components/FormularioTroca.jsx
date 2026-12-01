import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api, { mensagemErro } from '../api/api';
import { useAuth } from '../context/AuthContext';

// Mesmos prazos e regras do backend (quem decide de verdade é o servidor)
const MOTIVOS = {
    arrependimento: {
        rotulo: 'Desisti da compra',
        prazo: 'até 7 dias após a entrega',
        tipos: ['devolucao'],
    },
    tamanho_cor: {
        rotulo: 'Tamanho ou cor',
        prazo: 'até 30 dias após a entrega',
        tipos: ['troca'],
    },
    defeito: {
        rotulo: 'Defeito ou produto errado',
        prazo: 'até 90 dias após a entrega',
        tipos: ['troca', 'devolucao'],
    },
};

const TIPOS = {
    troca: 'Trocar por outra peça',
    devolucao: 'Devolver e receber o reembolso',
};

const STATUS = {
    em_analise: 'Em análise',
    aprovada: 'Aprovada',
    recusada: 'Recusada',
    concluida: 'Concluída',
};

const VAZIO = {
    pedidoItemId: null,
    motivo: '',
    tipo: '',
    quantidade: 1,
    preferencia: '',
    descricao: '',
};

// "2026-12-01 15:38:24" -> "01/12/2026"
function dataBR(texto) {
    const [ano, mes, dia] = String(texto).slice(0, 10).split('-');
    return `${dia}/${mes}/${ano}`;
}

export default function FormularioTroca() {
    const { estaLogado } = useAuth();
    const location = useLocation();

    const [itens, setItens] = useState([]);
    const [solicitacoes, setSolicitacoes] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erroCarga, setErroCarga] = useState('');
    const [tentativa, setTentativa] = useState(0);
    const [campos, setCampos] = useState(VAZIO);
    const [erro, setErro] = useState('');
    const [enviando, setEnviando] = useState(false);
    const [enviada, setEnviada] = useState(null);

    useEffect(() => {
        if (!estaLogado) return undefined;
        const controle = new AbortController();
        setCarregando(true);
        setErroCarga('');

        Promise.all([
            api.get('/trocas/itens', { signal: controle.signal }),
            api.get('/trocas', { signal: controle.signal }),
        ])
            .then(([respItens, respLista]) => {
                setItens(respItens.data);
                setSolicitacoes(respLista.data);
            })
            .catch((e) => {
                if (!controle.signal.aborted) setErroCarga(mensagemErro(e));
            })
            .finally(() => {
                if (!controle.signal.aborted) setCarregando(false);
            });

        return () => controle.abort();
    }, [estaLogado, tentativa]);

    const item = itens.find((i) => i.pedidoItemId === campos.pedidoItemId);
    const regra = MOTIVOS[campos.motivo];

    function escolherItem(id) {
        setCampos({ ...VAZIO, pedidoItemId: id });
        setErro('');
    }

    function escolherMotivo(motivo) {
        const tipos = MOTIVOS[motivo].tipos;
        // Quando só existe uma opção (troca ou devolução), já deixa marcada
        setCampos((c) => ({ ...c, motivo, tipo: tipos.length === 1 ? tipos[0] : '' }));
        setErro('');
    }

    function alterar(campo, valor) {
        setCampos((c) => ({ ...c, [campo]: valor }));
        setErro('');
    }

    async function enviar(e) {
        e.preventDefault();
        if (!item) return setErro('Escolha o produto.');
        if (!regra) return setErro('Escolha o motivo.');
        if (!campos.tipo) return setErro('Escolha entre troca e devolução.');
        if (campos.motivo === 'tamanho_cor' && !campos.preferencia.trim())
            return setErro('Informe o tamanho ou a cor que você quer.');
        if (campos.motivo === 'defeito' && campos.descricao.trim().length < 10)
            return setErro('Descreva o defeito (pelo menos 10 caracteres).');

        setEnviando(true);
        try {
            const { data } = await api.post('/trocas', {
                pedidoItemId: item.pedidoItemId,
                quantidade: Number(campos.quantidade),
                motivo: campos.motivo,
                tipo: campos.tipo,
                preferencia: campos.preferencia,
                descricao: campos.descricao,
            });
            setEnviada(data.id);
            setCampos(VAZIO);
            setTentativa((t) => t + 1);
        } catch (falha) {
            setErro(mensagemErro(falha));
        } finally {
            setEnviando(false);
        }
    }

    if (!estaLogado) {
        return (
            <section className="troca" aria-labelledby="troca-titulo">
                <h2 id="troca-titulo" className="trocas__titulo">
                    Solicitar troca ou devolução
                </h2>
                <p className="troca__texto">
                    Entre na sua conta para escolher o produto do seu pedido.
                </p>
                <Link
                    to="/login"
                    state={{ from: { pathname: location.pathname } }}
                    className="documento__botao"
                >
                    Entrar para solicitar
                </Link>
            </section>
        );
    }

    let conteudo;
    if (carregando) {
        conteudo = <p className="troca__texto">Carregando seus pedidos...</p>;
    } else if (erroCarga) {
        conteudo = (
            <p className="troca__erro" role="alert">
                {erroCarga}{' '}
                <button type="button" onClick={() => setTentativa((t) => t + 1)}>
                    Tentar de novo
                </button>
            </p>
        );
    } else if (itens.length === 0) {
        conteudo = (
            <p className="troca__texto">
                Nenhum produto pode ser trocado agora. Aparecem aqui os itens de pedidos
                já entregues que ainda estão dentro do prazo.
            </p>
        );
    } else {
        conteudo = (
            <form className="troca__form" onSubmit={enviar} noValidate>
                <fieldset className="troca__grupo">
                    <legend>1. Qual produto?</legend>
                    <div className="troca__produtos">
                        {itens.map((i) => (
                            <label
                                key={i.pedidoItemId}
                                className={`troca__produto${campos.pedidoItemId === i.pedidoItemId ? ' ativo' : ''}`}
                            >
                                <input
                                    type="radio"
                                    name="produto"
                                    checked={campos.pedidoItemId === i.pedidoItemId}
                                    onChange={() => escolherItem(i.pedidoItemId)}
                                />
                                <img
                                    src={i.imagem || '/assets/img/produtos/modelo2-void.png'}
                                    alt=""
                                />
                                <span>
                                    <strong>{i.nome}</strong>
                                    <small>
                                        Tamanho {i.tamanho} · {i.cor} · Pedido #{i.pedidoId}
                                    </small>
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>

                {item && (
                    <fieldset className="troca__grupo">
                        <legend>2. Qual o motivo?</legend>
                        <div className="troca__opcoes">
                            {item.motivos.map((m) => (
                                <label key={m} className="troca__opcao">
                                    <input
                                        type="radio"
                                        name="motivo"
                                        checked={campos.motivo === m}
                                        onChange={() => escolherMotivo(m)}
                                    />
                                    <span>
                                        {MOTIVOS[m].rotulo}
                                        <small>{MOTIVOS[m].prazo}</small>
                                    </span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                )}

                {item && regra && (
                    <fieldset className="troca__grupo">
                        <legend>3. O que você prefere?</legend>
                        <div className="troca__opcoes">
                            {regra.tipos.map((t) => (
                                <label key={t} className="troca__opcao">
                                    <input
                                        type="radio"
                                        name="tipo"
                                        checked={campos.tipo === t}
                                        onChange={() => alterar('tipo', t)}
                                    />
                                    <span>{TIPOS[t]}</span>
                                </label>
                            ))}
                        </div>

                        <div className="troca__campos">
                            {item.quantidadeDisponivel > 1 && (
                                <label className="troca__campo">
                                    Quantidade
                                    <select
                                        value={campos.quantidade}
                                        onChange={(e) => alterar('quantidade', e.target.value)}
                                    >
                                        {Array.from({ length: item.quantidadeDisponivel }, (_, n) => (
                                            <option key={n + 1} value={n + 1}>
                                                {n + 1}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            )}

                            {campos.motivo === 'tamanho_cor' && (
                                <label className="troca__campo">
                                    Tamanho ou cor que você quer
                                    <input
                                        type="text"
                                        maxLength={80}
                                        placeholder="Ex.: tamanho G, cor cinza"
                                        value={campos.preferencia}
                                        onChange={(e) => alterar('preferencia', e.target.value)}
                                    />
                                </label>
                            )}

                            <label className="troca__campo troca__campo--largo">
                                {campos.motivo === 'defeito'
                                    ? 'Descreva o defeito'
                                    : 'Observações (opcional)'}
                                <textarea
                                    rows={3}
                                    maxLength={500}
                                    value={campos.descricao}
                                    onChange={(e) => alterar('descricao', e.target.value)}
                                />
                            </label>
                        </div>
                    </fieldset>
                )}

                {erro && (
                    <p className="troca__erro" role="alert">
                        {erro}
                    </p>
                )}

                <button
                    type="submit"
                    className="documento__botao"
                    disabled={enviando || !item || !campos.tipo}
                >
                    {enviando ? 'Enviando...' : 'Enviar solicitação'}
                </button>
            </form>
        );
    }

    return (
        <section className="troca" aria-labelledby="troca-titulo">
            <h2 id="troca-titulo" className="trocas__titulo">
                Solicitar troca ou devolução
            </h2>

            {enviada && (
                <p className="troca__sucesso" role="status">
                    Solicitação #{enviada} enviada! A equipe vai analisar e responder pelo
                    seu e-mail.
                </p>
            )}

            {conteudo}

            {solicitacoes.length > 0 && (
                <div className="troca__historico">
                    <h3>Minhas solicitações</h3>
                    <ul>
                        {solicitacoes.map((s) => (
                            <li key={s.id}>
                                <span>
                                    <strong>#{s.id}</strong> · {s.nome} ({s.tamanho}) ·{' '}
                                    {s.tipo === 'troca' ? 'Troca' : 'Devolução'} · {dataBR(s.criado_em)}
                                </span>
                                <span className={`troca__status troca__status--${s.status}`}>
                                    {STATUS[s.status]}
                                </span>
                                {s.resposta && (
                                    <p className="troca__resposta">
                                        <strong>Resposta da Void:</strong> {s.resposta}
                                    </p>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </section>
    );
}