// ── Meus Cursos em andamento (widget dashboard) ──
// Importado por dashboard.js ou carregado no fim da página
(function carregarCursosDash() {
  try {
    const progresso = JSON.parse(localStorage.getItem('vp_cursos_progresso') || '{}');
    const cursosComProgresso = Object.keys(progresso).filter(id => {
      const aulas = progresso[id]?.aulas;
      return aulas && Object.keys(aulas).length > 0;
    });
    if (cursosComProgresso.length === 0) return;

    const sec = document.getElementById('sec-cursos-andamento');
    const grid = document.getElementById('dash-cursos-grid');
    if (!sec || !grid) return;
    sec.style.display = '';

    const NOMES = {
      'enem-completo':  { emoji: '🇧🇷', titulo: 'Prep. ENEM',    cor: '#6941C6' },
      'fuvest-usp':     { emoji: '🏛️',  titulo: 'FUVEST / USP', cor: '#1687E8' },
      'unicamp':        { emoji: '🔬',  titulo: 'UNICAMP',       cor: '#20A477' },
      'unesp':          { emoji: '📐',  titulo: 'UNESP',         cor: '#D97732' },
      'ita':            { emoji: '✈️',  titulo: 'ITA',           cor: '#E04F91' },
      'fgv':            { emoji: '📊',  titulo: 'FGV',           cor: '#E0B83E' },
      'insper':         { emoji: '💼',  titulo: 'Insper',        cor: '#6941C6' },
      'santa-casa':     { emoji: '🏥',  titulo: 'Santa Casa SP', cor: '#1687E8' },
      'puc-sp':         { emoji: '🎓',  titulo: 'PUC-SP',        cor: '#A78BFA' },
      'mackenzie':      { emoji: '🏛️',  titulo: 'Mackenzie',     cor: '#D97732' },
      'unifesp':        { emoji: '💊',  titulo: 'UNIFESP',       cor: '#20A477' },
      'fmabc':          { emoji: '🩺',  titulo: 'FMABC',         cor: '#E04F91' },
    };
    const MODULOS_COUNT = {
      'enem-completo': [4,6,5,5,6,5,5],
      'fuvest-usp':    [4,4,4,4,4,4,4],
      'unicamp':       [3,3,3,3,3,4],
      'unesp':         [3,3,3,3,3,3],
      'ita':           [3,5,5,4,3,4],
      'fgv':           [3,3,2,3,3],
      'insper':        [2,2,2,3],
      'santa-casa':    [3,5,3,3,4],
      'puc-sp':        [3,3,3,3],
      'mackenzie':     [3,3,3,2],
      'unifesp':       [3,4,3,3],
      'fmabc':         [3,3,3],
    };

    grid.innerHTML = cursosComProgresso.slice(0, 4).map(id => {
      const info = NOMES[id] || { emoji: '📚', titulo: id, cor: '#6941C6' };
      const cp = progresso[id]?.aulas || {};
      const mods = MODULOS_COUNT[id] || [];
      const totalAulas = mods.reduce((a, b) => a + b, 0) || 10;
      const concluidas = Object.keys(cp).length;
      const pct = totalAulas > 0 ? Math.round((concluidas / totalAulas) * 100) : 0;
      return `<a href="./cursos.html" style="display:block;text-decoration:none;">
        <div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:var(--radius-md);padding:14px;transition:transform .18s,box-shadow .18s;" onmouseover="this.style.transform='translateY(-2px)';this.style.boxShadow='0 6px 20px rgba(0,0,0,.35)'" onmouseout="this.style.transform='';this.style.boxShadow=''">
          <div style="font-size:1.5rem;margin-bottom:8px;">${info.emoji}</div>
          <div style="font-size:0.85rem;font-weight:700;color:var(--text-primary);margin-bottom:4px;">${info.titulo}</div>
          <div style="font-size:0.75rem;color:var(--text-secondary);margin-bottom:8px;">${pct}% concluído · ${concluidas} aulas</div>
          <div style="height:4px;background:var(--border-color);border-radius:var(--radius-full);overflow:hidden;">
            <div style="height:100%;width:${pct}%;background:${info.cor};border-radius:var(--radius-full);"></div>
          </div>
        </div>
      </a>`;
    }).join('');
  } catch(e) {
    console.warn('[dashboard] Erro ao carregar cursos em andamento:', e);
  }
})();
