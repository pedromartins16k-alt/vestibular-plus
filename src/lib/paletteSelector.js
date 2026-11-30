/**
 * paletteSelector.js — Componente reutilizável de personalização visual
 * Usado em Perfil/Configurações e no modal rápido da Topbar.
 * Suporta preview antes de aplicar, troca instantânea, tema claro/escuro, cores personalizadas e reset.
 */
import {
  PALETAS_PREDEFINIDAS,
  getSavedThemePrefs,
  applyThemePrefs,
  saveThemePrefs,
  resetThemePrefs
} from './themeEngine.js';

export function renderizarSeletorPaletas(container, options = {}) {
  if (!container) return;
  const saved = getSavedThemePrefs();
  let draft = { ...saved };

  const onAfterSave = typeof options.onAfterSave === 'function' ? options.onAfterSave : null;

  function render() {
    const palAtual = PALETAS_PREDEFINIDAS.find(p => p.id === draft.palette) || PALETAS_PREDEFINIDAS[0];
    const corPrimaria = draft.customPrimary || palAtual.principal;
    const corDestaque = draft.customAccent || palAtual.destaque;
    const corFundo = draft.customBg || palAtual.fundo;
    const corSup = draft.customSurface || palAtual.superficie;

    container.innerHTML = `
      <div class="vp-pal-wrap" style="display:flex; flex-direction:column; gap:18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
          <div>
            <strong style="display:block; font-size:0.98rem;">Tema Base</strong>
            <span style="font-size:0.8rem; color:var(--text-secondary);">Escolha entre modo claro, escuro ou automático conforme seu sistema.</span>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn ${draft.theme === 'light' ? 'btn-primary' : 'btn-ghost'}" data-pal-theme="light" style="padding:8px 14px; font-size:0.84rem;">☀️ Claro</button>
            <button type="button" class="btn ${draft.theme === 'dark' ? 'btn-primary' : 'btn-ghost'}" data-pal-theme="dark" style="padding:8px 14px; font-size:0.84rem;">🌙 Escuro</button>
            <button type="button" class="btn ${draft.theme === 'auto' ? 'btn-primary' : 'btn-ghost'}" data-pal-theme="auto" style="padding:8px 14px; font-size:0.84rem;">🌗 Automático</button>
          </div>
        </div>

        <div>
          <strong style="display:block; font-size:0.98rem; margin-bottom:4px;">Paletas Predefinidas</strong>
          <span style="display:block; font-size:0.8rem; color:var(--text-secondary); margin-bottom:12px;">Clique em uma paleta para pré-visualizar em toda a interface antes de salvar.</span>
          <div class="vp-palette-grid">
            ${PALETAS_PREDEFINIDAS.map(p => `
              <button type="button" class="vp-palette-card ${draft.palette === p.id && !draft.customPrimary ? 'active' : ''}" data-pal-id="${p.id}">
                <div class="vp-palette-swatches">
                  <span style="background:${p.fundo}" title="Fundo"></span>
                  <span style="background:${p.superficie}" title="Superfície"></span>
                  <span style="background:${p.principal}" title="Principal"></span>
                  <span style="background:${p.destaque}" title="Destaque"></span>
                </div>
                <strong style="display:block; font-size:0.88rem; margin-bottom:2px;">${p.nome}</strong>
                <span style="display:block; font-size:0.74rem; color:var(--text-secondary); line-height:1.35;">${p.descricao}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div style="padding:14px; border-radius:var(--radius-md); border:1px solid var(--border-color); background:var(--bg-subtle);">
          <strong style="display:block; font-size:0.9rem; margin-bottom:10px;">🎨 Personalização Fina de Cores</strong>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:12px;">
            <label style="display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:0.82rem; font-weight:600;">
              <span>Cor principal</span>
              <input type="color" id="pal-custom-primary" value="${corPrimaria}" style="width:36px; height:28px; border:none; border-radius:6px; cursor:pointer; background:transparent;" />
            </label>
            <label style="display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:0.82rem; font-weight:600;">
              <span>Destaque</span>
              <input type="color" id="pal-custom-accent" value="${corDestaque}" style="width:36px; height:28px; border:none; border-radius:6px; cursor:pointer; background:transparent;" />
            </label>
            <label style="display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:0.82rem; font-weight:600;">
              <span>Fundo (escuro)</span>
              <input type="color" id="pal-custom-bg" value="${corFundo}" style="width:36px; height:28px; border:none; border-radius:6px; cursor:pointer; background:transparent;" />
            </label>
            <label style="display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:0.82rem; font-weight:600;">
              <span>Superfícies</span>
              <input type="color" id="pal-custom-surface" value="${corSup}" style="width:36px; height:28px; border:none; border-radius:6px; cursor:pointer; background:transparent;" />
            </label>
          </div>
        </div>

        <div style="padding:14px; border-radius:var(--radius-md); border:1px solid var(--border-color); background:var(--bg-surface);">
          <div style="font-size:0.74rem; font-weight:800; text-transform:uppercase; color:var(--text-secondary); margin-bottom:8px;">Preview ao vivo</div>
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
            <div style="display:flex; align-items:center; gap:10px;">
              <span style="padding:6px 12px; border-radius:999px; background:var(--gradient-primary); color:var(--text-on-primary,#fff); font-size:0.78rem; font-weight:700;">Botão Principal</span>
              <span style="padding:5px 10px; border-radius:999px; background:rgba(var(--color-primary-rgb),0.15); color:var(--color-accent); font-size:0.76rem; font-weight:700;">XP +25</span>
            </div>
            <div style="width:140px; height:8px; border-radius:999px; background:var(--border-color); overflow:hidden;">
              <div style="width:72%; height:100%; background:var(--gradient-primary);"></div>
            </div>
          </div>
        </div>

        <label style="display:flex; align-items:center; gap:10px; font-size:0.84rem; color:var(--text-secondary); cursor:pointer;">
          <input type="checkbox" id="pal-reduced-motion" ${draft.reducedMotion ? 'checked' : ''} />
          <span>Reduzir animações e efeitos de movimento (acessibilidade)</span>
        </label>

        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; padding-top:4px;">
          <button type="button" class="btn btn-ghost" id="pal-btn-reset" style="font-size:0.84rem;">↺ Restaurar Padrão</button>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-ghost" id="pal-btn-cancel" style="font-size:0.84rem;">Descartar preview</button>
            <button type="button" class="btn btn-primary" id="pal-btn-apply" style="font-size:0.86rem;">✓ Aplicar e Salvar</button>
          </div>
        </div>
        <div id="pal-status-msg" style="font-size:0.82rem; color:var(--color-success); min-height:1.1em;"></div>
      </div>
    `;

    container.querySelectorAll('[data-pal-theme]').forEach(btn => {
      btn.addEventListener('click', () => {
        draft.theme = btn.dataset.palTheme;
        applyThemePrefs(draft);
        render();
      });
    });

    container.querySelectorAll('[data-pal-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        draft.palette = btn.dataset.palId;
        draft.customPrimary = null;
        draft.customAccent = null;
        draft.customBg = null;
        draft.customSurface = null;
        applyThemePrefs(draft);
        render();
      });
    });

    const bindColor = (id, key) => {
      container.querySelector(id)?.addEventListener('input', (e) => {
        draft[key] = e.target.value;
        applyThemePrefs(draft);
      });
    };
    bindColor('#pal-custom-primary', 'customPrimary');
    bindColor('#pal-custom-accent', 'customAccent');
    bindColor('#pal-custom-bg', 'customBg');
    bindColor('#pal-custom-surface', 'customSurface');

    container.querySelector('#pal-reduced-motion')?.addEventListener('change', (e) => {
      draft.reducedMotion = e.target.checked;
      applyThemePrefs(draft);
    });

    container.querySelector('#pal-btn-reset')?.addEventListener('click', () => {
      draft = resetThemePrefs();
      render();
      const msg = container.querySelector('#pal-status-msg');
      if (msg) msg.textContent = 'Aparência restaurada para o padrão Midnight Purple.';
    });

    container.querySelector('#pal-btn-cancel')?.addEventListener('click', () => {
      draft = { ...getSavedThemePrefs() };
      applyThemePrefs(draft);
      render();
      if (typeof options.onCancel === 'function') options.onCancel();
    });

    container.querySelector('#pal-btn-apply')?.addEventListener('click', () => {
      const finalPrefs = saveThemePrefs(draft, true);
      const msg = container.querySelector('#pal-status-msg');
      if (msg) msg.textContent = 'Paleta aplicada e salva em toda a plataforma!';
      if (onAfterSave) onAfterSave(finalPrefs);
    });
  }

  render();
}

export function abrirModalPaletas() {
  let overlay = document.getElementById('vp-palette-modal-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'vp-palette-modal-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.65);backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;z-index:1200;padding:18px;';
    overlay.innerHTML = `
      <div class="card card-static" style="max-width:680px; width:100%; max-height:90vh; overflow-y:auto; position:relative;">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:16px;">
          <div>
            <h2 style="font-size:1.25rem;">🎨 Personalizar Aparência</h2>
            <p style="font-size:0.82rem; color:var(--text-secondary);">Altere paleta, tema e cores globalmente.</p>
          </div>
          <button type="button" id="vp-pal-modal-close" class="vp-icon-btn" aria-label="Fechar">✕</button>
        </div>
        <div id="vp-pal-modal-body"></div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) fechar();
    });
    overlay.querySelector('#vp-pal-modal-close')?.addEventListener('click', fechar);
  }

  function fechar() {
    applyThemePrefs(getSavedThemePrefs());
    overlay.style.display = 'none';
  }

  const body = overlay.querySelector('#vp-pal-modal-body');
  renderizarSeletorPaletas(body, {
    onCancel: fechar,
    onAfterSave: () => setTimeout(fechar, 400),
  });
  overlay.style.display = 'flex';
}
