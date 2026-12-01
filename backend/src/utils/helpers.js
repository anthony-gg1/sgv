function calcularLucro(valorUnitario, custoUnitario, quantidade) {
  return Number(((valorUnitario - custoUnitario) * quantidade).toFixed(2));
}

function formatarProduto(row) {
  const venda = Number(row.preco_venda);
  const custo = Number(row.preco_custo);
  const lucroUnitario = Number((venda - custo).toFixed(2));
  const margemPercentual = venda > 0 ? Number(((lucroUnitario / venda) * 100).toFixed(1)) : 0;

  return {
    id: row.id,
    nome: row.nome,
    descricao: row.descricao || '',
    preco_venda: venda,
    preco_custo: custo,
    estoque: Number(row.estoque ?? 0),
    estoque_minimo: Number(row.estoque_minimo ?? 5),
    lucro_unitario: lucroUnitario,
    margem_percentual: margemPercentual,
    created_at: row.created_at,
  };
}

function formatarVenda(row) {
  const lucro = calcularLucro(row.valor_unitario, row.custo_unitario, row.quantidade);
  const receita = Number((Number(row.valor_unitario) * Number(row.quantidade)).toFixed(2));
  const custoTotal = Number((Number(row.custo_unitario) * Number(row.quantidade)).toFixed(2));

  return {
    id: row.id,
    id_produto: row.id_produto,
    produto_nome: row.produto_nome,
    quantidade: Number(row.quantidade),
    valor_unitario: Number(row.valor_unitario),
    custo_unitario: Number(row.custo_unitario),
    custo_total: custoTotal,
    receita,
    lucro,
    data_venda: row.data_venda,
    observacao: row.observacao || '',
    created_at: row.created_at,
  };
}

function formatarCompra(row) {
  const quantidade = Number(row.quantidade);
  const custoUnitario = Number(row.custo_unitario);
  const valorTotal = Number((quantidade * custoUnitario).toFixed(2));

  return {
    id: row.id,
    id_produto: row.id_produto,
    produto_nome: row.produto_nome,
    quantidade,
    custo_unitario: custoUnitario,
    valor_total: valorTotal,
    fornecedor: row.fornecedor || '',
    observacao: row.observacao || '',
    data_compra: row.data_compra,
    created_at: row.created_at,
  };
}

function formatarReceita(row) {
  return {
    id: row.id,
    titulo: row.titulo,
    descricao: row.descricao || '',
    categoria: row.categoria || 'SERVICOS',
    valor: Number(row.valor),
    data_receita: row.data_receita,
    perfil_contexto: row.perfil_contexto || 'EMPRESA',
    created_at: row.created_at,
  };
}

module.exports = {
  calcularLucro,
  formatarProduto,
  formatarVenda,
  formatarCompra,
  formatarReceita,
};
