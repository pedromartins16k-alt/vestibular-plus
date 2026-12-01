import { iniciarNotificacoes } from './notificacoes-global.js';
import { supabase } from '../lib/supabaseClient.js';
import { exigirAutenticacao } from '../lib/authGuard.js';
import { iniciarBusca } from './busca-global.js';
import { verificarConquistas } from './conquistas.js';
import { buscarFavoritos, alternarFavorito } from './favoritos-global.js';
import {
  obterOrdemPlano,
  canAccessDifficulty,
  getPlanoMinimoParaDificuldade,
  PLAN_LIMITS,
  isUltimate
} from '../lib/permissions.js';

const grid = document.getElementById('resumo-grid');
const filtroContainer = document.getElementById('filtro-materias');
const modalOverlay = document.getElementById('modal-overlay');

let resumosCache = [];
let materiaAtiva = 'todas';
let favoritosSet = new Set();
let resumoModalAtual = null;
let nomePlanoUsuario = 'free';

function getPlanoExclusivo(resumo) {
  const dif = resumo?.nivel_dificuldade || 'facil';
  return getPlanoMinimoParaDificuldade(dif);
}

function renderIconeCadeado(tipo) {
  if (tipo === 'ultimate') {
    return `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style="display:inline-block; vertical-align:middle;">
        <path d="M7 10V7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7V10" stroke="#34d399" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="4" y="10" width="16" height="12" rx="3" fill="url(#gradUltimatePadlock)" stroke="rgba(255,255,255,0.4)" stroke-width="1"/>
        <circle cx="12" cy="15" r="1.5" fill="#34d399"/>
        <path d="M12 16.5V18.5" stroke="#34d399" stroke-width="2" stroke-linecap="round"/>
        <defs>
          <linearGradient id="gradUltimatePadlock" x1="4" y1="10" x2="20" y2="22" gradientUnits="userSpaceOnUse">
            <stop stop-color="#f472b6"/>
            <stop offset="0.5" stop-color="#c084fc"/>
            <stop offset="1" stop-color="#60a5fa"/>
          </linearGradient>
        </defs>
      </svg>
    `;
  }
  if (tipo === 'basic') {
    return `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style="display:inline-block; vertical-align:middle;">
        <path d="M7 10V7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7V10" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="4" y="10" width="16" height="12" rx="3" fill="url(#gradBasicPadlock)" stroke="rgba(56,189,248,0.5)" stroke-width="1"/>
        <circle cx="12" cy="15" r="1.5" fill="#bae6fd"/>
        <path d="M12 16.5V18.5" stroke="#bae6fd" stroke-width="2" stroke-linecap="round"/>
        <defs>
          <linearGradient id="gradBasicPadlock" x1="4" y1="10" x2="20" y2="22" gradientUnits="userSpaceOnUse">
            <stop stop-color="#0284c7"/>
            <stop offset="1" stop-color="#38bdf8"/>
          </linearGradient>
        </defs>
      </svg>
    `;
  }
  return `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style="display:inline-block; vertical-align:middle;">
      <path d="M7 10V7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7V10" stroke="#a855f7" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="4" y="10" width="16" height="12" rx="3" fill="url(#gradProPadlock)" stroke="rgba(168,85,247,0.5)" stroke-width="1"/>
      <circle cx="12" cy="15" r="1.5" fill="#e9d5ff"/>
      <path d="M12 16.5V18.5" stroke="#e9d5ff" stroke-width="2" stroke-linecap="round"/>
      <defs>
        <linearGradient id="gradProPadlock" x1="4" y1="10" x2="20" y2="22" gradientUnits="userSpaceOnUse">
          <stop stop-color="#7c3aed"/>
          <stop offset="1" stop-color="#a855f7"/>
        </linearGradient>
      </defs>
    </svg>
  `;
}

// Aplica regras de liberação centralizadas: ordemDificuldade <= ordemPlano
function marcarResumosLiberadosEBloqueados(lista, nomePlano) {
  const ordemPlano = obterOrdemPlano(nomePlano || 'free');

  return lista.map(r => {
    const nivel = r.nivel_dificuldade || 'facil';
    const liberado = canAccessDifficulty(ordemPlano, nivel);

    return {
      ...r,
      bloqueado: !liberado
    };
  });
}


async function buscarNomePlanoUsuario(userId) {
  const { data: perfil, error } = await supabase
    .from('profiles')
    .select('planos(nome)')
    .eq('id', userId)
    .single();

  if (error || !perfil?.planos?.nome) {
    return 'free';
  }
  return perfil.planos.nome;
}

async function iniciar() {
  const session = await exigirAutenticacao();
  if (!session) return;
  const userId = session.user.id;

  const [
    nomePlano,
    resMaterias,
    resResumos,
    favoritos
  ] = await Promise.all([
    buscarNomePlanoUsuario(userId),
    supabase.from('materias').select('id, nome, cor').order('ordem'),
    supabase.from('resumos').select('id, titulo, conteudo, fonte, nivel_dificuldade, materia_id, materias(nome, cor)').order('criado_em', { ascending: false }),
    buscarFavoritos('resumo'),
  ]);

  const materias = resMaterias.data || [];
  const resumos = resResumos.data || [];

  resumosCache = marcarResumosLiberadosEBloqueados(resumos, nomePlano);
  nomePlanoUsuario = nomePlano;
  favoritosSet = favoritos || new Set();

  renderFiltros(materias);
  renderResumos();

  // Abre diretamente o resumo selecionado pelo Tutor IA.
  const resumoSolicitado = new URLSearchParams(window.location.search).get('resumo');
  if (resumoSolicitado) {
    const resumo = resumosCache.find(item => String(item.id) === resumoSolicitado);
    if (resumo) handleAbrirResumo(resumo);
  }
}

function renderFiltros(materias) {
  const chipsHtml = materias.map(m => `
    <div class="chip" data-materia="${m.id}" style="--cor:${m.cor}">${m.nome}</div>
  `).join('');
  filtroContainer.innerHTML = `<div class="chip active" data-materia="todas">Todas</div>${chipsHtml}`;

  filtroContainer.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      filtroContainer.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      materiaAtiva = chip.dataset.materia;
      renderResumos();
    });
  });
}

function renderResumos() {
  const filtrados = materiaAtiva === 'todas'
    ? resumosCache
    : resumosCache.filter(r => r.materia_id === materiaAtiva);

  if (!filtrados.length) {
    grid.innerHTML = `<p class="empty-state">Nenhum resumo encontrado nessa matéria ainda. Novos conteúdos chegam em breve! 📚</p>`;
    return;
  }

  grid.innerHTML = filtrados.map((r, i) => {
    const cor = r.materias?.cor || 'var(--color-primary-500, #7c3aed)';
    const bgCor = cor.startsWith('#') ? `${cor}22` : `color-mix(in srgb, ${cor} 15%, transparent)`;
    const nomeMateria = r.materias?.nome || 'Geral';
    const previa = r.conteudo.replace(/[#*\n]/g, ' ').slice(0, 110) + '...';
    const favoritado = favoritosSet.has(r.id);
    const estaBloqueado = r.bloqueado;
    const infoPlano = getPlanoExclusivo(r);

    return `
      <div class="card resumo-card fade-up ${estaBloqueado ? 'bloqueado' : ''}" data-index="${i}">
        ${estaBloqueado 
          ? `<span class="cadeado-badge ${infoPlano.classe}">${renderIconeCadeado(infoPlano.classe)} Exclusivo ${infoPlano.nome}</span>`
          : `<button class="favorito-btn ${favoritado ? 'ativo' : ''}" data-id="${r.id}" title="Favoritar">${favoritado ? '♥' : '♡'}</button>`
        }
        <span class="resumo-tag" style="background:${bgCor}; color:${cor};">${nomeMateria}</span>
        <h3>${r.titulo}</h3>
        <p>${previa}</p>
        <div class="resumo-meta">
          <span>📊 ${traduzDificuldade(r.nivel_dificuldade)}</span>
          ${estaBloqueado 
            ? `<span style="background:${infoPlano.gradiente}; -webkit-background-clip:text; -webkit-text-fill-color:transparent; font-weight:700;">🔒 Desbloquear ${infoPlano.nome} →</span>`
            : `<span>Ler resumo →</span>`
          }
        </div>
      </div>
    `;
  }).join('');

  grid.querySelectorAll('.resumo-card').forEach(card => {
    const resumo = filtrados[card.dataset.index];
    card.addEventListener('click', () => {
      if (resumo.bloqueado) {
        const info = getPlanoExclusivo(resumo);
        mostrarModalUpgrade(
          `Este resumo ${info.desc} é exclusivo para assinantes a partir do plano ${info.nome}.`,
          info
        );
      } else {
        handleAbrirResumo(resumo);
      }
    });
  });

  grid.querySelectorAll('.favorito-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavoritoResumo(btn.dataset.id, btn);
    });
  });
}

// Checa o limite diário do plano antes de deixar o aluno ler o resumo.
async function handleAbrirResumo(resumo) {
  const ordem = obterOrdemPlano(nomePlanoUsuario);
  const limitePlano = PLAN_LIMITS[(nomePlanoUsuario || 'free').toLowerCase()]?.resumos_dia;

  // Planos com resumos ilimitados (Basic, Pro, Ultimate) nunca são bloqueados
  if (limitePlano === null || ordem >= 1) {
    supabase.rpc('verificar_e_registrar_uso', { p_tipo: 'resumo' }).then(null, () => {});
    abrirModal(resumo);
    return;
  }

  const { data: uso, error } = await supabase.rpc('verificar_e_registrar_uso', { p_tipo: 'resumo' });

  if (error) {
    console.error('[uso resumo]', error);
    abrirModal(resumo);
    return;
  }

  if (!uso.permitido) {
    const msg = uso.motivo === 'limite_diario'
      ? `Você atingiu o limite de ${uso.limite || 10} resumos por dia do seu plano atual.`
      : 'Não foi possível verificar seu acesso agora. Tenta de novo em instantes.';
    mostrarModalUpgrade(msg, { nome: 'Basic', gradiente: 'linear-gradient(135deg, #0284c7, #38bdf8)' });
    return;
  }

  abrirModal(resumo);
}

async function toggleFavoritoResumo(id, btnEl) {
  const estava = favoritosSet.has(id);
  const novoEstado = await alternarFavorito('resumo', id, estava);
  if (novoEstado) favoritosSet.add(id); else favoritosSet.delete(id);

  if (btnEl) {
    btnEl.textContent = novoEstado ? '♥' : '♡';
    btnEl.classList.toggle('ativo', novoEstado);
  }
  if (resumoModalAtual?.id === id) {
    const modalBtn = document.getElementById('modal-favorito-btn');
    modalBtn.textContent = novoEstado ? '♥' : '♡';
    modalBtn.classList.toggle('ativo', novoEstado);
  }
}

function abrirModal(resumo) {
  resumoModalAtual = resumo;
  const cor = resumo.materias?.cor || 'var(--color-primary-500, #7c3aed)';
  const bgCor = cor.startsWith('#') ? `${cor}22` : `color-mix(in srgb, ${cor} 15%, transparent)`;
  document.getElementById('modal-tag').textContent = resumo.materias?.nome || 'Geral';
  document.getElementById('modal-tag').style.background = bgCor;
  document.getElementById('modal-tag').style.color = cor;
  document.getElementById('modal-titulo').textContent = resumo.titulo;
  document.getElementById('modal-conteudo').textContent = resumo.conteudo
    .replace(/\\n/g, '\n')
    .replace(/[#*]/g, '');
  document.getElementById('modal-fonte').textContent = resumo.fonte ? `Fonte: ${resumo.fonte}` : '';

  const modalFavBtn = document.getElementById('modal-favorito-btn');
  const favoritado = favoritosSet.has(resumo.id);
  modalFavBtn.textContent = favoritado ? '♥' : '♡';
  modalFavBtn.classList.toggle('ativo', favoritado);

  modalOverlay.classList.add('open');

  registrarLeitura(resumo.materia_id);
}

async function registrarLeitura(materiaId) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  await supabase.from('sessoes_estudo').insert({
    user_id: session.user.id,
    materia_id: materiaId,
    duracao_minutos: 3,
    tipo: 'resumo',
  });
  await supabase.rpc('conceder_xp', { p_tipo: 'resumo_lido' });
  verificarConquistas(session.user.id);
}

function traduzDificuldade(nivel) {
  return { facil: 'Fácil', medio: 'Médio', dificil: 'Difícil', genio: 'Gênio' }[nivel] || '—';
}

// Modal/aviso de conversão para a página de planos
function mostrarModalUpgrade(mensagem, infoPlano = { nome: 'Basic', gradiente: 'linear-gradient(135deg, #0284c7, #38bdf8)' }) {
  let modalUpgrade = document.getElementById('modal-upgrade-alerta');
  if (!modalUpgrade) {
    modalUpgrade = document.createElement('div');
    modalUpgrade.id = 'modal-upgrade-alerta';
    modalUpgrade.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;z-index:9999;padding:20px;backdrop-filter:blur(6px);animation:fadeIn .2s ease;';
    document.body.appendChild(modalUpgrade);
  }

  const isUltimate = infoPlano.nome === 'Ultimate';
  const isBasic = infoPlano.nome === 'Basic';
  
  let iconeHtml = `<div style="font-size:3rem;margin-bottom:12px;">🔒</div>`;
  let bordaCor = 'rgba(168,85,247,.4)';

  if (isUltimate) {
    bordaCor = 'rgba(244,114,182,.5)';
    iconeHtml = `
      <div style="margin-bottom:14px;">
        <svg width="46" height="46" viewBox="0 0 24 24" fill="none" style="filter:drop-shadow(0 6px 16px rgba(244,114,182,.5));">
          <path d="M7 10V7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7V10" stroke="#34d399" stroke-width="2.5" stroke-linecap="round"/>
          <rect x="4" y="10" width="16" height="12" rx="3" fill="url(#gradPadlockModal)" stroke="rgba(255,255,255,0.5)" stroke-width="1"/>
          <circle cx="12" cy="15" r="1.5" fill="#34d399"/>
          <path d="M12 16.5V18.5" stroke="#34d399" stroke-width="2" stroke-linecap="round"/>
          <defs>
            <linearGradient id="gradPadlockModal" x1="4" y1="10" x2="20" y2="22" gradientUnits="userSpaceOnUse">
              <stop stop-color="#f472b6"/>
              <stop offset="0.5" stop-color="#c084fc"/>
              <stop offset="1" stop-color="#60a5fa"/>
            </linearGradient>
          </defs>
        </svg>
      </div>`;
  } else if (isBasic) {
    bordaCor = 'rgba(56,189,248,.5)';
    iconeHtml = `
      <div style="margin-bottom:14px;">
        <svg width="46" height="46" viewBox="0 0 24 24" fill="none" style="filter:drop-shadow(0 6px 16px rgba(56,189,248,.5));">
          <path d="M7 10V7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7V10" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>
          <rect x="4" y="10" width="16" height="12" rx="3" fill="url(#gradBasicModal)" stroke="rgba(56,189,248,0.5)" stroke-width="1"/>
          <circle cx="12" cy="15" r="1.5" fill="#bae6fd"/>
          <path d="M12 16.5V18.5" stroke="#bae6fd" stroke-width="2" stroke-linecap="round"/>
          <defs>
            <linearGradient id="gradBasicModal" x1="4" y1="10" x2="20" y2="22" gradientUnits="userSpaceOnUse">
              <stop stop-color="#0284c7"/>
              <stop offset="1" stop-color="#38bdf8"/>
            </linearGradient>
          </defs>
        </svg>
      </div>`;
  }

  modalUpgrade.innerHTML = `
    <div style="background:var(--bg-card, #13111c);border:1px solid ${bordaCor};border-radius:20px;max-width:440px;width:100%;padding:32px 24px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.6);position:relative;">
      <button id="fechar-modal-upgrade" style="position:absolute;top:16px;right:16px;background:none;border:none;color:var(--text-secondary,#a1a1aa);font-size:1.2rem;cursor:pointer;">✕</button>
      ${iconeHtml}
      <h3 style="font-size:1.35rem;font-family:'Sora',sans-serif;margin-bottom:10px;color:#fff;">
        Exclusivo Plano <span style="background:${infoPlano.gradiente};-webkit-background-clip:text;-webkit-text-fill-color:transparent;">${infoPlano.nome}</span>
      </h3>
      <p style="font-size:.92rem;color:var(--text-secondary,#a1a1aa);line-height:1.6;margin-bottom:24px;">${mensagem}</p>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <a href="./precos.html?plano=${infoPlano.nome.toLowerCase()}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:${infoPlano.gradiente};color:#fff;text-decoration:none;font-weight:700;font-size:.95rem;box-shadow:0 4px 18px rgba(0,0,0,.4);transition:transform .2s;" onmouseover="this.style.transform='scale(1.02)'" onmouseout="this.style.transform='scale(1)'">
          🚀 Desbloquear no Plano ${infoPlano.nome}
        </a>
        <button id="cancelar-upgrade" style="background:none;border:none;color:var(--text-secondary,#71717a);font-size:.85rem;cursor:pointer;padding:6px;">Continuar no plano Free</button>
      </div>
    </div>
  `;

  const fechar = () => { modalUpgrade.style.display = 'none'; };
  document.getElementById('fechar-modal-upgrade').onclick = fechar;
  document.getElementById('cancelar-upgrade').onclick = fechar;
  modalUpgrade.onclick = (e) => { if (e.target === modalUpgrade) fechar(); };

  modalUpgrade.style.display = 'flex';
}

document.getElementById('modal-close').addEventListener('click', () => {
  modalOverlay.classList.remove('open');
});
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) modalOverlay.classList.remove('open');
});
document.getElementById('modal-favorito-btn').addEventListener('click', () => {
  if (resumoModalAtual) toggleFavoritoResumo(resumoModalAtual.id, null);
});

iniciar();
iniciarBusca();
iniciarNotificacoes();
