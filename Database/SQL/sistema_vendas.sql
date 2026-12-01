-- SGV — Sistema de Gerenciamento de Vendas
-- Schema principal (MariaDB / MySQL)

CREATE DATABASE IF NOT EXISTS sistema_vendas;

USE sistema_vendas;

DROP TABLE IF EXISTS configuracao_empresa;
DROP TABLE IF EXISTS funcionario;
DROP TABLE IF EXISTS receita;
DROP TABLE IF EXISTS compra;
DROP TABLE IF EXISTS venda;
DROP TABLE IF EXISTS produto;
DROP TABLE IF EXISTS empresa;

CREATE TABLE empresa (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(150) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  senha VARCHAR(255) NOT NULL,
  dono_nome VARCHAR(150) NOT NULL DEFAULT '',
  dono_data_nascimento DATE NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE funcionario (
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
);

CREATE TABLE produto (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_empresa INT NOT NULL,
  nome VARCHAR(100) NOT NULL,
  descricao VARCHAR(255) DEFAULT '',
  preco_venda DECIMAL(10, 2) NOT NULL,
  preco_custo DECIMAL(10, 2) NOT NULL,
  estoque INT NOT NULL DEFAULT 0,
  estoque_minimo INT NOT NULL DEFAULT 5,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_produto_empresa FOREIGN KEY (id_empresa)
    REFERENCES empresa (id) ON DELETE CASCADE
);

CREATE TABLE venda (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_empresa INT NOT NULL,
  id_produto INT NOT NULL,
  quantidade INT NOT NULL CHECK (quantidade > 0),
  valor_unitario DECIMAL(10, 2) NOT NULL,
  custo_unitario DECIMAL(10, 2) NOT NULL,
  data_venda DATE NOT NULL,
  observacao VARCHAR(255) DEFAULT '',
  registrado_por VARCHAR(150) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_venda_empresa FOREIGN KEY (id_empresa)
    REFERENCES empresa (id) ON DELETE CASCADE,
  CONSTRAINT fk_venda_produto FOREIGN KEY (id_produto)
    REFERENCES produto (id) ON DELETE CASCADE
);

CREATE TABLE compra (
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
);

CREATE TABLE receita (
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
);

CREATE TABLE configuracao_empresa (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_empresa INT NOT NULL UNIQUE,
  meta_mensal DECIMAL(12, 2) NOT NULL DEFAULT 15000.00,
  margem_alvo DECIMAL(5, 2) NOT NULL DEFAULT 35.00,
  estoque_minimo_padrao INT NOT NULL DEFAULT 5,
  pin_dono VARCHAR(255) DEFAULT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_config_empresa FOREIGN KEY (id_empresa)
    REFERENCES empresa (id) ON DELETE CASCADE
);
