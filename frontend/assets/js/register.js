document.addEventListener('DOMContentLoaded', () => {
  window.SGVLayout.initPublic({ activePage: 'register' });
  if (redirectIfAuth()) return;

  const tabDono = document.getElementById('tab-reg-dono');
  const tabFunc = document.getElementById('tab-reg-func');
  const formDono = document.getElementById('form-register-dono');
  const formFunc = document.getElementById('form-register-func');
  const pendingBox = document.getElementById('func-pending-success');
  const pendingMsg = document.getElementById('func-pending-msg');

  function switchTab(tipo) {
    pendingBox?.classList.add('hidden');
    document.getElementById('alert-container').innerHTML = '';

    if (tipo === 'DONO') {
      tabDono.className = 'py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all bg-indigo-600 text-white shadow-sm';
      tabFunc.className = 'py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white';
      formDono.classList.remove('hidden');
      formFunc.classList.add('hidden');
    } else {
      tabFunc.className = 'py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all bg-emerald-600 text-white shadow-sm';
      tabDono.className = 'py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white';
      formFunc.classList.remove('hidden');
      formDono.classList.add('hidden');
    }
  }

  tabDono?.addEventListener('click', () => switchTab('DONO'));
  tabFunc?.addEventListener('click', () => switchTab('FUNCIONARIO'));

  formDono?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nome_dono = document.getElementById('dono-nome').value.trim();
    const data_nascimento = document.getElementById('dono-data-nasc').value;
    const nome_empresa = document.getElementById('dono-empresa').value.trim();
    const email = document.getElementById('dono-email').value.trim();
    const senha = document.getElementById('dono-senha').value;
    const confirmar = document.getElementById('dono-confirmar').value;

    if (senha !== confirmar) {
      showAlert('As senhas não coincidem.');
      return;
    }

    const btn = formDono.querySelector('button[type="submit"]');
    btn.disabled = true;

    try {
      const data = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ nome_dono, data_nascimento, nome_empresa, email, senha }),
      });

      setSession(data.token, data.empresa, data.usuario);
      window.location.href = 'dashboard.html';
    } catch (err) {
      showAlert(err.message);
      btn.disabled = false;
    }
  });

  formFunc?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nome = document.getElementById('func-nome').value.trim();
    const data_nascimento = document.getElementById('func-data-nasc').value;
    const email_pessoal = document.getElementById('func-email-pessoal').value.trim();
    const email_empresa = document.getElementById('func-email-empresa').value.trim();
    const senha = document.getElementById('func-senha').value;
    const confirmar = document.getElementById('func-confirmar').value;

    if (senha !== confirmar) {
      showAlert('As senhas não coincidem.');
      return;
    }

    const btn = formFunc.querySelector('button[type="submit"]');
    btn.disabled = true;

    try {
      const data = await apiRequest('/api/auth/register-funcionario', {
        method: 'POST',
        body: JSON.stringify({ nome, data_nascimento, email_pessoal, email_empresa, senha }),
      });

      formFunc.reset();
      formFunc.classList.add('hidden');
      pendingMsg.textContent =
        data.mensagem ||
        'Cadastro enviado! Aguarde o Dono da Empresa aceitar seu perfil para acessar o sistema.';
      pendingBox.classList.remove('hidden');
    } catch (err) {
      showAlert(err.message);
      btn.disabled = false;
    }
  });
});
