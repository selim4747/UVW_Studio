import { MAX_CHARACTERS, createDefaultCharacters, normalizeCharacter } from './characterFactory.js';
import { THEME_IDS } from './themes.js';
import { CUE_TYPES } from './audioEngine.js';
import { DEFAULT_CARDS, DEFAULT_CINEMA, FX_DEFAULT_DURATION, FX_TYPES, LOOK_PRESETS } from './cinema.js';
import { BUILDING_TYPE_IDS, MAX_PROPS, PROP_TYPE_IDS } from './worldCatalog.js';

// Anahtar bilerek ayni birakildi: v0.1 / v0.2'de kaydedilen veriler kaybolmaz.
const STORAGE_KEY = 'evrengezer_studio_v01_state';

export const MAX_DURATION = 60;

export const CAM_LABELS = {
  drone: 'Drone',
  front: 'Ön Takip',
  shoulder: 'Omuz',
  corner: 'Sokak',
  low: 'Alt Açı',
  free: 'Serbest'
};

// v0.3: saniye bazli karakter olaylari
export const EVENT_TYPES = [
  'stop', 'lookAt', 'speed', 'run', 'injured', 'crawl', 'sleep', 'dead', 'chase',
  'lookAround', 'headCam', 'wave', 'point'
];
export const EVENT_LABELS = {
  stop: 'Dur',
  lookAt: 'Bak',
  speed: 'Hızlan',
  run: 'Koş',
  injured: 'Yaralı yürü',
  crawl: 'Sürün',
  sleep: 'Uyu',
  dead: 'Öl',
  chase: 'Kovala',
  lookAround: 'Etrafı kolla (kafa)',
  headCam: 'Kafa kameraya dön',
  wave: 'El salla',
  point: 'İşaret et'
};
// Hiz carpani kullanan olaylar ve varsayilan degerleri (v0.7: en fazla x6)
export const MAX_SPEED_MULT = 6;
export const DEFAULT_MULT = { speed: 1.8, run: 2.5, injured: 0.45, crawl: 0.25, chase: 2.5 };
export const LOOK_TARGETS = ['camera', 'back', 'left', 'right', 'lead'];
export const LOOK_LABELS = {
  camera: 'Kameraya',
  back: 'Arkasına',
  left: 'Sola',
  right: 'Sağa',
  lead: 'Başrole'
};

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const round1 = (v) => Math.round(v * 10) / 10;

let idSeq = 0;
export function makeStoryId(prefix) {
  idSeq += 1;
  return `${prefix}_${Date.now().toString(36)}${idSeq.toString(36)}`;
}

export function createDemoTown() {
  return {
    streetWidth: 5.5,
    roadPoints: [
      { x: -30, z: 24 },
      { x: -16, z: 16 },
      { x: -4, z: 4 },
      { x: 6, z: -8 },
      { x: 18, z: -18 },
      { x: 30, z: -26 }
    ],
    buildings: [
      { id: 'b1', type: 'house', x: -29, z: 6, w: 9, d: 10, h: 14 },
      { id: 'b2', type: 'apartment', x: -18, z: -3, w: 8, d: 11, h: 19 },
      { id: 'b3', type: 'shop', x: -8, z: -15, w: 9, d: 9, h: 11 },
      { id: 'b4', type: 'tower', x: 4, z: -26, w: 10, d: 9, h: 22 },
      { id: 'b5', type: 'factory', x: 16, z: -34, w: 11, d: 8, h: 15 },
      { id: 'b6', type: 'abandoned', x: -20, z: 26, w: 10, d: 9, h: 13 },
      { id: 'b7', type: 'apartment', x: -7, z: 15, w: 9, d: 10, h: 18 },
      { id: 'b8', type: 'shop', x: 5, z: 3, w: 9, d: 10, h: 12 },
      { id: 'b9', type: 'apartment', x: 16, z: -8, w: 10, d: 9, h: 24 },
      { id: 'b10', type: 'house', x: 27, z: -17, w: 9, d: 10, h: 16 },
      { id: 'b11', type: 'abandoned', x: -28, z: -16, w: 12, d: 12, h: 21 },
      { id: 'b12', type: 'factory', x: 18, z: 14, w: 11, d: 11, h: 15 }
    ],
    props: [
      { id: 'p1', type: 'tree', x: -23, z: 26, rot: 0 },
      { id: 'p2', type: 'bench', x: -17, z: 23, rot: -2.59 },
      { id: 'p3', type: 'hydrant', x: -9, z: 16, rot: 0 },
      { id: 'p4', type: 'car', x: -4, z: 11, rot: 2.36 },
      { id: 'p5', type: 'bin', x: 3, z: 4, rot: 0 },
      { id: 'p6', type: 'mailbox', x: 7, z: -1, rot: -2.33 },
      { id: 'p7', type: 'phonebooth', x: 6, z: -15, rot: 0.73 },
      { id: 'p8', type: 'billboard', x: 18, z: -11, rot: -2.47 },
      { id: 'p9', type: 'tree', x: 24, z: -16, rot: 0 },
      { id: 'p10', type: 'tree', x: 30, z: -19, rot: 0 }
    ]
  };
}

export function createDemoKeyframes() {
  return [
    { id: 'kf1', time: 0.0, mode: 'drone', transition: 'cut', customPos: null, customTarget: null },
    { id: 'kf2', time: 8.0, mode: 'front', transition: 'smooth', customPos: null, customTarget: null },
    { id: 'kf3', time: 20.0, mode: 'corner', transition: 'cut', customPos: null, customTarget: null },
    { id: 'kf4', time: 34.0, mode: 'low', transition: 'smooth', customPos: null, customTarget: null },
    { id: 'kf5', time: 48.0, mode: 'shoulder', transition: 'cut', customPos: null, customTarget: null }
  ];
}

export function createDemoBeats() {
  return [
    { id: 'sb1', start: 0.0, end: 4.0, text: 'T-42 Dosyası: Bu kasabada kimse arkasına bakmaz.' },
    { id: 'sb2', start: 6.0, end: 11.0, text: 'Kural 1: Gece yarısından sonra sokak lambalarına dokunma.' },
    { id: 'sb3', start: 14.0, end: 19.0, text: 'Kural 2: Biri adını fısıldarsa cevap verme.' }
  ];
}

// v0.4: tema anahtar kareleri (saniyeye bagli atmosfer). Varsayilan: baştan sona Gece Sisi.
export function createDefaultThemeKeys() {
  return [{ id: 'th1', time: 0, themeId: 'night', transition: 'cut' }];
}

export function normalizeThemeKey(raw) {
  if (!raw || typeof raw !== 'object' || !THEME_IDS.includes(raw.themeId)) return null;
  const time = Number(raw.time);
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : makeStoryId('th'),
    time: clamp(Number.isFinite(time) ? round1(time) : 0, 0, MAX_DURATION),
    themeId: raw.themeId,
    transition: raw.transition === 'cut' ? 'cut' : 'smooth'
  };
}

// v0.5: harita verisini normalize eder. Eski kayitlarda bina tipi / props yoktur:
// binalar 'apartment' (eski gorunum), props bos liste olur.
export function normalizeMapData(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const num = (v, fallback) => (Number.isFinite(Number(v)) ? Number(v) : fallback);

  const roadPoints = Array.isArray(raw.roadPoints)
    ? raw.roadPoints
        .filter((p) => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.z)))
        .map((p) => ({ x: Number(p.x), z: Number(p.z) }))
    : [];

  const buildings = Array.isArray(raw.buildings)
    ? raw.buildings
        .filter((b) => b && Number.isFinite(Number(b.x)) && Number.isFinite(Number(b.z)))
        .map((b, i) => ({
          id: typeof b.id === 'string' && b.id ? b.id : `b_${i}`,
          type: BUILDING_TYPE_IDS.includes(b.type) ? b.type : 'apartment',
          x: Number(b.x),
          z: Number(b.z),
          w: Math.max(2, num(b.w, 7)),
          d: Math.max(2, num(b.d, 7)),
          h: Math.max(2, num(b.h, 12))
        }))
    : [];

  const props = Array.isArray(raw.props)
    ? raw.props
        .filter((p) => p && PROP_TYPE_IDS.includes(p.type) && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.z)))
        .slice(0, MAX_PROPS)
        .map((p, i) => ({
          id: typeof p.id === 'string' && p.id ? p.id : `p_${i}`,
          type: p.type,
          x: Number(p.x),
          z: Number(p.z),
          rot: num(p.rot, 0)
        }))
    : [];

  return { streetWidth: num(raw.streetWidth, 5.5), roadPoints, buildings, props };
}

// v0.6: karakter bazli sahne kontrolu (hiz, baslangic, yan kayma, yon, yerinde dur, kendi rotasi).
// null = otomatik (eski davranis).
export const MAX_ROUTE_POINTS = 24;

export function normalizeControl(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const speed = Number(raw.speed);
  const start = raw.start === null || raw.start === undefined ? NaN : Number(raw.start);
  const side = raw.side === null || raw.side === undefined ? NaN : Number(raw.side);
  const route = Array.isArray(raw.route)
    ? raw.route
        .filter((p) => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.z)))
        .slice(0, MAX_ROUTE_POINTS)
        .map((p) => ({ x: Number(p.x), z: Number(p.z) }))
    : [];
  return {
    speed: clamp(Number.isFinite(speed) ? Math.round(speed * 10) / 10 : 1, 0.3, 6),
    start: Number.isFinite(start) ? clamp(start, 0, 1) : null,
    side: Number.isFinite(side) ? clamp(Math.round(side * 2) / 2, -5, 5) : null,
    reverse: typeof raw.reverse === 'boolean' ? raw.reverse : null,
    hold: Boolean(raw.hold),
    route
  };
}

export function normalizeControls(raw, characters) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  const ids = new Set((characters || []).map((c) => c.id));
  Object.entries(raw).forEach(([id, ctl]) => {
    if (!ids.has(id)) return; // silinmis karakterlerin kontrolu atilir
    const n = normalizeControl(ctl);
    if (n) out[id] = n;
  });
  return out;
}

export function createDefaultOptions() {
  return {
    reverseWalkers: false,
    recordRes: '720',
    audio: { enabled: true, master: 0.8, ambience: 0.6, sfx: 0.8 }
  };
}

// v0.8: saniyeye bagli ses olaylari
export function normalizeCue(raw) {
  if (!raw || typeof raw !== 'object' || !CUE_TYPES.includes(raw.type)) return null;
  const time = Number(raw.time);
  const volume = Number(raw.volume);
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : makeStoryId('cu'),
    time: clamp(Number.isFinite(time) ? round1(time) : 0, 0, MAX_DURATION),
    type: raw.type,
    volume: clamp(Number.isFinite(volume) ? Math.round(volume * 100) / 100 : 0.8, 0.1, 1)
  };
}

// ---------------- v0.3 normalize yardimcilari (bozuk / eski kayitlara karsi) ----------------

export function normalizeBeat(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.text !== 'string') return null;
  let start = Number(raw.start);
  let end = Number(raw.end);
  if (!Number.isFinite(start)) start = 0;
  start = clamp(round1(start), 0, MAX_DURATION - 0.5);
  if (!Number.isFinite(end)) end = start + 4;
  end = clamp(round1(end), start + 0.5, MAX_DURATION);
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : makeStoryId('sb'),
    start,
    end,
    text: raw.text.slice(0, 160)
  };
}

export function normalizeEvent(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.charId !== 'string') return null;
  const type = EVENT_TYPES.includes(raw.type) ? raw.type : null;
  if (!type) return null;
  const time = Number(raw.time);
  const duration = Number(raw.duration);
  const mult = Number(raw.mult);
  const fallbackMult = DEFAULT_MULT[type] !== undefined ? DEFAULT_MULT[type] : 1.8;
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : makeStoryId('ev'),
    charId: raw.charId,
    type,
    time: clamp(Number.isFinite(time) ? round1(time) : 0, 0, MAX_DURATION),
    duration: clamp(Number.isFinite(duration) ? round1(duration) : 2, 0.5, MAX_DURATION),
    target: LOOK_TARGETS.includes(raw.target) ? raw.target : 'camera',
    mult: clamp(Number.isFinite(mult) ? Math.round(mult * 100) / 100 : fallbackMult, 0.3, MAX_SPEED_MULT),
    victimId: typeof raw.victimId === 'string' && raw.victimId ? raw.victimId : null,
    after: raw.after === 'resume' ? 'resume' : 'stay'
  };
}

export function normalizeOptions(raw) {
  const base = createDefaultOptions();
  if (!raw || typeof raw !== 'object') return base;
  const a = raw.audio && typeof raw.audio === 'object' ? raw.audio : {};
  const vol = (v, d) => (Number.isFinite(Number(v)) ? clamp(Number(v), 0, 1) : d);
  return {
    reverseWalkers: Boolean(raw.reverseWalkers),
    recordRes: raw.recordRes === '1080' ? '1080' : '720',
    audio: {
      enabled: a.enabled === undefined ? true : Boolean(a.enabled),
      master: vol(a.master, 0.8),
      ambience: vol(a.ambience, 0.6),
      sfx: vol(a.sfx, 0.8)
    }
  };
}

// ---------------- v1.0: sinema, efekt olaylari, kartlar, hava ----------------
export const WEATHER_TYPES = ['none', 'rain', 'snow', 'ash'];
export const WEATHER_LABELS = { none: 'Yok', rain: 'Yağmur', snow: 'Kar', ash: 'Kül / kor' };

export function normalizeWeather(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const i = Number(r.intensity);
  return {
    type: WEATHER_TYPES.includes(r.type) ? r.type : 'none',
    intensity: Number.isFinite(i) ? clamp(i, 0, 1) : 0.6
  };
}

export function normalizeCinema(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const num = (v, d) => (Number.isFinite(Number(v)) ? clamp(Number(v), 0, 1) : d);
  const str = (v, d, max) => (typeof v === 'string' && v.trim() ? v.slice(0, max) : d);
  return {
    preset: LOOK_PRESETS[r.preset] || r.preset === 'custom' ? r.preset : 'clean',
    grain: num(r.grain, DEFAULT_CINEMA.grain),
    vignette: num(r.vignette, DEFAULT_CINEMA.vignette),
    scanlines: num(r.scanlines, DEFAULT_CINEMA.scanlines),
    shake: num(r.shake, DEFAULT_CINEMA.shake),
    lampFlicker: num(r.lampFlicker, DEFAULT_CINEMA.lampFlicker),
    cctv: Boolean(r.cctv),
    camLabel: str(r.camLabel, DEFAULT_CINEMA.camLabel, 14),
    clock: /^\d{1,2}:\d{2}:\d{2}$/.test(r.clock) ? r.clock : DEFAULT_CINEMA.clock,
    date: str(r.date, DEFAULT_CINEMA.date, 12)
  };
}

export function normalizeFxCue(raw) {
  if (!raw || typeof raw !== 'object' || !FX_TYPES.includes(raw.type)) return null;
  const time = Number(raw.time);
  const duration = Number(raw.duration);
  const intensity = Number(raw.intensity);
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : makeStoryId('fx'),
    time: clamp(Number.isFinite(time) ? round1(time) : 0, 0, MAX_DURATION),
    type: raw.type,
    duration: clamp(Number.isFinite(duration) ? round1(duration) : FX_DEFAULT_DURATION[raw.type], 0.1, 30),
    intensity: Number.isFinite(intensity) ? clamp(Math.round(intensity * 100) / 100, 0.1, 1) : 1
  };
}

export function normalizeCards(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const ri = r.intro && typeof r.intro === 'object' ? r.intro : {};
  const ro = r.outro && typeof r.outro === 'object' ? r.outro : {};
  const dur = (v, d) => (Number.isFinite(Number(v)) ? clamp(Number(v), 1, 8) : d);
  const txt = (v, d, max) => (typeof v === 'string' ? v.slice(0, max) : d);
  return {
    intro: {
      enabled: Boolean(ri.enabled),
      title: txt(ri.title, DEFAULT_CARDS.intro.title, 40),
      subtitle: txt(ri.subtitle, DEFAULT_CARDS.intro.subtitle, 40),
      duration: dur(ri.duration, DEFAULT_CARDS.intro.duration)
    },
    outro: {
      enabled: Boolean(ro.enabled),
      text: txt(ro.text, DEFAULT_CARDS.outro.text, 50),
      duration: dur(ro.duration, DEFAULT_CARDS.outro.duration)
    }
  };
}

// ---------------- Baslangic durumu, yukleme, kaydetme ----------------
export function defaultFallback() {
  const defaultChars = createDefaultCharacters();
  return {
    duration: MAX_DURATION,
    currentTime: 0,
    isPlaying: false,
    cameraMode: 'drone',
    transitionType: 'cut',
    useKeyframes: true,
    show916: true,
    buildingHeight: 12,
    mapData: createDemoTown(),
    keyframes: createDemoKeyframes(),
    characters: defaultChars,
    leadId: defaultChars[0].id,
    storyBeats: createDemoBeats(),
    charEvents: [],
    charControls: {},
    themeKeys: createDefaultThemeKeys(),
    soundCues: [],
    fxCues: [],
    cinema: normalizeCinema({}),
    cards: normalizeCards({}),
    weather: normalizeWeather({}),
    projectName: 'Adsız proje',
    projectId: null,
    options: createDefaultOptions()
  };
}

// Kaydedilmis (veya projeden gelen) veriyi dogrulayip eksik alanlari varsayilanlarla doldurur.
export function hydrateState(saved, fallback) {
  // v0.1 kayitlarinda characters yoktur; varsayilan havuz kullanilir.
  let characters = Array.isArray(saved.characters)
    ? saved.characters.map(normalizeCharacter).filter(Boolean).slice(0, MAX_CHARACTERS)
    : [];
  if (characters.length === 0) characters = fallback.characters;

  const leadId = characters.some((c) => c.id === saved.leadId) ? saved.leadId : characters[0].id;

  return {
    ...fallback,
    mapData: normalizeMapData(saved.mapData) || fallback.mapData,
    keyframes: Array.isArray(saved.keyframes) ? saved.keyframes : fallback.keyframes,
    characters,
    leadId,
    // v0.1 / v0.2 kayitlarinda storyBeats yoktur; ornek kurallar yuklenir.
    storyBeats: Array.isArray(saved.storyBeats)
      ? saved.storyBeats.map(normalizeBeat).filter(Boolean)
      : fallback.storyBeats,
    charEvents: Array.isArray(saved.charEvents) ? saved.charEvents.map(normalizeEvent).filter(Boolean) : [],
    charControls: normalizeControls(saved.charControls, characters),
    // v0.1 - v0.3 kayitlarinda themeKeys yoktur; Gece Sisi (eski gorunum) kullanilir.
    themeKeys: Array.isArray(saved.themeKeys)
      ? saved.themeKeys.map(normalizeThemeKey).filter(Boolean).sort((a, b) => a.time - b.time)
      : fallback.themeKeys,
    soundCues: Array.isArray(saved.soundCues)
      ? saved.soundCues.map(normalizeCue).filter(Boolean).sort((a, b) => a.time - b.time)
      : [],
    fxCues: Array.isArray(saved.fxCues)
      ? saved.fxCues.map(normalizeFxCue).filter(Boolean).sort((a, b) => a.time - b.time)
      : [],
    cinema: normalizeCinema(saved.cinema),
    cards: normalizeCards(saved.cards),
    weather: normalizeWeather(saved.weather),
    projectName:
      typeof saved.projectName === 'string' && saved.projectName.trim()
        ? saved.projectName.slice(0, 40)
        : fallback.projectName,
    projectId: typeof saved.projectId === 'string' ? saved.projectId : null,
    options: normalizeOptions(saved.options)
  };
}

export function createInitialState() {
  const fallback = defaultFallback();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    return hydrateState(JSON.parse(raw), fallback);
  } catch {
    return fallback;
  }
}

// Kaydedilen / proje dosyasina yazilan alanlar
export function serializeState(state) {
  return {
    mapData: state.mapData,
    keyframes: state.keyframes,
    characters: state.characters,
    leadId: state.leadId,
    storyBeats: state.storyBeats,
    charEvents: state.charEvents,
    charControls: state.charControls,
    themeKeys: state.themeKeys,
    soundCues: state.soundCues,
    fxCues: state.fxCues,
    cinema: state.cinema,
    cards: state.cards,
    weather: state.weather,
    projectName: state.projectName,
    projectId: state.projectId,
    options: state.options
  };
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeState(state)));
  } catch {
    // Depolama doluysa sessiz gec
  }
}

// Calisan durumu (referansi koruyarak) bir proje verisiyle degistirir.
export function replaceState(state, payload) {
  const next = hydrateState(payload && typeof payload === 'object' ? payload : {}, defaultFallback());
  Object.assign(state, next, { currentTime: 0, isPlaying: false });
}
