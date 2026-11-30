/**
 * themeEngine.js — Motor Global de Design Tokens, Temas e Paletas (Vestibular+)
 *
 * Gerencia tema (claro/escuro), paletas predefinidas, cores personalizadas,
 * preview antes de aplicar, persistência em localStorage e sincronização opcional no Supabase.
 */

export const STORAGE_KEY_THEME = 'vestibular-theme';
export const STORAGE_KEY_PREFS = 'vestibular-theme-prefs';

export const PALETAS_PREDEFINIDAS = [
  {
    id: 'midnight-purple',
    nome: 'Midnight Purple',
    descricao: 'Foco profundo com roxo acadêmico e alto contraste',
    fundo: '#101828',
    principal: '#6941C6',
    destaque: '#A78BFA',
    superficie: '#1D2535',
    texto: '#F8FAFC',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'ocean-blue',
    nome: 'Ocean Blue',
    descricao: 'Clareza mental com azul oceano e acentos elétricos',
    fundo: '#0B1F33',
    principal: '#1687E8',
    destaque: '#56B4FF',
    superficie: '#142D46',
    texto: '#F8FAFC',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'emerald',
    nome: 'Emerald',
    descricao: 'Equilíbrio visual com verde esmeralda calmante',
    fundo: '#13231C',
    principal: '#20A477',
    destaque: '#69D5A8',
    superficie: '#1B3329',
    texto: '#F8FAFC',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'warm-focus',
    nome: 'Warm Focus',
    descricao: 'Conforto noturno em tons quentes para longas sessões',
    fundo: '#1C1B1A',
    principal: '#D97732',
    destaque: '#F3B36D',
    superficie: '#2B2723',
    texto: '#FAF6F2',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'rose',
    nome: 'Rose',
    descricao: 'Energia criativa com magenta suave e contraste nítido',
    fundo: '#171C2E',
    principal: '#E04F91',
    destaque: '#F48BC0',
    superficie: '#292438',
    texto: '#F8FAFC',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'gold',
    nome: 'Gold',
    descricao: 'Estética premium em grafite e dourado',
    fundo: '#202124',
    principal: '#E0B83E',
    destaque: '#F6D76D',
    superficie: '#302E28',
    texto: '#F8FAFC',
    onPrimary: '#18181B',
  },
];

export const DEFAULT_PREFS = {
  theme: 'dark',
  palette: 'midnight-purple',
  customPrimary: null,
  customAccent: null,
  customBg: null,
  customSurface: null,
  reducedMotion: false,
};

function hexToRgbTuple(hex) {
  if (!hex || typeof hex !== 'string') return null;
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  const n = parseInt(full, 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

function darkenHex(hex, amount = 0.14) {
  const clean = (hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return hex;
  const n = parseInt(clean, 16);
  const r = Math.max(0, Math.round(((n >> 16) & 255) * (1 - amount)));
  const g = Math.max(0, Math.round(((n >> 8) & 255) * (1 - amount)));
  const b = Math.max(0, Math.round((n & 255) * (1 - amount)));
  return `#${[r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')}`;
}

function getLuminance(hex) {
  const rgb = hexToRgbTuple(hex);
  if (!rgb) return 0;
  const [r, g, b] = rgb.split(',').map(v => {
    const c = Number(v.trim()) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getSavedThemePrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PREFS);
    const parsed = raw ? JSON.parse(raw) : {};
    const legacyTheme = localStorage.getItem(STORAGE_KEY_THEME);
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      theme: parsed.theme || legacyTheme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
    };
  } catch (_) {
    return { ...DEFAULT_PREFS };
  }
}

export function applyThemePrefs(prefsInput = null) {
  const prefs = { ...DEFAULT_PREFS, ...(prefsInput || getSavedThemePrefs()) };
  const root = document.documentElement;

  const theme = prefs.theme === 'light' ? 'light' : 'dark';
  const paletteObj = PALETAS_PREDEFINIDAS.find(p => p.id === prefs.palette) || PALETAS_PREDEFINIDAS[0];

  root.setAttribute('data-theme', theme);
  root.setAttribute('data-palette', paletteObj.id);
  root.setAttribute('data-reduced-motion', prefs.reducedMotion ? 'true' : 'false');

  // Limpa overrides inline antes de reaplicar
  const propsToClear = [
    '--color-primary-500', '--color-primary-600', '--color-primary-400', '--color-accent',
    '--color-primary-rgb', '--color-accent-rgb', '--text-on-primary',
    '--bg-base', '--bg-surface', '--bg-elevated', '--glass-bg'
  ];
  propsToClear.forEach(p => root.style.removeProperty(p));

  const primary = prefs.customPrimary || paletteObj.principal;
  const accent = prefs.customAccent || paletteObj.destaque;

  const primaryRgb = hexToRgbTuple(primary);
  const accentRgb = hexToRgbTuple(accent);

  if (prefs.customPrimary) {
    root.style.setProperty('--color-primary-500', primary);
    root.style.setProperty('--color-primary-600', darkenHex(primary, 0.16));
    if (primaryRgb) root.style.setProperty('--color-primary-rgb', primaryRgb);
    root.style.setProperty('--text-on-primary', getLuminance(primary) > 0.55 ? '#18181B' : '#FFFFFF');
  }
  if (prefs.customAccent) {
    root.style.setProperty('--color-accent', accent);
    root.style.setProperty('--color-primary-400', accent);
    if (accentRgb) root.style.setProperty('--color-accent-rgb', accentRgb);
  }
  if (theme === 'dark' && prefs.customBg) {
    root.style.setProperty('--bg-base', prefs.customBg);
  }
  if (theme === 'dark' && prefs.customSurface) {
    root.style.setProperty('--bg-surface', prefs.customSurface);
    const surfRgb = hexToRgbTuple(prefs.customSurface);
    if (surfRgb) {
      root.style.setProperty('--bg-elevated', `rgba(${surfRgb}, 0.9)`);
      root.style.setProperty('--glass-bg', `rgba(${surfRgb}, 0.74)`);
    }
  }

  const toggleBtn = document.getElementById('theme-toggle');
  if (toggleBtn) {
    toggleBtn.textContent = theme === 'dark' ? '🌙' : '☀️';
    toggleBtn.title = theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro';
  }

  window.dispatchEvent(new CustomEvent('vestibular-theme-change', { detail: prefs }));
  return prefs;
}

export function saveThemePrefs(prefsInput, syncCloud = true) {
  const merged = { ...getSavedThemePrefs(), ...prefsInput };
  try {
    localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify(merged));
    localStorage.setItem(STORAGE_KEY_THEME, merged.theme);
  } catch (_) {}
  applyThemePrefs(merged);

  if (syncCloud) {
    sincronizarPreferenciasNuvem(merged).catch(() => {});
  }
  return merged;
}

export function resetThemePrefs() {
  try {
    localStorage.removeItem(STORAGE_KEY_PREFS);
    localStorage.setItem(STORAGE_KEY_THEME, DEFAULT_PREFS.theme);
  } catch (_) {}
  return saveThemePrefs({ ...DEFAULT_PREFS });
}

async function sincronizarPreferenciasNuvem(prefs) {
  try {
    const { supabase } = await import('./supabaseClient.js');
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    await supabase.auth.updateUser({
      data: { theme_prefs: prefs }
    });
  } catch (_) {}
}

export async function carregarPreferenciasNuvem() {
  try {
    const { supabase } = await import('./supabaseClient.js');
    const { data: { session } } = await supabase.auth.getSession();
    const cloudPrefs = session?.user?.user_metadata?.theme_prefs;
    if (cloudPrefs && typeof cloudPrefs === 'object') {
      const localRaw = localStorage.getItem(STORAGE_KEY_PREFS);
      if (!localRaw) {
        saveThemePrefs(cloudPrefs, false);
        return cloudPrefs;
      }
    }
  } catch (_) {}
  return getSavedThemePrefs();
}
