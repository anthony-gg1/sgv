/**
 * SGV - Dashboard Analítico e Gráficos Contextualizados (Vendas, Compras & Receitas)
 */
(function () {
  let mesesSelecionados = 6;
  let analyticsData = null;
  let resumoData = null;
  const chartInstances = {};

  document.addEventListener('DOMContentLoaded', async () => {
    const ok = window.SGVLayout.initApp({
      activePage: 'analytics',
      title: 'Gráficos & Analytics',
      subtitle: 'Indicadores contextualizados de vendas, compras, receitas e saúde do estoque',
      allowedRoles: ['DONO'],
    });
    if (!ok) return;

    window.SGVStore.subscribe(() => {
      if (analyticsData && resumoData) renderAnalytics();
    });

    window.addEventListener('sgv:theme-changed', () => {
      if (analyticsData && resumoData) renderCharts();
    });

    await carregarDados();
  });

  async function carregarDados() {
    try {
      const [analytics, resumo] = await Promise.all([
        apiRequest(`/api/relatorios/analytics?meses=${mesesSelecionados}`),
        apiRequest('/api/relatorios/resumo'),
      ]);
      analyticsData = analytics;
      resumoData = resumo;
      renderAnalytics();
    } catch (err) {
      showAlert(err.message, 'danger');
    }
  }

  function destroyCharts() {
    Object.keys(chartInstances).forEach((id) => {
      if (chartInstances[id]) {
        chartInstances[id].destroy();
        delete chartInstances[id];
      }
    });
  }

  function buildInsights() {
    const serie = analyticsData.serie_mensal || [];
    const produtos = analyticsData.produtos || [];
    const isDono = window.SGVStore.isDono();
    const cfg = window.SGVStore.getState().config;

    const totalVendasPeriodo = serie.reduce((a, m) => a + m.receita_vendas, 0);
    const totalComprasPeriodo = serie.reduce((a, m) => a + m.total_compras, 0);
    const totalExtrasPeriodo = serie.reduce((a, m) => a + m.outras_receitas, 0);
    const ratioComprasVendas = totalVendasPeriodo > 0 ? (totalComprasPeriodo / totalVendasPeriodo) * 100 : 0;

    const picoMes = serie.reduce(
      (best, cur) => (cur.receita_vendas + cur.outras_receitas > best.receita_vendas + best.outras_receitas ? cur : best),
      serie[0] || { label: '—', receita_vendas: 0, outras_receitas: 0 }
    );

    let textoFluxo = '';
    if (totalVendasPeriodo === 0 && totalComprasPeriodo === 0) {
      textoFluxo = 'Ainda não há movimentações registradas neste recorte temporal. Registre vendas e compras para acompanhar a curva mensal.';
    } else if (ratioComprasVendas > 90) {
      textoFluxo = `Atenção ao fluxo de caixa: suas compras de reposição equivalem a ${ratioComprasVendas.toFixed(1)}% do faturamento de vendas no período. Avalie se houve formação estratégica de estoque ou necessidade de acelerar o giro.`;
    } else {
      textoFluxo = `Relação saudável: o investimento em compras representou ${ratioComprasVendas.toFixed(1)}% do faturamento de vendas, mantendo folga de caixa. O pico de entradas ocorreu em ${picoMes.label} (${formatCurrency(picoMes.receita_vendas + picoMes.outras_receitas)}).`;
    }

    const sortedByProfit = [...produtos].sort((a, b) => b.lucro - a.lucro);
    const sortedByQty = [...produtos].sort((a, b) => b.qtd_vendida - a.qtd_vendida);
    const topProd = isDono ? sortedByProfit[0] : sortedByQty[0];
    const margemMedia = resumoData.margem_media || 0;

    let textoProdutos = '';
    if (!produtos.length) {
      textoProdutos = 'Cadastre produtos e registre vendas para visualizar o comparativo de desempenho e rentabilidade por item.';
    } else if (isDono) {
      const baixaMargem = produtos.filter((p) => p.margem_percentual < cfg.margem_alvo);
      textoProdutos = `O destaque de rentabilidade é "${topProd?.nome}" com ${formatCurrency(topProd?.lucro || 0)} de lucro acumulado (margem de ${topProd?.margem_percentual || 0}%). A margem média das vendas está em ${margemMedia}% frente à meta de ${cfg.margem_alvo}%. ${
        baixaMargem.length
          ? `${baixaMargem.length} produto(s) estão abaixo da margem alvo configurada e merecem revisão de preço ou negociação com fornecedores.`
          : 'Todo o catálogo ativo opera igual ou acima da margem alvo configurada.'
      }`;
    } else {
      textoProdutos = `O item de maior giro operacional é "${topProd?.nome}" com ${topProd?.qtd_vendida || 0} unidades vendidas (${formatCurrency(topProd?.receita || 0)} em faturamento). Priorize a conferência de estoque desses itens campeões antes dos horários de pico.`;
    }

    const receitaTotal = (resumoData.receita_vendas || 0) + (resumoData.outras_receitas || 0);
    const pctExtras = receitaTotal > 0 ? ((resumoData.outras_receitas || 0) / receitaTotal) * 100 : 0;
    const pctVendas = receitaTotal > 0 ? 100 - pctExtras : 0;

    const textoComposicao =
      receitaTotal === 0
        ? 'Nenhuma entrada registrada ainda. Combine vendas diretas e outras receitas (serviços, comissões ou aportes) para enxergar a diversificação do faturamento.'
        : `As vendas diretas de produtos respondem por ${pctVendas.toFixed(1)}% das entradas totais, enquanto outras receitas (serviços, comissões, aportes e rendimentos) contribuem com ${pctExtras.toFixed(1)}% (${formatCurrency(resumoData.outras_receitas)}). Diversificar receitas reduz a dependência exclusiva de estoque físico.`;

    const criticos = produtos.filter((p) => p.estoque <= p.estoque_minimo);
    const textoEstoque =
      !produtos.length
        ? 'Sem produtos cadastrados para análise de cobertura de estoque.'
        : criticos.length
        ? `Existem ${criticos.length} produto(s) no nível crítico ou esgotado (${criticos.map((c) => c.nome).slice(0, 3).join(', ')}). Recomenda-se gerar pedido de reposição no módulo Compras para evitar perda de vendas.`
        : `Todos os ${produtos.length} produtos possuem estoque acima do mínimo configurado. ${
            isDono
              ? `O capital imobilizado atual é de ${formatCurrency(resumoData.capital_em_estoque)} com potencial de venda de ${formatCurrency(resumoData.potencial_venda_estoque)}.`
              : 'A operação está abastecida para atender a demanda atual.'
          }`;

    return {
      totalVendasPeriodo,
      totalComprasPeriodo,
      totalExtrasPeriodo,
      ratioComprasVendas,
      picoMes,
      textoFluxo,
      topProd,
      margemMedia,
      textoProdutos,
      pctVendas,
      pctExtras,
      textoComposicao,
      criticos,
      textoEstoque,
    };
  }

  function renderAnalytics() {
    const root = document.getElementById('analytics-root');
    if (!root || !analyticsData || !resumoData) return;

    const isDono = window.SGVStore.isDono();
    const ins = buildInsights();
    const ticketMedio = resumoData.total_vendas > 0 ? resumoData.receita_vendas / resumoData.total_vendas : 0;

    root.innerHTML = `
      <!-- Header + Controles de Período -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 class="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">Central Analítica Contextualizada</h2>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            ${
              isDono
                ? 'Análise executiva completa combinando Vendas, Compras, Outras Receitas, Margens e Estoque.'
                : 'Análise operacional de volume de vendas, entradas extras e giro de estoque.'
            }
          </p>
        </div>
        <div class="flex items-center gap-2.5 flex-wrap no-print">
          <div class="inline-flex rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 shadow-sm">
            ${[3, 6, 12]
              .map(
                (m) => `
              <button type="button" data-meses="${m}" class="px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  mesesSelecionados === m
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }">${m} meses</button>`
              )
              .join('')}
          </div>
          <button type="button" id="btn-print-analytics" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
            Imprimir
          </button>
        </div>
      </div>

      <!-- 1. SEÇÃO: FLUXO MENSAL (VENDAS x COMPRAS x OUTRAS RECEITAS) -->
      <section class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <span class="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 mb-1.5">1. Sazonalidade & Fluxo Mensal</span>
            <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">Comparativo: Vendas vs. Compras vs. Outras Receitas</h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">Acompanhe a relação entre o faturamento comercial, o desembolso com reposições e as entradas extras nos últimos ${mesesSelecionados} meses.</p>
          </div>
          <div class="grid grid-cols-3 gap-3 text-center">
            <div class="px-3 py-2 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50">
              <p class="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Vendas</p>
              <p class="text-sm font-black text-emerald-700 dark:text-emerald-300">${formatCurrency(ins.totalVendasPeriodo)}</p>
            </div>
            <div class="px-3 py-2 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50">
              <p class="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">Compras</p>
              <p class="text-sm font-black text-amber-700 dark:text-amber-300">${formatCurrency(ins.totalComprasPeriodo)}</p>
            </div>
            <div class="px-3 py-2 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200/70 dark:border-violet-900/50">
              <p class="text-[10px] font-bold uppercase text-violet-700 dark:text-violet-300">Extras</p>
              <p class="text-sm font-black text-violet-700 dark:text-violet-300">${formatCurrency(ins.totalExtrasPeriodo)}</p>
            </div>
          </div>
        </div>

        <div class="chart-container-lg">
          <canvas id="chart-fluxo-mensal"></canvas>
        </div>

        <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex items-start gap-3">
          <div class="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center flex-shrink-0">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          </div>
          <div>
            <p class="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">Interpretação & Tomada de Decisão</p>
            <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">${escapeHtml(ins.textoFluxo)}</p>
          </div>
        </div>
      </section>

      <!-- 2 e 3: GRADE COM RENTABILIDADE POR PRODUTO + COMPOSIÇÃO DE RECEITAS -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- 2. SEÇÃO: RENTABILIDADE / DESEMPENHO POR PRODUTO -->
        <section class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div>
            <div class="border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
              <span class="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 mb-1.5">
                ${isDono ? '2. Margem & Lucratividade' : '2. Giro Operacional'}
              </span>
              <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">
                ${isDono ? 'Receita vs. Lucro por Produto' : 'Faturamento & Unidades por Produto'}
              </h3>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                ${
                  isDono
                    ? 'Compare quais itens geram maior faturamento bruto e quais entregam lucro líquido real.'
                    : 'Identifique os produtos com maior demanda e saída no balcão.'
                }
              </p>
            </div>

            <div class="grid grid-cols-2 gap-3 mb-4">
              <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
                <p class="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">Líder do Catálogo</p>
                <p class="text-sm font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(ins.topProd?.nome || '—')}</p>
              </div>
              <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
                <p class="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">${isDono ? 'Margem Média Real' : 'Total Vendido'}</p>
                <p class="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">${isDono ? `${ins.margemMedia}%` : `${resumoData.unidades_vendidas} un.`}</p>
              </div>
            </div>

            <div class="chart-container">
              <canvas id="chart-produtos-desempenho"></canvas>
            </div>
          </div>

          <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
            <p class="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">Leitura Estratégica do Mix</p>
            <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">${escapeHtml(ins.textoProdutos)}</p>
          </div>
        </section>

        <!-- 3. SEÇÃO: COMPOSIÇÃO DE ENTRADAS (VENDAS x OUTRAS RECEITAS) -->
        <section class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div>
            <div class="border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
              <span class="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 mb-1.5">3. Origem das Entradas</span>
              <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">Composição: Vendas Diretas vs. Receitas Extras</h3>
              <p class="text-xs text-slate-500 dark:text-slate-400">Avalie o equilíbrio entre venda de mercadorias, serviços, comissões e aportes.</p>
            </div>

            <div class="grid grid-cols-3 gap-2.5 mb-4">
              <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
                <p class="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">% Vendas</p>
                <p class="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">${ins.pctVendas.toFixed(1)}%</p>
              </div>
              <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
                <p class="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">% Extras</p>
                <p class="text-sm font-extrabold text-violet-600 dark:text-violet-400">${ins.pctExtras.toFixed(1)}%</p>
              </div>
              <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
                <p class="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">Ticket Médio</p>
                <p class="text-sm font-extrabold text-slate-900 dark:text-white">${formatCurrency(ticketMedio)}</p>
              </div>
            </div>

            <div class="chart-container">
              <canvas id="chart-composicao-receitas"></canvas>
            </div>
          </div>

          <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
            <p class="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">Diversificação Financeira</p>
            <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">${escapeHtml(ins.textoComposicao)}</p>
          </div>
        </section>
      </div>

      <!-- 4. SEÇÃO: SAÚDE DE ESTOQUE & GIRO DE MERCADORIAS -->
      <section class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <span class="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 mb-1.5">4. Estoque & Reposição</span>
            <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">Saldo Atual em Estoque vs. Demanda Vendida</h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">Compare a quantidade disponível em prateleira com o volume histórico de vendas para planejar compras.</p>
          </div>
          <div class="flex items-center gap-3 flex-wrap">
            <div class="px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <p class="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">Saldo Total</p>
              <p class="text-sm font-black text-slate-900 dark:text-white">${resumoData.total_unidades_estoque} un.</p>
            </div>
            <div class="px-3.5 py-2 rounded-2xl ${ins.criticos.length ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800' : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800'} border">
              <p class="text-[10px] font-bold uppercase ${ins.criticos.length ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'}">Itens Críticos</p>
              <p class="text-sm font-black ${ins.criticos.length ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'}">${ins.criticos.length}</p>
            </div>
            ${
              isDono
                ? `<div class="px-3.5 py-2 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                    <p class="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-300">Capital Parado</p>
                    <p class="text-sm font-black text-indigo-700 dark:text-indigo-300">${formatCurrency(resumoData.capital_em_estoque)}</p>
                  </div>`
                : ''
            }
          </div>
        </div>

        <div class="chart-container">
          <canvas id="chart-estoque-giro"></canvas>
        </div>

        <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p class="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">Orientação de Reposição</p>
            <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">${escapeHtml(ins.textoEstoque)}</p>
          </div>
          <a href="compras.html" class="no-print whitespace-nowrap px-4 py-2 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-500 text-slate-950 shadow-sm transition-all">
            Planejar Compra →
          </a>
        </div>
      </section>
    `;

    root.querySelectorAll('[data-meses]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        mesesSelecionados = Number(btn.getAttribute('data-meses'));
        await carregarDados();
      });
    });

    document.getElementById('btn-print-analytics')?.addEventListener('click', () => window.print());

    renderCharts();
  }

  function renderCharts() {
    destroyCharts();
    if (!analyticsData || !resumoData) return;

    const isDark = document.documentElement.classList.contains('dark');
    const isDono = window.SGVStore.isDono();
    const textColor = isDark ? '#94a3b8' : '#475569';
    const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';

    const serie = analyticsData.serie_mensal || [];
    const produtos = analyticsData.produtos || [];

    // 1. Fluxo Mensal: Vendas vs Compras vs Outras Receitas
    const ctxFluxo = document.getElementById('chart-fluxo-mensal');
    if (ctxFluxo) {
      chartInstances.fluxo = new Chart(ctxFluxo, {
        type: 'bar',
        data: {
          labels: serie.map((s) => s.label),
          datasets: [
            {
              label: 'Vendas (R$)',
              data: serie.map((s) => s.receita_vendas),
              backgroundColor: '#10b981',
              borderRadius: 6,
            },
            {
              label: 'Compras / Reposição (R$)',
              data: serie.map((s) => s.total_compras),
              backgroundColor: '#f59e0b',
              borderRadius: 6,
            },
            {
              label: 'Outras Receitas (R$)',
              data: serie.map((s) => s.outras_receitas),
              backgroundColor: '#8b5cf6',
              borderRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'top',
              labels: { color: textColor, usePointStyle: true, boxWidth: 8, font: { size: 12, weight: '600' } },
            },
            tooltip: {
              callbacks: {
                label: (ctx) => ` ${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`,
              },
            },
          },
          scales: {
            x: { ticks: { color: textColor }, grid: { display: false } },
            y: {
              beginAtZero: true,
              ticks: { color: textColor, callback: (v) => `R$ ${v}` },
              grid: { color: gridColor },
            },
          },
        },
      });
    }

    // 2. Desempenho / Rentabilidade por Produto
    const ctxProd = document.getElementById('chart-produtos-desempenho');
    if (ctxProd) {
      const topProdutos = produtos.slice(0, 8);
      chartInstances.produtos = new Chart(ctxProd, {
        type: 'bar',
        data: {
          labels: topProdutos.map((p) => p.nome),
          datasets: isDono
            ? [
                {
                  label: 'Receita (R$)',
                  data: topProdutos.map((p) => p.receita),
                  backgroundColor: isDark ? '#6366f1' : '#4f46e5',
                  borderRadius: 6,
                },
                {
                  label: 'Lucro Líquido (R$)',
                  data: topProdutos.map((p) => p.lucro),
                  backgroundColor: '#10b981',
                  borderRadius: 6,
                },
              ]
            : [
                {
                  label: 'Faturamento (R$)',
                  data: topProdutos.map((p) => p.receita),
                  backgroundColor: '#10b981',
                  borderRadius: 6,
                },
              ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: { color: textColor, usePointStyle: true, boxWidth: 8 },
            },
            tooltip: {
              callbacks: {
                label: (ctx) => ` ${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`,
              },
            },
          },
          scales: {
            x: { ticks: { color: textColor }, grid: { display: false } },
            y: {
              beginAtZero: true,
              ticks: { color: textColor, callback: (v) => `R$ ${v}` },
              grid: { color: gridColor },
            },
          },
        },
      });
    }

    // 3. Composição de Receitas
    const ctxComp = document.getElementById('chart-composicao-receitas');
    if (ctxComp) {
      const catRows = analyticsData.receitas_por_categoria || [];
      const labels = ['Vendas Diretas'];
      const values = [resumoData.receita_vendas || 0];
      const colors = ['#4f46e5', '#10b981', '#06b6d4', '#8b5cf6', '#f59e0b', '#ec4899'];

      catRows.forEach((row) => {
        const info = RECEITA_CATEGORIAS[row.categoria];
        if (!isDono && info?.donoOnly) {
          return;
        }
        labels.push(info?.label || row.categoria);
        values.push(row.total);
      });

      const hasValues = values.some((v) => v > 0);
      chartInstances.composicao = new Chart(ctxComp, {
        type: 'doughnut',
        data: {
          labels: hasValues ? labels : ['Sem entradas registradas'],
          datasets: [
            {
              data: hasValues ? values : [1],
              backgroundColor: hasValues ? colors.slice(0, labels.length) : [isDark ? '#334155' : '#e2e8f0'],
              borderWidth: 2,
              borderColor: isDark ? '#0f172a' : '#ffffff',
              hoverOffset: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: textColor, usePointStyle: true, boxWidth: 10, padding: 14 },
            },
            tooltip: {
              callbacks: {
                label: (ctx) => (hasValues ? ` ${ctx.label}: ${formatCurrency(ctx.raw)}` : ' Sem dados ainda'),
              },
            },
          },
        },
      });
    }

    // 4. Saúde de Estoque vs Volume Vendido
    const ctxEst = document.getElementById('chart-estoque-giro');
    if (ctxEst) {
      const prods = produtos.slice(0, 10);
      chartInstances.estoque = new Chart(ctxEst, {
        type: 'bar',
        data: {
          labels: prods.map((p) => p.nome),
          datasets: [
            {
              label: 'Estoque Atual (un.)',
              data: prods.map((p) => p.estoque),
              backgroundColor: prods.map((p) => (p.estoque <= p.estoque_minimo ? '#f43f5e' : '#0ea5e9')),
              borderRadius: 6,
            },
            {
              label: 'Unidades Vendidas',
              data: prods.map((p) => p.qtd_vendida),
              backgroundColor: isDark ? '#64748b' : '#94a3b8',
              borderRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: { color: textColor, usePointStyle: true, boxWidth: 8 },
            },
          },
          scales: {
            x: { ticks: { color: textColor }, grid: { display: false } },
            y: {
              beginAtZero: true,
              ticks: { color: textColor, stepSize: 1 },
              grid: { color: gridColor },
            },
          },
        },
      });
    }
  }
})();
