import * as THREE from 'three';
import { buildCharacterMesh, disposeCharacterMesh, poseWalker } from './characterFactory.js';

// Karakter id'sinden sabit (deterministik) 0..1 sayi uretir.
function hash01(str, salt) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

export class TownSimulation {
  constructor(scene) {
    this.scene = scene;
    this.actorsGroup = new THREE.Group();
    this.scene.add(this.actorsGroup);

    this.pathSegments = [];
    this.totalLength = 0;
    this.actors = [];
  }

  // Karakter havuzu degisince (veya ilk acilista) aktorleri yeniden kurar.
  setCharacters(characters, leadId) {
    this.actors.forEach(({ mesh }) => {
      this.actorsGroup.remove(mesh);
      disposeCharacterMesh(mesh);
    });
    this.actors = [];

    const list = Array.isArray(characters) ? characters : [];
    if (list.length === 0) return;

    const lead = list.find((c) => c.id === leadId) || list[0];
    const others = list.filter((c) => c.id !== lead.id);
    const n = Math.max(1, others.length);

    list.forEach((c) => {
      const isLead = c.id === lead.id;
      let offset = 0;
      let lateral = 0;
      let reverse = false;

      if (!isLead) {
        const k = others.findIndex((o) => o.id === c.id);
        offset = (k + 0.2 + 0.6 * hash01(c.id, 1)) / n;
        const side = hash01(c.id, 2) > 0.5 ? 1 : -1;
        const mag = c.role === 'evrengezer'
          ? 2.3 + hash01(c.id, 3) * 0.5 // gizli gezgin yolun kenarinda
          : 1.1 + hash01(c.id, 3) * 0.5;
        lateral = side * mag;
        reverse = hash01(c.id, 4) > 0.5;
      }

      const mesh = buildCharacterMesh(c);
      this.actorsGroup.add(mesh);
      this.actors.push({
        cfg: { id: c.id, isLead, speed: c.bodyTemplate.walkSpeed, offset, lateral, reverse },
        mesh
      });
    });
  }

  rebuildPath(mapData) {
    this.pathSegments = [];
    this.totalLength = 0;
    const pts = mapData.roadPoints || [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len > 0.05) {
        this.pathSegments.push({
          a,
          b,
          len,
          startDist: this.totalLength,
          dirX: (b.x - a.x) / len,
          dirZ: (b.z - a.z) / len
        });
        this.totalLength += len;
      }
    }
  }

  _samplePath(dist) {
    if (this.pathSegments.length === 0 || this.totalLength === 0) {
      return { x: 0, z: 0, dirX: 0, dirZ: 1 };
    }
    // Ping-pong yuruyus (yol sonuna gelince deterministik geri don)
    const cycle = this.totalLength * 2;
    const mod = ((dist % cycle) + cycle) % cycle;
    const forward = mod <= this.totalLength;
    const d = forward ? mod : cycle - mod;

    let seg = this.pathSegments[this.pathSegments.length - 1];
    for (const s of this.pathSegments) {
      if (d >= s.startDist && d <= s.startDist + s.len) {
        seg = s;
        break;
      }
    }

    const localT = Math.max(0, Math.min(1, (d - seg.startDist) / seg.len));
    const x = seg.a.x + (seg.b.x - seg.a.x) * localT;
    const z = seg.a.z + (seg.b.z - seg.a.z) * localT;
    return {
      x,
      z,
      dirX: forward ? seg.dirX : -seg.dirX,
      dirZ: forward ? seg.dirZ : -seg.dirZ
    };
  }

  evaluateAt(t) {
    let leadPose = {
      position: new THREE.Vector3(0, 0, 0),
      forward: new THREE.Vector3(0, 0, 1)
    };

    const usableLen = Math.max(10, this.totalLength);

    this.actors.forEach(({ cfg, mesh }, idx) => {
      const startOffset = cfg.offset * usableLen;
      const traveled = startOffset + t * cfg.speed * (cfg.reverse ? -1 : 1);
      const sample = this._samplePath(traveled);

      // Kaldirim / serit yan kaymasi
      const perpX = -sample.dirZ;
      const perpZ = sample.dirX;
      const wx = sample.x + perpX * cfg.lateral;
      const wz = sample.z + perpZ * cfg.lateral;

      // Yurume salinimi (tamamen t'ye bagli, deterministik)
      const phase = t * cfg.speed * 3.8 + idx * 1.7;
      const bob = poseWalker(mesh, phase);

      mesh.position.set(wx, 0.12 + bob, wz);
      mesh.rotation.y = Math.atan2(sample.dirX, sample.dirZ);

      if (cfg.isLead) {
        leadPose = {
          position: new THREE.Vector3(wx, 0.12, wz),
          forward: new THREE.Vector3(sample.dirX, 0, sample.dirZ).normalize()
        };
      }
    });

    return leadPose;
  }
}
