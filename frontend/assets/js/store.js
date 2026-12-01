/**
 * SGV - Store Reativo de Sessão, Perfis Separados (DONO vs FUNCIONARIO) e Permissões
 */
(function () {
  function resolveAuthenticatedRole() {
    const token = getToken();
    const user = getUsuario();
    if (token && user && user.role) {
      return user.role === 'FUNCIONARIO' ? 'FUNCIONARIO' : 'DONO';
    }
    return null;
  }

  class SGVReactiveStore {
    constructor() {
      this.listeners = [];
      const authRole = resolveAuthenticatedRole();
      this.state = {
        activeProfile: authRole || 'FUNCIONARIO',
        isAuthenticated: Boolean(authRole),
        config: {
          meta_mensal: 15000,
          margem_alvo: 35,
          estoque_minimo_padrao: 5,
        },
        configLoaded: false,
      };
      this._applyProfileAttribute();
    }

    _applyProfileAttribute() {
      const attr = this.state.activeProfile === 'DONO' ? 'dono' : 'empresa';
      document.documentElement.setAttribute('data-profile', attr);
    }

    syncFromSession() {
      const authRole = resolveAuthenticatedRole();
      if (authRole) {
        this.state.activeProfile = authRole;
        this.state.isAuthenticated = true;
        this._applyProfileAttribute();
        this.notify('SESSION_SYNCED');
      }
    }

    getState() {
      return {
        ...this.state,
        config: { ...this.state.config },
      };
    }

    getActiveProfile() {
      return this.state.activeProfile;
    }

    isDono() {
      return this.state.activeProfile === 'DONO';
    }

    isFuncionario() {
      return this.state.activeProfile === 'FUNCIONARIO';
    }

    getPermissions() {
      const dono = this.isDono();
      return {
        canManageProducts: dono,
        canViewSensitiveCosts: dono,
        canAdjustStockManually: dono,
        canDeleteSales: dono,
        canViewPurchases: dono,
        canViewRevenues: dono,
        canViewAnalytics: dono,
        canManageUsers: dono,
        canManageSettings: dono,
      };
    }

    subscribe(listener) {
      this.listeners.push(listener);
      try {
        listener(this.getState(), 'INIT');
      } catch (err) {
        console.error('Erro ao inicializar listener do SGVStore:', err);
      }
      return () => {
        this.listeners = this.listeners.filter((fn) => fn !== listener);
      };
    }

    notify(eventName = 'STATE_CHANGED') {
      const snapshot = this.getState();
      this.listeners.forEach((fn) => {
        try {
          fn(snapshot, eventName);
        } catch (err) {
          console.error('Erro ao notificar listener do SGVStore:', err);
        }
      });
    }

    async loadConfig() {
      if (!getToken() || !this.isDono()) return;
      try {
        const cfg = await apiRequest('/api/configuracoes');
        this.state.config = cfg;
        this.state.configLoaded = true;
        this.notify('CONFIG_LOADED');
      } catch (err) {
        console.warn('Não foi possível carregar configurações:', err.message);
      }
    }

    updateConfig(newCfg) {
      this.state.config = { ...this.state.config, ...newCfg };
      this.state.configLoaded = true;
      this.notify('CONFIG_UPDATED');
    }

    // Usado apenas na visualização pública da Central de Ajuda (quando não autenticado)
    setPreviewProfile(profile) {
      if (this.state.isAuthenticated) return;
      if (profile !== 'FUNCIONARIO' && profile !== 'DONO') return;
      this.state.activeProfile = profile;
      this._applyProfileAttribute();
      this.notify('PREVIEW_SWITCHED');
    }
  }

  window.SGVStore = new SGVReactiveStore();
})();
