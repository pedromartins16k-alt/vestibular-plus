/**
 * cursos.js — Área Meus Cursos (Vestibular+)
 * Catálogo completo por banca/instituição, Minha Lista, Favoritos,
 * Sala de Aula com subtópicos, resumos, exercício interativo e tempo de estudo.
 */
import {
  CATALOGO_CURSOS,
  carregarProgressoCursos,
  salvarProgressoCursos,
  calcularEstatisticasCurso,
  encontrarProximaAula,
  obterExercicioAula,
  sincronizarCursosNuvem,
  carregarCursosNuvem,
  registrarConclusaoAulaSupabase,
} from '../data/cursos-catalogo.js';
import { lerObjetivo } from './objetivo.js';

let cursoAbertoId = null;
let moduloAtivoIdx = 0;
let aulaAtivaIdx = 0;
let modulosAbertos = new Set([0]);
let timerSegundosSessao = null;

function escaparHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function garantirRegistroCurso(progresso, cursoId) {
  if (!progresso[cursoId] || typeof progresso[cursoId] !== 'object') {
    progresso[cursoId] = {};
  }
  if (!progresso[cursoId].aulas) progresso[cursoId].aulas = {};
  return progresso[cursoId];
}

function persistirProgresso(p) {
  salvarProgressoCursos(p);
  sincronizarCursosNuvem(p);
}

function registrarAcessoAula(cursoId, mi, ai) {
  const p = carregarProgressoCursos();
  const cp = garantirRegistroCurso(p, cursoId);
  cp.ultimaAula = { moduloIdx: Number(mi), aulaIdx: Number(ai) };
  cp.ultimoAcesso = Date.now();
  cp.naLista = true;
  p.__ultimoCursoId = cursoId;
  persistirProgresso(p);
}

function adicionarMinutosCurso(cursoId, minutos) {
  const p = carregarProgressoCursos();
  const cp = garantirRegistroCurso(p, cursoId);
  cp.tempoMinutos = Math.max(0, Number(cp.tempoMinutos || 0) + Number(minutos));
  cp.ultimoAcesso = Date.now();
  persistirProgresso(p);
}

function alternarAulaConcluida(cursoId, mi, ai) {
  const p = carregarProgressoCursos();
  const cp = garantirRegistroCurso(p, cursoId);
  const key = `${mi}_${ai}`;
  let concluiuAgora = false;
  if (cp.aulas[key]) {
    delete cp.aulas[key];
  } else {
    cp.aulas[key] = true;
    cp.naLista = true;
    concluiuAgora = true;
  }
  cp.ultimaAula = { moduloIdx: Number(mi), aulaIdx: Number(ai) };
  cp.ultimoAcesso = Date.now();
  p.__ultimoCursoId = cursoId;
  persistirProgresso(p);

  if (concluiuAgora) {
    const curso = CATALOGO_CURSOS.find(c => c.id === cursoId);
    const aula = curso?.modulos[Number(mi)]?.aulas[Number(ai)];
    registrarConclusaoAulaSupabase(aula?.duracaoMin || 15);
  }
}

function alternarFavoritoCurso(cursoId) {
  const p = carregarProgressoCursos();
  const cp = garantirRegistroCurso(p, cursoId);
  cp.favorito = !cp.favorito;
  persistirProgresso(p);
}

function alternarMinhaListaCurso(cursoId) {
  const p = carregarProgressoCursos();
  const cp = garantirRegistroCurso(p, cursoId);
  cp.naLista = !Boolean(cp.naLista);
  persistirProgresso(p);
}

function formatarTempo(min) {
  const total = Math.max(0, Math.round(min || 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h > 0) return `${h}h ${m}min`;
  return `${m} min`;
}

function getExercicioAula(curso, modulo, aula) {
  return obterExercicioAula(curso, aula);
}

function linkPraticaMateria(materia) {
  const m = (materia || '').toLowerCase();
  if (m.includes('redaç')) return { href: './redacao.html', label: '✍️ Praticar Redação' };
  if (m.includes('estratégia') || m.includes('simulado')) return { href: './simulados.html', label: '⏱️ Ir para Simulados' };
  return { href: './questoes.html', label: `✅ Resolver Questões de ${materia}` };
}

function renderCursoCard(curso, progressoObj) {
  const stats = calcularEstatisticasCurso(curso, progressoObj);
  const labelBotao = stats.concluido
    ? '🏅 Revisar'
    : stats.iniciado
      ? '▶ Continuar'
      : '🚀 Iniciar';

  return `
    <div class="curso-card" data-curso-id="${curso.id}" role="button" tabindex="0" aria-label="Abrir curso ${escaparHtml(curso.titulo)}">
      <button type="button" class="curso-fav-btn" data-fav-id="${curso.id}" title="${stats.favorito ? 'Remover dos favoritos' : 'Favoritar curso'}" aria-label="Favoritar curso">
        ${stats.favorito ? '⭐' : '☆'}
      </button>
      <div class="curso-card-banner" style="background:linear-gradient(135deg, ${curso.cor}24, ${curso.cor}48);">
        <span>${curso.emoji}</span>
        <div class="curso-card-badges" style="padding-right:34px;">
          <span class="curso-badge">${escaparHtml(curso.categoria)}</span>
        </div>
      </div>
      <div class="curso-card-body">
        <div class="curso-card-vestibular">${escaparHtml(curso.vestibular)} · ${escaparHtml(curso.instituicao)}</div>
        <div class="curso-card-titulo">${escaparHtml(curso.titulo)}</div>
        <div class="curso-card-desc">${escaparHtml(curso.descricao)}</div>
        <div class="curso-card-meta">
          <span>📚 ${curso.modulos.length} módulos · ${stats.totalAulas} aulas</span>
          <span>⏱️ ${stats.tempoMinutos > 0 ? formatarTempo(stats.tempoMinutos) + ' estudados' : curso.horasEstimadas + 'h estimadas'}</span>
        </div>
        <div class="curso-card-footer">
          <div class="curso-card-progress-wrap">
            <div class="curso-card-progress-label">
              ${stats.iniciado
                ? `${stats.pct}% concluído · ${stats.concluidas}/${stats.totalAulas} aulas`
                : `${escaparHtml(curso.nivel)}`}
            </div>
            <div class="curso-card-progress-bar">
              <div class="curso-card-progress-fill" style="width:${stats.pct}%;background:${curso.cor};"></div>
            </div>
          </div>
          <button type="button" class="btn btn-primary curso-card-btn">${labelBotao}</button>
        </div>
      </div>
    </div>
  `;
}

function renderBannerContinuar(progressoObj) {
  const sec = document.getElementById('sec-continuar');
  if (!sec) return;

  const ultimoId = progressoObj.__ultimoCursoId;
  let cursoAlvo = CATALOGO_CURSOS.find(c => c.id === ultimoId);
  if (!cursoAlvo) {
    const ordenados = CATALOGO_CURSOS
      .map(c => ({ curso: c, stats: calcularEstatisticasCurso(c, progressoObj) }))
      .filter(x => x.stats.iniciado)
      .sort((a, b) => b.stats.ultimoAcesso - a.stats.ultimoAcesso);
    cursoAlvo = ordenados[0]?.curso || null;
  }

  if (!cursoAlvo) {
    sec.style.display = 'none';
    return;
  }

  const stats = calcularEstatisticasCurso(cursoAlvo, progressoObj);
  const prox = stats.proximaAula;
  const refAula = stats.ultimaAula || (prox ? { moduloIdx: prox.moduloIdx, aulaIdx: prox.aulaIdx } : { moduloIdx: 0, aulaIdx: 0 });
  const aulaAtual = cursoAlvo.modulos[refAula.moduloIdx]?.aulas[refAula.aulaIdx] || cursoAlvo.modulos[0].aulas[0];

  sec.style.display = '';
  sec.innerHTML = `
    <div class="continuar-hero">
      <div style="display:flex;align-items:center;gap:14px;min-width:240px;flex:1;">
        <div style="font-size:2.4rem;width:58px;height:58px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:${cursoAlvo.cor}26;">${cursoAlvo.emoji}</div>
        <div>
          <div style="font-size:0.72rem;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:var(--color-primary-400);">▶ Continuar de onde parou</div>
          <div style="font-size:1.05rem;font-weight:800;margin:2px 0;">${escaparHtml(cursoAlvo.titulo)}</div>
          <div style="font-size:0.82rem;color:var(--text-secondary);">
            Aula atual: <strong>${escaparHtml(aulaAtual.titulo)}</strong> · ${stats.pct}% (${stats.concluidas}/${stats.totalAulas}) · ${formatarTempo(stats.tempoMinutos)} estudados
          </div>
        </div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button type="button" class="btn btn-primary" id="btn-hero-continuar" data-curso="${cursoAlvo.id}" data-mod="${refAula.moduloIdx}" data-aula="${refAula.aulaIdx}">
          ▶ Retomar Aula
        </button>
        ${prox ? `<button type="button" class="btn btn-ghost" id="btn-hero-proxima" data-curso="${cursoAlvo.id}" data-mod="${prox.moduloIdx}" data-aula="${prox.aulaIdx}">⏭ Próxima Pendente</button>` : ''}
      </div>
    </div>
  `;

  document.getElementById('btn-hero-continuar')?.addEventListener('click', (e) => {
    const b = e.currentTarget;
    abrirModalCurso(b.dataset.curso, Number(b.dataset.mod), Number(b.dataset.aula));
  });
  document.getElementById('btn-hero-proxima')?.addEventListener('click', (e) => {
    const b = e.currentTarget;
    abrirModalCurso(b.dataset.curso, Number(b.dataset.mod), Number(b.dataset.aula));
  });
}

function iniciarTimerSessao(cursoId) {
  if (timerSegundosSessao) clearInterval(timerSegundosSessao);
  timerSegundosSessao = setInterval(() => {
    if (document.getElementById('modal-curso-overlay')?.style.display === 'none') return;
    adicionarMinutosCurso(cursoId, 1);
    const elTempo = document.getElementById('modal-tempo-estudado');
    if (elTempo) {
      const p = carregarProgressoCursos();
      elTempo.textContent = formatarTempo(p[cursoId]?.tempoMinutos || 0);
    }
  }, 60000);
}

function pararTimerSessao() {
  if (timerSegundosSessao) {
    clearInterval(timerSegundosSessao);
    timerSegundosSessao = null;
  }
}

function abrirModalCurso(cursoId, miOverride = null, aiOverride = null) {
  const curso = CATALOGO_CURSOS.find(c => c.id === cursoId);
  if (!curso) return;

  cursoAbertoId = cursoId;
  const progresso = carregarProgressoCursos();
  const stats = calcularEstatisticasCurso(curso, progresso);

  if (miOverride !== null && aiOverride !== null) {
    moduloAtivoIdx = miOverride;
    aulaAtivaIdx = aiOverride;
  } else if (stats.proximaAula) {
    moduloAtivoIdx = stats.proximaAula.moduloIdx;
    aulaAtivaIdx = stats.proximaAula.aulaIdx;
  } else if (stats.ultimaAula) {
    moduloAtivoIdx = stats.ultimaAula.moduloIdx;
    aulaAtivaIdx = stats.ultimaAula.aulaIdx;
  } else {
    moduloAtivoIdx = 0;
    aulaAtivaIdx = 0;
  }

  if (!curso.modulos[moduloAtivoIdx]?.aulas[aulaAtivaIdx]) {
    moduloAtivoIdx = 0;
    aulaAtivaIdx = 0;
  }
  modulosAbertos.add(moduloAtivoIdx);
  registrarAcessoAula(cursoId, moduloAtivoIdx, aulaAtivaIdx);

  renderModalCurso();
  document.getElementById('modal-curso-overlay').style.display = 'flex';
  iniciarTimerSessao(cursoId);
  renderizarPagina();
}

function renderModalCurso() {
  const curso = CATALOGO_CURSOS.find(c => c.id === cursoAbertoId);
  if (!curso) return;

  const progresso = carregarProgressoCursos();
  const cp = progresso[curso.id] || {};
  const aulasMap = cp.aulas || {};
  const stats = calcularEstatisticasCurso(curso, progresso);

  document.getElementById('modal-curso-titulo').textContent = `${curso.emoji} ${curso.titulo}`;
  document.getElementById('modal-curso-sub').textContent = `${curso.vestibular} · ${curso.instituicao} · ${curso.categoria} · ${curso.nivel}`;

  const btnLista = document.getElementById('modal-btn-lista');
  if (btnLista) {
    btnLista.textContent = stats.naMinhaLista ? '📌 Na Minha Lista (Remover)' : '➕ Adicionar à Minha Lista';
  }
  const btnFav = document.getElementById('modal-btn-favorito');
  if (btnFav) {
    btnFav.textContent = stats.favorito ? '⭐ Favoritado' : '☆ Favoritar';
  }

  const modAtual = curso.modulos[moduloAtivoIdx] || curso.modulos[0];
  const aulaAtual = modAtual.aulas[aulaAtivaIdx] || modAtual.aulas[0];
  const aulaConcluida = !!aulasMap[`${moduloAtivoIdx}_${aulaAtivaIdx}`];
  const exercicio = getExercicioAula(curso, modAtual, aulaAtual);
  const linkPratica = linkPraticaMateria(aulaAtual.materia);
  const proxAula = encontrarProximaAula(curso, aulasMap);
  const ehUltimaAula = moduloAtivoIdx >= curso.modulos.length - 1 && aulaAtivaIdx >= modAtual.aulas.length - 1;

  document.getElementById('modal-curso-body').innerHTML = `
    <div class="vp-modal-grid" style="width:100%;">
      <div class="vp-modal-sidebar">
        <div style="background:var(--bg-surface);border:1px solid var(--border-color);border-radius:var(--radius-md);padding:12px 14px;margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span style="font-weight:700;font-size:0.84rem;">Progresso do Curso</span>
            <span style="font-weight:800;font-size:1rem;color:var(--color-primary-400);">${stats.pct}%</span>
          </div>
          <div style="height:7px;background:var(--border-color);border-radius:var(--radius-full);overflow:hidden;">
            <div style="height:100%;width:${stats.pct}%;background:${curso.cor};border-radius:var(--radius-full);transition:width .35s;"></div>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:0.74rem;color:var(--text-secondary);">
            <span>✅ ${stats.concluidas} concluídas · ⬜ ${stats.pendentes} pendentes</span>
            <span>⏱️ <strong id="modal-tempo-estudado">${formatarTempo(stats.tempoMinutos)}</strong></span>
          </div>
          ${proxAula ? `
            <button type="button" id="btn-ir-proxima-rec" class="btn btn-primary" style="width:100%;margin-top:10px;font-size:0.78rem;padding:7px 12px;">
              🎯 Ir para próxima recomendada
            </button>
          ` : `
            <div style="margin-top:10px;font-size:0.78rem;color:var(--color-success);font-weight:700;">🏆 Todas as aulas deste curso concluídas!</div>
          `}
        </div>

        <div style="font-weight:800;font-size:0.75rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-secondary);margin-bottom:8px;">🗂️ Módulos e Aulas</div>
        <div id="modulos-lista">
          ${curso.modulos.map((mod, mi) => {
            const qtdFeitas = mod.aulas.filter((_, ai) => aulasMap[`${mi}_${ai}`]).length;
            const todas = qtdFeitas === mod.aulas.length;
            const aberto = modulosAbertos.has(mi);
            return `
              <div class="modulo-item">
                <div class="modulo-header" data-modulo="${mi}">
                  <span style="font-size:0.82rem;font-weight:700;">${todas ? '✅' : '📂'} ${escaparHtml(mod.titulo)}</span>
                  <span style="font-size:0.72rem;color:var(--text-secondary);white-space:nowrap;">${qtdFeitas}/${mod.aulas.length} ${aberto ? '▴' : '▾'}</span>
                </div>
                <div class="modulo-aulas ${aberto ? 'open' : ''}" id="modulo-aulas-${mi}">
                  ${mod.aulas.map((aula, ai) => {
                    const done = !!aulasMap[`${mi}_${ai}`];
                    const isAtiva = mi === moduloAtivoIdx && ai === aulaAtivaIdx;
                    return `
                      <div class="aula-item ${isAtiva ? 'ativa' : ''}" data-modulo="${mi}" data-aula="${ai}">
                        <div class="aula-item-left">
                          <span class="aula-status" data-toggle-aula="${mi}_${ai}" title="Marcar/desmarcar como concluída">${done ? '✅' : '⬜'}</span>
                          <span style="overflow:hidden;text-overflow:ellipsis;">${escaparHtml(aula.titulo)}</span>
                        </div>
                        <span style="font-size:0.7rem;color:var(--text-secondary);flex-shrink:0;">${aula.duracaoMin}m</span>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="vp-modal-stage">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <div style="font-size:0.74rem;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:var(--color-primary-400);">
              ${escaparHtml(modAtual.titulo)} · ${escaparHtml(aulaAtual.materia)} · ${aulaAtual.duracaoMin} min
            </div>
            <h3 style="font-size:1.25rem;font-weight:800;margin:4px 0 0;">${escaparHtml(aulaAtual.titulo)}</h3>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="btn-add-tempo" class="btn btn-ghost" style="font-size:0.78rem;padding:7px 12px;" title="Registrar 15 minutos extras de estudo">⏱️ +15 min</button>
            <button type="button" id="btn-concluir-aula" class="btn ${aulaConcluida ? 'btn-ghost' : 'btn-primary'}" style="font-size:0.8rem;padding:7px 14px;">
              ${aulaConcluida ? '✅ Aula Concluída' : '✓ Concluir Aula'}
            </button>
          </div>
        </div>

        <div style="background:var(--bg-elevated);border:1px solid var(--border-color);border-radius:var(--radius-md);padding:14px 16px;margin-bottom:14px;">
          <div style="font-size:0.78rem;font-weight:800;text-transform:uppercase;color:var(--text-secondary);margin-bottom:8px;">📌 Subtópicos da Aula</div>
          <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px;font-size:0.86rem;">
            ${(aulaAtual.subtopicos || []).map(sub => `<li>${escaparHtml(sub)}</li>`).join('')}
          </ul>
        </div>

        <div style="background:var(--bg-elevated);border:1px solid var(--border-color);border-radius:var(--radius-md);padding:14px 16px;margin-bottom:14px;">
          <div style="font-size:0.78rem;font-weight:800;text-transform:uppercase;color:var(--text-secondary);margin-bottom:6px;">📝 Resumo & Foco ${escaparHtml(curso.vestibular)}</div>
          <p style="margin:0;font-size:0.9rem;line-height:1.65;color:var(--text-primary);">${escaparHtml(aulaAtual.resumo)}</p>
        </div>

        <div style="background:var(--bg-elevated);border:1px solid var(--border-color);border-radius:var(--radius-md);padding:16px;margin-bottom:16px;">
          <div style="font-size:0.78rem;font-weight:800;text-transform:uppercase;color:var(--color-primary-400);margin-bottom:8px;">🧠 Exercício de Fixação</div>
          <p style="margin:0 0 12px;font-size:0.9rem;font-weight:600;line-height:1.5;">${escaparHtml(exercicio.enunciado)}</p>
          <div id="aula-quiz-alts">
            ${exercicio.alternativas.map((alt, idx) => `
              <button type="button" class="aula-quiz-alt" data-alt-idx="${idx}">
                <strong>${String.fromCharCode(65 + idx)})</strong>
                <span>${escaparHtml(alt)}</span>
              </button>
            `).join('')}
          </div>
          <div id="aula-quiz-feedback" style="display:none;margin-top:10px;padding:10px 12px;border-radius:var(--radius-sm);font-size:0.84rem;line-height:1.5;"></div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <a href="${linkPratica.href}" class="btn btn-ghost" style="font-size:0.8rem;padding:8px 14px;">${linkPratica.label}</a>
            <a href="./flashcards.html" class="btn btn-ghost" style="font-size:0.8rem;padding:8px 14px;">🔁 Revisar em Flashcards</a>
          </div>
          <button type="button" id="btn-avancar-aula" class="btn btn-primary" style="font-size:0.82rem;padding:8px 16px;">${ehUltimaAula ? (aulaConcluida ? '✓ Fechar Sala' : '🏆 Finalizar Última Aula') : 'Concluir e Avançar →'}</button>
        </div>
      </div>
    </div>
  `;

  document.querySelectorAll('.modulo-header').forEach(h => {
    h.addEventListener('click', () => {
      const idx = Number(h.dataset.modulo);
      const listEl = document.getElementById(`modulo-aulas-${idx}`);
      const vaiAbrir = !modulosAbertos.has(idx);
      if (vaiAbrir) modulosAbertos.add(idx);
      else modulosAbertos.delete(idx);
      listEl?.classList.toggle('open', vaiAbrir);
      const countSpan = h.querySelector('span:last-child');
      if (countSpan) {
        countSpan.textContent = countSpan.textContent.replace(/[▴▾]/, vaiAbrir ? '▴' : '▾');
      }
    });
  });

  document.querySelectorAll('.aula-item').forEach(item => {
    item.addEventListener('click', (e) => {
      const toggleTarget = e.target.closest('[data-toggle-aula]');
      const mi = Number(item.dataset.modulo);
      const ai = Number(item.dataset.aula);
      if (toggleTarget) {
        e.stopPropagation();
        alternarAulaConcluida(curso.id, mi, ai);
      } else {
        moduloAtivoIdx = mi;
        aulaAtivaIdx = ai;
        registrarAcessoAula(curso.id, mi, ai);
      }
      renderModalCurso();
      renderizarPagina();
    });
  });

  document.getElementById('btn-ir-proxima-rec')?.addEventListener('click', () => {
    if (!proxAula) return;
    moduloAtivoIdx = proxAula.moduloIdx;
    aulaAtivaIdx = proxAula.aulaIdx;
    modulosAbertos.add(moduloAtivoIdx);
    registrarAcessoAula(curso.id, moduloAtivoIdx, aulaAtivaIdx);
    renderModalCurso();
    renderizarPagina();
  });

  document.getElementById('btn-add-tempo')?.addEventListener('click', () => {
    adicionarMinutosCurso(curso.id, 15);
    renderModalCurso();
    renderizarPagina();
  });

  document.getElementById('btn-concluir-aula')?.addEventListener('click', () => {
    alternarAulaConcluida(curso.id, moduloAtivoIdx, aulaAtivaIdx);
    renderModalCurso();
    renderizarPagina();
  });

  document.getElementById('btn-avancar-aula')?.addEventListener('click', () => {
    if (ehUltimaAula && aulaConcluida) {
      fecharModalCurso();
      return;
    }
    const pAtual = carregarProgressoCursos();
    if (!pAtual[curso.id]?.aulas?.[`${moduloAtivoIdx}_${aulaAtivaIdx}`]) {
      alternarAulaConcluida(curso.id, moduloAtivoIdx, aulaAtivaIdx);
    }
    if (aulaAtivaIdx + 1 < modAtual.aulas.length) {
      aulaAtivaIdx += 1;
    } else if (moduloAtivoIdx + 1 < curso.modulos.length) {
      moduloAtivoIdx += 1;
      aulaAtivaIdx = 0;
      modulosAbertos.add(moduloAtivoIdx);
    }
    registrarAcessoAula(curso.id, moduloAtivoIdx, aulaAtivaIdx);
    renderModalCurso();
    renderizarPagina();
  });

  document.querySelectorAll('.aula-quiz-alt').forEach(btn => {
    btn.addEventListener('click', () => {
      const escolhida = Number(btn.dataset.altIdx);
      const acertou = escolhida === exercicio.correta;
      document.querySelectorAll('.aula-quiz-alt').forEach(b => {
        const idx = Number(b.dataset.altIdx);
        b.classList.remove('correta', 'errada');
        if (idx === exercicio.correta) b.classList.add('correta');
        else if (idx === escolhida && !acertou) b.classList.add('errada');
      });
      const fb = document.getElementById('aula-quiz-feedback');
      if (fb) {
        fb.style.display = 'block';
        fb.style.background = acertou ? 'rgba(32,164,119,0.14)' : 'rgba(217,119,50,0.14)';
        fb.style.border = acertou ? '1px solid var(--color-success)' : '1px solid var(--color-warning)';
        fb.innerHTML = `<strong>${acertou ? '✅ Resposta correta!' : '💡 Quase lá!'}</strong> ${escaparHtml(exercicio.explicacao)}`;
      }
    });
  });
}

function filtrarCursos(progressoObj) {
  const q = (document.getElementById('busca-curso')?.value || '').toLowerCase().trim();
  const v = document.getElementById('filtro-vestibular')?.value || '';
  const cat = document.getElementById('filtro-categoria')?.value || '';
  const mat = (document.getElementById('filtro-materia')?.value || '').toLowerCase();
  const s = document.getElementById('filtro-status')?.value || '';

  return CATALOGO_CURSOS.filter(curso => {
    const matchQ = !q
      || curso.titulo.toLowerCase().includes(q)
      || curso.vestibular.toLowerCase().includes(q)
      || curso.instituicao.toLowerCase().includes(q)
      || curso.materias.some(m => m.toLowerCase().includes(q));
    const matchV = !v || curso.vestibularId === v;
    const matchCat = !cat || curso.categoria === cat;
    const matchMat = !mat || curso.materias.some(m => m.toLowerCase().includes(mat));

    const stats = calcularEstatisticasCurso(curso, progressoObj);
    let matchS = true;
    if (s === 'minha-lista') matchS = stats.naMinhaLista;
    if (s === 'em-andamento') matchS = stats.iniciado && !stats.concluido;
    if (s === 'favoritos') matchS = stats.favorito;
    if (s === 'disponivel') matchS = !stats.iniciado;
    if (s === 'concluido') matchS = stats.concluido;

    return matchQ && matchV && matchCat && matchMat && matchS;
  });
}

function renderizarPagina() {
  const progressoObj = carregarProgressoCursos();
  renderBannerContinuar(progressoObj);

  const cursosFiltrados = filtrarCursos(progressoObj);
  const minhaLista = cursosFiltrados.filter(c => calcularEstatisticasCurso(c, progressoObj).naMinhaLista);

  const obj = lerObjetivo?.() || {};
  const vestAlvo = (obj.vestibular || '').toLowerCase();
  const recomendados = cursosFiltrados.filter(c => {
    if (!vestAlvo) return c.id === 'enem-completo' || c.id === 'fuvest-usp';
    return c.vestibularId.includes(vestAlvo) || vestAlvo.includes(c.vestibularId) || c.id === 'enem-completo';
  });

  const secAndamento = document.getElementById('sec-em-andamento');
  const gridAndamento = document.getElementById('grid-em-andamento');
  if (secAndamento && gridAndamento) {
    if (minhaLista.length > 0) {
      secAndamento.style.display = '';
      gridAndamento.innerHTML = minhaLista.map(c => renderCursoCard(c, progressoObj)).join('');
    } else {
      secAndamento.style.display = 'none';
    }
  }

  const secRec = document.getElementById('sec-recomendados');
  const gridRec = document.getElementById('grid-recomendados');
  if (secRec && gridRec) {
    const semFiltroAtivo = !document.getElementById('busca-curso')?.value
      && !document.getElementById('filtro-vestibular')?.value
      && !document.getElementById('filtro-categoria')?.value
      && !document.getElementById('filtro-materia')?.value
      && !document.getElementById('filtro-status')?.value;
    if (semFiltroAtivo && recomendados.length > 0) {
      secRec.style.display = '';
      gridRec.innerHTML = recomendados.slice(0, 3).map(c => renderCursoCard(c, progressoObj)).join('');
    } else {
      secRec.style.display = 'none';
    }
  }

  const gridCatalogo = document.getElementById('grid-catalogo');
  if (gridCatalogo) {
    gridCatalogo.innerHTML = cursosFiltrados.length > 0
      ? cursosFiltrados.map(c => renderCursoCard(c, progressoObj)).join('')
      : '<div style="padding:40px;text-align:center;color:var(--text-secondary);">Nenhum curso encontrado com esses filtros.</div>';
  }

  document.querySelectorAll('.curso-fav-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      alternarFavoritoCurso(btn.dataset.favId);
      renderizarPagina();
      if (cursoAbertoId === btn.dataset.favId) renderModalCurso();
    });
  });

  document.querySelectorAll('.curso-card').forEach(card => {
    card.addEventListener('click', () => abrirModalCurso(card.dataset.cursoId));
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        abrirModalCurso(card.dataset.cursoId);
      }
    });
  });
}

function fecharModalCurso() {
  pararTimerSessao();
  const overlay = document.getElementById('modal-curso-overlay');
  if (overlay) overlay.style.display = 'none';
}

function iniciarCursos() {
  renderizarPagina();
  carregarCursosNuvem().then(() => {
    renderizarPagina();
    if (cursoAbertoId) renderModalCurso();
  }).catch(() => {});

  document.getElementById('busca-curso')?.addEventListener('input', renderizarPagina);
  document.getElementById('filtro-vestibular')?.addEventListener('change', renderizarPagina);
  document.getElementById('filtro-categoria')?.addEventListener('change', renderizarPagina);
  document.getElementById('filtro-materia')?.addEventListener('change', renderizarPagina);
  document.getElementById('filtro-status')?.addEventListener('change', renderizarPagina);

  document.getElementById('modal-btn-lista')?.addEventListener('click', () => {
    if (!cursoAbertoId) return;
    alternarMinhaListaCurso(cursoAbertoId);
    renderModalCurso();
    renderizarPagina();
  });

  document.getElementById('modal-btn-favorito')?.addEventListener('click', () => {
    if (!cursoAbertoId) return;
    alternarFavoritoCurso(cursoAbertoId);
    renderModalCurso();
    renderizarPagina();
  });

  document.getElementById('modal-curso-fechar')?.addEventListener('click', fecharModalCurso);
  document.getElementById('modal-curso-overlay')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) fecharModalCurso();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') fecharModalCurso();
  });

  const params = new URLSearchParams(window.location.search);
  const cursoParam = params.get('curso');
  if (cursoParam && CATALOGO_CURSOS.some(c => c.id === cursoParam)) {
    const modParam = params.get('modulo');
    const aulaParam = params.get('aula');
    abrirModalCurso(
      cursoParam,
      modParam !== null ? Number(modParam) : null,
      aulaParam !== null ? Number(aulaParam) : null
    );
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', iniciarCursos);
} else {
  iniciarCursos();
}
