/**
 * focoEstado.js — Persistência e Sincronização Global do Modo Foco
 *
 * Mantém o temporizador do Modo Foco ativo entre navegações de página (MPA)
 * usando timestamps de relógio (Date.now()) em localStorage, e sincroniza a
 * conclusão automática com o histórico local e a tabela `sessoes_estudo`.
 */

import { supabase } from './supabaseClient.js';

export const LS_FOCO_ESTADO_KEY  = 'vp_foco_estado';
export const LS_FOCO_META_KEY    = 'vp_foco_meta_minutos';
export const LS_FOCO_HIST_PREFIX = 'vp_foco_hist_';
export const LS_FOCO_SESSOES_KEY = 'vp_foco_sessoes_consecutivas';
export const LS_FOCO_ULTIMO_DIA  = 'vp_foco_ultimo_dia';
export const LS_FOCO_CONCLUIDA   = 'vp_foco_ultima_concluida';
export const LS_FOCO_SOM_KEY     = 'vp_foco_som_ativo';

export function dataHojeFoco() {
  return new Date().toISOString().split('T')[0];
}

export function formatarTempoFoco(seg) {
  const sClamped = Math.max(0, Math.floor(seg || 0));
  const m = Math.floor(sClamped / 60).toString().padStart(2, '0');
  const s = (sClamped % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export function lerEstadoFoco() {
  try {
    const raw = localStorage.getItem(LS_FOCO_ESTADO_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.ativo) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

export function salvarEstadoFoco(estado) {
  try {
    if (!estado || !estado.ativo) {
      localStorage.removeItem(LS_FOCO_ESTADO_KEY);
    } else {
      localStorage.setItem(LS_FOCO_ESTADO_KEY, JSON.stringify(estado));
    }
  } catch (_) {}
}

export function limparEstadoFoco() {
  try {
    localStorage.removeItem(LS_FOCO_ESTADO_KEY);
  } catch (_) {}
}

export function alternarPausaEstadoFoco(agoraMs = Date.now()) {
  const estado = lerEstadoFoco();
  if (!estado || !estado.ativo) return null;

  if (estado.pausado) {
    const seg = Math.max(1, Math.floor(estado.restanteSeg || 0));
    const proximo = {
      ...estado,
      pausado: false,
      restanteSeg: seg,
      fimMs: agoraMs + seg * 1000,
    };
    salvarEstadoFoco(proximo);
    return proximo;
  }

  const restante = calcularSegundosRestantes(estado, agoraMs);
  const proximo = {
    ...estado,
    pausado: true,
    restanteSeg: restante,
    fimMs: null,
  };
  salvarEstadoFoco(proximo);
  return proximo;
}

export function calcularSegundosRestantes(estado, agoraMs = Date.now()) {
  if (!estado || !estado.ativo) return 0;
  if (estado.pausado) return Math.max(0, Math.floor(estado.restanteSeg || 0));
  if (!estado.fimMs) return 0;
  return Math.max(0, Math.ceil((estado.fimMs - agoraMs) / 1000));
}

export function obterHistoricoFocoHoje() {
  try {
    const raw = localStorage.getItem(LS_FOCO_HIST_PREFIX + dataHojeFoco());
    return raw ? JSON.parse(raw) : [];
  } catch (_) {
    return [];
  }
}

export function salvarSessaoFocoLocal(minutos, tipo = 'foco', sessionId = null, detalhe = '') {
  const hist = obterHistoricoFocoHoje();
  if (sessionId && hist.some(h => h.sessionId === sessionId)) return;
  hist.push({
    minutos,
    tipo,
    sessionId,
    detalhe: detalhe || '',
    hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  });
  try {
    localStorage.setItem(LS_FOCO_HIST_PREFIX + dataHojeFoco(), JSON.stringify(hist));
  } catch (_) {}
}

export function obterSessoesConsecutivasHoje() {
  const hoje = dataHojeFoco();
  const ultimoDia = localStorage.getItem(LS_FOCO_ULTIMO_DIA);
  if (ultimoDia !== hoje) {
    try {
      localStorage.setItem(LS_FOCO_SESSOES_KEY, '0');
      localStorage.setItem(LS_FOCO_ULTIMO_DIA, hoje);
    } catch (_) {}
    return 0;
  }
  return parseInt(localStorage.getItem(LS_FOCO_SESSOES_KEY) || '0', 10) || 0;
}

async function registrarSessaoSupabase(minutos, materiaId) {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;
    const { error } = await supabase.from('sessoes_estudo').insert({
      user_id: session.user.id,
      materia_id: materiaId || null,
      duracao_minutos: minutos,
      tipo: 'foco',
      criado_em: new Date().toISOString(),
    });
    if (error) console.warn('[Foco] Falha ao salvar sessão:', error.message);
  } catch (err) {
    console.warn('[Foco] Erro ao registrar sessão no Supabase:', err);
  }
}

/**
 * Conclui uma sessão ou pausa que atingiu 0s de forma idempotente (evita duplicidade entre páginas/abas).
 * Retorna um resumo `{ tipo: 'foco'|'pausa', minutos, sessoesConsecutivas }` ou `null` se já processada.
 */
export function finalizarEstadoFocoSeConcluido(estado = lerEstadoFoco(), agoraMs = Date.now()) {
  if (!estado || !estado.ativo || estado.pausado) return null;
  const restante = calcularSegundosRestantes(estado, agoraMs);
  if (restante > 0) return null;

  // Guarda de idempotência síncrona antes de limpar e gravar no banco
  const ultimaConcluida = localStorage.getItem(LS_FOCO_CONCLUIDA);
  if (estado.sessionId && ultimaConcluida === estado.sessionId) {
    limparEstadoFoco();
    return null;
  }

  try {
    if (estado.sessionId) localStorage.setItem(LS_FOCO_CONCLUIDA, estado.sessionId);
  } catch (_) {}
  limparEstadoFoco();

  const minutos = Math.max(1, Math.round((estado.duracaoTotalSeg || 60) / 60));

  const detalhe = estado.topico || estado.materiaNome || '';

  if (estado.emPausa) {
    salvarSessaoFocoLocal(minutos, 'pausa', estado.sessionId, detalhe);
    return {
      tipo: 'pausa',
      minutos,
      detalhe,
      sessoesConsecutivas: obterSessoesConsecutivasHoje(),
    };
  }

  salvarSessaoFocoLocal(minutos, 'foco', estado.sessionId, detalhe);
  const isUuid = typeof estado.materiaId === 'string' && /^[0-9a-f-]{32,}$/i.test(estado.materiaId);
  registrarSessaoSupabase(minutos, isUuid ? estado.materiaId : null);

  const consecutivas = obterSessoesConsecutivasHoje() + 1;
  try {
    localStorage.setItem(LS_FOCO_SESSOES_KEY, String(consecutivas));
    localStorage.setItem(LS_FOCO_ULTIMO_DIA, dataHojeFoco());
  } catch (_) {}

  return {
    tipo: 'foco',
    minutos,
    detalhe,
    sessoesConsecutivas: consecutivas,
  };
}

export function mostrarNotificacaoFocoGlobal(msg) {
  let toast = document.getElementById('foco-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'foco-toast';
    toast.className = 'vp-foco-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 4500);

  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      new Notification('Vestibular+ · Modo Foco', { body: msg, icon: '/favicon.ico' });
    } catch (_) {}
  }
}
