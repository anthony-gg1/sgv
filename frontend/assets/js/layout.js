/**
 * SGV - Shell de Navegação por Perfil Autenticado (Dono da Empresa vs Funcionário), Modais e Toasts
 */
(function () {
  const NAV_ITEMS = [
    {
      id: 'dashboard',
      label: 'Visão Geral',
      href: 'dashboard.html',
      roles: ['DONO', 'FUNCIONARIO'],
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path>',
    },
    {
      id: 'produtos',
      label: 'Produtos & Estoque',
      href: 'produtos.html',
      roles: ['DONO', 'FUNCIONARIO'],
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path>',
    },
    {
      id: 'vendas',
      label: 'Vendas (PDV)',
      href: 'vendas.html',
      roles: ['DONO', 'FUNCIONARIO'],
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path>',
    },
    {
      id: 'compras',
      label: 'Compras & Reposição',
      href: 'compras.html',
      roles: ['DONO'],
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path>',
    },
    {
      id: 'receitas',
      label: 'Receitas',
      href: 'receitas.html',
      roles: ['DONO'],
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>',
    },
    {
      id: 'analytics',
      label: 'Gráficos & Analytics',
      href: 'analytics.html',
      roles: ['DONO'],
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>',
    },
    {
      id: 'usuarios',
      label: 'Controle de Usuários',
      href: 'usuarios.html',
      roles: ['DONO'],
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path>',
    },
    {
      id: 'help',
      label: 'Central de Ajuda',
      href: 'help.html',
      roles: ['DONO', 'FUNCIONARIO'],
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>',
    },
  ];

  function themeToggleButtonHTML(extraClass = '') {
    return `
      <button type="button" data-theme-toggle
        class="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all border border-slate-200/90 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm cursor-pointer ${extraClass}"
        aria-label="Alternar tema">
        <svg class="theme-icon-moon w-5 h-5 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path>
        </svg>
        <svg class="theme-icon-sun w-5 h-5 hidden text-amber-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 9h-1m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"></path>
        </svg>
      </button>
    `;
  }

  function injectGlobalModals() {
    if (document.getElementById('sgv-global-modals')) return;
    const wrapper = document.createElement('div');
    wrapper.id = 'sgv-global-modals';
    wrapper.innerHTML = `
      <!-- Modal de Confirmação Global -->
      <div id="modal-confirm" class="fixed inset-0 z-[90] hidden items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
        <div class="modal-animate bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-md w-full p-6">
          <div class="flex items-start gap-4">
            <div id="modal-confirm-icon" class="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
            </div>
            <div class="flex-1">
              <h3 id="modal-confirm-title" class="text-lg font-bold text-slate-900 dark:text-slate-100">Confirmar ação</h3>
              <p id="modal-confirm-message" class="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed"></p>
            </div>
          </div>
          <div class="flex justify-end gap-3 mt-6">
            <button type="button" id="modal-confirm-cancel" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">Cancelar</button>
            <button type="button" id="modal-confirm-ok" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors shadow-sm">Confirmar</button>
          </div>
        </div>
      </div>

      <!-- Modal de Configurações Avançadas (Exclusivo Dono da Empresa) -->
      <div id="modal-config-dono" class="fixed inset-0 z-[85] hidden items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
        <div class="modal-animate bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden">
          <div class="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/40">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
              </div>
              <div>
                <h3 class="text-lg font-bold text-slate-900 dark:text-slate-100">Configurações Executivas</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">Parâmetros financeiros exclusivos do Dono da Empresa</p>
              </div>
            </div>
            <button type="button" id="btn-close-config-modal" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
          </div>
          <form id="form-config-dono" class="p-6 space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label for="cfg-meta-mensal" class="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Meta Mensal (R$)</label>
                <input type="number" step="0.01" min="0" id="cfg-meta-mensal" required
                  class="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              </div>
              <div>
                <label for="cfg-margem-alvo" class="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Margem Alvo (%)</label>
                <input type="number" step="0.1" min="0" max="100" id="cfg-margem-alvo" required
                  class="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              </div>
            </div>
            <div>
              <label for="cfg-estoque-minimo" class="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">Estoque Mínimo Padrão (Novos Produtos)</label>
              <input type="number" min="0" step="1" id="cfg-estoque-minimo" required
                class="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500">
            </div>
            <div class="flex justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button type="button" id="btn-cancel-config-modal" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700">Cancelar</button>
              <button type="submit" class="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 shadow-sm">Salvar Configurações</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.body.appendChild(wrapper);
  }

  function openConfirmModal({ title = 'Confirmar exclusão', message = 'Tem certeza?', confirmText = 'Excluir', variant = 'danger' }) {
    return new Promise((resolve) => {
      injectGlobalModals();
      const modal = document.getElementById('modal-confirm');
      const titleEl = document.getElementById('modal-confirm-title');
      const msgEl = document.getElementById('modal-confirm-message');
      const okBtn = document.getElementById('modal-confirm-ok');
      const cancelBtn = document.getElementById('modal-confirm-cancel');

      titleEl.textContent = title;
      msgEl.textContent = message;
      okBtn.textContent = confirmText;
      okBtn.className =
        variant === 'primary'
          ? 'px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-sm'
          : 'px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors shadow-sm';

      modal.classList.remove('hidden');
      modal.classList.add('flex');

      const cleanup = (result) => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        resolve(result);
      };

      const onOk = () => cleanup(true);
      const onCancel = () => cleanup(false);

      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
    });
  }

  function openConfigModal() {
    if (!window.SGVStore.isDono()) {
      showToast('Configurações avançadas são exclusivas do Dono da Empresa.', 'warning');
      return;
    }
    injectGlobalModals();
    const cfg = window.SGVStore.getState().config;
    document.getElementById('cfg-meta-mensal').value = cfg.meta_mensal;
    document.getElementById('cfg-margem-alvo').value = cfg.margem_alvo;
    document.getElementById('cfg-estoque-minimo').value = cfg.estoque_minimo_padrao;

    const modal = document.getElementById('modal-config-dono');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function closeConfigModal() {
    const modal = document.getElementById('modal-config-dono');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  function bindGlobalModalEvents() {
    document.getElementById('btn-close-config-modal')?.addEventListener('click', closeConfigModal);
    document.getElementById('btn-cancel-config-modal')?.addEventListener('click', closeConfigModal);

    document.getElementById('form-config-dono')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        meta_mensal: Number(document.getElementById('cfg-meta-mensal').value),
        margem_alvo: Number(document.getElementById('cfg-margem-alvo').value),
        estoque_minimo_padrao: Number(document.getElementById('cfg-estoque-minimo').value),
      };
      try {
        const res = await apiRequest('/api/configuracoes', {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        window.SGVStore.updateConfig({
          meta_mensal: res.meta_mensal,
          margem_alvo: res.margem_alvo,
          estoque_minimo_padrao: res.estoque_minimo_padrao,
        });
        closeConfigModal();
        showToast('Configurações executivas salvas com sucesso!', 'success');
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });
  }

  async function syncSessionFromServer() {
    if (!getToken()) return;
    try {
      const me = await apiRequest('/api/auth/me');
      setSession(getToken(), me.empresa, me.usuario);
      window.SGVStore.syncFromSession();
    } catch (err) {
      console.warn('Falha ao validar sessão:', err.message);
    }
  }

  async function loadPendingUsersBadge() {
    if (!window.SGVStore.isDono()) return;
    try {
      const res = await apiRequest('/api/usuarios');
      const badge = document.getElementById('sgv-pending-users-badge');
      if (badge) {
        const count = Number(res.pendentes || 0);
        badge.textContent = count;
        badge.classList.toggle('hidden', count === 0);
      }
    } catch {
      // ignora silenciosamente no badge
    }
  }

  function initAppLayout({ activePage, title, subtitle = '', allowedRoles = ['DONO', 'FUNCIONARIO'] }) {
    if (!requireAuth()) return false;

    const empresa = getEmpresa() || { nome: 'Minha Empresa' };
    const usuario = getUsuario() || { nome: empresa.nome, email: empresa.email, role: 'DONO' };
    const role = usuario.role === 'FUNCIONARIO' ? 'FUNCIONARIO' : 'DONO';
    const isDono = role === 'DONO';

    const existingMain = document.querySelector('main');
    const mainInnerHTML = existingMain ? existingMain.innerHTML : '';
    const mainClass = existingMain ? existingMain.className : '';

    document.body.className =
      'bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-screen flex antialiased';

    const visibleNavItems = NAV_ITEMS.filter((item) => item.roles.includes(role));

    const navLinksHTML = visibleNavItems
      .map((item) => {
        const active = item.id === activePage;
        const badgeHTML =
          item.id === 'usuarios'
            ? `<span id="sgv-pending-users-badge" class="hidden ml-auto px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950">0</span>`
            : '';

        return `
          <a href="${item.href}"
            class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              active
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
            }">
            <svg class="w-5 h-5 flex-shrink-0 ${active ? 'text-white' : 'text-slate-400 dark:text-slate-500'}" fill="none" stroke="currentColor" viewBox="0 0 24 24">${item.icon}</svg>
            <span class="truncate">${item.label}</span>
            ${badgeHTML}
          </a>
        `;
      })
      .join('');

    const profileCardHTML = isDono
      ? `
        <div class="mx-3 mt-3 p-3.5 rounded-2xl border bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800/70">
          <div class="flex items-center justify-between mb-1">
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">Perfil Autenticado</span>
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white">Dono</span>
          </div>
          <p class="text-sm font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(usuario.nome || empresa.nome)}</p>
          <p class="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 truncate">${escapeHtml(empresa.nome)}</p>
        </div>
      `
      : `
        <div class="mx-3 mt-3 p-3.5 rounded-2xl border bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70">
          <div class="flex items-center justify-between mb-1">
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Perfil Autenticado</span>
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">Funcionário</span>
          </div>
          <p class="text-sm font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(usuario.nome || 'Funcionário')}</p>
          <p class="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 truncate">${escapeHtml(empresa.nome)}</p>
        </div>
      `;

    const topRolePillHTML = isDono
      ? `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
           <span class="w-2 h-2 rounded-full bg-indigo-500"></span>
           Dono da Empresa
         </span>`
      : `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
           <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
           Funcionário
         </span>`;

    const sidebarHTML = `
      <div id="sgv-sidebar-backdrop" class="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs hidden lg:hidden"></div>
      <aside id="sgv-sidebar" class="fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transform -translate-x-full lg:translate-x-0 transition-transform duration-200 ease-out flex-shrink-0">
        <div class="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <a href="dashboard.html" class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white font-black text-base shadow-md shadow-indigo-500/25">S</div>
            <div>
              <span class="text-lg font-black tracking-tight text-slate-900 dark:text-white block leading-none">SGV</span>
              <span class="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Gestão Inteligente</span>
            </div>
          </a>
          <button id="sgv-close-sidebar" type="button" class="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        ${profileCardHTML}

        <nav class="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <p class="px-3.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            ${isDono ? 'Gestão Executiva' : 'Operação Diária'}
          </p>
          ${navLinksHTML}

          <div class="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800 space-y-1">
            <p class="px-3.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Sistema</p>
            ${
              isDono
                ? `<button type="button" id="sgv-btn-open-config"
                    class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all text-left">
                    <svg class="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                    <span>Configurações</span>
                  </button>`
                : ''
            }
            <a href="index.html" class="flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all">
              <svg class="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              <span>Página Inicial (Hub)</span>
            </a>
            <a href="about.html" class="flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all">
              <svg class="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
              <span>Sobre o Projeto</span>
            </a>
          </div>
        </nav>

        <div class="p-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80">
          <div class="flex items-center justify-between gap-2">
            <div class="min-w-0">
              <p class="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(usuario.nome || empresa.nome)}</p>
              <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(usuario.email || empresa.email)}</p>
            </div>
            <button type="button" id="sgv-btn-logout" title="Sair do sistema"
              class="p-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors flex-shrink-0">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
            </button>
          </div>
        </div>
      </aside>
    `;

    const isAuthorized = allowedRoles.includes(role);
    const restrictedHTML = `
      <div class="max-w-lg mx-auto my-12 bg-white dark:bg-slate-900 rounded-3xl border border-rose-200 dark:border-rose-900/60 p-8 text-center shadow-lg">
        <div class="w-14 h-14 mx-auto mb-4 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
          <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
        </div>
        <h2 class="text-xl font-black text-slate-900 dark:text-white">Área Restrita ao Dono da Empresa</h2>
        <p class="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
          O perfil de <strong>Funcionário</strong> possui acesso apenas à operação diária (Visão Geral, Consulta de Produtos e Vendas/PDV). Gráficos, Receitas, Compras/Reposição e Controle de Usuários são exclusivos do Dono da Empresa.
        </p>
        <a href="dashboard.html" class="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-all">
          Voltar para Visão Geral
        </a>
      </div>
    `;

    const shellHTML = `
      ${sidebarHTML}
      <div class="flex-1 flex flex-col min-w-0 min-h-screen">
        <header class="sticky top-0 z-30 h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <button type="button" id="sgv-open-sidebar" class="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
            </button>
            <div class="min-w-0">
              <h1 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(title)}</h1>
              ${subtitle ? `<p class="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">${escapeHtml(subtitle)}</p>` : ''}
            </div>
          </div>

          <div class="flex items-center gap-2.5 sm:gap-3">
            ${topRolePillHTML}
            ${themeToggleButtonHTML()}
          </div>
        </header>

        <main class="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto ${mainClass}">
          <div id="alert-container" class="mb-5"></div>
          ${isAuthorized ? mainInnerHTML : restrictedHTML}
        </main>

        <footer class="border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 py-4 px-6 text-xs text-slate-500 dark:text-slate-400">
          <div class="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span><strong>SGV</strong> — Sistema de Gerenciamento de Vendas</span>
            <span>Logado como: <strong>${isDono ? 'Dono da Empresa' : 'Funcionário'}</strong></span>
          </div>
        </footer>
      </div>
    `;

    document.body.innerHTML = shellHTML;
    injectGlobalModals();
    bindGlobalModalEvents();

    const sidebar = document.getElementById('sgv-sidebar');
    const backdrop = document.getElementById('sgv-sidebar-backdrop');
    const toggleSidebar = (open) => {
      sidebar.classList.toggle('-translate-x-full', !open);
      backdrop.classList.toggle('hidden', !open);
    };
    document.getElementById('sgv-open-sidebar')?.addEventListener('click', () => toggleSidebar(true));
    document.getElementById('sgv-close-sidebar')?.addEventListener('click', () => toggleSidebar(false));
    backdrop?.addEventListener('click', () => toggleSidebar(false));

    document.getElementById('sgv-btn-open-config')?.addEventListener('click', openConfigModal);
    document.getElementById('sgv-btn-logout')?.addEventListener('click', logout);

    window.SGVTheme?.refreshIcons();

    if (isDono) {
      window.SGVStore.loadConfig();
      loadPendingUsersBadge();
    }
    syncSessionFromServer();

    return isAuthorized;
  }

  function initPublicLayout({ activePage = 'home' } = {}) {
    const isAuth = Boolean(getToken());
    const usuario = getUsuario();
    const empresa = getEmpresa();

    const links = [
      { id: 'home', label: 'Início', href: 'index.html' },
      { id: 'about', label: 'Sobre', href: 'about.html' },
      { id: 'help', label: 'Ajuda', href: 'help.html' },
    ];

    const navRight = isAuth
      ? `
        <a href="dashboard.html" class="px-4 py-2 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 shadow-sm transition-all">
          Ir para o Painel
        </a>
        <button type="button" id="pub-logout" class="text-sm font-semibold text-rose-600 dark:text-rose-400 hover:underline px-2">Sair</button>
      `
      : `
        <a href="login.html" class="text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Entrar</a>
        <a href="sign-in.html" class="px-4 py-2 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 shadow-sm transition-all">Criar Conta</a>
      `;

    const navHost = document.getElementById('public-navbar-host');
    if (navHost) {
      const roleLabel = usuario?.role === 'FUNCIONARIO' ? 'Funcionário' : 'Dono';
      navHost.innerHTML = `
        <nav class="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-50">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex justify-between items-center h-16">
              <a href="index.html" class="flex items-center gap-2.5">
                <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white font-black text-base shadow-md shadow-indigo-500/20">S</div>
                <span class="text-xl font-black bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-indigo-400 dark:to-violet-400 bg-clip-text text-transparent">SGV</span>
              </a>

              <div class="hidden md:flex items-center gap-6">
                ${links
                  .map(
                    (l) =>
                      `<a href="${l.href}" class="text-sm ${
                        l.id === activePage
                          ? 'text-indigo-600 dark:text-indigo-400 font-bold'
                          : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-medium'
                      } transition-colors">${l.label}</a>`
                  )
                  .join('')}
                ${
                  isAuth
                    ? `<span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">${escapeHtml(usuario?.nome || empresa?.nome || 'Conectado')} (${roleLabel})</span>`
                    : ''
                }
                ${navRight}
                ${themeToggleButtonHTML()}
              </div>

              <div class="flex items-center gap-2 md:hidden">
                ${themeToggleButtonHTML()}
                <button type="button" id="pub-mobile-toggle" class="p-2 rounded-xl text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
                </button>
              </div>
            </div>

            <div id="pub-mobile-menu" class="hidden md:hidden pb-4 pt-2 space-y-2 border-t border-slate-200 dark:border-slate-800">
              ${links
                .map(
                  (l) =>
                    `<a href="${l.href}" class="block px-3 py-2 rounded-xl text-sm font-semibold ${
                      l.id === activePage
                        ? 'bg-indigo-50 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-700 dark:text-slate-300'
                    }">${l.label}</a>`
                )
                .join('')}
              ${
                isAuth
                  ? `<a href="dashboard.html" class="block px-3 py-2 rounded-xl text-sm font-bold bg-indigo-600 text-white text-center">Ir para o Painel</a>
                     <button type="button" id="pub-logout-mob" class="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-rose-600 dark:text-rose-400">Sair</button>`
                  : `<a href="login.html" class="block px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-300">Entrar</a>
                     <a href="sign-in.html" class="block px-3 py-2 rounded-xl text-sm font-bold bg-indigo-600 text-white text-center">Criar Conta</a>`
              }
            </div>
          </div>
        </nav>
      `;

      document.getElementById('pub-mobile-toggle')?.addEventListener('click', () => {
        document.getElementById('pub-mobile-menu')?.classList.toggle('hidden');
      });
      document.getElementById('pub-logout')?.addEventListener('click', logout);
      document.getElementById('pub-logout-mob')?.addEventListener('click', logout);
      window.SGVTheme?.refreshIcons();
    }

    const footerHost = document.getElementById('public-footer-host');
    if (footerHost) {
      footerHost.innerHTML = `
        <footer class="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-8 px-4 sm:px-6 lg:px-8 mt-auto">
          <div class="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <div class="flex items-center gap-2">
              <span class="font-bold text-slate-700 dark:text-slate-200">SGV — Sistema de Gerenciamento de Vendas</span>
              <span>•</span>
              <span>Perfis Separados: Funcionário & Dono da Empresa</span>
            </div>
            <p>© 2026 Todos os direitos reservados</p>
          </div>
        </footer>
      `;
    }
  }

  window.SGVLayout = {
    initApp: initAppLayout,
    initPublic: initPublicLayout,
    openConfigModal,
    refreshPendingUsersBadge: loadPendingUsersBadge,
  };

  window.SGVUI = {
    confirm: openConfirmModal,
    toast: showToast,
  };
})();
