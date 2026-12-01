const express = require('express');
const pool = require('../config/database');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/lucros-por-produto', authMiddleware.requireDono, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.id, p.nome, p.estoque, p.estoque_minimo, p.preco_venda, p.preco_custo,
              COALESCE(SUM(v.quantidade), 0) AS quantidade_vendida,
              COALESCE(SUM((v.valor_unitario - v.custo_unitario) * v.quantidade), 0) AS lucro_total,
              COALESCE(SUM(v.valor_unitario * v.quantidade), 0) AS receita_total
       FROM produto p
       LEFT JOIN venda v ON v.id_produto = p.id AND v.id_empresa = p.id_empresa
       WHERE p.id_empresa = ?
       GROUP BY p.id, p.nome, p.estoque, p.estoque_minimo, p.preco_venda, p.preco_custo
       ORDER BY lucro_total DESC`,
      [req.empresa.id]
    );

    const dados = rows.map((row) => {
      const receitaTotal = Number(Number(row.receita_total).toFixed(2));
      const lucroTotal = Number(Number(row.lucro_total).toFixed(2));
      const venda = Number(row.preco_venda);
      const custo = Number(row.preco_custo);
      const margemPct = venda > 0 ? Number((((venda - custo) / venda) * 100).toFixed(1)) : 0;

      return {
        id: row.id,
        nome: row.nome,
        estoque: Number(row.estoque),
        estoque_minimo: Number(row.estoque_minimo),
        quantidade_vendida: Number(row.quantidade_vendida),
        lucro_total: lucroTotal,
        receita_total: receitaTotal,
        margem_percentual: margemPct,
      };
    });

    const lucroConsolidado = Number(
      dados.reduce((acc, item) => acc + item.lucro_total, 0).toFixed(2)
    );

    res.json({ produtos: dados, lucro_consolidado: lucroConsolidado });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao gerar relatório de lucros.' });
  }
});

router.get('/comparativo-mensal', authMiddleware.requireDono, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         YEAR(v.data_venda) AS ano,
         MONTH(v.data_venda) AS mes,
         SUM(v.valor_unitario * v.quantidade) AS receita,
         SUM((v.valor_unitario - v.custo_unitario) * v.quantidade) AS lucro,
         SUM(v.quantidade) AS quantidade
       FROM venda v
       WHERE v.id_empresa = ?
         AND v.data_venda >= DATE_SUB(CURDATE(), INTERVAL 2 MONTH)
       GROUP BY ano, mes
       ORDER BY ano DESC, mes DESC
       LIMIT 2`,
      [req.empresa.id]
    );

    const agora = new Date();
    const mesAtual = agora.getMonth() + 1;
    const anoAtual = agora.getFullYear();

    let mesAnterior = mesAtual - 1;
    let anoAnterior = anoAtual;
    if (mesAnterior === 0) {
      mesAnterior = 12;
      anoAnterior -= 1;
    }

    const vazio = { receita: 0, lucro: 0, quantidade: 0 };

    const atual = rows.find((r) => Number(r.mes) === mesAtual && Number(r.ano) === anoAtual) || vazio;
    const anterior =
      rows.find((r) => Number(r.mes) === mesAnterior && Number(r.ano) === anoAnterior) || vazio;

    const formatar = (row) => ({
      receita: Number(Number(row.receita || 0).toFixed(2)),
      lucro: Number(Number(row.lucro || 0).toFixed(2)),
      quantidade: Number(row.quantidade || 0),
    });

    const mesAtualFmt = formatar(atual);
    const mesAnteriorFmt = formatar(anterior);

    const variacaoLucro =
      mesAnteriorFmt.lucro === 0
        ? mesAtualFmt.lucro > 0
          ? 100
          : 0
        : Number(
            (
              ((mesAtualFmt.lucro - mesAnteriorFmt.lucro) / Math.abs(mesAnteriorFmt.lucro)) *
              100
            ).toFixed(1)
          );

    res.json({
      mes_atual: {
        mes: mesAtual,
        ano: anoAtual,
        ...mesAtualFmt,
      },
      mes_anterior: {
        mes: mesAnterior,
        ano: anoAnterior,
        ...mesAnteriorFmt,
      },
      variacao_lucro_percentual: variacaoLucro,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao gerar comparativo mensal.' });
  }
});

router.get('/resumo', async (req, res) => {
  try {
    const isDono = req.empresa.role === 'DONO';

    const [vendaTotais] = await pool.query(
      `SELECT
         COUNT(*) AS total_vendas,
         COALESCE(SUM(quantidade), 0) AS unidades_vendidas,
         COALESCE(SUM((valor_unitario - custo_unitario) * quantidade), 0) AS lucro_vendas,
         COALESCE(SUM(valor_unitario * quantidade), 0) AS receita_vendas,
         COALESCE(SUM(custo_unitario * quantidade), 0) AS cmv_total
       FROM venda
       WHERE id_empresa = ?`,
      [req.empresa.id]
    );

    const [prodStats] = await pool.query(
      `SELECT
         COUNT(*) AS total_produtos,
         COALESCE(SUM(estoque), 0) AS total_unidades_estoque,
         COALESCE(SUM(CASE WHEN estoque <= estoque_minimo THEN 1 ELSE 0 END), 0) AS produtos_estoque_baixo,
         COALESCE(SUM(CASE WHEN estoque = 0 THEN 1 ELSE 0 END), 0) AS produtos_esgotados,
         COALESCE(SUM(estoque * preco_custo), 0) AS capital_em_estoque,
         COALESCE(SUM(estoque * preco_venda), 0) AS potencial_venda_estoque
       FROM produto
       WHERE id_empresa = ?`,
      [req.empresa.id]
    );

    const receitaVendas = Number(Number(vendaTotais[0].receita_vendas).toFixed(2));

    if (!isDono) {
      return res.json({
        total_produtos: Number(prodStats[0].total_produtos),
        total_unidades_estoque: Number(prodStats[0].total_unidades_estoque),
        produtos_estoque_baixo: Number(prodStats[0].produtos_estoque_baixo),
        produtos_esgotados: Number(prodStats[0].produtos_esgotados),
        total_vendas: Number(vendaTotais[0].total_vendas),
        unidades_vendidas: Number(vendaTotais[0].unidades_vendidas),
        receita_vendas: receitaVendas,
        receita_total: receitaVendas,
      });
    }

    const [compraTotais] = await pool.query(
      `SELECT
         COUNT(*) AS total_compras,
         COALESCE(SUM(quantidade), 0) AS unidades_compradas,
         COALESCE(SUM(quantidade * custo_unitario), 0) AS valor_total_compras
       FROM compra
       WHERE id_empresa = ?`,
      [req.empresa.id]
    );

    const [receitaTotais] = await pool.query(
      `SELECT
         COUNT(*) AS total_receitas_extras,
         COALESCE(SUM(valor), 0) AS valor_outras_receitas
       FROM receita
       WHERE id_empresa = ?`,
      [req.empresa.id]
    );

    const [funcStats] = await pool.query(
      `SELECT
         COUNT(*) AS total_funcionarios,
         COALESCE(SUM(CASE WHEN status = 'PENDENTE' THEN 1 ELSE 0 END), 0) AS funcionarios_pendentes
       FROM funcionario
       WHERE id_empresa = ?`,
      [req.empresa.id]
    );

    const lucroVendas = Number(Number(vendaTotais[0].lucro_vendas).toFixed(2));
    const cmvTotal = Number(Number(vendaTotais[0].cmv_total).toFixed(2));
    const outrasReceitas = Number(Number(receitaTotais[0].valor_outras_receitas).toFixed(2));
    const totalCompras = Number(Number(compraTotais[0].valor_total_compras).toFixed(2));
    const receitaTotalGeral = Number((receitaVendas + outrasReceitas).toFixed(2));
    const resultadoOperacional = Number((lucroVendas + outrasReceitas).toFixed(2));
    const fluxoCaixaLiquido = Number((receitaTotalGeral - totalCompras).toFixed(2));
    const margemMedia = receitaVendas > 0 ? Number(((lucroVendas / receitaVendas) * 100).toFixed(1)) : 0;

    res.json({
      total_produtos: Number(prodStats[0].total_produtos),
      total_unidades_estoque: Number(prodStats[0].total_unidades_estoque),
      produtos_estoque_baixo: Number(prodStats[0].produtos_estoque_baixo),
      produtos_esgotados: Number(prodStats[0].produtos_esgotados),
      capital_em_estoque: Number(Number(prodStats[0].capital_em_estoque).toFixed(2)),
      potencial_venda_estoque: Number(Number(prodStats[0].potencial_venda_estoque).toFixed(2)),

      total_vendas: Number(vendaTotais[0].total_vendas),
      unidades_vendidas: Number(vendaTotais[0].unidades_vendidas),
      receita_vendas: receitaVendas,
      receita_total: receitaVendas,
      cmv_total: cmvTotal,
      lucro_total: lucroVendas,
      margem_media: margemMedia,

      total_compras: Number(compraTotais[0].total_compras),
      unidades_compradas: Number(compraTotais[0].unidades_compradas),
      valor_total_compras: totalCompras,

      total_receitas_extras: Number(receitaTotais[0].total_receitas_extras),
      outras_receitas: outrasReceitas,
      receita_total_geral: receitaTotalGeral,
      resultado_operacional: resultadoOperacional,
      fluxo_caixa_liquido: fluxoCaixaLiquido,

      total_funcionarios: Number(funcStats[0].total_funcionarios),
      funcionarios_pendentes: Number(funcStats[0].funcionarios_pendentes),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao gerar resumo.' });
  }
});

router.get('/analytics', authMiddleware.requireDono, async (req, res) => {
  const mesesParam = Math.min(12, Math.max(2, Number(req.query.meses) || 6));

  try {
    const [vendasMensais] = await pool.query(
      `SELECT DATE_FORMAT(data_venda, '%Y-%m') AS ym,
              COALESCE(SUM(valor_unitario * quantidade), 0) AS receita_vendas,
              COALESCE(SUM((valor_unitario - custo_unitario) * quantidade), 0) AS lucro_vendas,
              COALESCE(SUM(quantidade), 0) AS qtd_vendida
       FROM venda
       WHERE id_empresa = ?
         AND data_venda >= DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL ? MONTH)
       GROUP BY ym
       ORDER BY ym ASC`,
      [req.empresa.id, mesesParam - 1]
    );

    const [comprasMensais] = await pool.query(
      `SELECT DATE_FORMAT(data_compra, '%Y-%m') AS ym,
              COALESCE(SUM(custo_unitario * quantidade), 0) AS total_compras,
              COALESCE(SUM(quantidade), 0) AS qtd_comprada
       FROM compra
       WHERE id_empresa = ?
         AND data_compra >= DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL ? MONTH)
       GROUP BY ym
       ORDER BY ym ASC`,
      [req.empresa.id, mesesParam - 1]
    );

    const [receitasMensais] = await pool.query(
      `SELECT DATE_FORMAT(data_receita, '%Y-%m') AS ym,
              COALESCE(SUM(valor), 0) AS outras_receitas
       FROM receita
       WHERE id_empresa = ?
         AND data_receita >= DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL ? MONTH)
       GROUP BY ym
       ORDER BY ym ASC`,
      [req.empresa.id, mesesParam - 1]
    );

    const [receitasPorCat] = await pool.query(
      `SELECT categoria, COALESCE(SUM(valor), 0) AS total
       FROM receita
       WHERE id_empresa = ?
       GROUP BY categoria`,
      [req.empresa.id]
    );

    const [produtosGiro] = await pool.query(
      `SELECT p.id, p.nome, p.estoque, p.estoque_minimo, p.preco_venda, p.preco_custo,
              COALESCE(SUM(v.quantidade), 0) AS qtd_vendida,
              COALESCE(SUM(v.valor_unitario * v.quantidade), 0) AS receita,
              COALESCE(SUM((v.valor_unitario - v.custo_unitario) * v.quantidade), 0) AS lucro
       FROM produto p
       LEFT JOIN venda v ON v.id_produto = p.id AND v.id_empresa = p.id_empresa
       WHERE p.id_empresa = ?
       GROUP BY p.id, p.nome, p.estoque, p.estoque_minimo, p.preco_venda, p.preco_custo
       ORDER BY receita DESC`,
      [req.empresa.id]
    );

    // Monta série contínua dos últimos N meses
    const nomesMeses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const serieMensal = [];
    const hoje = new Date();

    for (let i = mesesParam - 1; i >= 0; i--) {
      const ref = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
      const ym = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, '0')}`;
      const label = `${nomesMeses[ref.getMonth()]}/${String(ref.getFullYear()).slice(-2)}`;

      const v = vendasMensais.find((r) => r.ym === ym);
      const c = comprasMensais.find((r) => r.ym === ym);
      const r = receitasMensais.find((r) => r.ym === ym);

      serieMensal.push({
        ym,
        label,
        receita_vendas: Number(Number(v?.receita_vendas || 0).toFixed(2)),
        lucro_vendas: Number(Number(v?.lucro_vendas || 0).toFixed(2)),
        qtd_vendida: Number(v?.qtd_vendida || 0),
        total_compras: Number(Number(c?.total_compras || 0).toFixed(2)),
        qtd_comprada: Number(c?.qtd_comprada || 0),
        outras_receitas: Number(Number(r?.outras_receitas || 0).toFixed(2)),
      });
    }

    const produtosFormatados = produtosGiro.map((p) => {
      const venda = Number(p.preco_venda);
      const custo = Number(p.preco_custo);
      const margem = venda > 0 ? Number((((venda - custo) / venda) * 100).toFixed(1)) : 0;
      return {
        id: p.id,
        nome: p.nome,
        estoque: Number(p.estoque),
        estoque_minimo: Number(p.estoque_minimo),
        preco_venda: venda,
        preco_custo: custo,
        margem_percentual: margem,
        qtd_vendida: Number(p.qtd_vendida),
        receita: Number(Number(p.receita).toFixed(2)),
        lucro: Number(Number(p.lucro).toFixed(2)),
      };
    });

    const receitasCategorias = receitasPorCat.map((r) => ({
      categoria: r.categoria,
      total: Number(Number(r.total).toFixed(2)),
    }));

    res.json({
      meses_analisados: mesesParam,
      serie_mensal: serieMensal,
      produtos: produtosFormatados,
      receitas_por_categoria: receitasCategorias,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao gerar analytics.' });
  }
});

module.exports = router;
