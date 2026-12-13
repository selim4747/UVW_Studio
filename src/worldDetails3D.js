import * as THREE from 'three';

// EvrenGezer Studio v0.5 - Bina tipleri ve sokak objeleri (prosedurel, harici dosya yok)

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function toTexture(canvas, repeat = false) {
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// ---------------------------------------------------------------
// Duvar dokulari (128x256)
// ---------------------------------------------------------------
function drawWindow(ctx, x, y, w, h, lit, rand) {
  ctx.fillStyle = '#0b0d12';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = lit ? (rand() > 0.6 ? '#fde68a' : '#f59e0b') : '#111827';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#0b0d12';
  ctx.fillRect(x + w / 2 - 1, y, 2, h);
  ctx.fillRect(x, y + h / 2 - 1, w, 2);
}

function textureHouse() {
  const c = canvasOf(128, 256);
  const ctx = c.getContext('2d');
  const rand = seeded(4101);
  ctx.fillStyle = '#2d2a33';
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = '#25222b';
  for (let y = 0; y < 256; y += 14) ctx.fillRect(0, y, 128, 2);
  ctx.fillStyle = '#1b1a20';
  ctx.fillRect(0, 232, 128, 24);
  [30, 150].forEach((y) => {
    [16, 76].forEach((x) => drawWindow(ctx, x, y, 36, 48, rand() > 0.45, rand));
  });
  return toTexture(c, true);
}

function textureShop() {
  const c = canvasOf(128, 256);
  const ctx = c.getContext('2d');
  const rand = seeded(5202);
  ctx.fillStyle = '#322b25';
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = '#2a241f';
  for (let y = 0; y < 256; y += 20) ctx.fillRect(0, y, 128, 2);
  [16, 76].forEach((x) => drawWindow(ctx, x, 40, 36, 40, rand() > 0.5, rand));
  // buyuk vitrin
  ctx.fillStyle = '#0b0d12';
  ctx.fillRect(8, 128, 112, 100);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(12, 132, 104, 92);
  ctx.fillStyle = '#92400e';
  ctx.fillRect(12, 190, 104, 34);
  ctx.fillStyle = '#0b0d12';
  [44, 78].forEach((x) => ctx.fillRect(x, 132, 3, 92));
  return toTexture(c, true);
}

function textureFactory() {
  const c = canvasOf(128, 256);
  const ctx = c.getContext('2d');
  const rand = seeded(6303);
  ctx.fillStyle = '#3c201b';
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = '#291410';
  for (let y = 0; y < 256; y += 8) {
    ctx.fillRect(0, y, 128, 1);
    const off = (y / 8) % 2 === 0 ? 0 : 8;
    for (let x = off; x < 128; x += 16) ctx.fillRect(x, y, 1, 8);
  }
  // yuksek, dar fabrika pencereleri
  for (let col = 0; col < 4; col++) {
    drawWindow(ctx, 10 + col * 30, 40, 18, 22, rand() > 0.85, rand);
    drawWindow(ctx, 10 + col * 30, 110, 18, 22, rand() > 0.85, rand);
  }
  ctx.fillStyle = 'rgba(15,8,6,0.5)';
  for (let i = 0; i < 6; i++) ctx.fillRect(rand() * 120, rand() * 200, 6 + rand() * 8, 30 + rand() * 60);
  return toTexture(c, true);
}

function textureAbandoned() {
  const c = canvasOf(128, 256);
  const ctx = c.getContext('2d');
  const rand = seeded(7404);
  ctx.fillStyle = '#1f2228';
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = 'rgba(8,10,14,0.55)';
  for (let i = 0; i < 12; i++) ctx.fillRect(rand() * 120, 0, 3 + rand() * 6, 60 + rand() * 190);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 4; col++) {
      const x = 10 + col * 30;
      const y = 8 + row * 32;
      ctx.fillStyle = '#05070a';
      ctx.fillRect(x, y, 16, 18);
      const r = rand();
      if (r > 0.7) {
        ctx.fillStyle = '#4a3a28'; // tahta kapama
        ctx.fillRect(x - 2, y + 4, 20, 4);
        ctx.fillRect(x - 2, y + 11, 20, 4);
      } else if (r > 0.45) {
        ctx.strokeStyle = '#475569'; // kirik cam
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 16, y + 18);
        ctx.moveTo(x + 16, y);
        ctx.lineTo(x + 5, y + 18);
        ctx.stroke();
      }
    }
  }
  return toTexture(c, true);
}

function textureTower() {
  const c = canvasOf(128, 256);
  const ctx = c.getContext('2d');
  const rand = seeded(8505);
  ctx.fillStyle = '#2f3542';
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = '#1f2430';
  for (let y = 0; y < 256; y += 16) {
    ctx.fillRect(0, y, 128, 2);
    const off = (y / 16) % 2 === 0 ? 0 : 16;
    for (let x = off; x < 128; x += 32) ctx.fillRect(x, y, 2, 16);
  }
  [24, 84].forEach((x) => {
    [30, 110, 190].forEach((y) => {
      ctx.fillStyle = '#0b0d12';
      ctx.fillRect(x - 2, y - 2, 20, 40);
      ctx.fillStyle = rand() > 0.8 ? '#f59e0b' : '#10141c';
      ctx.fillRect(x, y, 16, 36);
    });
  });
  return toTexture(c, true);
}

// Kalici malzemeler (WorldBuilder3D bir kez olusturur)
export function createDetailMaterials() {
  const std = (color, roughness = 0.85, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });

  return {
    wall: {
      house: std('#ffffff', 0.9, { map: textureHouse() }),
      shop: std('#ffffff', 0.9, { map: textureShop() }),
      factory: std('#ffffff', 0.95, { map: textureFactory() }),
      abandoned: std('#ffffff', 0.95, { map: textureAbandoned() }),
      tower: std('#ffffff', 0.9, { map: textureTower() })
    },
    roofHouse: std('#3a2325', 0.9),
    chimney: std('#241c1a', 0.95),
    doorWood: std('#3b2412', 0.9),
    porchLight: new THREE.MeshBasicMaterial({ color: '#fde68a' }),
    awning: std('#7f1d1d', 0.8),
    metal: std('#3f4650', 0.5, { metalness: 0.5 }),
    rollerDoor: std('#2b3038', 0.7, { metalness: 0.3 }),
    factoryStack: std('#4a2a22', 0.95),
    stone: std('#3b4252', 0.9),
    spire: std('#1f2937', 0.8),
    plank: std('#4a3a28', 0.95),
    carBody: std('#4b5563', 0.6, { metalness: 0.3 }),
    carGlass: std('#0b1220', 0.2),
    tire: std('#0a0a0a', 0.9),
    trunk: std('#2b1d14', 1),
    wood: std('#5b4126', 0.9),
    iron: std('#1f2937', 0.6, { metalness: 0.4 }),
    hydrant: std('#b91c1c', 0.6),
    mailbox: std('#1d4ed8', 0.6),
    bin: std('#14532d', 0.8),
    booth: std('#9f1239', 0.6),
    boothGlass: new THREE.MeshStandardMaterial({
      color: '#9be7ff',
      transparent: true,
      opacity: 0.22,
      roughness: 0.1
    }),
    boothLight: new THREE.MeshBasicMaterial({ color: '#fde68a' }),
    billboardFrame: std('#27272a', 0.7)
  };
}

// ---------------------------------------------------------------
// Yardimcilar
// ---------------------------------------------------------------
function textTexture(lines, { w = 256, h = 128, bg = '#0b0f14', fg = '#e2e8f0', size = 44, border = null } = {}) {
  const c = canvasOf(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
  }
  ctx.fillStyle = fg;
  ctx.font = `bold ${size}px "Courier New", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lh = size * 1.15;
  const y0 = h / 2 - ((lines.length - 1) * lh) / 2;
  lines.forEach((l, i) => ctx.fillText(l, w / 2, y0 + i * lh));
  return toTexture(c);
}

function tempMaterial(map) {
  const m = new THREE.MeshBasicMaterial({ map });
  m.userData.temp = true;
  return m;
}

function mesh(geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

const boxM = (w, h, d, material, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z);

function nearestRoadPoint(pts, x, z) {
  let best = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const len2 = abx * abx + abz * abz;
    if (len2 < 0.01) continue;
    const t = clamp(((x - a.x) * abx + (z - a.z) * abz) / len2, 0, 1);
    const qx = a.x + abx * t;
    const qz = a.z + abz * t;
    const d = Math.hypot(qx - x, qz - z);
    if (!best || d < best.d) best = { d, x: qx, z: qz };
  }
  return best;
}

// Binanin yola bakan yuzu: { cx, cz, nx, nz, len, off, ry }
function facing(b, pts) {
  const cx = b.x + b.w / 2;
  const cz = b.z + b.d / 2;
  let nx = 0;
  let nz = 1;
  const q = nearestRoadPoint(pts || [], cx, cz);
  if (q) {
    const vx = (q.x - cx) / (b.w / 2);
    const vz = (q.z - cz) / (b.d / 2);
    if (Math.abs(vx) > Math.abs(vz)) {
      nx = Math.sign(vx) || 1;
      nz = 0;
    } else {
      nx = 0;
      nz = Math.sign(vz) || 1;
    }
  }
  return {
    cx,
    cz,
    nx,
    nz,
    len: nx !== 0 ? b.d : b.w,
    off: nx !== 0 ? b.w / 2 : b.d / 2,
    ry: Math.atan2(nx, nz)
  };
}

// Yuz uzerinde yerel koordinat: x = yuz boyunca, y = yukari, z = disari
function faceGroup(group, f, extraOut = 0) {
  const g = new THREE.Group();
  g.position.set(f.cx + f.nx * (f.off + extraOut), 0, f.cz + f.nz * (f.off + extraOut));
  g.rotation.y = f.ry;
  group.add(g);
  return g;
}

function body(group, b, H, wallMat, roofMat, w = b.w, d = b.d, y0 = 0, cx = b.x + b.w / 2, cz = b.z + b.d / 2) {
  const mats = [wallMat, wallMat, roofMat, roofMat, wallMat, wallMat];
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, H - y0, d), mats);
  m.position.set(cx, y0 + (H - y0) / 2, cz);
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  return m;
}

const SHOP_NAMES = ['MARKET', 'ECZANE', 'KUAFÖR', 'LOKANTA', 'SAATÇİ', 'KİTAPÇI'];
const BILLBOARD_TEXTS = [['ARKANA', 'BAKMA'], ['T-42'], ['DUR'], ['KİMSE', 'YOK'], ['GERİ', 'DÖN']];

// ---------------------------------------------------------------
// Bina tipleri
// ---------------------------------------------------------------
function buildHouse(group, b, ctx, f) {
  const { M } = ctx;
  const H = clamp(b.h, 3.5, 8);
  body(group, b, H, M.wall.house, ctx.roofMat);

  const rh = clamp(Math.min(b.w, b.d) * 0.4, 1.6, 3.2);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.7071, 1, 4), M.roofHouse);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(b.w * 1.15, rh, b.d * 1.15);
  roof.position.set(f.cx, H + rh / 2, f.cz);
  roof.castShadow = true;
  group.add(roof);

  group.add(boxM(0.7, rh * 0.9, 0.7, M.chimney, f.cx + b.w * 0.28, H + rh * 0.55, f.cz - b.d * 0.25));

  const g = faceGroup(group, f, 0.05);
  g.add(boxM(1.1, 2.1, 0.14, M.doorWood, 0, 1.05, 0));
  g.add(boxM(0.22, 0.22, 0.1, M.porchLight, 0.95, 2.2, 0.05));
}

function buildShop(group, b, ctx, f, idx) {
  const { M } = ctx;
  const H = clamp(b.h, 3.5, 6);
  body(group, b, H, M.wall.shop, ctx.roofMat);
  group.add(
    boxM(b.w + 0.35, 0.35, b.d + 0.35, ctx.roofMat, f.cx, H + 0.17, f.cz)
  );

  const g = faceGroup(group, f);
  const awning = boxM(f.len * 0.9, 0.12, 1.5, M.awning, 0, 2.7, 0.75);
  awning.rotation.x = 0.28;
  g.add(awning);

  const name = SHOP_NAMES[(hashStr(b.id || String(idx)) + idx) % SHOP_NAMES.length];
  const signMat = tempMaterial(
    textTexture([name], { w: 256, h: 64, bg: '#1f1303', fg: '#fbbf24', size: 36, border: '#92400e' })
  );
  const sign = new THREE.Mesh(new THREE.BoxGeometry(Math.min(f.len * 0.75, 6), 0.9, 0.2), [
    M.metal, M.metal, M.metal, M.metal, signMat, M.metal
  ]);
  sign.position.set(0, Math.min(H - 0.6, 3.7), 0.12);
  g.add(sign);
}

function buildTower(group, b, ctx, f) {
  const { M } = ctx;
  const H = Math.max(b.h, 16);
  const podiumH = H * 0.35;
  body(group, b, podiumH, M.wall.tower, ctx.roofMat);

  const sw = b.w * 0.62;
  const sd = b.d * 0.62;
  body(group, b, H, M.wall.tower, ctx.roofMat, sw, sd, podiumH, f.cx, f.cz);

  const spireH = clamp(Math.min(b.w, b.d) * 0.9, 4, 7);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.7071, 1, 4), M.spire);
  spire.rotation.y = Math.PI / 4;
  spire.scale.set(sw * 1.12, spireH, sd * 1.12);
  spire.position.set(f.cx, H + spireH / 2, f.cz);
  spire.castShadow = true;
  group.add(spire);

  // Saat (yola bakan yuz)
  const c = canvasOf(128, 128);
  const ctx2 = c.getContext('2d');
  ctx2.fillStyle = '#d6d3c4';
  ctx2.beginPath();
  ctx2.arc(64, 64, 60, 0, Math.PI * 2);
  ctx2.fill();
  ctx2.strokeStyle = '#1f2937';
  ctx2.lineWidth = 6;
  ctx2.stroke();
  ctx2.lineCap = 'round';
  ctx2.lineWidth = 7;
  ctx2.beginPath();
  ctx2.moveTo(64, 64);
  ctx2.lineTo(64, 24);
  ctx2.stroke();
  ctx2.lineWidth = 5;
  ctx2.beginPath();
  ctx2.moveTo(64, 64);
  ctx2.lineTo(98, 78);
  ctx2.stroke();
  const clockMat = tempMaterial(toTexture(c));
  const faceOff = f.nx !== 0 ? sw / 2 : sd / 2;
  const clock = new THREE.Mesh(new THREE.CircleGeometry(Math.min(sw, sd) * 0.3, 24), clockMat);
  clock.position.set(f.cx + f.nx * (faceOff + 0.05), H * 0.8, f.cz + f.nz * (faceOff + 0.05));
  clock.rotation.y = f.ry;
  group.add(clock);
}

function buildFactory(group, b, ctx, f) {
  const { M } = ctx;
  const H = clamp(b.h, 5, 10);
  body(group, b, H, M.wall.factory, ctx.roofMat);
  group.add(boxM(b.w + 0.3, 0.3, b.d + 0.3, ctx.roofMat, f.cx, H + 0.15, f.cz));

  // Bacalar
  [[-0.25, -0.25], [0.25, -0.25]].forEach(([ox, oz]) => {
    const sh = 7 + ((hashStr(b.id || '') + Math.round(ox * 10)) % 4);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.85, sh, 10), M.factoryStack);
    stack.position.set(f.cx + b.w * ox, H + sh / 2, f.cz + b.d * oz);
    stack.castShadow = true;
    group.add(stack);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.4, 10), M.iron);
    ring.position.set(stack.position.x, H + sh - 0.2, stack.position.z);
    group.add(ring);
  });

  const g = faceGroup(group, f, 0.08);
  g.add(boxM(Math.min(3.4, f.len * 0.5), 3.4, 0.16, M.rollerDoor, 0, 1.7, 0));
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, f.len * 0.8, 8), M.metal);
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(0, H * 0.7, 0.3);
  pipe.castShadow = true;
  g.add(pipe);
}

function buildAbandoned(group, b, ctx, f) {
  const { M } = ctx;
  body(group, b, b.h, M.wall.abandoned, ctx.roofMat);

  // Cokmus cati: iki egik plaka
  const s1 = boxM(b.w * 0.62, 0.35, b.d * 1.04, ctx.roofMat, f.cx - b.w * 0.2, b.h + 0.35, f.cz);
  s1.rotation.z = 0.22;
  const s2 = boxM(b.w * 0.5, 0.3, b.d * 1.02, ctx.roofMat, f.cx + b.w * 0.26, b.h + 0.1, f.cz);
  s2.rotation.z = -0.36;
  group.add(s1, s2);

  // Girisi kapatan tahtalar
  const g = faceGroup(group, f, 0.06);
  [0.7, 1.35, 2.0].forEach((y, i) => {
    const p = boxM(2.6, 0.22, 0.08, M.plank, 0, y, 0.03 * i);
    p.rotation.z = (i - 1) * 0.12;
    g.add(p);
  });
}

function buildApartment(group, b, idx, ctx) {
  const wallMat = ctx.windowMats[idx % ctx.windowMats.length];
  body(group, b, b.h, wallMat, ctx.roofMat);
  group.add(
    boxM(b.w + 0.35, 0.35, b.d + 0.35, ctx.roofMat, b.x + b.w / 2, b.h + 0.17, b.z + b.d / 2)
  );
}

export function buildTypedBuilding(group, b, idx, ctx) {
  const type = b.type || 'apartment';
  if (type === 'apartment') {
    buildApartment(group, b, idx, ctx);
    return;
  }
  const f = facing(b, ctx.roadPts);
  if (type === 'house') buildHouse(group, b, ctx, f);
  else if (type === 'shop') buildShop(group, b, ctx, f, idx);
  else if (type === 'tower') buildTower(group, b, ctx, f);
  else if (type === 'factory') buildFactory(group, b, ctx, f);
  else if (type === 'abandoned') buildAbandoned(group, b, ctx, f);
  else buildApartment(group, b, idx, ctx);
}

// ---------------------------------------------------------------
// Sokak objeleri
// ---------------------------------------------------------------
const cyl = (rt, rb, h, seg, material, x = 0, y = 0, z = 0) =>
  mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material, x, y, z);

export function buildProp(prop, M) {
  const g = new THREE.Group();
  switch (prop.type) {
    case 'tree': {
      g.add(cyl(0.16, 0.26, 3.6, 6, M.trunk, 0, 1.8, 0));
      [[0.9, 3.0, 0.7], [-0.9, 3.3, -0.6], [0.6, 3.6, -0.8], [-0.7, 2.6, 0.9]].forEach(([ox, oy, oz], i) => {
        const br = cyl(0.04, 0.09, 1.9, 5, M.trunk, ox * 0.55, oy + 0.4, oz * 0.55);
        br.rotation.z = ox > 0 ? -0.8 : 0.8;
        br.rotation.x = oz > 0 ? 0.5 : -0.5;
        br.rotation.y = i;
        g.add(br);
      });
      break;
    }
    case 'bench': {
      g.add(boxM(1.7, 0.08, 0.5, M.wood, 0, 0.5, 0));
      g.add(boxM(1.7, 0.5, 0.07, M.wood, 0, 0.82, -0.22));
      g.add(boxM(0.08, 0.5, 0.45, M.iron, -0.7, 0.25, 0));
      g.add(boxM(0.08, 0.5, 0.45, M.iron, 0.7, 0.25, 0));
      break;
    }
    case 'hydrant': {
      g.add(cyl(0.2, 0.24, 0.8, 10, M.hydrant, 0, 0.4, 0));
      g.add(cyl(0.24, 0.24, 0.1, 10, M.hydrant, 0, 0.84, 0));
      [-1, 1].forEach((s) => {
        const n = cyl(0.07, 0.07, 0.3, 6, M.hydrant, s * 0.24, 0.5, 0);
        n.rotation.z = Math.PI / 2;
        g.add(n);
      });
      break;
    }
    case 'mailbox': {
      g.add(boxM(0.1, 1.0, 0.1, M.iron, 0, 0.5, 0));
      g.add(boxM(0.55, 0.42, 0.38, M.mailbox, 0, 1.15, 0));
      break;
    }
    case 'bin': {
      g.add(cyl(0.32, 0.27, 0.9, 10, M.bin, 0, 0.45, 0));
      g.add(cyl(0.35, 0.35, 0.06, 10, M.iron, 0, 0.93, 0));
      break;
    }
    case 'car': {
      g.add(boxM(1.9, 0.7, 4.3, M.carBody, 0, 0.7, 0));
      g.add(boxM(1.65, 0.62, 2.2, M.carGlass, 0, 1.3, -0.2));
      g.add(boxM(1.7, 0.1, 2.3, M.carBody, 0, 1.64, -0.2));
      [[-0.98, 1.4], [0.98, 1.4], [-0.98, -1.4], [0.98, -1.4]].forEach(([x, z]) => {
        const w = cyl(0.38, 0.38, 0.26, 10, M.tire, x, 0.38, z);
        w.rotation.z = Math.PI / 2;
        g.add(w);
      });
      break;
    }
    case 'phonebooth': {
      [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].forEach(([x, z]) => {
        g.add(boxM(0.08, 2.3, 0.08, M.booth, x, 1.15, z));
      });
      g.add(boxM(1.14, 0.14, 1.14, M.booth, 0, 2.34, 0));
      g.add(boxM(1.0, 2.1, 0.02, M.boothGlass, 0, 1.15, 0.5));
      g.add(boxM(0.02, 2.1, 1.0, M.boothGlass, -0.5, 1.15, 0));
      g.add(boxM(0.02, 2.1, 1.0, M.boothGlass, 0.5, 1.15, 0));
      g.add(boxM(0.7, 1.4, 0.03, M.boothLight, 0, 1.3, -0.46));
      break;
    }
    case 'billboard': {
      g.add(cyl(0.1, 0.1, 4, 6, M.billboardFrame, -1.6, 2, 0));
      g.add(cyl(0.1, 0.1, 4, 6, M.billboardFrame, 1.6, 2, 0));
      g.add(boxM(4.1, 2.1, 0.16, M.billboardFrame, 0, 4.1, 0));
      const lines = BILLBOARD_TEXTS[hashStr(prop.id || '') % BILLBOARD_TEXTS.length];
      const mat = tempMaterial(
        textTexture(lines, { w: 512, h: 256, bg: '#0b0f14', fg: '#ef4444', size: lines.length > 1 ? 80 : 110 })
      );
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 1.9), mat);
      panel.position.set(0, 4.1, 0.09);
      g.add(panel);
      break;
    }
    default:
      break;
  }
  g.position.set(prop.x, 0, prop.z);
  g.rotation.y = prop.rot || 0;
  return g;
}
