const express = require('express');
const pool = require('../config/database');
const authMiddleware = require('../middleware/auth');
const { formatarVenda } = require('../utils/helpers');

const router = express.Router();

router.use(authMiddleware);

function ocultarLucroVenda(venda) {
  return {
    id: venda.id,
    id_produto: venda.id_produto,
    produto_nome: venda.produto_nome,
    quantidade: venda.quantidade,
    valor_unitario: venda.valor_unitario,
    receita: venda.receita,
    data_venda: venda.data_venda,
    observacao: venda.observacao,
    registrado_por: venda.registrado_por || '',
    created_at: venda.created_at,
  };
}

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT v.id, v.id_produto, p.nome AS produto_nome, v.quantidade,
              v.valor_unitario, v.custo_unitario, v.data_venda, v.observacao, v.registrado_por, v.created_at
       FROM venda v
       INNER JOIN produto p ON p.id = v.id_produto
       WHERE v.id_empresa = ?
       ORDER BY v.data_venda DESC, v.id DESC`,
      [req.empresa.id]
    );

    const isDono = req.empresa.role === 'DONO';
    const vendasCompletas = rows.map((r) => ({
      ...formatarVenda(r),
      registrado_por: r.registrado_por || '',
    }));

    const receitaTotal = Number(vendasCompletas.reduce((acc, v) => acc + v.receita, 0).toFixed(2));

    if (!isDono) {
      return res.json({
        vendas: vendasCompletas.map(ocultarLucroVenda),
        receita_total: receitaTotal,
      });
    }

    const lucroTotal = Number(vendasCompletas.reduce((acc, v) => acc + v.lucro, 0).toFixed(2));
    res.json({ vendas: vendasCompletas, lucro_total: lucroTotal, receita_total: receitaTotal });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao listar vendas.' });
  }
});

router.post('/', async (req, res) => {
  const { id_produto, quantidade, data_venda, observacao } = req.body;
  const qtd = Number(quantidade);

  if (!id_produto || !Number.isInteger(qtd) || qtd <= 0) {
    return res.status(400).json({
      erro: 'Produto e quantidade (inteiro maior que zero) são obrigatórios.',
    });
  }

  const dataVenda = data_venda || new Date().toISOString().slice(0, 10);
  const registradoPor =
    req.empresa.usuario_nome ||
    (req.empresa.role === 'DONO' ? 'Dono da Empresa' : 'Funcionário');
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [produtos] = await conn.query(
      'SELECT id, nome, preco_venda, preco_custo, estoque FROM produto WHERE id = ? AND id_empresa = ? FOR UPDATE',
      [id_produto, req.empresa.id]
    );

    if (!produtos.length) {
      await conn.rollback();
      return res.status(404).json({ erro: 'Produto não encontrado.' });
    }

    const produto = produtos[0];

    if (Number(produto.estoque) < qtd) {
      await conn.rollback();
      return res.status(400).json({
        erro: `Estoque insuficiente para "${produto.nome}". Disponível: ${produto.estoque} un., solicitado: ${qtd} un.`,
      });
    }

    const [resultado] = await conn.query(
      `INSERT INTO venda (id_empresa, id_produto, quantidade, valor_unitario, custo_unitario, data_venda, observacao, registrado_por)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.empresa.id,
        id_produto,
        qtd,
        produto.preco_venda,
        produto.preco_custo,
        dataVenda,
        (observacao || '').trim(),
        registradoPor,
      ]
    );

    await conn.query(
      'UPDATE produto SET estoque = estoque - ? WHERE id = ? AND id_empresa = ?',
      [qtd, id_produto, req.empresa.id]
    );

    await conn.commit();

    const [rows] = await pool.query(
      `SELECT v.id, v.id_produto, p.nome AS produto_nome, v.quantidade,
              v.valor_unitario, v.custo_unitario, v.data_venda, v.observacao, v.registrado_por, v.created_at
       FROM venda v
       INNER JOIN produto p ON p.id = v.id_produto
       WHERE v.id = ?`,
      [resultado.insertId]
    );

    const fmt = { ...formatarVenda(rows[0]), registrado_por: rows[0].registrado_por || '' };
    const isDono = req.empresa.role === 'DONO';

    res.status(201).json({
      mensagem: `Venda registrada com sucesso. Estoque atualizado: ${Number(produto.estoque) - qtd} un.`,
      venda: isDono ? fmt : ocultarLucroVenda(fmt),
      estoque_restante: Number(produto.estoque) - qtd,
    });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ erro: 'Erro ao registrar venda.' });
  } finally {
    conn.release();
  }
});

router.delete('/:id', authMiddleware.requireDono, async (req, res) => {
  const { id } = req.params;
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [vendas] = await conn.query(
      'SELECT id, id_produto, quantidade FROM venda WHERE id = ? AND id_empresa = ? FOR UPDATE',
      [id, req.empresa.id]
    );

    if (!vendas.length) {
      await conn.rollback();
      return res.status(404).json({ erro: 'Venda não encontrada.' });
    }

    const venda = vendas[0];

    await conn.query('DELETE FROM venda WHERE id = ? AND id_empresa = ?', [id, req.empresa.id]);
    await conn.query(
      'UPDATE produto SET estoque = estoque + ? WHERE id = ? AND id_empresa = ?',
      [venda.quantidade, venda.id_produto, req.empresa.id]
    );

    await conn.commit();

    res.json({ mensagem: 'Venda removida e estoque restaurado com sucesso.' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ erro: 'Erro ao remover venda.' });
  } finally {
    conn.release();
  }
});

module.exports = router;
