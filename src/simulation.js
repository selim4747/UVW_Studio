import * as THREE from 'three';

function createStylizedWalker({ isLead = false, coatColor = '#334155', hairColor = '#1e1b18', height = 1.0 }) {
  const root = new THREE.Group();
  root.scale.setScalar(height);

  const skinMat = new THREE.MeshStandardMaterial({ color: '#e2c2a8', roughness: 0.8 });
  const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.9 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: isLead ? '#38bdf8' : '#e2e8f0' });

  // Govde (palto / ust)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.82, 0.32), coatMat);
  torso.position.y = 1.22;
  torso.castShadow = true;
  root.add(torso);

  // Kafa
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.4, 0.38), skinMat);
  head.position.y = 1.86;
  head.castShadow = true;
  root.add(head);

  // Sac
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.16, 0.41), hairMat);
  hair.position.y = 2.04;
  root.add(hair);

  // Gozler (+Z yonune bakar)
  const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.04), eyeMat);
  leftEye.position.set(-0.09, 1.88, 0.19);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.09;
  root.add(leftEye, rightEye);

  // Kollar ve bacaklar (eklem pivotlu)
  const makeLimb = (w, h, d, mat, x, y) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.y = -h / 2;
    mesh.castShadow = true;
    pivot.add(mesh);
    root.add(pivot);
    return pivot;
  };

  const leftArm = makeLimb(0.16, 0.7, 0.16, coatMat, -0.38, 1.56);
  const rightArm = makeLimb(0.16, 0.7, 0.16, coatMat, 0.38, 1.56);
  const leftLeg = makeLimb(0.2, 0.82, 0.2, pantsMat, -0.15, 0.82);
  const rightLeg = makeLimb(0.2, 0.82, 0.2, pantsMat, 0.15, 0.82);

  root.userData = { leftArm, rightArm, leftLeg, rightLeg, torso };
  return root;
}

export class TownSimulation {
  constructor(scene) {
    this.scene = scene;
    this.actorsGroup = new THREE.Group();
    this.scene.add(this.actorsGroup);

    this.pathSegments = [];
    this.totalLength = 0;
    this.actors = [];

    this._initActors();
  }

  _initActors() {
    const presets = [
      { isLead: true, coatColor: '#0f172a', hairColor: '#111827', height: 1.05, speed: 2.2, offset: 0.0, lateral: 0.0, reverse: false },
      { isLead: false, coatColor: '#475569', hairColor: '#3f2e21', height: 0.96, speed: 1.8, offset: 0.22, lateral: 1.3, reverse: true },
      { isLead: false, coatColor: '#374151', hairColor: '#5c4033', height: 1.02, speed: 1.5, offset: 0.48, lateral: -1.4, reverse: false },
      { isLead: false, coatColor: '#312e81', hairColor: '#1f2937', height: 0.92, speed: 2.0, offset: 0.67, lateral: 1.5, reverse: true },
      { isLead: false, coatColor: '#3f3f46', hairColor: '#78350f', height: 1.08, speed: 1.65, offset: 0.82, lateral: -1.2, reverse: false }
    ];

    presets.forEach((cfg) => {
      const mesh = createStylizedWalker(cfg);
      this.actorsGroup.add(mesh);
      this.actors.push({ cfg, mesh });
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
      const swing = Math.sin(phase) * 0.55;
      const bob = Math.abs(Math.cos(phase)) * 0.06;

      mesh.position.set(wx, 0.12 + bob, wz);
      mesh.rotation.y = Math.atan2(sample.dirX, sample.dirZ);

      const { leftArm, rightArm, leftLeg, rightLeg } = mesh.userData;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.75;
      rightArm.rotation.x = swing * 0.75;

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
