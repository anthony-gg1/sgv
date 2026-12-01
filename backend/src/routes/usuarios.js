const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware, authMiddleware.requireDono);

function formatarFuncionario(row) {
  return {
    id: row.id,
    id_empresa: row.id_empresa,
    nome: row.nome,
    data_nascimento: row.data_nascimento,
    email_pessoal: row.email_pessoal,
    email_empresa: row.email_empresa,
    status: row.status,
    created_at: row.created_at,
  };
}

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, id_empresa, nome, data_nascimento, email_pessoal, email_empresa, status, created_at
       FROM funcionario
       WHERE id_empresa = ?
       ORDER BY FIELD(status, 'PENDENTE', 'ATIVO'), created_at DESC`,
      [req.empresa.id]
    );

    const funcionarios = rows.map(formatarFuncionario);
    const pendentes = funcionarios.filter((f) => f.status === 'PENDENTE').length;
    const ativos = funcionarios.filter((f) => f.status === 'ATIVO').length;

    res.json({
      funcionarios,
      total: funcionarios.length,
      pendentes,
      ativos,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao listar funcionários.' });
  }
});

router.patch('/:id/aprovar', async (req, res) => {
  const { id } = req.params;

  try {
    const [resultado] = await pool.query(
      "UPDATE funcionario SET status = 'ATIVO' WHERE id = ? AND id_empresa = ?",
      [id, req.empresa.id]
    );

    if (!resultado.affectedRows) {
      return res.status(404).json({ erro: 'Funcionário não encontrado.' });
    }

    const [rows] = await pool.query(
      'SELECT id, id_empresa, nome, data_nascimento, email_pessoal, email_empresa, status, created_at FROM funcionario WHERE id = ?',
      [id]
    );

    res.json({
      mensagem: `Perfil de "${rows[0].nome}" aprovado com sucesso!`,
      funcionario: formatarFuncionario(rows[0]),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao aprovar funcionário.' });
  }
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { nome, data_nascimento, email_pessoal, status, nova_senha } = req.body;

  const nomeTrim = String(nome || '').trim();
  const dataNasc = String(data_nascimento || '').slice(0, 10);
  const emailPessoal = String(email_pessoal || '').trim().toLowerCase();
  const statusVal = status === 'PENDENTE' ? 'PENDENTE' : 'ATIVO';

  if (!nomeTrim || !dataNasc || !emailPessoal) {
    return res.status(400).json({
      erro: 'Nome, data de nascimento e e-mail pessoal são obrigatórios.',
    });
  }

  if (nova_senha && String(nova_senha).length < 6) {
    return res.status(400).json({ erro: 'A nova senha deve ter no mínimo 6 caracteres.' });
  }

  try {
    const [atual] = await pool.query(
      'SELECT id, email_empresa FROM funcionario WHERE id = ? AND id_empresa = ?',
      [id, req.empresa.id]
    );

    if (!atual.length) {
      return res.status(404).json({ erro: 'Funcionário não encontrado.' });
    }

    if (emailPessoal === String(atual[0].email_empresa).toLowerCase()) {
      return res.status(400).json({ erro: 'O e-mail pessoal deve ser diferente do e-mail da empresa.' });
    }

    const [empColisao] = await pool.query('SELECT id FROM empresa WHERE LOWER(email) = ?', [emailPessoal]);
    if (empColisao.length) {
      return res.status(409).json({ erro: 'Este e-mail pertence a uma conta empresarial.' });
    }

    const [funcColisao] = await pool.query(
      'SELECT id FROM funcionario WHERE LOWER(email_pessoal) = ? AND id <> ?',
      [emailPessoal, id]
    );
    if (funcColisao.length) {
      return res.status(409).json({ erro: 'Este e-mail pessoal já está sendo usado por outro funcionário.' });
    }

    if (nova_senha && String(nova_senha).trim()) {
      const hash = await bcrypt.hash(String(nova_senha), 10);
      await pool.query(
        `UPDATE funcionario
         SET nome = ?, data_nascimento = ?, email_pessoal = ?, status = ?, senha = ?
         WHERE id = ? AND id_empresa = ?`,
        [nomeTrim, dataNasc, emailPessoal, statusVal, hash, id, req.empresa.id]
      );
    } else {
      await pool.query(
        `UPDATE funcionario
         SET nome = ?, data_nascimento = ?, email_pessoal = ?, status = ?
         WHERE id = ? AND id_empresa = ?`,
        [nomeTrim, dataNasc, emailPessoal, statusVal, id, req.empresa.id]
      );
    }

    const [rows] = await pool.query(
      'SELECT id, id_empresa, nome, data_nascimento, email_pessoal, email_empresa, status, created_at FROM funcionario WHERE id = ?',
      [id]
    );

    res.json({
      mensagem: 'Dados de login do funcionário atualizados com sucesso.',
      funcionario: formatarFuncionario(rows[0]),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao atualizar funcionário.' });
  }
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const [resultado] = await pool.query(
      'DELETE FROM funcionario WHERE id = ? AND id_empresa = ?',
      [id, req.empresa.id]
    );

    if (!resultado.affectedRows) {
      return res.status(404).json({ erro: 'Funcionário não encontrado.' });
    }

    res.json({ mensagem: 'Conta de funcionário removida com sucesso.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao remover conta de funcionário.' });
  }
});

module.exports = router;
