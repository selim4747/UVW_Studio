import { MAX_CHARACTERS, createDefaultCharacters, normalizeCharacter } from './characterFactory.js';

// Anahtar bilerek ayni birakildi: v0.1'de kaydedilen harita/keyframe'ler kaybolmaz.
const STORAGE_KEY = 'evrengezer_studio_v01_state';

export const CAM_LABELS = {
  drone: 'Drone',
  front: 'Ön Takip',
  shoulder: 'Omuz',
  corner: 'Sokak',
  low: 'Alt Açı',
  free: 'Serbest'
};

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

export function createInitialState() {
  const defaultChars = createDefaultCharacters();

  const fallback = {
    duration: 60,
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
    leadId: defaultChars[0].id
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

    return {
      ...fallback,
      mapData: saved.mapData || fallback.mapData,
      keyframes: Array.isArray(saved.keyframes) ? saved.keyframes : fallback.keyframes,
      characters,
      leadId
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
      leadId: state.leadId
    }));
  } catch {
    // Depolama doluysa sessiz gec
  }
}
