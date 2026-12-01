import { supabase } from '../lib/supabaseClient.js';
import { exigirAutenticacao } from '../lib/authGuard.js';
import { getCache, setCache } from '../lib/cache.js';
import { CATALOGO_CURSOS, carregarCursosNuvem, calcularEstatisticasCurso } from '../data/cursos-catalogo.js';

const resumoEl = document.getElementById('progresso-resumo');
const listaEl = document.getElementById('progresso-lista');
const cursosListaEl = document.getElementById('progresso-cursos-lista');
const conquistasGridEl = document.getElementById('progresso-conquistas-grid');
const conquistasBadgeEl = document.getElementById('conquistas-resumo-badge');

function escaparHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function iniciar() {
  const session = await exigirAutenticacao();
  if (!session) return;
  const userId = session.user.id;

  let materias = getCache('materias-catalogo');
  let promessaMaterias = Promise.resolve({ data: materias });
  if (!materias) {
    promessaMaterias = supabase
      .from('materias')
      .select('id, nome, cor')
      .order('ordem');
  }

  const promessaSessoes = supabase
    .from('sessoes_estudo')
    .select('materia_id, duracao_minutos, tipo, acertou')
    .eq('user_id', userId);

  const promessaConquistas = supabase
    .from('conquistas')
    .select('id, nome, descricao, icone, xp_recompensa')
    .order('xp_recompensa');

  const promessaUsuarioConquistas = supabase
    .from('usuario_conquistas')
    .select('conquista_id')
    .eq('user_id', userId);

  const [resMaterias, resSessoes, resConquistas, resUsuarioConquistas] = await Promise.all([
    promessaMaterias,
    promessaSessoes,
    promessaConquistas,
    promessaUsuarioConquistas,
  ]);

  if (!materias && resMaterias?.data) {
    materias = resMaterias.data;
    setCache('materias-catalogo', materias, 300);
  }

  renderizarConquistas(resConquistas?.data || [], resUsuarioConquistas?.data || []);

  if (!materias || !materias.length) {
    resumoEl.innerHTML = '';
    listaEl.innerHTML = `<p class="empty-state">Nenhuma matéria cadastrada ainda.</p>`;
    await renderizarProgressoCursos();
    return;
  }

  const sessoes = resSessoes.data || [];
  const totalMinutos = sessoes.reduce((soma, s) => soma + (s.duracao_minutos || 0), 0);

  resumoEl.innerHTML = `
    <div class="card resumo-card"><strong>${Math.round(totalMinutos / 60)}h</strong><span>Total estudado</span></div>
    <div class="card resumo-card"><strong>${(sessoes || []).length}</strong><span>Sessões registradas</span></div>
    <div class="card resumo-card"><strong>${materias.length}</strong><span>Matérias</span></div>
  `;

  // Agrupa minutos e contagem por tipo de sessão, por matéria
  const porMateria = {};
  (sessoes || []).forEach(s => {
    if (!s.materia_id) return;
    if (!porMateria[s.materia_id]) {
      porMateria[s.materia_id] = { minutos: 0, resumo: 0, questoes: 0, questoesTentadas: 0, acertos: 0, flashcards: 0, simulado: 0, curso: 0 };
    }
    porMateria[s.materia_id].minutos += s.duracao_minutos || 0;
    if (porMateria[s.materia_id][s.tipo] !== undefined) porMateria[s.materia_id][s.tipo]++;
    if (s.tipo === 'questoes') {
      porMateria[s.materia_id].questoesTentadas++;
      if (s.acertou === true) porMateria[s.materia_id].acertos++;
    }
  });

  listaEl.innerHTML = materias.map(m => {
    const dados = porMateria[m.id] || { minutos: 0, resumo: 0, questoes: 0, questoesTentadas: 0, acertos: 0, flashcards: 0, simulado: 0, curso: 0 };
    const percentual = dados.questoesTentadas > 0 ? Math.round((dados.acertos / dados.questoesTentadas) * 100) : null;
    const horas = (dados.minutos / 60).toFixed(1).replace(/\.0$/, '');
    return `
      <div class="card progresso-item">
        <div class="progresso-topo">
          <div class="progresso-nome"><span class="materia-dot" style="background:${m.cor}"></span>${m.nome}</div>
          <div class="progresso-percentual">${percentual === null ? 'Sem dados' : percentual + '% de acertos'}</div>
        </div>
        <div class="prog-track"><div class="prog-fill" style="width:${percentual ?? 0}%; background:${m.cor}"></div></div>
        <div class="progresso-meta">
          <span>${horas}h estudadas</span>
          <span>${dados.resumo} resumo${dados.resumo === 1 ? '' : 's'}</span>
          <span>${dados.questoesTentadas} questões respondidas · ${dados.acertos} acertos</span>
          <span>${dados.flashcards} flashcard${dados.flashcards === 1 ? '' : 's'}</span>
          <span>${dados.simulado} simulado${dados.simulado === 1 ? '' : 's'}</span>
          ${dados.curso > 0 ? `<span>${dados.curso} aula${dados.curso === 1 ? '' : 's'}</span>` : ''}
        </div>
      </div>
    `;
  }).join('');

  await renderizarProgressoCursos();
}

async function renderizarProgressoCursos() {
  if (!cursosListaEl) return;
  const progCursos = await carregarCursosNuvem().catch(() => ({}));
  const ativos = CATALOGO_CURSOS
    .map(c => ({ curso: c, stats: calcularEstatisticasCurso(c, progCursos) }))
    .filter(x => x.stats.iniciado || x.stats.naMinhaLista);

  if (ativos.length === 0) {
    cursosListaEl.innerHTML = `
      <div class="card progresso-item" style="text-align:center;">
        <p style="color:var(--text-secondary);margin-bottom:12px;">Você ainda não iniciou nenhum preparatório em Meus Cursos.</p>
        <a href="./cursos.html" class="btn btn-primary" style="font-size:0.86rem;padding:8px 18px;">🎓 Explorar Cursos</a>
      </div>
    `;
  } else {
    cursosListaEl.innerHTML = ativos.map(({ curso, stats }) => `
      <a href="./cursos.html?curso=${encodeURIComponent(curso.id)}" class="card progresso-item" style="display:block;text-decoration:none;color:inherit;">
        <div class="progresso-topo">
          <div class="progresso-nome">${curso.emoji} ${curso.titulo}</div>
          <div class="progresso-percentual">${stats.pct}%</div>
        </div>
        <div class="prog-track"><div class="prog-fill" style="width:${stats.pct}%; background:${curso.cor};"></div></div>
        <div class="progresso-meta">
          <span>✅ ${stats.concluidas}/${stats.totalAulas} aulas concluídas</span>
          <span>⏱️ ${stats.tempoMinutos} min estudados</span>
          <span>🏛️ ${curso.vestibular}</span>
        </div>
      </a>
    `).join('');
  }
}

function renderizarConquistas(conquistas, conquistasUsuario) {
  if (!conquistasGridEl) return;

  if (!conquistas.length) {
    if (conquistasBadgeEl) conquistasBadgeEl.textContent = '0 / 0';
    conquistasGridEl.innerHTML = `<p class="empty-state" style="grid-column:1/-1;">Nenhuma conquista cadastrada ainda.</p>`;
    return;
  }

  const desbloqueadasIds = new Set(conquistasUsuario.map(c => c.conquista_id));
  const totalDesbloqueadas = conquistas.filter(c => desbloqueadasIds.has(c.id)).length;
  if (conquistasBadgeEl) {
    conquistasBadgeEl.textContent = `${totalDesbloqueadas} / ${conquistas.length} desbloqueadas`;
  }

  // Mostra desbloqueadas primeiro para destaque imediato
  const ordenadas = [...conquistas].sort((a, b) => {
    const aOk = desbloqueadasIds.has(a.id) ? 1 : 0;
    const bOk = desbloqueadasIds.has(b.id) ? 1 : 0;
    return bOk - aOk || (a.xp_recompensa || 0) - (b.xp_recompensa || 0);
  });

  conquistasGridEl.innerHTML = ordenadas.map(c => {
    const ok = desbloqueadasIds.has(c.id);
    return `
      <div class="card conquista-card ${ok ? 'desbloqueada' : 'bloqueada'}" title="${escaparHtml(c.descricao || c.nome)}">
        <span class="conquista-icone">${escaparHtml(c.icone || '🏅')}</span>
        <span class="conquista-nome">${escaparHtml(c.nome)}</span>
        ${c.descricao ? `<span class="conquista-desc">${escaparHtml(c.descricao)}</span>` : ''}
        <span class="conquista-xp">${ok ? '✅ Desbloqueada · ' : '🔒 '}+${Number(c.xp_recompensa || 0)} XP</span>
      </div>
    `;
  }).join('');
}

iniciar();
