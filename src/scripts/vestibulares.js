import { iniciarNotificacoes } from './notificacoes-global.js';
import { iniciarBusca } from './busca-global.js';
import { supabase } from '../lib/supabaseClient.js';
import { exigirAutenticacao } from '../lib/authGuard.js';
import { obterPlanoUsuario, hasFeature, hasPlanAccess, isUltimate } from '../lib/permissions.js';
import vestibularesOficiaisData from '../data/vestibulares.json';

const vestibularesListaEl = document.getElementById('vestibulares-lista');
const filtroTreineiroEl = document.getElementById('filtro-materias-treineiro');
const aulasListaEl = document.getElementById('aulas-lista');
const pesquisaListaEl = document.getElementById('pesquisa-lista');
const modalAula = document.getElementById('modal-aula');

let aulasCache = [];
let vestibularesCache = [];
let materiaAtivaTreineiro = 'todas';
let planoUsuarioInfo = { nome: 'free', ordem: 0, isUltimate: false };

// Curadoria manual dos assuntos que mais caem em cada vestibular, com base no
// perfil conhecido de cada prova (não é estatística oficial — pra ajustar,
// basta editar os títulos nas listas abaixo). Cada vestibular mostra ~3
// assuntos por matéria, os que essa prova historicamente mais cobra.
const ASSUNTOS_POR_VESTIBULAR = {
  'ENEM 2026': [
    'Ecologia: cadeias e teias alimentares',
    'Genética molecular: DNA, RNA e biotecnologia',
    'Citologia: as partes da célula que mais caem',
    'Cinemática: velocidade e aceleração no dia a dia',
    'As três Leis de Newton sem decoreba',
    'Eletricidade básica: corrente, tensão e resistência',
    'Urbanização brasileira e seus problemas',
    'Globalização e blocos econômicos',
    'Mudanças climáticas e meio ambiente: o tema que mais cresce nas provas',
    'Era Vargas: por que cai tanto no ENEM',
    'Guerra Fria e o Brasil: como isso nos afetou',
    'Ditadura Militar brasileira: contexto, resistência e redemocratização',
    'Funções: o que são e pra que servem',
    'Porcentagem e juros: as contas do dia a dia',
    'Probabilidade e estatística: a matemática das chances',
    'Interpretação de texto: como não cair em pegadinha',
    'Figuras de linguagem mais cobradas no ENEM',
    'Gêneros textuais e coesão: como os textos se conectam',
    'Estequiometria: a "regra de três" da química',
    'Ligações químicas: por que os átomos se juntam',
    'Funções orgânicas: reconhecendo pelo grupo funcional',
    'Estrutura da redação nota 1000 do ENEM',
    'Repertório sociocultural: como usar sem enfeitar à toa',
    'Proposta de intervenção: como fechar a redação com nota alta',
  ],
  'Fuvest 2027 (USP)': [
    'Citologia: as partes da célula que mais caem',
    'Evolução: como Darwin explica a diversidade da vida',
    'Fisiologia humana: como o corpo funciona por dentro',
    'Óptica geométrica: como a luz forma as imagens que vemos',
    'Termologia: calor, temperatura e as leis dos gases',
    'Eletromagnetismo: campo magnético e indução na prática',
    'Cartografia: como ler mapas, escalas e projeções',
    'Geopolítica mundial: conflitos e blocos de poder',
    'População e demografia: como os países crescem (ou não)',
    'Idade Moderna: das Grandes Navegações ao Iluminismo',
    'Brasil Colônia: como começou a história do país',
    'Revolução Industrial: o que mudou no mundo do trabalho',
    'Geometria espacial: volumes e áreas de sólidos',
    'Trigonometria: seno, cosseno e tangente sem decoreba',
    'Geometria analítica: retas e circunferências no plano cartesiano',
    'Literatura brasileira: os principais movimentos literários',
    'Gramática: sintaxe e morfologia que mais caem na prova',
    'Interpretação de texto: como não cair em pegadinha',
    'Equilíbrio químico: quando a reação não para, mas se estabiliza',
    'Funções orgânicas: reconhecendo pelo grupo funcional',
    'Eletroquímica: pilhas e eletrólise explicadas',
    'Estrutura da redação nota 1000 do ENEM',
    'Coesão e coerência: o que faz o texto "fluir"',
    'Repertório sociocultural: como usar sem enfeitar à toa',
  ],
  'Vestibular Unicamp 2027': [
    'Leis de Mendel: a base da genética',
    'Ecologia: cadeias e teias alimentares',
    'Zoologia: os grandes grupos de animais e suas características',
    'Termologia: calor, temperatura e as leis dos gases',
    'Ondulatória: o que ondas sonoras e de água têm em comum',
    'Trabalho e energia: a física por trás do movimento',
    'População e demografia: como os países crescem (ou não)',
    'Geopolítica mundial: conflitos e blocos de poder',
    'Globalização e blocos econômicos',
    'História da América: colonização espanhola e independências',
    'História da África: dos reinos antigos à diáspora',
    'Guerra Fria e o Brasil: como isso nos afetou',
    'Funções: o que são e pra que servem',
    'Probabilidade e estatística: a matemática das chances',
    'Progressões: PA e PG na prática',
    'Gêneros textuais e coesão: como os textos se conectam',
    'Literatura brasileira: os principais movimentos literários',
    'Interpretação de texto: como não cair em pegadinha',
    'Soluções: concentração, diluição e misturas',
    'Química ambiental: poluição e sustentabilidade na prova',
    'Estequiometria: a "regra de três" da química',
    'Gêneros textuais na redação: além da dissertação',
    'Repertório sociocultural: como usar sem enfeitar à toa',
    'Coesão e coerência: o que faz o texto "fluir"',
  ],
  'Vestibular Unesp 2027': [
    'Botânica: como as plantas vivem e se reproduzem',
    'Fisiologia humana: como o corpo funciona por dentro',
    'Ecologia: cadeias e teias alimentares',
    'Cinemática: velocidade e aceleração no dia a dia',
    'Eletricidade básica: corrente, tensão e resistência',
    'As três Leis de Newton sem decoreba',
    'Urbanização brasileira e seus problemas',
    'Climas e vegetação do Brasil',
    'Biomas: as paisagens naturais do Brasil e do mundo',
    'Brasil Colônia: como começou a história do país',
    'Era Vargas: por que cai tanto no ENEM',
    'Revolução Industrial: o que mudou no mundo do trabalho',
    'Geometria plana: áreas e perímetros na prática',
    'Porcentagem e juros: as contas do dia a dia',
    'Funções: o que são e pra que servem',
    'Gramática: sintaxe e morfologia que mais caem na prova',
    'Interpretação de texto: como não cair em pegadinha',
    'Figuras de linguagem mais cobradas no ENEM',
    'Funções orgânicas: reconhecendo pelo grupo funcional',
    'Ligações químicas: por que os átomos se juntam',
    'Ácidos, bases e pH: a química do dia a dia',
    'Estrutura da redação nota 1000 do ENEM',
    'Coesão e coerência: o que faz o texto "fluir"',
    'Repertório sociocultural: como usar sem enfeitar à toa',
  ],
  'Vestibular PUC-Campinas': [
    'Ecologia: cadeias e teias alimentares',
    'Citologia: as partes da célula que mais caem',
    'Zoologia: os grandes grupos de animais e suas características',
    'Cinemática: velocidade e aceleração no dia a dia',
    'Eletricidade básica: corrente, tensão e resistência',
    'Óptica geométrica: como a luz forma as imagens que vemos',
    'Urbanização brasileira e seus problemas',
    'Globalização e blocos econômicos',
    'Cartografia: como ler mapas, escalas e projeções',
    'Era Vargas: por que cai tanto no ENEM',
    'Revolução Industrial: o que mudou no mundo do trabalho',
    'Guerra Fria e o Brasil: como isso nos afetou',
    'Funções: o que são e pra que servem',
    'Porcentagem e juros: as contas do dia a dia',
    'Geometria plana: áreas e perímetros na prática',
    'Interpretação de texto: como não cair em pegadinha',
    'Gramática: sintaxe e morfologia que mais caem na prova',
    'Figuras de linguagem mais cobradas no ENEM',
    'Estequiometria: a "regra de três" da química',
    'Funções orgânicas: reconhecendo pelo grupo funcional',
    'Soluções: concentração, diluição e misturas',
    'Estrutura da redação nota 1000 do ENEM',
    'Repertório sociocultural: como usar sem enfeitar à toa',
    'Coesão e coerência: o que faz o texto "fluir"',
  ],
};

async function iniciar() {
  const session = await exigirAutenticacao();
  if (!session) return;
  const userId = session.user.id;

  // 1. O plano do usuário DEVE ser obtido primeiro para que nenhum bloqueio incorreto
  // seja renderizado durante a carga de aulas e vestibulares.
  planoUsuarioInfo = await obterPlanoUsuario(userId);

  // 2. Aplica travas nas abas conforme o plano
  aplicarTravaAbas();
  configurarTabs();
  configurarModal();

  // 3. Carrega dados já com o planoUsuarioInfo estabelecido
  const [materiasResult] = await Promise.all([
    supabase.from('materias').select('id, nome, cor').order('ordem'),
    carregarVestibulares(),
    carregarAulas(),
  ]);

  renderFiltroTreineiro(materiasResult.data || []);
  renderPesquisaVestibulares();
  iniciarNotificacoes(userId);
}

/* ===== Plano do usuário / trava de acesso ===== */

const NOME_PLANO_PARA_TREINEIRO = 'Pro';
const NOME_PLANO_PARA_ASSUNTO = 'Ultimate';

function nivelLibera(nivelMinimoNecessario) {
  // Ultimate sempre tem acesso total a todos os recursos
  if (isUltimate(planoUsuarioInfo.ordem) || planoUsuarioInfo.isUltimate) return true;

  if (nivelMinimoNecessario === 'sp_treineiro') {
    // Exige no mínimo PRO (ordem 2) — Pro e Ultimate liberados!
    return hasPlanAccess(planoUsuarioInfo.ordem, 2);
  }
  if (nivelMinimoNecessario === 'completo') {
    // Exige no mínimo ULTIMATE (ordem 3)
    return hasPlanAccess(planoUsuarioInfo.ordem, 3);
  }
  return true;
}

// Adiciona o cadeado visual nas abas "Sou treineiro" e "Por assunto"
// quando o plano do usuário não libera aquele nível, e bloqueia o clique
// nelas, mostrando um aviso de upgrade no lugar do conteúdo.
function aplicarTravaAbas() {
  const tabTreineiro = document.querySelector('.tab-btn[data-tab="treineiro"]');
  const tabPesquisa = document.querySelector('.tab-btn[data-tab="pesquisa"]');

  if (tabTreineiro && !nivelLibera('sp_treineiro')) {
    tabTreineiro.innerHTML = `🔒 Sou treineiro`;
    tabTreineiro.dataset.bloqueado = 'true';
    tabTreineiro.dataset.planoNecessario = NOME_PLANO_PARA_TREINEIRO;
  }

  if (tabPesquisa && !nivelLibera('completo')) {
    tabPesquisa.innerHTML = `🔒 Por assunto`;
    tabPesquisa.dataset.bloqueado = 'true';
    tabPesquisa.dataset.planoNecessario = NOME_PLANO_PARA_ASSUNTO;
  }
}

function renderBloqueioPlano(nomePlano) {
  return `
    <div class="card" style="text-align:center; padding:40px 24px;">
      <div style="font-size:2rem; margin-bottom:12px;">🔒</div>
      <h3 style="margin-bottom:8px;">Disponível no plano ${nomePlano}</h3>
      <p style="color:var(--text-secondary); font-size:.9rem; margin-bottom:20px;">
        Assine o plano ${nomePlano} pra desbloquear esse conteúdo e continuar se preparando com tudo que o Vestibular+ oferece.
      </p>
      <a class="link-btn primary" href="./precos.html">Ver planos ↗</a>
    </div>
  `;
}

/* ===== Vestibulares ===== */

async function carregarVestibulares() {
  let dataFinal = [];

  try {
    const { data, error } = await supabase
      .from('vestibulares')
      .select('id, nome, instituicao, cidade, estado, tipo_prova, inscricao_inicio, inscricao_fim, data_prova, descricao, link_oficial, link_edital, aceita_treineiro')
      .order('data_prova', { ascending: true, nullsFirst: false });

    if (!error && data && data.length) {
      dataFinal = data;
    }
  } catch (_) {}

  // Complementa o banco com os vestibulares do catálogo oficial, sem duplicar
  // quando a linha cadastrada já representa a mesma instituição e edição.
  try {
    const dadosOficiais = vestibularesOficiaisData?.vestibulares || [];
    const normalizarChave = valor => String(valor || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '');

    const oficiaisFaltantes = dadosOficiais.filter(v => {
      const nomeBase = normalizarChave(v.sigla || v.nome);
      const edicao = normalizarChave(v.edicao);
      return !dataFinal.some(registro => {
        if (registro.id === v.id) return true;
        const nomeExistente = normalizarChave(registro.nome);
        const mesmaInstituicao = nomeBase && nomeExistente.includes(nomeBase);
        const mesmaEdicao = !edicao || nomeExistente.includes(edicao);
        return mesmaInstituicao && mesmaEdicao;
      });
    }).map(v => ({
      id: v.id,
      nome: `${v.nome} ${v.edicao}`,
      instituicao: v.instituicao,
      cidade: 'São Paulo',
      estado: 'SP',
      tipo_prova: v.primeira_fase?.total_questoes ? `${v.primeira_fase.total_questoes} questões (${v.primeira_fase.duracao_horas}h)` : 'A confirmar',
      inscricao_inicio: v.inscricoes?.inicio,
      inscricao_fim: v.inscricoes?.fim,
      data_prova: v.primeira_fase?.data,
      descricao: v.nota_importante ? `${v.descricao} ⚠️ ${v.nota_importante}` : v.descricao,
      link_oficial: v.website_oficial,
      link_edital: v.fonte,
      aceita_treineiro: true
    }));
    dataFinal.push(...oficiaisFaltantes);
  } catch (err) {
    console.warn('[vestibulares] Erro ao processar dados de vestibulares:', err);
  }

  if (!dataFinal.length) {
    vestibularesListaEl.innerHTML = `<p class="empty-state">Nenhum vestibular cadastrado ainda.</p>`;
    return;
  }

  // Prioriza edições futuras; mantém as anteriores visíveis para consulta,
  // com status explícito de prova já realizada.
  const inicioHoje = new Date();
  inicioHoje.setHours(0, 0, 0, 0);
  const obterDataProva = item => item.data_prova ? new Date(item.data_prova + 'T00:00:00') : null;
  dataFinal.sort((a, b) => {
    const dataA = obterDataProva(a);
    const dataB = obterDataProva(b);
    const futuraA = Boolean(dataA && !Number.isNaN(dataA.getTime()) && dataA >= inicioHoje);
    const futuraB = Boolean(dataB && !Number.isNaN(dataB.getTime()) && dataB >= inicioHoje);
    if (futuraA !== futuraB) return futuraA ? -1 : 1;
    if (futuraA && futuraB) return dataA - dataB;
    if (dataA && dataB) return dataB - dataA;
    return dataA ? -1 : dataB ? 1 : 0;
  });

  vestibularesCache = dataFinal;
  vestibularesListaEl.innerHTML = dataFinal.map(v => renderVestibularCard(v)).join('');
}

function renderVestibularCard(v) {
  const hoje = new Date();
  const inscInicio = v.inscricao_inicio ? new Date(v.inscricao_inicio + 'T00:00:00') : null;
  const inscFim = v.inscricao_fim ? new Date(v.inscricao_fim + 'T23:59:59') : null;

  let statusHtml = '';
  if (inscInicio && inscFim) {
    if (hoje < inscInicio) {
      statusHtml = `<span class="status-pill status-em-breve">Inscrições abrem em ${formatarData(v.inscricao_inicio)}</span>`;
    } else if (hoje >= inscInicio && hoje <= inscFim) {
      statusHtml = `<span class="status-pill status-aberta">✅ Inscrições abertas até ${formatarData(v.inscricao_fim)}</span>`;
    } else {
      statusHtml = `<span class="status-pill status-encerrada">Inscrições encerradas</span>`;
    }
  }

  const dataProva = v.data_prova ? new Date(v.data_prova + 'T00:00:00') : null;
  const provaRealizada = dataProva && !Number.isNaN(dataProva.getTime()) && dataProva < new Date(new Date().setHours(0, 0, 0, 0));
  const statusProvaHtml = provaRealizada
    ? `<span class="status-pill status-encerrada">Edição concluída · confira a próxima edição no site oficial</span>`
    : '';

  const badgeTreineiro = v.aceita_treineiro
    ? `<span class="badge-treineiro">🎓 Aceita treineiros</span>`
    : '';

  return `
    <div class="card vestibular-card">
      <div class="vestibular-header">
        <div>
          <div class="vestibular-nome">${v.nome}</div>
          <div class="vestibular-inst">${v.instituicao}${v.cidade ? ' · ' + v.cidade : ''}</div>
        </div>
        ${badgeTreineiro}
      </div>

      ${statusHtml}
      ${statusProvaHtml}

      <div class="vestibular-datas">
        ${v.inscricao_inicio ? `<div class="data-item"><strong>Inscrições</strong><span>${formatarData(v.inscricao_inicio)} a ${formatarData(v.inscricao_fim)}</span></div>` : ''}
        ${v.data_prova ? `<div class="data-item"><strong>Prova</strong><span>${formatarData(v.data_prova)}</span></div>` : ''}
        ${v.tipo_prova ? `<div class="data-item"><strong>Formato</strong><span>${v.tipo_prova}</span></div>` : ''}
      </div>

      ${v.descricao ? `<p class="vestibular-desc">${v.descricao}</p>` : ''}

      <div class="vestibular-links">
        ${v.link_oficial ? `<a class="link-btn primary" href="${v.link_oficial}" target="_blank" rel="noopener">Site oficial ↗</a>` : ''}
        ${v.link_edital && v.link_edital !== v.link_oficial ? `<a class="link-btn" href="${v.link_edital}" target="_blank" rel="noopener">Edital ↗</a>` : ''}
      </div>
    </div>
  `;
}

function formatarData(dataStr) {
  if (!dataStr) return '';
  const data = new Date(dataStr + 'T00:00:00');
  return data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/* ===== Treineiro ===== */

function renderFiltroTreineiro(materias) {
  if (!nivelLibera('sp_treineiro')) return; // sem filtro pra quem não tem acesso

  const chipsHtml = materias.map(m => `<div class="chip" data-materia="${m.id}">${m.nome}</div>`).join('');
  filtroTreineiroEl.innerHTML = `<div class="chip active" data-materia="todas">Todas</div>${chipsHtml}`;

  filtroTreineiroEl.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      filtroTreineiroEl.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      materiaAtivaTreineiro = chip.dataset.materia;
      renderAulas();
    });
  });
}

async function carregarAulas() {
  const { data, error } = await supabase
    .from('treineiro_aulas')
    .select('id, titulo, explicacao, youtube_busca, materia_id, ordem, materias(nome, cor)')
    .order('ordem');

  if (error || !data) {
    aulasListaEl.innerHTML = `<p class="empty-state">Não deu pra carregar as aulas agora.</p>`;
    return;
  }

  aulasCache = data;
  renderAulas();
}

function renderAulas() {
  if (!nivelLibera('sp_treineiro')) {
    aulasListaEl.innerHTML = renderBloqueioPlano(NOME_PLANO_PARA_TREINEIRO);
    return;
  }

  const filtradas = materiaAtivaTreineiro === 'todas'
    ? aulasCache
    : aulasCache.filter(a => a.materia_id === materiaAtivaTreineiro);

  if (!filtradas.length) {
    aulasListaEl.innerHTML = `<p class="empty-state">Nenhuma aula nesse assunto ainda.</p>`;
    return;
  }

  aulasListaEl.innerHTML = filtradas.map(a => {
    const cor = a.materias?.cor || 'var(--color-primary-500, #7c3aed)';
    const bgCor = cor.startsWith('#') ? `${cor}22` : `color-mix(in srgb, ${cor} 15%, transparent)`;
    const nomeMateria = a.materias?.nome || 'Geral';
    return `
      <div class="card aula-card" data-id="${a.id}">
        <span class="aula-materia-tag" style="background:${bgCor}; color:${cor};">${nomeMateria}</span>
        <h4>${a.titulo}</h4>
        <p>${a.explicacao.slice(0, 80)}...</p>
      </div>
    `;
  }).join('');

  aulasListaEl.querySelectorAll('.aula-card').forEach(el => {
    el.addEventListener('click', () => abrirAula(el.dataset.id));
  });
}

async function abrirAula(id) {
  const aula = aulasCache.find(a => a.id === id);
  if (!aula) return;

  const cor = aula.materias?.cor || 'var(--color-primary-500, #7c3aed)';
  const bgCor = cor.startsWith('#') ? `${cor}22` : `color-mix(in srgb, ${cor} 15%, transparent)`;
  document.getElementById('aula-materia-tag').textContent = aula.materias?.nome || 'Geral';
  document.getElementById('aula-materia-tag').style.background = bgCor;
  document.getElementById('aula-materia-tag').style.color = cor;
  document.getElementById('aula-titulo').textContent = aula.titulo;
  document.getElementById('aula-explicacao').textContent = aula.explicacao;

  modalAula.classList.add('open');

  const videosEl = document.getElementById('aula-videos');
  videosEl.innerHTML = `<p class="empty-state" style="grid-column:1/-1;">Buscando vídeos...</p>`;
  const videos = await buscarVideosYoutube(aula.youtube_busca || aula.titulo);
  renderVideos(videos);

  const exerciciosEl = document.getElementById('aula-exercicios');
  exerciciosEl.innerHTML = `<p class="empty-state">Carregando exercícios...</p>`;
  await renderExercicios(aula.id);
}

function renderVideos(videos) {
  const videosEl = document.getElementById('aula-videos');
  if (!videos.length) {
    videosEl.innerHTML = `<p class="empty-state" style="grid-column:1/-1;">Não encontramos vídeos agora. Tenta de novo mais tarde.</p>`;
    return;
  }
  videosEl.innerHTML = videos.map(v => `
    <a class="video-card" href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener">
      <img src="${v.thumb}" alt="${v.titulo}" />
      <div class="video-titulo">${v.titulo}</div>
      <div class="video-canal">${v.canal}</div>
    </a>
  `).join('');
}

async function buscarVideosYoutube(query) {
  const cacheKey = 'yt_busca_' + query;
  const cache = sessionStorage.getItem(cacheKey);
  if (cache) {
    try { return JSON.parse(cache); } catch (e) { /* ignora cache quebrado */ }
  }

  const apiKey = import.meta.env.VITE_YOUTUBE_API_KEY;
  if (!apiKey) {
    console.error('[YouTube] VITE_YOUTUBE_API_KEY não configurada.');
    return [];
  }

  try {
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=4&relevanceLanguage=pt&regionCode=BR&q=${encodeURIComponent(query)}&key=${apiKey}`;
    const res = await fetch(url);
    const data = await res.json();

    if (!data.items) {
      console.error('[YouTube] resposta sem items:', data);
      return [];
    }

    const videos = data.items.map(item => ({
      id: item.id.videoId,
      titulo: item.snippet.title,
      canal: item.snippet.channelTitle,
      thumb: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url,
    }));

    sessionStorage.setItem(cacheKey, JSON.stringify(videos));
    return videos;
  } catch (e) {
    console.error('[YouTube] erro na busca:', e);
    return [];
  }
}

async function renderExercicios(aulaId) {
  const exerciciosEl = document.getElementById('aula-exercicios');

  const { data, error } = await supabase
    .from('questoes')
    .select('id, enunciado, alternativas, resposta_correta, comentario')
    .eq('aula_id', aulaId);

  if (error || !data || !data.length) {
    exerciciosEl.innerHTML = `<p class="empty-state">Ainda não tem exercícios cadastrados pra esse assunto.</p>`;
    return;
  }

  const embaralhadas = [...data].sort(() => Math.random() - 0.5);

  exerciciosEl.innerHTML = embaralhadas.map((q, i) => {
  const alternativasHtml = (q.alternativas || []).map(alt => `
      <button class="alternativa-btn" data-letra="${alt.letra}" data-questao="${i}">
        <strong>${alt.letra})</strong> ${alt.texto}
      </button>
    `).join('');

    return `
      <div class="exercicio-item" data-questao-id="${q.id}">
        <div class="exercicio-enunciado">${q.enunciado}</div>
        <div data-alternativas="${i}">${alternativasHtml}</div>
        <div class="exercicio-comentario" id="comentario-${i}">${q.comentario || ''}</div>
      </div>
    `;
  }).join('');

  exerciciosEl.querySelectorAll('.alternativa-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = btn.dataset.questao;
      const questao = embaralhadas[idx];
      const grupo = exerciciosEl.querySelector(`[data-alternativas="${idx}"]`);
      const jaRespondeu = grupo.dataset.respondido === 'true';
      if (jaRespondeu) return;
      grupo.dataset.respondido = 'true';

      grupo.querySelectorAll('.alternativa-btn').forEach(b => {
        if (b.dataset.letra === questao.resposta_correta) {
          b.classList.add('correta');
        } else if (b === btn) {
          b.classList.add('errada');
        }
      });

      const comentarioEl = document.getElementById(`comentario-${idx}`);
      if (comentarioEl && comentarioEl.textContent.trim()) {
        comentarioEl.classList.add('show');
      }
    });
  });
}

/* ===== Por assunto (busca por vestibular) ===== */

function renderVestibularAssuntosCard(v) {
  const titulosCurados = ASSUNTOS_POR_VESTIBULAR[v.nome];
  const aulasEncontradas = titulosCurados
    ? aulasCache.filter(a => titulosCurados.includes(a.titulo))
    : aulasCache;

  if (!aulasEncontradas.length) {
    return `
      <div class="card vestibular-accordion">
        <div class="vestibular-accordion-header">
          <div>
            <div class="nome">${v.nome}</div>
            <div class="inst">${v.instituicao || ''}</div>
          </div>
        </div>
      </div>
    `;
  }

  const porMateria = {};
  aulasEncontradas.forEach(a => {
    const nomeMateria = a.materias?.nome || 'Geral';
    if (!porMateria[nomeMateria]) {
      porMateria[nomeMateria] = { cor: a.materias?.cor || 'var(--color-primary-500, #7c3aed)', itens: [] };
    }
    porMateria[nomeMateria].itens.push(a);
  });

  const gruposHtml = Object.entries(porMateria).map(([nomeMateria, grupo]) => `
    <div class="assunto-materia-grupo">
      <div class="assunto-materia-titulo" style="color:${grupo.cor};">${nomeMateria}</div>
      <div class="assunto-chip-list">
        ${grupo.itens.map(a => `<div class="assunto-chip" data-id="${a.id}">${a.titulo.split(':')[0]}</div>`).join('')}
      </div>
    </div>
  `).join('');

  return `
    <div class="card vestibular-accordion">
      <div class="vestibular-accordion-header">
        <div>
          <div class="nome">${v.nome}</div>
          <div class="inst">${v.instituicao || ''}</div>
        </div>
        <span class="vestibular-accordion-arrow">▾</span>
      </div>
      <div class="vestibular-accordion-body">${gruposHtml}</div>
    </div>
  `;
}

function renderPesquisaVestibulares() {
  if (!nivelLibera('completo')) {
    pesquisaListaEl.innerHTML = renderBloqueioPlano(NOME_PLANO_PARA_ASSUNTO);
    return;
  }

  if (!vestibularesCache.length) {
    pesquisaListaEl.innerHTML = `<p class="empty-state">Nenhum vestibular cadastrado ainda.</p>`;
    return;
  }

  pesquisaListaEl.innerHTML = vestibularesCache.map(v => renderVestibularAssuntosCard(v)).join('');

  pesquisaListaEl.querySelectorAll('.vestibular-accordion-header').forEach(header => {
    header.addEventListener('click', () => {
      header.closest('.vestibular-accordion').classList.toggle('open');
    });
  });

  pesquisaListaEl.querySelectorAll('.assunto-chip').forEach(chip => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      abrirAula(chip.dataset.id);
    });
  });
}

/* ===== Tabs e modal ===== */

function configurarTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    });
  });
}

function configurarModal() {
  document.getElementById('modal-aula-close').addEventListener('click', () => {
    modalAula.classList.remove('open');
  });
  modalAula.addEventListener('click', (e) => {
    if (e.target === modalAula) modalAula.classList.remove('open');
  });
}

iniciar();
iniciarBusca();
