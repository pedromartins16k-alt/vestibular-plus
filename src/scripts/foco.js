/**
 * foco.js — Modo Foco · Vestibular Plus
 *
 * Temporizador Pomodoro persistente entre páginas com:
 * - Continuidade real ao navegar (baseado em timestamps em focoEstado.js)
 * - Sugestões reais de "O que estudar agora" (próxima aula do curso, dificuldades e roteiros)
 * - Seletor de matéria + tópico da sessão
 * - Pausas automáticas (5 min curta, 15 min longa após 4 sessões)
 * - Histórico do dia (localStorage) + Meta diária configurável
 * - Som ambiente opcional (Web Audio API) + integração com sessoes_estudo (tipo: 'foco')
 */

import { supabase } from '../lib/supabaseClient.js';
import { iniciarAppShell } from './app-shell.js';
import {
  LS_FOCO_META_KEY,
  LS_FOCO_SOM_KEY,
  lerEstadoFoco,
  salvarEstadoFoco,
  limparEstadoFoco,
  calcularSegundosRestantes,
  formatarTempoFoco,
  obterHistoricoFocoHoje,
  obterSessoesConsecutivasHoje,
  finalizarEstadoFocoSeConcluido,
  mostrarNotificacaoFocoGlobal,
} from '../lib/focoEstado.js';
import {
  CATALOGO_CURSOS,
  carregarProgressoCursos,
  encontrarProximaAula,
} from '../data/cursos-catalogo.js';
import { lerObjetivo } from './objetivo.js';

const PAUSA_CURTA_MIN = 5;
const PAUSA_LONGA_MIN = 15;
const SESSOES_P_LONGA = 4;

const DURACOES = [
  { label: '25 min', valor: 25 },
  { label: '50 min', valor: 50 },
  { label: '90 min', valor: 90 },
];

const MATERIAS_PADRAO = [
  'Matemática',
  'Português',
  'Redação',
  'Física',
  'Química',
  'Biologia',
  'História',
  'Geografia',
  'Inglês',
  'Filosofia',
  'Sociologia',
];

// ── Estado local de UI ────────────────────────────────────────────────────────
let timerInterval   = null;
let segundosRestantes = 25 * 60;
let duracaoTotal     = 25 * 60;
let emPausa         = false;
let emAndamento     = false;
let emPausaUsuario  = false; // true quando pausado pelo usuário no meio da sessão
let sessionIdAtual  = null;
let materiaAtual    = '';    // id do banco ou 'nome:...'
let materiaNomeAtual = '';
let topicoAtual     = '';
let materiasBanco   = [];
let audioCtx        = null;
let oscillator      = null;
let somAtivo        = localStorage.getItem(LS_FOCO_SOM_KEY) === 'true';

// ── Helpers ───────────────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function gerarSessionId() {
  return `foco_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function notificarMudancaGlobal() {
  window.dispatchEvent(new CustomEvent('vp-foco-estado-changed'));
}

function totalMinutosHoje() {
  return obterHistoricoFocoHoje()
    .filter(s => s.tipo === 'foco')
    .reduce((acc, s) => acc + (s.minutos || 0), 0);
}

function obterMeta() {
  return parseInt(localStorage.getItem(LS_FOCO_META_KEY) || '90', 10) || 90;
}

// ── Som Ambiente (White Noise via Web Audio API) ───────────────────────────────
function iniciarSom() {
  try {
    if (oscillator) return;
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
    gainNode.gain.value = 0.04;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;

    source.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    source.start();
    oscillator = source;
  } catch (e) {
    console.warn('[Foco] Web Audio não disponível:', e);
  }
}

function pararSom() {
  try {
    oscillator?.stop();
  } catch (_) {}
  oscillator = null;
}

// ── Persistência de estado do cronômetro ──────────────────────────────────────
function gravarEstadoAtivo({ pausado = false, fimMs = null } = {}) {
  salvarEstadoFoco({
    ativo: true,
    pausado,
    emPausa,
    duracaoTotalSeg: duracaoTotal,
    restanteSeg: segundosRestantes,
    fimMs,
    materiaId: materiaAtual && !materiaAtual.startsWith('nome:') ? materiaAtual : null,
    materiaNome: materiaNomeAtual || '',
    topico: topicoAtual || '',
    sessionId: sessionIdAtual || gerarSessionId(),
  });
  notificarMudancaGlobal();
}

// ── UI & Display ──────────────────────────────────────────────────────────────
function atualizarStatusETopico() {
  const statusEl = document.getElementById('foco-status-label');
  if (statusEl) {
    if (emAndamento) {
      statusEl.textContent = emPausa ? '☕ Pausa em andamento' : '🎯 Foco em andamento (continua em outras páginas)';
    } else if (emPausaUsuario) {
      statusEl.textContent = emPausa ? '⏸ Pausa pausada' : '⏸ Sessão pausada';
    } else {
      statusEl.textContent = 'Pronto para começar';
    }
  }

  const topicoEl = document.getElementById('foco-topico-ativo');
  if (topicoEl) {
    const partes = [materiaNomeAtual, topicoAtual].filter(Boolean);
    if (partes.length) {
      topicoEl.textContent = `📌 ${partes.join(' · ')}`;
      topicoEl.style.display = 'inline-flex';
    } else {
      topicoEl.style.display = 'none';
    }
  }
}

function atualizarDisplay() {
  const displayEl = document.getElementById('foco-timer-display');
  if (displayEl) displayEl.textContent = formatarTempoFoco(segundosRestantes);

  const circle = document.getElementById('foco-progress-circle');
  if (circle && duracaoTotal > 0) {
    const pct = Math.min(1, Math.max(0, 1 - segundosRestantes / duracaoTotal));
    const circum = 2 * Math.PI * 90;
    circle.style.strokeDashoffset = circum * (1 - pct);
  }

  document.title = emAndamento
    ? `${emPausa ? '☕' : '🎯'} ${formatarTempoFoco(segundosRestantes)} · Modo Foco`
    : 'Modo Foco · Vestibular+';

  atualizarStatusETopico();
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
  const hist = obterHistoricoFocoHoje();
  const container = document.getElementById('foco-historico-lista');
  if (!container) return;

  if (!hist.length) {
    container.innerHTML = '<p class="foco-hist-vazio">Nenhuma sessão concluída hoje. 🌟</p>';
    return;
  }

  container.innerHTML = hist.slice().reverse().map(s => `
    <div class="foco-hist-item">
      <span class="foco-hist-icon">${s.tipo === 'foco' ? '🎯' : '☕'}</span>
      <span class="foco-hist-label">
        ${s.tipo === 'foco' ? `Sessão de ${s.minutos} min` : `Pausa de ${s.minutos} min`}
        ${s.detalhe ? ` · ${escHtml(s.detalhe)}` : ''}
      </span>
      <span class="foco-hist-hora">${escHtml(s.hora)}</span>
    </div>
  `).join('');
}

function destacarBotaoDuracao(minutos) {
  document.querySelectorAll('.btn-duracao[data-duracao]').forEach(b => {
    b.classList.toggle('active', Number(b.dataset.duracao) === minutos);
  });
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
    btnDuracoes.forEach(b => b.disabled = true);
    if (inputPersonalizado) inputPersonalizado.disabled = true;
  } else {
    if (btnIniciar) { btnIniciar.style.display = 'inline-flex'; btnIniciar.textContent = '▶ Iniciar'; }
    if (btnPausar)  btnPausar.style.display = 'none';
    if (btnReset)   btnReset.style.display = 'none';
    btnDuracoes.forEach(b => b.disabled = false);
    if (inputPersonalizado) inputPersonalizado.disabled = false;
  }
}

// ── Ciclo do Timer (sincronizado por timestamp) ───────────────────────────────
function pararIntervalo() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function tratarConclusao(resultado) {
  pararIntervalo();
  pararSom();
  emAndamento = false;
  emPausaUsuario = false;
  sessionIdAtual = null;

  if (!resultado) return;

  if (resultado.tipo === 'pausa') {
    emPausa = false;
    mostrarNotificacaoFocoGlobal('🎯 Pausa encerrada! Hora de focar!');
    definirDuracao(25, true);
    atualizarBotoes('parado');
    return;
  }

  emPausa = false;
  mostrarNotificacaoFocoGlobal(`✅ Sessão de ${resultado.minutos} min concluída! Excelente foco!`);

  if (resultado.sessoesConsecutivas % SESSOES_P_LONGA === 0) {
    sugerirPausa(PAUSA_LONGA_MIN, 'longa');
  } else {
    sugerirPausa(PAUSA_CURTA_MIN, 'curta');
  }

  segundosRestantes = duracaoTotal;
  atualizarBotoes('parado');
  atualizarDisplay();
  notificarMudancaGlobal();
}

function iniciarTickPorEstado() {
  pararIntervalo();
  timerInterval = setInterval(() => {
    const estado = lerEstadoFoco();
    if (!estado || !estado.ativo || estado.pausado) {
      pararIntervalo();
      return;
    }

    const restante = calcularSegundosRestantes(estado);
    segundosRestantes = restante;
    atualizarDisplay();

    if (restante <= 0) {
      const resultado = finalizarEstadoFocoSeConcluido(estado);
      tratarConclusao(resultado);
    }
  }, 500);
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
  emPausaUsuario = false;
  sessionIdAtual = gerarSessionId();

  gravarEstadoAtivo({ pausado: false, fimMs: Date.now() + segundosRestantes * 1000 });
  atualizarBotoes('rodando');
  atualizarDisplay();
  iniciarTickPorEstado();
}

function iniciarTimer() {
  if (emAndamento) return;

  if (!emPausaUsuario) {
    sessionIdAtual = gerarSessionId();
    emPausa = false;
  }

  emAndamento = true;
  emPausaUsuario = false;

  gravarEstadoAtivo({ pausado: false, fimMs: Date.now() + segundosRestantes * 1000 });
  atualizarBotoes('rodando');
  atualizarDisplay();
  iniciarTickPorEstado();
  if (somAtivo && !emPausa) iniciarSom();
}

function pausarTimer() {
  const estado = lerEstadoFoco();
  if (estado && !estado.pausado) {
    segundosRestantes = calcularSegundosRestantes(estado);
  }
  pararIntervalo();
  pararSom();
  emAndamento = false;
  emPausaUsuario = true;

  gravarEstadoAtivo({ pausado: true, fimMs: null });
  atualizarBotoes('pausado');
  atualizarDisplay();
}

function resetarTimer() {
  pararIntervalo();
  pararSom();
  limparEstadoFoco();
  notificarMudancaGlobal();

  emAndamento = false;
  emPausa = false;
  emPausaUsuario = false;
  sessionIdAtual = null;
  segundosRestantes = duracaoTotal;

  atualizarBotoes('parado');
  atualizarDisplay();
}

function definirDuracao(minutos, forcar = false) {
  if ((emAndamento || emPausaUsuario) && !forcar) return;
  duracaoTotal = minutos * 60;
  segundosRestantes = duracaoTotal;
  destacarBotaoDuracao(minutos);
  atualizarDisplay();
}

function restaurarEstadoPersistido() {
  const estado = lerEstadoFoco();
  if (!estado) {
    definirDuracao(25, true);
    atualizarBotoes('parado');
    return;
  }

  // Se já encerrou enquanto o aluno estava em outra página, finaliza imediatamente
  const resultadoPendente = finalizarEstadoFocoSeConcluido(estado);
  if (resultadoPendente) {
    duracaoTotal = estado.duracaoTotalSeg || 25 * 60;
    materiaNomeAtual = estado.materiaNome || '';
    topicoAtual = estado.topico || '';
    tratarConclusao(resultadoPendente);
    return;
  }

  duracaoTotal = estado.duracaoTotalSeg || 25 * 60;
  emPausa = Boolean(estado.emPausa);
  sessionIdAtual = estado.sessionId || gerarSessionId();
  materiaAtual = estado.materiaId || (estado.materiaNome ? `nome:${estado.materiaNome}` : '');
  materiaNomeAtual = estado.materiaNome || '';
  topicoAtual = estado.topico || '';

  const topicoInput = document.getElementById('foco-topico');
  if (topicoInput && topicoAtual) topicoInput.value = topicoAtual;

  const minutosTotais = Math.round(duracaoTotal / 60);
  if ([25, 50, 90].includes(minutosTotais)) {
    destacarBotaoDuracao(minutosTotais);
  } else {
    destacarBotaoDuracao(-1);
    const customInput = document.getElementById('foco-custom-min');
    if (customInput) customInput.value = String(minutosTotais);
  }

  segundosRestantes = calcularSegundosRestantes(estado);

  if (estado.pausado) {
    emAndamento = false;
    emPausaUsuario = true;
    atualizarBotoes('pausado');
  } else {
    emAndamento = true;
    emPausaUsuario = false;
    atualizarBotoes('rodando');
    iniciarTickPorEstado();
  }

  atualizarDisplay();
}

// ── Matérias & "O que estudar agora" ──────────────────────────────────────────
function preencherSelectMaterias(materiasDb) {
  materiasBanco = materiasDb || [];
  const select = document.getElementById('foco-materia');
  if (!select) return;

  select.innerHTML = '<option value="">Sem matéria específica</option>';
  const nomesAdicionados = new Set();

  materiasBanco.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.nome;
    opt.dataset.nome = m.nome;
    select.appendChild(opt);
    nomesAdicionados.add(m.nome.toLowerCase());
  });

  MATERIAS_PADRAO.forEach(nome => {
    if (!nomesAdicionados.has(nome.toLowerCase())) {
      const opt = document.createElement('option');
      opt.value = `nome:${nome}`;
      opt.textContent = nome;
      opt.dataset.nome = nome;
      select.appendChild(opt);
    }
  });

  // Restaurar seleção atual se houver
  if (materiaAtual) {
    select.value = materiaAtual;
  } else if (materiaNomeAtual) {
    selecionarMateriaPorNome(materiaNomeAtual);
  }
}

function selecionarMateriaPorNome(nome) {
  const select = document.getElementById('foco-materia');
  if (!select || !nome) return;
  const alvo = nome.toLowerCase().trim();
  const opcoes = Array.from(select.options);
  const encontrada = opcoes.find(o => o.textContent.toLowerCase().trim() === alvo)
    || opcoes.find(o => o.textContent.toLowerCase().includes(alvo));
  if (encontrada) {
    select.value = encontrada.value;
    materiaAtual = encontrada.value;
    materiaNomeAtual = encontrada.textContent;
  } else {
    materiaAtual = `nome:${nome}`;
    materiaNomeAtual = nome;
  }
}

function aplicarSugestaoFoco({ materia, topico, minutos }) {
  if (emAndamento || emPausaUsuario) {
    mostrarNotificacaoFocoGlobal('⚠️ Pause ou resete o timer atual para iniciar outro foco.');
    return;
  }
  if (materia) selecionarMateriaPorNome(materia);
  topicoAtual = topico || '';
  const topicoInput = document.getElementById('foco-topico');
  if (topicoInput) topicoInput.value = topicoAtual;

  if (minutos) {
    definirDuracao(minutos, true);
    if (![25, 50, 90].includes(minutos)) {
      const customInput = document.getElementById('foco-custom-min');
      if (customInput) customInput.value = String(minutos);
    }
  }
  atualizarStatusETopico();
  mostrarNotificacaoFocoGlobal(`🎯 Pronto: ${topico || materia} (${minutos} min). Clique em ▶ Iniciar!`);
}

async function carregarSugestoesEstudo(session) {
  const listaEl = document.getElementById('foco-sugestoes-lista');
  if (!listaEl) return;

  const sugestoes = [];

  // 1. Próxima aula do curso compatível com o objetivo do aluno
  try {
    const objetivo = await lerObjetivo();
    const progressoCursos = carregarProgressoCursos();
    const vestAlvo = (objetivo?.vestibular || '').toLowerCase();

    const cursoOrdenado = [...CATALOGO_CURSOS].sort((a, b) => {
      const aMatch = vestAlvo && (a.vestibularId?.toLowerCase().includes(vestAlvo) || a.titulo.toLowerCase().includes(vestAlvo)) ? 1 : 0;
      const bMatch = vestAlvo && (b.vestibularId?.toLowerCase().includes(vestAlvo) || b.titulo.toLowerCase().includes(vestAlvo)) ? 1 : 0;
      const aIni = progressoCursos[a.id]?.aulas ? Object.keys(progressoCursos[a.id].aulas).length : 0;
      const bIni = progressoCursos[b.id]?.aulas ? Object.keys(progressoCursos[b.id].aulas).length : 0;
      return (bMatch - aMatch) || (bIni - aIni);
    });

    for (const curso of cursoOrdenado) {
      const prox = encontrarProximaAula(curso, progressoCursos[curso.id]?.aulas || {});
      if (prox?.aula) {
        const mod = curso.modulos[prox.moduloIdx];
        sugestoes.push({
          tag: `🎓 Próxima aula · ${curso.vestibular || 'Curso'}`,
          titulo: prox.aula.titulo,
          desc: `${curso.titulo} · ${prox.moduloTitulo}`,
          materia: mod?.materia || '',
          topico: prox.aula.titulo,
          minutos: 50,
          href: `./cursos.html?curso=${encodeURIComponent(curso.id)}`,
          hrefLabel: 'Ir à aula',
        });
        break;
      }
    }
  } catch (_) {}

  // 2. Matéria que precisa de reforço (dados reais de sessoes_estudo)
  if (session?.user) {
    try {
      const { data: sessoes } = await supabase
        .from('sessoes_estudo')
        .select('materia_id, acertou')
        .eq('user_id', session.user.id)
        .not('materia_id', 'is', null)
        .order('criado_em', { ascending: false })
        .limit(80);

      const mapa = {};
      (sessoes || []).forEach(s => {
        if (!s.materia_id || typeof s.acertou !== 'boolean') return;
        if (!mapa[s.materia_id]) mapa[s.materia_id] = { acertos: 0, total: 0 };
        mapa[s.materia_id].total++;
        if (s.acertou) mapa[s.materia_id].acertos++;
      });

      const pior = Object.entries(mapa)
        .filter(([, v]) => v.total >= 3)
        .map(([id, v]) => ({ id, taxa: Math.round((v.acertos / v.total) * 100), total: v.total }))
        .sort((a, b) => a.taxa - b.taxa)[0];

      if (pior && pior.taxa < 70) {
        const mat = materiasBanco.find(m => m.id === pior.id);
        if (mat) {
          sugestoes.push({
            tag: `⚡ Reforço recomendado (${pior.taxa}% de acerto)`,
            titulo: `Treinar questões de ${mat.nome}`,
            desc: `Baseado nas suas últimas ${pior.total} questões registradas.`,
            materia: mat.nome,
            topico: `Reforço em ${mat.nome}`,
            minutos: 25,
            href: `./questoes.html`,
            hrefLabel: 'Abrir questões',
          });
        }
      }
    } catch (_) {}
  }

  // 3. Roteiros práticos sempre disponíveis
  sugestoes.push(
    {
      tag: '✅ Prática ativa · 25 min',
      titulo: 'Bloco rápido de Questões de Vestibular',
      desc: 'Resolva de 10 a 15 questões cronometradas com correção imediata.',
      materia: '',
      topico: 'Bloco de questões cronometrado',
      minutos: 25,
      href: './questoes.html',
      hrefLabel: 'Ir para Questões',
    },
    {
      tag: '🧠 Revisão Espaçada · 25 min',
      titulo: 'Revisar Flashcards pendentes',
      desc: 'Fixe fórmulas, datas e conceitos-chave na memória de longo prazo.',
      materia: '',
      topico: 'Revisão com Flashcards',
      minutos: 25,
      href: './flashcards.html',
      hrefLabel: 'Ir para Flashcards',
    },
    {
      tag: '✍️ Treino completo · 90 min',
      titulo: 'Redação cronometrada estilo vestibular',
      desc: 'Planeje, rascunhe e envie sua redação para correção por competências.',
      materia: 'Redação',
      topico: 'Redação cronometrada completa',
      minutos: 90,
      href: './redacao.html',
      hrefLabel: 'Abrir Redação',
    }
  );

  listaEl.innerHTML = sugestoes.map((s, idx) => `
    <div class="foco-sug-item">
      <div class="foco-sug-info">
        <span class="foco-sug-tag">${escHtml(s.tag)}</span>
        <p class="foco-sug-titulo">${escHtml(s.titulo)}</p>
        <p class="foco-sug-desc">${escHtml(s.desc)}</p>
      </div>
      <div class="foco-sug-acoes">
        <button type="button" class="foco-sug-btn primario" data-sug-idx="${idx}">🎯 Focar (${s.minutos}m)</button>
        <a href="${escHtml(s.href)}" class="foco-sug-btn">${escHtml(s.hrefLabel)} →</a>
      </div>
    </div>
  `).join('');

  listaEl.querySelectorAll('[data-sug-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      const s = sugestoes[Number(btn.dataset.sugIdx)];
      if (s) aplicarSugestaoFoco(s);
    });
  });
}

// ── Inicialização ─────────────────────────────────────────────────────────────
async function inicializar() {
  await iniciarAppShell({ activeId: 'foco' });

  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }

  obterSessoesConsecutivasHoje();

  // Popula imediatamente as matérias padrão antes mesmo da query do banco
  preencherSelectMaterias([]);

  // Restaura estado salvo (ou inicia em 25 min)
  restaurarEstadoPersistido();
  atualizarMeta();

  // Botões de duração
  DURACOES.forEach(d => {
    document.querySelector(`[data-duracao="${d.valor}"]`)?.addEventListener('click', () => {
      definirDuracao(d.valor);
    });
  });

  // Duração personalizada
  document.getElementById('btn-custom-duracao')?.addEventListener('click', () => {
    const input = document.getElementById('foco-custom-min');
    const val = parseInt(input?.value || '0', 10);
    if (val >= 1 && val <= 240) {
      definirDuracao(val);
      destacarBotaoDuracao(-1);
    } else {
      mostrarNotificacaoFocoGlobal('⚠️ Informe um valor entre 1 e 240 minutos.');
    }
  });

  // Controles do timer
  document.getElementById('btn-iniciar')?.addEventListener('click', iniciarTimer);
  document.getElementById('btn-pausar')?.addEventListener('click', pausarTimer);
  document.getElementById('btn-reset')?.addEventListener('click', resetarTimer);

  // Som ambiente
  const somToggle = document.getElementById('foco-som-toggle');
  if (somToggle) {
    somToggle.checked = somAtivo;
    somToggle.addEventListener('change', (e) => {
      somAtivo = e.target.checked;
      try { localStorage.setItem(LS_FOCO_SOM_KEY, somAtivo ? 'true' : 'false'); } catch (_) {}
      if (somAtivo && emAndamento && !emPausa) iniciarSom();
      else pararSom();
    });
  }

  // Matéria & Tópico
  document.getElementById('foco-materia')?.addEventListener('change', (e) => {
    const opt = e.target.selectedOptions?.[0];
    materiaAtual = e.target.value || '';
    materiaNomeAtual = e.target.value ? (opt?.dataset?.nome || opt?.textContent || '') : '';
    atualizarStatusETopico();
    const estado = lerEstadoFoco();
    if (estado?.ativo) {
      gravarEstadoAtivo({ pausado: Boolean(estado.pausado), fimMs: estado.fimMs || null });
    }
  });

  document.getElementById('foco-topico')?.addEventListener('input', (e) => {
    topicoAtual = e.target.value.trim();
    atualizarStatusETopico();
    const estado = lerEstadoFoco();
    if (estado?.ativo) {
      gravarEstadoAtivo({ pausado: Boolean(estado.pausado), fimMs: estado.fimMs || null });
    }
  });

  // Meta diária
  const metaInput = document.getElementById('foco-meta-input');
  if (metaInput) {
    metaInput.value = obterMeta();
    metaInput.addEventListener('change', () => {
      const val = parseInt(metaInput.value || '90', 10);
      if (val >= 10 && val <= 600) {
        try { localStorage.setItem(LS_FOCO_META_KEY, String(val)); } catch (_) {}
        atualizarMeta();
      }
    });
  }

  // Sincronia entre abas e com o botão da topbar
  window.addEventListener('storage', (e) => {
    if (e.key && e.key.includes('vp_foco')) {
      restaurarEstadoPersistido();
      atualizarMeta();
    }
  });
  window.addEventListener('vp-foco-estado-changed', (e) => {
    if (e.detail?.origem === 'topbar') {
      restaurarEstadoPersistido();
      if (emAndamento && !emPausa && somAtivo) iniciarSom();
      else pararSom();
    }
  });

  // Carrega matérias reais e sugestões inteligentes
  let session = null;
  try {
    const res = await supabase.auth.getSession();
    session = res?.data?.session || null;
    if (session) {
      const { data: materias } = await supabase
        .from('materias')
        .select('id, nome')
        .order('nome');
      if (materias?.length) preencherSelectMaterias(materias);
    }
  } catch (_) {}

  await carregarSugestoesEstudo(session);
}

document.addEventListener('DOMContentLoaded', inicializar);
