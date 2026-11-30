/**
 * themeEngine.js — Motor Global de Design Tokens, Temas e Paletas (Vestibular+)
 *
 * Gerencia tema (claro / escuro / automático do sistema), paletas predefinidas,
 * cor de destaque personalizada, preview antes de aplicar, persistência em
 * localStorage e sincronização na conta do usuário (Supabase Auth metadata).
 */

export const STORAGE_KEY_THEME = 'vestibular-theme';
export const STORAGE_KEY_PREFS = 'vestibular-theme-prefs';

export const PALETAS_PREDEFINIDAS = [
  {
    id: 'midnight-purple',
    nome: 'Roxa · Midnight Purple',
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
    nome: 'Azul · Ocean Blue',
    descricao: 'Clareza mental com azul oceano e acentos nítidos',
    fundo: '#0B1F33',
    principal: '#1687E8',
    destaque: '#56B4FF',
    superficie: '#142D46',
    texto: '#F8FAFC',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'emerald',
    nome: 'Verde · Emerald',
    descricao: 'Equilíbrio visual com verde esmeralda calmante',
    fundo: '#13231C',
    principal: '#20A477',
    destaque: '#69D5A8',
    superficie: '#1B3329',
    texto: '#F8FAFC',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'graphite',
    nome: 'Grafite · Studio',
    descricao: 'Minimalismo neutro em grafite com foco máximo no conteúdo',
    fundo: '#111317',
    principal: '#475569',
    destaque: '#94A3B8',
    superficie: '#1B1F26',
    texto: '#F8FAFC',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'warm-focus',
    nome: 'Âmbar · Warm Focus',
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
  theme: 'auto',
  palette: 'midnight-purple',
  customPrimary: null,
  customAccent: null,
  customBg: null,
  customSurface: null,
  reducedMotion: false,
  updatedAt: 0,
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

/**
 * Resolve o tema efetivo ('dark' ou 'light') a partir da preferência ('auto' | 'dark' | 'light').
 */
export function resolverTemaEfetivo(themePref, systemPrefersDark = null) {
  if (themePref === 'light') return 'light';
  if (themePref === 'dark') return 'dark';
  if (typeof systemPrefersDark === 'boolean') {
    return systemPrefersDark ? 'dark' : 'light';
  }
  try {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
  } catch (_) {}
  return 'dark';
}

/**
 * Mescla preferências locais e da nuvem escolhendo a versão mais recente.
 */
export function mesclarPreferenciasTema(localPrefs, cloudPrefs, hasLocalSaved = true) {
  if (!cloudPrefs || typeof cloudPrefs !== 'object') {
    return { prefs: { ...DEFAULT_PREFS, ...(localPrefs || {}) }, source: 'local' };
  }
  if (!hasLocalSaved) {
    return { prefs: { ...DEFAULT_PREFS, ...cloudPrefs }, source: 'cloud' };
  }
  const localTs = Number(localPrefs?.updatedAt || 0);
  const cloudTs = Number(cloudPrefs?.updatedAt || 0);
  if (cloudTs > localTs) {
    return { prefs: { ...DEFAULT_PREFS, ...cloudPrefs }, source: 'cloud' };
  }
  return { prefs: { ...DEFAULT_PREFS, ...(localPrefs || {}) }, source: 'local' };
}

export function getSavedThemePrefs() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY_PREFS) : null;
    const parsed = raw ? JSON.parse(raw) : {};
    const legacyTheme = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY_THEME) : null;
    const theme = parsed.theme || legacyTheme || 'auto';
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      theme: ['light', 'dark', 'auto'].includes(theme) ? theme : 'auto',
    };
  } catch (_) {
    return { ...DEFAULT_PREFS };
  }
}

let systemMediaBound = false;
function bindSystemThemeWatcher() {
  if (systemMediaBound) return;
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
  systemMediaBound = true;
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const onChange = () => {
    const saved = getSavedThemePrefs();
    if (saved.theme === 'auto') {
      applyThemePrefs(saved);
    }
  };
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', onChange);
  } else if (typeof mq.addListener === 'function') {
    mq.addListener(onChange);
  }
}

export function applyThemePrefs(prefsInput = null) {
  const prefs = { ...DEFAULT_PREFS, ...(prefsInput || getSavedThemePrefs()) };
  if (typeof document === 'undefined') return prefs;

  bindSystemThemeWatcher();

  const root = document.documentElement;
  const theme = resolverTemaEfetivo(prefs.theme);
  const paletteObj = PALETAS_PREDEFINIDAS.find(p => p.id === prefs.palette) || PALETAS_PREDEFINIDAS[0];

  root.setAttribute('data-theme', theme);
  root.setAttribute('data-theme-mode', ['light', 'dark', 'auto'].includes(prefs.theme) ? prefs.theme : 'auto');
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
    if (prefs.theme === 'auto') {
      toggleBtn.textContent = theme === 'dark' ? '🌗' : '🌗';
      toggleBtn.title = `Tema automático (${theme === 'dark' ? 'Escuro' : 'Claro'}) · Clique para alternar`;
    } else {
      toggleBtn.textContent = theme === 'dark' ? '🌙' : '☀️';
      toggleBtn.title = theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro';
    }
  }

  if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent('vestibular-theme-change', { detail: { ...prefs, effectiveTheme: theme } }));
  }
  return prefs;
}

export function saveThemePrefs(prefsInput, syncCloud = true) {
  const merged = {
    ...getSavedThemePrefs(),
    ...prefsInput,
    updatedAt: prefsInput?.updatedAt ?? (syncCloud ? Date.now() : getSavedThemePrefs().updatedAt || Date.now()),
  };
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
  return saveThemePrefs({ ...DEFAULT_PREFS, updatedAt: Date.now() });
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
    if (!session) return getSavedThemePrefs();

    const cloudPrefs = session?.user?.user_metadata?.theme_prefs;
    const localRaw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY_PREFS) : null;
    const localPrefs = getSavedThemePrefs();
    const { prefs, source } = mesclarPreferenciasTema(localPrefs, cloudPrefs, Boolean(localRaw));

    if (source === 'cloud') {
      saveThemePrefs(prefs, false);
      return prefs;
    }

    if (localRaw && (!cloudPrefs || Number(localPrefs.updatedAt || 0) > Number(cloudPrefs.updatedAt || 0))) {
      sincronizarPreferenciasNuvem(localPrefs).catch(() => {});
    }
    return localPrefs;
  } catch (_) {}
  return getSavedThemePrefs();
}
