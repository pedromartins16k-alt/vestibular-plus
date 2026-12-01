/**
 * dashboard.js — Centro de Comando do Aluno (Vestibular+)
 *
 * Integra e orquestra todos os 8 blocos de inteligência e progresso do aluno:
 * 1. Cabeçalho & Saudação Personalizada
 * 2. Contagem Regressiva Oficial Dinâmica
 * 3. Índice de Preparação Real (0 a 100)
 * 4. O Que Fazer Hoje (Recomendações Prioritárias Adaptativas)
 * 5. Progresso & Domínio por Matéria
 * 6. Revisões Espaçadas (Spaced Repetition / SM-2)
 * 7. Seu Desempenho (Horas, Taxa de Acerto %, Simulados, Streak)
 * 8. Seu Próximo Passo (Spotlight Central)
 */

import { iniciarNotificacoes } from './notificacoes-global.js';
import { supabase } from '../lib/supabaseClient.js';
import { exigirAutenticacao, sair } from '../lib/authGuard.js';
import { calcularProgressoNivel } from '../utils/xp.js';
import { iniciarBusca } from './busca-global.js';
import { verificarConquistas } from './conquistas.js';
import { aplicarCadeadosSidebar } from './plano-sidebar.js';
import { isUltimate, obterPlanoUsuario, PLAN_LIMITS } from '../lib/permissions.js';
import { getCache, setCache } from '../lib/cache.js';
import { lerObjetivo, abrirModalObjetivo, calcularDiasRestantes, formatarContagem } from './objetivo.js';
import { calcularIndicePreparacao, renderizarIndice } from '../utils/indice-preparacao.js';
import { lerRevisoesPendentes } from '../utils/revisao.js';

let currentUserId = null;
let isCarregandoCotas = false;
let ultimoFetchCotas = 0;
let canalCotasRealtime = null;
let planoUsuarioCache = null;

// Cache em memória de dados carregados
let dadosSessoesCache = [];
let dadosDiagnosticoCache = null;
let dadosRevisoesCache = [];

async function iniciarDashboard() {
  const session = await exigirAutenticacao();
  if (!session) return;
  const userId = session.user.id;
  currentUserId = userId;
  renderizarProjetosAluno(userId);

  document.getElementById('logout-btn')?.addEventListener('click', sair);

  // Data atual formatada no topo
  atualizarDataTopo();

  // Inicia Notificações
  iniciarNotificacoes(userId);

  // 1. PRIORIDADE ALTA: Carregar e renderizar Objetivo do Aluno e Contagem Regressiva
  const promessaObjetivo = inicializarPainelObjetivo(userId);

  // 2. PRIORIDADE ALTA: Carregar Perfil do Usuário (Nome, Nível, XP, Cadeados)
  const promessaPerfil = carregarPerfil(userId);

  // 3. PRIORIDADE ALTA: Carregar Sessões de Estudo & Estatísticas Reais
  const promessaSessoes = carregarEstatisticas(userId);

  // 4. PRIORIDADE MÉDIA: Carregar Diagnóstico e Revisões Espaçadas
  const promessaDiagnostico = carregarDiagnostico(userId);
  const promessaRevisoes = carregarRevisoes(userId);

  // 5. PRIORIDADE MÉDIA: Cotas de Recursos (Questões, Resumos, Chat, Simulados)
  promessaPerfil.then(perfil => {
    const planoNome = perfil?.planos?.nome;
    carregarCotasDisponiveis(userId, planoNome);
  });

  // 6. PRIORIDADE MÉDIA: Contagem de vestibulares no topbar
  carregarContagemVestibulares(promessaObjetivo);

  // 7. Renderiza Índice de Preparação, Recomendações e Matérias quando os dados chegarem
  Promise.allSettled([promessaSessoes, promessaDiagnostico, promessaRevisoes, promessaObjetivo]).then(
    ([resSessoes, resDiag, resRev, resObj]) => {
      const sessoes = resSessoes.status === 'fulfilled' ? resSessoes.value : [];
      const diag = resDiag.status === 'fulfilled' ? resDiag.value : null;
      const revisoes = resRev.status === 'fulfilled' ? resRev.value : [];
      const objetivo = resObj.status === 'fulfilled' ? resObj.value : null;

      dadosSessoesCache = sessoes;
      dadosDiagnosticoCache = diag;
      dadosRevisoesCache = revisoes;

      // Renderiza Bloco 3: Índice de Preparação
      atualizarIndicePreparacaoUI(sessoes, diag);

      // Renderiza Bloco 4: Recomendado para Hoje
      atualizarRecomendacoesHoje(sessoes, diag, revisoes, objetivo);

      // Renderiza Bloco 5: Progresso das Matérias
      carregarMateriasEProgresso(sessoes, diag);

      // Renderiza Bloco 8: Seu Próximo Passo
      atualizarProximoPasso(sessoes, diag, revisoes, objetivo);

      // Gerencia Onboarding para Aluno Novo
      gerenciarOnboarding(sessoes, objetivo, diag);
    }
  );

  // 8. Ranking Geral Top 5
  carregarRanking(userId);

  // 9. Gamificação, Meta Diária, Desafios Diários e Verificação de Conquistas
  Promise.allSettled([promessaPerfil, promessaSessoes]).then(([resPerfil, resSessoes]) => {
    const perfil = resPerfil.status === 'fulfilled' ? resPerfil.value : null;
    const sessoes = resSessoes.status === 'fulfilled' ? resSessoes.value : [];
    atualizarPainelGamificacaoEMeta(perfil, sessoes || []);
    verificarConquistas(userId, {
      sessoes: sessoes || [],
      metaDiaria: perfil?.meta_diaria_minutos || 60
    }).catch(err => console.warn('Erro em verificarConquistas:', err));
  });

  // 10. Realtime
  iniciarSincronizacaoRealtime(userId);
}

// ----------------------------------------------------------------
// BLOCO 1 & BLOCO 2: CABEÇALHO DO ALUNO & CONTAGEM REGRESSIVA
// ----------------------------------------------------------------

function atualizarDataTopo() {
  const elData = document.getElementById('data-hoje');
  if (!elData) return;
  const agora = new Date();
  try {
    const opcoes = { weekday: 'long', day: 'numeric', month: 'long' };
    const formatada = agora.toLocaleDateString('pt-BR', opcoes);
    elData.textContent = `📅 ${formatada.charAt(0).toUpperCase() + formatada.slice(1)}`;
  } catch (_) {
    elData.textContent = '📅 Hoje';
  }
}

async function inicializarPainelObjetivo(userId) {
  const btnAlterar = document.getElementById('btn-alterar-objetivo');
  if (btnAlterar) {
    btnAlterar.addEventListener('click', () => {
      abrirModalObjetivo((novoObj) => {
        atualizarVisualObjetivo(novoObj);
        carregarContagemVestibulares(Promise.resolve(novoObj));
        atualizarRecomendacoesHoje(dadosSessoesCache, dadosDiagnosticoCache, dadosRevisoesCache, novoObj);
      });
    });
  }

  const objetivo = await lerObjetivo();
  atualizarVisualObjetivo(objetivo);
  return objetivo;
}

function atualizarVisualObjetivo(obj) {
  const elTitulo = document.getElementById('obj-titulo');
  const elSubtitulo = document.getElementById('obj-subtitulo');
  const elDiasVal = document.getElementById('countdown-dias-val');
  const elDataVal = document.getElementById('countdown-data-val');
  const elRotulo = document.getElementById('countdown-rotulo');

  if (!obj) {
    if (elTitulo) elTitulo.textContent = '🎯 Defina seu vestibular alvo';
    if (elSubtitulo) {
      elSubtitulo.innerHTML = 'Personalize sua meta de vestibular e curso para receber um plano sob medida. <a href="#" id="link-definir-obj" style="color:#a7f3d0;font-weight:700;">Configurar objetivo →</a>';
      document.getElementById('link-definir-obj')?.addEventListener('click', (e) => {
        e.preventDefault();
        abrirModalObjetivo((novo) => atualizarVisualObjetivo(novo));
      });
    }
    if (elDiasVal) elDiasVal.textContent = '—';
    if (elDataVal) elDataVal.textContent = 'Data da prova a definir';
    if (elRotulo) elRotulo.textContent = '⏳ CONTAGEM REGRESSIVA';
    return;
  }

  const vestNome = obj.vestibular_nome || 'Vestibular';
  const univNome = obj.universidade ? ` · ${obj.universidade}` : '';
  const cursoNome = obj.curso ? ` · ${obj.curso}` : '';

  if (elTitulo) {
    elTitulo.textContent = `${vestNome}${univNome}${cursoNome}`;
  }
  if (elSubtitulo) {
    elSubtitulo.textContent = obj.curso
      ? `Preparação estratégica focada para aprovação em ${obj.curso}.`
      : 'Plano intensivo de estudos para o vestibular.';
  }

  // Calcula contagem regressiva — usa somente a data salva no objetivo do aluno
  const dataProva = obj.data_prova || null;
  const diasRestantes = calcularDiasRestantes(dataProva);

  if (elDiasVal) {
    if (diasRestantes === null) {
      elDiasVal.textContent = '—';
    } else if (diasRestantes <= 0) {
      elDiasVal.textContent = diasRestantes === 0 ? 'HOJE' : '0';
    } else {
      elDiasVal.textContent = diasRestantes;
    }
  }

  if (elRotulo) {
    elRotulo.textContent = diasRestantes !== null && diasRestantes <= 1
      ? '🚨 PROVA CHEGOU!'
      : `⏳ DIAS PARA A 1ª FASE (${obj.vestibular_id?.toUpperCase() || 'PROVA'})`;
  }

  if (elDataVal) {
    if (obj.data_prova) {
      try {
        const d = new Date(obj.data_prova + 'T00:00:00');
        elDataVal.textContent = `📅 Data oficial: ${d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}`;
      } catch (_) {
        elDataVal.textContent = `📅 Prova em ${obj.data_prova}`;
      }
    } else {
      elDataVal.textContent = '📅 Data a confirmar no edital oficial';
    }
  }
}

// ----------------------------------------------------------------
// BLOCO 3: ÍNDICE DE PREPARAÇÃO REAL
// ----------------------------------------------------------------

function atualizarIndicePreparacaoUI(sessoes, diagnostico) {
  const container = document.getElementById('container-indice-preparacao');
  if (!container) return;

  const listaSessoes = Array.isArray(sessoes) ? sessoes : [];
  const sessoesQuestoes = listaSessoes.filter(s => s.tipo === 'questoes');
  const totalQuestoes = sessoesQuestoes.length;
  const totalAcertos = sessoesQuestoes.filter(s => s.acertou === true).length;
  const totalSimulados = listaSessoes.filter(s => s.tipo === 'simulado').length;
  const totalFlashcards = listaSessoes.filter(s => s.tipo === 'flashcards').length;
  const totalResumos = listaSessoes.filter(s => s.tipo === 'resumo').length;
  const streakReal = calcularSequencia(listaSessoes.map(s => s.criado_em));

  // Matérias únicas praticadas
  const materiasUnicas = Array.from(new Set(listaSessoes.map(s => s.materia_id).filter(Boolean)));

  // Se o aluno não tiver nenhuma atividade registrada
  if (totalQuestoes === 0 && totalSimulados === 0 && streakReal === 0 && !diagnostico) {
    container.innerHTML = `
      <div style="text-align:center; width:100%; color:var(--text-secondary); padding:20px 10px;">
        <span style="font-size:2.4rem; font-weight:900; font-family:var(--font-display); color:var(--text-primary); display:block; line-height:1; margin-bottom:8px;">— / 100</span>
        <div style="font-weight:700; font-size:0.9rem; color:var(--color-primary-400); margin-bottom:4px;">Índice em aguardo</div>
        <p style="font-size:0.82rem; margin:0; line-height:1.4;">Resolva suas primeiras questões ou faça o diagnóstico para gerar seu índice de preparação real.</p>
        <div style="margin-top:14px;">
          <a href="./diagnostico.html" class="btn btn-primary" style="padding:7px 16px; font-size:0.8rem;">Iniciar Diagnóstico 🧠</a>
        </div>
      </div>
    `;
    return;
  }

  const resIndice = calcularIndicePreparacao({
    streakDias: streakReal,
    sessoes: listaSessoes,
    totalQuestoes: totalQuestoes,
    totalAcertos: totalAcertos,
    totalSimulados: totalSimulados,
    materiasEstudadas: materiasUnicas,
    totalMaterias: 7,
    totalFlashcards: totalFlashcards,
    totalResumosVistos: totalResumos
  });

  renderizarIndice(container, resIndice);
}

// ----------------------------------------------------------------
// BLOCO 4: O QUE FAZER HOJE (RECOMENDADO PARA HOJE)
// ----------------------------------------------------------------

function atualizarRecomendacoesHoje(sessoes, diagnostico, revisoes, objetivo) {
  const container = document.getElementById('recomendacoes-hoje-lista');
  if (!container) return;

  const itens = [];
  const pendentesHoje = Array.isArray(revisoes) ? revisoes.length : 0;

  // 1. PRIORIDADE 1: Revisões espaçadas pendentes
  if (pendentesHoje > 0) {
    itens.push({
      icone: '🧠',
      corIcone: '#ef4444',
      bgIcone: 'rgba(239, 68, 68, 0.15)',
      titulo: `Revisão Espaçada (${pendentesHoje} ite${pendentesHoje === 1 ? 'm' : 'ns'})`,
      motivo: 'Itens que atingiram a data ideal de repetição para não serem esquecidos.',
      tempoEstimado: `⏱️ ~${Math.max(5, pendentesHoje * 2)} min`,
      ctaTexto: 'Revisar Agora →',
      ctaUrl: './questoes.html'
    });
  }

  // 2. PRIORIDADE 2: Diagnóstico Inicial (se ainda não fez)
  if (!diagnostico) {
    itens.push({
      icone: '📊',
      corIcone: 'var(--color-primary-500, #8b5cf6)',
      bgIcone: 'rgba(var(--color-primary-500-rgb, 139 92 246) / 0.15)',
      titulo: 'Diagnóstico Inicial Adaptativo',
      motivo: 'Descubra seus pontos fortes e fracos em cada matéria do vestibular.',
      tempoEstimado: '⏱️ ~15 min · 21 questões',
      ctaTexto: 'Iniciar Diagnóstico →',
      ctaUrl: './diagnostico.html'
    });
  } else {
    // Se fez diagnóstico, encontra a matéria de menor pontuação
    const resultados = diagnostico.resultado || diagnostico.resultados_por_materia || {};
    const materiasPontuacao = Object.entries(resultados)
      .filter(([, v]) => v && v.total > 0)
      .map(([materia, v]) => ({
        materia,
        pct: Math.round((v.acertos / v.total) * 100)
      }))
      .sort((a, b) => a.pct - b.pct);

    if (materiasPontuacao.length > 0 && materiasPontuacao[0].pct < 70) {
      const fraca = materiasPontuacao[0];
      itens.push({
        icone: '🎯',
        corIcone: '#f59e0b',
        bgIcone: 'rgba(245, 158, 11, 0.15)',
        titulo: `Reforçar ${fraca.materia}`,
        motivo: `Seu domínio está em ${fraca.pct}% no diagnóstico. Pratique questões comentadas para subir de nível.`,
        tempoEstimado: '⏱️ ~20 min · 10 questões',
        ctaTexto: `Praticar ${fraca.materia} →`,
        ctaUrl: `./questoes.html`
      });
    }
  }

  // 3. PRIORIDADE 3: Prática Geral ou Simulado Cronometrado
  const totalQuestoesResolvidas = (sessoes || []).filter(s => s.tipo === 'questoes').length;
  if (totalQuestoesResolvidas < 20) {
    itens.push({
      icone: '📝',
      corIcone: '#3b82f6',
      bgIcone: 'rgba(59, 130, 246, 0.15)',
      titulo: 'Sessão de Prática de Questões',
      motivo: 'Resolva questões reais comentadas com gabarito explicativo detalhado.',
      tempoEstimado: '⏱️ 15 min',
      ctaTexto: 'Resolver Questões →',
      ctaUrl: './questoes.html'
    });
  } else {
    itens.push({
      icone: '⏱️',
      corIcone: '#10b981',
      bgIcone: 'rgba(16, 185, 129, 0.15)',
      titulo: 'Simulado de Treino Cronometrado',
      motivo: 'Teste sua velocidade e controle de tempo sob condições reais de prova.',
      tempoEstimado: '⏱️ 30 a 60 min',
      ctaTexto: 'Abrir Simulados →',
      ctaUrl: './simulados.html'
    });
  }

  // 4. PRIORIDADE 4: Laboratório de Redação Oficial
  if (objetivo?.vestibular_id) {
    itens.push({
      icone: '✍️',
      corIcone: '#ec4899',
      bgIcone: 'rgba(236, 72, 153, 0.15)',
      titulo: `Produção de Redação (${objetivo.vestibular_nome || objetivo.vestibular_id.toUpperCase()})`,
      motivo: 'Treine produção textual com propostas oficiais e critérios detalhados da sua banca.',
      tempoEstimado: '⏱️ ~60 min',
      ctaTexto: 'Escrever Redação →',
      ctaUrl: './redacao.html'
    });
  }

  // Renderiza até 3 itens prioritários
  container.innerHTML = itens.slice(0, 3).map(it => `
    <div class="recomendacao-card-item">
      <div class="rec-info-left">
        <div class="rec-icone-box" style="background:${it.bgIcone}; color:${it.corIcone};">
          ${it.icone}
        </div>
        <div>
          <div class="rec-titulo">${it.titulo}</div>
          <div class="rec-motivo">${it.motivo}</div>
          <div style="font-size:0.74rem; color:var(--text-secondary); margin-top:3px; font-weight:600;">${it.tempoEstimado}</div>
        </div>
      </div>
      <a href="${it.ctaUrl}" class="btn btn-primary" style="padding:6px 14px; font-size:0.78rem; white-space:nowrap; flex-shrink:0;">
        ${it.ctaTexto}
      </a>
    </div>
  `).join('');
}

// ----------------------------------------------------------------
// BLOCO 5: PROGRESSO & DOMÍNIO DAS MATÉRIAS
// ----------------------------------------------------------------

async function carregarMateriasEProgresso(sessoes, diagnostico) {
  const elMateriaList = document.getElementById('materia-list');
  if (!elMateriaList) return;

  try {
    let materias = getCache('materias-catalogo');
    if (!materias) {
      const { data, error } = await supabase
        .from('materias')
        .select('id, nome, cor')
        .order('ordem');

      if (!error && data) {
        materias = data;
        setCache('materias-catalogo', materias, 300);
      }
    }

    if (!materias || !materias.length) {
      materias = [
        { id: '1', nome: 'Matemática', cor: '#3b82f6' },
        { id: '2', nome: 'Física', cor: 'var(--color-primary-500, #8b5cf6)' },
        { id: '3', nome: 'Química', cor: '#ec4899' },
        { id: '4', nome: 'Biologia', cor: '#10b981' },
        { id: '5', nome: 'Português', cor: '#f59e0b' },
        { id: '6', nome: 'História', cor: '#ef4444' },
        { id: '7', nome: 'Geografia', cor: '#06b6d4' }
      ];
    }

    const diagResultados = diagnostico?.resultado || diagnostico?.resultados_por_materia || {};

    elMateriaList.innerHTML = materias.slice(0, 7).map(m => {
      const cor = m.cor || 'var(--color-primary-500, #7c3aed)';
      const diagMateria = Object.entries(diagResultados).find(([k]) =>
        k.toLowerCase().includes(m.nome.toLowerCase().split(' ')[0])
      );
      let total = 0;
      let acertos = 0;
      let origem = '';

      if (diagMateria && Number(diagMateria[1]?.total) > 0) {
        total = Number(diagMateria[1].total);
        acertos = Number(diagMateria[1].acertos || 0);
        origem = 'diagnóstico';
      } else {
        const sessoesMateria = (sessoes || []).filter(s => s.materia_id === m.id && s.tipo === 'questoes');
        total = sessoesMateria.length;
        acertos = sessoesMateria.filter(s => s.acertou === true).length;
        if (total > 0) origem = 'questões respondidas';
      }

      const pct = total > 0 ? Math.round((acertos / total) * 100) : null;
      const detalhe = total > 0
        ? `${total} ${origem} · ${acertos} acertos`
        : 'Sem respostas registradas ainda';

      return `
        <div class="materia-prog-row">
          <span class="materia-dot" style="background:${cor}; width:8px; height:8px; border-radius:50%; flex-shrink:0;"></span>
          <span class="materia-prog-nome" title="${m.nome}">${m.nome}</span>
          <div class="materia-prog-track" role="progressbar" aria-label="Aproveitamento em ${m.nome}" aria-valuemin="0" aria-valuemax="100" ${pct === null ? 'aria-valuetext="Sem dados"' : `aria-valuenow="${pct}"`}>
            <div class="materia-prog-fill" style="width:${pct ?? 0}%; background:${cor};"></div>
          </div>
          <span class="materia-prog-pct" style="color:${cor};" title="${detalhe}">${pct === null ? '—' : pct + '%'}</span>
          <a href="./questoes.html?materia=${encodeURIComponent(m.id)}" class="see-all" style="font-size:0.75rem; margin-left:4px;" title="Praticar ${m.nome}">Praticar →</a>
        </div>
        <div class="materia-prog-fonte" style="margin:-2px 0 8px 16px;font-size:0.68rem;color:var(--text-secondary);">${detalhe}</div>
      `;
    }).join('');
  } catch (err) {
    console.error('Erro ao carregar progresso por matéria:', err);
  }
}

// ----------------------------------------------------------------
// BLOCO 6: REVISÕES ESPAÇADAS (Spaced Repetition)
// ----------------------------------------------------------------

async function carregarRevisoes(userId) {
  const elPendentes = document.getElementById('rev-num-pendentes');
  const elConcluidas = document.getElementById('rev-num-concluidas');
  const elTotal = document.getElementById('rev-num-total');
  const elStatusTexto = document.getElementById('rev-status-texto');
  const btnRevisar = document.getElementById('btn-revisar-agora');

  try {
    const pendentes = await lerRevisoesPendentes(userId);
    const listaPendentes = Array.isArray(pendentes) ? pendentes : [];

    // Busca total de itens agendados no Supabase
    let totalItens = listaPendentes.length;
    let concluidas = 0;

    try {
      const { data } = await supabase
        .from('revisao_agendada')
        .select('total_revisoes, acertos')
        .eq('user_id', userId);

      if (data && data.length) {
        totalItens = data.length;
        concluidas = data.filter(d => (d.total_revisoes || 0) > 0).length;
      }
    } catch (_) {}

    if (elPendentes) elPendentes.textContent = listaPendentes.length;
    if (elConcluidas) elConcluidas.textContent = concluidas;
    if (elTotal) elTotal.textContent = totalItens;

    if (elStatusTexto) {
      if (listaPendentes.length === 0) {
        elStatusTexto.textContent = '🎉 Tudo em dia! Nenhuma revisão atrasada hoje.';
        if (btnRevisar) {
          btnRevisar.textContent = 'Praticar Mais 📝';
          btnRevisar.className = 'btn btn-ghost';
        }
      } else {
        elStatusTexto.textContent = `🔴 ${listaPendentes.length} ite${listaPendentes.length === 1 ? 'm precisa' : 'ns precisam'} de revisão hoje.`;
        if (btnRevisar) {
          btnRevisar.textContent = '🚀 Revisar Agora';
          btnRevisar.className = 'btn btn-primary';
        }
      }
    }

    return listaPendentes;
  } catch (err) {
    console.warn('Erro ao carregar revisões:', err);
    return [];
  }
}

// ----------------------------------------------------------------
// BLOCO 7: SEU DESEMPENHO (MÉTRICAS REAIS)
// ----------------------------------------------------------------

async function carregarEstatisticas(userId) {
  try {
    const { data: sessoes, error } = await supabase
      .from('sessoes_estudo')
      .select('duracao_minutos, tipo, materia_id, criado_em, acertou')
      .eq('user_id', userId);

    if (error) {
      console.warn('Erro ao carregar sessões de estudo:', error);
      return [];
    }

    const listaSessoes = sessoes || [];
    const totalMinutos = listaSessoes.reduce((soma, s) => soma + (s.duracao_minutos || 0), 0);

    const sessoesQuestoes = listaSessoes.filter(s => s.tipo === 'questoes');
    const totalQuestoes = sessoesQuestoes.length;
    const totalAcertos = sessoesQuestoes.filter(s => s.acertou === true).length;
    const taxaAcertoPct = totalQuestoes > 0 ? Math.round((totalAcertos / totalQuestoes) * 100) : 0;

    const totalSimulados = listaSessoes.filter(s => s.tipo === 'simulado').length;

    const elHoras = document.getElementById('stat-horas');
    const elQuestoes = document.getElementById('stat-questoes');
    const elAcertosPct = document.getElementById('stat-acertos-pct');
    const elSimulados = document.getElementById('stat-simulados');
    const elStreakCard = document.getElementById('stat-streak-dias');
    const elStreakTopbar = document.getElementById('topbar-streak');

    if (elHoras) elHoras.textContent = `${Math.round(totalMinutos / 60)}h`;
    if (elQuestoes) elQuestoes.textContent = totalQuestoes;
    if (elAcertosPct) elAcertosPct.textContent = `Taxa de acertos: ${taxaAcertoPct}%`;
    if (elSimulados) elSimulados.textContent = totalSimulados;

    const seq = calcularSequencia(listaSessoes.map(s => s.criado_em));
    const streakTexto = `${seq} ${seq === 1 ? 'dia' : 'dias'}`;

    if (elStreakTopbar) elStreakTopbar.textContent = streakTexto;
    if (elStreakCard) elStreakCard.textContent = streakTexto;

    return listaSessoes;
  } catch (err) {
    console.error('Erro nas estatísticas:', err);
    return [];
  }
}

// ----------------------------------------------------------------
// BLOCO 8: SEU PRÓXIMO PASSO (SPOTLIGHT CENTRAL)
// ----------------------------------------------------------------

function atualizarProximoPasso(sessoes, diagnostico, revisoes, objetivo) {
  const container = document.getElementById('proximo-passo-container');
  if (!container) return;

  const pendentesHoje = Array.isArray(revisoes) ? revisoes.length : 0;

  // Cenário 1: Revisões pendentes
  if (pendentesHoje > 0) {
    container.innerHTML = `
      <div style="flex:1; min-width:280px;">
        <div style="font-size:0.75rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:#ef4444; margin-bottom:4px;">
          🎯 SEU PRÓXIMO PASSO PRIORITÁRIO
        </div>
        <h3 style="font-size:1.15rem; font-weight:800; color:var(--text-primary); margin:0 0 4px;">
          Conclua suas ${pendentesHoje} revisões de hoje
        </h3>
        <p style="font-size:0.86rem; color:var(--text-secondary); margin:0; line-height:1.4;">
          Revise os itens agendados no ciclo SM-2 antes de iniciar novos assuntos para garantir máxima retenção.
        </p>
      </div>
      <div>
        <a href="./questoes.html" class="btn btn-primary" style="padding:10px 22px; font-weight:700;">
          Iniciar Revisão Agora 🚀
        </a>
      </div>
    `;
    return;
  }

  // Cenário 2: Diagnóstico não realizado
  if (!diagnostico) {
    container.innerHTML = `
      <div style="flex:1; min-width:280px;">
        <div style="font-size:0.75rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:var(--color-primary-400); margin-bottom:4px;">
          🧠 DIAGNÓSTICO PENDENTE
        </div>
        <h3 style="font-size:1.15rem; font-weight:800; color:var(--text-primary); margin:0 0 4px;">
          Descubra seus pontos fortes e fracos
        </h3>
        <p style="font-size:0.86rem; color:var(--text-secondary); margin:0; line-height:1.4;">
          Faça o teste adaptativo de 15 minutos para calibrar seu índice de preparação e mapa de domínio.
        </p>
      </div>
      <div>
        <a href="./diagnostico.html" class="btn btn-primary" style="padding:10px 22px; font-weight:700;">
          Fazer Diagnóstico (15 min) 🧠
        </a>
      </div>
    `;
    return;
  }

  // Cenário 3: Jornada ativa de estudos
  container.innerHTML = `
    <div style="flex:1; min-width:280px;">
      <div style="font-size:0.75rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:#10b981; margin-bottom:4px;">
        ⚡ PRONTO PARA AVANÇAR
      </div>
      <h3 style="font-size:1.15rem; font-weight:800; color:var(--text-primary); margin:0 0 4px;">
        Mantenha o ritmo com uma sessão de questões
      </h3>
      <p style="font-size:0.86rem; color:var(--text-secondary); margin:0; line-height:1.4;">
        Você está em dia com as revisões! Resolva mais 15 questões ou treine com um simulado completo.
      </p>
    </div>
    <div style="display:flex; gap:10px; flex-wrap:wrap;">
      <a href="./questoes.html" class="btn btn-primary" style="padding:10px 20px; font-weight:700;">
        Resolver Questões 📝
      </a>
      <a href="./simulados.html" class="btn btn-ghost" style="padding:10px 20px; font-weight:700;">
        Fazer Simulado ⏱️
      </a>
    </div>
  `;
}

// ----------------------------------------------------------------
// ONBOARDING PROGRESSIVO PARA ALUNO NOVO
// ----------------------------------------------------------------

function gerenciarOnboarding(sessoes, objetivo, diagnostico) {
  const container = document.getElementById('onboarding-novo-aluno');
  if (!container) return;

  const totalQuestoes = (sessoes || []).filter(s => s.tipo === 'questoes').length;
  const totalSimulados = (sessoes || []).filter(s => s.tipo === 'simulado').length;

  const stepObjFeito = Boolean(objetivo?.vestibular_id);
  const stepDiagFeito = Boolean(diagnostico);
  const stepQuestFeito = totalQuestoes >= 10;
  const stepSimFeito = totalSimulados >= 1;

  // Se o aluno já concluiu todas as 4 etapas, oculta o onboarding
  if (stepObjFeito && stepDiagFeito && stepQuestFeito && stepSimFeito) {
    container.style.display = 'none';
    return;
  }

  // Atualiza os marcadores de cada etapa
  const elCheckObj = document.getElementById('ob-check-objetivo');
  const elCheckDiag = document.getElementById('ob-check-diagnostico');
  const elCheckQuest = document.getElementById('ob-check-questoes');
  const elCheckSim = document.getElementById('ob-check-simulado');

  if (elCheckObj) {
    elCheckObj.innerHTML = stepObjFeito ? '✅ Concluído' : '⚪ Etapa 1';
    elCheckObj.style.color = stepObjFeito ? '#22c55e' : 'var(--text-secondary)';
  }
  if (elCheckDiag) {
    elCheckDiag.innerHTML = stepDiagFeito ? '✅ Concluído' : '⚪ Etapa 2';
    elCheckDiag.style.color = stepDiagFeito ? '#22c55e' : 'var(--text-secondary)';
  }
  if (elCheckQuest) {
    elCheckQuest.innerHTML = stepQuestFeito ? '✅ Concluído' : `⚪ Etapa 3 (${totalQuestoes}/10)`;
    elCheckQuest.style.color = stepQuestFeito ? '#22c55e' : 'var(--text-secondary)';
  }
  if (elCheckSim) {
    elCheckSim.innerHTML = stepSimFeito ? '✅ Concluído' : '⚪ Etapa 4';
    elCheckSim.style.color = stepSimFeito ? '#22c55e' : 'var(--text-secondary)';
  }

  document.getElementById('ob-step-objetivo')?.addEventListener('click', () => {
    abrirModalObjetivo((novo) => {
      atualizarVisualObjetivo(novo);
      gerenciarOnboarding(sessoes, novo, diagnostico);
    });
  });

  container.style.display = 'block';
}

// ----------------------------------------------------------------
// HELPERS DE PERFIL, COTAS, RANKING E REALTIME
// ----------------------------------------------------------------

async function carregarPerfil(userId) {
  try {
    let { data: profile } = await supabase
      .from('profiles')
      .select('nome, nome_usuario, nivel, xp, meta_diaria_minutos, planos(nome, ordem)')
      .eq('id', userId)
      .maybeSingle();

    if (!profile) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const meta = user.user_metadata || {};
        const nomeInicial = meta.full_name || meta.name || meta.nome || user.email?.split('@')[0] || 'Aluno(a)';
        profile = { nome: nomeInicial, nivel: 1, xp: 0 };
      }
    }

    if (!profile) return null;

    const planoNome = profile.planos?.nome || 'free';
    planoUsuarioCache = planoNome;
    const ehUltimate = isUltimate(planoNome);

    const nomeExibicao = profile.nome_usuario || profile.nome?.split(' ')[0] || 'Aluno(a)';
    const elSaudacao = document.getElementById('saudacao');
    const elAvatar = document.getElementById('avatar-inicial');

    if (elSaudacao) {
      elSaudacao.innerHTML = `Olá, ${nomeExibicao}! 👋 ${
        ehUltimate
          ? `<span style="display:inline-block; font-size:.75rem; background:linear-gradient(135deg, #f59e0b, #ec4899); color:#fff; font-weight:800; padding:3px 10px; border-radius:999px; vertical-align:middle; margin-left:6px;">✦ ULTIMATE</span>`
          : ''
      }`;
    }
    if (elAvatar) elAvatar.textContent = nomeExibicao[0]?.toUpperCase() || 'A';

    aplicarCadeadosSidebar(userId, profile.planos?.ordem ?? 0);
    return profile;
  } catch (err) {
    console.error('Erro ao carregar perfil:', err);
    return null;
  }
}

async function carregarDiagnostico(userId) {
  try {
    const { data } = await supabase
      .from('diagnostico_resultados')
      .select('resultado, acertos, total_questoes, percentual, realizado_em')
      .eq('user_id', userId)
      .order('realizado_em', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (data) return data;
  } catch (_) {}

  try {
    const raw = localStorage.getItem(`vestibular_diagnostico_${userId}`);
    if (raw) return JSON.parse(raw);
  } catch (_) {}

  return null;
}

async function carregarCotasDisponiveis(userId, planoNome = null) {
  if (!userId || isCarregandoCotas) return;

  const elQ = document.getElementById('cota-questoes');
  const elR = document.getElementById('cota-resumos');
  const elC = document.getElementById('cota-chat');

  if (planoNome) {
    planoUsuarioCache = planoNome;
  } else if (!planoUsuarioCache) {
    const planoRes = await obterPlanoUsuario(userId);
    planoUsuarioCache = planoRes.nome;
  }

  const planoKey = (planoUsuarioCache || 'free').toLowerCase();
  const limitesPlano = PLAN_LIMITS[planoKey] || PLAN_LIMITS.free;

  if (limitesPlano.questoes_dia === null && elQ) elQ.textContent = '∞';
  if (limitesPlano.resumos_dia === null && elR) elR.textContent = '∞';

  isCarregandoCotas = true;
  ultimoFetchCotas = Date.now();

  try {
    const rpcs = [];
    if (limitesPlano.questoes_dia !== null) {
      rpcs.push(supabase.rpc('consultar_uso_diario', { p_tipo: 'questao' }));
    } else {
      rpcs.push(Promise.resolve({ data: { ilimitado: true } }));
    }

    if (limitesPlano.resumos_dia !== null) {
      rpcs.push(supabase.rpc('consultar_uso_diario', { p_tipo: 'resumo' }));
    } else {
      rpcs.push(Promise.resolve({ data: { ilimitado: true } }));
    }

    rpcs.push(supabase.rpc('consultar_uso_diario', { p_tipo: 'chat' }));

    const [usoQ, usoR, usoC] = await Promise.all(rpcs);

    const calcularRestante = (res, limiteOficial) => {
      if (limiteOficial === null) return '∞';
      const usado = res?.data?.usado ?? 0;
      return Math.max(0, limiteOficial - usado);
    };

    if (elQ) elQ.textContent = limitesPlano.questoes_dia === null ? '∞' : calcularRestante(usoQ, limitesPlano.questoes_dia);
    if (elR) elR.textContent = limitesPlano.resumos_dia === null ? '∞' : calcularRestante(usoR, limitesPlano.resumos_dia);
    if (elC) elC.textContent = calcularRestante(usoC, limitesPlano.chat_dia);
  } catch (_) {
    if (elQ) elQ.textContent = limitesPlano.questoes_dia === null ? '∞' : limitesPlano.questoes_dia;
    if (elR) elR.textContent = limitesPlano.resumos_dia === null ? '∞' : limitesPlano.resumos_dia;
    if (elC) elC.textContent = limitesPlano.chat_dia;
  } finally {
    isCarregandoCotas = false;
  }
}

async function carregarContagemVestibulares(promessaObjetivo) {
  const el = document.getElementById('topbar-countdown');
  if (!el) return;

  const objetivo = await promessaObjetivo;
  if (objetivo?.data_prova) {
    const dias = calcularDiasRestantes(objetivo.data_prova);
    el.textContent = `${objetivo.vestibular_id?.toUpperCase() || 'Vestibular'}: ${formatarContagem(dias)}`;
    return;
  }

  try {
    let vestibulares = getCache('vestibulares-datas');
    if (!vestibulares) {
      const { data } = await supabase
        .from('vestibulares')
        .select('nome, data_prova')
        .order('data_prova', { ascending: true });

      if (data) {
        vestibulares = data;
        setCache('vestibulares-datas', vestibulares, 600);
      }
    }

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const proximo = (vestibulares || []).find(v => v.data_prova && new Date(v.data_prova) >= hoje);

    if (proximo) {
      const diffMs = new Date(proximo.data_prova) - hoje;
      const dias = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      el.textContent = `${proximo.nome}: ${dias} dias`;
    } else {
      el.textContent = 'Nenhum vestibular próximo cadastrado';
    }
  } catch (_) {
    el.textContent = 'Nenhum vestibular próximo cadastrado';
  }
}

async function carregarRanking(userId) {
  const elRanking = document.getElementById('ranking-list');
  if (!elRanking) return;

  try {
    const { data: ranking } = await supabase
      .from('profiles')
      .select('id, nome, nome_usuario, xp')
      .order('xp', { ascending: false })
      .limit(5);

    if (!ranking || !ranking.length) return;

    const medalhas = ['🥇 1º', '🥈 2º', '🥉 3º', '4º', '5º'];

    elRanking.innerHTML = ranking.map((p, i) => {
      const nome = p.nome_usuario || p.nome || 'Aluno(a)';
      const ehVoce = p.id === userId;

      return `
        <div class="materia-prog-row" style="padding:8px 0;">
          <span style="font-weight:800; font-size:0.8rem; width:36px;">${medalhas[i] || `${i + 1}º`}</span>
          <span class="materia-prog-nome" style="flex:1;">${nome} ${ehVoce ? '<span style="font-size:0.68rem; background:rgba(124,58,237,0.2); color:var(--color-primary-400); padding:1px 6px; border-radius:999px;">você</span>' : ''}</span>
          <span style="font-size:0.82rem; font-weight:700;">${(p.xp || 0).toLocaleString('pt-BR')} XP</span>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.warn('Erro ao carregar ranking:', err);
  }
}

function renderizarProjetosAluno(userId) {
  const container = document.getElementById('dash-projetos-lista');
  if (!container) return;
  const chave = `vestibular_projetos_${userId}`;
  let projetos = [];
  try {
    const raw = JSON.parse(localStorage.getItem(chave) || '[]');
    projetos = Array.isArray(raw) ? raw.filter(p => p && typeof p === 'object') : [];
  } catch (_) {}

  container.replaceChildren();
  if (!projetos.length) {
    const vazio = document.createElement('div');
    vazio.style.cssText = 'padding:18px;text-align:center;color:var(--text-secondary);font-size:.86rem;';
    vazio.textContent = 'Seus planos de estudo criados com o tutor aparecerão aqui.';
    const link = document.createElement('a');
    link.href = './chat.html';
    link.className = 'btn btn-primary';
    link.style.cssText = 'display:inline-flex;margin-top:12px;font-size:.84rem;';
    link.textContent = 'Criar um plano com a IA';
    vazio.appendChild(document.createElement('br'));
    vazio.appendChild(link);
    container.appendChild(vazio);
    return;
  }

  const solicitado = new URLSearchParams(window.location.search).get('projeto');
  projetos.forEach(projeto => {
    const tarefas = Array.isArray(projeto.tarefas)
      ? projeto.tarefas
      : (Array.isArray(projeto.etapas) ? projeto.etapas : []);
    const concluidas = tarefas.filter(t => t && typeof t === 'object' && t.concluida === true).length;
    const percentual = tarefas.length ? Math.round((concluidas / tarefas.length) * 100) : Math.max(0, Math.min(100, Number(projeto.progresso) || 0));

    const card = document.createElement('article');
    card.className = 'card';
    card.dataset.projetoId = String(projeto.id || '');
    card.style.cssText = 'padding:16px 18px;margin-bottom:12px;';
    const topo = document.createElement('div');
    topo.style.cssText = 'display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;';
    const tituloWrap = document.createElement('div');
    const titulo = document.createElement('h3');
    titulo.style.cssText = 'font-size:1rem;font-weight:800;margin:0 0 4px;';
    titulo.textContent = String(projeto.titulo || projeto.objetivo || 'Plano de estudos');
    const detalhe = document.createElement('div');
    detalhe.style.cssText = 'font-size:.8rem;color:var(--text-secondary);';
    detalhe.textContent = [projeto.materia, projeto.vestibular, projeto.prazo ? `Prazo: ${projeto.prazo}` : ''].filter(Boolean).join(' · ');
    tituloWrap.append(titulo, detalhe);
    const indicador = document.createElement('strong');
    indicador.style.cssText = 'font-size:.82rem;color:var(--color-primary-400);white-space:nowrap;';
    indicador.textContent = tarefas.length ? `${percentual}% · ${concluidas}/${tarefas.length} etapas` : 'Sem etapas';
    topo.append(tituloWrap, indicador);
    card.appendChild(topo);

    const trilho = document.createElement('div');
    trilho.setAttribute('role', 'progressbar');
    trilho.setAttribute('aria-label', `Progresso de ${titulo.textContent}`);
    trilho.setAttribute('aria-valuemin', '0');
    trilho.setAttribute('aria-valuemax', '100');
    trilho.setAttribute('aria-valuenow', String(percentual));
    trilho.style.cssText = 'height:7px;background:var(--border-color);border-radius:999px;overflow:hidden;margin:12px 0;';
    const barra = document.createElement('div');
    barra.style.cssText = `height:100%;width:${percentual}%;background:var(--gradient-primary);transition:width .2s;`;
    trilho.appendChild(barra);
    card.appendChild(trilho);

    if (tarefas.length) {
      const lista = document.createElement('div');
      lista.style.cssText = 'display:grid;gap:8px;';
      tarefas.forEach((tarefa, indice) => {
        const linha = document.createElement('label');
        linha.style.cssText = 'display:flex;align-items:flex-start;gap:9px;font-size:.84rem;line-height:1.45;cursor:pointer;';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = tarefa && typeof tarefa === 'object' && tarefa.concluida === true;
        checkbox.setAttribute('aria-label', `${checkbox.checked ? 'Desmarcar' : 'Concluir'} etapa: ${typeof tarefa === 'string' ? tarefa : String(tarefa?.titulo || tarefa?.texto || tarefa?.label || `Etapa ${indice + 1}`)}`);
        checkbox.style.cssText = 'margin-top:3px;min-width:18px;min-height:18px;accent-color:var(--color-primary-500);';
        const texto = document.createElement('span');
        texto.textContent = typeof tarefa === 'string' ? tarefa : String(tarefa?.titulo || tarefa?.texto || tarefa?.label || `Etapa ${indice + 1}`);
        if (checkbox.checked) texto.style.textDecoration = 'line-through';
        checkbox.addEventListener('change', () => {
          try {
            const atual = JSON.parse(localStorage.getItem(chave) || '[]');
            const alvo = Array.isArray(atual) ? atual.find(p => String(p?.id || '') === String(projeto.id || '')) : null;
            if (!alvo) return;
            const etapasAtuais = Array.isArray(alvo.tarefas) ? [...alvo.tarefas] : [...(Array.isArray(alvo.etapas) ? alvo.etapas : [])];
            const item = etapasAtuais[indice];
            etapasAtuais[indice] = item && typeof item === 'object'
              ? { ...item, concluida: checkbox.checked }
              : { titulo: String(item || texto.textContent), concluida: checkbox.checked };
            alvo.tarefas = etapasAtuais;
            alvo.etapas = etapasAtuais;
            const totalOk = etapasAtuais.filter(x => x && typeof x === 'object' && x.concluida === true).length;
            alvo.progresso = Math.round((totalOk / etapasAtuais.length) * 100);
            alvo.status = totalOk === etapasAtuais.length ? 'concluido' : 'em_andamento';
            localStorage.setItem(chave, JSON.stringify(atual));
            renderizarProjetosAluno(userId);
            const novoCard = [...container.querySelectorAll('[data-projeto-id]')].find(el => el.dataset.projetoId === String(projeto.id || ''));
            novoCard?.querySelectorAll('input[type="checkbox"]')[indice]?.focus();
          } catch (_) {
            checkbox.checked = !checkbox.checked;
          }
        });
        linha.append(checkbox, texto);
        lista.appendChild(linha);
      });
      card.appendChild(lista);
    }

    const linkChat = document.createElement('a');
    const params = new URLSearchParams();
    if (projeto.materia) params.set('materia', projeto.materia);
    const queryChat = params.toString();
    linkChat.href = './chat.html' + (queryChat ? '?' + queryChat : '');
    linkChat.className = 'see-all';
    linkChat.style.cssText = 'display:inline-flex;margin-top:12px;font-size:.82rem;';
    linkChat.textContent = 'Continuar estudando com a IA →';
    card.appendChild(linkChat);
    container.appendChild(card);

    if (solicitado && String(projeto.id) === solicitado) {
      card.tabIndex = -1;
      card.style.outline = '2px solid var(--color-primary-400, #a78bfa)';
      card.style.outlineOffset = '3px';
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.focus({ preventScroll: true });
    }
  });
}

function iniciarSincronizacaoRealtime(userId) {
  const verificarFoco = () => {
    if (document.visibilityState === 'visible' && Date.now() - ultimoFetchCotas > 30000) {
      carregarCotasDisponiveis(userId, planoUsuarioCache);
    }
  };

  window.addEventListener('focus', verificarFoco);
  document.addEventListener('visibilitychange', verificarFoco);

  try {
    canalCotasRealtime = supabase
      .channel('cotas-usuario-' + userId)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'uso_recursos',
        filter: `user_id=eq.${userId}`
      }, () => {
        carregarCotasDisponiveis(userId, planoUsuarioCache);
      })
      .subscribe();

    window.addEventListener('beforeunload', () => {
      if (canalCotasRealtime) {
        supabase.removeChannel(canalCotasRealtime);
      }
    });
  } catch (_) {}
}

function calcularSequencia(datasCriadoEm) {
  if (!datasCriadoEm || !datasCriadoEm.length) return 0;

  const formatLocalDate = (d) => {
    const date = new Date(d);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const dias = new Set(datasCriadoEm.map(formatLocalDate));
  const cursor = new Date();
  const hojeStr = formatLocalDate(cursor);

  if (!dias.has(hojeStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let sequencia = 0;
  while (dias.has(formatLocalDate(cursor))) {
    sequencia++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return sequencia;
}

function atualizarPainelGamificacaoEMeta(perfil, sessoes = []) {
  const nivel = Math.max(1, Number(perfil?.nivel || 1));
  const xp = Math.max(0, Number(perfil?.xp || 0));
  const metaMin = Math.max(15, Number(perfil?.meta_diaria_minutos || 60));
  const { necessario, percentual } = calcularProgressoNivel(xp, nivel);

  const elNivel = document.getElementById('dash-nivel');
  const elXpTexto = document.getElementById('dash-xp-texto');
  const elXpBarra = document.getElementById('dash-xp-barra');
  if (elNivel) elNivel.textContent = `🏅 Nível ${nivel}`;
  if (elXpTexto) elXpTexto.textContent = `${xp.toLocaleString('pt-BR')} / ${necessario.toLocaleString('pt-BR')} XP (faltam ${Math.max(0, necessario - xp)} XP)`;
  if (elXpBarra) elXpBarra.style.width = `${percentual}%`;

  const hoje = new Date();
  const hojeStr = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  const sessoesHoje = sessoes.filter(s => {
    if (!s?.criado_em) return false;
    const d = new Date(s.criado_em);
    const dStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return dStr === hojeStr;
  });

  const minHoje = sessoesHoje.reduce((acc, s) => acc + (s.duracao_minutos || 0), 0);
  const pctMeta = Math.min(100, Math.round((minHoje / metaMin) * 100));
  const elMetaTexto = document.getElementById('dash-meta-texto');
  const elMetaBarra = document.getElementById('dash-meta-barra');
  if (elMetaTexto) elMetaTexto.textContent = `${minHoje} / ${metaMin} min (${pctMeta}%)`;
  if (elMetaBarra) elMetaBarra.style.width = `${pctMeta}%`;

  const questoesHoje = sessoesHoje.filter(s => s.tipo === 'questoes').length;
  let cursosIniciados = 0;
  try {
    const pCursos = JSON.parse(localStorage.getItem('vp_cursos_progresso') || '{}');
    cursosIniciados = Object.keys(pCursos).filter(k => !k.startsWith('__') && Object.keys(pCursos[k]?.aulas || {}).length > 0).length;
  } catch (_) {}

  const desafiosEl = document.getElementById('dash-desafios-lista');
  if (desafiosEl) {
    const desafios = [
      { ok: questoesHoje >= 5, texto: `Resolver 5 questões hoje (${Math.min(5, questoesHoje)}/5)`, href: './questoes.html' },
      { ok: minHoje >= metaMin, texto: `Cumprir meta diária de ${metaMin} min`, href: './cronograma.html' },
      { ok: cursosIniciados > 0, texto: 'Estudar 1 aula em Meus Cursos', href: './cursos.html' },
    ];
    desafiosEl.innerHTML = desafios.map(d => `
      <a href="${d.href}" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:var(--radius-sm);border:1px solid var(--border-color);background:var(--bg-subtle);text-decoration:none;color:var(--text-primary);font-size:0.8rem;">
        <span>${d.ok ? '✅' : '⬜'} ${d.texto}</span>
        <span style="font-size:0.72rem;font-weight:700;color:${d.ok ? 'var(--color-success)' : 'var(--color-primary-400)'};">${d.ok ? 'Concluído' : 'Ir →'}</span>
      </a>
    `).join('');
  }

  // Evolução semanal (últimos 7 dias)
  const evoEl = document.getElementById('dash-evolucao-semanal');
  if (evoEl) {
    const dias = [];
    const nomesDias = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - i);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      dias.push({ key, label: nomesDias[dt.getDay()], min: 0 });
    }
    const mapa = Object.fromEntries(dias.map(d => [d.key, d]));
    sessoes.forEach(s => {
      if (!s?.criado_em) return;
      const d = new Date(s.criado_em);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (mapa[k]) mapa[k].min += Number(s.duracao_minutos || 0);
    });
    const maxMin = Math.max(30, ...dias.map(d => d.min));
    evoEl.innerHTML = dias.map(d => {
      const altPct = d.min > 0 ? Math.max(12, Math.round((d.min / maxMin) * 100)) : 6;
      return `
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:5px;height:100%;justify-content:flex-end;" title="${d.label}: ${d.min} min">
          <span style="font-size:0.68rem;color:var(--text-secondary);font-weight:600;">${d.min > 0 ? d.min + 'm' : ''}</span>
          <div style="width:100%;max-width:34px;height:${altPct}%;border-radius:8px 8px 4px 4px;background:${d.min > 0 ? 'var(--gradient-primary)' : 'var(--border-color)'};transition:height .4s;"></div>
          <span style="font-size:0.72rem;color:var(--text-secondary);font-weight:600;">${d.label}</span>
        </div>
      `;
    }).join('');
  }

  // Atividades recentes
  const ativEl = document.getElementById('dash-atividades-recentes');
  if (ativEl) {
    const labelsTipo = {
      questoes: '✅ Questão resolvida',
      simulado: '⏱️ Simulado finalizado',
      resumo: '📚 Resumo estudado',
      flashcards: '🧠 Flashcard revisado',
      redacao: '✍️ Redação enviada',
      diagnostico: '🧪 Diagnóstico realizado',
      curso: '🎓 Aula em Meus Cursos',
      foco: '🎯 Sessão de Foco',
    };
    const recentes = [...sessoes]
      .filter(s => s?.criado_em)
      .sort((a, b) => new Date(b.criado_em) - new Date(a.criado_em))
      .slice(0, 5);

    if (recentes.length === 0) {
      ativEl.innerHTML = '<div style="padding:18px;text-align:center;color:var(--text-secondary);font-size:0.84rem;">Suas sessões recentes de estudo aparecerão aqui.</div>';
    } else {
      ativEl.innerHTML = recentes.map(s => {
        const dt = new Date(s.criado_em);
        const dataFmt = dt.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        const horaFmt = dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        const titulo = labelsTipo[s.tipo] || '📖 Sessão de estudo';
        return `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:var(--radius-sm);border:1px solid var(--border-color);background:var(--bg-subtle);font-size:0.82rem;">
            <span style="font-weight:600;">${titulo}</span>
            <span style="font-size:0.74rem;color:var(--text-secondary);white-space:nowrap;">${s.duracao_minutos || 0} min · ${dataFmt} ${horaFmt}</span>
          </div>
        `;
      }).join('');
    }
  }
}

function iniciarMenuAvatar() {
  const avatarBtn = document.getElementById('avatar-inicial');
  const userDropdown = document.getElementById('user-dropdown');
  if (avatarBtn && userDropdown && avatarBtn.dataset.vpAvatarBound !== '1') {
    avatarBtn.dataset.vpAvatarBound = '1';
    avatarBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      userDropdown.classList.toggle('open');
    });
    document.addEventListener('click', (e) => {
      if (!userDropdown.contains(e.target) && e.target !== avatarBtn) {
        userDropdown.classList.remove('open');
      }
    });
  }
}

iniciarDashboard();
iniciarBusca();
iniciarMenuAvatar();
// ── Meus Cursos em andamento (widget) ──
import './cursos-dash-widget.js';

// ════════════════════════════════════════════════════════════════
// PERSONALIZAÇÃO DE BLOCOS DO DASHBOARD
// ════════════════════════════════════════════════════════════════
const LS_DASH_BLOCOS = 'vp_dash_blocos';

const DASH_BLOCOS_CONFIG = [
  {
    id: 'gamificacao',
    label: '⚡ Nível, XP & Meta Diária',
    desc: 'Painel de XP, barra de nível, meta diária e desafios.',
    seletor: 'section.dashboard-grid-duo[aria-label="Progresso de Nível, Meta Diária e Desafios"]',
    padrao: true,
  },
  {
    id: 'cursos',
    label: '🎓 Cursos em Andamento',
    desc: 'Cards dos preparatórios que você está estudando.',
    seletor: '#sec-cursos-andamento',
    padrao: true,
  },
  {
    id: 'projetos-ia',
    label: '🎯 Planos de Estudo da IA',
    desc: 'Planos criados no chat e suas etapas concluídas.',
    seletor: '#sec-projetos-ia',
    padrao: true,
  },
  {
    id: 'preparacao',
    label: '📈 Índice de Preparação & Recomendados',
    desc: 'Índice real de 0–100 e recomendações do dia.',
    seletor: 'div.dashboard-grid-duo:has(#container-indice-preparacao)',
    padrao: true,
  },
  {
    id: 'revisoes',
    label: '🧠 Revisões Espaçadas & Desempenho',
    desc: 'Revisões do algoritmo SM-2 e indicadores de horas/acertos.',
    seletor: 'div.dashboard-grid-duo:has(#rev-num-pendentes)',
    padrao: true,
  },
  {
    id: 'materias',
    label: '🧬 Domínio por Matéria & Ranking',
    desc: 'Barras de domínio por disciplina e ranking de alunos.',
    seletor: 'div.dashboard-grid-duo:has(#materia-list)',
    padrao: true,
  },
  {
    id: 'evolucao',
    label: '📅 Evolução Semanal & Atividades',
    desc: 'Gráfico de barras da semana e histórico de atividades.',
    seletor: 'div.dashboard-grid-duo:has(#dash-evolucao-semanal)',
    padrao: true,
  },
  {
    id: 'proximo-passo',
    label: '🎯 Próximo Passo (Spotlight)',
    desc: 'Destaque principal com a próxima ação recomendada.',
    seletor: '#proximo-passo-container',
    padrao: true,
  },
];

function carregarPreferenciasBlocos() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_DASH_BLOCOS) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch { return {}; }
}

function salvarPreferenciasBlocos(prefs) {
  localStorage.setItem(LS_DASH_BLOCOS, JSON.stringify(prefs));
}

function aplicarVisibilidadeBlocos(prefs) {
  DASH_BLOCOS_CONFIG.forEach(({ id, seletor, padrao }) => {
    const visivel = prefs[id] !== undefined ? prefs[id] : padrao;
    const el = document.querySelector(seletor);
    if (el) el.style.display = visivel ? '' : 'none';
  });
  window.dispatchEvent(new CustomEvent('vp-dash-blocos-changed', { detail: prefs }));
}

function criarToggleSwitch(id, checked, onChange) {
  const label = document.createElement('label');
  label.className = 'vp-switch';
  label.setAttribute('aria-label', `Alternar bloco ${id}`);

  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = checked;
  input.addEventListener('change', () => onChange(input.checked));

  const track = document.createElement('span');
  track.className = 'vp-switch-track';
  const thumb = document.createElement('span');
  thumb.className = 'vp-switch-thumb';

  label.append(input, track, thumb);
  return label;
}

function iniciarPersonalizacaoDash() {
  const btnAbrir = document.getElementById('btn-personalizar-dash');
  const btnFechar = document.getElementById('btn-fechar-personalizar');
  const btnRestaurar = document.getElementById('btn-restaurar-dash');
  const overlay = document.getElementById('dash-personalizar-overlay');
  const drawer = document.getElementById('dash-personalizar-drawer');
  const lista = document.getElementById('dash-blocos-lista');

  if (!btnAbrir || !drawer || !overlay || !lista) return;

  let prefs = carregarPreferenciasBlocos();

  function renderizarLista() {
    lista.innerHTML = '';
    DASH_BLOCOS_CONFIG.forEach(({ id, label: lbl, desc }) => {
      const visivel = prefs[id] !== undefined ? prefs[id] : true;
      const row = document.createElement('div');
      row.className = 'dash-toggle-row';

      const labelEl = document.createElement('div');
      labelEl.className = 'dash-toggle-label';
      labelEl.innerHTML = `${lbl}<small>${desc}</small>`;

      const toggle = criarToggleSwitch(id, visivel, (val) => {
        prefs[id] = val;
        salvarPreferenciasBlocos(prefs);
        aplicarVisibilidadeBlocos(prefs);
      });

      row.append(labelEl, toggle);
      lista.appendChild(row);
    });
  }

  function abrirDrawer() {
    prefs = carregarPreferenciasBlocos();
    renderizarLista();
    overlay.style.display = 'block';
    drawer.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }

  function fecharDrawer() {
    overlay.style.display = 'none';
    drawer.style.display = 'none';
    document.body.style.overflow = '';
  }

  btnAbrir.addEventListener('click', abrirDrawer);
  btnFechar.addEventListener('click', fecharDrawer);
  overlay.addEventListener('click', fecharDrawer);

  btnRestaurar.addEventListener('click', () => {
    prefs = {};
    salvarPreferenciasBlocos(prefs);
    aplicarVisibilidadeBlocos(prefs);
    renderizarLista();
  });

  // Aplica preferências salvas ao carregar
  aplicarVisibilidadeBlocos(prefs);
}

// Inicializa personalização após DOM pronto
document.addEventListener('DOMContentLoaded', iniciarPersonalizacaoDash);
// Fallback se DOMContentLoaded já passou
if (document.readyState !== 'loading') iniciarPersonalizacaoDash();
