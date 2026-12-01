/**
 * SGV - Módulo Dedicado de Compras & Reposição de Estoque
 */
(function () {
  let compras = [];
  let produtos = [];
  let searchQuery = '';

  document.addEventListener('DOMContentLoaded', async () => {
    const ok = window.SGVLayout.initApp({
      activePage: 'compras',
      title: 'Compras & Reposição',
      subtitle: 'Registre entradas de mercadoria com soma automática ao estoque atual',
      allowedRoles: ['DONO'],
    });
    if (!ok) return;

    bindModalEvents();
    window.SGVStore.subscribe(() => {
      renderPage();
      atualizarPreviewCompra();
    });

    await carregarDados();

    const params = new URLSearchParams(window.location.search);
    const prodId = params.get('produto');
    if (params.get('nova') === '1' || prodId) {
      abrirModalCompra(prodId);
    }
  });

  async function carregarDados() {
    try {
      const [comprasRes, produtosRes] = await Promise.all([
        apiRequest('/api/compras'),
        apiRequest('/api/produtos'),
      ]);
      compras = comprasRes.compras || [];
      produtos = produtosRes.produtos || [];
      renderPage();
    } catch (err) {
      showAlert(err.message, 'danger');
    }
  }

  function renderPage() {
    const root = document.getElementById('compras-root');
    if (!root) return;

    const perms = window.SGVStore.getPermissions();
    const filtered = compras.filter((c) => {
      if (!searchQuery) return true;
      return (
        c.produto_nome.toLowerCase().includes(searchQuery) ||
        (c.fornecedor || '').toLowerCase().includes(searchQuery) ||
        (c.observacao || '').toLowerCase().includes(searchQuery)
      );
    });

    const totalInvestido = compras.reduce((acc, c) => acc + c.valor_total, 0);
    const unidadesRepostas = compras.reduce((acc, c) => acc + c.quantidade, 0);
    const itensCriticos = produtos.filter((p) => p.estoque <= p.estoque_minimo).length;

    root.innerHTML = `
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 class="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">Reposição de Estoque & Compras</h2>
          <p class="text-sm text-slate-500 dark:text-slate-400">Cada compra registrada soma automaticamente as novas unidades ao estoque do produto.</p>
        </div>
        <button type="button" id="btn-nova-compra" class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-slate-950 bg-amber-400 hover:bg-amber-500 shadow-md shadow-amber-500/20 active:scale-95 transition-all">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
          Registrar Compra
        </button>
      </div>

      <!-- KPIs de Compras -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Investido em Compras</p>
          <p class="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">${formatCurrency(totalInvestido)}</p>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Unidades Repostas</p>
          <p class="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">+${unidadesRepostas} un.</p>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Itens em Alerta de Reposição</p>
          <p class="text-2xl font-black ${itensCriticos > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'} mt-1">${itensCriticos}</p>
        </div>
      </div>

      <!-- Filtro -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div class="relative flex-1 max-w-md">
          <svg class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          <input type="text" id="compras-search" value="${escapeHtml(searchQuery)}"
            class="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            placeholder="Buscar por produto, fornecedor ou observação...">
        </div>
        <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">${filtered.length} compra(s) registrada(s)</span>
      </div>

      <!-- Tabela Dedicada de Compras -->
      <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Data</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Produto</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Fornecedor</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Qtd</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Custo Un.</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total</th>
                ${perms.canDeletePurchases ? `<th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-right">Ações</th>` : ''}
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${
                filtered.length === 0
                  ? `<tr><td colspan="${perms.canDeletePurchases ? 7 : 6}" class="px-6 py-12 text-center text-slate-400 dark:text-slate-500">Nenhuma compra encontrada.</td></tr>`
                  : filtered
                      .map(
                        (c) => `
                  <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                    <td class="px-6 py-4 whitespace-nowrap text-xs font-semibold text-slate-600 dark:text-slate-300">${formatDate(c.data_compra)}</td>
                    <td class="px-6 py-4">
                      <p class="font-bold text-slate-900 dark:text-slate-100">${escapeHtml(c.produto_nome)}</p>
                      ${c.observacao ? `<p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(c.observacao)}</p>` : ''}
                    </td>
                    <td class="px-6 py-4 text-slate-600 dark:text-slate-300">${escapeHtml(c.fornecedor) || '<span class="text-slate-400">—</span>'}</td>
                    <td class="px-6 py-4 whitespace-nowrap">
                      <span class="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">+${c.quantidade} un.</span>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-slate-600 dark:text-slate-300">${formatCurrency(c.custo_unitario)}</td>
                    <td class="px-6 py-4 whitespace-nowrap font-bold text-slate-900 dark:text-white">${formatCurrency(c.valor_total)}</td>
                    ${
                      perms.canDeletePurchases
                        ? `<td class="px-6 py-4 whitespace-nowrap text-right">
                            <button type="button" data-delete-compra="${c.id}" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800/60 transition-all">Estornar</button>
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

    document.getElementById('btn-nova-compra')?.addEventListener('click', () => abrirModalCompra());

    const searchInput = document.getElementById('compras-search');
    searchInput?.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      renderPage();
      const restored = document.getElementById('compras-search');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });

    root.querySelectorAll('[data-delete-compra]').forEach((btn) => {
      btn.addEventListener('click', () => estornarCompra(btn.getAttribute('data-delete-compra')));
    });
  }

  function preencherSelectProdutos(preselectId = '') {
    const select = document.getElementById('compra-produto');
    if (!select) return;

    select.innerHTML =
      '<option value="">Selecione um produto...</option>' +
      produtos
        .map(
          (p) =>
            `<option value="${p.id}" ${String(p.id) === String(preselectId) ? 'selected' : ''}>
              ${escapeHtml(p.nome)} (Estoque atual: ${p.estoque} un.)
            </option>`
        )
        .join('');
  }

  function aoTrocarProdutoModal() {
    const select = document.getElementById('compra-produto');
    const prod = produtos.find((p) => String(p.id) === String(select.value));
    if (prod) {
      document.getElementById('compra-custo').value = prod.preco_custo;
    }
    atualizarPreviewCompra();
  }

  function atualizarPreviewCompra() {
    const select = document.getElementById('compra-produto');
    const qtd = Number(document.getElementById('compra-quantidade')?.value) || 0;
    const custo = Number(document.getElementById('compra-custo')?.value) || 0;
    const previewEst = document.getElementById('compra-preview-estoque');
    const previewTotal = document.getElementById('compra-preview-total');
    const wrapAtualizar = document.getElementById('compra-atualizar-custo-wrap');

    if (wrapAtualizar) {
      wrapAtualizar.classList.toggle('hidden', !window.SGVStore.getPermissions().canUpdateCostOnPurchase);
    }

    if (!select) return;
    const prod = produtos.find((p) => String(p.id) === String(select.value));
    if (prod) {
      previewEst.textContent = `${prod.estoque} + ${qtd} = ${prod.estoque + qtd} un.`;
    } else {
      previewEst.textContent = '—';
    }
    previewTotal.textContent = formatCurrency(qtd * custo);
  }

  function abrirModalCompra(preselectId = '') {
    document.getElementById('form-compra-modal').reset();
    document.getElementById('compra-data').value = todayISO();
    document.getElementById('compra-quantidade').value = 10;
    preencherSelectProdutos(preselectId);
    aoTrocarProdutoModal();

    const modal = document.getElementById('modal-compra');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function fecharModalCompra() {
    const modal = document.getElementById('modal-compra');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function bindModalEvents() {
    document.getElementById('btn-fechar-modal-compra')?.addEventListener('click', fecharModalCompra);
    document.getElementById('btn-cancelar-modal-compra')?.addEventListener('click', fecharModalCompra);
    document.getElementById('compra-produto')?.addEventListener('change', aoTrocarProdutoModal);
    document.getElementById('compra-quantidade')?.addEventListener('input', atualizarPreviewCompra);
    document.getElementById('compra-custo')?.addEventListener('input', atualizarPreviewCompra);

    document.getElementById('form-compra-modal')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const canUpdateCost = window.SGVStore.getPermissions().canUpdateCostOnPurchase;
      const payload = {
        id_produto: document.getElementById('compra-produto').value,
        quantidade: Number(document.getElementById('compra-quantidade').value),
        custo_unitario: Number(document.getElementById('compra-custo').value),
        fornecedor: document.getElementById('compra-fornecedor').value.trim(),
        data_compra: document.getElementById('compra-data').value,
        observacao: document.getElementById('compra-observacao').value.trim(),
        atualizar_custo: canUpdateCost && document.getElementById('compra-atualizar-custo').checked,
      };

      const btn = document.getElementById('btn-confirmar-compra');
      btn.disabled = true;

      try {
        const res = await apiRequest('/api/compras', { method: 'POST', body: JSON.stringify(payload) });
        showToast(res.mensagem || 'Compra registrada e estoque atualizado!', 'success');
        fecharModalCompra();
        await carregarDados();
      } catch (err) {
        showToast(err.message, 'danger');
      } finally {
        btn.disabled = false;
      }
    });
  }

  async function estornarCompra(id) {
    const confirmed = await window.SGVUI.confirm({
      title: 'Estornar Compra',
      message: 'Ao estornar esta compra, a quantidade adicionada será subtraída do estoque atual do produto.',
      confirmText: 'Estornar Compra',
    });
    if (!confirmed) return;

    try {
      const res = await apiRequest(`/api/compras/${id}`, { method: 'DELETE' });
      showToast(res.mensagem || 'Compra estornada.', 'success');
      await carregarDados();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  }
})();
