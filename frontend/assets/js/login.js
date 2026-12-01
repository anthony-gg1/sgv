document.addEventListener('DOMContentLoaded', () => {
  window.SGVLayout.initPublic({ activePage: 'login' });
  if (redirectIfAuth()) return;

  const tabDono = document.getElementById('tab-login-dono');
  const tabFunc = document.getElementById('tab-login-func');
  const tipoInput = document.getElementById('tipo-acesso');
  const labelEmail = document.getElementById('label-login-email');
  const emailInput = document.getElementById('email');
  const hintEl = document.getElementById('login-role-hint');
  const submitBtn = document.getElementById('btn-submit-login');

  function setModoLogin(modo) {
    tipoInput.value = modo;
    const isDono = modo === 'DONO';

    if (isDono) {
      tabDono.className = 'py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all bg-indigo-600 text-white shadow-sm';
      tabFunc.className = 'py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white';
      labelEmail.textContent = 'E-mail Empresarial';
      emailInput.placeholder = 'dono@empresa.com';
      hintEl.innerHTML = 'Acesso completo do proprietário utilizando o <strong>e-mail empresarial</strong> cadastrado.';
      submitBtn.textContent = 'Entrar como Dono da Empresa';
      submitBtn.className = 'w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold py-3 rounded-xl transition-all shadow-md active:scale-95 text-sm mt-2';
    } else {
      tabFunc.className = 'py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all bg-emerald-600 text-white shadow-sm';
      tabDono.className = 'py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white';
      labelEmail.textContent = 'E-mail Pessoal ou E-mail da Empresa';
      emailInput.placeholder = 'seu.email@pessoal.com ou email@empresa.com';
      hintEl.innerHTML = 'Após o Dono aceitar seu cadastro, você pode entrar com seu <strong>e-mail pessoal</strong> ou com o <strong>e-mail da empresa</strong> junto da sua senha.';
      submitBtn.textContent = 'Entrar como Funcionário';
      submitBtn.className = 'w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold py-3 rounded-xl transition-all shadow-md active:scale-95 text-sm mt-2';
    }
  }

  tabDono?.addEventListener('click', () => setModoLogin('DONO'));
  tabFunc?.addEventListener('click', () => setModoLogin('FUNCIONARIO'));

  document.getElementById('btn-demo-dono')?.addEventListener('click', () => {
    setModoLogin('DONO');
    document.getElementById('email').value = 'demo@sgv.com';
    document.getElementById('senha').value = 'demo123';
  });

  document.getElementById('btn-demo-func')?.addEventListener('click', () => {
    setModoLogin('FUNCIONARIO');
    document.getElementById('email').value = 'ana.func@sgv.com';
    document.getElementById('senha').value = 'func123';
  });

  const form = document.getElementById('form-login');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const senha = document.getElementById('senha').value;
    const tipo_acesso = document.getElementById('tipo-acesso').value;

    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;

    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, senha, tipo_acesso }),
      });

      setSession(data.token, data.empresa, data.usuario);
      window.location.href = 'dashboard.html';
    } catch (err) {
      showAlert(err.message);
      btn.disabled = false;
    }
  });
});
