const pool = require('../config/db');
const { corpoValido } = require('../utils/validacao');

// Prazos da política de troca, contados a partir da entrega
const MOTIVOS = {
    arrependimento: { dias: 7, tipos: ['devolucao'] }, // CDC, art. 49: desistência
    tamanho_cor: { dias: 30, tipos: ['troca'] },
    defeito: { dias: 90, tipos: ['troca', 'devolucao'] },
};
const MAIOR_PRAZO = 90;
const PADRAO_TEXTO = /^[\p{L}\p{N}\p{P}\p{Zs}]*$/u;

// Quanto já foi pedido de cada item (solicitações recusadas não contam)
const SQL_JA_SOLICITADO = `
	COALESCE((SELECT SUM(st.quantidade)
	            FROM solicitacoes_troca st
	           WHERE st.pedido_item_id = pi.id
	             AND st.status <> 'recusada'), 0)`;

class Invalido extends Error { }

function lerId(valor) {
    return Number.isInteger(valor) && valor > 0 && valor <= 2147483647
        ? valor
        : null;
}

function lerTextoOpcional(valor, maximo) {
    if (valor === undefined || valor === null || valor === '') return null;
    if (typeof valor !== 'string') throw new Invalido('Texto inválido.');
    const limpo = valor.normalize('NFC').trim().replace(/\s+/g, ' ');
    if (!limpo) return null;
    if (limpo.length > maximo || !PADRAO_TEXTO.test(limpo)) {
        throw new Invalido(`Use no máximo ${maximo} caracteres, sem símbolos especiais.`);
    }
    return limpo;
}

// Motivos ainda dentro do prazo para um item entregue há X dias
function motivosDisponiveis(diasDesdeEntrega) {
    return Object.entries(MOTIVOS)
        .filter(([, regra]) => diasDesdeEntrega <= regra.dias)
        .map(([motivo]) => motivo);
}

// GET /api/trocas/itens — produtos de pedidos entregues que ainda podem ser trocados
async function itensElegiveis(req, res) {
    try {
        const [linhas] = await pool.query(
            `SELECT pi.id AS pedido_item_id, p.id AS pedido_id, pi.quantidade,
              pr.nome, pr.imagem_url, v.tamanho, v.cor,
              DATEDIFF(NOW(), COALESCE(p.entregue_em, p.criado_em)) AS dias,
              ${SQL_JA_SOLICITADO} AS ja_solicitado
         FROM pedidos p
         JOIN pedido_itens pi ON pi.pedido_id = p.id
         JOIN produto_variacoes v ON v.id = pi.variacao_id
         JOIN produtos pr ON pr.id = v.produto_id
        WHERE p.cliente_id = ?
          AND p.status = 'entregue'
          AND COALESCE(p.entregue_em, p.criado_em) >= NOW() - INTERVAL ? DAY
        ORDER BY p.id DESC, pi.id`,
            [req.usuario.id, MAIOR_PRAZO],
        );

        const itens = linhas
            .map((l) => ({
                pedidoItemId: l.pedido_item_id,
                pedidoId: l.pedido_id,
                nome: l.nome,
                imagem: l.imagem_url,
                tamanho: l.tamanho,
                cor: l.cor,
                quantidadeDisponivel: l.quantidade - Number(l.ja_solicitado),
                motivos: motivosDisponiveis(l.dias),
            }))
            .filter((i) => i.quantidadeDisponivel > 0 && i.motivos.length > 0);

        return res.json(itens);
    } catch (erro) {
        console.error('Erro ao listar itens para troca:', erro);
        return res.status(500).json({ erro: 'Não foi possível carregar seus pedidos.' });
    }
}

// GET /api/trocas — solicitações do próprio cliente
async function listar(req, res) {
    try {
        const [linhas] = await pool.query(
            `SELECT st.id, st.pedido_id, st.quantidade, st.motivo, st.tipo, st.status,
              st.resposta, st.criado_em, pr.nome, v.tamanho, v.cor
         FROM solicitacoes_troca st
         JOIN pedido_itens pi ON pi.id = st.pedido_item_id
         JOIN produto_variacoes v ON v.id = pi.variacao_id
         JOIN produtos pr ON pr.id = v.produto_id
        WHERE st.cliente_id = ?
        ORDER BY st.id DESC
        LIMIT 50`,
            [req.usuario.id],
        );
        return res.json(linhas);
    } catch (erro) {
        console.error('Erro ao listar trocas:', erro);
        return res.status(500).json({ erro: 'Não foi possível carregar suas solicitações.' });
    }
}

// POST /api/trocas
async function criar(req, res) {
    const corpo = req.body;
    if (!corpoValido(corpo)) return res.status(400).json({ erro: 'Requisição inválida.' });

    let dados;
    try {
        const pedidoItemId = lerId(corpo.pedidoItemId);
        if (!pedidoItemId) throw new Invalido('Escolha o produto que quer trocar.');

        const quantidade = lerId(corpo.quantidade);
        if (!quantidade || quantidade > 99) throw new Invalido('Quantidade inválida.');

        const motivo =
            typeof corpo.motivo === 'string' && Object.hasOwn(MOTIVOS, corpo.motivo)
                ? corpo.motivo
                : null;
        if (!motivo) throw new Invalido('Escolha o motivo.');

        const tipo = typeof corpo.tipo === 'string' ? corpo.tipo : '';
        if (!MOTIVOS[motivo].tipos.includes(tipo))
            throw new Invalido('Escolha entre troca e devolução.');

        const preferencia = lerTextoOpcional(corpo.preferencia, 80);
        const descricao = lerTextoOpcional(corpo.descricao, 500);

        if (motivo === 'tamanho_cor' && !preferencia)
            throw new Invalido('Informe o tamanho ou a cor que você quer.');
        if (motivo === 'defeito' && (!descricao || descricao.length < 10))
            throw new Invalido('Descreva o defeito (pelo menos 10 caracteres).');

        dados = { pedidoItemId, quantidade, motivo, tipo, preferencia, descricao };
    } catch (erro) {
        if (erro instanceof Invalido) return res.status(400).json({ erro: erro.message });
        throw erro;
    }

    const conexao = await pool.getConnection();
    try {
        await conexao.beginTransaction();

        // Trava o item: duas solicitações ao mesmo tempo não passam da quantidade comprada.
        // O "p.cliente_id = ?" garante que o item é de um pedido DESTE cliente.
        const [[item]] = await conexao.query(
            `SELECT pi.id, pi.pedido_id, pi.quantidade, p.status,
              DATEDIFF(NOW(), COALESCE(p.entregue_em, p.criado_em)) AS dias
         FROM pedido_itens pi
         JOIN pedidos p ON p.id = pi.pedido_id
        WHERE pi.id = ? AND p.cliente_id = ?
        FOR UPDATE`,
            [dados.pedidoItemId, req.usuario.id],
        );

        if (!item) {
            await conexao.rollback();
            return res.status(404).json({ erro: 'Produto não encontrado nos seus pedidos.' });
        }
        if (item.status !== 'entregue') {
            await conexao.rollback();
            return res
                .status(409)
                .json({ erro: 'Só é possível pedir troca de pedidos já entregues.' });
        }
        if (item.dias > MOTIVOS[dados.motivo].dias) {
            await conexao.rollback();
            return res.status(409).json({
                erro: `O prazo para este motivo é de ${MOTIVOS[dados.motivo].dias} dias após a entrega e já passou.`,
            });
        }

        const [[{ jaSolicitado }]] = await conexao.query(
            `SELECT COALESCE(SUM(quantidade), 0) AS jaSolicitado
         FROM solicitacoes_troca
        WHERE pedido_item_id = ? AND status <> 'recusada'`,
            [item.id],
        );
        const disponivel = item.quantidade - Number(jaSolicitado);

        if (dados.quantidade > disponivel) {
            await conexao.rollback();
            return res.status(409).json({
                erro:
                    disponivel > 0
                        ? `Você pode solicitar no máximo ${disponivel} unidade(s) deste produto.`
                        : 'Já existe uma solicitação para todas as unidades deste produto.',
            });
        }

        const [resultado] = await conexao.query(
            `INSERT INTO solicitacoes_troca
         (cliente_id, pedido_id, pedido_item_id, quantidade, motivo, tipo, preferencia, descricao)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                req.usuario.id,
                item.pedido_id,
                item.id,
                dados.quantidade,
                dados.motivo,
                dados.tipo,
                dados.preferencia,
                dados.descricao,
            ],
        );

        await conexao.commit();
        return res.status(201).json({ id: resultado.insertId });
    } catch (erro) {
        await conexao.rollback();
        console.error('Erro ao criar solicitação de troca:', erro);
        return res.status(500).json({ erro: 'Não foi possível enviar a solicitação.' });
    } finally {
        conexao.release();
    }
}

module.exports = { itensElegiveis, listar, criar };