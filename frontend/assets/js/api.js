/**
 * SGV - Cliente HTTP, Sessão e Utilitários Comuns
 */
const API_BASE = '';

const RECEITA_CATEGORIAS = {
  SERVICOS: { label: 'Prestação de Serviços', badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60', donoOnly: false },
  COMISSOES: { label: 'Comissões & Parcerias', badge: 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border-teal-200 dark:border-teal-800/60', donoOnly: false },
  OUTRAS: { label: 'Receitas Extras', badge: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800/60', donoOnly: false },
  APORTE: { label: 'Aporte de Capital', badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/60', donoOnly: true },
  RENDIMENTOS: { label: 'Rendimentos Financeiros', badge: 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 border-violet-200 dark:border-violet-800/60', donoOnly: true },
};

function getToken() {
  return localStorage.getItem('sgv_token');
}

function getEmpresa() {
  try {
    const raw = localStorage.getItem('sgv_empresa');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getUsuario() {
  try {
    const raw = localStorage.getItem('sgv_usuario');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setSession(token, empresa, usuario = null) {
  localStorage.setItem('sgv_token', token);
  localStorage.setItem('sgv_empresa', JSON.stringify(empresa));
  if (usuario) {
    localStorage.setItem('sgv_usuario', JSON.stringify(usuario));
  }
}

function clearSession() {
  localStorage.removeItem('sgv_token');
  localStorage.removeItem('sgv_empresa');
  localStorage.removeItem('sgv_usuario');
}

function requireAuth() {
  if (!getToken()) {
    window.location.href = 'login.html';
    return false;
  }
  return true;
}

function redirectIfAuth() {
  if (getToken()) {
    window.location.href = 'dashboard.html';
    return true;
  }
  return false;
}

function logout() {
  clearSession();
  window.location.href = 'index.html';
}

async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (response.status === 401 && !path.startsWith('/api/auth/') && !path.includes('validar-pin')) {
    clearSession();
    window.location.href = 'login.html';
    throw new Error(data.erro || 'Sessão expirada. Faça login novamente.');
  }

  if (!response.ok) {
    throw new Error(data.erro || 'Erro inesperado na requisição.');
  }

  return data;
}

function formatCurrency(value) {
  const num = Number(value) || 0;
  return num.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function formatDate(dateVal) {
  if (!dateVal) return '—';
  const iso = String(dateVal).split('T')[0];
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function todayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message, type = 'info', duration = 4200) {
  let container = document.getElementById('sgv-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'sgv-toast-container';
    container.className = 'fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0';
    document.body.appendChild(container);
  }

  const normalized = type === 'error' ? 'danger' : type;
  const palette = {
    success: 'bg-emerald-600 text-white border-emerald-500 shadow-emerald-600/25',
    danger: 'bg-rose-600 text-white border-rose-500 shadow-rose-600/25',
    warning: 'bg-amber-500 text-slate-950 border-amber-400 shadow-amber-500/25',
    info: 'bg-slate-900 dark:bg-indigo-600 text-white border-slate-700 dark:border-indigo-500 shadow-slate-900/25',
  };

  const icons = {
    success: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>',
    danger: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>',
    warning: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>',
    info: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>',
  };

  const toast = document.createElement('div');
  toast.className = `pointer-events-auto fade-in flex items-start gap-3 p-3.5 rounded-2xl border shadow-xl ${palette[normalized] || palette.info}`;
  toast.innerHTML = `
    <svg class="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">${icons[normalized] || icons.info}</svg>
    <span class="text-xs sm:text-sm font-semibold leading-snug flex-1">${escapeHtml(message)}</span>
    <button type="button" class="opacity-75 hover:opacity-100 p-0.5" aria-label="Fechar">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
    </button>
  `;

  toast.querySelector('button').addEventListener('click', () => toast.remove());
  container.appendChild(toast);

  if (duration > 0) {
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, duration);
  }
}

function showAlert(message, type = 'danger', containerId = 'alert-container') {
  const container = document.getElementById(containerId);
  if (!container) {
    showToast(message, type);
    return;
  }

  const normalizedType = type === 'error' ? 'danger' : type;

  const styles = {
    danger: {
      bg: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200',
      icon: '<svg class="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>',
      btn: 'text-rose-600 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-200',
    },
    success: {
      bg: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200',
      icon: '<svg class="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>',
      btn: 'text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-200',
    },
    warning: {
      bg: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200',
      icon: '<svg class="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>',
      btn: 'text-amber-600 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-200',
    },
    info: {
      bg: 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200',
      icon: '<svg class="w-5 h-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>',
      btn: 'text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-200',
    },
  };

  const current = styles[normalizedType] || styles.danger;

  container.innerHTML = `
    <div class="fade-in flex items-center justify-between p-4 rounded-2xl border ${current.bg} shadow-sm" role="alert">
      <div class="flex items-center gap-3">
        ${current.icon}
        <span class="text-sm font-medium leading-relaxed">${escapeHtml(message)}</span>
      </div>
      <button type="button" class="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors ${current.btn}" onclick="this.parentElement.remove()" aria-label="Fechar">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
        </svg>
      </button>
    </div>
  `;
}
