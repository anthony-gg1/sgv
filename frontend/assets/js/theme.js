/**
 * SGV - Gerenciador de Tema (Dark Mode / Light Mode) & Config Tailwind
 */
(function () {
  const THEME_KEY = 'sgv_theme';

  if (typeof window !== 'undefined' && window.tailwind) {
    window.tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          colors: {
            slate: {
              750: '#293548',
              850: '#172033',
              950: '#0b1120',
            },
          },
          fontFamily: {
            sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
          },
        },
      },
    };
  }

  function getPreferredTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function updateThemeToggleIcons(isDark) {
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-label', isDark ? 'Mudar para tema claro' : 'Mudar para tema escuro');
      btn.setAttribute('title', isDark ? 'Mudar para tema claro' : 'Mudar para tema escuro');

      const sunIcon = btn.querySelector('.theme-icon-sun');
      const moonIcon = btn.querySelector('.theme-icon-moon');
      if (sunIcon && moonIcon) {
        sunIcon.classList.toggle('hidden', !isDark);
        moonIcon.classList.toggle('hidden', isDark);
      }
    });
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    updateThemeToggleIcons(isDark);
    window.dispatchEvent(new CustomEvent('sgv:theme-changed', { detail: { theme, isDark } }));
  }

  function toggleTheme() {
    const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  }

  // Aplica tema e perfil autenticado antes de renderizar o body (previne FOUC)
  const initialTheme = getPreferredTheme();
  document.documentElement.classList.toggle('dark', initialTheme === 'dark');

  let initialProfile = 'empresa';
  try {
    const rawUser = localStorage.getItem('sgv_usuario');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      initialProfile = parsed?.role === 'FUNCIONARIO' ? 'empresa' : 'dono';
    }
  } catch {
    initialProfile = 'empresa';
  }
  document.documentElement.setAttribute('data-profile', initialProfile);

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-theme-toggle]');
    if (btn) {
      e.preventDefault();
      toggleTheme();
    }
  });

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!localStorage.getItem(THEME_KEY)) {
      applyTheme(e.matches ? 'dark' : 'light');
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    updateThemeToggleIcons(document.documentElement.classList.contains('dark'));
  });

  window.SGVTheme = {
    get: getPreferredTheme,
    set: (theme) => {
      localStorage.setItem(THEME_KEY, theme);
      applyTheme(theme);
    },
    toggle: toggleTheme,
    isDark: () => document.documentElement.classList.contains('dark'),
    refreshIcons: () => updateThemeToggleIcons(document.documentElement.classList.contains('dark')),
  };
})();
