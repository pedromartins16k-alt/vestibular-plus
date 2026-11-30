/**
 * cursos-dash-widget.js — Widget de Meus Cursos no Dashboard
 * Mostra último curso acessado, última aula, botão "Continuar de onde parou"
 * e lista dos cursos ativos utilizando o catálogo compartilhado.
 */
import {
  CATALOGO_CURSOS,
  carregarProgressoCursos,
  calcularEstatisticasCurso,
  carregarCursosNuvem,
} from '../data/cursos-catalogo.js';

function escaparHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function estaBlocoCursosVisivel() {
  try {
    const prefs = JSON.parse(localStorage.getItem('vp_dash_blocos') || '{}');
    return prefs.cursos !== false;
  } catch {
    return true;
  }
}

function carregarCursosDash() {
  try {
    const progresso = carregarProgressoCursos();
    const sec = document.getElementById('sec-cursos-andamento');
    const grid = document.getElementById('dash-cursos-grid');
    if (!sec || !grid) return;

    if (!estaBlocoCursosVisivel()) {
      sec.style.display = 'none';
      return;
    }

    const ativos = CATALOGO_CURSOS
      .map(curso => ({ curso, stats: calcularEstatisticasCurso(curso, progresso) }))
      .filter(x => x.stats.naMinhaLista || x.stats.iniciado)
      .sort((a, b) => b.stats.ultimoAcesso - a.stats.ultimoAcesso);

    sec.style.display = '';

    if (ativos.length === 0) {
      grid.style.gridTemplateColumns = '1fr';
      grid.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px;padding:8px 4px;">
          <div>
            <div style="font-weight:700;font-size:0.95rem;">Comece seu preparatório por vestibular</div>
            <div style="font-size:0.82rem;color:var(--text-secondary);margin-top:2px;">
              Escolha ENEM, FUVEST, UNICAMP, UNESP, UNIFESP, ITA, FGV, Insper, PUC ou Medicina SP e acompanhe seu progresso.
            </div>
          </div>
          <a href="./cursos.html" class="btn btn-primary" style="font-size:0.84rem;padding:9px 18px;white-space:nowrap;">
            🚀 Explorar Cursos
          </a>
        </div>
      `;
      return;
    }

    // Destaque do último curso acessado + cards em andamento
    const ultimo = ativos[0];
    const refAula = ultimo.stats.ultimaAula
      || (ultimo.stats.proximaAula ? { moduloIdx: ultimo.stats.proximaAula.moduloIdx, aulaIdx: ultimo.stats.proximaAula.aulaIdx } : { moduloIdx: 0, aulaIdx: 0 });
    const aulaNome = ultimo.curso.modulos[refAula.moduloIdx]?.aulas[refAula.aulaIdx]?.titulo
      || ultimo.curso.modulos[0].aulas[0].titulo;
    const linkRetomar = `./cursos.html?curso=${encodeURIComponent(ultimo.curso.id)}&modulo=${refAula.moduloIdx}&aula=${refAula.aulaIdx}`;

    const bannerUltimo = `
      <div style="grid-column:1/-1;background:rgba(var(--color-primary-rgb),0.1);border:1px solid rgba(var(--color-primary-rgb),0.35);border-radius:var(--radius-md);padding:14px 16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
        <div style="display:flex;align-items:center;gap:12px;min-width:220px;flex:1;">
          <span style="font-size:1.8rem;">${ultimo.curso.emoji}</span>
          <div>
            <div style="font-size:0.7rem;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:var(--color-primary-400);">▶ Continuar de onde parou</div>
            <div style="font-size:0.92rem;font-weight:700;">${escaparHtml(ultimo.curso.titulo)}</div>
            <div style="font-size:0.78rem;color:var(--text-secondary);">Última aula: <strong>${escaparHtml(aulaNome)}</strong> · ${ultimo.stats.pct}%</div>
          </div>
        </div>
        <a href="${linkRetomar}" class="btn btn-primary" style="font-size:0.8rem;padding:8px 16px;white-space:nowrap;">▶ Retomar Aula</a>
      </div>
    `;

    const cards = ativos.slice(0, 4).map(({ curso, stats }) => `
      <a href="./cursos.html?curso=${encodeURIComponent(curso.id)}" style="display:block;text-decoration:none;">
        <div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:var(--radius-md);padding:14px;transition:transform .18s,box-shadow .18s;height:100%;" onmouseover="this.style.transform='translateY(-2px)';this.style.boxShadow='0 6px 20px rgba(0,0,0,.35)'" onmouseout="this.style.transform='';this.style.boxShadow=''">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span style="font-size:1.5rem;">${curso.emoji}</span>
            <span style="font-size:0.72rem;font-weight:700;color:var(--color-primary-400);">${stats.pct}%</span>
          </div>
          <div style="font-size:0.86rem;font-weight:700;color:var(--text-primary);margin-bottom:4px;">${escaparHtml(curso.vestibular)}</div>
          <div style="font-size:0.75rem;color:var(--text-secondary);margin-bottom:8px;">${stats.concluidas}/${stats.totalAulas} aulas · ${stats.tempoMinutos} min</div>
          <div style="height:4px;background:var(--border-color);border-radius:var(--radius-full);overflow:hidden;">
            <div style="height:100%;width:${stats.pct}%;background:${curso.cor};border-radius:var(--radius-full);"></div>
          </div>
        </div>
      </a>
    `).join('');

    grid.innerHTML = bannerUltimo + cards;
  } catch (e) {
    console.warn('[dashboard] Erro ao carregar cursos em andamento:', e);
  }
}

window.addEventListener('vp-dash-blocos-changed', carregarCursosDash);

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    carregarCursosDash();
    carregarCursosNuvem().then(carregarCursosDash).catch(() => {});
  });
} else {
  carregarCursosDash();
  carregarCursosNuvem().then(carregarCursosDash).catch(() => {});
}
