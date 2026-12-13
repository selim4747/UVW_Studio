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

// ---------------- Veri Modeli Islemleri ----------------

export function createCharacter({
  id,
  name = 'Kasabalı',
  role = 'townsperson',
  rng = Math.random,
  archetype = 'adult'
} = {}) {
  return {
    id: id || makeId(),
    name,
    role,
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
    appearance: randomAppearance(rng, character.bodyTemplate.archetype || 'adult')
  };
}

export function cloneCharacter(character, overrides = {}) {
  return {
    id: makeId(),
    name: character.name,
    role: character.role,
    bodyTemplate: { ...character.bodyTemplate },
    appearance: { ...character.appearance },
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
    appearance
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

const mat = (color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

export function buildCharacterMesh(character) {
  const c = normalizeCharacter(character) || createCharacter({});
  const b = c.bodyTemplate;
  const a = c.appearance;
  const isEvren = c.role === 'evrengezer';

  const root = new THREE.Group();
  root.scale.setScalar(a.height);
  root.rotation.order = 'YXZ'; // v0.7: once yon (Y), sonra yatma (X)

  const outfit = a.outfit;
  const coatColor = isEvren ? '#0b1220' : a.topColor;
  const pantsColor = isEvren ? '#020617' : a.bottomColor;
  const skinMat = mat(a.skinTone);
  const coatMat = mat(coatColor, 0.75);
  const pantsMat = mat(pantsColor, 0.85);
  const hairMat = mat(a.hairColor, 0.9);
  const eyeMat = isEvren
    ? new THREE.MeshBasicMaterial({ color: '#7dd3fc' }) // parlayan goz
    : new THREE.MeshBasicMaterial({ color: a.eyeColor });

  // Ust govde grubu (kalca hizasinda; postureTilt ile one egilir)
  const upper = new THREE.Group();
  upper.position.y = b.legLength;
  upper.rotation.x = b.postureTilt;
  root.add(upper);

  // Govde
  upper.add(box(b.torsoWidth, b.torsoHeight, 0.32, coatMat, 0, b.torsoHeight / 2, 0));

  // Kafa
  const shape = HEAD_SHAPES[isEvren ? 'box' : a.headShape] || HEAD_SHAPES.box;
  const hs = 0.38 * b.headScale * shape.w;
  const hh = 0.38 * b.headScale * shape.h;
  const headY = b.torsoHeight + 0.02 + hh / 2;
  const headTop = headY + hh / 2;
  upper.add(box(hs, hh, hs, skinMat, 0, headY, 0));

  // Gozler (+Z yonune bakar)
  const ew = isEvren ? 0.09 : 0.06;
  const eh = isEvren ? 0.06 : 0.05;
  const ex = hs * 0.24;
  const eyeY = headY + hs * 0.05;
  const face = isEvren ? 'normal' : a.face;
  if (face === 'hollow') {
    const voidMat = new THREE.MeshBasicMaterial({ color: '#000000' });
    upper.add(box(ew * 1.7, eh * 2.6, 0.04, voidMat, -ex, eyeY, hs / 2));
    upper.add(box(ew * 1.7, eh * 2.6, 0.04, voidMat, ex, eyeY, hs / 2));
    upper.add(box(hs * 0.28, hh * 0.18, 0.04, voidMat, 0, headY - hh * 0.25, hs / 2));
  } else if (face === 'mask') {
    const maskMat = mat('#e5e7eb', 0.5);
    const slitMat = new THREE.MeshBasicMaterial({ color: '#0a0a0a' });
    upper.add(box(hs * 1.04, hh * 0.86, 0.05, maskMat, 0, headY - hh * 0.04, hs / 2 + 0.02));
    upper.add(box(ew * 1.3, 0.03, 0.02, slitMat, -ex, eyeY, hs / 2 + 0.05));
    upper.add(box(ew * 1.3, 0.03, 0.02, slitMat, ex, eyeY, hs / 2 + 0.05));
  } else if (face !== 'faceless') {
    const eyeL = box(ew, eh, 0.04, eyeMat, -ex, eyeY, hs / 2);
    const eyeR = box(ew, eh, 0.04, eyeMat, ex, eyeY, hs / 2);
    eyeL.castShadow = false;
    eyeR.castShadow = false;
    upper.add(eyeL, eyeR);
    if (face === 'grin') {
      const grinMat = new THREE.MeshBasicMaterial({ color: '#f1f5f9' });
      upper.add(box(hs * 0.68, 0.045, 0.03, grinMat, 0, headY - hh * 0.22, hs / 2 + 0.01));
    }
  }

  // Sac (kapusonlu kiyafette sac gorunmez)
  let hairTop = headTop;
  if (outfit === 'hoodie' && !isEvren) {
    // saci gizle
  } else if (a.hairStyle === 'short') {
    upper.add(box(hs * 1.08, 0.16, hs * 1.08, hairMat, 0, headTop - 0.02, 0));
    hairTop = headTop + 0.06;
  } else if (a.hairStyle === 'tall') {
    upper.add(box(hs, 0.34, hs, hairMat, 0, headTop + 0.1, 0));
    hairTop = headTop + 0.27;
  } else if (a.hairStyle === 'long') {
    upper.add(box(hs * 1.08, 0.14, hs * 1.08, hairMat, 0, headTop - 0.01, 0));
    upper.add(box(hs * 1.1, hh * 1.9, 0.08, hairMat, 0, headY - hh * 0.45, -hs / 2 - 0.02));
    upper.add(box(0.07, hh * 1.1, hs * 0.95, hairMat, -(hs / 2 + 0.02), headY - hh * 0.1, 0));
    upper.add(box(0.07, hh * 1.1, hs * 0.95, hairMat, hs / 2 + 0.02, headY - hh * 0.1, 0));
    hairTop = headTop + 0.05;
  } else if (a.hairStyle === 'spiky') {
    [-0.3, -0.1, 0.1, 0.3].forEach((fx, i) => {
      upper.add(box(hs * 0.2, 0.14 + (i % 2) * 0.1, hs * 0.2, hairMat, fx * hs, headTop + 0.05 + (i % 2) * 0.05, 0));
    });
    hairTop = headTop + 0.2;
  } else if (a.hairStyle === 'bob') {
    upper.add(box(hs * 1.1, 0.14, hs * 1.1, hairMat, 0, headTop - 0.01, 0));
    upper.add(box(hs * 1.1, hh * 0.85, 0.08, hairMat, 0, headY - 0.02, -hs / 2 - 0.02));
    upper.add(box(0.07, hh * 0.7, hs * 0.95, hairMat, -(hs / 2 + 0.02), headY - 0.04, 0));
    upper.add(box(0.07, hh * 0.7, hs * 0.95, hairMat, hs / 2 + 0.02, headY - 0.04, 0));
    hairTop = headTop + 0.06;
  }

  // Kapuson (yuz acik; sac ve sapka yerine gecer)
  if (outfit === 'hoodie' && !isEvren) {
    upper.add(box(hs * 1.2, hh * 1.05, 0.2, coatMat, 0, headY, -hs / 2 - 0.06));
    upper.add(box(hs * 1.2, 0.16, hs * 1.18, coatMat, 0, headTop + 0.04, 0));
    upper.add(box(0.12, hh * 1.0, hs * 1.05, coatMat, -(hs / 2 + 0.05), headY, 0));
    upper.add(box(0.12, hh * 1.0, hs * 1.05, coatMat, hs / 2 + 0.05, headY, 0));
    upper.add(box(b.torsoWidth * 0.9, 0.12, 0.4, coatMat, 0, b.torsoHeight + 0.04, 0));
  }

  // Sapka (EvrenGezer her zaman sapkali)
  if ((a.hasHat && outfit !== 'hoodie') || isEvren || outfit === 'uniform') {
    const hatMat = mat(isEvren ? '#020617' : a.bottomColor, 0.85);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(hs * 0.78, hs * 0.78, 0.04, 14), hatMat);
    brim.position.set(0, hairTop + 0.01, 0);
    brim.castShadow = true;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(hs * 0.46, hs * 0.52, 0.2, 14), hatMat);
    crown.position.set(0, hairTop + 0.12, 0);
    crown.castShadow = true;
    upper.add(brim, crown);
  }

  // Kollar (omuz pivotlu)
  const makeLimb = (parent, w, h, d, material, x, y) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.y = -h / 2;
    m.castShadow = true;
    pivot.add(m);
    parent.add(pivot);
    return pivot;
  };

  const armX = b.torsoWidth / 2 + 0.1;
  const leftArm = makeLimb(upper, 0.16, b.armLength, 0.16, coatMat, -armX, b.torsoHeight - 0.07);
  const rightArm = makeLimb(upper, 0.16, b.armLength, 0.16, coatMat, armX, b.torsoHeight - 0.07);

  // Bacaklar (kalca pivotlu, sabit - egilmeye katilmaz)
  const legX = b.torsoWidth * 0.27;
  const legMat = outfit === 'dress' && !isEvren ? skinMat : pantsMat;
  const leftLeg = makeLimb(root, 0.2, b.legLength, 0.2, legMat, -legX, b.legLength);
  const rightLeg = makeLimb(root, 0.2, b.legLength, 0.2, legMat, legX, b.legLength);

  // EvrenGezer'e ozel uzun palto ve yaka (v0.5: normal karakterlerde de 'Palto' kiyafeti)
  if (isEvren || outfit === 'coat') {
    const skirtH = b.legLength * 0.6;
    root.add(box(b.torsoWidth + 0.05, skirtH, 0.37, coatMat, 0, b.legLength - skirtH / 2 + 0.04, 0));
    upper.add(box(b.torsoWidth + 0.07, 0.1, 0.36, coatMat, 0, b.torsoHeight, 0));
  } else if (outfit === 'dress') {
    const skirtH = b.legLength * 0.55;
    root.add(box(b.torsoWidth + 0.22, skirtH, 0.46, coatMat, 0, b.legLength - skirtH / 2 + 0.04, 0));
  } else if (outfit === 'robe') {
    const robeH = b.legLength * 0.97;
    root.add(box(b.torsoWidth + 0.3, robeH, 0.5, coatMat, 0, b.legLength - robeH / 2 + 0.02, 0));
    upper.add(box(b.torsoWidth + 0.34, 0.1, 0.44, coatMat, 0, b.torsoHeight, 0));
    upper.add(box(b.torsoWidth + 0.04, 0.07, 0.34, mat('#2a2118', 0.9), 0, b.torsoHeight * 0.42, 0));
  } else if (outfit === 'suit') {
    upper.add(box(0.14, b.torsoHeight * 0.7, 0.02, mat('#e5e7eb', 0.7), 0, b.torsoHeight * 0.55, 0.17));
    upper.add(box(0.05, b.torsoHeight * 0.55, 0.025, mat('#7f1d1d', 0.7), 0, b.torsoHeight * 0.5, 0.18));
  } else if (outfit === 'uniform') {
    upper.add(box(0.09, 0.09, 0.02, mat('#fbbf24', 0.4), -b.torsoWidth * 0.22, b.torsoHeight * 0.72, 0.17));
    upper.add(box(b.torsoWidth + 0.02, 0.06, 0.34, mat('#111827', 0.8), 0, b.torsoHeight * 0.25, 0));
  }

  // Aksesuarlar (EvrenGezer'in kendine ozel gorunumu korunur)
  if (!isEvren) {
    if (a.accessory === 'glasses') {
      const lensMat = new THREE.MeshBasicMaterial({ color: '#0a0a0a', transparent: true, opacity: 0.6 });
      const lw = ew + 0.07;
      const lh = eh + 0.06;
      const ly = headY + hs * 0.05;
      upper.add(box(lw, lh, 0.02, lensMat, -ex, ly, hs / 2 + 0.045));
      upper.add(box(lw, lh, 0.02, lensMat, ex, ly, hs / 2 + 0.045));
      upper.add(box(ex * 2 - lw + 0.04, 0.025, 0.02, lensMat, 0, ly, hs / 2 + 0.045));
    } else if (a.accessory === 'backpack') {
      upper.add(box(b.torsoWidth * 0.75, b.torsoHeight * 0.62, 0.22, mat(a.bottomColor, 0.9), 0, b.torsoHeight * 0.5, -0.27));
    } else if (a.accessory === 'scarf') {
      const scarfMat = mat('#9f1239', 0.9);
      upper.add(box(b.torsoWidth + 0.06, 0.12, 0.38, scarfMat, 0, b.torsoHeight - 0.02, 0));
      upper.add(box(0.12, 0.38, 0.05, scarfMat, 0.1, b.torsoHeight - 0.24, 0.2));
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

  root.userData = { leftArm, rightArm, leftLeg, rightLeg, upper, body: b };
  return root;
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
