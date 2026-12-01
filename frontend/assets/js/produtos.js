/**
 * SGV - Módulo Dedicado de Produtos & Estoque (CRUD em Modal + Controle por Perfil)
 */
(function () {
  let produtos = [];
  let searchQuery = '';
  let stockFilter = 'ALL';

  document.addEventListener('DOMContentLoaded', async () => {
    const ok = window.SGVLayout.initApp({
      activePage: 'produtos',
      title: 'Produtos & Estoque',
      subtitle: 'Catálogo centralizado com saldo em tempo real, margens e alertas de reposição',
    });
    if (!ok) return;

    bindModalEvents();
    window.SGVStore.subscribe(() => renderPage());
    await carregarProdutos();
  });

  async function carregarProdutos() {
    try {
      const res = await apiRequest('/api/produtos');
      produtos = res.produtos || [];
      renderPage();
    } catch (err) {
      showAlert(err.message, 'danger');
    }
  }

  function getFilteredProdutos() {
    return produtos.filter((p) => {
      const matchesText =
        !searchQuery ||
        p.nome.toLowerCase().includes(searchQuery) ||
        (p.descricao || '').toLowerCase().includes(searchQuery);

      if (!matchesText) return false;

      if (stockFilter === 'LOW') return p.estoque > 0 && p.estoque <= p.estoque_minimo;
      if (stockFilter === 'OUT') return p.estoque === 0;
      if (stockFilter === 'OK') return p.estoque > p.estoque_minimo;
      return true;
    });
  }

  function renderPage() {
    const root = document.getElementById('produtos-root');
    if (!root) return;

    const perms = window.SGVStore.getPermissions();
    const isDono = window.SGVStore.isDono();
    const filtered = getFilteredProdutos();

    const totalItens = produtos.length;
    const totalUnidades = produtos.reduce((acc, p) => acc + p.estoque, 0);
    const estoqueBaixo = produtos.filter((p) => p.estoque > 0 && p.estoque <= p.estoque_minimo).length;
    const esgotados = produtos.filter((p) => p.estoque === 0).length;
    const capitalCusto = produtos.reduce((acc, p) => acc + p.estoque * p.preco_custo, 0);

    root.innerHTML = `
      <!-- Header da Página -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 class="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">Catálogo & Controle de Estoque</h2>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            ${
              isDono
                ? 'Cadastre, edite preços sensíveis e ajuste quantidades em estoque diretamente por modal.'
                : 'Consulte preços de venda e saldo disponível para operação de vendas (PDV).'
            }
          </p>
        </div>
        <div class="flex items-center gap-2.5">
          ${
            perms.canManageProducts
              ? `<button type="button" id="btn-novo-produto" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 shadow-md shadow-indigo-500/20 active:scale-95 transition-all">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
                  Novo Produto
                </button>`
              : `<span class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800">
                  Modo Consulta (Funcionário)
                </span>`
          }
        </div>
      </div>

      ${
        !isDono
          ? `
        <div class="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-start gap-3">
            <svg class="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            <p class="text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
              <strong>Perfil Funcionário:</strong> Custos internos, margens, cadastro/edição de produtos e reposição de compras são exclusivos do <strong>Dono da Empresa</strong>. Ao notar estoque baixo ou esgotado, comunique o proprietário.
            </p>
          </div>
        </div>`
          : ''
      }

      <!-- KPIs de Estoque -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Itens Cadastrados</p>
          <p class="text-2xl font-black text-slate-900 dark:text-white mt-1">${totalItens}</p>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Unidades em Estoque</p>
          <p class="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">${totalUnidades} un.</p>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Abaixo do Mínimo / Esgotados</p>
          <p class="text-2xl font-black ${estoqueBaixo + esgotados > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'} mt-1">${estoqueBaixo} / ${esgotados}</p>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">${isDono ? 'Capital em Estoque' : 'Ação Rápida'}</p>
          ${
            isDono
              ? `<p class="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">${formatCurrency(capitalCusto)}</p>`
              : `<a href="vendas.html?nova=1" class="inline-flex items-center gap-1 mt-2 text-sm font-extrabold text-emerald-600 dark:text-emerald-400 hover:underline">Abrir PDV de Vendas →</a>`
          }
        </div>
      </div>

      <!-- Barra de Busca e Filtros -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div class="relative flex-1 max-w-md">
          <svg class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          <input type="text" id="produtos-search" value="${escapeHtml(searchQuery)}"
            class="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Buscar produto por nome ou descrição...">
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <select id="produtos-filter-stock" class="px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="ALL" ${stockFilter === 'ALL' ? 'selected' : ''}>Todos os Status</option>
            <option value="OK" ${stockFilter === 'OK' ? 'selected' : ''}>Estoque Normal</option>
            <option value="LOW" ${stockFilter === 'LOW' ? 'selected' : ''}>Estoque Baixo</option>
            <option value="OUT" ${stockFilter === 'OUT' ? 'selected' : ''}>Esgotados (0 un.)</option>
          </select>
        </div>
      </div>

      <!-- Tabela Dedicada de Produtos -->
      <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Produto</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Estoque</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Preço Venda</th>
                ${isDono ? `<th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Preço Custo</th>` : ''}
                ${isDono ? `<th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Lucro / Margem</th>` : ''}
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-right">Ações</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${
                filtered.length === 0
                  ? `<tr><td colspan="${isDono ? 6 : 4}" class="px-6 py-12 text-center text-slate-400 dark:text-slate-500">Nenhum produto encontrado para o filtro atual.</td></tr>`
                  : filtered
                      .map((p) => {
                        let stockBadge = '';
                        if (p.estoque === 0) {
                          stockBadge = `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60">0 un. • Esgotado</span>`;
                        } else if (p.estoque <= p.estoque_minimo) {
                          stockBadge = `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">${p.estoque} un. • Baixo</span>`;
                        } else {
                          stockBadge = `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">${p.estoque} un. • Normal</span>`;
                        }

                        return `
                          <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                            <td class="px-6 py-4">
                              <p class="font-bold text-slate-900 dark:text-slate-100">${escapeHtml(p.nome)}</p>
                              <p class="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs">${escapeHtml(p.descricao) || 'Sem descrição'}</p>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap">${stockBadge}</td>
                            <td class="px-6 py-4 whitespace-nowrap font-bold text-slate-900 dark:text-slate-100">${formatCurrency(p.preco_venda)}</td>
                            ${isDono ? `<td class="px-6 py-4 whitespace-nowrap text-slate-600 dark:text-slate-400">${formatCurrency(p.preco_custo)}</td>` : ''}
                            ${
                              isDono
                                ? `<td class="px-6 py-4 whitespace-nowrap">
                                    <span class="font-bold text-emerald-600 dark:text-emerald-400">${formatCurrency(p.lucro_unitario)}</span>
                                    <span class="ml-1 text-xs text-slate-500 dark:text-slate-400">(${p.margem_percentual}%)</span>
                                  </td>`
                                : ''
                            }
                            <td class="px-6 py-4 whitespace-nowrap text-right">
                              ${
                                perms.canManageProducts
                                  ? `<div class="inline-flex items-center gap-2">
                                      <button type="button" data-edit-produto="${p.id}" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800/60 transition-all">Editar</button>
                                      <button type="button" data-delete-produto="${p.id}" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800/60 transition-all">Excluir</button>
                                    </div>`
                                  : `<a href="vendas.html?produto=${p.id}" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition-all ${p.estoque === 0 ? 'opacity-50 pointer-events-none' : ''}">
                                      Vender
                                    </a>`
                              }
                            </td>
                          </tr>
                        `;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Bind dynamic events
    document.getElementById('btn-novo-produto')?.addEventListener('click', () => abrirModalProduto());

    const searchInput = document.getElementById('produtos-search');
    searchInput?.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      renderPage();
      const restored = document.getElementById('produtos-search');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });

    document.getElementById('produtos-filter-stock')?.addEventListener('change', (e) => {
      stockFilter = e.target.value;
      renderPage();
    });

    root.querySelectorAll('[data-edit-produto]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = produtos.find((p) => String(p.id) === btn.getAttribute('data-edit-produto'));
        if (prod) abrirModalProduto(prod);
      });
    });

    root.querySelectorAll('[data-delete-produto]').forEach((btn) => {
      btn.addEventListener('click', () => excluirProduto(btn.getAttribute('data-delete-produto')));
    });
  }

  function atualizarPreviewMargem() {
    const venda = Number(document.getElementById('produto-venda').value) || 0;
    const custo = Number(document.getElementById('produto-custo').value) || 0;
    const lucro = venda - custo;
    const margem = venda > 0 ? ((lucro / venda) * 100).toFixed(1) : '0.0';
    const el = document.getElementById('produto-margem-valor');
    if (el) {
      el.textContent = `${formatCurrency(lucro)} (${margem}%)`;
      el.className = `font-extrabold ${lucro >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`;
    }
  }

  function abrirModalProduto(produto = null) {
    if (!window.SGVStore.getPermissions().canManageProducts) {
      showToast('Apenas o Dono da Empresa pode cadastrar ou editar produtos.', 'warning');
      return;
    }

    const modal = document.getElementById('modal-produto');
    const titleEl = document.getElementById('modal-produto-title');
    const subEl = document.getElementById('modal-produto-subtitle');
    const labelEstoque = document.getElementById('label-produto-estoque');
    const cfg = window.SGVStore.getState().config;

    document.getElementById('form-produto-modal').reset();

    if (produto) {
      titleEl.textContent = 'Editar Produto';
      subEl.textContent = 'Atualize preços ou ajuste manualmente a quantidade em estoque';
      labelEstoque.textContent = 'Ajustar Estoque Atual (un.) *';
      document.getElementById('produto-id').value = produto.id;
      document.getElementById('produto-nome').value = produto.nome;
      document.getElementById('produto-descricao').value = produto.descricao || '';
      document.getElementById('produto-venda').value = produto.preco_venda;
      document.getElementById('produto-custo').value = produto.preco_custo;
      document.getElementById('produto-estoque').value = produto.estoque;
      document.getElementById('produto-estoque-minimo').value = produto.estoque_minimo;
    } else {
      titleEl.textContent = 'Cadastrar Novo Produto';
      subEl.textContent = 'Preencha os preços e informe a quantidade inicial em estoque';
      labelEstoque.textContent = 'Estoque Inicial (un.) *';
      document.getElementById('produto-id').value = '';
      document.getElementById('produto-estoque').value = '';
      document.getElementById('produto-estoque-minimo').value = cfg.estoque_minimo_padrao ?? 5;
    }

    atualizarPreviewMargem();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    setTimeout(() => document.getElementById('produto-nome').focus(), 50);
  }

  function fecharModalProduto() {
    const modal = document.getElementById('modal-produto');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function bindModalEvents() {
    document.getElementById('btn-fechar-modal-produto')?.addEventListener('click', fecharModalProduto);
    document.getElementById('btn-cancelar-modal-produto')?.addEventListener('click', fecharModalProduto);
    document.getElementById('produto-venda')?.addEventListener('input', atualizarPreviewMargem);
    document.getElementById('produto-custo')?.addEventListener('input', atualizarPreviewMargem);

    document.getElementById('form-produto-modal')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('produto-id').value;
      const payload = {
        nome: document.getElementById('produto-nome').value.trim(),
        descricao: document.getElementById('produto-descricao').value.trim(),
        preco_venda: Number(document.getElementById('produto-venda').value),
        preco_custo: Number(document.getElementById('produto-custo').value),
        estoque: Number(document.getElementById('produto-estoque').value),
        estoque_minimo: Number(document.getElementById('produto-estoque-minimo').value),
      };

      const btn = document.getElementById('btn-salvar-produto');
      btn.disabled = true;

      try {
        if (id) {
          await apiRequest(`/api/produtos/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
          showToast('Produto e estoque atualizados com sucesso!', 'success');
        } else {
          await apiRequest('/api/produtos', { method: 'POST', body: JSON.stringify(payload) });
          showToast('Produto cadastrado com estoque inicial!', 'success');
        }
        fecharModalProduto();
        await carregarProdutos();
      } catch (err) {
        showToast(err.message, 'danger');
      } finally {
        btn.disabled = false;
      }
    });
  }

  async function excluirProduto(id) {
    const prod = produtos.find((p) => String(p.id) === String(id));
    const confirmed = await window.SGVUI.confirm({
      title: 'Excluir Produto',
      message: `Deseja remover "${prod?.nome || 'este produto'}"? O histórico de vendas/compras vinculado também será removido.`,
      confirmText: 'Excluir Produto',
    });
    if (!confirmed) return;

    try {
      await apiRequest(`/api/produtos/${id}`, { method: 'DELETE' });
      showToast('Produto removido com sucesso.', 'success');
      await carregarProdutos();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  }
})();
