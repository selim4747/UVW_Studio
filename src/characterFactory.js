import * as THREE from 'three';

// ---------------------------------------------------------------
// EvrenGezer Studio v0.2/v0.5 - Karakter Fabrikasi (v0.5: karakter tipleri, kiyafet, aksesuar)
// Iki katmanli yapi:
//   bodyTemplate : fiziksel tur (oranlar, yuruyus)
//   appearance   : gorunum (boy, sac, renkler, sapka)
// Hem onizleme sahnesi hem simulation.js ayni mesh'i buradan alir.
// ---------------------------------------------------------------

export const MAX_CHARACTERS = 20;
export const HAIR_STYLES = ['short', 'tall', 'bob', 'bald', 'long', 'spiky'];

// Gecerli en genis araliklar (normalize / kayit dogrulama icin). Tipler bunun icinde kalir.
export const BODY_RANGES = {
  headScale: [0.8, 1.5],
  torsoWidth: [0.3, 1.1],
  torsoHeight: [0.42, 1.2],
  armLength: [0.34, 1.1],
  legLength: [0.34, 1.2],
  postureTilt: [0.0, 0.6],
  walkSpeed: [0.9, 2.8],
  walkSwing: [0.15, 0.9]
};

// v0.5: Karakter tipleri (fiziksel tur). 'adult' = v0.2'deki orijinal araliklar.
export const ARCHETYPES = {
  adult: {
    label: 'Yetişkin',
    ranges: {
      headScale: [0.9, 1.25],
      torsoWidth: [0.46, 0.66],
      torsoHeight: [0.7, 0.95],
      armLength: [0.58, 0.82],
      legLength: [0.7, 0.94],
      postureTilt: [0.0, 0.22],
      walkSpeed: [1.4, 2.4],
      walkSwing: [0.35, 0.75]
    }
  },
  child: {
    label: 'Çocuk',
    ranges: {
      headScale: [1.2, 1.4],
      torsoWidth: [0.4, 0.5],
      torsoHeight: [0.45, 0.56],
      armLength: [0.38, 0.46],
      legLength: [0.38, 0.5],
      postureTilt: [0.0, 0.05],
      walkSpeed: [2.0, 2.6],
      walkSwing: [0.6, 0.85]
    }
  },
  elder: {
    label: 'Yaşlı',
    ranges: {
      headScale: [0.95, 1.1],
      torsoWidth: [0.46, 0.56],
      torsoHeight: [0.66, 0.78],
      armLength: [0.6, 0.72],
      legLength: [0.66, 0.78],
      postureTilt: [0.22, 0.38],
      walkSpeed: [1.05, 1.4],
      walkSwing: [0.22, 0.38]
    }
  },
  tall: {
    label: 'Uzun',
    ranges: {
      headScale: [0.9, 1.0],
      torsoWidth: [0.4, 0.48],
      torsoHeight: [0.92, 1.02],
      armLength: [0.82, 0.88],
      legLength: [0.92, 1.0],
      postureTilt: [0.0, 0.1],
      walkSpeed: [1.9, 2.5],
      walkSwing: [0.4, 0.6]
    }
  },
  giant: {
    label: 'Dev',
    ranges: {
      headScale: [1.0, 1.15],
      torsoWidth: [0.95, 1.08],
      torsoHeight: [1.0, 1.15],
      armLength: [0.95, 1.08],
      legLength: [1.0, 1.15],
      postureTilt: [0.05, 0.15],
      walkSpeed: [1.0, 1.3],
      walkSwing: [0.3, 0.4]
    }
  },
  slender: {
    label: 'Sıska Uzun',
    ranges: {
      headScale: [0.85, 0.95],
      torsoWidth: [0.3, 0.36],
      torsoHeight: [1.05, 1.18],
      armLength: [1.0, 1.1],
      legLength: [1.05, 1.18],
      postureTilt: [0.0, 0.08],
      walkSpeed: [1.4, 1.7],
      walkSwing: [0.3, 0.4]
    }
  },
  hunchback: {
    label: 'Kambur',
    ranges: {
      headScale: [1.0, 1.12],
      torsoWidth: [0.55, 0.65],
      torsoHeight: [0.6, 0.7],
      armLength: [0.8, 0.92],
      legLength: [0.62, 0.72],
      postureTilt: [0.42, 0.58],
      walkSpeed: [1.1, 1.5],
      walkSwing: [0.3, 0.45]
    }
  },
  stocky: {
    label: 'Tıknaz',
    ranges: {
      headScale: [1.0, 1.15],
      torsoWidth: [0.72, 0.84],
      torsoHeight: [0.68, 0.8],
      armLength: [0.5, 0.62],
      legLength: [0.5, 0.64],
      postureTilt: [0.05, 0.16],
      walkSpeed: [1.3, 1.7],
      walkSwing: [0.4, 0.55]
    }
  }
};
export const ARCHETYPE_IDS = Object.keys(ARCHETYPES);

export const OUTFITS = ['default', 'dress', 'hoodie', 'coat', 'suit', 'robe', 'uniform'];
export const OUTFIT_LABELS = {
  default: 'Standart',
  dress: 'Elbise',
  hoodie: 'Kapüşonlu',
  coat: 'Palto',
  suit: 'Takım elbise',
  robe: 'Cüppe',
  uniform: 'Üniforma'
};
export const ACCESSORIES = ['none', 'glasses', 'backpack', 'scarf', 'cane', 'lantern', 'umbrella'];

// v0.8: yuz ve kafa sekli (kutu stili korunur)
export const FACES = ['normal', 'faceless', 'mask', 'hollow', 'grin'];
export const FACE_LABELS = { normal: 'Normal', faceless: 'Yüzsüz', mask: 'Maskeli', hollow: 'Boş gözlü', grin: 'Sırıtan' };
export const HEAD_SHAPES = {
  box: { label: 'Kare', w: 1, h: 1.05 },
  tall: { label: 'Uzun', w: 0.88, h: 1.5 },
  wide: { label: 'Geniş', w: 1.2, h: 0.88 },
  small: { label: 'Küçük', w: 0.78, h: 0.82 }
};
export const HEAD_SHAPE_IDS = Object.keys(HEAD_SHAPES);
export const ACCESSORY_LABELS = {
  none: 'Yok',
  glasses: 'Gözlük',
  backpack: 'Sırt çantası',
  scarf: 'Atkı',
  cane: 'Baston',
  lantern: 'Fener',
  umbrella: 'Şemsiye'
};

export const HEIGHT_RANGE = [0.9, 1.12];

const SKIN_TONES = ['#f1d3bd', '#e2c2a8', '#d7a98a', '#c68863', '#a56a46', '#7a4a2f', '#5b3825'];
const HAIR_COLORS = ['#111827', '#2c1e18', '#3f2e21', '#5c4033', '#78350f', '#a16207', '#9ca3af', '#7f1d1d'];
const EYE_COLORS = ['#38bdf8', '#22c55e', '#a16207', '#78350f', '#94a3b8', '#e2e8f0', '#a855f7'];
const TOP_COLORS = ['#334155', '#475569', '#374151', '#312e81', '#3f3f46', '#7f1d1d', '#14532d', '#78350f', '#1e3a5f', '#6b21a8'];
const BOTTOM_COLORS = ['#0f172a', '#1f2937', '#27272a', '#1c1917', '#172554', '#3f3f46'];

// ---------------- Yardimcilar ----------------
let idSeq = 0;
export function makeId() {
  idSeq += 1;
  return `char_${Date.now().toString(36)}${idSeq.toString(36)}`;
}

// Tohumlu rastgele (varsayilan karakterler her acilista ayni olsun diye)
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const round2 = (v) => Math.round(v * 100) / 100;
const rand = (rng, min, max) => round2(min + (max - min) * rng());
const pick = (rng, list) => list[Math.floor(rng() * list.length) % list.length];
const isHex = (s) => typeof s === 'string' && /^#[0-9a-fA-F]{6}$/.test(s);

function randomBody(rng, archetype = 'adult') {
  const type = ARCHETYPES[archetype] ? archetype : 'adult';
  const body = { templateId: `phys_${String(10 + Math.floor(rng() * 90))}`, archetype: type };
  Object.entries(ARCHETYPES[type].ranges).forEach(([key, [min, max]]) => {
    body[key] = rand(rng, min, max);
  });
  return body;
}

function pickWeighted(rng, entries) {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [value, w] of entries) {
    r -= w;
    if (r <= 0) return value;
  }
  return entries[0][0];
}

function randomAppearance(rng, archetype = 'adult') {
  // Eski alanlar once uretilir (ayni tohum => v0.2 ile ayni sonuc), yeni alanlar sona eklenir.
  const base = {
    height: rand(rng, HEIGHT_RANGE[0], HEIGHT_RANGE[1]),
    skinTone: pick(rng, SKIN_TONES),
    hairStyle: pick(rng, HAIR_STYLES),
    hairColor: pick(rng, HAIR_COLORS),
    eyeColor: pick(rng, EYE_COLORS),
    topColor: pick(rng, TOP_COLORS),
    bottomColor: pick(rng, BOTTOM_COLORS),
    hasHat: rng() < 0.22
  };
  const outfit = pickWeighted(rng, [
    ['default', 0.42], ['dress', 0.1], ['hoodie', 0.1], ['coat', 0.08], ['suit', 0.1], ['robe', 0.08], ['uniform', 0.12]
  ]);
  let accessories = [
    ['none', 0.5], ['glasses', 0.13], ['backpack', 0.12], ['scarf', 0.1], ['lantern', 0.08], ['umbrella', 0.07]
  ];
  if (archetype === 'elder') {
    accessories = [['none', 0.26], ['cane', 0.36], ['glasses', 0.16], ['scarf', 0.08], ['lantern', 0.08], ['umbrella', 0.06]];
  }
  if (archetype === 'child') accessories = [['none', 0.42], ['backpack', 0.38], ['scarf', 0.12], ['lantern', 0.08]];
  const accessory = pickWeighted(rng, accessories);
  // v0.8: yuz ve kafa sekli (en sona eklenen rastgele secimler)
  const face = pickWeighted(rng, [['normal', 0.74], ['faceless', 0.06], ['mask', 0.07], ['hollow', 0.07], ['grin', 0.06]]);
  const headShape = pickWeighted(rng, [['box', 0.6], ['tall', 0.14], ['wide', 0.14], ['small', 0.12]]);
  return { ...base, outfit, accessory, face, headShape };
}

// ---------------- Tip tasarimi (v0.9): cizim sekli / siluet genomu ----------------
// Karakter = fizik (bodyTemplate) + gorunum (appearance) + TIP TASARIMI (design).
// Tasarim; kafa, govde, uzuv sekilleri, goz/agiz duzeni, cikintilar ve yuzey stilini belirler.
// "Yeni Tip" bu genomu rastgele uretir; varyasyonlar ayni tasarimi korur.

export const HEAD_KINDS = ['box', 'sphere', 'cylinder', 'cone', 'pyramid', 'capsule', 'egg', 'diamond'];
export const HEAD_KIND_LABELS = {
  box: 'Kare', sphere: 'Küre', cylinder: 'Silindir', cone: 'Koni', pyramid: 'Piramit',
  capsule: 'Hap', egg: 'Yumurta', diamond: 'Elmas'
};
export const TORSO_KINDS = ['box', 'cylinder', 'cone', 'invCone', 'capsule', 'bulb', 'hourglass', 'trapezoid'];
export const TORSO_KIND_LABELS = {
  box: 'Kare', cylinder: 'Silindir', cone: 'Koni', invCone: 'Ters koni', capsule: 'Hap',
  bulb: 'Top', hourglass: 'Kum saati', trapezoid: 'Yamuk'
};
export const LIMB_KINDS = ['box', 'cylinder', 'taper', 'capsule', 'stick'];
export const LIMB_KIND_LABELS = { box: 'Kare', cylinder: 'Silindir', taper: 'Sivri', capsule: 'Yumuşak', stick: 'Çubuk' };
export const EYE_STYLES = ['dot', 'googly', 'round', 'slit'];
export const MOUTHS = ['none', 'line', 'smile', 'open', 'teeth', 'beak'];
export const FEET_KINDS = ['none', 'box', 'round'];
export const HAND_KINDS = ['none', 'ball', 'box'];
export const EXTRAS = [
  'ears', 'pointEars', 'longEars', 'horns', 'antennae', 'eyestalks', 'crest', 'ruff', 'spikes', 'wings', 'tail'
];
export const EXTRA_LABELS = {
  ears: 'kulak', pointEars: 'sivri kulak', longEars: 'uzun kulak', horns: 'boynuz', antennae: 'anten',
  eyestalks: 'göz sapı', crest: 'ibik', ruff: 'yaka', spikes: 'diken', wings: 'kanat', tail: 'kuyruk'
};
export const SURFACE_KINDS = ['matte', 'glossy', 'clay', 'metal'];
export const SURFACE_LABELS = { matte: 'mat', glossy: 'parlak', clay: 'kil', metal: 'metal' };
export const PATTERNS = ['none', 'stripes', 'dots', 'belt'];
const ACCENT_COLORS = ['#f59e0b', '#ef4444', '#22c55e', '#38bdf8', '#a855f7', '#f472b6', '#e5e7eb', '#14b8a6'];
const EAR_SET = ['ears', 'pointEars', 'longEars'];

export const DESIGN_DEFAULT = {
  name: 'Klasik',
  head: 'box',
  torso: 'box',
  limb: 'box',
  armThick: 1,
  legThick: 1,
  neck: 0,
  eyes: { count: 2, style: 'dot', size: 1 },
  mouth: 'none',
  feet: 'none',
  hands: 'none',
  extras: [],
  surface: 'matte',
  outline: false,
  pattern: 'none',
  accent: '#f59e0b'
};

export function cloneDesign(d) {
  return { ...d, eyes: { ...d.eyes }, extras: [...d.extras] };
}

export function designName(d) {
  return `${HEAD_KIND_LABELS[d.head]} kafa • ${TORSO_KIND_LABELS[d.torso]} gövde`;
}

export function designSummary(d) {
  const ex = d.extras.length ? ` • ${d.extras.map((e) => EXTRA_LABELS[e]).join(', ')}` : '';
  return `${designName(d)} • ${LIMB_KIND_LABELS[d.limb]} uzuv${ex}${d.outline ? ' • konturlu' : ''}`;
}

export function randomDesign(rng = Math.random) {
  const head = pickWeighted(rng, [
    ['box', 0.2], ['sphere', 0.2], ['cylinder', 0.1], ['cone', 0.08], ['pyramid', 0.06],
    ['capsule', 0.1], ['egg', 0.14], ['diamond', 0.06]
  ]);
  const torso = pickWeighted(rng, [
    ['box', 0.18], ['cylinder', 0.14], ['cone', 0.14], ['invCone', 0.12], ['capsule', 0.12],
    ['bulb', 0.12], ['hourglass', 0.08], ['trapezoid', 0.1]
  ]);
  const limb = pickWeighted(rng, [['box', 0.2], ['cylinder', 0.22], ['taper', 0.18], ['capsule', 0.2], ['stick', 0.2]]);

  const eyeCount = pickWeighted(rng, [[1, 0.16], [2, 0.54], [3, 0.16], [4, 0.14]]);
  const eyes = {
    count: eyeCount,
    style: pickWeighted(rng, [['dot', 0.28], ['googly', 0.36], ['round', 0.2], ['slit', 0.16]]),
    size: rand(rng, 0.8, 1.8)
  };

  // Cikintilar: en fazla 3, kulaklardan yalniz biri
  const extras = [];
  const n = pickWeighted(rng, [[0, 0.3], [1, 0.34], [2, 0.24], [3, 0.12]]);
  for (let i = 0; i < n; i += 1) {
    const e = pick(rng, EXTRAS);
    if (extras.includes(e)) continue;
    if (EAR_SET.includes(e) && extras.some((x) => EAR_SET.includes(x))) continue;
    extras.push(e);
  }

  const design = {
    head,
    torso,
    limb,
    armThick: rand(rng, 0.6, 1.9),
    legThick: rand(rng, 0.6, 1.9),
    neck: rng() < 0.6 ? 0 : rand(rng, 0.1, 0.42),
    eyes,
    mouth: pickWeighted(rng, [['none', 0.26], ['line', 0.2], ['smile', 0.2], ['open', 0.1], ['teeth', 0.14], ['beak', 0.1]]),
    feet: pickWeighted(rng, [['none', 0.4], ['box', 0.3], ['round', 0.3]]),
    hands: pickWeighted(rng, [['none', 0.6], ['ball', 0.25], ['box', 0.15]]),
    extras,
    surface: pickWeighted(rng, [['matte', 0.4], ['glossy', 0.26], ['clay', 0.2], ['metal', 0.14]]),
    outline: rng() < 0.38,
    pattern: pickWeighted(rng, [['none', 0.5], ['stripes', 0.2], ['dots', 0.15], ['belt', 0.15]]),
    accent: pick(rng, ACCENT_COLORS)
  };
  design.name = designName(design);
  return design;
}

export function normalizeDesign(raw) {
  const d = cloneDesign(DESIGN_DEFAULT);
  if (!raw || typeof raw !== 'object') return d;
  const oneOf = (v, list, fb) => (list.includes(v) ? v : fb);
  d.head = oneOf(raw.head, HEAD_KINDS, d.head);
  d.torso = oneOf(raw.torso, TORSO_KINDS, d.torso);
  d.limb = oneOf(raw.limb, LIMB_KINDS, d.limb);
  const at = Number(raw.armThick);
  const lt = Number(raw.legThick);
  d.armThick = Number.isFinite(at) ? clamp(at, 0.4, 2.2) : 1;
  d.legThick = Number.isFinite(lt) ? clamp(lt, 0.4, 2.2) : 1;
  const nk = Number(raw.neck);
  d.neck = Number.isFinite(nk) ? clamp(nk, 0, 0.6) : 0;
  const re = raw.eyes && typeof raw.eyes === 'object' ? raw.eyes : {};
  const ec = Number(re.count);
  const es = Number(re.size);
  d.eyes = {
    count: [1, 2, 3, 4].includes(ec) ? ec : 2,
    style: oneOf(re.style, EYE_STYLES, 'dot'),
    size: Number.isFinite(es) ? clamp(es, 0.5, 2.4) : 1
  };
  d.mouth = oneOf(raw.mouth, MOUTHS, 'none');
  d.feet = oneOf(raw.feet, FEET_KINDS, 'none');
  d.hands = oneOf(raw.hands, HAND_KINDS, 'none');
  const ex = Array.isArray(raw.extras) ? raw.extras.filter((e, i, arr) => EXTRAS.includes(e) && arr.indexOf(e) === i) : [];
  d.extras = ex.slice(0, 4);
  d.surface = oneOf(raw.surface, SURFACE_KINDS, 'matte');
  d.outline = Boolean(raw.outline);
  d.pattern = oneOf(raw.pattern, PATTERNS, 'none');
  d.accent = isHex(raw.accent) ? raw.accent : DESIGN_DEFAULT.accent;
  d.name = typeof raw.name === 'string' && raw.name ? raw.name.slice(0, 60) : designName(d);
  return d;
}

// ---------------- Veri Modeli Islemleri ----------------

export function createCharacter({
  id,
  name = 'Kasabalı',
  role = 'townsperson',
  rng = Math.random,
  archetype = 'adult',
  design = null
} = {}) {
  return {
    id: id || makeId(),
    name,
    role,
    bodyTemplate: randomBody(rng, archetype),
    appearance: randomAppearance(rng, archetype),
    design: design ? normalizeDesign(design) : cloneDesign(DESIGN_DEFAULT)
  };
}

// v0.9: "Yeni Tip": tamamen yeni bir cizim sekli (tasarim) + yeni fizik + yeni gorunum uretir.
export function generateNewType(character, rng = Math.random) {
  const archetype = pick(rng, ARCHETYPE_IDS);
  return {
    ...character,
    design: randomDesign(rng),
    bodyTemplate: randomBody(rng, archetype),
    appearance: randomAppearance(rng, archetype)
  };
}

// Sadece bodyTemplate'i yeniden uretir; appearance'a dokunmaz.
// archetype: 'random' => rastgele tip, belirli bir tip => o tip, bos => mevcut tip korunur.
export function randomizeBodyTemplate(character, rng = Math.random, archetype = null) {
  let type = character.bodyTemplate.archetype || 'adult';
  if (archetype === 'random') type = pick(rng, ARCHETYPE_IDS);
  else if (ARCHETYPES[archetype]) type = archetype;
  return {
    ...character,
    bodyTemplate: randomBody(rng, type),
    appearance: { ...character.appearance }
  };
}

// bodyTemplate'e ASLA dokunmaz (birebir kopyalar). Sadece appearance'i yeniler.
// Sonuc: ayni fiziksel turden yeni bir kasabali.
export function generateAppearanceVariation(character, rng = Math.random) {
  return {
    id: makeId(),
    name: character.name,
    role: 'townsperson',
    bodyTemplate: { ...character.bodyTemplate },
    appearance: randomAppearance(rng, character.bodyTemplate.archetype || 'adult'),
    design: cloneDesign(character.design || DESIGN_DEFAULT) // varyasyon tasarimi (tipi) korur
  };
}

export function cloneCharacter(character, overrides = {}) {
  return {
    id: makeId(),
    name: character.name,
    role: character.role,
    bodyTemplate: { ...character.bodyTemplate },
    appearance: { ...character.appearance },
    design: cloneDesign(character.design || DESIGN_DEFAULT),
    ...overrides
  };
}

// localStorage'dan gelen eksik/bozuk veriyi guvenli hale getirir.
export function normalizeCharacter(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string') return null;
  const rb = raw.bodyTemplate || {};
  const ra = raw.appearance || {};

  const bodyTemplate = {
    templateId: typeof rb.templateId === 'string' ? rb.templateId : 'phys_01',
    archetype: ARCHETYPES[rb.archetype] ? rb.archetype : 'adult'
  };
  Object.entries(BODY_RANGES).forEach(([key, [min, max]]) => {
    const v = Number(rb[key]);
    bodyTemplate[key] = Number.isFinite(v) ? clamp(v, min, max) : round2((min + max) / 2);
  });

  const h = Number(ra.height);
  const appearance = {
    height: Number.isFinite(h) ? clamp(h, HEIGHT_RANGE[0], HEIGHT_RANGE[1]) : 1.0,
    skinTone: isHex(ra.skinTone) ? ra.skinTone : SKIN_TONES[1],
    hairStyle: HAIR_STYLES.includes(ra.hairStyle) ? ra.hairStyle : 'short',
    hairColor: isHex(ra.hairColor) ? ra.hairColor : HAIR_COLORS[0],
    eyeColor: isHex(ra.eyeColor) ? ra.eyeColor : EYE_COLORS[0],
    topColor: isHex(ra.topColor) ? ra.topColor : TOP_COLORS[0],
    bottomColor: isHex(ra.bottomColor) ? ra.bottomColor : BOTTOM_COLORS[0],
    hasHat: Boolean(ra.hasHat),
    outfit: OUTFITS.includes(ra.outfit) ? ra.outfit : 'default',
    accessory: ACCESSORIES.includes(ra.accessory) ? ra.accessory : 'none',
    face: FACES.includes(ra.face) ? ra.face : 'normal',
    headShape: HEAD_SHAPES[ra.headShape] ? ra.headShape : 'box'
  };

  return {
    id: raw.id,
    name: typeof raw.name === 'string' && raw.name ? raw.name : 'Kasabalı',
    role: raw.role === 'evrengezer' ? 'evrengezer' : 'townsperson',
    bodyTemplate,
    appearance,
    design: normalizeDesign(raw.design)
  };
}

export function createDefaultCharacters() {
  const list = [];
  // v0.5: taze kurulumda 5 farkli tip (yetiskin, uzun, yasli, tiknaz, cocuk)
  const types = ['adult', 'tall', 'elder', 'stocky', 'child'];
  for (let i = 0; i < 5; i++) {
    list.push(
      createCharacter({
        id: `char_default_${i + 1}`,
        name: `Kasabalı #${i + 1}`,
        role: 'townsperson',
        rng: mulberry32(1000 + i * 77),
        archetype: types[i]
      })
    );
  }
  return list;
}

// ---------------- 3D Mesh Uretimi ----------------

const baseMat = (color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

// v0.9: sekil uretici. Birim geometri, (w, h, d) olcegine buyutulur.
function shapeMesh(kind, w, h, d, material, x = 0, y = 0, z = 0) {
  let geo;
  let sy = h;
  switch (kind) {
    case 'sphere':
    case 'egg':
    case 'bulb':
      geo = new THREE.SphereGeometry(0.5, 18, 14);
      break;
    case 'cylinder':
      geo = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
      break;
    case 'cone': // sivri tepe (kafa) / genis taban (govde)
      geo = new THREE.ConeGeometry(0.5, 1, 16);
      break;
    case 'taper': // govde: genis taban, dar omuz
      geo = new THREE.CylinderGeometry(0.3, 0.5, 1, 16);
      break;
    case 'invCone': // govde: genis omuz, dar bel
      geo = new THREE.CylinderGeometry(0.5, 0.28, 1, 16);
      break;
    case 'pyramid':
      geo = new THREE.ConeGeometry(0.7071, 1, 4);
      geo.rotateY(Math.PI / 4);
      break;
    case 'diamond':
      geo = new THREE.OctahedronGeometry(0.5);
      break;
    case 'capsule':
      geo = new THREE.CapsuleGeometry(0.5, 0.4, 6, 14); // toplam yukseklik 1.4
      sy = h / 1.4;
      break;
    case 'trapezoid':
      geo = new THREE.CylinderGeometry(0.7071, 0.5, 1, 4);
      geo.rotateY(Math.PI / 4);
      break;
    default:
      geo = new THREE.BoxGeometry(1, 1, 1);
      break;
  }
  const mesh = new THREE.Mesh(geo, material);
  mesh.scale.set(w, sy, d);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

// Kafa kesit profili (-0.5..0.5 arasi yukseklik orani -> genislik carpani)
function headProfile(kind, t) {
  switch (kind) {
    case 'sphere':
    case 'egg':
      return Math.sqrt(Math.max(0, 1 - 4 * t * t));
    case 'capsule': {
      const a = Math.abs(t);
      return a < 0.3 ? 1 : Math.sqrt(Math.max(0, 1 - ((a - 0.3) / 0.2) ** 2));
    }
    case 'cone':
    case 'pyramid':
      return Math.max(0.05, 0.5 - t);
    case 'diamond':
      return Math.max(0.05, 1 - 2 * Math.abs(t));
    default:
      return 1;
  }
}

// Kafa yuzeyinin on (z) koordinati: gozler, agiz, gozluk bu yuzeye oturur.
function headFrontZ(kind, hs, hh, x, y) {
  if (kind === 'box') return hs / 2;
  const r = (hs / 2) * headProfile(kind, y / hh);
  if (kind === 'pyramid' || kind === 'cylinder') return kind === 'cylinder' ? Math.sqrt(Math.max(0.0001, (hs / 2) ** 2 - x * x)) : r;
  const inner = r * r - x * x;
  return inner > 0.0004 ? Math.sqrt(inner) : r * 0.3;
}

// Goz yuksekligi (kafa merkezine gore) ve kafa yuksekligi carpani
const EYE_LEVEL = { box: 0.05, sphere: 0.08, egg: 0.14, cylinder: 0.1, cone: -0.14, pyramid: -0.14, capsule: 0.12, diamond: 0.0 };
const HEAD_H_MULT = { egg: 1.25, capsule: 1.1, cone: 1.15, pyramid: 1.15, diamond: 1.1 };
const HAIR_OK = new Set(['box', 'sphere', 'egg', 'cylinder', 'capsule']);
const CLOTHES_OK = new Set(['box', 'cylinder', 'trapezoid', 'invCone', 'capsule']);

const SURFACES = {
  matte: { r: null, m: 0 },
  glossy: { r: 0.22, m: 0.05 },
  clay: { r: 1, m: 0 },
  metal: { r: 0.4, m: 0.55 }
};

export function buildCharacterMesh(character) {
  const c = normalizeCharacter(character) || createCharacter({});
  const b = c.bodyTemplate;
  const a = c.appearance;
  const isEvren = c.role === 'evrengezer';
  const design = isEvren ? cloneDesign(DESIGN_DEFAULT) : c.design;

  const root = new THREE.Group();
  root.scale.setScalar(a.height);
  root.rotation.order = 'YXZ'; // v0.7: once yon (Y), sonra yatma (X)

  // Yuzey stili (mat / parlak / kil / metal) tum malzemelere uygulanir
  const surf = SURFACES[design.surface] || SURFACES.matte;
  const mat = (color, roughness = 0.8) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: surf.r === null ? roughness : surf.r,
      metalness: surf.m
    });

  const outfit = a.outfit;
  const coatColor = isEvren ? '#0b1220' : a.topColor;
  const pantsColor = isEvren ? '#020617' : a.bottomColor;
  const skinMat = mat(a.skinTone);
  const coatMat = mat(coatColor, 0.75);
  const pantsMat = mat(pantsColor, 0.85);
  const hairMat = mat(a.hairColor, 0.9);
  const accentMat = mat(design.accent, 0.7);
  const eyeMat = isEvren
    ? new THREE.MeshBasicMaterial({ color: '#7dd3fc' }) // parlayan goz
    : new THREE.MeshBasicMaterial({ color: a.eyeColor });

  const clothesOk = CLOTHES_OK.has(design.torso);
  const td = design.torso === 'box' ? 0.32 : clamp(b.torsoWidth * 0.7, 0.3, 0.55); // govde derinligi
  const front = td / 2; // govde on yuzu

  // Ust govde grubu (kalca hizasinda; postureTilt ile one egilir)
  const upper = new THREE.Group();
  upper.position.y = b.legLength;
  upper.rotation.x = b.postureTilt;
  root.add(upper);

  // Govde
  if (design.torso === 'hourglass') {
    upper.add(shapeMesh('invCone', b.torsoWidth, b.torsoHeight / 2, td, coatMat, 0, b.torsoHeight * 0.75, 0));
    upper.add(shapeMesh('taper', b.torsoWidth, b.torsoHeight / 2, td, coatMat, 0, b.torsoHeight * 0.25, 0));
  } else if (design.torso === 'bulb') {
    upper.add(shapeMesh('bulb', b.torsoWidth * 1.15, b.torsoHeight, Math.max(td, b.torsoWidth * 0.9), coatMat, 0, b.torsoHeight / 2, 0));
  } else {
    const kind = design.torso === 'cone' ? 'taper' : design.torso;
    upper.add(shapeMesh(kind, b.torsoWidth, b.torsoHeight, td, coatMat, 0, b.torsoHeight / 2, 0));
  }

  // Kafa grubu (v1.0): kafa, yuz, sac, sapka, kulak/boynuz hepsi burada; dikey eksende govdeden bagimsiz doner
  const headG = new THREE.Group();
  upper.add(headG);
  const eyeGroups = []; // goz kirpma icin

  // Boyun (kafa yukselir)
  const neck = design.neck;
  if (neck > 0.02) {
    upper.add(shapeMesh('cylinder', 0.14, neck + 0.04, 0.14, skinMat, 0, b.torsoHeight + neck / 2, 0));
  }

  // Kafa
  const headKind = isEvren ? 'box' : design.head;
  const shape = HEAD_SHAPES[isEvren ? 'box' : a.headShape] || HEAD_SHAPES.box;
  const hs = 0.38 * b.headScale * shape.w;
  const hh = 0.38 * b.headScale * shape.h * (HEAD_H_MULT[headKind] || 1);
  const headY = b.torsoHeight + neck + 0.02 + hh / 2;
  const headTop = headY + hh / 2;
  headG.add(shapeMesh(headKind, hs, hh, hs, skinMat, 0, headY, 0));

  // Gozler (+Z yonune bakar)
  const ew = isEvren ? 0.09 : 0.06;
  const eh = isEvren ? 0.06 : 0.05;
  const eyeRel = hs * EYE_LEVEL[headKind] * (headKind === 'box' ? 1 : hh / hs);
  const eyeY = headY + eyeRel;
  const eyeFront = (x, y) => headFrontZ(headKind, hs, hh, x, y - headY);
  const ex = Math.min(hs * 0.24, (hs / 2) * headProfile(headKind, eyeRel / hh) * 0.7);
  const face = isEvren ? 'normal' : a.face;
  const hasStalks = !isEvren && design.extras.includes('eyestalks');

  const makeEye = (x, y, sizeMul) => {
    const z = eyeFront(x, y);
    const s = design.eyes.size * sizeMul;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    if (isEvren || design.eyes.style === 'dot') {
      g.add(box(ew * s, eh * s, 0.04, eyeMat, 0, 0, 0));
    } else if (design.eyes.style === 'googly') {
      const white = new THREE.Mesh(new THREE.SphereGeometry(0.075 * s, 12, 10), new THREE.MeshBasicMaterial({ color: '#f8fafc' }));
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.038 * s, 10, 8), new THREE.MeshBasicMaterial({ color: '#05070a' }));
      pupil.position.set(-Math.sign(x) * 0.012 * s, 0, 0.06 * s);
      g.add(white, pupil);
    } else if (design.eyes.style === 'round') {
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.05 * s, 10, 8), eyeMat));
    } else {
      g.add(box(0.03 * s, 0.13 * s, 0.04, eyeMat, 0, 0, 0)); // slit
    }
    g.traverse((o) => {
      o.castShadow = false;
    });
    eyeGroups.push(g);
    return g;
  };

  const slits = new THREE.MeshBasicMaterial({ color: '#0a0a0a' });
  if (face === 'hollow') {
    const voidMat = new THREE.MeshBasicMaterial({ color: '#000000' });
    const vz = eyeFront(ex, eyeY) + 0.005;
    headG.add(box(ew * 1.7, eh * 2.6, 0.04, voidMat, -ex, eyeY, vz));
    headG.add(box(ew * 1.7, eh * 2.6, 0.04, voidMat, ex, eyeY, vz));
    headG.add(box(hs * 0.28, hh * 0.18, 0.04, voidMat, 0, headY - hh * 0.25, eyeFront(0, headY - hh * 0.25)));
  } else if (face === 'mask') {
    const maskMat = mat('#e5e7eb', 0.5);
    const mz = headKind === 'box' ? hs / 2 + 0.02 : eyeFront(0, headY) + 0.02;
    headG.add(box(hs * 1.04, hh * 0.86, 0.05, maskMat, 0, headY - hh * 0.04, mz));
    headG.add(box(ew * 1.3, 0.03, 0.02, slits, -ex, eyeY, mz + 0.03));
    headG.add(box(ew * 1.3, 0.03, 0.02, slits, ex, eyeY, mz + 0.03));
  } else if (face !== 'faceless' && !hasStalks) {
    const n = design.eyes.count;
    const eyes = [];
    if (n === 1) eyes.push([0, eyeY, 1.7]);
    else if (n === 3) eyes.push([-ex, eyeY, 1], [ex, eyeY, 1], [0, eyeY + hh * 0.22, 0.8]);
    else if (n === 4) eyes.push([-ex, eyeY, 1], [ex, eyeY, 1], [-ex * 0.55, eyeY + hh * 0.22, 0.75], [ex * 0.55, eyeY + hh * 0.22, 0.75]);
    else eyes.push([-ex, eyeY, 1], [ex, eyeY, 1]);
    eyes.forEach(([x, y, m]) => headG.add(makeEye(x, y, m)));

    // Agiz
    const my = headY - hh * 0.25;
    const mz = eyeFront(0, my);
    const mouth = face === 'grin' ? 'grin' : design.mouth;
    const dark = new THREE.MeshBasicMaterial({ color: '#0a0a0a' });
    const white = new THREE.MeshBasicMaterial({ color: '#f1f5f9' });
    if (mouth === 'grin') {
      headG.add(box(hs * 0.68, 0.045, 0.03, white, 0, headY - hh * 0.22, eyeFront(0, headY - hh * 0.22) + 0.01));
    } else if (mouth === 'line') {
      headG.add(box(hs * 0.4, 0.03, 0.03, dark, 0, my, mz + 0.005));
    } else if (mouth === 'smile') {
      headG.add(box(hs * 0.34, 0.03, 0.03, dark, 0, my - 0.02, mz + 0.005));
      headG.add(box(0.03, 0.05, 0.03, dark, -hs * 0.19, my, mz + 0.005));
      headG.add(box(0.03, 0.05, 0.03, dark, hs * 0.19, my, mz + 0.005));
    } else if (mouth === 'open') {
      headG.add(box(hs * 0.3, hh * 0.16, 0.04, dark, 0, my, mz + 0.005));
    } else if (mouth === 'teeth') {
      headG.add(box(hs * 0.46, hh * 0.18, 0.04, dark, 0, my, mz + 0.005));
      for (let i = -1; i <= 1; i += 1) headG.add(box(hs * 0.1, hh * 0.07, 0.045, white, i * hs * 0.13, my + hh * 0.04, mz + 0.01));
    } else if (mouth === 'beak') {
      const beak = new THREE.Mesh(new THREE.ConeGeometry(hs * 0.14, hs * 0.38, 10), mat('#f59e0b', 0.6));
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, headY - hh * 0.08, eyeFront(0, headY - hh * 0.08) + hs * 0.16);
      beak.castShadow = true;
      headG.add(beak);
    }
  }

  // Sac (kapusonlu kiyafette / sivri kafalarda gorunmez)
  let hairTop = headTop;
  const hairOk = HAIR_OK.has(headKind);
  if ((outfit === 'hoodie' && !isEvren) || !hairOk) {
    // sac yok
  } else if (a.hairStyle === 'short') {
    headG.add(box(hs * 1.08, 0.16, hs * 1.08, hairMat, 0, headTop - 0.02, 0));
    hairTop = headTop + 0.06;
  } else if (a.hairStyle === 'tall') {
    headG.add(box(hs, 0.34, hs, hairMat, 0, headTop + 0.1, 0));
    hairTop = headTop + 0.27;
  } else if (a.hairStyle === 'long') {
    headG.add(box(hs * 1.08, 0.14, hs * 1.08, hairMat, 0, headTop - 0.01, 0));
    headG.add(box(hs * 1.1, hh * 1.9, 0.08, hairMat, 0, headY - hh * 0.45, -hs / 2 - 0.02));
    headG.add(box(0.07, hh * 1.1, hs * 0.95, hairMat, -(hs / 2 + 0.02), headY - hh * 0.1, 0));
    headG.add(box(0.07, hh * 1.1, hs * 0.95, hairMat, hs / 2 + 0.02, headY - hh * 0.1, 0));
    hairTop = headTop + 0.05;
  } else if (a.hairStyle === 'spiky') {
    [-0.3, -0.1, 0.1, 0.3].forEach((fx, i) => {
      headG.add(box(hs * 0.2, 0.14 + (i % 2) * 0.1, hs * 0.2, hairMat, fx * hs, headTop + 0.05 + (i % 2) * 0.05, 0));
    });
    hairTop = headTop + 0.2;
  } else if (a.hairStyle === 'bob') {
    headG.add(box(hs * 1.1, 0.14, hs * 1.1, hairMat, 0, headTop - 0.01, 0));
    headG.add(box(hs * 1.1, hh * 0.85, 0.08, hairMat, 0, headY - 0.02, -hs / 2 - 0.02));
    headG.add(box(0.07, hh * 0.7, hs * 0.95, hairMat, -(hs / 2 + 0.02), headY - 0.04, 0));
    headG.add(box(0.07, hh * 0.7, hs * 0.95, hairMat, hs / 2 + 0.02, headY - 0.04, 0));
    hairTop = headTop + 0.06;
  }

  // Kapuson (yuz acik; sac ve sapka yerine gecer)
  if (outfit === 'hoodie' && !isEvren) {
    headG.add(box(hs * 1.2, hh * 1.05, 0.2, coatMat, 0, headY, -hs / 2 - 0.06));
    headG.add(box(hs * 1.2, 0.16, hs * 1.18, coatMat, 0, headTop + 0.04, 0));
    headG.add(box(0.12, hh * 1.0, hs * 1.05, coatMat, -(hs / 2 + 0.05), headY, 0));
    headG.add(box(0.12, hh * 1.0, hs * 1.05, coatMat, hs / 2 + 0.05, headY, 0));
    upper.add(box(b.torsoWidth * 0.9, 0.12, 0.4, coatMat, 0, b.torsoHeight + 0.04, 0));
  }

  // Sapka (EvrenGezer her zaman sapkali; sivri kafalara konmaz)
  if (hairOk && ((a.hasHat && outfit !== 'hoodie') || isEvren || outfit === 'uniform')) {
    const hatMat = mat(isEvren ? '#020617' : a.bottomColor, 0.85);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(hs * 0.78, hs * 0.78, 0.04, 14), hatMat);
    brim.position.set(0, hairTop + 0.01, 0);
    brim.castShadow = true;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(hs * 0.46, hs * 0.52, 0.2, 14), hatMat);
    crown.position.set(0, hairTop + 0.12, 0);
    crown.castShadow = true;
    headG.add(brim, crown);
  }

  // Uzuvlar (pivotlu): sekil + kalinlik
  const makeLimb = (parent, kind, w, h, material, x, y) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    let geo;
    if (kind === 'cylinder') geo = new THREE.CylinderGeometry(w / 2, w / 2, h, 10);
    else if (kind === 'taper') geo = new THREE.CylinderGeometry(w * 0.62, w * 0.36, h, 10);
    else if (kind === 'stick') geo = new THREE.CylinderGeometry(Math.max(0.025, w * 0.2), Math.max(0.025, w * 0.2), h, 6);
    else if (kind === 'capsule' && h > w + 0.05) geo = new THREE.CapsuleGeometry(w / 2, h - w, 4, 10);
    else geo = new THREE.BoxGeometry(w, h, w);
    const m = new THREE.Mesh(geo, material);
    m.position.y = -h / 2;
    m.castShadow = true;
    pivot.add(m);
    parent.add(pivot);
    return pivot;
  };

  const armW = 0.16 * design.armThick;
  const legW = 0.2 * design.legThick;
  const armX = b.torsoWidth / 2 + armW / 2 + 0.02;
  const leftArm = makeLimb(upper, design.limb, armW, b.armLength, coatMat, -armX, b.torsoHeight - 0.07);
  const rightArm = makeLimb(upper, design.limb, armW, b.armLength, coatMat, armX, b.torsoHeight - 0.07);

  // Bacaklar (kalca pivotlu, sabit - egilmeye katilmaz)
  const legX = Math.max(b.torsoWidth * 0.27, legW * 0.6);
  const legMat = outfit === 'dress' && !isEvren ? skinMat : pantsMat;
  const leftLeg = makeLimb(root, design.limb, legW, b.legLength, legMat, -legX, b.legLength);
  const rightLeg = makeLimb(root, design.limb, legW, b.legLength, legMat, legX, b.legLength);

  // El ve ayak sekilleri
  [leftArm, rightArm].forEach((arm) => {
    if (design.hands === 'ball') {
      const hnd = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.07, armW * 0.8), 10, 8), skinMat);
      hnd.position.y = -b.armLength;
      hnd.castShadow = true;
      arm.add(hnd);
    } else if (design.hands === 'box') {
      arm.add(box(armW * 1.5, armW * 1.3, armW * 1.5, skinMat, 0, -b.armLength, 0));
    }
  });
  [leftLeg, rightLeg].forEach((leg) => {
    if (design.feet === 'box') {
      leg.add(box(legW * 1.2, 0.09, 0.3, mat('#1c1917', 0.9), 0, -b.legLength + 0.045, 0.07));
    } else if (design.feet === 'round') {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), mat('#1c1917', 0.9));
      foot.scale.set(legW * 1.4, 0.16, 0.34);
      foot.position.set(0, -b.legLength + 0.06, 0.07);
      foot.castShadow = true;
      leg.add(foot);
    }
  });

  // Kiyafetler (govde sekli uygunsa)
  if (clothesOk) {
    if (isEvren || outfit === 'coat') {
      const skirtH = b.legLength * 0.6;
      root.add(box(b.torsoWidth + 0.05, skirtH, td + 0.05, coatMat, 0, b.legLength - skirtH / 2 + 0.04, 0));
      upper.add(box(b.torsoWidth + 0.07, 0.1, td + 0.04, coatMat, 0, b.torsoHeight, 0));
    } else if (outfit === 'dress') {
      const skirtH = b.legLength * 0.55;
      root.add(box(b.torsoWidth + 0.22, skirtH, td + 0.14, coatMat, 0, b.legLength - skirtH / 2 + 0.04, 0));
    } else if (outfit === 'robe') {
      const robeH = b.legLength * 0.97;
      root.add(box(b.torsoWidth + 0.3, robeH, td + 0.18, coatMat, 0, b.legLength - robeH / 2 + 0.02, 0));
      upper.add(box(b.torsoWidth + 0.34, 0.1, td + 0.12, coatMat, 0, b.torsoHeight, 0));
      upper.add(box(b.torsoWidth + 0.04, 0.07, td + 0.02, mat('#2a2118', 0.9), 0, b.torsoHeight * 0.42, 0));
    } else if (outfit === 'suit') {
      upper.add(box(0.14, b.torsoHeight * 0.7, 0.02, mat('#e5e7eb', 0.7), 0, b.torsoHeight * 0.55, front + 0.01));
      upper.add(box(0.05, b.torsoHeight * 0.55, 0.025, mat('#7f1d1d', 0.7), 0, b.torsoHeight * 0.5, front + 0.02));
    } else if (outfit === 'uniform') {
      upper.add(box(0.09, 0.09, 0.02, mat('#fbbf24', 0.4), -b.torsoWidth * 0.22, b.torsoHeight * 0.72, front + 0.01));
      upper.add(box(b.torsoWidth + 0.02, 0.06, td + 0.02, mat('#111827', 0.8), 0, b.torsoHeight * 0.25, 0));
    }

    // Desen (govde uzerinde): cizgiler / benekler / kemer
    if (!isEvren && design.pattern === 'stripes') {
      [0.3, 0.52, 0.74].forEach((f) => upper.add(box(b.torsoWidth + 0.02, 0.05, td + 0.02, accentMat, 0, b.torsoHeight * f, 0)));
    } else if (!isEvren && design.pattern === 'dots') {
      [[-0.2, 0.7], [0.18, 0.55], [-0.1, 0.3], [0.22, 0.25]].forEach(([fx, fy]) => {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), accentMat);
        dot.position.set(fx * b.torsoWidth * 1.4, b.torsoHeight * fy, front + 0.005);
        upper.add(dot);
      });
    } else if (!isEvren && design.pattern === 'belt') {
      upper.add(box(b.torsoWidth + 0.03, 0.08, td + 0.03, accentMat, 0, b.torsoHeight * 0.18, 0));
      upper.add(box(0.1, 0.1, 0.03, mat('#fbbf24', 0.4), 0, b.torsoHeight * 0.18, front + 0.02));
    }
  }

  // Aksesuarlar (EvrenGezer'in kendine ozel gorunumu korunur)
  if (!isEvren) {
    if (a.accessory === 'glasses' && face !== 'faceless' && face !== 'mask' && face !== 'hollow') {
      const lensMat = new THREE.MeshBasicMaterial({ color: '#0a0a0a', transparent: true, opacity: 0.6 });
      const gz = eyeFront(ex, eyeY) + 0.045;
      const lw = ew * design.eyes.size + 0.07;
      const lh = eh * design.eyes.size + 0.06;
      headG.add(box(lw, lh, 0.02, lensMat, -ex, eyeY, gz));
      headG.add(box(lw, lh, 0.02, lensMat, ex, eyeY, gz));
      headG.add(box(Math.max(0.02, ex * 2 - lw + 0.04), 0.025, 0.02, lensMat, 0, eyeY, gz));
    } else if (a.accessory === 'backpack') {
      upper.add(box(b.torsoWidth * 0.75, b.torsoHeight * 0.62, 0.22, mat(a.bottomColor, 0.9), 0, b.torsoHeight * 0.5, -front - 0.11));
    } else if (a.accessory === 'scarf') {
      const scarfMat = mat('#9f1239', 0.9);
      upper.add(box(b.torsoWidth + 0.06, 0.12, td + 0.06, scarfMat, 0, b.torsoHeight - 0.02, 0));
      upper.add(box(0.12, 0.38, 0.05, scarfMat, 0.1, b.torsoHeight - 0.24, front + 0.05));
    } else if (a.accessory === 'lantern') {
      const glowMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
      const frameMat = mat('#1f2937', 0.6);
      const ly = -b.armLength - 0.1;
      rightArm.add(box(0.03, 0.14, 0.03, frameMat, 0.02, -b.armLength + 0.02, 0.16));
      rightArm.add(box(0.2, 0.26, 0.2, glowMat, 0.02, ly - 0.08, 0.16));
      rightArm.add(box(0.25, 0.04, 0.25, frameMat, 0.02, ly + 0.07, 0.16));
      rightArm.add(box(0.25, 0.04, 0.25, frameMat, 0.02, ly - 0.23, 0.16));
    } else if (a.accessory === 'umbrella') {
      const poleLen = b.armLength + 0.7;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, poleLen, 6), mat('#111827', 0.6));
      pole.position.set(0.02, -b.armLength + poleLen / 2 - 0.05, 0.1);
      pole.castShadow = true;
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.28, 8), mat('#1f2937', 0.9));
      canopy.position.set(0.02, -b.armLength + poleLen + 0.05, 0.1);
      canopy.castShadow = true;
      rightArm.add(pole, canopy);
    } else if (a.accessory === 'cane') {
      const caneLen = Math.max(0.5, b.legLength + b.torsoHeight - 0.07 - b.armLength + 0.1);
      const caneMat = mat('#5b4126', 0.9);
      rightArm.add(box(0.05, caneLen, 0.05, caneMat, 0.02, -b.armLength - caneLen / 2 + 0.12, 0.14));
    }
  }

  // Cikintilar (v0.9): kulak, boynuz, anten, kuyruk, diken, kanat...
  if (!isEvren) {
    const ex2 = design.extras;
    const earZ = 0;
    if (ex2.includes('ears')) {
      [-1, 1].forEach((s) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(hs * 0.2, 10, 8), skinMat);
        ear.position.set(s * (hs / 2 + 0.01), headY + hh * 0.1, earZ);
        ear.castShadow = true;
        headG.add(ear);
      });
    }
    if (ex2.includes('pointEars')) {
      [-1, 1].forEach((s) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(hs * 0.16, hs * 0.55, 6), skinMat);
        ear.position.set(s * (hs / 2 + 0.06), headY + hh * 0.15, earZ);
        ear.rotation.z = -s * 1.1;
        ear.castShadow = true;
        headG.add(ear);
      });
    }
    if (ex2.includes('longEars')) {
      [-1, 1].forEach((s) => {
        const ear = box(hs * 0.2, hh * 1.1, 0.06, skinMat, s * hs * 0.26, headTop + hh * 0.45, 0);
        ear.rotation.z = -s * 0.18;
        headG.add(ear);
      });
    }
    if (ex2.includes('horns')) {
      const hornMat = mat('#e7e5e4', 0.5);
      [-1, 1].forEach((s) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(hs * 0.13, hs * 0.6, 8), hornMat);
        horn.position.set(s * hs * 0.28, headTop + hs * 0.12, 0);
        horn.rotation.z = -s * 0.35;
        horn.castShadow = true;
        headG.add(horn);
      });
    }
    if (ex2.includes('antennae')) {
      [-1, 1].forEach((s) => {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 5), accentMat);
        stem.position.set(s * hs * 0.22, headTop + 0.15, 0);
        stem.rotation.z = -s * 0.3;
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), accentMat);
        tip.position.set(s * (hs * 0.22 + 0.05), headTop + 0.3, 0);
        headG.add(stem, tip);
      });
    }
    if (ex2.includes('eyestalks')) {
      [-1, 1].forEach((s) => {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 5), skinMat);
        stem.position.set(s * hs * 0.2, headTop + 0.14, 0);
        const eye = new THREE.Mesh(
          new THREE.SphereGeometry(0.08 * design.eyes.size, 10, 8),
          new THREE.MeshBasicMaterial({ color: '#f8fafc' })
        );
        eye.position.set(s * hs * 0.2, headTop + 0.3, 0);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.04 * design.eyes.size, 8, 6), new THREE.MeshBasicMaterial({ color: '#05070a' }));
        pupil.position.set(s * hs * 0.2, headTop + 0.3, 0.06 * design.eyes.size);
        headG.add(stem, eye, pupil);
      });
    }
    if (ex2.includes('crest')) {
      headG.add(box(0.05, 0.22, hs * 0.9, accentMat, 0, headTop + 0.06, 0));
    }
    if (ex2.includes('ruff')) {
      upper.add(shapeMesh('cylinder', b.torsoWidth * 1.35, 0.1, td * 1.5, accentMat, 0, b.torsoHeight + 0.02, 0));
    }
    if (ex2.includes('spikes')) {
      [0.78, 0.58, 0.38].forEach((f) => {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 5), accentMat);
        sp.rotation.x = -Math.PI / 2;
        sp.position.set(0, b.torsoHeight * f, -front - 0.08);
        sp.castShadow = true;
        upper.add(sp);
      });
    }
    if (ex2.includes('wings')) {
      [-1, 1].forEach((s) => {
        const wing = box(0.5, 0.7, 0.04, accentMat, s * (b.torsoWidth / 2 + 0.2), b.torsoHeight * 0.7, -front - 0.08);
        wing.rotation.z = -s * 0.5;
        upper.add(wing);
      });
    }
    if (ex2.includes('tail')) {
      for (let i = 0; i < 3; i += 1) {
        const seg = box(0.1 - i * 0.02, 0.1 - i * 0.02, 0.3, accentMat, 0, b.legLength + 0.12 - i * 0.12, -front - 0.1 - i * 0.26);
        root.add(seg);
      }
    }
  }

  root.userData = { leftArm, rightArm, leftLeg, rightLeg, upper, body: b, head: headG, eyes: eyeGroups };

  // Cizgi film kontur (ters yuzlu siyah govde); yalniz isiklandirilan (standart) malzemelere
  if (design.outline) addOutline(root);
  return root;
}

function addOutline(root) {
  const thick = 0.024;
  const outMat = new THREE.MeshBasicMaterial({ color: '#05070a', side: THREE.BackSide });
  const targets = [];
  root.traverse((o) => {
    if (o.isMesh && o.material && o.material.isMeshStandardMaterial && !o.material.transparent) targets.push(o);
  });
  const tmp = new THREE.Vector3();
  targets.forEach((m) => {
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    m.geometry.boundingBox.getSize(tmp);
    const sx = Math.max(0.02, tmp.x * m.scale.x);
    const sy = Math.max(0.02, tmp.y * m.scale.y);
    const sz = Math.max(0.02, tmp.z * m.scale.z);
    const o = new THREE.Mesh(m.geometry, outMat);
    o.position.copy(m.position);
    o.rotation.copy(m.rotation);
    o.scale.set(m.scale.x * (1 + (2 * thick) / sx), m.scale.y * (1 + (2 * thick) / sy), m.scale.z * (1 + (2 * thick) / sz));
    if (m.parent) m.parent.add(o);
  });
}

// Yurume pozu; ziplama (bob) miktarini dondurur.
export function poseWalker(mesh, phase) {
  const { leftArm, rightArm, leftLeg, rightLeg, body } = mesh.userData;
  const swing = Math.sin(phase) * body.walkSwing;
  leftLeg.rotation.x = swing;
  rightLeg.rotation.x = -swing;
  leftArm.rotation.x = -swing * 0.75;
  rightArm.rotation.x = swing * 0.75;
  return Math.abs(Math.cos(phase)) * 0.06;
}

// v0.7: genel poz uygulayici (simulation.js poz parametrelerini hesaplar).
// p: { legL, legR, armL, armR, armLz, armRz, upperX, upperZ, rootX, rootZ } (radyan)
export function applyPose(mesh, p) {
  const { leftArm, rightArm, leftLeg, rightLeg, upper, body } = mesh.userData;
  leftLeg.rotation.x = p.legL;
  rightLeg.rotation.x = p.legR;
  leftArm.rotation.x = p.armL;
  rightArm.rotation.x = p.armR;
  leftArm.rotation.z = p.armLz;
  rightArm.rotation.z = p.armRz;
  upper.rotation.x = body.postureTilt + p.upperX;
  upper.rotation.z = p.upperZ;
  mesh.rotation.x = p.rootX;
  mesh.rotation.z = p.rootZ;
  if (mesh.userData.head) mesh.userData.head.rotation.y = p.headYaw || 0;
  const blink = p.blink || 0;
  if (mesh.userData.eyes) {
    const sy = Math.max(0.06, 1 - 0.94 * blink);
    mesh.userData.eyes.forEach((e) => {
      e.scale.y = sy;
    });
  }
}

export function resetPose(mesh) {
  const { leftArm, rightArm, leftLeg, rightLeg } = mesh.userData;
  leftArm.rotation.x = 0;
  rightArm.rotation.x = 0;
  leftLeg.rotation.x = 0;
  rightLeg.rotation.x = 0;
}

export function disposeCharacterMesh(mesh) {
  mesh.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) obj.material.dispose();
  });
}
