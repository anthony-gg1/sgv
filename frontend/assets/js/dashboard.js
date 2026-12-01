/**
 * SGV - Visão Geral (Separada para Dono da Empresa vs Funcionário)
 */
(function () {
  let cachedData = null;

  document.addEventListener('DOMContentLoaded', async () => {
    const ok = window.SGVLayout.initApp({
      activePage: 'dashboard',
      title: 'Visão Geral',
      subtitle: 'Resumo adaptado ao seu perfil de acesso autenticado',
    });
    if (!ok) return;

    window.SGVStore.subscribe(() => {
      if (cachedData) renderDashboard();
    });

    await carregarDados();
  });

  async function carregarDados() {
    const isDono = window.SGVStore.isDono();

    try {
      if (isDono) {
        const [resumo, comparativo, produtosRes, vendasRes, comprasRes, receitasRes] = await Promise.all([
          apiRequest('/api/relatorios/resumo'),
          apiRequest('/api/relatorios/comparativo-mensal'),
          apiRequest('/api/produtos'),
          apiRequest('/api/vendas'),
          apiRequest('/api/compras'),
          apiRequest('/api/receitas'),
        ]);

        cachedData = {
          resumo,
          comparativo,
          produtos: produtosRes.produtos || [],
          vendas: vendasRes.vendas || [],
          compras: comprasRes.compras || [],
          receitas: receitasRes.receitas || [],
        };
      } else {
        const [resumo, produtosRes, vendasRes] = await Promise.all([
          apiRequest('/api/relatorios/resumo'),
          apiRequest('/api/produtos'),
          apiRequest('/api/vendas'),
        ]);

        cachedData = {
          resumo,
          comparativo: { variacao_lucro_percentual: 0 },
          produtos: produtosRes.produtos || [],
          vendas: vendasRes.vendas || [],
          compras: [],
          receitas: [],
        };
      }

      renderDashboard();
    } catch (err) {
      showAlert(err.message, 'danger');
    }
  }

  function renderDashboard() {
    const root = document.getElementById('dashboard-root');
    if (!root || !cachedData) return;

    const { resumo, comparativo, produtos, vendas, compras, receitas } = cachedData;
    const state = window.SGVStore.getState();
    const isDono = state.activeProfile === 'DONO';
    const empresa = getEmpresa() || { nome: 'Sua Empresa' };
    const usuario = getUsuario() || { nome: empresa.nome };
    const cfg = state.config;

    const lowStock = produtos.filter((p) => p.estoque <= p.estoque_minimo);
    const metaPct = cfg.meta_mensal > 0
      ? Math.min(100, Math.round(((resumo.receita_total_geral || 0) / cfg.meta_mensal) * 100))
      : 0;

    const feed = isDono
      ? [
          ...vendas.slice(0, 4).map((v) => ({
            tipo: 'VENDA',
            titulo: `Venda: ${v.produto_nome} (${v.quantidade} un.)`,
            data: v.data_venda,
            valor: v.receita,
            sinal: '+',
            badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
          })),
          ...compras.slice(0, 4).map((c) => ({
            tipo: 'COMPRA',
            titulo: `Reposição: ${c.produto_nome} (+${c.quantidade} un.)`,
            data: c.data_compra,
            valor: c.valor_total,
            sinal: '-',
            badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
          })),
          ...receitas.slice(0, 4).map((r) => ({
            tipo: 'RECEITA',
            titulo: `Receita: ${r.titulo}`,
            data: r.data_receita,
            valor: r.valor,
            sinal: '+',
            badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
          })),
        ]
          .sort((a, b) => String(b.data).localeCompare(String(a.data)))
          .slice(0, 6)
      : vendas.slice(0, 6).map((v) => ({
          tipo: 'VENDA',
          titulo: `Venda: ${v.produto_nome} (${v.quantidade} un.)`,
          data: v.data_venda,
          valor: v.receita,
          sinal: '+',
          badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
        }));

    const variacao = comparativo.variacao_lucro_percentual || 0;
    const variacaoLabel = `${variacao >= 0 ? '+' : ''}${variacao}%`;

    root.innerHTML = `
      ${
        isDono && resumo.funcionarios_pendentes > 0
          ? `
        <div class="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div class="flex items-center gap-3">
            <span class="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 font-black flex items-center justify-center flex-shrink-0">${resumo.funcionarios_pendentes}</span>
            <div>
              <p class="text-sm font-extrabold text-amber-950 dark:text-amber-200">Solicitação de Funcionário Aguardando Aprovação</p>
              <p class="text-xs text-amber-800 dark:text-amber-300">Há ${resumo.funcionarios_pendentes} cadastro(s) de funcionário pendente(s) no Controle de Usuários.</p>
            </div>
          </div>
          <a href="usuarios.html" class="px-4 py-2 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-500 text-slate-950 whitespace-nowrap shadow-sm transition-all">
            Revisar Solicitações →
          </a>
        </div>`
          : ''
      }

      <!-- Hero Contextual Banner -->
      <section class="rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden ${
        isDono
          ? 'bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700'
          : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700'
      }">
        <div class="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div>
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-bold uppercase tracking-wider mb-3">
              <span class="w-2 h-2 rounded-full bg-white animate-pulse"></span>
              ${isDono ? `Dono da Empresa • ${escapeHtml(empresa.nome)}` : `Funcionário • ${escapeHtml(empresa.nome)}`}
            </div>
            <h2 class="text-2xl sm:text-3xl font-black tracking-tight">Olá, ${escapeHtml(usuario.nome || empresa.nome)}</h2>
            <p class="text-white/85 text-sm sm:text-base mt-1 max-w-2xl">
              ${
                isDono
                  ? 'Gerencie estoque, compras, receitas, gráficos analíticos e controle os perfis da sua equipe.'
                  : 'Registre vendas no PDV com baixa automática de estoque e consulte a disponibilidade de produtos.'
              }
            </p>
          </div>

          <div class="flex flex-wrap gap-2.5">
            <a href="vendas.html?nova=1" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 font-bold text-sm hover:bg-slate-100 shadow-md transition-all active:scale-95">
              <svg class="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
              Nova Venda
            </a>
            ${
              isDono
                ? `
              <a href="compras.html?nova=1" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-sm transition-all">
                Repor Estoque
              </a>
              <a href="receitas.html?nova=1" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-sm transition-all">
                Nova Receita
              </a>
              <a href="usuarios.html" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-sm transition-all">
                Equipe
              </a>`
                : `
              <a href="produtos.html" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-sm transition-all">
                Consultar Produtos
              </a>`
            }
          </div>
        </div>
      </section>

      <!-- KPIs Contextuais -->
      <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        ${
          isDono
            ? `
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Receita Total Geral</p>
            <p class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1.5">${formatCurrency(resumo.receita_total_geral)}</p>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-2">Vendas (${formatCurrency(resumo.receita_vendas)}) + Extras (${formatCurrency(resumo.outras_receitas)})</p>
          </div>
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <div class="flex items-center justify-between">
              <p class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Resultado Operacional</p>
              <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${variacao >= 0 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'}">${variacaoLabel} mês</span>
            </div>
            <p class="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1.5">${formatCurrency(resumo.resultado_operacional)}</p>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-2">Margem média em vendas: <strong>${resumo.margem_media}%</strong> (Alvo: ${cfg.margem_alvo}%)</p>
          </div>
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Capital em Estoque</p>
            <p class="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400 mt-1.5">${formatCurrency(resumo.capital_em_estoque)}</p>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-2">${resumo.total_unidades_estoque} un. | Potencial: <strong>${formatCurrency(resumo.potencial_venda_estoque)}</strong></p>
          </div>
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Fluxo (Entradas - Compras)</p>
            <p class="text-2xl sm:text-3xl font-black ${resumo.fluxo_caixa_liquido >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-400'} mt-1.5">${formatCurrency(resumo.fluxo_caixa_liquido)}</p>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-2">Investido em compras: <strong>${formatCurrency(resumo.valor_total_compras)}</strong></p>
          </div>
        `
            : `
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Produtos no Catálogo</p>
            <p class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1.5">${resumo.total_produtos}</p>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-2">${resumo.total_unidades_estoque} unidades disponíveis em estoque</p>
          </div>
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Vendas Registradas</p>
            <p class="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1.5">${resumo.total_vendas}</p>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-2">${resumo.unidades_vendidas} unidades vendidas</p>
          </div>
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Faturamento em Vendas</p>
            <p class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1.5">${formatCurrency(resumo.receita_vendas)}</p>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-2">Total faturado no PDV</p>
          </div>
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Alertas de Estoque</p>
            <p class="text-2xl sm:text-3xl font-black ${lowStock.length ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'} mt-1.5">${lowStock.length}</p>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-2">${lowStock.length ? 'Comunique o Dono p/ reposição' : 'Todos os itens em nível seguro'}</p>
          </div>
        `
        }
      </section>

      <!-- Bloco Central: DRE (Dono) / Fluxo do Funcionário (Funcionário) + Alertas de Estoque -->
      <section class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          ${
            isDono
              ? `
            <div class="flex flex-wrap items-center justify-between gap-2 mb-5">
              <div>
                <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">DRE Gerencial Simplificado & Meta</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">Demonstrativo consolidado exclusivo do Dono da Empresa</p>
              </div>
              <a href="analytics.html" class="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline">Ver Gráficos & Analytics →</a>
            </div>
            <div class="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              <div class="py-2.5 flex justify-between"><span class="text-slate-600 dark:text-slate-300">(+) Receita Bruta de Vendas</span><span class="font-bold text-emerald-600 dark:text-emerald-400">+ ${formatCurrency(resumo.receita_vendas)}</span></div>
              <div class="py-2.5 flex justify-between"><span class="text-slate-600 dark:text-slate-300">(+) Outras Receitas (Serviços, Aportes, Rendimentos)</span><span class="font-bold text-indigo-600 dark:text-indigo-400">+ ${formatCurrency(resumo.outras_receitas)}</span></div>
              <div class="py-2.5 flex justify-between"><span class="text-slate-600 dark:text-slate-300">(-) Custo das Mercadorias Vendidas (CMV)</span><span class="font-semibold text-rose-600 dark:text-rose-400">- ${formatCurrency(resumo.cmv_total)}</span></div>
              <div class="py-3 flex justify-between bg-slate-50 dark:bg-slate-800/60 px-3 rounded-xl mt-2">
                <span class="font-extrabold text-slate-900 dark:text-white">(=) Resultado Operacional Consolidado</span>
                <span class="font-black text-base text-emerald-600 dark:text-emerald-400">${formatCurrency(resumo.resultado_operacional)}</span>
              </div>
            </div>

            <div class="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
              <div class="flex items-center justify-between text-xs font-bold mb-2">
                <span class="text-slate-600 dark:text-slate-300 uppercase tracking-wider">Progresso da Meta de Faturamento (${formatCurrency(cfg.meta_mensal)})</span>
                <span class="text-indigo-600 dark:text-indigo-400">${metaPct}%</span>
              </div>
              <div class="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div class="h-full bg-gradient-to-r from-indigo-600 to-violet-600 rounded-full transition-all duration-500" style="width: ${metaPct}%"></div>
              </div>
            </div>
          `
              : `
            <div class="flex items-center justify-between mb-4">
              <div>
                <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">Rotina Operacional — Funcionário</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">Suas permissões e fluxo de trabalho no SGV</p>
              </div>
              <a href="help.html" class="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800">Guia do Funcionário</a>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
                <p class="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase mb-1">1. Vendas & Baixa Automática</p>
                <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">Toda venda registrada em <strong>Vendas (PDV)</strong> subtrai automaticamente do estoque e bloqueia saídas sem saldo.</p>
              </div>
              <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
                <p class="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-1">2. Consulta de Produtos</p>
                <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">Verifique preços de venda e quantidades disponíveis em tempo real no catálogo de <strong>Produtos & Estoque</strong>.</p>
              </div>
              <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
                <p class="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase mb-1">3. Aviso de Estoque Baixo</p>
                <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">Ao notar um item com alerta amarelo ou esgotado, avise o <strong>Dono da Empresa</strong> para registrar a reposição.</p>
              </div>
              <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
                <p class="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase mb-1">4. Área Gerencial Protegida</p>
                <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">Gráficos, receitas, compras de reposição, custos e controle de usuários são acessados exclusivamente pelo Dono.</p>
              </div>
            </div>
          `
          }
        </div>

        <!-- Alertas de Estoque -->
        <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-base font-extrabold text-slate-900 dark:text-white">Monitor de Estoque</h3>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${lowStock.length ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'}">
              ${lowStock.length} alerta(s)
            </span>
          </div>
          <div class="flex-1 space-y-2.5">
            ${
              lowStock.length === 0
                ? `<div class="py-8 text-center text-sm text-slate-500 dark:text-slate-400">Todos os produtos estão acima do estoque mínimo configurado.</div>`
                : lowStock
                    .slice(0, 5)
                    .map(
                      (p) => `
                  <div class="flex items-center justify-between p-3 rounded-2xl border ${
                    p.estoque === 0
                      ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60'
                      : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60'
                  }">
                    <div class="min-w-0 pr-2">
                      <p class="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(p.nome)}</p>
                      <p class="text-[11px] text-slate-600 dark:text-slate-400">Mínimo: ${p.estoque_minimo} un.</p>
                    </div>
                    <span class="px-2.5 py-1 rounded-xl text-xs font-extrabold whitespace-nowrap ${
                      p.estoque === 0 ? 'bg-rose-600 text-white' : 'bg-amber-500 text-slate-950'
                    }">${p.estoque} un.</span>
                  </div>`
                    )
                    .join('')
            }
          </div>
          ${
            isDono
              ? `<a href="compras.html" class="mt-4 w-full text-center py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors">
                  Ir para Compras & Reposição →
                </a>`
              : `<a href="produtos.html" class="mt-4 w-full text-center py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors">
                  Ver Catálogo Completo →
                </a>`
          }
        </div>
      </section>

      <!-- Acesso Rápido aos Módulos + Últimas Movimentações -->
      <section class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-base font-extrabold text-slate-900 dark:text-white">Módulos Disponíveis</h3>
            <span class="text-xs text-slate-400">${isDono ? 'Acesso completo do Dono' : 'Acesso operacional do Funcionário'}</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            <a href="produtos.html" class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 transition-all group">
              <p class="text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">Produtos & Estoque</p>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">${resumo.total_produtos} itens no catálogo</p>
            </a>
            <a href="vendas.html" class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 transition-all group">
              <p class="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400">Vendas (PDV)</p>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">${resumo.total_vendas} vendas realizadas</p>
            </a>
            ${
              isDono
                ? `
              <a href="compras.html" class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500 hover:bg-amber-50/40 dark:hover:bg-amber-950/20 transition-all group">
                <p class="text-sm font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400">Compras & Reposição</p>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">${resumo.total_compras} entradas de estoque</p>
              </a>
              <a href="receitas.html" class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-violet-400 dark:hover:border-violet-500 hover:bg-violet-50/40 dark:hover:bg-violet-950/20 transition-all group">
                <p class="text-sm font-bold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400">Receitas</p>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">${resumo.total_receitas_extras} lançamentos extras</p>
              </a>
              <a href="analytics.html" class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 transition-all group">
                <p class="text-sm font-bold text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400">Gráficos & Analytics</p>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Análises e KPIs explicados</p>
              </a>
              <a href="usuarios.html" class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 transition-all group">
                <p class="text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">Controle de Usuários</p>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">${resumo.total_funcionarios || 0} funcionário(s) | ${resumo.funcionarios_pendentes || 0} pendente(s)</p>
              </a>`
                : ''
            }
            <a href="help.html" class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-teal-400 dark:hover:border-teal-500 hover:bg-teal-50/40 dark:hover:bg-teal-950/20 transition-all group">
              <p class="text-sm font-bold text-slate-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400">Central de Ajuda</p>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Guia do ${isDono ? 'Dono da Empresa' : 'Funcionário'}</p>
            </a>
          </div>
        </div>

        <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h3 class="text-base font-extrabold text-slate-900 dark:text-white mb-4">${isDono ? 'Atividade Recente' : 'Últimas Vendas'}</h3>
          <div class="space-y-3">
            ${
              feed.length === 0
                ? `<p class="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">Nenhuma movimentação registrada ainda.</p>`
                : feed
                    .map(
                      (item) => `
                  <div class="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0">
                    <div class="min-w-0">
                      <p class="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">${escapeHtml(item.titulo)}</p>
                      <span class="inline-block mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-bold ${item.badge}">${item.tipo} • ${formatDate(item.data)}</span>
                    </div>
                    <span class="text-xs font-extrabold whitespace-nowrap ${item.sinal === '+' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}">
                      ${item.sinal} ${formatCurrency(item.valor)}
                    </span>
                  </div>`
                    )
                    .join('')
            }
          </div>
        </div>
      </section>
    `;
  }
})();
