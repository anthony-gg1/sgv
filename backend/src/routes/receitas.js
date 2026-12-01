const express = require('express');
const pool = require('../config/database');
const authMiddleware = require('../middleware/auth');
const { formatarReceita } = require('../utils/helpers');

const router = express.Router();

const CATEGORIAS_VALIDAS = ['SERVICOS', 'APORTE', 'RENDIMENTOS', 'COMISSOES', 'OUTRAS'];
const PERFIS_VALIDOS = ['EMPRESA', 'DONO'];

router.use(authMiddleware, authMiddleware.requireDono);

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, titulo, descricao, categoria, valor, data_receita, perfil_contexto, created_at
       FROM receita
       WHERE id_empresa = ?
       ORDER BY data_receita DESC, id DESC`,
      [req.empresa.id]
    );

    const receitas = rows.map(formatarReceita);
    const totalReceitas = Number(receitas.reduce((acc, r) => acc + r.valor, 0).toFixed(2));

    const porCategoria = receitas.reduce((acc, r) => {
      acc[r.categoria] = Number(((acc[r.categoria] || 0) + r.valor).toFixed(2));
      return acc;
    }, {});

    res.json({
      receitas,
      total_receitas: totalReceitas,
      por_categoria: porCategoria,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao listar receitas.' });
  }
});

router.post('/', async (req, res) => {
  const { titulo, descricao, categoria, valor, data_receita, perfil_contexto } = req.body;

  if (!titulo?.trim()) {
    return res.status(400).json({ erro: 'Título da receita é obrigatório.' });
  }

  const val = Number(valor);
  if (Number.isNaN(val) || val <= 0) {
    return res.status(400).json({ erro: 'Valor da receita deve ser maior que zero.' });
  }

  const cat = CATEGORIAS_VALIDAS.includes(categoria) ? categoria : 'SERVICOS';
  const perfil = PERFIS_VALIDOS.includes(perfil_contexto) ? perfil_contexto : 'EMPRESA';
  const dataReceita = data_receita || new Date().toISOString().slice(0, 10);

  try {
    const [resultado] = await pool.query(
      `INSERT INTO receita (id_empresa, titulo, descricao, categoria, valor, data_receita, perfil_contexto)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.empresa.id, titulo.trim(), (descricao || '').trim(), cat, val, dataReceita, perfil]
    );

    const [rows] = await pool.query(
      'SELECT id, titulo, descricao, categoria, valor, data_receita, perfil_contexto, created_at FROM receita WHERE id = ?',
      [resultado.insertId]
    );

    res.status(201).json({
      mensagem: 'Receita cadastrada com sucesso.',
      receita: formatarReceita(rows[0]),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao cadastrar receita.' });
  }
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { titulo, descricao, categoria, valor, data_receita, perfil_contexto } = req.body;

  if (!titulo?.trim()) {
    return res.status(400).json({ erro: 'Título da receita é obrigatório.' });
  }

  const val = Number(valor);
  if (Number.isNaN(val) || val <= 0) {
    return res.status(400).json({ erro: 'Valor da receita deve ser maior que zero.' });
  }

  const cat = CATEGORIAS_VALIDAS.includes(categoria) ? categoria : 'SERVICOS';
  const perfil = PERFIS_VALIDOS.includes(perfil_contexto) ? perfil_contexto : 'EMPRESA';
  const dataReceita = data_receita || new Date().toISOString().slice(0, 10);

  try {
    const [resultado] = await pool.query(
      `UPDATE receita
       SET titulo = ?, descricao = ?, categoria = ?, valor = ?, data_receita = ?, perfil_contexto = ?
       WHERE id = ? AND id_empresa = ?`,
      [titulo.trim(), (descricao || '').trim(), cat, val, dataReceita, perfil, id, req.empresa.id]
    );

    if (!resultado.affectedRows) {
      return res.status(404).json({ erro: 'Receita não encontrada.' });
    }

    const [rows] = await pool.query(
      'SELECT id, titulo, descricao, categoria, valor, data_receita, perfil_contexto, created_at FROM receita WHERE id = ?',
      [id]
    );

    res.json({
      mensagem: 'Receita atualizada com sucesso.',
      receita: formatarReceita(rows[0]),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao atualizar receita.' });
  }
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const [resultado] = await pool.query(
      'DELETE FROM receita WHERE id = ? AND id_empresa = ?',
      [id, req.empresa.id]
    );

    if (!resultado.affectedRows) {
      return res.status(404).json({ erro: 'Receita não encontrada.' });
    }

    res.json({ mensagem: 'Receita removida com sucesso.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao remover receita.' });
  }
});

module.exports = router;
