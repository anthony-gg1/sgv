const express = require('express');
const pool = require('../config/database');
const authMiddleware = require('../middleware/auth');
const { formatarCompra } = require('../utils/helpers');

const router = express.Router();

router.use(authMiddleware, authMiddleware.requireDono);

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.id, c.id_produto, p.nome AS produto_nome, c.quantidade,
              c.custo_unitario, c.fornecedor, c.observacao, c.data_compra, c.created_at
       FROM compra c
       INNER JOIN produto p ON p.id = c.id_produto
       WHERE c.id_empresa = ?
       ORDER BY c.data_compra DESC, c.id DESC`,
      [req.empresa.id]
    );

    const compras = rows.map(formatarCompra);
    const totalCompras = Number(compras.reduce((acc, c) => acc + c.valor_total, 0).toFixed(2));
    const unidadesRepostas = compras.reduce((acc, c) => acc + c.quantidade, 0);

    res.json({
      compras,
      total_compras: totalCompras,
      unidades_repostas: unidadesRepostas,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao listar compras.' });
  }
});

router.post('/', async (req, res) => {
  const {
    id_produto,
    quantidade,
    custo_unitario,
    fornecedor,
    observacao,
    data_compra,
    atualizar_custo,
  } = req.body;

  const qtd = Number(quantidade);
  const custo =
    custo_unitario === undefined || custo_unitario === null || custo_unitario === ''
      ? NaN
      : Number(custo_unitario);

  if (!id_produto || !Number.isInteger(qtd) || qtd <= 0) {
    return res.status(400).json({
      erro: 'Produto e quantidade (inteiro maior que zero) são obrigatórios.',
    });
  }

  if (!Number.isNaN(custo) && custo < 0) {
    return res.status(400).json({ erro: 'O custo unitário deve ser maior ou igual a zero.' });
  }

  const dataCompra = data_compra || new Date().toISOString().slice(0, 10);
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [produtos] = await conn.query(
      'SELECT id, nome, preco_custo, estoque FROM produto WHERE id = ? AND id_empresa = ? FOR UPDATE',
      [id_produto, req.empresa.id]
    );

    if (!produtos.length) {
      await conn.rollback();
      return res.status(404).json({ erro: 'Produto não encontrado.' });
    }

    const produto = produtos[0];
    const custoFinal = Number.isNaN(custo) ? Number(produto.preco_custo) : custo;

    const [resultado] = await conn.query(
      `INSERT INTO compra (id_empresa, id_produto, quantidade, custo_unitario, fornecedor, observacao, data_compra)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.empresa.id,
        id_produto,
        qtd,
        custoFinal,
        (fornecedor || '').trim(),
        (observacao || '').trim(),
        dataCompra,
      ]
    );

    if (atualizar_custo) {
      await conn.query(
        'UPDATE produto SET estoque = estoque + ?, preco_custo = ? WHERE id = ? AND id_empresa = ?',
        [qtd, custoFinal, id_produto, req.empresa.id]
      );
    } else {
      await conn.query(
        'UPDATE produto SET estoque = estoque + ? WHERE id = ? AND id_empresa = ?',
        [qtd, id_produto, req.empresa.id]
      );
    }

    await conn.commit();

    const [rows] = await pool.query(
      `SELECT c.id, c.id_produto, p.nome AS produto_nome, c.quantidade,
              c.custo_unitario, c.fornecedor, c.observacao, c.data_compra, c.created_at
       FROM compra c
       INNER JOIN produto p ON p.id = c.id_produto
       WHERE c.id = ?`,
      [resultado.insertId]
    );

    const novoEstoque = Number(produto.estoque) + qtd;

    res.status(201).json({
      mensagem: `Compra registrada e +${qtd} un. adicionadas ao estoque de "${produto.nome}" (Total: ${novoEstoque} un.).`,
      compra: formatarCompra(rows[0]),
      estoque_atual: novoEstoque,
    });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ erro: 'Erro ao registrar compra.' });
  } finally {
    conn.release();
  }
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [compras] = await conn.query(
      'SELECT id, id_produto, quantidade FROM compra WHERE id = ? AND id_empresa = ? FOR UPDATE',
      [id, req.empresa.id]
    );

    if (!compras.length) {
      await conn.rollback();
      return res.status(404).json({ erro: 'Compra não encontrada.' });
    }

    const compra = compras[0];

    await conn.query('DELETE FROM compra WHERE id = ? AND id_empresa = ?', [id, req.empresa.id]);
    await conn.query(
      'UPDATE produto SET estoque = GREATEST(0, estoque - ?) WHERE id = ? AND id_empresa = ?',
      [compra.quantidade, compra.id_produto, req.empresa.id]
    );

    await conn.commit();

    res.json({ mensagem: 'Compra removida e estoque ajustado com sucesso.' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ erro: 'Erro ao remover compra.' });
  } finally {
    conn.release();
  }
});

module.exports = router;
