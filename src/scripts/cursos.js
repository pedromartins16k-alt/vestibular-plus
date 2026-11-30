/**
 * cursos.js — Meus Cursos: Preparatórios Vestibular+
 * Exibe catálogo de cursos, progresso do aluno e modal de detalhes
 */
import { supabase } from '../lib/supabaseClient.js';

// ─────────────────────────────────────────────
// CATÁLOGO ESTÁTICO DE CURSOS
// (os dados de progresso são buscados do Supabase)
// ─────────────────────────────────────────────
const CATALOGO_CURSOS = [
  {
    id: 'enem-completo',
    titulo: 'Preparatório ENEM — Formação Completa',
    vestibular: 'ENEM',
    vestibularId: 'enem',
    emoji: '🇧🇷',
    cor: '#6941C6',
    descricao: 'Cobertura completa das 4 áreas do ENEM: Linguagens, Matemática, Ciências da Natureza e Ciências Humanas, com estratégia de redação.',
    nivel: 'Completo',
    totalAulas: 120,
    materias: ['Redação', 'Português', 'Matemática', 'Física', 'Química', 'Biologia', 'História', 'Geografia', 'Filosofia', 'Sociologia', 'Inglês'],
    modulos: [
      { titulo: 'Módulo 1 — Estratégia ENEM', aulas: ['Estrutura da prova e TRI', 'Gestão de tempo', 'Como marcar questões', 'Semana da prova — rotina final'] },
      { titulo: 'Módulo 2 — Redação Nota 1000', aulas: ['Estrutura da redação ENEM', 'Introdução e tese', 'Desenvolvimento com repertório', 'Proposta de intervenção', 'Coesão e coerência', 'Simulado de redação'] },
      { titulo: 'Módulo 3 — Linguagens', aulas: ['Interpretação de texto', 'Figuras de linguagem', 'Variação linguística', 'Literatura brasileira', 'Inglês básico para o ENEM'] },
      { titulo: 'Módulo 4 — Matemática', aulas: ['Funções', 'Geometria plana e espacial', 'Trigonometria', 'Estatística e probabilidade', 'Progressões'] },
      { titulo: 'Módulo 5 — Ciências da Natureza', aulas: ['Física: cinemática e dinâmica', 'Física: eletricidade', 'Química: orgânica', 'Química: soluções', 'Biologia: genética', 'Biologia: ecologia'] },
      { titulo: 'Módulo 6 — Ciências Humanas', aulas: ['História do Brasil — República', 'História mundial — séc. XX', 'Geopolítica contemporânea', 'Filosofia: ética e política', 'Sociologia: cidadania'] },
      { titulo: 'Módulo 7 — Simulados ENEM', aulas: ['Simulado Dia 1 (LC + CH)', 'Revisão Dia 1', 'Simulado Dia 2 (CN + MT)', 'Revisão Dia 2', 'Simulado final completo'] },
    ],
  },
  {
    id: 'fuvest-usp',
    titulo: 'Preparatório FUVEST / USP',
    vestibular: 'FUVEST / USP',
    vestibularId: 'fuvest',
    emoji: '🏛️',
    cor: '#1687E8',
    descricao: 'Preparação aprofundada para a 1ª e 2ª fase da FUVEST, com foco em conteúdos específicos, questões discursivas e redação argumentativa.',
    nivel: 'Avançado',
    totalAulas: 100,
    materias: ['Português', 'Redação', 'Matemática', 'Física', 'Química', 'Biologia', 'História', 'Geografia'],
    modulos: [
      { titulo: 'Módulo 1 — Conhecendo a FUVEST', aulas: ['Formato da 1ª fase', 'Formato da 2ª fase', 'Redação FUVEST: dissertação argumentativa', 'Questões discursivas: como responder'] },
      { titulo: 'Módulo 2 — Português Avançado', aulas: ['Literatura obrigatória FUVEST', 'Gramática avançada', 'Interpretação e inferência', 'Produção textual dissertativa'] },
      { titulo: 'Módulo 3 — Matemática FUVEST', aulas: ['Funções e gráficos avançados', 'Geometria analítica', 'Combinatória e probabilidade', 'Logaritmos e exponenciais'] },
      { titulo: 'Módulo 4 — Ciências Exatas', aulas: ['Física: mecânica avançada', 'Física: eletromagnetismo', 'Química: termodinâmica', 'Química: equilíbrio químico'] },
      { titulo: 'Módulo 5 — Ciências Biológicas', aulas: ['Biologia celular e molecular', 'Fisiologia humana', 'Ecologia e meio ambiente', 'Evolução e genética avançada'] },
      { titulo: 'Módulo 6 — Humanas', aulas: ['História geral avançada', 'História do Brasil', 'Geografia física e humana', 'Atualidades geopolíticas'] },
      { titulo: 'Módulo 7 — 2ª Fase Intensivo', aulas: ['Simulado 1ª fase completo', 'Simulado 2ª fase — bloco ciências', 'Simulado 2ª fase — bloco humanas', 'Redação corrigida'] },
    ],
  },
  {
    id: 'unicamp',
    titulo: 'Preparatório UNICAMP',
    vestibular: 'UNICAMP',
    vestibularId: 'unicamp',
    emoji: '🔬',
    cor: '#20A477',
    descricao: 'Preparação focada nas peculiaridades do vestibular da UNICAMP: questões temáticas, interdisciplinaridade e redação com tema social.',
    nivel: 'Avançado',
    totalAulas: 90,
    materias: ['Redação', 'Português', 'Matemática', 'Física', 'Química', 'Biologia', 'História', 'Geografia'],
    modulos: [
      { titulo: 'Módulo 1 — Estilo UNICAMP', aulas: ['Interdisciplinaridade nas provas', 'Questões temáticas: como resolver', 'Redação UNICAMP: carta argumentativa e dissertação'] },
      { titulo: 'Módulo 2 — Linguagens', aulas: ['Leitura crítica', 'Produção de texto temático', 'Variação e registro linguístico'] },
      { titulo: 'Módulo 3 — Exatas', aulas: ['Matemática aplicada', 'Física conceitual e experimental', 'Química no cotidiano'] },
      { titulo: 'Módulo 4 — Biológicas', aulas: ['Biologia ambiental', 'Genética e herança', 'Saúde e sociedade'] },
      { titulo: 'Módulo 5 — Humanas', aulas: ['Atualidades no contexto UNICAMP', 'História e memória', 'Questões interdisciplinares'] },
      { titulo: 'Módulo 6 — Simulados UNICAMP', aulas: ['Simulado 1', 'Correção e análise', 'Simulado 2', 'Redação com tema social'] },
    ],
  },
  {
    id: 'unesp',
    titulo: 'Preparatório UNESP',
    vestibular: 'UNESP',
    vestibularId: 'unesp',
    emoji: '📐',
    cor: '#D97732',
    descricao: 'Preparação completa para o Vunesp/UNESP com foco em questões objetivas, raciocínio lógico e interpretação contextualizada.',
    nivel: 'Intermediário',
    totalAulas: 85,
    materias: ['Português', 'Redação', 'Matemática', 'Física', 'Química', 'Biologia', 'História', 'Geografia'],
    modulos: [
      { titulo: 'Módulo 1 — Conhecendo a UNESP', aulas: ['Estrutura do Vunesp', 'Estratégia objetiva', 'Redação UNESP'] },
      { titulo: 'Módulo 2 — Português e Redação', aulas: ['Interpretação UNESP', 'Literatura contextualizada', 'Produção textual dissertativa'] },
      { titulo: 'Módulo 3 — Matemática', aulas: ['Álgebra e funções', 'Geometria plana', 'Estatística'] },
      { titulo: 'Módulo 4 — Ciências', aulas: ['Física aplicada', 'Química geral', 'Biologia sistemática'] },
      { titulo: 'Módulo 5 — Humanas', aulas: ['História e sociedade', 'Geografia regional', 'Atualidades'] },
      { titulo: 'Módulo 6 — Simulados UNESP', aulas: ['Simulado 1 completo', 'Revisão geral', 'Simulado 2 completo'] },
    ],
  },
  {
    id: 'ita',
    titulo: 'Preparatório ITA',
    vestibular: 'ITA',
    vestibularId: 'ita',
    emoji: '✈️',
    cor: '#E04F91',
    descricao: 'Preparação intensiva para o exame do ITA — um dos mais difíceis do Brasil — com foco em raciocínio matemático e físico de alto nível.',
    nivel: 'Avançado — Alta Dificuldade',
    totalAulas: 110,
    materias: ['Matemática', 'Física', 'Química', 'Português', 'Inglês'],
    modulos: [
      { titulo: 'Módulo 1 — Perfil ITA', aulas: ['Formato e exigências do ITA', 'Gestão de tempo em prova difícil', 'Estratégia de resolução ITA'] },
      { titulo: 'Módulo 2 — Matemática ITA', aulas: ['Álgebra avançada', 'Cálculo diferencial introdutório', 'Geometria analítica avançada', 'Combinatória olímpica', 'Números complexos'] },
      { titulo: 'Módulo 3 — Física ITA', aulas: ['Mecânica clássica avançada', 'Ondas e óptica', 'Eletromagnetismo avançado', 'Termodinâmica', 'Física moderna'] },
      { titulo: 'Módulo 4 — Química ITA', aulas: ['Química orgânica avançada', 'Equilíbrio e cinética', 'Eletroquímica', 'Funções e reações'] },
      { titulo: 'Módulo 5 — Inglês e Português ITA', aulas: ['Inglês técnico e leitura', 'Interpretação avançada', 'Redação dissertativa'] },
      { titulo: 'Módulo 6 — Simulados ITA', aulas: ['Simulado 1 — Matemática', 'Simulado 2 — Física', 'Simulado 3 — Química', 'Simulado completo ITA'] },
    ],
  },
  {
    id: 'fgv',
    titulo: 'Preparatório FGV',
    vestibular: 'FGV',
    vestibularId: 'fgv',
    emoji: '📊',
    cor: '#E0B83E',
    descricao: 'Foco em raciocínio lógico, matemática financeira, atualidades e interpretação de texto para os vestibulares da FGV-SP e FGV-RJ.',
    nivel: 'Intermediário',
    totalAulas: 75,
    materias: ['Matemática', 'Português', 'Atualidades', 'Inglês', 'Raciocínio Lógico'],
    modulos: [
      { titulo: 'Módulo 1 — FGV: Formato e Estilo', aulas: ['Perfil do vestibular FGV', 'Raciocínio lógico FGV', 'Questões de atualidades'] },
      { titulo: 'Módulo 2 — Matemática FGV', aulas: ['Matemática financeira', 'Probabilidade e estatística', 'Funções aplicadas'] },
      { titulo: 'Módulo 3 — Português e Inglês', aulas: ['Interpretação de texto FGV', 'Inglês: leitura e vocabulário'] },
      { titulo: 'Módulo 4 — Atualidades e Negócios', aulas: ['Economia e mercado', 'Geopolítica atual', 'Ética e sustentabilidade'] },
      { titulo: 'Módulo 5 — Simulados FGV', aulas: ['Simulado FGV-SP', 'Simulado FGV-RJ', 'Revisão final'] },
    ],
  },
  {
    id: 'insper',
    titulo: 'Preparatório Insper',
    vestibular: 'Insper',
    vestibularId: 'insper',
    emoji: '💼',
    cor: '#6941C6',
    descricao: 'Preparação para o processo seletivo do Insper com foco em raciocínio quantitativo, inglês avançado e perfil comportamental.',
    nivel: 'Avançado',
    totalAulas: 70,
    materias: ['Matemática', 'Inglês', 'Português', 'Raciocínio Lógico'],
    modulos: [
      { titulo: 'Módulo 1 — Processo Insper', aulas: ['Formato do processo seletivo', 'Perfil esperado pelo Insper'] },
      { titulo: 'Módulo 2 — Matemática e Raciocínio', aulas: ['Matemática avançada', 'Raciocínio lógico e quantitativo'] },
      { titulo: 'Módulo 3 — Inglês Avançado', aulas: ['Leitura em inglês', 'Interpretação e vocabulário acadêmico'] },
      { titulo: 'Módulo 4 — Simulados Insper', aulas: ['Simulado completo 1', 'Revisão e análise', 'Simulado completo 2'] },
    ],
  },
  {
    id: 'santa-casa',
    titulo: 'Preparatório Santa Casa SP — Medicina',
    vestibular: 'Santa Casa SP',
    vestibularId: 'santa-casa',
    emoji: '🏥',
    cor: '#1687E8',
    descricao: 'Preparação intensiva para o vestibular de Medicina da Faculdade de Ciências Médicas da Santa Casa de São Paulo, com foco em biologia e química avançadas.',
    nivel: 'Avançado — Medicina',
    totalAulas: 95,
    materias: ['Biologia', 'Química', 'Física', 'Matemática', 'Português'],
    modulos: [
      { titulo: 'Módulo 1 — Vestibular Medicina Santa Casa', aulas: ['Perfil da prova', 'O que é cobrado em Medicina', 'Estratégia para candidatos à Medicina'] },
      { titulo: 'Módulo 2 — Biologia Médica', aulas: ['Biologia celular e molecular avançada', 'Fisiologia humana completa', 'Genética e hereditariedade', 'Microbiologia e imunologia', 'Embriologia'] },
      { titulo: 'Módulo 3 — Química', aulas: ['Química orgânica aprofundada', 'Bioquímica introdutória', 'Equilíbrio químico e pH'] },
      { titulo: 'Módulo 4 — Física e Matemática', aulas: ['Óptica e eletricidade', 'Mecânica aplicada', 'Matemática para Medicina'] },
      { titulo: 'Módulo 5 — Simulados Santa Casa', aulas: ['Simulado 1', 'Correção comentada', 'Simulado 2', 'Revisão final'] },
    ],
  },
  {
    id: 'puc-sp',
    titulo: 'Preparatório PUC-SP',
    vestibular: 'PUC-SP',
    vestibularId: 'puc-sp',
    emoji: '🎓',
    cor: '#A78BFA',
    descricao: 'Foco em interpretação crítica, redação dissertativa e conhecimentos gerais cobrados no vestibular tradicional da PUC-SP.',
    nivel: 'Intermediário',
    totalAulas: 68,
    materias: ['Português', 'Redação', 'História', 'Geografia', 'Matemática', 'Biologia', 'Química', 'Física', 'Inglês'],
    modulos: [
      { titulo: 'Módulo 1 — Perfil PUC-SP', aulas: ['Formato e critérios da banca', 'Estratégia de leitura rápida', 'Redação PUC-SP'] },
      { titulo: 'Módulo 2 — Humanas & Linguagens', aulas: ['História contemporânea e Brasil', 'Geopolítica atual', 'Literatura e interpretação crítica'] },
      { titulo: 'Módulo 3 — Matemática & Natureza', aulas: ['Matemática contextualizada', 'Biologia e saúde', 'Química e física essenciais'] },
      { titulo: 'Módulo 4 — Simulados PUC-SP', aulas: ['Simulado completo 1', 'Correção comentada', 'Simulado completo 2'] },
    ],
  },
  {
    id: 'mackenzie',
    titulo: 'Preparatório Mackenzie',
    vestibular: 'Mackenzie',
    vestibularId: 'mackenzie',
    emoji: '🏛️',
    cor: '#D97732',
    descricao: 'Preparação direcionada para o vestibular do Mackenzie, equilibrando exatas, interpretação de texto e redação objetiva.',
    nivel: 'Intermediário',
    totalAulas: 64,
    materias: ['Português', 'Redação', 'Matemática', 'Física', 'Química', 'Biologia', 'História', 'Geografia', 'Inglês'],
    modulos: [
      { titulo: 'Módulo 1 — Estrutura Mackenzie', aulas: ['Guia da prova Mackenzie', 'Gestão de tempo por caderno', 'Critérios de redação'] },
      { titulo: 'Módulo 2 — Exatas & Raciocínio', aulas: ['Funções e geometria', 'Mecânica e eletricidade', 'Química geral e orgânica'] },
      { titulo: 'Módulo 3 — Linguagens & Humanas', aulas: ['Gramática e interpretação', 'História e atualidades', 'Inglês instrumental'] },
      { titulo: 'Módulo 4 — Simulados Mackenzie', aulas: ['Simulado completo 1', 'Revisão de erros frequentes'] },
    ],
  },
  {
    id: 'unifesp',
    titulo: 'Preparatório UNIFESP — Misto',
    vestibular: 'UNIFESP',
    vestibularId: 'unifesp',
    emoji: '💊',
    cor: '#20A477',
    descricao: 'Foco na prova específica da UNIFESP (Língua Portuguesa, Língua Inglesa, Redação e Discursivas de Biologia, Química, Física e Matemática).',
    nivel: 'Avançado',
    totalAulas: 80,
    materias: ['Biologia', 'Química', 'Física', 'Matemática', 'Português', 'Inglês', 'Redação'],
    modulos: [
      { titulo: 'Módulo 1 — Sistema Misto UNIFESP', aulas: ['Integração ENEM + Prova Específica', 'Redação UNIFESP: estrutura discursiva', 'Como responder questões analítico-expositivas'] },
      { titulo: 'Módulo 2 — Biologia & Química Avançadas', aulas: ['Fisiologia e citologia discursiva', 'Genética molecular', 'Estequiometria e equilíbrio químico', 'Química orgânica funcional'] },
      { titulo: 'Módulo 3 — Física, Matemática & Inglês', aulas: ['Física experimental e gráficos', 'Funções e probabilidade', 'Inglês acadêmico'] },
      { titulo: 'Módulo 4 — Simulados UNIFESP', aulas: ['Simulado Dia 1 (PT/EN/Red)', 'Simulado Dia 2 (Discursivas)', 'Revisão comentada'] },
    ],
  },
  {
    id: 'fmabc',
    titulo: 'Preparatório FMABC — Medicina',
    vestibular: 'FMABC',
    vestibularId: 'fmabc',
    emoji: '🩺',
    cor: '#E04F91',
    descricao: 'Treinamento específico para a banca Vunesp aplicada à Medicina da Faculdade de Medicina do ABC, com ênfase em 2ª fase discursiva.',
    nivel: 'Avançado — Medicina',
    totalAulas: 72,
    materias: ['Biologia', 'Química', 'Física', 'Matemática', 'Português', 'Redação'],
    modulos: [
      { titulo: 'Módulo 1 — Banca Vunesp Medicina', aulas: ['Padrão Vunesp de cobrança', 'Redação nota máxima Vunesp', 'Estratégia para notas de corte altas'] },
      { titulo: 'Módulo 2 — Discursivas de Saúde', aulas: ['Biologia humana e bioquímica', 'Química aplicada à saúde', 'Resolução passo a passo Vunesp'] },
      { titulo: 'Módulo 3 — Simulados FMABC', aulas: ['Simulado 1 (Objetiva + Discursiva)', 'Simulado 2 completo', 'Revisão final'] },
    ],
  },
];

// ─────────────────────────────────────────────
// PROGRESSO LOCAL (simulado por localStorage)
// ─────────────────────────────────────────────
const LS_PROGRESSO_KEY = 'vp_cursos_progresso';

function carregarProgresso() {
  try {
    return JSON.parse(localStorage.getItem(LS_PROGRESSO_KEY) || '{}');
  } catch { return {}; }
}

function salvarProgresso(progresso) {
  try { localStorage.setItem(LS_PROGRESSO_KEY, JSON.stringify(progresso)); } catch {}
}

function alternarAulaConcluida(cursoId, moduloIdx, aulaIdx) {
  const p = carregarProgresso();
  if (!p[cursoId]) p[cursoId] = {};
  if (!p[cursoId].aulas) p[cursoId].aulas = {};
  const key = `${moduloIdx}_${aulaIdx}`;
  if (p[cursoId].aulas[key]) {
    delete p[cursoId].aulas[key];
  } else {
    p[cursoId].aulas[key] = true;
  }
  p[cursoId].ultimaAtualizacao = Date.now();
  salvarProgresso(p);
}

function getProgressoCurso(cursoId) {
  const p = carregarProgresso();
  const cp = p[cursoId];
  if (!cp || !cp.aulas) return 0;
  const curso = CATALOGO_CURSOS.find(c => c.id === cursoId);
  if (!curso) return 0;
  const totalAulas = curso.modulos.reduce((acc, m) => acc + m.aulas.length, 0);
  const concluidas = Object.keys(cp.aulas).length;
  return totalAulas > 0 ? Math.round((concluidas / totalAulas) * 100) : 0;
}

function isCursoIniciado(cursoId) {
  const p = carregarProgresso();
  return !!(p[cursoId] && Object.keys(p[cursoId].aulas || {}).length > 0);
}

// ─────────────────────────────────────────────
// RENDERIZAÇÃO
// ─────────────────────────────────────────────
function renderCursoCard(curso, progresso) {
  const pct = progresso;
  const iniciado = pct > 0;
  return `
    <div class="curso-card" data-curso-id="${curso.id}" role="button" tabindex="0" aria-label="Abrir curso ${curso.titulo}">
      <div class="curso-card-banner" style="background:linear-gradient(135deg, ${curso.cor}22, ${curso.cor}44);">
        ${curso.emoji}
      </div>
      <div class="curso-card-body">
        <div class="curso-card-vestibular">${curso.vestibular}</div>
        <div class="curso-card-titulo">${curso.titulo}</div>
        <div class="curso-card-desc">${curso.descricao}</div>
        <div class="curso-card-footer">
          <div class="curso-card-progress-wrap">
            <div class="curso-card-progress-label">${iniciado ? pct + '% concluído' : curso.totalAulas + ' aulas · ' + curso.nivel}</div>
            ${iniciado ? `<div class="curso-card-progress-bar"><div class="curso-card-progress-fill" style="width:${pct}%;background:${curso.cor};"></div></div>` : ''}
          </div>
          <button class="btn btn-primary curso-card-btn">${iniciado ? '▶ Continuar' : '🚀 Iniciar'}</button>
        </div>
      </div>
    </div>
  `;
}

function abrirModalCurso(cursoId, openModulos = new Set(['0'])) {
  const curso = CATALOGO_CURSOS.find(c => c.id === cursoId);
  if (!curso) return;
  const progresso = carregarProgresso();
  const cp = progresso[cursoId]?.aulas || {};

  document.getElementById('modal-curso-titulo').textContent = `${curso.emoji} ${curso.titulo}`;

  const pct = getProgressoCurso(cursoId);
  const totalAulasCount = curso.modulos.reduce((acc, m) => acc + m.aulas.length, 0);
  const concluidas = Object.keys(cp).length;

  document.getElementById('modal-curso-body').innerHTML = `
    <div style="padding-top:16px;">
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">
        <span style="background:var(--glass-bg);border:1px solid var(--border-color);border-radius:var(--radius-full);padding:4px 12px;font-size:0.78rem;font-weight:600;">${curso.vestibular}</span>
        <span style="background:var(--glass-bg);border:1px solid var(--border-color);border-radius:var(--radius-full);padding:4px 12px;font-size:0.78rem;font-weight:600;">${curso.nivel}</span>
        <span style="background:var(--glass-bg);border:1px solid var(--border-color);border-radius:var(--radius-full);padding:4px 12px;font-size:0.78rem;font-weight:600;">${totalAulasCount} aulas</span>
      </div>
      <p style="font-size:0.88rem;color:var(--text-secondary);margin:0 0 16px;line-height:1.6;">${curso.descricao}</p>

      <div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:var(--radius-md);padding:14px;margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-weight:700;font-size:0.88rem;">Seu progresso</span>
          <span style="font-weight:800;font-size:1.1rem;color:var(--color-primary-400);">${pct}%</span>
        </div>
        <div style="height:8px;background:var(--border-color);border-radius:var(--radius-full);overflow:hidden;">
          <div style="height:100%;width:${pct}%;background:${curso.cor};border-radius:var(--radius-full);transition:width .4s;"></div>
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:6px;font-size:0.75rem;color:var(--text-secondary);">
          <span>${concluidas} aulas concluídas</span><span>${totalAulasCount} total</span>
        </div>
      </div>

      <div style="font-weight:800;font-size:0.88rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-secondary);margin-bottom:10px;">📚 Matérias</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:20px;">
        ${curso.materias.map(m => `<span style="background:var(--glass-bg);border:1px solid var(--border-color);border-radius:var(--radius-sm);padding:3px 10px;font-size:0.76rem;">${m}</span>`).join('')}
      </div>

      <div style="font-weight:800;font-size:0.88rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-secondary);margin-bottom:10px;">🗂️ Módulos e Aulas</div>
      <div id="modulos-lista">
        ${curso.modulos.map((mod, mi) => {
          const todasConcluidas = mod.aulas.every((_, ai) => cp[`${mi}_${ai}`]);
          const isOpen = openModulos.has(String(mi));
          return `
            <div class="modulo-item">
              <div class="modulo-header" data-modulo="${mi}">
                <span style="font-size:0.88rem;font-weight:700;">${todasConcluidas ? '✅' : '📂'} ${mod.titulo}</span>
                <span style="font-size:0.75rem;color:var(--text-secondary);">${mod.aulas.filter((_, ai) => cp[`${mi}_${ai}`]).length}/${mod.aulas.length} ▾</span>
              </div>
              <div class="modulo-aulas ${isOpen ? 'open' : ''}" id="modulo-aulas-${mi}">
                ${mod.aulas.map((aula, ai) => {
                  const done = !!cp[`${mi}_${ai}`];
                  return `<div class="aula-item" data-curso="${cursoId}" data-modulo="${mi}" data-aula="${ai}">
                    <span class="aula-status">${done ? '✅' : '⬜'}</span>
                    <span>${aula}</span>
                  </div>`;
                }).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  // Eventos dos módulos (accordion)
  document.querySelectorAll('.modulo-header').forEach(h => {
    h.addEventListener('click', () => {
      const idx = h.dataset.modulo;
      const aulasDiv = document.getElementById(`modulo-aulas-${idx}`);
      aulasDiv?.classList.toggle('open');
    });
  });

  // Marcar/desmarcar aula preservando módulos abertos
  document.querySelectorAll('.aula-item').forEach(item => {
    item.addEventListener('click', () => {
      const { curso: cId, modulo, aula } = item.dataset;
      const abertos = new Set();
      document.querySelectorAll('.modulo-aulas.open').forEach(el => {
        abertos.add(el.id.replace('modulo-aulas-', ''));
      });
      abertos.add(String(modulo));
      alternarAulaConcluida(cId, modulo, aula);
      abrirModalCurso(cId, abertos); // re-render mantendo abertos
      renderizarPagina(); // atualizar cards
    });
  });

  document.getElementById('modal-curso-overlay').style.display = 'flex';
}

// ─────────────────────────────────────────────
// FILTRAGEM
// ─────────────────────────────────────────────
function filtrarCursos() {
  const q = document.getElementById('busca-curso')?.value.toLowerCase() || '';
  const v = document.getElementById('filtro-vestibular')?.value || '';
  const s = document.getElementById('filtro-status')?.value || '';

  return CATALOGO_CURSOS.filter(curso => {
    const matchQ = !q || curso.titulo.toLowerCase().includes(q) || curso.vestibular.toLowerCase().includes(q) || curso.materias.some(m => m.toLowerCase().includes(q));
    const matchV = !v || curso.vestibularId === v;
    const pct = getProgressoCurso(curso.id);
    const iniciado = pct > 0;
    const concluido = pct === 100;
    let matchS = true;
    if (s === 'em-andamento') matchS = iniciado && !concluido;
    if (s === 'disponivel') matchS = !iniciado;
    if (s === 'concluido') matchS = concluido;
    return matchQ && matchV && matchS;
  });
}

function renderizarPagina() {
  const cursosFiltrados = filtrarCursos();
  const emAndamento = cursosFiltrados.filter(c => { const p = getProgressoCurso(c.id); return p > 0 && p < 100; });
  const restantes = cursosFiltrados.filter(c => { const p = getProgressoCurso(c.id); return p === 0 || p === 100; });

  const gridAndamento = document.getElementById('grid-em-andamento');
  const secAndamento = document.getElementById('sec-em-andamento');
  const gridCatalogo = document.getElementById('grid-catalogo');

  if (gridAndamento) {
    if (emAndamento.length > 0) {
      secAndamento.style.display = '';
      gridAndamento.innerHTML = emAndamento.map(c => renderCursoCard(c, getProgressoCurso(c.id))).join('');
    } else {
      secAndamento.style.display = 'none';
    }
  }

  if (gridCatalogo) {
    gridCatalogo.innerHTML = restantes.length > 0
      ? restantes.map(c => renderCursoCard(c, getProgressoCurso(c.id))).join('')
      : '<div style="padding:40px;text-align:center;color:var(--text-secondary);">Nenhum curso encontrado com esses filtros.</div>';
  }

  // Eventos dos cards
  document.querySelectorAll('.curso-card').forEach(card => {
    card.addEventListener('click', () => abrirModalCurso(card.dataset.cursoId));
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') abrirModalCurso(card.dataset.cursoId); });
  });
}

// ─────────────────────────────────────────────
// INICIALIZAÇÃO
// ─────────────────────────────────────────────
function iniciarCursos() {
  renderizarPagina();

  // Filtros
  document.getElementById('busca-curso')?.addEventListener('input', renderizarPagina);
  document.getElementById('filtro-vestibular')?.addEventListener('change', renderizarPagina);
  document.getElementById('filtro-status')?.addEventListener('change', renderizarPagina);

  // Modal fechar
  document.getElementById('modal-curso-fechar')?.addEventListener('click', () => {
    document.getElementById('modal-curso-overlay').style.display = 'none';
  });
  document.getElementById('modal-curso-overlay')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) e.currentTarget.style.display = 'none';
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      document.getElementById('modal-curso-overlay').style.display = 'none';
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', iniciarCursos);
} else {
  iniciarCursos();
}
