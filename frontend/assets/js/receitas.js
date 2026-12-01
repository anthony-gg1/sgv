/**
 * SGV - Módulo Dedicado de Receitas (CRUD em Modal + Integração ao Balanço Geral)
 */
(function () {
  let receitas = [];
  let resumo = null;
  let searchQuery = '';
  let catFilter = 'ALL';

  document.addEventListener('DOMContentLoaded', async () => {
    const ok = window.SGVLayout.initApp({
      activePage: 'receitas',
      title: 'Outras Receitas & Balanço',
      subtitle: 'Controle serviços, comissões, aportes e rendimentos integrados ao faturamento total',
      allowedRoles: ['DONO'],
    });
    if (!ok) return;

    bindModalEvents();
    window.SGVStore.subscribe(() => renderPage());

    await carregarDados();

    const params = new URLSearchParams(window.location.search);
    if (params.get('nova') === '1') {
      abrirModalReceita();
    }
  });

  async function carregarDados() {
    try {
      const [recRes, resumoRes] = await Promise.all([
        apiRequest('/api/receitas'),
        apiRequest('/api/relatorios/resumo'),
      ]);
      receitas = recRes.receitas || [];
      resumo = resumoRes;
      renderPage();
    } catch (err) {
      showAlert(err.message, 'danger');
    }
  }

  function renderPage() {
    const root = document.getElementById('receitas-root');
    if (!root) return;

    const isDono = window.SGVStore.isDono();
    const perms = window.SGVStore.getPermissions();

    const filtered = receitas.filter((r) => {
      if (catFilter !== 'ALL' && r.categoria !== catFilter) return false;
      if (!searchQuery) return true;
      return (
        r.titulo.toLowerCase().includes(searchQuery) ||
        (r.descricao || '').toLowerCase().includes(searchQuery)
      );
    });

    const totalExtras = receitas.reduce((acc, r) => acc + r.valor, 0);
    const totalServicos = receitas
      .filter((r) => r.categoria === 'SERVICOS' || r.categoria === 'COMISSOES')
      .reduce((acc, r) => acc + r.valor, 0);
    const receitaVendas = resumo?.receita_vendas || 0;
    const balancoGeralEntradas = receitaVendas + totalExtras;

    root.innerHTML = `
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 class="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">Módulo de Receitas</h2>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Cadastre receitas não-operacionais ou de serviços exclusivamente por modal, integradas ao balanço geral.
          </p>
        </div>
        <button type="button" id="btn-nova-receita" class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 shadow-md shadow-violet-500/20 active:scale-95 transition-all">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
          Nova Receita
        </button>
      </div>

      <!-- KPIs Financeiros Integrados -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Outras Receitas</p>
          <p class="text-2xl font-black text-violet-600 dark:text-violet-400 mt-1">${formatCurrency(totalExtras)}</p>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Serviços & Comissões</p>
          <p class="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">${formatCurrency(totalServicos)}</p>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Receita de Vendas</p>
          <p class="text-2xl font-black text-slate-900 dark:text-white mt-1">${formatCurrency(receitaVendas)}</p>
        </div>
        <div class="bg-gradient-to-br from-indigo-600 to-violet-700 text-white rounded-2xl p-4 shadow-md">
          <p class="text-[11px] font-bold uppercase tracking-wider text-indigo-100">Balanço Geral de Entradas</p>
          <p class="text-2xl font-black mt-1">${formatCurrency(balancoGeralEntradas)}</p>
          <p class="text-[11px] text-indigo-100 mt-1">Vendas + Outras Receitas</p>
        </div>
      </div>

      <!-- Filtros -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div class="relative flex-1 max-w-md">
          <svg class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          <input type="text" id="receitas-search" value="${escapeHtml(searchQuery)}"
            class="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            placeholder="Buscar receita por título ou descrição...">
        </div>
        <select id="receitas-filter-cat" class="px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500">
          <option value="ALL" ${catFilter === 'ALL' ? 'selected' : ''}>Todas as Categorias</option>
          ${Object.entries(RECEITA_CATEGORIAS)
            .map(([k, v]) => `<option value="${k}" ${catFilter === k ? 'selected' : ''}>${v.label}</option>`)
            .join('')}
        </select>
      </div>

      <!-- Tabela Dedicada de Receitas -->
      <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Data</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Título & Descrição</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Categoria</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Contexto</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Valor</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-right">Ações</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${
                filtered.length === 0
                  ? `<tr><td colspan="6" class="px-6 py-12 text-center text-slate-400 dark:text-slate-500">Nenhuma receita encontrada.</td></tr>`
                  : filtered
                      .map((r) => {
                        const catInfo = RECEITA_CATEGORIAS[r.categoria] || RECEITA_CATEGORIAS.OUTRAS;
                        const isDonoEntry = r.perfil_contexto === 'DONO' || catInfo.donoOnly;
                        const canEditRow = isDono || !isDonoEntry;

                        return `
                          <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                            <td class="px-6 py-4 whitespace-nowrap text-xs font-semibold text-slate-600 dark:text-slate-300">${formatDate(r.data_receita)}</td>
                            <td class="px-6 py-4">
                              <p class="font-bold text-slate-900 dark:text-slate-100">${escapeHtml(r.titulo)}</p>
                              <p class="text-xs text-slate-500 dark:text-slate-400 max-w-xs truncate">${escapeHtml(r.descricao) || 'Sem descrição'}</p>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap">
                              <span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${catInfo.badge}">${catInfo.label}</span>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap">
                              <span class="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold ${
                                r.perfil_contexto === 'DONO'
                                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                                  : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              }">
                                ${r.perfil_contexto === 'DONO' ? 'Dono' : 'Empresa'}
                              </span>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap font-extrabold text-emerald-600 dark:text-emerald-400">+ ${formatCurrency(r.valor)}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-right">
                              <div class="inline-flex items-center gap-2">
                                ${
                                  canEditRow
                                    ? `<button type="button" data-edit-receita="${r.id}" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800/60 transition-all">Editar</button>`
                                    : `<span class="text-[11px] font-semibold text-slate-400">Exclusivo Dono</span>`
                                }
                                ${
                                  perms.canDeleteRevenues
                                    ? `<button type="button" data-delete-receita="${r.id}" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 border border-rose-200 dark:border-rose-800/60 transition-all">Excluir</button>`
                                    : ''
                                }
                              </div>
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

    document.getElementById('btn-nova-receita')?.addEventListener('click', () => abrirModalReceita());

    const searchInput = document.getElementById('receitas-search');
    searchInput?.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      renderPage();
      const restored = document.getElementById('receitas-search');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });

    document.getElementById('receitas-filter-cat')?.addEventListener('change', (e) => {
      catFilter = e.target.value;
      renderPage();
    });

    root.querySelectorAll('[data-edit-receita]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = receitas.find((r) => String(r.id) === btn.getAttribute('data-edit-receita'));
        if (rec) abrirModalReceita(rec);
      });
    });

    root.querySelectorAll('[data-delete-receita]').forEach((btn) => {
      btn.addEventListener('click', () => excluirReceita(btn.getAttribute('data-delete-receita')));
    });
  }

  function preencherSelectCategoriasModal(selected = 'SERVICOS') {
    const select = document.getElementById('receita-categoria');
    const perfilSelect = document.getElementById('receita-perfil');
    const isDono = window.SGVStore.isDono();

    if (select) {
      select.innerHTML = Object.entries(RECEITA_CATEGORIAS)
        .filter(([_k, v]) => isDono || !v.donoOnly)
        .map(([k, v]) => `<option value="${k}" ${k === selected ? 'selected' : ''}>${v.label}</option>`)
        .join('');
    }

    if (perfilSelect) {
      perfilSelect.disabled = !isDono;
      if (!isDono) {
        perfilSelect.value = 'EMPRESA';
      }
    }
  }

  function abrirModalReceita(receita = null) {
    const modal = document.getElementById('modal-receita');
    const titleEl = document.getElementById('modal-receita-title');
    document.getElementById('form-receita-modal').reset();

    if (receita) {
      titleEl.textContent = 'Editar Receita';
      document.getElementById('receita-id').value = receita.id;
      document.getElementById('receita-titulo').value = receita.titulo;
      document.getElementById('receita-valor').value = receita.valor;
      document.getElementById('receita-data').value = String(receita.data_receita).split('T')[0];
      document.getElementById('receita-descricao').value = receita.descricao || '';
      preencherSelectCategoriasModal(receita.categoria);
      document.getElementById('receita-perfil').value = receita.perfil_contexto || 'EMPRESA';
    } else {
      titleEl.textContent = 'Cadastrar Nova Receita';
      document.getElementById('receita-id').value = '';
      document.getElementById('receita-data').value = todayISO();
      preencherSelectCategoriasModal('SERVICOS');
      document.getElementById('receita-perfil').value = window.SGVStore.getActiveProfile();
    }

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    setTimeout(() => document.getElementById('receita-titulo').focus(), 50);
  }

  function fecharModalReceita() {
    const modal = document.getElementById('modal-receita');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function bindModalEvents() {
    document.getElementById('btn-fechar-modal-receita')?.addEventListener('click', fecharModalReceita);
    document.getElementById('btn-cancelar-modal-receita')?.addEventListener('click', fecharModalReceita);

    document.getElementById('form-receita-modal')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('receita-id').value;
      const payload = {
        titulo: document.getElementById('receita-titulo').value.trim(),
        categoria: document.getElementById('receita-categoria').value,
        valor: Number(document.getElementById('receita-valor').value),
        data_receita: document.getElementById('receita-data').value,
        perfil_contexto: document.getElementById('receita-perfil').value,
        descricao: document.getElementById('receita-descricao').value.trim(),
      };

      const btn = document.getElementById('btn-salvar-receita');
      btn.disabled = true;

      try {
        if (id) {
          await apiRequest(`/api/receitas/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
          showToast('Receita atualizada no balanço!', 'success');
        } else {
          await apiRequest('/api/receitas', { method: 'POST', body: JSON.stringify(payload) });
          showToast('Receita cadastrada e integrada ao balanço!', 'success');
        }
        fecharModalReceita();
        await carregarDados();
      } catch (err) {
        showToast(err.message, 'danger');
      } finally {
        btn.disabled = false;
      }
    });
  }

  async function excluirReceita(id) {
    const rec = receitas.find((r) => String(r.id) === String(id));
    const confirmed = await window.SGVUI.confirm({
      title: 'Excluir Receita',
      message: `Deseja remover "${rec?.titulo || 'esta receita'}" do balanço geral?`,
      confirmText: 'Excluir Receita',
    });
    if (!confirmed) return;

    try {
      await apiRequest(`/api/receitas/${id}`, { method: 'DELETE' });
      showToast('Receita removida com sucesso.', 'success');
      await carregarDados();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  }
})();
