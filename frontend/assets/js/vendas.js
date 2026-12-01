/**
 * SGV - Módulo Dedicado de Vendas (PDV com Baixa Automática de Estoque)
 */
(function () {
  let vendas = [];
  let produtos = [];
  let searchQuery = '';

  document.addEventListener('DOMContentLoaded', async () => {
    const ok = window.SGVLayout.initApp({
      activePage: 'vendas',
      title: 'Vendas (PDV & Histórico)',
      subtitle: 'Registre vendas com validação e baixa automática de estoque em tempo real',
    });
    if (!ok) return;

    bindModalEvents();
    window.SGVStore.subscribe(() => {
      renderPage();
      atualizarPreviewVenda();
    });

    await carregarDados();

    const params = new URLSearchParams(window.location.search);
    const prodId = params.get('produto');
    if (params.get('nova') === '1' || prodId) {
      abrirModalVenda(prodId);
    }
  });

  async function carregarDados() {
    try {
      const [vendasRes, produtosRes] = await Promise.all([
        apiRequest('/api/vendas'),
        apiRequest('/api/produtos'),
      ]);
      vendas = vendasRes.vendas || [];
      produtos = produtosRes.produtos || [];
      renderPage();
    } catch (err) {
      showAlert(err.message, 'danger');
    }
  }

  function renderPage() {
    const root = document.getElementById('vendas-root');
    if (!root) return;

    const isDono = window.SGVStore.isDono();
    const perms = window.SGVStore.getPermissions();

    const filtered = vendas.filter((v) => {
      if (!searchQuery) return true;
      return (
        v.produto_nome.toLowerCase().includes(searchQuery) ||
        (v.observacao || '').toLowerCase().includes(searchQuery)
      );
    });

    const totalReceita = vendas.reduce((acc, v) => acc + v.receita, 0);
    const totalLucro = vendas.reduce((acc, v) => acc + v.lucro, 0);
    const totalUnidades = vendas.reduce((acc, v) => acc + v.quantidade, 0);
    const ticketMedio = vendas.length ? totalReceita / vendas.length : 0;

    root.innerHTML = `
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 class="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">Operação de Vendas & Histórico</h2>
          <p class="text-sm text-slate-500 dark:text-slate-400">Cada venda subtrai automaticamente as unidades do estoque do produto.</p>
        </div>
        <button type="button" id="btn-nova-venda" class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-md shadow-emerald-500/20 active:scale-95 transition-all">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
          Registrar Venda
        </button>
      </div>

      <!-- KPIs de Vendas -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Vendas Efetuadas</p>
          <p class="text-2xl font-black text-slate-900 dark:text-white mt-1">${vendas.length}</p>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Unidades Vendidas</p>
          <p class="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">${totalUnidades} un.</p>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Faturamento Bruto</p>
          <p class="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">${formatCurrency(totalReceita)}</p>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">${isDono ? 'Lucro Líquido em Vendas' : 'Ticket Médio'}</p>
          <p class="text-2xl font-black text-slate-900 dark:text-white mt-1">${formatCurrency(isDono ? totalLucro : ticketMedio)}</p>
        </div>
      </div>

      <!-- Filtro -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div class="relative flex-1 max-w-md">
          <svg class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          <input type="text" id="vendas-search" value="${escapeHtml(searchQuery)}"
            class="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            placeholder="Filtrar vendas por produto ou observação...">
        </div>
        <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">${filtered.length} registro(s) exibido(s)</span>
      </div>

      <!-- Tabela Dedicada de Vendas -->
      <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Data</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Produto</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Qtd</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Valor Un.</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Receita</th>
                ${isDono ? `<th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Lucro</th>` : ''}
                ${perms.canDeleteSales ? `<th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-right">Ações</th>` : ''}
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${
                filtered.length === 0
                  ? `<tr><td colspan="${isDono ? 7 : 5}" class="px-6 py-12 text-center text-slate-400 dark:text-slate-500">Nenhuma venda encontrada.</td></tr>`
                  : filtered
                      .map(
                        (v) => `
                  <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                    <td class="px-6 py-4 whitespace-nowrap text-xs font-semibold text-slate-600 dark:text-slate-300">${formatDate(v.data_venda)}</td>
                    <td class="px-6 py-4">
                      <p class="font-bold text-slate-900 dark:text-slate-100">${escapeHtml(v.produto_nome)}</p>
                      <p class="text-xs text-slate-500 dark:text-slate-400">
                        ${v.observacao ? `${escapeHtml(v.observacao)} • ` : ''}${v.registrado_por ? `Por: ${escapeHtml(v.registrado_por)}` : ''}
                      </p>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                      <span class="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">${v.quantidade} un.</span>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-slate-600 dark:text-slate-300">${formatCurrency(v.valor_unitario)}</td>
                    <td class="px-6 py-4 whitespace-nowrap font-bold text-slate-900 dark:text-white">${formatCurrency(v.receita)}</td>
                    ${isDono ? `<td class="px-6 py-4 whitespace-nowrap font-extrabold text-emerald-600 dark:text-emerald-400">${formatCurrency(v.lucro)}</td>` : ''}
                    ${
                      perms.canDeleteSales
                        ? `<td class="px-6 py-4 whitespace-nowrap text-right">
                            <button type="button" data-delete-venda="${v.id}" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800/60 transition-all">Estornar</button>
                          </td>`
                        : ''
                    }
                  </tr>`
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('btn-nova-venda')?.addEventListener('click', () => abrirModalVenda());

    const searchInput = document.getElementById('vendas-search');
    searchInput?.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      renderPage();
      const restored = document.getElementById('vendas-search');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });

    root.querySelectorAll('[data-delete-venda]').forEach((btn) => {
      btn.addEventListener('click', () => estornarVenda(btn.getAttribute('data-delete-venda')));
    });
  }

  function preencherSelectProdutos(preselectId = '') {
    const select = document.getElementById('venda-produto');
    if (!select) return;

    select.innerHTML =
      '<option value="">Selecione um produto...</option>' +
      produtos
        .map(
          (p) =>
            `<option value="${p.id}" ${String(p.id) === String(preselectId) ? 'selected' : ''}>
              ${escapeHtml(p.nome)} — ${formatCurrency(p.preco_venda)} (Disp.: ${p.estoque} un.)
            </option>`
        )
        .join('');
  }

  function atualizarPreviewVenda() {
    const select = document.getElementById('venda-produto');
    const qtdInput = document.getElementById('venda-quantidade');
    const alertaEl = document.getElementById('venda-estoque-alerta');
    const btnConfirmar = document.getElementById('btn-confirmar-venda');
    const previewEstEl = document.getElementById('venda-preview-estoque');
    const previewRecEl = document.getElementById('venda-preview-receita');
    const previewLucroRow = document.getElementById('venda-preview-lucro-row');
    const previewLucroEl = document.getElementById('venda-preview-lucro');

    if (!select || !qtdInput) return;

    const prod = produtos.find((p) => String(p.id) === String(select.value));
    const qtd = Number(qtdInput.value) || 0;
    const isDono = window.SGVStore.isDono();

    previewLucroRow.classList.toggle('hidden', !isDono);

    if (!prod) {
      alertaEl.classList.add('hidden');
      previewEstEl.textContent = '—';
      previewRecEl.textContent = formatCurrency(0);
      previewLucroEl.textContent = formatCurrency(0);
      btnConfirmar.disabled = false;
      return;
    }

    const restante = prod.estoque - qtd;
    previewRecEl.textContent = formatCurrency(prod.preco_venda * qtd);
    previewLucroEl.textContent = formatCurrency(prod.lucro_unitario * qtd);

    if (prod.estoque === 0) {
      alertaEl.textContent = `Produto "${prod.nome}" está esgotado (0 un.). Faça uma reposição no módulo Compras antes de vender.`;
      alertaEl.classList.remove('hidden');
      previewEstEl.textContent = '0 un. (Esgotado)';
      previewEstEl.className = 'font-bold text-rose-600 dark:text-rose-400';
      btnConfirmar.disabled = true;
    } else if (qtd > prod.estoque) {
      alertaEl.textContent = `Estoque insuficiente! Você tentou vender ${qtd} un., mas há apenas ${prod.estoque} un. disponíveis.`;
      alertaEl.classList.remove('hidden');
      previewEstEl.textContent = `${prod.estoque} un. disponíveis`;
      previewEstEl.className = 'font-bold text-rose-600 dark:text-rose-400';
      btnConfirmar.disabled = true;
    } else {
      alertaEl.classList.add('hidden');
      previewEstEl.textContent = `${restante} un. restantes`;
      previewEstEl.className = `font-bold ${restante <= prod.estoque_minimo ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`;
      btnConfirmar.disabled = false;
    }
  }

  function abrirModalVenda(preselectId = '') {
    document.getElementById('form-venda-modal').reset();
    document.getElementById('venda-data').value = todayISO();
    document.getElementById('venda-quantidade').value = 1;
    preencherSelectProdutos(preselectId);
    atualizarPreviewVenda();

    const modal = document.getElementById('modal-venda');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function fecharModalVenda() {
    const modal = document.getElementById('modal-venda');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function bindModalEvents() {
    document.getElementById('btn-fechar-modal-venda')?.addEventListener('click', fecharModalVenda);
    document.getElementById('btn-cancelar-modal-venda')?.addEventListener('click', fecharModalVenda);
    document.getElementById('venda-produto')?.addEventListener('change', atualizarPreviewVenda);
    document.getElementById('venda-quantidade')?.addEventListener('input', atualizarPreviewVenda);

    document.getElementById('form-venda-modal')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        id_produto: document.getElementById('venda-produto').value,
        quantidade: Number(document.getElementById('venda-quantidade').value),
        data_venda: document.getElementById('venda-data').value,
        observacao: document.getElementById('venda-observacao').value.trim(),
      };

      const btn = document.getElementById('btn-confirmar-venda');
      btn.disabled = true;

      try {
        const res = await apiRequest('/api/vendas', { method: 'POST', body: JSON.stringify(payload) });
        showToast(res.mensagem || 'Venda registrada com sucesso!', 'success');
        fecharModalVenda();
        await carregarDados();
      } catch (err) {
        showToast(err.message, 'danger');
      } finally {
        btn.disabled = false;
      }
    });
  }

  async function estornarVenda(id) {
    const confirmed = await window.SGVUI.confirm({
      title: 'Estornar Venda',
      message: 'Ao excluir/estornar esta venda, as unidades vendidas serão devolvidas automaticamente ao estoque do produto.',
      confirmText: 'Estornar Venda',
    });
    if (!confirmed) return;

    try {
      const res = await apiRequest(`/api/vendas/${id}`, { method: 'DELETE' });
      showToast(res.mensagem || 'Venda estornada.', 'success');
      await carregarDados();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  }
})();
