const pool = require('./database');

async function columnExists(tableName, columnName) {
  const dbName = process.env.DB_NAME || 'sistema_vendas';
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [dbName, tableName, columnName]
  );
  return Number(rows[0]?.total || 0) > 0;
}

async function ensureSchema() {
  if (!(await columnExists('empresa', 'dono_nome'))) {
    await pool.query(
      "ALTER TABLE empresa ADD COLUMN dono_nome VARCHAR(150) NOT NULL DEFAULT '' AFTER senha"
    );
  }

  if (!(await columnExists('empresa', 'dono_data_nascimento'))) {
    await pool.query(
      'ALTER TABLE empresa ADD COLUMN dono_data_nascimento DATE NULL AFTER dono_nome'
    );
  }

  if (!(await columnExists('produto', 'estoque'))) {
    await pool.query(
      'ALTER TABLE produto ADD COLUMN estoque INT NOT NULL DEFAULT 0 AFTER preco_custo'
    );
  }

  if (!(await columnExists('produto', 'estoque_minimo'))) {
    await pool.query(
      'ALTER TABLE produto ADD COLUMN estoque_minimo INT NOT NULL DEFAULT 5 AFTER estoque'
    );
  }

  if (!(await columnExists('venda', 'observacao'))) {
    await pool.query(
      "ALTER TABLE venda ADD COLUMN observacao VARCHAR(255) DEFAULT '' AFTER data_venda"
    );
  }

  if (!(await columnExists('venda', 'registrado_por'))) {
    await pool.query(
      "ALTER TABLE venda ADD COLUMN registrado_por VARCHAR(150) DEFAULT '' AFTER observacao"
    );
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS funcionario (
      id INT AUTO_INCREMENT PRIMARY KEY,
      id_empresa INT NOT NULL,
      nome VARCHAR(150) NOT NULL,
      data_nascimento DATE NOT NULL,
      email_pessoal VARCHAR(120) NOT NULL UNIQUE,
      email_empresa VARCHAR(100) NOT NULL,
      senha VARCHAR(255) NOT NULL,
      status ENUM('PENDENTE', 'ATIVO') NOT NULL DEFAULT 'PENDENTE',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_funcionario_empresa FOREIGN KEY (id_empresa)
        REFERENCES empresa (id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS compra (
      id INT AUTO_INCREMENT PRIMARY KEY,
      id_empresa INT NOT NULL,
      id_produto INT NOT NULL,
      quantidade INT NOT NULL CHECK (quantidade > 0),
      custo_unitario DECIMAL(10, 2) NOT NULL,
      fornecedor VARCHAR(150) DEFAULT '',
      observacao VARCHAR(255) DEFAULT '',
      data_compra DATE NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_compra_empresa FOREIGN KEY (id_empresa)
        REFERENCES empresa (id) ON DELETE CASCADE,
      CONSTRAINT fk_compra_produto FOREIGN KEY (id_produto)
        REFERENCES produto (id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS receita (
      id INT AUTO_INCREMENT PRIMARY KEY,
      id_empresa INT NOT NULL,
      titulo VARCHAR(150) NOT NULL,
      descricao VARCHAR(255) DEFAULT '',
      categoria VARCHAR(50) NOT NULL DEFAULT 'SERVICOS',
      valor DECIMAL(10, 2) NOT NULL,
      data_receita DATE NOT NULL,
      perfil_contexto ENUM('EMPRESA', 'DONO') NOT NULL DEFAULT 'DONO',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_receita_empresa FOREIGN KEY (id_empresa)
        REFERENCES empresa (id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS configuracao_empresa (
      id INT AUTO_INCREMENT PRIMARY KEY,
      id_empresa INT NOT NULL UNIQUE,
      meta_mensal DECIMAL(12, 2) NOT NULL DEFAULT 15000.00,
      margem_alvo DECIMAL(5, 2) NOT NULL DEFAULT 35.00,
      estoque_minimo_padrao INT NOT NULL DEFAULT 5,
      pin_dono VARCHAR(255) DEFAULT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_config_empresa FOREIGN KEY (id_empresa)
        REFERENCES empresa (id) ON DELETE CASCADE
    )
  `);
}

module.exports = { ensureSchema };
