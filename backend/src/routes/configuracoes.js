const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware, authMiddleware.requireDono);

async function getOrCreateConfig(idEmpresa) {
  const [rows] = await pool.query(
    'SELECT meta_mensal, margem_alvo, estoque_minimo_padrao, pin_dono FROM configuracao_empresa WHERE id_empresa = ?',
    [idEmpresa]
  );

  if (rows.length) {
    return rows[0];
  }

  await pool.query(
    'INSERT INTO configuracao_empresa (id_empresa) VALUES (?)',
    [idEmpresa]
  );

  return {
    meta_mensal: 15000.0,
    margem_alvo: 35.0,
    estoque_minimo_padrao: 5,
    pin_dono: null,
  };
}

router.get('/', async (req, res) => {
  try {
    const cfg = await getOrCreateConfig(req.empresa.id);
    res.json({
      meta_mensal: Number(cfg.meta_mensal),
      margem_alvo: Number(cfg.margem_alvo),
      estoque_minimo_padrao: Number(cfg.estoque_minimo_padrao),
      possui_pin: Boolean(cfg.pin_dono),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao carregar configurações.' });
  }
});

router.put('/', async (req, res) => {
  const { meta_mensal, margem_alvo, estoque_minimo_padrao, novo_pin, remover_pin } = req.body;

  const meta = Number(meta_mensal);
  const margem = Number(margem_alvo);
  const estMin = Number(estoque_minimo_padrao);

  if (Number.isNaN(meta) || meta < 0) {
    return res.status(400).json({ erro: 'Meta mensal inválida.' });
  }
  if (Number.isNaN(margem) || margem < 0 || margem > 100) {
    return res.status(400).json({ erro: 'Margem alvo deve ficar entre 0% e 100%.' });
  }
  if (!Number.isInteger(estMin) || estMin < 0) {
    return res.status(400).json({ erro: 'Estoque mínimo padrão deve ser inteiro não negativo.' });
  }

  try {
    const atual = await getOrCreateConfig(req.empresa.id);
    let pinHash = atual.pin_dono;

    if (remover_pin) {
      pinHash = null;
    } else if (novo_pin && String(novo_pin).trim()) {
      const pinStr = String(novo_pin).trim();
      if (pinStr.length < 4) {
        return res.status(400).json({ erro: 'O PIN do Dono deve ter ao menos 4 caracteres.' });
      }
      pinHash = await bcrypt.hash(pinStr, 8);
    }

    await pool.query(
      `UPDATE configuracao_empresa
       SET meta_mensal = ?, margem_alvo = ?, estoque_minimo_padrao = ?, pin_dono = ?
       WHERE id_empresa = ?`,
      [meta, margem, estMin, pinHash, req.empresa.id]
    );

    res.json({
      mensagem: 'Configurações executivas atualizadas com sucesso.',
      meta_mensal: meta,
      margem_alvo: margem,
      estoque_minimo_padrao: estMin,
      possui_pin: Boolean(pinHash),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao salvar configurações.' });
  }
});

router.post('/validar-pin', async (req, res) => {
  const { pin } = req.body;

  try {
    const cfg = await getOrCreateConfig(req.empresa.id);
    if (!cfg.pin_dono) {
      return res.json({ valido: true });
    }

    if (!pin) {
      return res.status(400).json({ erro: 'Informe o PIN executivo.' });
    }

    const ok = await bcrypt.compare(String(pin), cfg.pin_dono);
    if (!ok) {
      return res.status(401).json({ erro: 'PIN incorreto.' });
    }

    res.json({ valido: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao validar PIN.' });
  }
});

module.exports = router;
