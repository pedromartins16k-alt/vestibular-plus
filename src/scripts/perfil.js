import { iniciarNotificacoes } from './notificacoes-global.js';
import { iniciarBusca } from './busca-global.js';
import { supabase } from '../lib/supabaseClient.js';
import { exigirAutenticacao } from '../lib/authGuard.js';
import { lerObjetivo, salvarObjetivo } from './objetivo.js';

const avatarEl = document.getElementById('perfil-avatar');
const nomeRealEl = document.getElementById('perfil-nome-real');
const emailEl = document.getElementById('perfil-email');
const inputEl = document.getElementById('input-nome-usuario');
const selVestibular = document.getElementById('sel-perfil-vestibular');
const inputUniv = document.getElementById('input-perfil-universidade');
const inputCurso = document.getElementById('input-perfil-curso');
const inputData = document.getElementById('input-perfil-data');
const btnSalvar = document.getElementById('btn-salvar');
const mensagemEl = document.getElementById('mensagem-perfil');

let userId = null;

async function iniciarPerfil() {
  const session = await exigirAutenticacao();
  if (!session) return;
  userId = session.user.id;

  const [{ data: profile, error }, objetivo] = await Promise.all([
    supabase.from('profiles').select('nome, nome_usuario').eq('id', userId).single(),
    lerObjetivo()
  ]);

  if (error || !profile) {
    mostrarMensagem('Não foi possível carregar seu perfil. Tente recarregar a página.', 'erro');
    return;
  }

  const primeiroNome = profile.nome?.split(' ')[0] || 'Aluno(a)';
  avatarEl.textContent = primeiroNome[0]?.toUpperCase() || 'A';
  nomeRealEl.textContent = profile.nome || 'Aluno(a)';
  emailEl.textContent = session.user.email || '';
  inputEl.value = profile.nome_usuario || '';

  if (objetivo) {
    if (selVestibular && objetivo.vestibular_id) selVestibular.value = objetivo.vestibular_id;
    if (inputUniv && objetivo.universidade) inputUniv.value = objetivo.universidade;
    if (inputCurso && objetivo.curso) inputCurso.value = objetivo.curso;
    if (inputData && objetivo.data_prova) inputData.value = objetivo.data_prova;
  }
  // Se não houver objetivo salvo, mantém os campos vazios

  btnSalvar.addEventListener('click', salvarPerfilCompleto);
}

async function salvarPerfilCompleto() {
  const valorApelido = inputEl.value.trim();
  const vestId = selVestibular?.value || '';
  const vestNome = selVestibular?.options[selVestibular.selectedIndex]?.text || '';
  const univ = inputUniv?.value.trim() || '';
  const curso = inputCurso?.value.trim() || '';
  const dataProva = inputData?.value || null;

  btnSalvar.disabled = true;
  mostrarMensagem('Salvando alterações...', '');

  const [resProfile, resObj] = await Promise.allSettled([
    supabase
      .from('profiles')
      .update({ nome_usuario: valorApelido === '' ? null : valorApelido })
      .eq('id', userId),
    salvarObjetivo({
      vestibular_id: vestId,
      vestibular_nome: vestNome,
      universidade: univ,
      curso: curso,
      data_prova: dataProva
    })
  ]);

  btnSalvar.disabled = false;

  if (resProfile.status === 'rejected' || resProfile.value?.error) {
    mostrarMensagem('Erro ao salvar nome de usuário. Tente novamente.', 'erro');
    return;
  }

  mostrarMensagem('Perfil e objetivo salvos com sucesso! ✅', 'sucesso');
}

function mostrarMensagem(texto, tipo) {
  mensagemEl.textContent = texto;
  mensagemEl.className = 'mensagem-perfil' + (tipo ? ` ${tipo}` : '');
}

iniciarPerfil();
iniciarBusca();
iniciarNotificacoes();


// ── Seletor de Paletas de Cores & Acesso Rápido ──
import { renderizarSeletorPaletas } from '../lib/paletteSelector.js';
import { MENU_GRUPOS, obterFerramentasRapidas, salvarFerramentasRapidas } from './app-shell.js';

function montarAcessoRapido() {
  const container = document.getElementById('secao-acesso-rapido');
  if (!container) return;

  const todasFerramentas = MENU_GRUPOS.flatMap(g => g.itens);
  let selecionadas = new Set(obterFerramentasRapidas().map(t => t.id));

  function render() {
    container.innerHTML = `
      <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px;">
        ${todasFerramentas.map(item => {
          const ativo = selecionadas.has(item.id);
          return `
            <button type="button" class="btn ${ativo ? 'btn-primary' : 'btn-ghost'}" data-quick-id="${item.id}" style="padding:7px 12px; font-size:0.82rem;">
              ${item.icon} ${item.label}
            </button>
          `;
        }).join('')}
      </div>
      <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
        <button type="button" id="btn-salvar-acesso-rapido" class="btn btn-primary" style="font-size:0.84rem; padding:8px 16px;">Salvar Acesso Rápido (${selecionadas.size}/6)</button>
        <span id="msg-acesso-rapido" style="font-size:0.82rem; color:var(--color-success);"></span>
      </div>
    `;

    container.querySelectorAll('[data-quick-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.quickId;
        if (selecionadas.has(id)) {
          if (selecionadas.size > 1) selecionadas.delete(id);
        } else {
          if (selecionadas.size >= 6) {
            const first = selecionadas.values().next().value;
            selecionadas.delete(first);
          }
          selecionadas.add(id);
        }
        render();
      });
    });

    container.querySelector('#btn-salvar-acesso-rapido')?.addEventListener('click', () => {
      salvarFerramentasRapidas(Array.from(selecionadas));
      window.dispatchEvent(new CustomEvent('vp-quick-tools-changed'));
      const msg = container.querySelector('#msg-acesso-rapido');
      if (msg) msg.textContent = 'Atalhos atualizados na barra superior! ✅';
    });
  }

  render();
}

function montarSeletorAparencia() {
  const aparenciaContainer = document.getElementById('secao-aparencia');
  if (aparenciaContainer) renderizarSeletorPaletas(aparenciaContainer);
  montarAcessoRapido();
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', montarSeletorAparencia);
} else {
  montarSeletorAparencia();
}
