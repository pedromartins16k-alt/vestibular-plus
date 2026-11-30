/**
 * app-shell.js — Navegação Unificada, Sidebar Recolhível e Acesso Rápido
 *
 * Fornece estrutura consistente em todas as páginas da área logada:
 * - Sidebar organizada por categorias, fixa e recolhível, com tooltips e mobile drawer
 * - Barra superior com Busca Global, Acesso Rápido personalizável, Tema/Paleta, Notificações e Avatar
 * - Integração automática com permissões (cadeados), AuthGuard e AdminGuard
 */
import { supabase } from '../lib/supabaseClient.js';
import { sair } from '../lib/authGuard.js';
import { aplicarCadeadosSidebar } from './plano-sidebar.js';
import { iniciarNotificacoes } from './notificacoes-global.js';
import { iniciarBusca } from './busca-global.js';
import { abrirModalPaletas } from '../lib/paletteSelector.js';
import { carregarPreferenciasNuvem } from '../lib/themeEngine.js';
import {
  lerEstadoFoco,
  calcularSegundosRestantes,
  formatarTempoFoco,
  alternarPausaEstadoFoco,
  finalizarEstadoFocoSeConcluido,
  mostrarNotificacaoFocoGlobal,
} from '../lib/focoEstado.js';

const ADMIN_USER_ID = '36b9ad91-73ac-45bb-8cbb-f8ad6f16c50d';
const LS_COLLAPSED_KEY = 'vp_sidebar_collapsed';
const LS_QUICK_TOOLS_KEY = 'vp_quick_tools';

export const MENU_GRUPOS = [
  {
    titulo: 'Início',
    itens: [
      { id: 'dashboard', label: 'Dashboard', icon: '🏠', href: './dashboard.html' },
    ],
  },
  {
    titulo: 'Vestibulares',
    itens: [
      { id: 'vestibulares', label: 'Faculdades e Provas', icon: '🏛️', href: './vestibulares.html' },
    ],
  },
  {
    titulo: 'Estudar',
    itens: [
      { id: 'cursos', label: 'Meus Cursos', icon: '🎓', href: './cursos.html' },
      { id: 'questoes', label: 'Questões', icon: '✅', href: './questoes.html' },
      { id: 'resumos', label: 'Resumos', icon: '📚', href: './resumos.html' },
      { id: 'leituras', label: 'Leituras', icon: '📖', href: './leituras.html' },
    ],
  },
  {
    titulo: 'Inteligência',
    itens: [
      { id: 'chat', label: 'Tutor IA', icon: '✨', href: './chat.html' },
      { id: 'diagnostico', label: 'Diagnóstico', icon: '🧪', href: './diagnostico.html' },
    ],
  },
  {
    titulo: 'Praticar',
    itens: [
      { id: 'simulados', label: 'Simulados', icon: '⏱️', href: './simulados.html' },
      { id: 'redacao', label: 'Redação', icon: '✍️', href: './redacao.html' },
    ],
  },
  {
    titulo: 'Organização',
    itens: [
      { id: 'cronograma', label: 'Planejamento', icon: '📅', href: './cronograma.html', recurso: 'cronograma' },
      { id: 'foco', label: 'Modo Foco', icon: '🎯', href: './foco.html' },
      { id: 'flashcards', label: 'Flashcards', icon: '🧠', href: './flashcards.html', recurso: 'flashcards' },
      { id: 'revisoes', label: 'Revisões', icon: '🔁', href: './questoes.html?modo=revisao' },
      { id: 'metas', label: 'Metas', icon: '🎲', href: './metas.html', recurso: 'metas' },
    ],
  },
  {
    titulo: 'Comunidade',
    itens: [
      { id: 'comunidade', label: 'Fórum · Em breve', icon: '💬', href: '#', disabled: true },
    ],
  },
  {
    titulo: 'Desempenho',
    itens: [
      { id: 'progresso', label: 'Progresso', icon: '📈', href: './progresso.html' },
      { id: 'estatisticas', label: 'Estatísticas', icon: '📊', href: './estatisticas.html', recurso: 'estatisticas' },
      { id: 'mapa-dominio', label: 'Mapa de Domínio', icon: '🧬', href: './mapa-dominio.html' },
      { id: 'ranking', label: 'Ranking', icon: '🏆', href: './ranking.html' },
      { id: 'favoritos', label: 'Minha Biblioteca', icon: '📂', href: './favoritos.html', recurso: 'favoritos' },
    ],
  },
];

export const FERRAMENTAS_RAPIDAS_PADRAO = [
  { id: 'cursos', label: 'Meus Cursos', icon: '🎓', href: './cursos.html' },
  { id: 'questoes', label: 'Questões', icon: '✅', href: './questoes.html' },
  { id: 'simulados', label: 'Simulados', icon: '⏱️', href: './simulados.html' },
  { id: 'chat', label: 'Tutor IA', icon: '✨', href: './chat.html' },
  { id: 'foco', label: 'Modo Foco', icon: '🎯', href: './foco.html' },
];

export function obterFerramentasRapidas() {
  try {
    const raw = localStorage.getItem(LS_QUICK_TOOLS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch (_) {}
  return FERRAMENTAS_RAPIDAS_PADRAO;
}

export function salvarFerramentasRapidas(listaIds) {
  const todas = MENU_GRUPOS.flatMap(g => g.itens);
  const selecionadas = listaIds
    .map(id => todas.find(i => i.id === id))
    .filter(Boolean)
    .slice(0, 6);
  try {
    localStorage.setItem(LS_QUICK_TOOLS_KEY, JSON.stringify(selecionadas));
  } catch (_) {}
  return selecionadas;
}

function detectarPaginaAtiva() {
  const path = window.location.pathname.toLowerCase();
  const search = window.location.search.toLowerCase();
  if (path.includes('questoes') && search.includes('modo=revisao')) return 'revisoes';
  if (path.includes('curso.html') || path.includes('cursos.html')) return 'cursos';
  const match = path.match(/([a-z0-9-]+)\.html/);
  return match ? match[1] : 'dashboard';
}

function renderSidebarHtml(paginaAtiva) {
  return `
    <div class="vp-sidebar-head">
      <a class="vp-logo" href="./dashboard.html" title="Vestibular+ · Início">
        <div class="vp-logo-dot">V+</div>
        <span class="vp-logo-text">Vestibular+</span>
      </a>
      <button type="button" class="vp-collapse-btn" id="vp-collapse-btn" title="Recolher/expandir menu" aria-label="Recolher ou expandir menu lateral">⇄</button>
    </div>

    ${MENU_GRUPOS.map((grupo, idx) => `
      ${idx > 0 ? '<div class="vp-nav-divider"></div>' : ''}
      <div class="vp-nav-group-label">${grupo.titulo}</div>
      ${grupo.itens.map(item => `
        <a
          class="nav-item ${paginaAtiva === item.id ? 'active' : ''} ${item.disabled ? 'nav-item-disabled' : ''}"
          href="${item.disabled ? '#' : item.href}"
          ${item.recurso ? `data-recurso="${item.recurso}"` : ''}
          title="${item.label}"
          aria-current="${paginaAtiva === item.id ? 'page' : 'false'}"
          ${item.disabled ? 'aria-disabled="true" tabindex="-1" onclick="return false;"' : ''}
        >
          <span class="vp-nav-icon" aria-hidden="true">${item.icon}</span>
          <span class="vp-nav-label">${item.label}</span>
        </a>
      `).join('')}
    `).join('')}

    <div class="vp-sidebar-footer">
      <button type="button" class="nav-item" id="vp-open-palette-btn" title="Personalizar Paleta e Tema" style="width:100%; text-align:left;">
        <span class="vp-nav-icon" aria-hidden="true">🎨</span>
        <span class="vp-nav-label">Paleta & Tema</span>
      </button>
    </div>
  `;
}

function renderQuickAccessHtml() {
  const tools = obterFerramentasRapidas();
  return tools.map(t => `
    <a class="vp-quick-chip" href="${t.href}" title="Acesso rápido: ${t.label}">
      <span>${t.icon}</span>
      <span>${t.label}</span>
    </a>
  `).join('');
}

/**
 * Monta o shell unificado em qualquer página com `.page-wrap` (ou container alvo),
 * mantendo todo o conteúdo original intacto dentro de `.vp-content-wrap`.
 */
export async function iniciarAppShell(opcoes = {}) {
  if (document.body.dataset.vpShellMounted === 'true') return;
  document.body.dataset.vpShellMounted = 'true';

  const paginaAtiva = opcoes.activeId || detectarPaginaAtiva();
  const collapsed = localStorage.getItem(LS_COLLAPSED_KEY) === 'true';

  const shell = document.createElement('div');
  shell.className = `vp-shell${collapsed ? ' sidebar-collapsed' : ''}${opcoes.fullBleed ? ' vp-fullbleed' : ''}`;
  shell.id = 'vp-shell';

  const sidebar = document.createElement('aside');
  sidebar.className = 'vp-sidebar';
  sidebar.id = 'sidebar';
  sidebar.setAttribute('aria-label', 'Menu principal');
  sidebar.innerHTML = renderSidebarHtml(paginaAtiva);

  const backdrop = document.createElement('div');
  backdrop.className = 'vp-sidebar-backdrop';
  backdrop.id = 'sidebar-backdrop';

  const mainArea = document.createElement('div');
  mainArea.className = 'vp-main-area';

  const topbar = document.createElement('header');
  topbar.className = 'vp-topbar';
  topbar.innerHTML = `
    <div class="vp-topbar-left">
      <button type="button" id="menu-toggle" class="vp-icon-btn vp-mobile-toggle" aria-label="Abrir menu lateral" title="Abrir menu">☰</button>
      <div class="vp-search-wrap">
        <input class="input-field" type="text" id="busca-input" autocomplete="off" placeholder="Buscar cursos, resumos, questões..." aria-label="Busca global" />
        <div class="busca-dropdown" id="busca-dropdown" role="region" aria-live="polite"></div>
      </div>
      <nav class="vp-quick-access" aria-label="Acesso rápido">
        ${renderQuickAccessHtml()}
      </nav>
    </div>

    <div class="vp-topbar-actions">
      <div id="vp-foco-pill" class="vp-foco-pill" style="display:none;">
        <a href="./foco.html" id="vp-foco-pill-link" class="vp-foco-pill-link" title="Modo Foco em andamento — clique para abrir">
          <span class="vp-foco-pill-dot" aria-hidden="true"></span>
          <span id="vp-foco-pill-label">🎯 25:00</span>
        </a>
        <button type="button" id="vp-foco-pill-toggle" class="vp-foco-pill-toggle" title="Pausar/continuar Modo Foco" aria-label="Pausar ou continuar Modo Foco">⏸</button>
      </div>
      <button type="button" id="vp-topbar-palette" class="vp-icon-btn" title="Personalizar paleta de cores" aria-label="Personalizar paleta">🎨</button>
      <button type="button" id="theme-toggle" class="vp-icon-btn" title="Alternar tema claro/escuro" aria-label="Alternar tema">🌙</button>

      <div class="vp-dropdown-wrap">
        <button type="button" id="notif-btn" class="vp-icon-btn" aria-label="Notificações" title="Notificações">
          🔔
          <span class="notif-badge" id="notif-badge"></span>
        </button>
        <div class="notif-dropdown" id="notif-dropdown"></div>
      </div>

      <div class="vp-dropdown-wrap">
        <button type="button" class="vp-avatar-btn" id="avatar-inicial" title="Conta do aluno" aria-label="Menu da conta">A</button>
        <div class="vp-dropdown-menu" id="user-dropdown">
          <a class="vp-dropdown-item" href="./perfil.html">⚙️ Perfil e Aparência</a>
          <a class="vp-dropdown-item" href="./favoritos.html">📂 Minha Biblioteca</a>
          <a class="vp-dropdown-item" href="./precos.html">💎 Meu Plano</a>
          <a class="vp-dropdown-item" href="./admin.html" id="vp-admin-link" style="display:none;">🛡️ Administração</a>
          <button type="button" class="vp-dropdown-item" id="logout-btn" style="color:var(--color-danger);">🚪 Sair</button>
        </div>
      </div>
    </div>
  `;

  const contentWrap = document.createElement('div');
  contentWrap.className = 'vp-content-wrap';

  // Remove qualquer #theme-toggle antigo no documento antes de inserir a topbar unificada
  document.querySelectorAll('#theme-toggle').forEach(btn => btn.remove());

  // Move o conteúdo principal existente (.page-wrap ou filhos de body) para dentro de contentWrap
  const existingMain = !opcoes.fullBleed && (document.querySelector('.page-wrap') || document.querySelector('main'));
  if (existingMain) {
    // Oculta links redundantes de voltar ao dashboard dentro do conteúdo
    existingMain.querySelectorAll('.back-link').forEach(el => {
      if (el.getAttribute('href')?.includes('dashboard.html')) {
        el.style.display = 'none';
      }
    });
    contentWrap.appendChild(existingMain);
  } else {
    Array.from(document.body.children).forEach(child => {
      if (child.id !== 'fundo-ondas-container' && child.id !== 'fundo-ondas' && child.tagName !== 'SCRIPT') {
        contentWrap.appendChild(child);
      }
    });
    contentWrap.querySelectorAll('.back-link, .btn-voltar').forEach(el => {
      if (el.getAttribute('href')?.includes('dashboard.html')) {
        el.style.display = 'none';
      }
    });
  }

  mainArea.appendChild(topbar);
  mainArea.appendChild(contentWrap);
  shell.appendChild(sidebar);
  shell.appendChild(backdrop);
  shell.appendChild(mainArea);
  document.body.prepend(shell);

  // Eventos de UI do Shell
  const collapseBtn = document.getElementById('vp-collapse-btn');
  collapseBtn?.addEventListener('click', () => {
    const isNow = shell.classList.toggle('sidebar-collapsed');
    try { localStorage.setItem(LS_COLLAPSED_KEY, isNow ? 'true' : 'false'); } catch (_) {}
  });

  const mobileToggle = document.getElementById('menu-toggle');
  const abrirMobile = () => { sidebar.classList.add('open'); backdrop.classList.add('open'); };
  const fecharMobile = () => { sidebar.classList.remove('open'); backdrop.classList.remove('open'); };
  mobileToggle?.addEventListener('click', abrirMobile);
  backdrop.addEventListener('click', fecharMobile);
  sidebar.querySelectorAll('.nav-item').forEach(a => a.addEventListener('click', fecharMobile));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharMobile(); });

  // Paleta
  document.getElementById('vp-topbar-palette')?.addEventListener('click', abrirModalPaletas);
  document.getElementById('vp-open-palette-btn')?.addEventListener('click', abrirModalPaletas);

  // Re-liga tema
  window.__vestibularTheme?.bindThemeToggle?.();

  // Avatar Dropdown
  const avatarBtn = document.getElementById('avatar-inicial');
  const userDropdown = document.getElementById('user-dropdown');
  if (avatarBtn && userDropdown && avatarBtn.dataset.vpAvatarBound !== '1') {
    avatarBtn.dataset.vpAvatarBound = '1';
    avatarBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      userDropdown.classList.toggle('open');
    });
    document.addEventListener('click', (e) => {
      if (!userDropdown.contains(e.target) && e.target !== avatarBtn) {
        userDropdown.classList.remove('open');
      }
    });
  }
  document.getElementById('logout-btn')?.addEventListener('click', sair);

  // Atualiza acesso rápido se usuário personalizar em Perfil
  window.addEventListener('vp-quick-tools-changed', () => {
    const navQuick = document.querySelector('.vp-quick-access');
    if (navQuick) navQuick.innerHTML = renderQuickAccessHtml();
  });

  // Busca & Indicador Global de Modo Foco & Notificações & Perfil/Cadeados
  iniciarIndicadorFocoGlobal(paginaAtiva);
  iniciarBusca();
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      carregarPreferenciasNuvem();
      const uid = session.user.id;
      iniciarNotificacoes(uid);
      aplicarCadeadosSidebar(uid);

      if (uid === ADMIN_USER_ID) {
        const adm = document.getElementById('vp-admin-link');
        if (adm) adm.style.display = 'flex';
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('nome, nome_usuario')
        .eq('id', uid)
        .maybeSingle();

      const nome = profile?.nome_usuario || profile?.nome || session.user.email || 'Aluno';
      if (avatarBtn) avatarBtn.textContent = nome.trim()[0]?.toUpperCase() || 'A';
    }
  } catch (_) {}
}

function iniciarIndicadorFocoGlobal(paginaAtiva) {
  const pill = document.getElementById('vp-foco-pill');
  const pillLink = document.getElementById('vp-foco-pill-link');
  const label = document.getElementById('vp-foco-pill-label');
  const toggleBtn = document.getElementById('vp-foco-pill-toggle');
  if (!pill || !label) return;

  const tituloOriginal = document.title;
  let intervalId = null;

  function restaurarTitulo() {
    if (paginaAtiva !== 'foco' && document.title !== tituloOriginal) {
      document.title = tituloOriginal;
    }
  }

  function atualizar() {
    const estado = lerEstadoFoco();
    if (!estado) {
      pill.style.display = 'none';
      restaurarTitulo();
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      return;
    }

    const restante = calcularSegundosRestantes(estado);
    if (!estado.pausado && restante <= 0) {
      // Na página foco.html, foco.js trata a conclusão e o banner de pausa
      if (paginaAtiva === 'foco') {
        pill.style.display = 'none';
        return;
      }
      const resultado = finalizarEstadoFocoSeConcluido(estado);
      pill.style.display = 'none';
      restaurarTitulo();
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      if (resultado) {
        const msg = resultado.tipo === 'pausa'
          ? '🎯 Pausa encerrada! Hora de voltar ao foco!'
          : `✅ Sessão de ${resultado.minutos} min concluída! Registrada no seu progresso.`;
        mostrarNotificacaoFocoGlobal(msg);
      }
      return;
    }

    const icone = estado.pausado ? '⏸' : (estado.emPausa ? '☕' : '🎯');
    const tempoFmt = formatarTempoFoco(restante);
    const detalhe = estado.topico || estado.materiaNome || '';
    label.textContent = detalhe ? `${icone} ${tempoFmt} · ${detalhe}` : `${icone} ${tempoFmt}`;
    if (pillLink) {
      pillLink.title = estado.pausado
        ? `Modo Foco pausado (${tempoFmt}) — clique para abrir`
        : `Modo Foco ativo (${tempoFmt}) — clique para abrir`;
    }
    if (toggleBtn) {
      toggleBtn.textContent = estado.pausado ? '▶' : '⏸';
      toggleBtn.title = estado.pausado ? 'Continuar cronômetro' : 'Pausar cronômetro';
    }
    pill.classList.toggle('pausado', Boolean(estado.pausado));
    pill.style.display = 'inline-flex';

    if (paginaAtiva !== 'foco') {
      if (!estado.pausado) {
        document.title = `${icone} ${tempoFmt} · ${tituloOriginal}`;
      } else {
        restaurarTitulo();
      }
    }

    if (!estado.pausado && !intervalId) {
      intervalId = setInterval(atualizar, 1000);
    } else if (estado.pausado && intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  toggleBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    alternarPausaEstadoFoco();
    window.dispatchEvent(new CustomEvent('vp-foco-estado-changed', { detail: { origem: 'topbar' } }));
  });

  window.addEventListener('storage', (e) => {
    if (!e.key || e.key.includes('vp_foco')) atualizar();
  });
  window.addEventListener('vp-foco-estado-changed', atualizar);

  atualizar();
}
