/**
 * foco.js — Modo Foco · Vestibular Plus
 *
 * Temporizador Pomodoro com:
 * - Durações de 25, 50 e 90 min + personalizado
 * - Pausas automáticas (5 min curta, 15 min longa após 4 sessões)
 * - Histórico do dia (localStorage)
 * - Meta diária configurável
 * - Som ambiente opcional (Web Audio API — sem dependências externas)
 * - Integração com sessoes_estudo (tipo: 'foco')
 */

import { supabase } from '../lib/supabaseClient.js';
import { iniciarAppShell } from './app-shell.js';

// ── Constantes ────────────────────────────────────────────────────────────────
const LS_META_KEY     = 'vp_foco_meta_minutos';
const LS_HIST_PREFIX  = 'vp_foco_hist_';
const LS_SESSOES_KEY  = 'vp_foco_sessoes_consecutivas';
const PAUSA_CURTA_MIN = 5;
const PAUSA_LONGA_MIN = 15;
const SESSOES_P_LONGA = 4;

const DURACOES = [
  { label: '25 min', valor: 25 },
  { label: '50 min', valor: 50 },
  { label: '90 min', valor: 90 },
];

// ── Estado ────────────────────────────────────────────────────────────────────
let timerInterval   = null;
let segundosRestantes = 0;
let duracaoTotal     = 25 * 60;   // em segundos
let emPausa         = false;
let emAndamento     = false;
let materiaAtual    = null;
let audioCtx        = null;
let oscillator      = null;
let somAtivo        = false;
let sessoesConsecutivas = 0;

// ── Helpers ───────────────────────────────────────────────────────────────────
function dataHoje() {
  return new Date().toISOString().split('T')[0];
}

function formatarTempo(seg) {
  const m = Math.floor(seg / 60).toString().padStart(2, '0');
  const s = (seg % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function obterHistoricoHoje() {
  try {
    const raw = localStorage.getItem(LS_HIST_PREFIX + dataHoje());
    return raw ? JSON.parse(raw) : [];
  } catch (_) { return []; }
}

function salvarSessaoLocal(minutos, tipo = 'foco') {
  const hist = obterHistoricoHoje();
  hist.push({ minutos, tipo, hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) });
  try { localStorage.setItem(LS_HIST_PREFIX + dataHoje(), JSON.stringify(hist)); } catch (_) {}
}

function totalMinutosHoje() {
  return obterHistoricoHoje()
    .filter(s => s.tipo === 'foco')
    .reduce((acc, s) => acc + (s.minutos || 0), 0);
}

function obterMeta() {
  return parseInt(localStorage.getItem(LS_META_KEY) || '90', 10);
}

function salvarSessaoSupabase(minutos) {
  supabase.auth.getSession().then(({ data: { session } }) => {
    if (!session?.user) return;
    supabase.from('sessoes_estudo').insert({
      user_id: session.user.id,
      materia_id: materiaAtual || null,
      duracao_minutos: minutos,
      tipo: 'foco',
      criado_em: new Date().toISOString(),
    }).then(({ error }) => {
      if (error) console.warn('[Foco] Falha ao salvar sessão:', error.message);
    });
  });
}

// ── Som Ambiente (White Noise via Web Audio API) ───────────────────────────────
function iniciarSom() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const bufferSize = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const gainNode = audioCtx.createGain();
    gainNode.gain.value = 0.04; // volume bem baixo

    // Filtro passa-baixo para som de "chuva suave"
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;

    source.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    source.start();
    oscillator = source;
    somAtivo = true;
  } catch (e) {
    console.warn('[Foco] Web Audio não disponível:', e);
  }
}

function pararSom() {
  try {
    oscillator?.stop();
    oscillator = null;
  } catch (_) {}
  somAtivo = false;
}

// ── Timer ─────────────────────────────────────────────────────────────────────
function atualizarDisplay() {
  document.getElementById('foco-timer-display').textContent = formatarTempo(segundosRestantes);

  const pct = 1 - segundosRestantes / duracaoTotal;
  const circle = document.getElementById('foco-progress-circle');
  if (circle) {
    const circum = 2 * Math.PI * 90; // r=90
    circle.style.strokeDashoffset = circum * (1 - pct);
  }

  document.title = emPausa
    ? `⏸ ${formatarTempo(segundosRestantes)} · Pausa`
    : `🎯 ${formatarTempo(segundosRestantes)} · Modo Foco`;

  atualizarMeta();
}

function atualizarMeta() {
  const total = totalMinutosHoje();
  const meta  = obterMeta();
  const pct   = Math.min(100, Math.round((total / meta) * 100));

  const metaBar = document.getElementById('foco-meta-bar');
  if (metaBar) metaBar.style.width = pct + '%';

  const metaTexto = document.getElementById('foco-meta-texto');
  if (metaTexto) metaTexto.textContent = `${total} / ${meta} min hoje (${pct}%)`;

  renderizarHistorico();
}

function renderizarHistorico() {
  const hist = obterHistoricoHoje();
  const container = document.getElementById('foco-historico-lista');
  if (!container) return;

  if (!hist.length) {
    container.innerHTML = '<p class="foco-hist-vazio">Nenhuma sessão concluída hoje. 🌟</p>';
    return;
  }

  container.innerHTML = hist.slice().reverse().map(s => `
    <div class="foco-hist-item">
      <span class="foco-hist-icon">${s.tipo === 'foco' ? '🎯' : '☕'}</span>
      <span class="foco-hist-label">${s.tipo === 'foco' ? `Sessão de ${s.minutos} min` : `Pausa de ${s.minutos} min`}</span>
      <span class="foco-hist-hora">${s.hora}</span>
    </div>
  `).join('');
}

function aoCompletarSessao() {
  clearInterval(timerInterval);
  timerInterval = null;
  emAndamento = false;
  emPausa = false;

  const minutos = Math.round(duracaoTotal / 60);
  salvarSessaoLocal(minutos, 'foco');
  salvarSessaoSupabase(minutos);

  sessoesConsecutivas++;
  try { localStorage.setItem(LS_SESSOES_KEY, sessoesConsecutivas); } catch (_) {}

  mostrarToast(`✅ Sessão de ${minutos} min concluída! Excelente foco!`);

  // Sugerir pausa
  if (sessoesConsecutivas % SESSOES_P_LONGA === 0) {
    sugerirPausa(PAUSA_LONGA_MIN, 'longa');
  } else {
    sugerirPausa(PAUSA_CURTA_MIN, 'curta');
  }

  atualizarBotoes('parado');
  atualizarMeta();
}

function sugerirPausa(minutos, tipo) {
  const banner = document.getElementById('foco-pausa-banner');
  if (!banner) return;
  banner.innerHTML = `
    <span>☕ ${tipo === 'longa' ? 'Pausa longa' : 'Pausa curta'} sugerida: ${minutos} min</span>
    <button class="btn btn-sm btn-secondary" id="btn-iniciar-pausa">Iniciar pausa</button>
    <button class="btn btn-sm btn-ghost" id="btn-pular-pausa">Pular</button>
  `;
  banner.style.display = 'flex';

  document.getElementById('btn-iniciar-pausa')?.addEventListener('click', () => {
    iniciarPausa(minutos);
    banner.style.display = 'none';
  });
  document.getElementById('btn-pular-pausa')?.addEventListener('click', () => {
    banner.style.display = 'none';
  });
}

function iniciarPausa(minutos) {
  duracaoTotal = minutos * 60;
  segundosRestantes = duracaoTotal;
  emPausa = true;
  emAndamento = true;

  salvarSessaoLocal(minutos, 'pausa');

  timerInterval = setInterval(() => {
    segundosRestantes--;
    atualizarDisplay();
    if (segundosRestantes <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      emAndamento = false;
      emPausa = false;
      mostrarToast('🎯 Pausa encerrada! Hora de focar!');
      atualizarBotoes('parado');
    }
  }, 1000);

  atualizarBotoes('rodando');
}

function iniciarTimer() {
  if (timerInterval) return;
  emAndamento = true;
  emPausa = false;

  timerInterval = setInterval(() => {
    segundosRestantes--;
    atualizarDisplay();
    if (segundosRestantes <= 0) aoCompletarSessao();
  }, 1000);

  atualizarBotoes('rodando');
  if (somAtivo) iniciarSom();
}

function pausarTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  emAndamento = false;
  pararSom();
  atualizarBotoes('pausado');
}

function resetarTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  emAndamento = false;
  emPausa = false;
  pararSom();
  segundosRestantes = duracaoTotal;
  atualizarDisplay();
  atualizarBotoes('parado');
}

function definirDuracao(minutos) {
  if (emAndamento) return;
  duracaoTotal = minutos * 60;
  segundosRestantes = duracaoTotal;

  // Destacar botão ativo
  document.querySelectorAll('.btn-duracao').forEach(b => b.classList.remove('active'));
  const btn = document.querySelector(`[data-duracao="${minutos}"]`);
  if (btn) btn.classList.add('active');

  atualizarDisplay();
}

function atualizarBotoes(estado) {
  const btnIniciar = document.getElementById('btn-iniciar');
  const btnPausar  = document.getElementById('btn-pausar');
  const btnReset   = document.getElementById('btn-reset');
  const btnDuracoes = document.querySelectorAll('.btn-duracao');
  const inputPersonalizado = document.getElementById('foco-custom-min');

  if (estado === 'rodando') {
    if (btnIniciar) btnIniciar.style.display = 'none';
    if (btnPausar)  { btnPausar.style.display = 'inline-flex'; btnPausar.textContent = '⏸ Pausar'; }
    if (btnReset)   btnReset.style.display = 'inline-flex';
    btnDuracoes.forEach(b => b.disabled = true);
    if (inputPersonalizado) inputPersonalizado.disabled = true;
  } else if (estado === 'pausado') {
    if (btnIniciar) { btnIniciar.style.display = 'inline-flex'; btnIniciar.textContent = '▶ Continuar'; }
    if (btnPausar)  btnPausar.style.display = 'none';
    if (btnReset)   btnReset.style.display = 'inline-flex';
  } else {
    if (btnIniciar) { btnIniciar.style.display = 'inline-flex'; btnIniciar.textContent = '▶ Iniciar'; }
    if (btnPausar)  btnPausar.style.display = 'none';
    if (btnReset)   btnReset.style.display = 'none';
    btnDuracoes.forEach(b => b.disabled = false);
    if (inputPersonalizado) inputPersonalizado.disabled = false;
  }
}

function mostrarToast(msg) {
  let toast = document.getElementById('foco-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'foco-toast';
    toast.className = 'foco-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
  // Notificação nativa se permitida
  if (Notification.permission === 'granted') {
    new Notification('Vestibular+ · Modo Foco', { body: msg, icon: '/favicon.ico' });
  }
}

// ── Inicialização ─────────────────────────────────────────────────────────────
async function inicializar() {
  await iniciarAppShell({ activeId: 'foco' });

  // Pedir permissão de notificação
  if (Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }

  // Recuperar sessões consecutivas
  sessoesConsecutivas = parseInt(localStorage.getItem(LS_SESSOES_KEY) || '0', 10);

  // Zerar se for novo dia
  const ultimoDia = localStorage.getItem('vp_foco_ultimo_dia');
  if (ultimoDia !== dataHoje()) {
    sessoesConsecutivas = 0;
    try {
      localStorage.setItem(LS_SESSOES_KEY, '0');
      localStorage.setItem('vp_foco_ultimo_dia', dataHoje());
    } catch (_) {}
  }

  // Duração padrão
  definirDuracao(25);
  atualizarBotoes('parado');
  atualizarMeta();

  // Botões de duração
  DURACOES.forEach(d => {
    document.querySelector(`[data-duracao="${d.valor}"]`)?.addEventListener('click', () => {
      if (!emAndamento) definirDuracao(d.valor);
    });
  });

  // Duração personalizada
  document.getElementById('btn-custom-duracao')?.addEventListener('click', () => {
    const input = document.getElementById('foco-custom-min');
    const val = parseInt(input?.value || '0', 10);
    if (val >= 1 && val <= 240) {
      definirDuracao(val);
      document.querySelectorAll('.btn-duracao').forEach(b => b.classList.remove('active'));
    } else {
      mostrarToast('⚠️ Informe um valor entre 1 e 240 minutos.');
    }
  });

  // Botões do timer
  document.getElementById('btn-iniciar')?.addEventListener('click', () => {
    if (!emAndamento) iniciarTimer();
  });
  document.getElementById('btn-pausar')?.addEventListener('click', () => {
    if (emAndamento && !emPausa) pausarTimer();
    else if (!emAndamento && timerInterval === null) iniciarTimer(); // retomar
  });
  document.getElementById('btn-reset')?.addEventListener('click', () => {
    resetarTimer();
  });

  // Som ambiente
  document.getElementById('foco-som-toggle')?.addEventListener('change', (e) => {
    somAtivo = e.target.checked;
    if (somAtivo && emAndamento) iniciarSom();
    else pararSom();
  });

  // Matéria
  document.getElementById('foco-materia')?.addEventListener('change', (e) => {
    materiaAtual = e.target.value || null;
  });

  // Meta diária
  const metaInput = document.getElementById('foco-meta-input');
  if (metaInput) {
    metaInput.value = obterMeta();
    metaInput.addEventListener('change', () => {
      const val = parseInt(metaInput.value || '90', 10);
      if (val >= 10 && val <= 600) {
        try { localStorage.setItem(LS_META_KEY, val); } catch (_) {}
        atualizarMeta();
      }
    });
  }

  // Carregar matérias do Supabase
  supabase.auth.getSession().then(async ({ data: { session } }) => {
    if (!session) return;
    const { data: materias } = await supabase
      .from('materias')
      .select('id, nome')
      .order('nome');

    const selectMateria = document.getElementById('foco-materia');
    if (selectMateria && materias?.length) {
      materias.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m.id;
        opt.textContent = m.nome;
        selectMateria.appendChild(opt);
      });
    }
  }).catch(() => {});
}

document.addEventListener('DOMContentLoaded', inicializar);
