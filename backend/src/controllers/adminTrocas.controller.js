const pool = require('../config/db');
const { corpoValido } = require('../utils/validacao');
const { registrarAuditoria } = require('../utils/auditoria');

const STATUS = ['em_analise', 'aprovada', 'recusada', 'concluida'];

// Caminho permitido de cada status (não dá para "pular" etapa nem voltar atrás)
const TRANSICOES = {
    em_analise: ['aprovada', 'recusada'],
    aprovada: ['concluida', 'recusada'],
    recusada: [],
    concluida: [],
};

const POR_PAGINA = 20;
const PADRAO_TEXTO = /^[\p{L}\p{N}\p{P}\p{Zs}]*$/u;

function lerPagina(valor) {
    const n = Number(valor);
    return Number.isInteger(n) && n >= 1 && n <= 10000 ? n : 1;
}

function formatar(l) {
    return {
        id: l.id,
        pedidoId: l.pedido_id,
        quantidade: l.quantidade,
        motivo: l.motivo,
        tipo: l.tipo,
        preferencia: l.preferencia,
        descricao: l.descricao,
        status: l.status,
        resposta: l.resposta,
        criadoEm: l.criado_em,
        atualizadoEm: l.atualizado_em,
        respondidoPor: l.respondido_por_nome,
        cliente: { id: l.cliente_id, nome: l.cliente_nome, email: l.cliente_email },
        produto: {
            nome: l.produto_nome,
            imagem: l.imagem_url,
            tamanho: l.tamanho,
            cor: l.cor,
        },
    };
}

const SELECT_TROCA = `
	SELECT st.id, st.pedido_id, st.quantidade, st.motivo, st.tipo, st.preferencia,
	       st.descricao, st.status, st.resposta, st.criado_em, st.atualizado_em,
	       u.id AS cliente_id, u.nome AS cliente_nome, u.email AS cliente_email,
	       pr.nome AS produto_nome, pr.imagem_url, v.tamanho, v.cor,
	       r.nome AS respondido_por_nome
	  FROM solicitacoes_troca st
	  JOIN usuarios u ON u.id = st.cliente_id
	  JOIN pedido_itens pi ON pi.id = st.pedido_item_id
	  JOIN produto_variacoes v ON v.id = pi.variacao_id
	  JOIN produtos pr ON pr.id = v.produto_id
	  LEFT JOIN usuarios r ON r.id = st.respondido_por`;

// GET /api/admin/trocas?status=em_analise&busca=lucas&pagina=1
async function listar(req, res) {
    const status =
        typeof req.query.status === 'string' && STATUS.includes(req.query.status)
            ? req.query.status
            : null;
    const busca =
        typeof req.query.busca === 'string' ? req.query.busca.trim().slice(0, 60) : '';
    const pagina = lerPagina(req.query.pagina);

    const condicoes = [];
    const valores = [];
    if (status) {
        condicoes.push('st.status = ?');
        valores.push(status);
    }
    if (busca) {
        // Número da solicitação, número do pedido, nome ou e-mail do cliente
        const numero = /^#?\d{1,10}$/.test(busca) ? Number(busca.replace('#', '')) : -1;
        condicoes.push('(st.id = ? OR st.pedido_id = ? OR u.nome LIKE ? OR u.email LIKE ?)');
        valores.push(numero, numero, `%${busca}%`, `%${busca}%`);
    }
    const where = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '';

    try {
        const [[{ total }]] = await pool.query(
            `SELECT COUNT(*) AS total
         FROM solicitacoes_troca st
         JOIN usuarios u ON u.id = st.cliente_id
       ${where}`,
            valores,
        );

        const [linhas] = await pool.query(
            `${SELECT_TROCA} ${where}
        ORDER BY FIELD(st.status, 'em_analise', 'aprovada', 'concluida', 'recusada'), st.id DESC
        LIMIT ? OFFSET ?`,
            [...valores, POR_PAGINA, (pagina - 1) * POR_PAGINA],
        );

        const [contagemLinhas] = await pool.query(
            'SELECT status, COUNT(*) AS n FROM solicitacoes_troca GROUP BY status',
        );
        const contagem = Object.fromEntries(STATUS.map((s) => [s, 0]));
        contagemLinhas.forEach((c) => {
            contagem[c.status] = c.n;
        });

        return res.json({
            trocas: linhas.map(formatar),
            contagem,
            paginacao: {
                pagina,
                total,
                totalPaginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
            },
        });
    } catch (erro) {
        console.error('Erro ao listar trocas (admin):', erro);
        return res.status(500).json({ erro: 'Não foi possível carregar as solicitações.' });
    }
}

// PATCH /api/admin/trocas/:id/status   { status, resposta }
async function alterarStatus(req, res) {
    const id = /^\d{1,10}$/.test(req.params.id) ? Number(req.params.id) : null;
    if (!id) return res.status(404).json({ erro: 'Solicitação não encontrada.' });

    const corpo = req.body;
    if (!corpoValido(corpo)) return res.status(400).json({ erro: 'Requisição inválida.' });

    const novo = typeof corpo.status === 'string' && STATUS.includes(corpo.status) ? corpo.status : null;
    if (!novo) return res.status(400).json({ erro: 'Status inválido.' });

    let resposta = null;
    if (corpo.resposta !== undefined && corpo.resposta !== null && corpo.resposta !== '') {
        if (typeof corpo.resposta !== 'string')
            return res.status(400).json({ erro: 'Resposta inválida.' });
        resposta = corpo.resposta.normalize('NFC').trim().replace(/\s+/g, ' ');
        if (resposta.length > 500 || !PADRAO_TEXTO.test(resposta))
            return res
                .status(400)
                .json({ erro: 'A resposta deve ter até 500 caracteres, sem símbolos especiais.' });
        if (!resposta) resposta = null;
    }
    if (novo === 'recusada' && (!resposta || resposta.length < 5)) {
        return res.status(400).json({ erro: 'Explique ao cliente o motivo da recusa.' });
    }

    const conexao = await pool.getConnection();
    try {
        await conexao.beginTransaction();

        // Trava a solicitação: duas pessoas da equipe não respondem a mesma ao mesmo tempo
        const [[atual]] = await conexao.query(
            'SELECT id, status FROM solicitacoes_troca WHERE id = ? FOR UPDATE',
            [id],
        );
        if (!atual) {
            await conexao.rollback();
            return res.status(404).json({ erro: 'Solicitação não encontrada.' });
        }
        if (!TRANSICOES[atual.status].includes(novo)) {
            await conexao.rollback();
            return res.status(409).json({
                erro: 'Essa mudança não é permitida para o status atual. Atualize a página.',
            });
        }

        await conexao.query(
            `UPDATE solicitacoes_troca
          SET status = ?, resposta = COALESCE(?, resposta),
              respondido_por = ?, atualizado_em = NOW()
        WHERE id = ?`,
            [novo, resposta, req.usuario.id, id],
        );

        await registrarAuditoria(conexao, {
            usuarioId: req.usuario.id,
            acao: 'troca.status',
            entidade: 'solicitacao_troca',
            entidadeId: id,
            detalhes: { de: atual.status, para: novo },
        });

        await conexao.commit();

        const [[linha]] = await pool.query(`${SELECT_TROCA} WHERE st.id = ?`, [id]);
        return res.json(formatar(linha));
    } catch (erro) {
        await conexao.rollback();
        console.error('Erro ao alterar status da troca:', erro);
        return res.status(500).json({ erro: 'Não foi possível atualizar a solicitação.' });
    } finally {
        conexao.release();
    }
}

module.exports = { listar, alterarStatus }; 