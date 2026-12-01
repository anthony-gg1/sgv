const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

function gerarToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// Cadastro de Dono da Empresa
router.post('/register', async (req, res) => {
  const { nome, nome_dono, nome_empresa, data_nascimento, email, senha } = req.body;

  const empresaNome = String(nome_empresa || nome || '').trim();
  const donoNome = String(nome_dono || nome || '').trim();
  const emailNorm = String(email || '').trim().toLowerCase();

  if (!donoNome || !empresaNome || !emailNorm || !senha) {
    return res.status(400).json({
      erro: 'Nome do dono, nome da empresa, e-mail empresarial e senha são obrigatórios.',
    });
  }

  if (String(senha).length < 6) {
    return res.status(400).json({ erro: 'A senha deve ter no mínimo 6 caracteres.' });
  }

  try {
    const [empExiste] = await pool.query('SELECT id FROM empresa WHERE LOWER(email) = ?', [emailNorm]);
    if (empExiste.length) {
      return res.status(409).json({ erro: 'Já existe uma empresa cadastrada com este e-mail.' });
    }

    const [funcExiste] = await pool.query(
      'SELECT id FROM funcionario WHERE LOWER(email_pessoal) = ?',
      [emailNorm]
    );
    if (funcExiste.length) {
      return res.status(409).json({ erro: 'Este e-mail já está em uso por um funcionário.' });
    }

    const hash = await bcrypt.hash(String(senha), 10);
    const dataNasc = data_nascimento ? String(data_nascimento).slice(0, 10) : null;

    const [resultado] = await pool.query(
      `INSERT INTO empresa (nome, email, senha, dono_nome, dono_data_nascimento)
       VALUES (?, ?, ?, ?, ?)`,
      [empresaNome, emailNorm, hash, donoNome, dataNasc]
    );

    const empresaId = resultado.insertId;
    await pool.query('INSERT IGNORE INTO configuracao_empresa (id_empresa) VALUES (?)', [empresaId]);

    const usuario = {
      id: empresaId,
      nome: donoNome,
      email: emailNorm,
      data_nascimento: dataNasc,
      role: 'DONO',
    };

    const empresa = {
      id: empresaId,
      nome: empresaNome,
      email: emailNorm,
      dono_nome: donoNome,
    };

    const token = gerarToken({
      id: empresaId,
      nome: empresaNome,
      email: emailNorm,
      role: 'DONO',
      usuario_id: empresaId,
      usuario_nome: donoNome,
      usuario_email: emailNorm,
    });

    res.status(201).json({
      mensagem: 'Conta do Dono da Empresa criada com sucesso!',
      token,
      empresa,
      usuario,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao cadastrar empresa.' });
  }
});

// Cadastro de Funcionário (fica PENDENTE até o Dono da Empresa aceitar)
router.post('/register-funcionario', async (req, res) => {
  const { nome, data_nascimento, email_pessoal, email_empresa, senha } = req.body;

  const nomeTrim = String(nome || '').trim();
  const dataNasc = String(data_nascimento || '').slice(0, 10);
  const emailPessoal = String(email_pessoal || '').trim().toLowerCase();
  const emailEmpresa = String(email_empresa || '').trim().toLowerCase();

  if (!nomeTrim || !dataNasc || !emailPessoal || !emailEmpresa || !senha) {
    return res.status(400).json({
      erro: 'Preencha nome, data de nascimento, e-mail pessoal, e-mail da empresa e senha.',
    });
  }

  if (String(senha).length < 6) {
    return res.status(400).json({ erro: 'A senha deve ter no mínimo 6 caracteres.' });
  }

  if (emailPessoal === emailEmpresa) {
    return res.status(400).json({
      erro: 'O e-mail pessoal deve ser diferente do e-mail da empresa.',
    });
  }

  try {
    const [empresas] = await pool.query(
      'SELECT id, nome, email FROM empresa WHERE LOWER(email) = ?',
      [emailEmpresa]
    );

    if (!empresas.length) {
      return res.status(404).json({
        erro: 'Nenhuma empresa encontrada com este e-mail empresarial. Confirme o e-mail com o Dono da Empresa.',
      });
    }

    const empresa = empresas[0];

    const [pessoalEmEmp] = await pool.query(
      'SELECT id FROM empresa WHERE LOWER(email) = ?',
      [emailPessoal]
    );
    if (pessoalEmEmp.length) {
      return res.status(409).json({ erro: 'Este e-mail pessoal já pertence a uma conta empresarial.' });
    }

    const [pessoalExiste] = await pool.query(
      'SELECT id FROM funcionario WHERE LOWER(email_pessoal) = ?',
      [emailPessoal]
    );
    if (pessoalExiste.length) {
      return res.status(409).json({ erro: 'Já existe um cadastro de funcionário com este e-mail pessoal.' });
    }

    const hash = await bcrypt.hash(String(senha), 10);

    await pool.query(
      `INSERT INTO funcionario (id_empresa, nome, data_nascimento, email_pessoal, email_empresa, senha, status)
       VALUES (?, ?, ?, ?, ?, ?, 'PENDENTE')`,
      [empresa.id, nomeTrim, dataNasc, emailPessoal, empresa.email, hash]
    );

    res.status(201).json({
      pendente: true,
      mensagem: `Cadastro enviado para "${empresa.nome}"! Aguarde o Dono da Empresa aprovar seu perfil no sistema para realizar login.`,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao enviar solicitação de cadastro de funcionário.' });
  }
});

// Login separado por perfil (DONO ou FUNCIONARIO; AUTO para compatibilidade)
router.post('/login', async (req, res) => {
  const { email, senha, tipo_acesso } = req.body;
  const emailNorm = String(email || '').trim().toLowerCase();
  const modo = String(tipo_acesso || 'AUTO').toUpperCase();

  if (!emailNorm || !senha) {
    return res.status(400).json({ erro: 'Informe e-mail e senha.' });
  }

  try {
    async function tentarLoginDono() {
      const [empresas] = await pool.query(
        'SELECT id, nome, email, senha, dono_nome, dono_data_nascimento FROM empresa WHERE LOWER(email) = ?',
        [emailNorm]
      );
      if (!empresas.length) return null;

      const emp = empresas[0];
      const senhaOk = await bcrypt.compare(String(senha), emp.senha);
      if (!senhaOk) return null;

      const donoNome = emp.dono_nome || emp.nome;
      const token = gerarToken({
        id: emp.id,
        nome: emp.nome,
        email: emp.email,
        role: 'DONO',
        usuario_id: emp.id,
        usuario_nome: donoNome,
        usuario_email: emp.email,
      });

      return {
        token,
        empresa: { id: emp.id, nome: emp.nome, email: emp.email, dono_nome: donoNome },
        usuario: {
          id: emp.id,
          nome: donoNome,
          email: emp.email,
          data_nascimento: emp.dono_data_nascimento,
          role: 'DONO',
        },
      };
    }

    async function tentarLoginFuncionario() {
      const [funcs] = await pool.query(
        `SELECT f.id, f.id_empresa, f.nome, f.data_nascimento, f.email_pessoal, f.email_empresa, f.senha, f.status,
                e.nome AS empresa_nome, e.email AS empresa_email
         FROM funcionario f
         INNER JOIN empresa e ON e.id = f.id_empresa
         WHERE LOWER(f.email_pessoal) = ? OR LOWER(e.email) = ?`,
        [emailNorm, emailNorm]
      );

      if (!funcs.length) return { status: 'NOT_FOUND' };

      const matched = [];
      for (const f of funcs) {
        const ok = await bcrypt.compare(String(senha), f.senha);
        if (ok) matched.push(f);
      }

      if (!matched.length) return { status: 'WRONG_PASSWORD' };

      const ativos = matched.filter((f) => f.status === 'ATIVO');
      if (!ativos.length) {
        return { status: 'PENDING' };
      }

      if (ativos.length > 1) {
        return { status: 'AMBIGUOUS' };
      }

      const func = ativos[0];
      const token = gerarToken({
        id: func.id_empresa,
        nome: func.empresa_nome,
        email: func.empresa_email,
        role: 'FUNCIONARIO',
        usuario_id: func.id,
        usuario_nome: func.nome,
        usuario_email: func.email_pessoal,
      });

      return {
        status: 'OK',
        data: {
          token,
          empresa: {
            id: func.id_empresa,
            nome: func.empresa_nome,
            email: func.empresa_email,
          },
          usuario: {
            id: func.id,
            nome: func.nome,
            email: func.email_pessoal,
            email_empresa: func.empresa_email,
            data_nascimento: func.data_nascimento,
            role: 'FUNCIONARIO',
          },
        },
      };
    }

    if (modo === 'DONO') {
      const donoData = await tentarLoginDono();
      if (!donoData) {
        return res.status(401).json({ erro: 'E-mail empresarial ou senha inválidos para Dono da Empresa.' });
      }
      return res.json(donoData);
    }

    if (modo === 'FUNCIONARIO') {
      const resFunc = await tentarLoginFuncionario();
      if (resFunc.status === 'OK') return res.json(resFunc.data);
      if (resFunc.status === 'PENDING') {
        return res.status(403).json({
          erro: 'Seu perfil de funcionário ainda aguarda aprovação do Dono da Empresa.',
        });
      }
      if (resFunc.status === 'AMBIGUOUS') {
        return res.status(400).json({
          erro: 'Mais de um funcionário ativo encontrado com estes dados no e-mail da empresa. Faça login usando seu e-mail pessoal.',
        });
      }
      return res.status(401).json({ erro: 'Credenciais inválidas para Funcionário.' });
    }

    // Modo AUTO
    const donoData = await tentarLoginDono();
    if (donoData) return res.json(donoData);

    const resFunc = await tentarLoginFuncionario();
    if (resFunc.status === 'OK') return res.json(resFunc.data);
    if (resFunc.status === 'PENDING') {
      return res.status(403).json({
        erro: 'Seu perfil de funcionário ainda aguarda aprovação do Dono da Empresa.',
      });
    }
    if (resFunc.status === 'AMBIGUOUS') {
      return res.status(400).json({
        erro: 'Mais de um funcionário ativo encontrado com este e-mail da empresa. Entre usando seu e-mail pessoal.',
      });
    }

    return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao realizar login.' });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  try {
    if (req.empresa.role === 'FUNCIONARIO') {
      const [rows] = await pool.query(
        `SELECT f.id, f.nome, f.data_nascimento, f.email_pessoal, f.email_empresa, f.status,
                e.id AS id_empresa, e.nome AS empresa_nome, e.email AS empresa_email
         FROM funcionario f
         INNER JOIN empresa e ON e.id = f.id_empresa
         WHERE f.id = ? AND f.id_empresa = ?`,
        [req.empresa.usuario_id, req.empresa.id]
      );
      if (!rows.length || rows[0].status !== 'ATIVO') {
        return res.status(401).json({ erro: 'Conta de funcionário inativa ou removida.' });
      }
      const f = rows[0];
      return res.json({
        empresa: { id: f.id_empresa, nome: f.empresa_nome, email: f.empresa_email },
        usuario: {
          id: f.id,
          nome: f.nome,
          email: f.email_pessoal,
          email_empresa: f.empresa_email,
          data_nascimento: f.data_nascimento,
          role: 'FUNCIONARIO',
        },
      });
    }

    const [rows] = await pool.query(
      'SELECT id, nome, email, dono_nome, dono_data_nascimento FROM empresa WHERE id = ?',
      [req.empresa.id]
    );
    if (!rows.length) {
      return res.status(401).json({ erro: 'Empresa não encontrada.' });
    }
    const e = rows[0];
    return res.json({
      empresa: { id: e.id, nome: e.nome, email: e.email, dono_nome: e.dono_nome || e.nome },
      usuario: {
        id: e.id,
        nome: e.dono_nome || e.nome,
        email: e.email,
        data_nascimento: e.dono_data_nascimento,
        role: 'DONO',
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao consultar sessão.' });
  }
});

module.exports = router;
