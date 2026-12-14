import * as THREE from 'three';
import { Sky } from './sky.js';
import { buildProp, buildTypedBuilding, createDetailMaterials } from './worldDetails3D.js';

function createWindowTexture(seedOffset = 0) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Duvar zemini
  ctx.fillStyle = '#1b2230';
  ctx.fillRect(0, 0, c.width, c.height);

  // Hafif yatay kat cizgileri
  ctx.fillStyle = '#131823';
  for (let y = 0; y < c.height; y += 32) {
    ctx.fillRect(0, y, c.width, 3);
  }

  // Deterministik pencere isiklari
  let s = 1337 + seedOffset * 97;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 4; col++) {
      const r = rand();
      if (r > 0.72) {
        ctx.fillStyle = r > 0.9 ? '#fde68a' : '#f59e0b';
      } else if (r > 0.58) {
        ctx.fillStyle = '#334155';
      } else {
        ctx.fillStyle = '#0f172a';
      }
      ctx.fillRect(10 + col * 30, 8 + row * 32, 16, 18);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class WorldBuilder3D {
  constructor(scene) {
    this.scene = scene;
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.windowMaterials = [0, 1, 2, 3].map((i) => {
      const map = createWindowTexture(i);
      return new THREE.MeshStandardMaterial({
        map,
        roughness: 0.85,
        metalness: 0.1
      });
    });

    // v0.5: bina tipleri ve sokak objeleri icin kalici malzemeler
    this.detail = createDetailMaterials();
    this.wallMats = [...this.windowMaterials, ...Object.values(this.detail.wall)];

    this.theme = null; // v0.4: aktif tema (themes.js); her karede applyTheme ile guncellenir
    this.lampLights = [];
    this.bulbMat = null;

    this._setupAtmosphere();
    this.sky = new Sky(this.scene, 200); // v1.0: gokyuzu kubbesi (kamera far=250)
  }

  // v0.4: Tema paletini isiklara, sise, gokyuzune, zemine ve lambalara uygular.
  // t: sahne saniyesi; fx: { flicker: 0..1 (lamba titremesi), lightning: 0..1 (simsek parlamasi) }
  applyTheme(th, t = 0, fx = null) {
    this.theme = th;
    const flick = fx ? fx.flicker : 0;
    const bolt = fx ? fx.lightning : 0;
    this.scene.background.copy(th.bg);
    if (this.sky) this.sky.apply(th, t, bolt * 0.55);
    this.scene.fog.color.copy(th.bg);
    this.scene.fog.density = th.fogDensity;

    this.hemi.color.copy(th.hemiSky);
    this.hemi.groundColor.copy(th.hemiGround);
    this.hemi.intensity = th.hemiInt + bolt * 2.2;

    this.sun.color.copy(th.sun);
    this.sun.intensity = th.sunInt + bolt * 3.0;
    this.sun.position.set(th.sunX, th.sunY, th.sunZ);

    this.groundMat.color.copy(th.ground);
    this.dustMat.color.copy(th.dust);
    this.dustMat.opacity = th.dustOpacity;

    this.wallMats.forEach((m) => m.emissive.copy(th.wallGlow));

    // Lamba titremesi: her lamba kendi ritminde, t'ye bagli (deterministik) kisa karanliklar yasar
    this.lampLights.forEach((l, i) => {
      let k = 1;
      if (flick > 0.01) {
        const frame = Math.floor(t * 12) + i * 37;
        const r = Math.sin(frame * 12.9898) * 43758.5453;
        const h = r - Math.floor(r);
        if (h > 1 - 0.12 * flick - 0.04) k = 0.1 + 0.5 * h * (1 - flick);
      }
      l.color.copy(th.lamp);
      l.intensity = th.lampInt * k;
    });
    if (this.bulbMat) this.bulbMat.color.copy(th.bulb);
  }

  _setupAtmosphere() {
    this.scene.background = new THREE.Color('#090d14');
    this.scene.fog = new THREE.FogExp2('#090d14', 0.022);

    const hemi = new THREE.HemisphereLight('#7dd3fc', '#1e293b', 0.75);
    this.hemi = hemi;
    this.scene.add(hemi);

    const moonLight = new THREE.DirectionalLight('#bae6fd', 0.9);
    moonLight.position.set(25, 45, 20);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.near = 5;
    moonLight.shadow.camera.far = 120;
    const d = 50;
    moonLight.shadow.camera.left = -d;
    moonLight.shadow.camera.right = d;
    moonLight.shadow.camera.top = d;
    moonLight.shadow.camera.bottom = -d;
    this.sun = moonLight;
    this.scene.add(moonLight);

    // Zemin
    const groundGeo = new THREE.PlaneGeometry(240, 240);
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.95
    });
    this.groundMat = groundMat;
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Hafif atmosferik toz parcaciklari
    const count = 240;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 70 - 35;
      pos[i * 3 + 1] = Math.abs(Math.sin(i * 78.233) * 18) + 0.5;
      pos[i * 3 + 2] = (Math.cos(i * 45.164) * 23421.631 % 1) * 70 - 35;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pMat = new THREE.PointsMaterial({
      color: '#94a3b8',
      size: 0.16,
      transparent: true,
      opacity: 0.45
    });
    this.dustMat = pMat;
    this.dust = new THREE.Points(pGeo, pMat);
    this.scene.add(this.dust);
  }

  rebuild(mapData) {
    // Eski dunyayi temizle
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
      // v0.5: ic ice gruplardaki geometri ve gecici (isim levhasi, saat, pano) dokulari temizle
      child.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        mats.forEach((m) => {
          if (m.userData && m.userData.temp) {
            if (m.map) m.map.dispose();
            m.dispose();
          }
        });
      });
    }

    this.lampLights = [];
    this.bulbMat = null;

    this._buildRoads(mapData);
    this._buildBuildings(mapData);
    this._buildProps(mapData);

    // Yeniden kurulan lambalar mevcut temayi hemen alsin
    if (this.theme) this.applyTheme(this.theme);
  }

  _buildRoads(mapData) {
    const pts = mapData.roadPoints;
    const width = mapData.streetWidth || 5.5;
    if (!pts || pts.length < 2) return;

    const roadMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.9 });
    const curbMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 });
    const dashMat = new THREE.MeshBasicMaterial({ color: '#d97706' });
    const poleMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.4 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
    this.bulbMat = bulbMat;

    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 0.1) continue;

      const angle = Math.atan2(dx, dz);
      const midX = (a.x + b.x) / 2;
      const midZ = (a.z + b.z) / 2;

      // Asfalt segmenti
      const segGeo = new THREE.BoxGeometry(width, 0.12, len + width * 0.45);
      const seg = new THREE.Mesh(segGeo, roadMat);
      seg.position.set(midX, 0.06, midZ);
      seg.rotation.y = angle;
      seg.receiveShadow = true;
      this.worldGroup.add(seg);

      // Kaldirim kenarlari
      [-1, 1].forEach((side) => {
        const curbGeo = new THREE.BoxGeometry(0.45, 0.22, len);
        const curb = new THREE.Mesh(curbGeo, curbMat);
        const nx = Math.cos(angle) * (width / 2 + 0.2) * side;
        const nz = -Math.sin(angle) * (width / 2 + 0.2) * side;
        curb.position.set(midX + nx, 0.11, midZ + nz);
        curb.rotation.y = angle;
        curb.receiveShadow = true;
        this.worldGroup.add(curb);
      });

      // Kesikli orta serit
      const dashCount = Math.max(1, Math.floor(len / 3));
      for (let d = 0; d < dashCount; d++) {
        const frac = (d + 0.5) / dashCount;
        const dashGeo = new THREE.BoxGeometry(0.16, 0.02, 1.2);
        const dash = new THREE.Mesh(dashGeo, dashMat);
        dash.position.set(a.x + dx * frac, 0.13, a.z + dz * frac);
        dash.rotation.y = angle;
        this.worldGroup.add(dash);
      }

      // Sokak lambasi (her segmentin ortasinda bir kenarda)
      const side = i % 2 === 0 ? 1 : -1;
      const lampX = midX + Math.cos(angle) * (width / 2 + 0.85) * side;
      const lampZ = midZ - Math.sin(angle) * (width / 2 + 0.85) * side;

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 6), poleMat);
      pole.position.set(lampX, 2.6, lampZ);
      this.worldGroup.add(pole);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), bulbMat);
      bulb.position.set(lampX, 5.25, lampZ);
      this.worldGroup.add(bulb);

      // Performans icin max 6 nokta isigi ekle
      if (i < 6) {
        const pLight = new THREE.PointLight('#fbbf24', 12, 16, 1.8);
        pLight.position.set(lampX, 4.9, lampZ);
        this.worldGroup.add(pLight);
        this.lampLights.push(pLight);
      }
    }
  }

  _buildBuildings(mapData) {
    const roofMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9 });

    // v0.5: bina tipine gore (apartman, ev, dukkan, kule, fabrika, terk edilmis) uretilir
    const ctx = {
      M: this.detail,
      windowMats: this.windowMaterials,
      roofMat,
      roadPts: mapData.roadPoints || []
    };
    mapData.buildings.forEach((b, idx) => {
      buildTypedBuilding(this.worldGroup, b, idx, ctx);
    });
  }

  // v0.5: sokak objeleri (agac, bank, araba, pano...)
  _buildProps(mapData) {
    (mapData.props || []).forEach((p) => {
      this.worldGroup.add(buildProp(p, this.detail));
    });
  }
}
