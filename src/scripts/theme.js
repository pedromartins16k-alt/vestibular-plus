import './fundo-ondas.js';
import {
  getSavedThemePrefs,
  applyThemePrefs,
  saveThemePrefs,
  resetThemePrefs,
  PALETAS_PREDEFINIDAS,
  carregarPreferenciasNuvem
} from '../lib/themeEngine.js';

// Aplica imediatamente ao carregar para evitar flash visual
const initialPrefs = applyThemePrefs(getSavedThemePrefs());

// Sincroniza preferências da nuvem se o dispositivo ainda não tiver preferência salva
carregarPreferenciasNuvem();

// Liga botão de tema claro/escuro em qualquer página
function bindThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  if (!btn || btn.dataset.boundTheme === 'true') return;
  btn.dataset.boundTheme = 'true';
  applyThemePrefs(getSavedThemePrefs());
  btn.addEventListener('click', () => {
    const currentMode = getSavedThemePrefs().theme || 'auto';
    const currentEffective = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = currentMode === 'auto'
      ? (currentEffective === 'dark' ? 'light' : 'dark')
      : (currentMode === 'dark' ? 'light' : 'dark');
    saveThemePrefs({ theme: next });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bindThemeToggle);
} else {
  bindThemeToggle();
}

// Exposição global controlada para o shell e seletor de paletas
window.__vestibularTheme = {
  PALETAS_PREDEFINIDAS,
  getPrefs: getSavedThemePrefs,
  applyPrefs: applyThemePrefs,
  savePrefs: saveThemePrefs,
  resetPrefs: resetThemePrefs,
  bindThemeToggle,
  initialPrefs,
};
