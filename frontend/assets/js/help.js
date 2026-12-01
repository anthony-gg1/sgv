/**
 * SGV - Central de Ajuda Contextual por Perfil (Funcionário vs Dono da Empresa)
 */
(function () {
  const GUIAS_FUNCIONARIO = [
    {
      id: 'func-1',
      badge: 'Cadastro & Login',
      titulo: '1. Como funciona o Cadastro, Aprovação e Login do Funcionário',
      resumo: 'Entenda como vincular sua conta à empresa e acessar usando e-mail pessoal ou da empresa.',
      passos: [
        'Na tela de Cadastro, selecione a aba "Funcionário" e preencha: Nome completo, Data de nascimento, E-mail pessoal, E-mail da empresa (o mesmo do Dono), Senha e Confirmar senha.',
        'Ao enviar, sua solicitação fica com status Pendente até que o Dono da Empresa aceite seu perfil no Controle de Usuários.',
        'Depois de aprovado, acesse a tela de Login na aba "Funcionário". Você poderá entrar digitando seu E-mail Pessoal OU o E-mail da Empresa junto com a sua senha.',
      ],
    },
    {
      id: 'func-2',
      badge: 'PDV & Estoque',
      titulo: '2. Como registrar uma Venda com baixa automática de estoque',
      resumo: 'Passo a passo para efetuar vendas no balcão ou delivery com segurança de saldo.',
      passos: [
        'Acesse o módulo Vendas (PDV) no menu lateral e clique em "Registrar Venda".',
        'Escolha o produto desejado. O modal mostra o preço de venda e a quantidade disponível em tempo real.',
        'Informe a quantidade vendida e a data. Se tentar vender acima do saldo disponível (ou item esgotado), o sistema bloqueia automaticamente.',
        'Clique em "Confirmar Venda". O estoque é subtraído automaticamente e o registro fica salvo com o seu nome.',
      ],
    },
    {
      id: 'func-3',
      badge: 'Catálogo',
      titulo: '3. Como consultar Produtos e identificar alertas de falta',
      resumo: 'Verifique preços de venda e disponibilidade antes de atender clientes.',
      passos: [
        'Acesse Produtos & Estoque no menu lateral.',
        'Use a busca por nome/descrição ou o filtro de status (Normal, Estoque Baixo, Esgotados).',
        'Clique em "Vender" na linha de um produto disponível para abrir o PDV já com o item selecionado.',
        'Caso algum produto esteja com estoque baixo ou esgotado, avise o Dono da Empresa para que ele registre a reposição.',
      ],
    },
    {
      id: 'func-4',
      badge: 'Limites de Acesso',
      titulo: '4. O que é exclusivo do Dono da Empresa?',
      resumo: 'Conheça os módulos protegidos para garantir a segurança estratégica do negócio.',
      passos: [
        'O perfil Funcionário não possui acesso aos Gráficos & Analytics, ao módulo de Receitas nem à tela de Compras & Reposição de Estoque.',
        'Preços de custo, margens unitárias, edição/cadastro de produtos, estorno de vendas e Controle de Usuários também são exclusivos do Dono da Empresa.',
      ],
    },
  ];

  const GUIAS_DONO = [
    {
      id: 'dono-1',
      badge: 'Controle de Usuários',
      titulo: '1. Como aprovar, editar login ou apagar contas de Funcionários',
      resumo: 'Gerencie toda a equipe vinculada ao e-mail da sua empresa em um só lugar.',
      passos: [
        'Acesse "Controle de Usuários" no menu lateral (um badge amarelo indica quantos funcionários estão aguardando aprovação).',
        'Na seção "Solicitações Aguardando Sua Aprovação", clique em "Aceitar" para liberar o acesso do funcionário ou em "Recusar" para remover a solicitação.',
        'Para alterar informações do login de um funcionário (nome, data de nascimento, e-mail pessoal, status ou redefinir senha), clique em "Editar Login" e salve no modal.',
        'Para revogar definitivamente o acesso de um colaborador, clique em "Apagar" na linha correspondente.',
      ],
    },
    {
      id: 'dono-2',
      badge: 'Catálogo & Modal CRUD',
      titulo: '2. Como cadastrar e editar Produtos (Estoque Inicial e Ajuste Manual)',
      resumo: 'Gerencie todo o catálogo e preços sensíveis exclusivamente através de modais.',
      passos: [
        'Em Produtos & Estoque, clique em "Novo Produto" para abrir o modal de cadastro.',
        'Informe nome, descrição, preço de venda, preço de custo, Estoque Inicial obrigatório e Estoque Mínimo para alertas.',
        'Para ajustar preços ou corrigir manualmente o saldo em estoque, clique em "Editar" na linha do produto e altere os dados pelo modal.',
      ],
    },
    {
      id: 'dono-3',
      badge: 'Compras & Reposição',
      titulo: '3. Como registrar Compras para somar ao estoque automaticamente',
      resumo: 'Módulo exclusivo do Dono para entrada de fornecedores e atualização de custo.',
      passos: [
        'Acesse Compras & Reposição e clique em "Registrar Compra".',
        'Selecione o produto, informe a quantidade recebida, custo unitário e fornecedor.',
        'Opcionalmente, marque "Atualizar também o preço de custo padrão deste produto no catálogo".',
        'Ao confirmar, as unidades são somadas automaticamente ao estoque atual.',
      ],
    },
    {
      id: 'dono-4',
      badge: 'Receitas & Analytics',
      titulo: '4. Gestão de Receitas, DRE e Gráficos Contextualizados',
      resumo: 'Acompanhe entradas extras e análises completas exclusivas do proprietário.',
      passos: [
        'No módulo Receitas, cadastre e edite serviços, comissões, aportes de capital e rendimentos via modal, integrando tudo ao balanço geral.',
        'Em Gráficos & Analytics, filtre por 3, 6 ou 12 meses para visualizar os 4 painéis contextualizados (Vendas x Compras x Receitas, Margem por Produto, Composição de Entradas e Giro de Estoque) com interpretações automáticas.',
        'Em Configurações no rodapé do menu lateral, ajuste Meta Mensal, Margem Alvo e Estoque Mínimo Padrão.',
      ],
    },
  ];

  let openItemId = null;
  let searchTerm = '';

  document.addEventListener('DOMContentLoaded', () => {
    const isAuth = Boolean(getToken());

    if (isAuth) {
      window.SGVLayout.initApp({
        activePage: 'help',
        title: 'Central de Ajuda Contextual',
        subtitle: 'Guias passo a passo adaptados ao seu perfil de login',
      });
    } else {
      window.SGVLayout.initPublic({ activePage: 'help' });
      const main = document.querySelector('main');
      if (main) {
        main.className = 'flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12';
      }
    }

    window.SGVStore.subscribe((state) => {
      openItemId = state.activeProfile === 'DONO' ? 'dono-1' : 'func-1';
      renderHelp();
    });
  });

  function renderHelp() {
    const root = document.getElementById('help-root');
    if (!root) return;

    const isAuth = Boolean(getToken());
    const isDono = window.SGVStore.isDono();
    const guiasAtuais = isDono ? GUIAS_DONO : GUIAS_FUNCIONARIO;

    const filtered = guiasAtuais.filter((g) => {
      if (!searchTerm) return true;
      return (
        g.titulo.toLowerCase().includes(searchTerm) ||
        g.resumo.toLowerCase().includes(searchTerm) ||
        g.passos.some((p) => p.toLowerCase().includes(searchTerm))
      );
    });

    root.innerHTML = `
      <!-- Header Contextual -->
      <section class="rounded-3xl p-6 sm:p-8 text-white shadow-lg ${
        isDono
          ? 'bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700'
          : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700'
      }">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div>
            <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-bold uppercase tracking-wider mb-3">
              ${isDono ? 'Documentação Executiva • Dono da Empresa' : 'Documentação Operacional • Funcionário'}
            </span>
            <h2 class="text-2xl sm:text-3xl font-black tracking-tight">
              ${isDono ? 'Guia Completo do Dono da Empresa' : 'Guia Operacional do Funcionário'}
            </h2>
            <p class="text-white/85 text-sm sm:text-base mt-1.5 max-w-2xl">
              ${
                isDono
                  ? 'Aprenda a aprovar funcionários, controlar usuários, cadastrar produtos com estoque inicial, registrar compras/receitas e ler os gráficos.'
                  : 'Aprenda a enviar seu cadastro para aprovação, acessar com e-mail pessoal ou da empresa, consultar produtos e registrar vendas no PDV.'
              }
            </p>
          </div>
          ${
            !isAuth
              ? `<div class="bg-white/15 backdrop-blur-sm p-2 rounded-2xl border border-white/20 flex flex-col gap-1.5">
                  <span class="text-[10px] font-bold uppercase tracking-wider text-white/80 px-1">Visualizar guia do perfil:</span>
                  <div class="flex gap-1.5">
                    <button type="button" data-preview-profile="FUNCIONARIO" class="px-3 py-1.5 rounded-xl text-xs font-bold ${!isDono ? 'bg-white text-emerald-700' : 'bg-white/10 text-white hover:bg-white/20'}">Funcionário</button>
                    <button type="button" data-preview-profile="DONO" class="px-3 py-1.5 rounded-xl text-xs font-bold ${isDono ? 'bg-white text-indigo-700' : 'bg-white/10 text-white hover:bg-white/20'}">Dono da Empresa</button>
                  </div>
                </div>`
              : ''
          }
        </div>
      </section>

      <!-- Barra de Busca -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="relative flex-1 max-w-md">
          <svg class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          <input type="text" id="help-search" value="${escapeHtml(searchTerm)}"
            class="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Buscar dúvida ou passo a passo...">
        </div>
        <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">Exibindo ${filtered.length} tópico(s) para <strong>${isDono ? 'Dono da Empresa' : 'Funcionário'}</strong></span>
      </div>

      <!-- Accordions Interativos -->
      <div class="space-y-3">
        ${
          filtered.length === 0
            ? `<div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500">Nenhum tópico encontrado para "${escapeHtml(searchTerm)}".</div>`
            : filtered
                .map((item) => {
                  const isOpen = openItemId === item.id;
                  return `
                    <div class="bg-white dark:bg-slate-900 rounded-2xl border ${
                      isOpen
                        ? isDono
                          ? 'border-indigo-400 dark:border-indigo-600 shadow-md'
                          : 'border-emerald-400 dark:border-emerald-600 shadow-md'
                        : 'border-slate-200 dark:border-slate-800 shadow-sm'
                    } overflow-hidden transition-all">
                      <button type="button" data-toggle-help="${item.id}" class="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                        <div class="min-w-0">
                          <span class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1 ${
                            isDono
                              ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                              : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }">${item.badge}</span>
                          <h3 class="text-base font-extrabold text-slate-900 dark:text-white">${item.titulo}</h3>
                          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${item.resumo}</p>
                        </div>
                        <svg class="w-5 h-5 text-slate-400 flex-shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
                      </button>

                      <div class="${isOpen ? 'block' : 'hidden'} px-6 pb-5 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <ol class="space-y-2.5 mt-3">
                          ${item.passos
                            .map(
                              (passo, idx) => `
                            <li class="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                              <span class="w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold flex-shrink-0 ${
                                isDono
                                  ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              }">${idx + 1}</span>
                              <span class="leading-relaxed">${passo}</span>
                            </li>`
                            )
                            .join('')}
                        </ol>
                      </div>
                    </div>
                  `;
                })
                .join('')
        }
      </div>

      <!-- Tabela Comparativa de Permissões -->
      <section class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <h3 class="text-lg font-extrabold text-slate-900 dark:text-white mb-1">Matriz de Permissões: Funcionário vs. Dono da Empresa</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 mb-4">Cada perfil possui login próprio e escopo bem definido.</p>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs sm:text-sm">
            <thead class="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="px-4 py-3 font-bold uppercase text-slate-500 dark:text-slate-400">Funcionalidade</th>
                <th class="px-4 py-3 font-bold uppercase text-emerald-600 dark:text-emerald-400 text-center">Funcionário</th>
                <th class="px-4 py-3 font-bold uppercase text-indigo-600 dark:text-indigo-400 text-center">Dono da Empresa</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              <tr><td class="px-4 py-3 font-semibold">Login por E-mail Pessoal ou Empresarial (após aceite)</td><td class="px-4 py-3 text-center font-bold text-emerald-600">Sim</td><td class="px-4 py-3 text-center font-bold text-indigo-600">E-mail Empresarial</td></tr>
              <tr><td class="px-4 py-3 font-semibold">Registrar Vendas (PDV) & Baixa de Estoque</td><td class="px-4 py-3 text-center font-bold text-emerald-600">Permitido</td><td class="px-4 py-3 text-center font-bold text-indigo-600">Permitido + Estorno</td></tr>
              <tr><td class="px-4 py-3 font-semibold">Consultar Produtos & Saldo de Estoque</td><td class="px-4 py-3 text-center font-bold text-emerald-600">Permitido</td><td class="px-4 py-3 text-center font-bold text-indigo-600">Completo (com Custo/Margem)</td></tr>
              <tr><td class="px-4 py-3 font-semibold">Cadastrar/Editar Produtos & Ajuste Manual de Estoque</td><td class="px-4 py-3 text-center text-rose-500 font-semibold">Bloqueado</td><td class="px-4 py-3 text-center font-bold text-indigo-600">Exclusivo</td></tr>
              <tr><td class="px-4 py-3 font-semibold">Compras & Reposição de Estoque</td><td class="px-4 py-3 text-center text-rose-500 font-semibold">Bloqueado</td><td class="px-4 py-3 text-center font-bold text-indigo-600">Exclusivo</td></tr>
              <tr><td class="px-4 py-3 font-semibold">Receitas & Balanço Geral</td><td class="px-4 py-3 text-center text-rose-500 font-semibold">Bloqueado</td><td class="px-4 py-3 text-center font-bold text-indigo-600">Exclusivo</td></tr>
              <tr><td class="px-4 py-3 font-semibold">Gráficos & Analytics</td><td class="px-4 py-3 text-center text-rose-500 font-semibold">Bloqueado</td><td class="px-4 py-3 text-center font-bold text-indigo-600">Exclusivo</td></tr>
              <tr><td class="px-4 py-3 font-semibold">Controle de Usuários (Aceitar, Editar Login, Apagar)</td><td class="px-4 py-3 text-center text-rose-500 font-semibold">Bloqueado</td><td class="px-4 py-3 text-center font-bold text-indigo-600">Exclusivo</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    `;

    root.querySelectorAll('[data-toggle-help]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-toggle-help');
        openItemId = openItemId === id ? null : id;
        renderHelp();
      });
    });

    root.querySelectorAll('[data-preview-profile]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.SGVStore.setPreviewProfile(btn.getAttribute('data-preview-profile'));
      });
    });

    const searchInput = document.getElementById('help-search');
    searchInput?.addEventListener('input', (e) => {
      searchTerm = e.target.value.trim().toLowerCase();
      renderHelp();
      const restored = document.getElementById('help-search');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });
  }
})();
