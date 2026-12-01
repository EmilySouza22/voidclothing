import '../../styles/admin-pedidos.css';
import '../../styles/admin-trocas.css';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { mensagemErro } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import ModalAdmin from '../../components/admin/ModalAdmin';
import { dataBR } from '../../constants/pedidos';

// Reaproveita as cores de status da tela de Pedidos (classes ap__status--*)
const STATUS = {
    em_analise: { texto: 'Em análise', tipo: 'pendente' },
    aprovada: { texto: 'Aprovada', tipo: 'transito' },
    concluida: { texto: 'Concluída', tipo: 'entregue' },
    recusada: { texto: 'Recusada', tipo: 'cancelado' },
};

const MOTIVOS = {
    arrependimento: 'Desistência (7 dias)',
    tamanho_cor: 'Tamanho ou cor',
    defeito: 'Defeito',
};

const TIPOS = { troca: 'Troca', devolucao: 'Devolução' };

// Ações possíveis em cada status (o backend confere a mesma regra)
const ACOES = {
    em_analise: [
        { status: 'aprovada', rotulo: 'Aprovar' },
        { status: 'recusada', rotulo: 'Recusar', perigo: true },
    ],
    aprovada: [
        { status: 'concluida', rotulo: 'Marcar como concluída' },
        { status: 'recusada', rotulo: 'Recusar', perigo: true },
    ],
    concluida: [],
    recusada: [],
};

const ABAS = [
    { valor: '', rotulo: 'Todas' },
    ...Object.entries(STATUS).map(([valor, s]) => ({ valor, rotulo: s.texto })),
];
const PROIBIDOS_BUSCA = /[^\p{L}\p{N} .@_+#-]/gu;

function DetalheTroca({ troca, podeResponder, onAtualizada, onFechar }) {
    const [resposta, setResposta] = useState(troca.resposta || '');
    const [erro, setErro] = useState('');
    const [enviando, setEnviando] = useState(false);
    const acoes = podeResponder ? ACOES[troca.status] : [];

    async function responder(status) {
        if (enviando) return;
        if (status === 'recusada' && resposta.trim().length < 5) {
            setErro('Explique ao cliente o motivo da recusa.');
            return;
        }
        setEnviando(true);
        setErro('');
        try {
            const { data } = await api.patch(`/admin/trocas/${troca.id}/status`, {
                status,
                resposta,
            });
            onAtualizada(data);
        } catch (e) {
            setErro(mensagemErro(e));
        } finally {
            setEnviando(false);
        }
    }

    return (
        <ModalAdmin titulo={`Solicitação #${troca.id}`} onFechar={onFechar}>
            <div className="atr__detalhe">
                <div className="atr__produto">
                    <img
                        src={troca.produto.imagem || '/assets/img/produtos/modelo2-void.png'}
                        alt=""
                    />
                    <div>
                        <strong>{troca.produto.nome}</strong>
                        <span>
                            Tamanho {troca.produto.tamanho} · {troca.produto.cor} ·{' '}
                            {troca.quantidade} un.
                        </span>
                        <Link to={`/admin/pedidos/${troca.pedidoId}`}>
                            Ver pedido #{troca.pedidoId}
                        </Link>
                    </div>
                </div>

                <dl className="atr__dados">
                    <dt>Cliente</dt>
                    <dd>
                        {troca.cliente.nome}
                        <small>{troca.cliente.email}</small>
                    </dd>
                    <dt>Motivo</dt>
                    <dd>{MOTIVOS[troca.motivo]}</dd>
                    <dt>Quer</dt>
                    <dd>{TIPOS[troca.tipo]}</dd>
                    {troca.preferencia && (
                        <>
                            <dt>Preferência</dt>
                            <dd>{troca.preferencia}</dd>
                        </>
                    )}
                    {troca.descricao && (
                        <>
                            <dt>Descrição</dt>
                            <dd>{troca.descricao}</dd>
                        </>
                    )}
                    <dt>Status</dt>
                    <dd>
                        <span className={`ap__status ap__status--${STATUS[troca.status].tipo}`}>
                            {STATUS[troca.status].texto}
                        </span>
                        {troca.respondidoPor && (
                            <small>
                                por {troca.respondidoPor}
                                {troca.atualizadoEm && ` em ${dataBR(troca.atualizadoEm)}`}
                            </small>
                        )}
                    </dd>
                </dl>

                {acoes.length > 0 ? (
                    <>
                        <label className="atr__resposta">
                            Resposta para o cliente{' '}
                            <small>(obrigatória para recusar; aparece na página de Trocas dele)</small>
                            <textarea
                                rows={3}
                                maxLength={500}
                                value={resposta}
                                onChange={(e) => {
                                    setResposta(e.target.value);
                                    setErro('');
                                }}
                                placeholder="Ex.: Aprovada! Envie a peça para o nosso endereço com o número da solicitação."
                            />
                        </label>
                        {erro && (
                            <p className="ap__aviso ap__aviso--erro" role="alert">
                                {erro}
                            </p>
                        )}
                        <div className="atr__acoes">
                            {acoes.map((a) => (
                                <button
                                    key={a.status}
                                    type="button"
                                    className={`ap__botao${a.perigo ? ' ap__botao--perigo' : ''}`}
                                    disabled={enviando}
                                    onClick={() => responder(a.status)}
                                >
                                    {a.rotulo}
                                </button>
                            ))}
                        </div>
                    </>
                ) : (
                    troca.resposta && (
                        <p className="atr__resposta-final">
                            <strong>Resposta enviada:</strong> {troca.resposta}
                        </p>
                    )
                )}

                {!podeResponder && ACOES[troca.status].length > 0 && (
                    <p className="ap__aviso">Seu cargo pode ver, mas não responder solicitações.</p>
                )}
            </div>
        </ModalAdmin>
    );
}

export default function Trocas() {
    const { pode } = useAuth();
    const [params, setParams] = useSearchParams();
    const [dados, setDados] = useState(null);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');
    const [busca, setBusca] = useState('');
    const [aberta, setAberta] = useState(null);
    const [recarregar, setRecarregar] = useState(0);

    const consulta = useMemo(() => {
        const obj = {};
        ['status', 'busca', 'pagina'].forEach((chave) => {
            const valor = params.get(chave);
            if (valor) obj[chave] = valor;
        });
        return obj;
    }, [params]);

    useEffect(() => {
        setBusca(params.get('busca') || '');
    }, [params]);

    useEffect(() => {
        const controle = new AbortController();
        setCarregando(true);
        setErro('');
        api
            .get('/admin/trocas', { params: consulta, signal: controle.signal })
            .then(({ data }) => setDados(data))
            .catch((e) => {
                if (!controle.signal.aborted) setErro(mensagemErro(e));
            })
            .finally(() => {
                if (!controle.signal.aborted) setCarregando(false);
            });
        return () => controle.abort();
    }, [consulta, recarregar]);

    function alterar(mudancas, manterPagina = false) {
        const novos = new URLSearchParams(params);
        Object.entries(mudancas).forEach(([chave, valor]) => {
            if (valor) novos.set(chave, valor);
            else novos.delete(chave);
        });
        if (!manterPagina) novos.delete('pagina');
        setParams(novos);
    }

    function buscar(e) {
        e.preventDefault();
        alterar({ busca: busca.trim() });
    }

    function aoAtualizar(troca) {
        setAberta(troca);
        setRecarregar((n) => n + 1);
    }

    const contagem = dados ? dados.contagem : null;
    const totalGeral = contagem ? Object.values(contagem).reduce((s, n) => s + n, 0) : 0;
    const paginacao = dados ? dados.paginacao : null;

    let conteudo;
    if (erro) {
        conteudo = (
            <p className="ap__aviso ap__aviso--erro" role="alert">
                {erro}{' '}
                <button type="button" className="ap__limpar" onClick={() => setRecarregar((n) => n + 1)}>
                    Tentar de novo
                </button>
            </p>
        );
    } else if (!dados) {
        conteudo = <p className="ap__aviso">Carregando solicitações...</p>;
    } else if (dados.trocas.length === 0) {
        conteudo = <p className="ap__aviso">Nenhuma solicitação encontrada.</p>;
    } else {
        conteudo = (
            <div className="ap__tabela-wrap">
                <table className={`ap__tabela${carregando ? ' carregando' : ''}`}>
                    <thead>
                        <tr>
                            <th scope="col">Nº</th>
                            <th scope="col">Data</th>
                            <th scope="col">Cliente</th>
                            <th scope="col">Produto</th>
                            <th scope="col">Motivo</th>
                            <th scope="col">Quer</th>
                            <th scope="col">Status</th>
                            <th scope="col">
                                <span className="ap__oculto">Ações</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {dados.trocas.map((t) => (
                            <tr key={t.id}>
                                <td>
                                    <button type="button" className="ap__numero atr__link" onClick={() => setAberta(t)}>
                                        #{t.id}
                                    </button>
                                </td>
                                <td>{dataBR(t.criadoEm)}</td>
                                <td>
                                    <span className="ap__cliente">
                                        {t.cliente.nome}
                                        <small>{t.cliente.email}</small>
                                    </span>
                                </td>
                                <td>
                                    <span className="ap__cliente">
                                        {t.produto.nome}
                                        <small>
                                            {t.produto.tamanho} · {t.produto.cor} · Pedido #{t.pedidoId}
                                        </small>
                                    </span>
                                </td>
                                <td>{MOTIVOS[t.motivo]}</td>
                                <td>{TIPOS[t.tipo]}</td>
                                <td>
                                    <span className={`ap__status ap__status--${STATUS[t.status].tipo}`}>
                                        {STATUS[t.status].texto}
                                    </span>
                                </td>
                                <td className="ap__direita">
                                    <button
                                        type="button"
                                        className="ap__ver"
                                        aria-label={`Ver solicitação ${t.id}`}
                                        onClick={() => setAberta(t)}
                                    >
                                        <svg viewBox="0 0 24 24" aria-hidden="true">
                                            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                                            <circle cx="12" cy="12" r="3" />
                                        </svg>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }

    return (
        <div className="ap">
            <header className="admin-pagina__topo">
                <div>
                    <h1 className="admin-pagina__titulo">Trocas e devoluções</h1>
                    <p className="admin-pagina__subtitulo">
                        Analise e responda as solicitações enviadas pelos clientes.
                    </p>
                </div>
            </header>

            <div className="ap__abas" role="tablist" aria-label="Filtrar por status">
                {ABAS.map((aba) => {
                    const ativa = (consulta.status || '') === aba.valor;
                    const quantidade = contagem ? (aba.valor ? contagem[aba.valor] : totalGeral) : null;
                    return (
                        <button
                            key={aba.valor || 'todas'}
                            type="button"
                            role="tab"
                            aria-selected={ativa}
                            className={`ap__aba${ativa ? ' ativa' : ''}`}
                            onClick={() => alterar({ status: aba.valor })}
                        >
                            {aba.rotulo}
                            {quantidade !== null && <span>{quantidade}</span>}
                        </button>
                    );
                })}
            </div>

            <div className="ap__cartao">
                <form className="ap__filtros" onSubmit={buscar} role="search">
                    <label className="ap__campo ap__campo--busca">
                        Buscar
                        <input
                            type="search"
                            value={busca}
                            maxLength={60}
                            placeholder="Nº da solicitação, nº do pedido ou cliente"
                            onChange={(e) =>
                                setBusca(e.target.value.replace(PROIBIDOS_BUSCA, '').slice(0, 60))
                            }
                        />
                    </label>
                    <button type="submit" className="ap__botao">
                        Buscar
                    </button>
                    {(consulta.status || consulta.busca) && (
                        <button type="button" className="ap__limpar" onClick={() => setParams({})}>
                            Limpar filtros
                        </button>
                    )}
                </form>

                {conteudo}

                {paginacao && paginacao.totalPaginas > 1 && !erro && (
                    <nav className="ap__paginas" aria-label="Paginação">
                        <span>
                            Página {paginacao.pagina} de {paginacao.totalPaginas} · {paginacao.total}{' '}
                            solicitações
                        </span>
                        <div>
                            <button
                                type="button"
                                disabled={paginacao.pagina <= 1 || carregando}
                                onClick={() => alterar({ pagina: paginacao.pagina - 1 }, true)}
                            >
                                Anterior
                            </button>
                            <button
                                type="button"
                                disabled={paginacao.pagina >= paginacao.totalPaginas || carregando}
                                onClick={() => alterar({ pagina: paginacao.pagina + 1 }, true)}
                            >
                                Próxima
                            </button>
                        </div>
                    </nav>
                )}
            </div>

            {aberta && (
                <DetalheTroca
                    key={`${aberta.id}-${aberta.status}`}
                    troca={aberta}
                    podeResponder={pode('trocas.responder')}
                    onAtualizada={aoAtualizar}
                    onFechar={() => setAberta(null)}
                />
            )}
        </div>
    );
}