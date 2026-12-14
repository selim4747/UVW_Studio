import * as THREE from 'three';

// EvrenGezer Studio v0.4 - Atmosfer temalari (Evren Temalari)
// Tema = isik / sis / gokyuzu / lamba paleti. Tema anahtar kareleri (themeKeys) ile saniyeye baglanir.
// 'night' degerleri v0.3'teki sabit atmosferle birebir aynidir (eski kayitlar ayni gorunur).

export const THEME_FADE = 2.0; // yumusak gecis suresi (sn), anahtar saniyesinden itibaren

const RAW = {
  night: {
    label: 'Gece Sisi',
    short: 'Gece',
    icon: '🌙',
    bg: '#090d14', fogDensity: 0.022,
    hemiSky: '#7dd3fc', hemiGround: '#1e293b', hemiInt: 0.75,
    sun: '#bae6fd', sunInt: 0.9, sunX: 25, sunY: 45, sunZ: 20,
    ground: '#111827',
    lamp: '#fbbf24', lampInt: 12, bulb: '#fef08a',
    dust: '#94a3b8', dustOpacity: 0.45,
    wallGlow: '#000000',
    skyTop: '#02040a', skyHorizon: '#0d1624', moonColor: '#e8f1ff', stars: 0.9, moon: 0.85, clouds: 0.3,
    gray: 0, contrast: 1
  },
  day: {
    label: 'Gündüz',
    short: 'Gündüz',
    icon: '☀️',
    bg: '#a8cfe8', fogDensity: 0.01,
    hemiSky: '#dbeafe', hemiGround: '#8b8573', hemiInt: 1.05,
    sun: '#fff1d0', sunInt: 2.0, sunX: 30, sunY: 55, sunZ: 15,
    ground: '#6b7164',
    lamp: '#fde68a', lampInt: 0, bulb: '#9ca3af',
    dust: '#ffffff', dustOpacity: 0.12,
    wallGlow: '#4b5b73',
    skyTop: '#4f8fc9', skyHorizon: '#b9dcf0', moonColor: '#fff1b0', stars: 0, moon: 1, clouds: 0.6,
    gray: 0, contrast: 1
  },
  crimson: {
    label: 'Kızıl Tutulma',
    short: 'Kızıl',
    icon: '🌑',
    bg: '#1f090d', fogDensity: 0.026,
    hemiSky: '#7f1d1d', hemiGround: '#1c0a0d', hemiInt: 0.7,
    sun: '#ef4444', sunInt: 0.85, sunX: -20, sunY: 40, sunZ: 25,
    ground: '#1a0b0e',
    lamp: '#f97316', lampInt: 11, bulb: '#fdba74',
    dust: '#fca5a5', dustOpacity: 0.4,
    wallGlow: '#1f0709',
    skyTop: '#0a0204', skyHorizon: '#4a0d14', moonColor: '#ff3b30', stars: 0.35, moon: 1, clouds: 0.5,
    gray: 0, contrast: 1
  },
  ash: {
    label: 'Soluk Kül (Monokrom)',
    short: 'Kül',
    icon: '⚪',
    bg: '#0b0b0b', fogDensity: 0.028,
    hemiSky: '#e5e5e5', hemiGround: '#171717', hemiInt: 0.75,
    sun: '#ffffff', sunInt: 1.5, sunX: 25, sunY: 45, sunZ: 20,
    ground: '#1a1a1a',
    lamp: '#ffffff', lampInt: 12, bulb: '#ffffff',
    dust: '#d4d4d4', dustOpacity: 0.5,
    wallGlow: '#0a0a0a',
    skyTop: '#050505', skyHorizon: '#202020', moonColor: '#ffffff', stars: 0.4, moon: 0.7, clouds: 0.5,
    gray: 1, contrast: 1.25
  },
  toxic: {
    label: 'Zehirli Yeşil',
    short: 'Zehir',
    icon: '☢️',
    bg: '#091712', fogDensity: 0.026,
    hemiSky: '#34d399', hemiGround: '#052e16', hemiInt: 0.65,
    sun: '#6ee7b7', sunInt: 0.75, sunX: 25, sunY: 45, sunZ: 20,
    ground: '#08140f',
    lamp: '#5eead4', lampInt: 10, bulb: '#99f6e4',
    dust: '#86efac', dustOpacity: 0.45,
    wallGlow: '#03140c',
    skyTop: '#02100a', skyHorizon: '#0e3a26', moonColor: '#9dffb0', stars: 0.3, moon: 0.8, clouds: 0.3,
    gray: 0, contrast: 1
  }
};

export const THEME_IDS = Object.keys(RAW);
export const THEME_LABELS = Object.fromEntries(THEME_IDS.map((id) => [id, RAW[id].label]));
export const THEME_SHORT = Object.fromEntries(THEME_IDS.map((id) => [id, `${RAW[id].icon} ${RAW[id].short}`]));

const COLOR_KEYS = [
  'bg', 'hemiSky', 'hemiGround', 'sun', 'ground', 'lamp', 'bulb', 'dust', 'wallGlow',
  'skyTop', 'skyHorizon', 'moonColor'
];
const NUM_KEYS = [
  'fogDensity', 'hemiInt', 'sunInt', 'sunX', 'sunY', 'sunZ',
  'lampInt', 'dustOpacity', 'gray', 'contrast', 'stars', 'moon', 'clouds'
];

const PARSED = {};
THEME_IDS.forEach((id) => {
  const colors = {};
  COLOR_KEYS.forEach((k) => {
    colors[k] = new THREE.Color(RAW[id][k]);
  });
  const nums = {};
  NUM_KEYS.forEach((k) => {
    nums[k] = RAW[id][k];
  });
  PARSED[id] = { colors, nums };
});

// Her karede yeniden kullanilan sonuc nesnesi (bellek ayirmadan)
export function createThemeState() {
  const out = { activeId: 'night', aId: 'night', bId: 'night', k: 0 };
  COLOR_KEYS.forEach((k) => {
    out[k] = new THREE.Color();
  });
  NUM_KEYS.forEach((k) => {
    out[k] = 0;
  });
  return out;
}

const smooth = (x) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

// Saniye t'de hangi tema(lar) gecerli? Sadece (keys, t)'ye baglidir => deterministik.
export function pickThemeAt(keys, t) {
  const list = Array.isArray(keys) ? keys : [];
  if (list.length === 0) return { aId: 'night', bId: 'night', k: 0, activeId: 'night' };

  let cur = null;
  let first = list[0];
  list.forEach((key) => {
    if (key.time < first.time) first = key;
    if (key.time <= t + 0.001 && (!cur || key.time >= cur.time)) cur = key;
  });
  if (!cur) return { aId: first.themeId, bId: first.themeId, k: 0, activeId: first.themeId };

  let prev = null;
  list.forEach((key) => {
    if (key !== cur && key.time < cur.time && (!prev || key.time >= prev.time)) prev = key;
  });

  if (cur.transition === 'smooth' && prev && t - cur.time < THEME_FADE) {
    return {
      aId: prev.themeId,
      bId: cur.themeId,
      k: smooth((t - cur.time) / THEME_FADE),
      activeId: cur.themeId
    };
  }
  return { aId: cur.themeId, bId: cur.themeId, k: 0, activeId: cur.themeId };
}

export function blendTheme(out, aId, bId, k) {
  const A = PARSED[aId] || PARSED.night;
  const B = PARSED[bId] || PARSED.night;
  COLOR_KEYS.forEach((key) => {
    out[key].copy(A.colors[key]).lerp(B.colors[key], k);
  });
  NUM_KEYS.forEach((key) => {
    out[key] = A.nums[key] + (B.nums[key] - A.nums[key]) * k;
  });
}

export function evaluateTheme(keys, t, out) {
  const p = pickThemeAt(keys, t);
  blendTheme(out, p.aId, p.bId, p.k);
  out.aId = p.aId;
  out.bId = p.bId;
  out.k = p.k;
  out.activeId = p.activeId;
  return out;
}
