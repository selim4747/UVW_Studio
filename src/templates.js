import { makeStoryId, normalizeBeat, normalizeCue, normalizeEvent, normalizeFxCue, normalizeThemeKey, normalizeCards, normalizeCinema, normalizeWeather } from './state.js';
import { LOOK_PRESETS } from './cinema.js';

// EvrenGezer Studio v1.0 - Hazir hikaye sablonlari
// Sablonlar yalnizca HIKAYE katmanini degistirir (altyazi, olay, tema, ses, efekt, kamera, kart, gorunum, hava).
// Harita ve karakter havuzu korunur. Karakterler sirayla kullanilir: Basrol + havuzdan digerleri;
// EvrenGezer rolundeki karakter varsa "takipci" odur, yoksa havuzun son karakteri.

export const TEMPLATES = [
  {
    id: 'nobody-looks-back',
    title: 'T-42: Kimse Arkasına Bakmaz',
    desc: 'Gece sisi, kasaba kuralları, herkesin dönüp kameraya baktığı an, kırmızı tutulma ve kovalamaca. 60 sn.'
  },
  {
    id: 'cctv-chase',
    title: 'CCTV Kovalamaca',
    desc: 'Güvenlik kamerası görüntüsü, yağmur, kalp atışı; takipçi başrolü kovalar.'
  },
  {
    id: 'day-to-nightmare',
    title: 'Gündüz Sakin → Gece Kabus',
    desc: 'Gündüz normal bir sokak; 22. saniyede şimşekle gece olur, kasaba donar.'
  },
  {
    id: 'rainy-abandoned',
    title: 'Yağmurlu Terk Edilmiş Sokak',
    desc: 'Yağmur, şimşek, gök gürültüsü, yaralı bir kasabalı ve yavaş bir yaklaşma.'
  }
];

function pickRoles(state) {
  const chars = state.characters;
  const lead = chars.find((c) => c.id === state.leadId) || chars[0];
  const others = chars.filter((c) => c.id !== lead.id);
  const stalker = others.find((c) => c.role === 'evrengezer') || others[others.length - 1] || lead;
  const rest = others.filter((c) => c.id !== stalker.id);
  return { lead, stalker, rest, all: chars };
}

export function applyTemplate(state, id) {
  const { lead, stalker, rest, all } = pickRoles(state);
  const beats = [];
  const events = [];
  const themes = [];
  const cues = [];
  const fx = [];
  const kfs = [];
  let cinema = {};
  let cards = {};
  let weather = { type: 'none', intensity: 0.6 };

  const B = (start, end, text) => beats.push(normalizeBeat({ id: makeStoryId('sb'), start, end, text }));
  const E = (ch, type, time, duration, extra = {}) =>
    events.push(normalizeEvent({ id: makeStoryId('ev'), charId: ch.id, type, time, duration, ...extra }));
  const T = (time, themeId, transition = 'smooth') =>
    themes.push(normalizeThemeKey({ id: makeStoryId('th'), time, themeId, transition }));
  const S = (time, type, volume = 0.8) => cues.push(normalizeCue({ id: makeStoryId('cu'), time, type, volume }));
  const F = (time, type, extra = {}) => fx.push(normalizeFxCue({ id: makeStoryId('fx'), time, type, ...extra }));
  const K = (time, mode, transition = 'cut', targetId = null) =>
    kfs.push({ id: makeStoryId('kf'), time, mode, transition, customPos: null, customTarget: null, targetId });

  if (id === 'nobody-looks-back') {
    cinema = { ...LOOK_PRESETS.cinematic, preset: 'cinematic', lampFlicker: 0.3 };
    cards = {
      intro: { enabled: true, title: 'T-42 DOSYASI', subtitle: 'KURAL 1', duration: 3 },
      outro: { enabled: true, text: 'DEVAMI GELECEK...', duration: 3 }
    };
    B(3.5, 8, 'T-42 Dosyası: Bu kasabada kimse arkasına bakmaz.');
    B(11, 16, 'Kural 1: Adın fısıldanırsa dönüp bakma.');
    B(28, 34, 'Kural 2: Ayak sesin sana ait değilse dur.');
    B(46, 52, 'Kural 3: Arkandakini asla görme.');
    T(0, 'night', 'cut');
    T(40, 'crimson', 'smooth');
    rest.forEach((c) => {
      E(c, 'stop', 20, 6);
      E(c, 'headCam', 20.5, 5);
    });
    E(lead, 'stop', 26, 3);
    E(lead, 'lookAt', 27, 2.5, { target: 'back' });
    if (stalker.id !== lead.id) {
      E(stalker, 'chase', 41, 17, { mult: 3.5, victimId: lead.id, after: 'stay' });
      E(lead, 'run', 41, 17, { mult: 2.5 });
    }
    S(11.5, 'whisper', 0.7);
    S(26, 'creak', 0.8);
    S(39, 'heartbeat', 0.8);
    S(40, 'sting', 0.8);
    S(55, 'boom', 0.9);
    F(26.2, 'glitch');
    F(36, 'flicker', { duration: 3 });
    F(40, 'redflash');
    F(58, 'blackout', { duration: 2 });
    K(0, 'drone');
    K(8, 'front', 'smooth');
    K(18, 'shoulder');
    K(30, 'corner');
    K(42, 'low', 'smooth', stalker.id);
    K(52, 'front');
  } else if (id === 'cctv-chase') {
    cinema = { ...LOOK_PRESETS.cctv, preset: 'cctv', camLabel: 'KAM 07', clock: '03:12:40', date: '14.12.2026' };
    cards = { intro: { enabled: false }, outro: { enabled: true, text: 'KAYIT SONA ERDİ', duration: 2.5 } };
    weather = { type: 'rain', intensity: 0.7 };
    B(2, 7, 'Gece 03:12. Sokakta kimse olmamalıydı.');
    B(20, 26, 'Koşma. Arkanı dönme.');
    T(0, 'ash', 'cut');
    E(lead, 'stop', 8, 3);
    E(lead, 'lookAt', 9, 2, { target: 'camera' });
    if (stalker.id !== lead.id) {
      E(stalker, 'chase', 12, 40, { mult: 3.2, victimId: lead.id, after: 'stay' });
    }
    E(lead, 'run', 12, 40, { mult: 2.4 });
    S(11.5, 'sting', 0.8);
    S(14, 'heartbeat', 0.8);
    S(50, 'shriek', 0.7);
    F(11.8, 'glitch');
    F(30, 'glitch', { duration: 0.6 });
    F(50, 'flash');
    K(0, 'corner');
    K(10, 'front', 'smooth');
    K(24, 'drone', 'smooth');
    K(40, 'low', 'smooth', stalker.id);
  } else if (id === 'day-to-nightmare') {
    cinema = { ...LOOK_PRESETS.clean, preset: 'clean' };
    cards = { intro: { enabled: true, title: 'SAKİN BİR GÜN', subtitle: '', duration: 2.5 }, outro: { enabled: false } };
    B(4, 9, 'Her şey normaldi.');
    B(24, 30, 'Sonra herkes aynı anda durdu.');
    T(0, 'day', 'cut');
    T(22, 'night', 'smooth');
    T(44, 'crimson', 'smooth');
    all.forEach((c) => {
      E(c, 'stop', 24, 8);
      E(c, 'lookAt', 24.5, 7, { target: 'camera' });
    });
    if (rest[1]) E(rest[1], 'sleep', 5, 15);
    S(22, 'bell', 0.9);
    S(22.5, 'thunder', 0.8);
    S(45, 'sting', 0.8);
    F(22, 'lightning');
    F(44, 'redflash');
    K(0, 'drone');
    K(10, 'front', 'smooth');
    K(22, 'corner');
    K(36, 'low', 'smooth');
  } else if (id === 'rainy-abandoned') {
    cinema = { ...LOOK_PRESETS.vhs, preset: 'vhs', lampFlicker: 0.5 };
    cards = { intro: { enabled: false }, outro: { enabled: false } };
    weather = { type: 'rain', intensity: 0.85 };
    B(2, 7, 'Terk edilmiş sokakta biri hâlâ yürüyor.');
    B(30, 36, 'Yaralıydı. Ama dönüp bakmadı.');
    T(0, 'night', 'cut');
    if (rest[0]) {
      E(rest[0], 'injured', 6, 40);
      E(rest[0], 'crawl', 46, 12);
    }
    E(lead, 'stop', 20, 4);
    E(lead, 'lookAt', 21, 3, { target: 'back' });
    S(12, 'thunder', 0.9);
    S(34, 'thunder', 0.9);
    S(21, 'creak', 0.7);
    F(11.3, 'lightning');
    F(33.3, 'lightning');
    F(21, 'flicker', { duration: 3 });
    K(0, 'drone');
    K(8, 'shoulder', 'smooth');
    K(22, 'low', 'smooth', rest[0] ? rest[0].id : null);
    K(40, 'front');
  } else {
    return false;
  }

  state.storyBeats = beats;
  state.charEvents = events;
  state.themeKeys = themes;
  state.soundCues = cues;
  state.fxCues = fx;
  state.keyframes = kfs;
  state.cinema = normalizeCinema({ ...cinema });
  state.cards = normalizeCards(cards);
  state.weather = normalizeWeather(weather);
  state.useKeyframes = true;
  state.currentTime = 0;
  return true;
}
