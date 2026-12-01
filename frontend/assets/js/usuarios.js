/**
 * SGV - Controle de Usuários / Funcionários (Exclusivo Dono da Empresa)
 */
(function () {
  let funcionarios = [];
  let searchQuery = '';
  let statusFilter = 'ALL';

  document.addEventListener('DOMContentLoaded', async () => {
    const ok = window.SGVLayout.initApp({
      activePage: 'usuarios',
      title: 'Controle de Usuários',
      subtitle: 'Aprove solicitações de funcionários, edite dados de login ou remova contas',
      allowedRoles: ['DONO'],
    });
    if (!ok) return;

    bindModalEvents();
    await carregarFuncionarios();
  });

  async function carregarFuncionarios() {
    try {
      const res = await apiRequest('/api/usuarios');
      funcionarios = res.funcionarios || [];
      renderPage();
      window.SGVLayout.refreshPendingUsersBadge();
    } catch (err) {
      showAlert(err.message, 'danger');
    }
  }

  function renderPage() {
    const root = document.getElementById('usuarios-root');
    if (!root) return;

    const empresa = getEmpresa() || {};
    const pendentes = funcionarios.filter((f) => f.status === 'PENDENTE');
    const ativos = funcionarios.filter((f) => f.status === 'ATIVO');

    const filtered = funcionarios.filter((f) => {
      if (statusFilter !== 'ALL' && f.status !== statusFilter) return false;
      if (!searchQuery) return true;
      return (
        f.nome.toLowerCase().includes(searchQuery) ||
        f.email_pessoal.toLowerCase().includes(searchQuery)
      );
    });

    root.innerHTML = `
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 class="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">Equipe & Controle de Acessos</h2>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Funcionários cadastrados com o e-mail empresarial (<strong>${escapeHtml(empresa.email || '')}</strong>) aparecem aqui para aprovação e gestão.
          </p>
        </div>
      </div>

      <!-- KPIs -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Cadastrados</p>
          <p class="text-2xl font-black text-slate-900 dark:text-white mt-1">${funcionarios.length}</p>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Funcionários Ativos</p>
          <p class="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">${ativos.length}</p>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Aguardando Aprovação</p>
          <p class="text-2xl font-black ${pendentes.length > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'} mt-1">${pendentes.length}</p>
        </div>
      </div>

      ${
        pendentes.length > 0
          ? `
        <!-- Solicitações Pendentes -->
        <section class="bg-amber-50/80 dark:bg-amber-950/25 rounded-3xl border border-amber-200 dark:border-amber-800/70 p-6 space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-base font-extrabold text-amber-950 dark:text-amber-200">Solicitações Aguardando Sua Aprovação</h3>
              <p class="text-xs text-amber-800 dark:text-amber-300/90">Aceite para liberar o acesso deste funcionário ao PDV e consulta de produtos.</p>
            </div>
            <span class="px-3 py-1 rounded-full text-xs font-black bg-amber-400 text-slate-950">${pendentes.length} pendente(s)</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            ${pendentes
              .map(
                (f) => `
              <div class="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200/80 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                <div class="min-w-0">
                  <p class="font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(f.nome)}</p>
                  <p class="text-xs text-slate-500 dark:text-slate-400 truncate">${escapeHtml(f.email_pessoal)}</p>
                  <p class="text-[11px] text-slate-400 mt-0.5">Nascimento: ${formatDate(f.data_nascimento)}</p>
                </div>
                <div class="flex items-center gap-2 flex-shrink-0">
                  <button type="button" data-aprovar-func="${f.id}" class="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-all">
                    Aceitar
                  </button>
                  <button type="button" data-delete-func="${f.id}" class="px-3 py-2 rounded-xl text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 border border-rose-200 dark:border-rose-800/60 transition-all">
                    Recusar
                  </button>
                </div>
              </div>`
              )
              .join('')}
          </div>
        </section>`
          : ''
      }

      <!-- Filtros -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div class="relative flex-1 max-w-md">
          <svg class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          <input type="text" id="usuarios-search" value="${escapeHtml(searchQuery)}"
            class="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Buscar funcionário por nome ou e-mail pessoal...">
        </div>
        <select id="usuarios-filter-status" class="px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
          <option value="ALL" ${statusFilter === 'ALL' ? 'selected' : ''}>Todos os Status</option>
          <option value="ATIVO" ${statusFilter === 'ATIVO' ? 'selected' : ''}>Ativos</option>
          <option value="PENDENTE" ${statusFilter === 'PENDENTE' ? 'selected' : ''}>Pendentes</option>
        </select>
      </div>

      <!-- Tabela Completa de Funcionários -->
      <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Funcionário</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Nascimento</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">E-mail Pessoal (Login)</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Status</th>
                <th class="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-right">Ações</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${
                filtered.length === 0
                  ? `<tr><td colspan="5" class="px-6 py-12 text-center text-slate-400 dark:text-slate-500">Nenhum funcionário cadastrado para os filtros selecionados.</td></tr>`
                  : filtered
                      .map((f) => {
                        const isPendente = f.status === 'PENDENTE';
                        const badge = isPendente
                          ? `<span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200 dark:border-amber-800">Pendente</span>`
                          : `<span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">Ativo</span>`;

                        return `
                          <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                            <td class="px-6 py-4">
                              <p class="font-bold text-slate-900 dark:text-white">${escapeHtml(f.nome)}</p>
                              <p class="text-[11px] text-slate-400">Empresa: ${escapeHtml(f.email_empresa)}</p>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-xs font-semibold text-slate-600 dark:text-slate-300">${formatDate(f.data_nascimento)}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-slate-700 dark:text-slate-300 font-medium">${escapeHtml(f.email_pessoal)}</td>
                            <td class="px-6 py-4 whitespace-nowrap">${badge}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-right">
                              <div class="inline-flex items-center gap-2">
                                ${
                                  isPendente
                                    ? `<button type="button" data-aprovar-func="${f.id}" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-all">Aceitar</button>`
                                    : ''
                                }
                                <button type="button" data-edit-func="${f.id}" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800/60 transition-all">Editar Login</button>
                                <button type="button" data-delete-func="${f.id}" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 border border-rose-200 dark:border-rose-800/60 transition-all">Apagar</button>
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

    const searchInput = document.getElementById('usuarios-search');
    searchInput?.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      renderPage();
      const restored = document.getElementById('usuarios-search');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });

    document.getElementById('usuarios-filter-status')?.addEventListener('change', (e) => {
      statusFilter = e.target.value;
      renderPage();
    });

    root.querySelectorAll('[data-aprovar-func]').forEach((btn) => {
      btn.addEventListener('click', () => aprovarFuncionario(btn.getAttribute('data-aprovar-func')));
    });

    root.querySelectorAll('[data-edit-func]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const func = funcionarios.find((f) => String(f.id) === btn.getAttribute('data-edit-func'));
        if (func) abrirModalUsuario(func);
      });
    });

    root.querySelectorAll('[data-delete-func]').forEach((btn) => {
      btn.addEventListener('click', () => apagarFuncionario(btn.getAttribute('data-delete-func')));
    });
  }

  function abrirModalUsuario(func) {
    document.getElementById('form-usuario-modal').reset();
    document.getElementById('usuario-id').value = func.id;
    document.getElementById('usuario-nome').value = func.nome;
    document.getElementById('usuario-data-nasc').value = String(func.data_nascimento).split('T')[0];
    document.getElementById('usuario-email-pessoal').value = func.email_pessoal;
    document.getElementById('usuario-status').value = func.status;

    const modal = document.getElementById('modal-usuario');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function fecharModalUsuario() {
    const modal = document.getElementById('modal-usuario');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function bindModalEvents() {
    document.getElementById('btn-fechar-modal-usuario')?.addEventListener('click', fecharModalUsuario);
    document.getElementById('btn-cancelar-modal-usuario')?.addEventListener('click', fecharModalUsuario);

    document.getElementById('form-usuario-modal')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('usuario-id').value;
      const novaSenha = document.getElementById('usuario-nova-senha').value;

      const payload = {
        nome: document.getElementById('usuario-nome').value.trim(),
        data_nascimento: document.getElementById('usuario-data-nasc').value,
        email_pessoal: document.getElementById('usuario-email-pessoal').value.trim(),
        status: document.getElementById('usuario-status').value,
      };
      if (novaSenha) {
        payload.nova_senha = novaSenha;
      }

      const btn = document.getElementById('btn-salvar-usuario');
      btn.disabled = true;

      try {
        const res = await apiRequest(`/api/usuarios/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast(res.mensagem || 'Funcionário atualizado!', 'success');
        fecharModalUsuario();
        await carregarFuncionarios();
      } catch (err) {
        showToast(err.message, 'danger');
      } finally {
        btn.disabled = false;
      }
    });
  }

  async function aprovarFuncionario(id) {
    try {
      const res = await apiRequest(`/api/usuarios/${id}/aprovar`, { method: 'PATCH' });
      showToast(res.mensagem || 'Funcionário aceito no sistema!', 'success');
      await carregarFuncionarios();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  }

  async function apagarFuncionario(id) {
    const func = funcionarios.find((f) => String(f.id) === String(id));
    const confirmed = await window.SGVUI.confirm({
      title: 'Apagar Conta de Funcionário',
      message: `Deseja realmente apagar a conta de "${func?.nome || 'este funcionário'}" (${func?.email_pessoal || ''})? Esta ação remove o acesso permanentemente.`,
      confirmText: 'Apagar Conta',
    });
    if (!confirmed) return;

    try {
      const res = await apiRequest(`/api/usuarios/${id}`, { method: 'DELETE' });
      showToast(res.mensagem || 'Conta removida.', 'success');
      await carregarFuncionarios();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  }
})();
