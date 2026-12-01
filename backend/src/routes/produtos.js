const express = require('express');
const pool = require('../config/database');
const authMiddleware = require('../middleware/auth');
const { formatarProduto } = require('../utils/helpers');

const router = express.Router();

router.use(authMiddleware);

function ocultarCamposSensiveis(produto) {
  return {
    id: produto.id,
    nome: produto.nome,
    descricao: produto.descricao,
    preco_venda: produto.preco_venda,
    estoque: produto.estoque,
    estoque_minimo: produto.estoque_minimo,
    created_at: produto.created_at,
  };
}

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, nome, descricao, preco_venda, preco_custo, estoque, estoque_minimo, created_at
       FROM produto
       WHERE id_empresa = ?
       ORDER BY nome ASC`,
      [req.empresa.id]
    );

    const isDono = req.empresa.role === 'DONO';
    const produtos = rows.map((row) => {
      const fmt = formatarProduto(row);
      return isDono ? fmt : ocultarCamposSensiveis(fmt);
    });

    res.json({ produtos });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao listar produtos.' });
  }
});

router.post('/', authMiddleware.requireDono, async (req, res) => {
  const { nome, descricao, preco_venda, preco_custo, estoque, estoque_minimo } = req.body;

  if (!nome?.trim()) {
    return res.status(400).json({ erro: 'Nome do produto é obrigatório.' });
  }

  const venda = Number(preco_venda);
  const custo = Number(preco_custo);
  const qtdEstoque = estoque === undefined || estoque === null || estoque === '' ? NaN : Number(estoque);
  const minEstoque =
    estoque_minimo === undefined || estoque_minimo === null || estoque_minimo === ''
      ? 5
      : Number(estoque_minimo);

  if (Number.isNaN(venda) || Number.isNaN(custo) || venda < 0 || custo < 0) {
    return res.status(400).json({ erro: 'Preços devem ser números válidos e não negativos.' });
  }

  if (!Number.isInteger(qtdEstoque) || qtdEstoque < 0) {
    return res.status(400).json({
      erro: 'Quantidade inicial em estoque é obrigatória e deve ser um inteiro maior ou igual a zero.',
    });
  }

  if (!Number.isInteger(minEstoque) || minEstoque < 0) {
    return res.status(400).json({ erro: 'Estoque mínimo deve ser um inteiro maior ou igual a zero.' });
  }

  try {
    const [resultado] = await pool.query(
      `INSERT INTO produto (id_empresa, nome, descricao, preco_venda, preco_custo, estoque, estoque_minimo)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.empresa.id, nome.trim(), (descricao || '').trim(), venda, custo, qtdEstoque, minEstoque]
    );

    const [rows] = await pool.query(
      'SELECT id, nome, descricao, preco_venda, preco_custo, estoque, estoque_minimo, created_at FROM produto WHERE id = ?',
      [resultado.insertId]
    );

    res.status(201).json({
      mensagem: 'Produto cadastrado com sucesso.',
      produto: formatarProduto(rows[0]),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao cadastrar produto.' });
  }
});

router.put('/:id', authMiddleware.requireDono, async (req, res) => {
  const { id } = req.params;
  const { nome, descricao, preco_venda, preco_custo, estoque, estoque_minimo } = req.body;

  if (!nome?.trim()) {
    return res.status(400).json({ erro: 'Nome do produto é obrigatório.' });
  }

  const venda = Number(preco_venda);
  const custo = Number(preco_custo);
  const qtdEstoque = estoque === undefined || estoque === null || estoque === '' ? NaN : Number(estoque);
  const minEstoque =
    estoque_minimo === undefined || estoque_minimo === null || estoque_minimo === ''
      ? 5
      : Number(estoque_minimo);

  if (Number.isNaN(venda) || Number.isNaN(custo) || venda < 0 || custo < 0) {
    return res.status(400).json({ erro: 'Preços devem ser números válidos e não negativos.' });
  }

  if (!Number.isInteger(qtdEstoque) || qtdEstoque < 0) {
    return res.status(400).json({ erro: 'Estoque deve ser um número inteiro maior ou igual a zero.' });
  }

  if (!Number.isInteger(minEstoque) || minEstoque < 0) {
    return res.status(400).json({ erro: 'Estoque mínimo deve ser um número inteiro maior ou igual a zero.' });
  }

  try {
    const [resultado] = await pool.query(
      `UPDATE produto
       SET nome = ?, descricao = ?, preco_venda = ?, preco_custo = ?, estoque = ?, estoque_minimo = ?
       WHERE id = ? AND id_empresa = ?`,
      [nome.trim(), (descricao || '').trim(), venda, custo, qtdEstoque, minEstoque, id, req.empresa.id]
    );

    if (!resultado.affectedRows) {
      return res.status(404).json({ erro: 'Produto não encontrado.' });
    }

    const [rows] = await pool.query(
      'SELECT id, nome, descricao, preco_venda, preco_custo, estoque, estoque_minimo, created_at FROM produto WHERE id = ?',
      [id]
    );

    res.json({
      mensagem: 'Produto atualizado com sucesso.',
      produto: formatarProduto(rows[0]),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao atualizar produto.' });
  }
});

router.delete('/:id', authMiddleware.requireDono, async (req, res) => {
  const { id } = req.params;

  try {
    const [resultado] = await pool.query(
      'DELETE FROM produto WHERE id = ? AND id_empresa = ?',
      [id, req.empresa.id]
    );

    if (!resultado.affectedRows) {
      return res.status(404).json({ erro: 'Produto não encontrado.' });
    }

    res.json({ mensagem: 'Produto removido com sucesso.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao remover produto.' });
  }
});

module.exports = router;
