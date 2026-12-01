import { iniciarNotificacoes } from './notificacoes-global.js';
import { iniciarBusca } from './busca-global.js';
import { supabase } from '../lib/supabaseClient.js';
import { exigirAutenticacao } from '../lib/authGuard.js';
import { verificarConquistas } from './conquistas.js';
import { hasFeature } from '../lib/permissions.js';
import { CATALOGO_CURSOS, carregarProgressoCursos } from '../data/cursos-catalogo.js';

const studyArea = document.getElementById('study-area');
const filtroContainer = document.getElementById('filtro-materias');
const assuntoContainer = document.getElementById('assunto-tabs');
const modoTabsContainer = document.getElementById('modo-tabs');
const statsBar = document.getElementById('stats-bar');
const progressoTrack = document.querySelector('.progresso-track');
const statRestantes = document.getElementById('stat-restantes');
const statRevisados = document.getElementById('stat-revisados');
const statEsquecidosEl = document.getElementById('stat-esquecidos');
const progressoFill = document.getElementById('progresso-fill');
const vestBar = document.getElementById('fc-vest-bar');
const headerActions = document.getElementById('fc-header-actions');
const sugestoesBox = document.getElementById('fc-sugestoes-box');
const sugestoesGrid = document.getElementById('fc-sugestoes-grid');

// Programação inicial de repetição espaçada: 1, 3, 7, 15 e 30 dias
const INTERVALOS_DIAS = [1, 3, 7, 15, 30];

let userId = null;
let todosFlashcards = [];
let materiasLista = [];
let materiaAtiva = 'todas';
let assuntoAtivo = 'todos';
let vestibularAtivo = 'todos';
let modoAtivo = 'revisar';
let fila = [];
let totalSessao = 0;
let cardAtual = null;
let virado = false;
let revisadosHoje = 0;
let ultimoCardContadoId = null;

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderIconeCadeadoBasic() {
  return `
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" style="filter:drop-shadow(0 6px 16px rgba(56,189,248,.4));">
      <path d="M7 10V7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7V10" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="4" y="10" width="16" height="12" rx="3" fill="url(#gradBasicPadlockFc)" stroke="rgba(56,189,248,0.5)" stroke-width="1"/>
      <circle cx="12" cy="15" r="1.5" fill="#bae6fd"/>
      <path d="M12 16.5V18.5" stroke="#bae6fd" stroke-width="2" stroke-linecap="round"/>
      <defs>
        <linearGradient id="gradBasicPadlockFc" x1="4" y1="10" x2="20" y2="22" gradientUnits="userSpaceOnUse">
          <stop stop-color="#0284c7"/>
          <stop offset="1" stop-color="#38bdf8"/>
        </linearGradient>
      </defs>
    </svg>
  `;
}

function renderBloqueado() {
  if (statsBar) statsBar.style.display = 'none';
  if (progressoTrack) progressoTrack.style.display = 'none';
  if (modoTabsContainer) modoTabsContainer.style.display = 'none';
  if (vestBar) vestBar.style.display = 'none';
  if (headerActions) headerActions.style.display = 'none';
  if (sugestoesBox) sugestoesBox.style.display = 'none';

  studyArea.innerHTML = `
    <div class="card fade-up" style="max-width:520px; width:100%; text-align:center; padding:40px 24px; border:1px solid rgba(56,189,248,.4); box-shadow:0 12px 35px rgba(0,0,0,.4);">
      <div style="margin-bottom:14px;">${renderIconeCadeadoBasic()}</div>
      <h2 style="font-size:1.4rem; margin-bottom:10px;">Exclusivo a partir do Plano <span style="background:linear-gradient(135deg, #0284c7, #38bdf8); -webkit-background-clip:text; -webkit-text-fill-color:transparent;">Basic</span></h2>
      <p style="color:var(--text-secondary); font-size:.92rem; line-height:1.6; margin-bottom:24px;">
        O método de repetição espaçada com Flashcards inteligentes é um recurso exclusivo para assinantes dos planos Basic, Pro e Ultimate.
      </p>
      <a class="btn" style="background:linear-gradient(135deg, #0284c7, #38bdf8); color:#fff; font-weight:700; font-size:.95rem; box-shadow:0 4px 18px rgba(14,165,233,.4);" href="./precos.html?plano=basic">
        🚀 Desbloquear Flashcards no Plano Basic
      </a>
    </div>
  `;
}

function renderLimiteAtingido(limite) {
  studyArea.innerHTML = `
    <div class="card fade-up" style="max-width:520px; width:100%; text-align:center; padding:36px 24px; border:1px solid rgba(56,189,248,.4);">
      <div style="margin-bottom:10px;">${renderIconeCadeadoBasic()}</div>
      <h3 style="font-size:1.25rem; margin-bottom:8px;">Limite diário atingido</h3>
      <p style="color:var(--text-secondary); font-size:.9rem; line-height:1.6; margin-bottom:20px;">
        Você atingiu o limite de ${limite} flashcards por dia do seu plano. Faça upgrade para revisar sem limites.
      </p>
      <a class="btn" style="background:linear-gradient(135deg, #0284c7, #38bdf8); color:#fff; font-weight:700;" href="./precos.html?plano=basic">
        Ver Planos
      </a>
    </div>
  `;
}

async function checarELimitarFlashcard() {
  const { data: uso, error } = await supabase.rpc('verificar_e_registrar_uso', { p_tipo: 'flashcard' });

  if (error || !uso?.permitido) {
    return { permitido: true };
  }
  return uso;
}

async function buscarAcessoFlashcards() {
  const { data: perfil, error } = await supabase
    .from('profiles')
    .select('planos(acesso_flashcards, nome, ordem)')
    .eq('id', userId)
    .single();

  if (error || !perfil?.planos) {
    console.error('Erro ao buscar plano do usuário:', error);
    return false;
  }

  // Basic (1), Pro (2) e Ultimate (3) liberados
  const ordem = perfil.planos.ordem ?? perfil.planos.nome;
  return hasFeature('flashcards', ordem);
}

// ── Persistência local para cards manuais/IA e histórico de revisões ──────────
function lerCardsLocais() {
  try {
    const raw = localStorage.getItem(`vp_fc_manuais_${userId}`);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (_) {
    return [];
  }
}

function salvarCardsLocais(lista) {
  try {
    localStorage.setItem(`vp_fc_manuais_${userId}`, JSON.stringify(lista));
  } catch (_) {}
}

function lerProgressoLocalCards() {
  try {
    const raw = localStorage.getItem(`vp_fc_local_prog_${userId}`);
    const obj = raw ? JSON.parse(raw) : {};
    return obj && typeof obj === 'object' ? obj : {};
  } catch (_) {
    return {};
  }
}

function salvarProgressoLocalCard(cardId, prog) {
  try {
    const atual = lerProgressoLocalCards();
    atual[cardId] = prog;
    localStorage.setItem(`vp_fc_local_prog_${userId}`, JSON.stringify(atual));
  } catch (_) {}
}

function lerEsquecidosSet() {
  try {
    const raw = localStorage.getItem(`vp_fc_esquecidos_${userId}`);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch (_) {
    return new Set();
  }
}

function marcarEsquecidoLocal(cardId, esquecido) {
  try {
    const set = lerEsquecidosSet();
    if (esquecido) set.add(String(cardId));
    else set.delete(String(cardId));
    localStorage.setItem(`vp_fc_esquecidos_${userId}`, JSON.stringify([...set]));
  } catch (_) {}
}

function lerHistoricoRevisoes() {
  try {
    const raw = localStorage.getItem(`vp_fc_historico_${userId}`);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (_) {
    return [];
  }
}

function registrarHistoricoRevisao(card, qualidade, dias) {
  try {
    const hist = lerHistoricoRevisoes();
    hist.unshift({
      cardId: card.id,
      frente: String(card.frente || '').slice(0, 90),
      materia: card.materias?.nome || 'Geral',
      qualidade,
      dias,
      em: new Date().toISOString(),
    });
    localStorage.setItem(`vp_fc_historico_${userId}`, JSON.stringify(hist.slice(0, 100)));
  } catch (_) {}
}

// ── Cálculo de Repetição Espaçada (1, 3, 7, 15, 30 dias) ──────────────────────
function calcularProximoPasso(nivelAtual, qualidade) {
  let novoNivel = nivelAtual;
  if (qualidade === 'errei') {
    novoNivel = 0;
  } else if (qualidade === 'dificil') {
    novoNivel = Math.min(Math.max(0, nivelAtual), 1);
  } else if (qualidade === 'medio') {
    novoNivel = Math.min(nivelAtual + 1, INTERVALOS_DIAS.length - 1);
  } else if (qualidade === 'facil') {
    novoNivel = Math.min(nivelAtual + 2, INTERVALOS_DIAS.length - 1);
  }
  return {
    novoNivel,
    dias: INTERVALOS_DIAS[novoNivel],
  };
}

// ── Inicialização ─────────────────────────────────────────────────────────────
async function iniciar() {
  const session = await exigirAutenticacao();
  if (!session) return;
  userId = session.user.id;

  const acesso = await buscarAcessoFlashcards();
  if (!acesso) {
    renderBloqueado();
    return;
  }

  if (vestBar) vestBar.style.display = 'flex';
  if (headerActions) headerActions.style.display = 'flex';

  const [resMaterias, resFlashcards, resProgresso] = await Promise.all([
    supabase.from('materias').select('id, nome, cor').order('ordem'),
    supabase.from('flashcards').select('id, frente, verso, materia_id, assunto, materias(nome, cor)'),
    supabase.from('flashcards_progresso').select('flashcard_id, nivel_memorizacao, proxima_revisao').eq('user_id', userId),
  ]);

  materiasLista = resMaterias.data || [];
  const flashcards = resFlashcards.data || [];
  const progresso = resProgresso.data || [];

  const progressoPorCard = {};
  progresso.forEach(p => { progressoPorCard[p.flashcard_id] = p; });
  const progressoLocal = lerProgressoLocalCards();

  todosFlashcards = flashcards.map(c => ({
    ...c,
    progresso: progressoPorCard[c.id] || progressoLocal[c.id] || null,
  }));

  // Carrega flashcards manuais / salvos localmente
  const locais = lerCardsLocais();
  locais.forEach(c => {
    todosFlashcards.unshift({
      ...c,
      progresso: progressoLocal[c.id] || c.progresso || null,
    });
  });

  // Restaura contador de revisados hoje
  try {
    const hojeKey = new Date().toISOString().slice(0, 10);
    const revStorageKey = `vestibular_fc_rev_${userId}_${hojeKey}`;
    const salvoHoje = parseInt(localStorage.getItem(revStorageKey) || '0', 10);
    revisadosHoje = Math.max(revisadosHoje, salvoHoje);
  } catch (e) {
    console.warn(e);
  }

  // Ingestão de flashcards pendentes gerados pelo Chat com IA
  await processarFlashcardsPendentes();

  renderFiltros(materiasLista);
  configurarModalNovoCard(materiasLista);
  configurarFiltroVestibular();
  renderModos();
  processarParametrosUrl();
  montarFila();
  mostrarProximoCard();
  carregarSugestoesAutomaticas();
}

async function processarFlashcardsPendentes() {
  try {
    const pendentesRaw = localStorage.getItem('novos_flashcards_pendentes');
    if (!pendentesRaw) return;
    const filaPendentes = JSON.parse(pendentesRaw);
    if (!Array.isArray(filaPendentes) || !filaPendentes.length) return;

    // Importa apenas os cards da conta autenticada. Pendências antigas sem dono e de outras contas ficam preservadas.
    const novosCards = filaPendentes.filter(c => c && c.usuario_id === userId);
    if (!novosCards.length) return;
    const outrasPendencias = filaPendentes.filter(c => !c || c.usuario_id !== userId);

    const cardsParaAdicionar = novosCards.map((c, idx) => ({
      id: `local_${Date.now()}_${idx}`,
      frente: c.frente || 'Pergunta',
      verso: c.verso || 'Resposta',
      materia_id: c.materia_id || 'geral',
      assunto: c.assunto || 'Revisão IA',
      vestibular: c.vestibular || null,
      materias: {
        nome: c.materia_nome || 'Geral',
        cor: c.materia_cor || 'var(--color-primary-500, #7c3aed)',
      },
      progresso: null,
    }));

    const atuaisLocais = lerCardsLocais();
    salvarCardsLocais([...cardsParaAdicionar, ...atuaisLocais]);
    todosFlashcards.unshift(...cardsParaAdicionar);
    if (outrasPendencias.length) localStorage.setItem('novos_flashcards_pendentes', JSON.stringify(outrasPendencias));
    else localStorage.removeItem('novos_flashcards_pendentes');

    const aviso = document.createElement('div');
    aviso.style.cssText = `
      position: fixed; bottom: 24px; right: 24px;
      background: var(--gradient-primary); color: var(--text-on-primary, #fff);
      padding: 12px 20px; border-radius: 12px; font-weight: 600;
      box-shadow: 0 10px 25px rgba(0,0,0,0.3); z-index: 10000;
      font-size: 0.9rem; display: flex; align-items: center; gap: 8px;
    `;
    aviso.innerHTML = `✨ ${cardsParaAdicionar.length} novos flashcards salvos do Tutor IA!`;
    document.body.appendChild(aviso);
    setTimeout(() => {
      aviso.style.opacity = '0';
      aviso.style.transition = 'opacity 0.4s ease';
      setTimeout(() => aviso.remove(), 400);
    }, 4000);
  } catch (err) {
    console.warn('Erro ao processar flashcards pendentes do chat:', err);
  }
}

// ── Modal de Criação Manual ───────────────────────────────────────────────────
function configurarModalNovoCard(materias) {
  const overlay = document.getElementById('fc-modal-overlay');
  const btnAbrir = document.getElementById('btn-abrir-novo-card');
  const btnCancelar = document.getElementById('btn-cancelar-novo-card');
  const form = document.getElementById('fc-form-novo');
  const selectMat = document.getElementById('fc-novo-materia');
  if (!overlay || !btnAbrir || !form || !selectMat) return;

  selectMat.innerHTML = '<option value="geral" data-nome="Geral" data-cor="#7c3aed">Geral</option>';
  materias.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.nome;
    opt.dataset.nome = m.nome;
    opt.dataset.cor = m.cor || '#7c3aed';
    selectMat.appendChild(opt);
  });

  const fechar = () => overlay.classList.remove('open');
  btnAbrir.addEventListener('click', () => overlay.classList.add('open'));
  btnCancelar?.addEventListener('click', fechar);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) fechar(); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const opt = selectMat.selectedOptions?.[0];
    const frente = document.getElementById('fc-novo-frente').value.trim();
    const verso = document.getElementById('fc-novo-verso').value.trim();
    const assunto = document.getElementById('fc-novo-assunto').value.trim() || 'Revisão Manual';
    if (!frente || !verso) return;

    const novoCard = {
      id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      frente,
      verso,
      materia_id: selectMat.value || 'geral',
      assunto,
      materias: {
        nome: opt?.dataset?.nome || 'Geral',
        cor: opt?.dataset?.cor || 'var(--color-primary-500, #7c3aed)',
      },
      progresso: null,
    };

    const locais = lerCardsLocais();
    locais.unshift(novoCard);
    salvarCardsLocais(locais);
    todosFlashcards.unshift(novoCard);

    form.reset();
    fechar();
    renderAssuntos();
    montarFila();
    mostrarProximoCard();
  });
}

// ── Sugestões Automáticas (sessoes_estudo + cursos + esquecidos) ──────────────
async function carregarSugestoesAutomaticas() {
  if (!sugestoesBox || !sugestoesGrid) return;
  const acoes = [];

  // 1. Conteúdos esquecidos / vencidos
  const esquecidosCount = todosFlashcards.filter(ehEsquecido).length;
  if (esquecidosCount > 0) {
    acoes.push({
      label: `⚠️ Revisar ${esquecidosCount} conteúdo(s) esquecido(s)`,
      onClick: () => {
        ativarModo('esquecidos');
      },
    });
  }

  // 2. Matéria com mais erros recentes em sessoes_estudo
  try {
    const { data: sessoes } = await supabase
      .from('sessoes_estudo')
      .select('materia_id, acertou')
      .eq('user_id', userId)
      .not('materia_id', 'is', null)
      .order('criado_em', { ascending: false })
      .limit(60);

    const mapa = {};
    (sessoes || []).forEach(s => {
      if (!s.materia_id || typeof s.acertou !== 'boolean') return;
      if (!mapa[s.materia_id]) mapa[s.materia_id] = { acertos: 0, total: 0 };
      mapa[s.materia_id].total++;
      if (s.acertou) mapa[s.materia_id].acertos++;
    });

    const fraca = Object.entries(mapa)
      .filter(([, v]) => v.total >= 3 && (v.acertos / v.total) < 0.7)
      .sort((a, b) => (a[1].acertos / a[1].total) - (b[1].acertos / b[1].total))[0];

    if (fraca) {
      const mat = materiasLista.find(m => m.id === fraca[0]);
      if (mat) {
        acoes.push({
          label: `⚡ Reforçar ${mat.nome}`,
          onClick: () => {
            const chip = filtroContainer.querySelector(`[data-materia="${mat.id}"]`);
            if (chip) chip.click();
          },
        });
      }
    }
  } catch (_) {}

  // 3. Curso em andamento (sugere gerar flashcards da disciplina estudada)
  try {
    const prog = carregarProgressoCursos();
    const cursoAtivo = CATALOGO_CURSOS.find(c => Object.keys(prog[c.id]?.aulas || {}).length > 0);
    if (cursoAtivo) {
      acoes.push({
        label: `✨ Gerar flashcards de ${cursoAtivo.vestibular || 'seu curso'} no Tutor IA`,
        href: `./chat.html`,
      });
    }
  } catch (_) {}

  if (!acoes.length) {
    sugestoesBox.style.display = 'none';
    return;
  }

  sugestoesGrid.innerHTML = '';
  acoes.forEach(a => {
    if (a.href) {
      const link = document.createElement('a');
      link.className = 'fc-sug-pill';
      link.href = a.href;
      link.textContent = a.label;
      sugestoesGrid.appendChild(link);
    } else {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fc-sug-pill';
      btn.textContent = a.label;
      btn.addEventListener('click', a.onClick);
      sugestoesGrid.appendChild(btn);
    }
  });
  sugestoesBox.style.display = 'block';
}

// ── Filtros e Modos ───────────────────────────────────────────────────────────
function ativarModo(modo) {
  modoAtivo = modo;
  modoTabsContainer?.querySelectorAll('.modo-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.modo === modo);
  });
  montarFila();
  mostrarProximoCard();
}

function renderModos() {
  modoTabsContainer.querySelectorAll('.modo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      ativarModo(btn.dataset.modo);
    });
  });
}

function configurarFiltroVestibular() {
  if (!vestBar) return;
  vestBar.querySelectorAll('.fc-vest-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      vestBar.querySelectorAll('.fc-vest-chip').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      vestibularAtivo = btn.dataset.vest || 'todos';
      montarFila();
      mostrarProximoCard();
    });
  });
}

function renderFiltros(materias) {
  const chipsHtml = materias.map(m => `
    <div class="chip" data-materia="${m.id}" style="--cor:${m.cor}">${escHtml(m.nome)}</div>
  `).join('');
  filtroContainer.innerHTML = `<div class="chip active" data-materia="todas">Todas</div>${chipsHtml}`;

  filtroContainer.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      filtroContainer.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      materiaAtiva = chip.dataset.materia;
      assuntoAtivo = 'todos';
      renderAssuntos();
      montarFila();
      mostrarProximoCard();
    });
  });
}

function renderAssuntos() {
  if (materiaAtiva === 'todas') {
    assuntoContainer.style.display = 'none';
    assuntoContainer.innerHTML = '';
    return;
  }

  const assuntosDaMateria = [...new Set(
    todosFlashcards
      .filter(c => c.materia_id === materiaAtiva && c.assunto)
      .map(c => c.assunto)
  )];

  if (!assuntosDaMateria.length) {
    assuntoContainer.style.display = 'none';
    assuntoContainer.innerHTML = '';
    return;
  }

  const chipsHtml = assuntosDaMateria.map(a => `
    <div class="chip-sub" data-assunto="${escHtml(a)}">${escHtml(a)}</div>
  `).join('');
  assuntoContainer.innerHTML = `<div class="chip-sub active" data-assunto="todos">Todos os assuntos</div>${chipsHtml}`;
  assuntoContainer.style.display = 'flex';

  assuntoContainer.querySelectorAll('.chip-sub').forEach(chip => {
    chip.addEventListener('click', () => {
      assuntoContainer.querySelectorAll('.chip-sub').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      assuntoAtivo = chip.dataset.assunto;
      montarFila();
      mostrarProximoCard();
    });
  });
}

function processarParametrosUrl() {
  const params = new URLSearchParams(window.location.search);
  const materiaParam = params.get('materia');
  const assuntoParam = params.get('assunto');
  const normalizar = valor => String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  if (materiaParam) {
    const materia = materiasLista.find(m => m.id === materiaParam || normalizar(m.nome) === normalizar(materiaParam));
    if (materia) {
      materiaAtiva = materia.id;
      filtroContainer.querySelectorAll('.chip').forEach(chip => {
        chip.classList.toggle('active', chip.dataset.materia === materiaAtiva);
      });
    }
  }

  renderAssuntos();
  if (assuntoParam && materiaAtiva !== 'todas') {
    const termo = normalizar(assuntoParam);
    const chipAssunto = [...assuntoContainer.querySelectorAll('.chip-sub')]
      .find(chip => normalizar(chip.dataset.assunto) === termo || normalizar(chip.dataset.assunto).includes(termo));
    if (chipAssunto) {
      assuntoAtivo = chipAssunto.dataset.assunto;
      assuntoContainer.querySelectorAll('.chip-sub').forEach(chip => {
        chip.classList.toggle('active', chip === chipAssunto);
      });
    }
  }
}

function estaPendente(card) {
  if (!card.progresso) return true;
  return new Date(card.progresso.proxima_revisao) <= new Date();
}

function ehEsquecido(card) {
  const esquecidos = lerEsquecidosSet();
  if (esquecidos.has(String(card.id))) return true;
  if (!card.progresso?.proxima_revisao) return false;
  const atrasoMs = Date.now() - new Date(card.progresso.proxima_revisao).getTime();
  return atrasoMs >= 3 * 24 * 60 * 60 * 1000; // vencido há 3+ dias
}

function jaLembrado(card) {
  return card.progresso && card.progresso.nivel_memorizacao > 0;
}

function correspondeVestibular(card) {
  if (vestibularAtivo === 'todos') return true;
  if (card.vestibular) return String(card.vestibular).toLowerCase() === vestibularAtivo;
  const texto = `${card.assunto || ''} ${card.frente || ''} ${card.verso || ''}`.toLowerCase();
  return texto.includes(vestibularAtivo);
}

function baseAtual() {
  let base = materiaAtiva === 'todas'
    ? todosFlashcards
    : todosFlashcards.filter(c => c.materia_id === materiaAtiva);
  if (assuntoAtivo !== 'todos') {
    base = base.filter(c => c.assunto === assuntoAtivo);
  }
  return base.filter(correspondeVestibular);
}

function montarFila() {
  const base = baseAtual();
  if (modoAtivo === 'sei') {
    fila = base.filter(jaLembrado);
  } else if (modoAtivo === 'esquecidos') {
    fila = base.filter(ehEsquecido);
  } else if (modoAtivo === 'historico') {
    fila = [];
  } else {
    fila = base.filter(estaPendente);
  }

  totalSessao = fila.length;
  atualizarStats();
}

function atualizarStats() {
  statRestantes.textContent = fila.length;
  statRevisados.textContent = revisadosHoje;
  if (statEsquecidosEl) {
    statEsquecidosEl.textContent = String(todosFlashcards.filter(ehEsquecido).length);
  }

  const progresso = totalSessao > 0 ? ((totalSessao - fila.length) / totalSessao) * 100 : 0;
  progressoFill.style.width = `${progresso}%`;
}

function renderHistoricoTab() {
  const hist = lerHistoricoRevisoes();
  if (!hist.length) {
    studyArea.innerHTML = `
      <div class="empty-state">
        📋 Você ainda não registrou revisões nesta conta.<br>
        Revise alguns flashcards e acompanhe seu histórico aqui!
      </div>
    `;
    return;
  }

  const badges = {
    errei: { txt: '😵 Não lembrei', bg: 'rgba(239,68,68,0.16)', cor: '#ef4444' },
    dificil: { txt: '😓 Difícil', bg: 'rgba(245,158,11,0.16)', cor: '#f59e0b' },
    medio: { txt: '🙂 Médio', bg: 'rgba(56,189,248,0.16)', cor: '#38bdf8' },
    facil: { txt: '⚡ Fácil', bg: 'rgba(34,197,94,0.16)', cor: '#22c55e' },
  };

  studyArea.innerHTML = `
    <div class="fc-hist-list">
      ${hist.slice(0, 40).map(item => {
        const b = badges[item.qualidade] || badges.medio;
        const dt = new Date(item.em);
        const hora = dt.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
          + ' ' + dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        return `
          <div class="fc-hist-card">
            <div>
              <div class="fc-hist-card-title">${escHtml(item.frente)}</div>
              <div class="fc-hist-card-meta">${escHtml(item.materia)} · próx. revisão em ${item.dias}d · ${hora}</div>
            </div>
            <span class="fc-hist-badge" style="background:${b.bg}; color:${b.cor};">${b.txt}</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

async function mostrarProximoCard() {
  virado = false;

  if (modoAtivo === 'historico') {
    renderHistoricoTab();
    return;
  }

  if (!fila.length) {
    cardAtual = null;

    if (modoAtivo === 'sei') {
      studyArea.innerHTML = `
        <div class="empty-state">
          Você ainda não tem flashcards marcados como "lembrei" por aqui.<br>
          Estude um pouco na aba "Para revisar" primeiro 🙂
        </div>
      `;
      return;
    }

    if (modoAtivo === 'esquecidos') {
      studyArea.innerHTML = `
        <div class="empty-state">
          🌟 Nenhum conteúdo esquecido pendente!<br>
          Continue mantendo suas revisões em dia.
        </div>
      `;
      return;
    }

    studyArea.innerHTML = `
      <div class="empty-state">
        🎉 Você revisou todos os flashcards por aqui!<br>
        ${vestibularAtivo !== 'todos' ? 'Tente selecionar "Todos" nos vestibulares ou ' : 'Volte mais tarde ou '}treine de novo sem esperar a data de revisão.
        <br><br>
        <button id="btn-revisar-tudo" style="padding:10px 20px;border-radius:999px;border:none;background:var(--gradient-primary);color:#fff;font-weight:700;cursor:pointer;">
          Revisar tudo de novo
        </button>
      </div>
    `;
    document.getElementById('btn-revisar-tudo').addEventListener('click', () => {
      fila = [...baseAtual()];
      totalSessao = fila.length;
      atualizarStats();
      mostrarProximoCard();
    });
    return;
  }

  cardAtual = fila[0];

  if (ultimoCardContadoId !== cardAtual.id) {
    const uso = await checarELimitarFlashcard();
    if (!uso.permitido) {
      renderLimiteAtingido(uso.limite);
      return;
    }
    ultimoCardContadoId = cardAtual.id;
  }

  const cor = cardAtual.materias?.cor || 'var(--color-primary-500, #7c3aed)';
  const bgTag = cor.startsWith('#') ? `${cor}22` : `color-mix(in srgb, ${cor} 15%, transparent)`;
  const nomeMateria = cardAtual.materias?.nome || 'Geral';
  const nivelAtual = cardAtual.progresso?.nivel_memorizacao ?? 0;

  const pErrei = calcularProximoPasso(nivelAtual, 'errei');
  const pDificil = calcularProximoPasso(nivelAtual, 'dificil');
  const pMedio = calcularProximoPasso(nivelAtual, 'medio');
  const pFacil = calcularProximoPasso(nivelAtual, 'facil');

  studyArea.innerHTML = `
    <div class="fc-container" id="flashcard-container">
      <div class="fc-card" id="flashcard">
        <div class="fc-face fc-frente">
          <span class="fc-tag" style="background:${bgTag}; color:${cor};">${escHtml(nomeMateria)}${cardAtual.assunto ? ` · ${escHtml(cardAtual.assunto)}` : ''}</span>
          <div style="margin:auto 0;">${escHtml(cardAtual.frente)}</div>
          <button type="button" class="btn" id="btn-revelar-card" style="position:absolute; bottom:12px; font-size:.8rem; padding:6px 14px; background:color-mix(in srgb, var(--color-primary-500, #7c3aed) 15%, transparent); border:1px solid color-mix(in srgb, var(--color-primary-500, #7c3aed) 30%, transparent); color:var(--text-primary);">
            👁️ Revelar Resposta
          </button>
        </div>
        <div class="fc-face fc-verso">
          <span class="fc-tag" style="background:${bgTag}; color:${cor};">${escHtml(nomeMateria)} · Resposta</span>
          <div style="margin:auto 0; max-height:85%; overflow-y:auto;">${escHtml(cardAtual.verso)}</div>
          <span class="fc-hint">Classifique sua lembrança (ciclo 1, 3, 7, 15, 30 dias):</span>
        </div>
      </div>
    </div>
    <div class="fc-avaliar-botoes" id="avaliar-botoes" style="display:none;">
      <button class="fc-btn-avaliar fc-errei" id="btn-errei">
        <span>😵 Não lembrei</span>
        <span class="fc-btn-sub">Revisar em ${pErrei.dias}d</span>
      </button>
      <button class="fc-btn-avaliar fc-dificil" id="btn-dificil">
        <span>😓 Difícil</span>
        <span class="fc-btn-sub">Revisar em ${pDificil.dias}d</span>
      </button>
      <button class="fc-btn-avaliar fc-medio" id="btn-medio">
        <span>🙂 Médio</span>
        <span class="fc-btn-sub">Revisar em ${pMedio.dias}d</span>
      </button>
      <button class="fc-btn-avaliar fc-facil" id="btn-facil">
        <span>⚡ Fácil</span>
        <span class="fc-btn-sub">Revisar em ${pFacil.dias}d</span>
      </button>
    </div>
  `;

  document.getElementById('flashcard-container').addEventListener('click', () => virarCard());
  document.getElementById('btn-errei').addEventListener('click', () => avaliar('errei'));
  document.getElementById('btn-dificil').addEventListener('click', () => avaliar('dificil'));
  document.getElementById('btn-medio').addEventListener('click', () => avaliar('medio'));
  document.getElementById('btn-facil').addEventListener('click', () => avaliar('facil'));
}

function virarCard() {
  if (virado) {
    virado = false;
    document.getElementById('flashcard')?.classList.remove('flipped');
    return;
  }
  virado = true;
  document.getElementById('flashcard')?.classList.add('flipped');
  const avaliarBotoes = document.getElementById('avaliar-botoes');
  if (avaliarBotoes) avaliarBotoes.style.display = 'flex';
}

async function avaliar(qualidade) {
  if (!cardAtual) return;
  const nivelAtual = cardAtual.progresso?.nivel_memorizacao ?? 0;
  const { novoNivel, dias } = calcularProximoPasso(nivelAtual, qualidade);
  const proximaRevisao = new Date();
  proximaRevisao.setDate(proximaRevisao.getDate() + dias);
  const progObj = {
    flashcard_id: cardAtual.id,
    nivel_memorizacao: novoNivel,
    proxima_revisao: proximaRevisao.toISOString(),
  };

  marcarEsquecidoLocal(cardAtual.id, qualidade === 'errei');
  registrarHistoricoRevisao(cardAtual, qualidade, dias);

  if (!String(cardAtual.id).startsWith('local_')) {
    try {
      await supabase.from('flashcards_progresso').upsert({
        user_id: userId,
        flashcard_id: cardAtual.id,
        nivel_memorizacao: novoNivel,
        proxima_revisao: proximaRevisao.toISOString(),
      });

      await supabase.from('sessoes_estudo').insert({
        user_id: userId,
        materia_id: cardAtual.materia_id,
        duracao_minutos: 1,
        tipo: 'flashcards',
      });

      await supabase.rpc('conceder_xp', { p_tipo: 'flashcard_revisado' });
      verificarConquistas(userId);
    } catch (err) {
      console.warn('Erro ao sincronizar progresso no servidor:', err);
    }
  } else {
    salvarProgressoLocalCard(cardAtual.id, progObj);
  }

  try {
    const hojeKey = new Date().toISOString().slice(0, 10);
    const revStorageKey = `vestibular_fc_rev_${userId}_${hojeKey}`;
    const contadorHoje = parseInt(localStorage.getItem(revStorageKey) || '0', 10) + 1;
    localStorage.setItem(revStorageKey, contadorHoje.toString());
  } catch (e) {
    console.warn(e);
  }

  cardAtual.progresso = progObj;
  fila.shift();
  revisadosHoje++;

  atualizarStats();
  mostrarProximoCard();
}

iniciar();
iniciarBusca();
iniciarNotificacoes();
