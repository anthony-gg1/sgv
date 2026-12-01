require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./config/database');

async function popularDadosComplementaresDemo(empresaId, emailEmpresa = 'demo@sgv.com') {
  await pool.query(
    `UPDATE empresa
     SET dono_nome = CASE WHEN dono_nome = '' THEN 'Carlos Mendes (Demo)' ELSE dono_nome END,
         dono_data_nascimento = COALESCE(dono_data_nascimento, '1988-05-14')
     WHERE id = ?`,
    [empresaId]
  );

  const [[funcCount]] = await pool.query(
    'SELECT COUNT(*) AS total FROM funcionario WHERE id_empresa = ?',
    [empresaId]
  );

  if (Number(funcCount.total) === 0) {
    const hashFunc = await bcrypt.hash('func123', 10);
    await pool.query(
      `INSERT INTO funcionario (id_empresa, nome, data_nascimento, email_pessoal, email_empresa, senha, status)
       VALUES
         (?, 'Ana Paula Silva', '1997-08-22', 'ana.func@sgv.com', ?, ?, 'ATIVO'),
         (?, 'Lucas Oliveira', '2000-03-10', 'lucas.func@sgv.com', ?, ?, 'PENDENTE')`,
      [empresaId, emailEmpresa, hashFunc, empresaId, emailEmpresa, hashFunc]
    );
  }

  const [prodRows] = await pool.query(
    'SELECT id, nome, preco_venda, preco_custo, estoque FROM produto WHERE id_empresa = ?',
    [empresaId]
  );

  const estoquesPadrao = [24, 14, 4, 18, 30];
  const minimosPadrao = [8, 5, 5, 6, 10];
  for (let i = 0; i < prodRows.length; i++) {
    if (Number(prodRows[i].estoque) === 0) {
      const est = estoquesPadrao[i] ?? 15;
      const min = minimosPadrao[i] ?? 5;
      await pool.query('UPDATE produto SET estoque = ?, estoque_minimo = ? WHERE id = ?', [
        est,
        min,
        prodRows[i].id,
      ]);
    }
  }

  const hoje = new Date();
  const dataRelativa = (diasAtras) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - diasAtras);
    return d.toISOString().slice(0, 10);
  };

  const [[compraCount]] = await pool.query(
    'SELECT COUNT(*) AS total FROM compra WHERE id_empresa = ?',
    [empresaId]
  );

  if (Number(compraCount.total) === 0 && prodRows.length >= 3) {
    const comprasDemo = [
      [prodRows[0].id, 30, prodRows[0].preco_custo, 'Distribuidora Bebidas Sul', 'Reposição quinzenal', dataRelativa(38)],
      [prodRows[1].id, 20, prodRows[1].preco_custo, 'Frigorífico Bom Corte', 'Lote artesanal', dataRelativa(25)],
      [prodRows[2].id, 15, prodRows[2].preco_custo, 'Massas & Queijos Ltda', 'Insumos de pizza', dataRelativa(18)],
      [prodRows[3]?.id || prodRows[0].id, 25, prodRows[3]?.preco_custo || prodRows[0].preco_custo, 'Hortifruti Central', 'Reposição batatas', dataRelativa(8)],
      [prodRows[4]?.id || prodRows[0].id, 35, prodRows[4]?.preco_custo || prodRows[0].preco_custo, 'Pomar Direto', 'Laranjas selecionadas', dataRelativa(4)],
    ];

    for (const [idProd, qtd, custo, forn, obs, dt] of comprasDemo) {
      await pool.query(
        `INSERT INTO compra (id_empresa, id_produto, quantidade, custo_unitario, fornecedor, observacao, data_compra)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [empresaId, idProd, qtd, custo, forn, obs, dt]
      );
    }
  }

  const [[receitaCount]] = await pool.query(
    'SELECT COUNT(*) AS total FROM receita WHERE id_empresa = ?',
    [empresaId]
  );

  if (Number(receitaCount.total) === 0) {
    const receitasDemo = [
      ['Taxa de Entrega & Eventos', 'Serviço de entrega rápida e catering corporativo', 'SERVICOS', 850.0, dataRelativa(28), 'DONO'],
      ['Aporte de Capital do Sócio', 'Reforço de caixa para expansão de estoque', 'APORTE', 2500.0, dataRelativa(20), 'DONO'],
      ['Rendimento Conta Empresarial', 'Rendimento automático CDB liquidez diária', 'RENDIMENTOS', 185.5, dataRelativa(12), 'DONO'],
      ['Comissão Parceiro Delivery', 'Bônus mensal por volume de pedidos', 'COMISSOES', 420.0, dataRelativa(5), 'DONO'],
    ];

    for (const [titulo, desc, cat, val, dt, perfil] of receitasDemo) {
      await pool.query(
        `INSERT INTO receita (id_empresa, titulo, descricao, categoria, valor, data_receita, perfil_contexto)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [empresaId, titulo, desc, cat, val, dt, perfil]
      );
    }
  }

  await pool.query(
    'INSERT IGNORE INTO configuracao_empresa (id_empresa, meta_mensal, margem_alvo, estoque_minimo_padrao) VALUES (?, 12000.00, 40.00, 5)',
    [empresaId]
  );
}

async function seedIfNeeded() {
  if (process.env.SEED_DEMO !== 'true') {
    return;
  }

  const email = 'demo@sgv.com';
  const [existente] = await pool.query('SELECT id, email FROM empresa WHERE email = ?', [email]);

  if (existente.length) {
    await popularDadosComplementaresDemo(existente[0].id, existente[0].email);
    return;
  }

  const hash = await bcrypt.hash('demo123', 10);

  const [empresaResult] = await pool.query(
    'INSERT INTO empresa (nome, email, senha, dono_nome, dono_data_nascimento) VALUES (?, ?, ?, ?, ?)',
    ['Empresa Demo SGV', email, hash, 'Carlos Mendes (Demo)', '1988-05-14']
  );

  const empresaId = empresaResult.insertId;

  const produtos = [
    ['Refrigerante', 'Coca-Cola 2L', 12.5, 8.0, 24, 8],
    ['Hambúrguer', 'Artesanal Blend 180g', 25.0, 14.0, 14, 5],
    ['Pizza', 'Calabresa Grande', 30.0, 18.0, 4, 5],
    ['Batata Frita', 'Porção média crocante', 15.0, 6.0, 18, 6],
    ['Suco Natural', 'Laranja 500ml', 10.0, 4.0, 30, 10],
  ];

  for (const [nome, descricao, venda, custo, estoque, estoqueMin] of produtos) {
    await pool.query(
      'INSERT INTO produto (id_empresa, nome, descricao, preco_venda, preco_custo, estoque, estoque_minimo) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [empresaId, nome, descricao, venda, custo, estoque, estoqueMin]
    );
  }

  const [prodRows] = await pool.query(
    'SELECT id, preco_venda, preco_custo FROM produto WHERE id_empresa = ?',
    [empresaId]
  );

  const hoje = new Date();
  const mesPassado = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 15);
  const doisMesesAtras = new Date(hoje.getFullYear(), hoje.getMonth() - 2, 18);
  const mesAtual = new Date(hoje.getFullYear(), hoje.getMonth(), Math.min(10, hoje.getDate()));

  const vendasDemo = [
    [prodRows[0].id, 6, doisMesesAtras, 'Pedido balcão', 'Carlos Mendes (Demo)'],
    [prodRows[1].id, 4, doisMesesAtras, 'Combo jantar', 'Ana Paula Silva'],
    [prodRows[0].id, 5, mesPassado, 'Venda varejo', 'Ana Paula Silva'],
    [prodRows[1].id, 3, mesPassado, 'Delivery', 'Ana Paula Silva'],
    [prodRows[2].id, 2, mesPassado, 'Retirada loja', 'Carlos Mendes (Demo)'],
    [prodRows[0].id, 8, mesAtual, 'Evento local', 'Ana Paula Silva'],
    [prodRows[3].id, 6, mesAtual, 'Balcão', 'Ana Paula Silva'],
    [prodRows[4].id, 10, mesAtual, 'Almoço executivo', 'Carlos Mendes (Demo)'],
    [prodRows[2].id, 4, mesAtual, 'Fim de semana', 'Ana Paula Silva'],
  ];

  for (const [idProduto, qtd, data, obs, autor] of vendasDemo) {
    const prod = prodRows.find((p) => p.id === idProduto);
    await pool.query(
      `INSERT INTO venda (id_empresa, id_produto, quantidade, valor_unitario, custo_unitario, data_venda, observacao, registrado_por)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [empresaId, idProduto, qtd, prod.preco_venda, prod.preco_custo, data.toISOString().slice(0, 10), obs, autor]
    );
  }

  await popularDadosComplementaresDemo(empresaId, email);

  console.log('Conta demo criada: Dono demo@sgv.com / demo123 | Func ana.func@sgv.com / func123');
}

module.exports = { seedIfNeeded };
