# SGV — Sistema de Gerenciamento de Vendas (v3.0)

Plataforma web full-stack para gestão comercial, controle automático de estoque, fluxo de compras, receitas extras, analytics contextualizado e separação de perfis (**Empresa** vs. **Dono da Empresa**).

---

## Principais Recursos

- **Arquitetura Modular por Páginas:**
  - `index.html` — Hub inicial informativo explicando o SGV, módulos e dinâmica de perfis.
  - `dashboard.html` — Visão Geral adaptada ao perfil ativo (Operacional vs. DRE Simplificado).
  - `produtos.html` — Catálogo e controle de estoque com **cadastro e edição exclusivamente via Modal** (estoque inicial obrigatório e ajuste manual).
  - `vendas.html` — PDV com **baixa automática de estoque** e bloqueio de vendas sem saldo.
  - `compras.html` — Reposição de mercadoria com **soma automática ao estoque atual**.
  - `receitas.html` — Gestão de outras receitas (serviços, comissões, aportes, rendimentos) **via Modal**, integrada ao balanço geral.
  - `analytics.html` — Gráficos contextualizados de Vendas, Compras, Receitas e Estoque com KPIs e textos explicativos de apoio à decisão.
  - `help.html` — Central de Ajuda contextual adaptada ao perfil ativo.
  - `about.html`, `login.html`, `sign-in.html`.

- **Sistema de Perfis e Logins Separados (Funcionário vs. Dono da Empresa):**
  - **Dono da Empresa (`DONO`):** Cadastro com nome, data de nascimento, e-mail empresarial, nome da empresa e senha. Acesso completo a produtos, vendas, compras/reposição, receitas, gráficos/analytics, configurações e **Controle de Usuários** (`usuarios.html`) para aceitar solicitações de funcionários, editar dados/senhas de login ou apagar contas.
  - **Funcionário (`FUNCIONARIO`):** Cadastro com nome, data de nascimento, e-mail pessoal, e-mail da empresa (do Dono) e senha. Fica com status `PENDENTE` até o Dono aceitar; após aceito, entra usando e-mail pessoal ou e-mail da empresa, com acesso exclusivo à operação diária (Visão Geral operacional, Consulta de Produtos, Vendas/PDV e Central de Ajuda), sem acesso a gráficos, receitas, compras/reposição ou custos.

- **Tema Claro / Escuro (Dark Mode):** Alternador persistente via `localStorage` com detecção inicial de preferência do sistema.

---

## Como Executar

### 1. Banco de Dados (MySQL / MariaDB)
O backend executa migração automática de schema (`ensureSchema`) e seed demo (`SEED_DEMO=true`) na inicialização. Para criar o banco do zero manualmente:

```bash
mysql -u root -p < Database/SQL/sistema_vendas.sql
```

### 2. Backend + Frontend
```bash
cd backend
npm install
npm start
```

Acesse em **http://localhost:3000** (conta demo: `demo@sgv.com` / `demo123`).

---

## API REST

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/auth/register` | Cadastro de empresa |
| POST | `/api/auth/login` | Login JWT |
| GET / POST / PUT / DELETE | `/api/produtos` | Catálogo com `estoque` e `estoque_minimo` |
| GET / POST / DELETE | `/api/vendas` | Vendas com baixa/estorno automático de estoque |
| GET / POST / DELETE | `/api/compras` | Compras com soma/estorno automático de estoque |
| GET / POST / PUT / DELETE | `/api/receitas` | Outras receitas integradas ao balanço |
| GET / PUT / POST | `/api/configuracoes` | Parâmetros executivos e validação de PIN do Dono |
| GET | `/api/relatorios/resumo` | Resumo financeiro e de estoque consolidado |
| GET | `/api/relatorios/analytics` | Série mensal (Vendas, Compras, Receitas) e giro |
| GET | `/api/relatorios/lucros-por-produto` | Lucro, receita e margem por produto |
| GET | `/api/relatorios/comparativo-mensal` | Comparativo mês atual vs. anterior |
