import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class CameraDirector {
  constructor(camera, domElement) {
    this.camera = camera;
    this.controls = new OrbitControls(camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.enabled = false;

    this._tmpPos = new THREE.Vector3();
    this._tmpTarget = new THREE.Vector3();
  }

  captureCurrentCustom() {
    return {
      customPos: [
        Number(this.camera.position.x.toFixed(2)),
        Number(this.camera.position.y.toFixed(2)),
        Number(this.camera.position.z.toFixed(2))
      ],
      customTarget: [
        Number(this.controls.target.x.toFixed(2)),
        Number(this.controls.target.y.toFixed(2)),
        Number(this.controls.target.z.toFixed(2))
      ]
    };
  }

  _computePresetPose(mode, leadPose, mapData, customPos, customTarget) {
    const p = leadPose.position;
    const f = leadPose.forward;
    const right = new THREE.Vector3(-f.z, 0, f.x);

    const pos = new THREE.Vector3();
    const target = new THREE.Vector3();

    if (mode === 'free' && customPos && customTarget) {
      pos.set(customPos[0], customPos[1], customPos[2]);
      target.set(customTarget[0], customTarget[1], customTarget[2]);
      return { pos, target };
    }

    switch (mode) {
      case 'drone':
        pos.set(p.x - 16, 22, p.z + 18);
        target.set(p.x, 1.5, p.z);
        break;
      case 'front':
        pos.copy(p).addScaledVector(f, 5.2).addScaledVector(right, 0.8);
        pos.y = 2.0;
        target.set(p.x, 1.6, p.z);
        break;
      case 'shoulder':
        pos.copy(p).addScaledVector(f, -3.4).addScaledVector(right, 1.0);
        pos.y = 2.25;
        target.copy(p).addScaledVector(f, 6.0);
        target.y = 1.65;
        break;
      case 'corner': {
        const pts = mapData.roadPoints;
        const anchor = pts && pts.length > 0 ? pts[Math.floor(pts.length / 2)] : { x: 0, z: 0 };
        pos.set(anchor.x + 8.5, 4.2, anchor.z + 7.5);
        target.set(p.x, 1.5, p.z);
        break;
      }
      case 'low':
        pos.copy(p).addScaledVector(f, 3.6).addScaledVector(right, -1.6);
        pos.y = 0.55;
        target.set(p.x, 2.2, p.z);
        break;
      default:
        pos.set(p.x - 12, 14, p.z + 14);
        target.set(p.x, 1.5, p.z);
    }

    return { pos, target };
  }

  // poseOf(charId): bir karakterin anlik durusu. Keyframe'in targetId'si bu karaktere isaret eder;
  // hedef yoksa / silinmisse Baskarakter (leadPose) kullanilir.
  update(state, leadPose, poseOf) {
    const t = state.currentTime;
    const resolve = (id) => (id && poseOf && poseOf(id)) || leadPose;
    const kfs = [...state.keyframes].sort((a, b) => a.time - b.time);

    // Serbest modda ve keyframe plani kapaliysa kullaniciya tam kontrol ver
    if (!state.useKeyframes && state.cameraMode === 'free') {
      this.controls.enabled = true;
      this.controls.update();
      return { activeMode: 'free' };
    }

    // Aktif keyframe bul
    let activeKf = null;
    let nextKf = null;

    if (state.useKeyframes && kfs.length > 0) {
      for (let i = 0; i < kfs.length; i++) {
        if (kfs[i].time <= t + 0.001) {
          activeKf = kfs[i];
          nextKf = kfs[i + 1] || null;
        }
      }
      if (!activeKf) {
        activeKf = kfs[0];
      }
    }

    // Eger kullanici keyframe planini actiysa ve o anki mod serbest (ama keyframe custom degilse)
    if (!activeKf) {
      if (state.cameraMode === 'free') {
        this.controls.enabled = true;
        this.controls.update();
        return { activeMode: 'free' };
      }
      this.controls.enabled = false;
      const pose = this._computePresetPose(state.cameraMode, resolve(state.camTargetId), state.mapData);
      this.camera.position.lerp(pose.pos, 0.14);
      this.controls.target.lerp(pose.target, 0.14);
      this.camera.lookAt(this.controls.target);
      return { activeMode: state.cameraMode };
    }

    // Keyframe aktifken
    this.controls.enabled = false;
    const currentPose = this._computePresetPose(
      activeKf.mode,
      resolve(activeKf.targetId),
      state.mapData,
      activeKf.customPos,
      activeKf.customTarget
    );

    // Yumusak gecis kontrolu (bir sonraki keyframe'e 1.5 saniye kala baslar)
    if (nextKf && nextKf.transition === 'smooth') {
      const blendWindow = 1.6;
      const timeToNext = nextKf.time - t;
      if (timeToNext > 0 && timeToNext < blendWindow) {
        const alpha = 1 - timeToNext / blendWindow;
        const smoothAlpha = alpha * alpha * (3 - 2 * alpha); // smoothstep
        const nextPose = this._computePresetPose(
          nextKf.mode,
          resolve(nextKf.targetId),
          state.mapData,
          nextKf.customPos,
          nextKf.customTarget
        );
        this._tmpPos.lerpVectors(currentPose.pos, nextPose.pos, smoothAlpha);
        this._tmpTarget.lerpVectors(currentPose.target, nextPose.target, smoothAlpha);
        this.camera.position.copy(this._tmpPos);
        this.controls.target.copy(this._tmpTarget);
        this.camera.lookAt(this.controls.target);
        return { activeMode: activeKf.mode, activeKfId: activeKf.id };
      }
    }

    this.camera.position.copy(currentPose.pos);
    this.controls.target.copy(currentPose.target);
    this.camera.lookAt(this.controls.target);
    return { activeMode: activeKf.mode, activeKfId: activeKf.id };
  }
}
