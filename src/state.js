import { MAX_CHARACTERS, createDefaultCharacters, normalizeCharacter } from './characterFactory.js';
import { THEME_IDS } from './themes.js';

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
export const EVENT_TYPES = ['stop', 'lookAt', 'speed'];
export const EVENT_LABELS = { stop: 'Dur', lookAt: 'Bak', speed: 'Hızlan' };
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
      { id: 'b1', x: -29, z: 6, w: 9, d: 10, h: 14 },
      { id: 'b2', x: -18, z: -3, w: 8, d: 11, h: 19 },
      { id: 'b3', x: -8, z: -15, w: 9, d: 9, h: 11 },
      { id: 'b4', x: 4, z: -26, w: 10, d: 9, h: 22 },
      { id: 'b5', x: 16, z: -34, w: 11, d: 8, h: 15 },
      { id: 'b6', x: -20, z: 26, w: 10, d: 9, h: 13 },
      { id: 'b7', x: -7, z: 15, w: 9, d: 10, h: 18 },
      { id: 'b8', x: 5, z: 3, w: 9, d: 10, h: 12 },
      { id: 'b9', x: 16, z: -8, w: 10, d: 9, h: 24 },
      { id: 'b10', x: 27, z: -17, w: 9, d: 10, h: 16 },
      { id: 'b11', x: -28, z: -16, w: 12, d: 12, h: 21 },
      { id: 'b12', x: 18, z: 14, w: 11, d: 11, h: 15 }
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

export function createDefaultOptions() {
  return { reverseWalkers: false, recordRes: '720' };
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
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : makeStoryId('ev'),
    charId: raw.charId,
    type,
    time: clamp(Number.isFinite(time) ? round1(time) : 0, 0, MAX_DURATION),
    duration: clamp(Number.isFinite(duration) ? round1(duration) : 2, 0.5, 30),
    target: LOOK_TARGETS.includes(raw.target) ? raw.target : 'camera',
    mult: clamp(Number.isFinite(mult) ? Math.round(mult * 100) / 100 : 1.8, 0.3, 3)
  };
}

export function normalizeOptions(raw) {
  const base = createDefaultOptions();
  if (!raw || typeof raw !== 'object') return base;
  return {
    reverseWalkers: Boolean(raw.reverseWalkers),
    recordRes: raw.recordRes === '1080' ? '1080' : '720'
  };
}

export function createInitialState() {
  const defaultChars = createDefaultCharacters();

  const fallback = {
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
    themeKeys: createDefaultThemeKeys(),
    options: createDefaultOptions()
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const saved = JSON.parse(raw);

    // v0.1 kayitlarinda characters yoktur; varsayilan havuz kullanilir.
    let characters = Array.isArray(saved.characters)
      ? saved.characters.map(normalizeCharacter).filter(Boolean).slice(0, MAX_CHARACTERS)
      : [];
    if (characters.length === 0) characters = fallback.characters;

    const leadId = characters.some((c) => c.id === saved.leadId) ? saved.leadId : characters[0].id;

    // v0.1 / v0.2 kayitlarinda storyBeats yoktur; ornek kurallar yuklenir.
    const storyBeats = Array.isArray(saved.storyBeats)
      ? saved.storyBeats.map(normalizeBeat).filter(Boolean)
      : fallback.storyBeats;

    const charEvents = Array.isArray(saved.charEvents)
      ? saved.charEvents.map(normalizeEvent).filter(Boolean)
      : [];

    // v0.1 - v0.3 kayitlarinda themeKeys yoktur; Gece Sisi (eski gorunum) kullanilir.
    const themeKeys = Array.isArray(saved.themeKeys)
      ? saved.themeKeys.map(normalizeThemeKey).filter(Boolean).sort((a, b) => a.time - b.time)
      : fallback.themeKeys;

    return {
      ...fallback,
      mapData: saved.mapData || fallback.mapData,
      keyframes: Array.isArray(saved.keyframes) ? saved.keyframes : fallback.keyframes,
      characters,
      leadId,
      storyBeats,
      charEvents,
      themeKeys,
      options: normalizeOptions(saved.options)
    };
  } catch {
    return fallback;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      mapData: state.mapData,
      keyframes: state.keyframes,
      characters: state.characters,
      leadId: state.leadId,
      storyBeats: state.storyBeats,
      charEvents: state.charEvents,
      themeKeys: state.themeKeys,
      options: state.options
    }));
  } catch {
    // Depolama doluysa sessiz gec
  }
}
