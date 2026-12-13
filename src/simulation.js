import * as THREE from 'three';
import { buildCharacterMesh, disposeCharacterMesh, poseWalker } from './characterFactory.js';

const STEP = 1 / 60; // hiz tablosu adimi (sabit => deterministik)
const RAMP = 0.3; // dur/hizlan gecis suresi (sn)
const TWO_PI = Math.PI * 2;

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

function angleDelta(from, to) {
  let d = (to - from) % TWO_PI;
  if (d > Math.PI) d -= TWO_PI;
  if (d < -Math.PI) d += TWO_PI;
  return d;
}

// Karakter id'sinden sabit (deterministik) 0..1 sayi uretir.
function hash01(str, salt) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

// Nokta listesinden yol (segmentler + toplam uzunluk) uretir.
function buildPath(points) {
  const segments = [];
  let total = 0;
  const pts = Array.isArray(points) ? points : [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len > 0.05) {
      segments.push({ a, b, len, startDist: total, dirX: (b.x - a.x) / len, dirZ: (b.z - a.z) / len });
      total += len;
    }
  }
  return { segments, total };
}

// Ping-pong yuruyus (yol sonuna gelince deterministik geri don)
function samplePath(path, dist) {
  if (path.segments.length === 0 || path.total === 0) {
    return { x: 0, z: 0, dirX: 0, dirZ: 1 };
  }
  const cycle = path.total * 2;
  const mod = ((dist % cycle) + cycle) % cycle;
  const forward = mod <= path.total;
  const d = forward ? mod : cycle - mod;

  let seg = path.segments[path.segments.length - 1];
  for (const s of path.segments) {
    if (d >= s.startDist && d <= s.startDist + s.len) {
      seg = s;
      break;
    }
  }

  const localT = Math.max(0, Math.min(1, (d - seg.startDist) / seg.len));
  return {
    x: seg.a.x + (seg.b.x - seg.a.x) * localT,
    z: seg.a.z + (seg.b.z - seg.a.z) * localT,
    dirX: forward ? seg.dirX : -seg.dirX,
    dirZ: forward ? seg.dirZ : -seg.dirZ
  };
}

export class TownSimulation {
  constructor(scene) {
    this.scene = scene;
    this.actorsGroup = new THREE.Group();
    this.scene.add(this.actorsGroup);

    this.path = { segments: [], total: 0 };
    this.actors = [];
    this.defaultPose = {
      position: new THREE.Vector3(0, 0, 0),
      forward: new THREE.Vector3(0, 0, 1)
    };

    this.duration = 60;
    this.events = [];
  }

  // Karakter havuzu degisince (veya ilk acilista) aktorleri yeniden kurar.
  // options.reverseWalkers: true ise bazi kasabalilar ters yonde yuruur (varsayilan: hepsi duz).
  // controls (v0.6): { [charId]: { speed, start, side, reverse, hold, route } } - karakter bazli kontrol.
  setCharacters(characters, leadId, options = {}, controls = {}) {
    this.actors.forEach(({ mesh }) => {
      this.actorsGroup.remove(mesh);
      disposeCharacterMesh(mesh);
    });
    this.actors = [];

    const list = Array.isArray(characters) ? characters : [];
    if (list.length === 0) return;

    const allowReverse = Boolean(options && options.reverseWalkers);
    const lead = list.find((c) => c.id === leadId) || list[0];
    const others = list.filter((c) => c.id !== lead.id);
    const n = Math.max(1, others.length);

    list.forEach((c) => {
      const isLead = c.id === lead.id;
      const ctl = (controls && controls[c.id]) || {};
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
        reverse = allowReverse && hash01(c.id, 4) > 0.5;
      }

      // Kullanici kontrolu (varsa) otomatik degerlerin yerine gecer
      if (Number.isFinite(ctl.start)) offset = ctl.start;
      if (Number.isFinite(ctl.side)) lateral = ctl.side;
      if (typeof ctl.reverse === 'boolean') reverse = ctl.reverse;
      const speedMult = Number.isFinite(ctl.speed) ? ctl.speed : 1;
      const route = Array.isArray(ctl.route) && ctl.route.length >= 2 ? buildPath(ctl.route) : null;

      const mesh = buildCharacterMesh(c);
      this.actorsGroup.add(mesh);
      this.actors.push({
        cfg: {
          id: c.id,
          isLead,
          speed: c.bodyTemplate.walkSpeed * speedMult,
          offset,
          lateral,
          reverse,
          hold: Boolean(ctl.hold),
          path: route && route.total > 0.5 ? route : null
        },
        mesh,
        timeline: null,
        looks: [],
        pose: { position: new THREE.Vector3(), forward: new THREE.Vector3(0, 0, 1) }
      });
    });

    this._buildTimelines();
  }

  // Saniye bazli olaylar: [{ id, charId, type: 'stop'|'lookAt'|'speed', time, duration, target, mult }]
  setEvents(events, duration = 60) {
    this.events = Array.isArray(events) ? events : [];
    this.duration = Math.max(1, Number(duration) || 60);
    this._buildTimelines();
  }

  _buildTimelines() {
    this.actors.forEach((actor) => {
      const evs = this.events
        .filter((e) => e && e.charId === actor.cfg.id)
        .sort((a, b) => a.time - b.time || String(a.id).localeCompare(String(b.id)));
      const motion = evs.filter((e) => e.type === 'stop' || e.type === 'speed');
      actor.looks = evs.filter((e) => e.type === 'lookAt');
      actor.timeline = motion.length > 0 ? this._buildSpeedTable(motion) : null;
    });
  }

  // Hiz carpani m(t) sabit adimla (1/60 sn) entegre edilir => efektif sure tablosu.
  // Ayni olay listesi her zaman ayni tabloyu uretir; ileri/geri sarmada sonuc degismez.
  _buildSpeedTable(motion) {
    const count = Math.ceil(this.duration / STEP) + 2;
    const eff = new Float32Array(count);
    const mul = new Float32Array(count);
    const maxDelta = STEP / RAMP;

    const targetAt = (tt) => {
      let stopped = false;
      let spd = null;
      let spdStart = -1;
      for (const e of motion) {
        if (tt >= e.time && tt < e.time + e.duration) {
          if (e.type === 'stop') stopped = true;
          else if (e.time >= spdStart) {
            spd = e.mult;
            spdStart = e.time;
          }
        }
      }
      if (stopped) return 0;
      return spd !== null ? spd : 1;
    };

    let m = 1;
    let d = 0;
    for (let i = 0; i < count; i++) {
      const tgt = targetAt(i * STEP);
      m += Math.max(-maxDelta, Math.min(maxDelta, tgt - m));
      mul[i] = m;
      eff[i] = d;
      d += m * STEP;
    }
    return { eff, mul };
  }

  _lookup(table, t) {
    const last = table.length - 1;
    const f = Math.min(last, Math.max(0, t / STEP));
    const i0 = Math.floor(f);
    const i1 = Math.min(last, i0 + 1);
    const a = f - i0;
    return table[i0] * (1 - a) + table[i1] * a;
  }

  rebuildPath(mapData) {
    this.path = buildPath(mapData.roadPoints || []);
  }

  // v0.6: bir karakterin anlik duruşu (kamera hedefi icin). Yoksa null.
  getPose(charId) {
    const actor = this.actors.find((a) => a.cfg.id === charId);
    return actor ? actor.pose : null;
  }

  _lookWeight(e, t) {
    if (t < e.time || t > e.time + e.duration) return 0;
    return Math.min(smooth((t - e.time) / RAMP), smooth((e.time + e.duration - t) / RAMP));
  }

  // camPos (opsiyonel): 'Kameraya bak' olayi icin kamera konumu.
  evaluateAt(t, camPos) {
    let leadPose = this.defaultPose;

    // 1. gecis: konumlar (yon olaylari baska aktorlerin konumuna bagli olabilir)
    this.actors.forEach((actor, idx) => {
      const { cfg, timeline } = actor;
      const path = cfg.path || this.path;
      const usableLen = Math.max(10, path.total);

      // hold: karakter baslangic noktasinda yerinde durur (olaylarla yine doner / bakar)
      const effT = cfg.hold ? 0 : timeline ? this._lookup(timeline.eff, t) : t;
      const mulNow = cfg.hold ? 0 : timeline ? this._lookup(timeline.mul, t) : 1;

      const startOffset = cfg.offset * usableLen;
      const traveled = startOffset + effT * cfg.speed * (cfg.reverse ? -1 : 1);
      const sample = samplePath(path, traveled);

      // Kaldirim / serit yan kaymasi
      const perpX = -sample.dirZ;
      const perpZ = sample.dirX;

      actor.frame = {
        wx: sample.x + perpX * cfg.lateral,
        wz: sample.z + perpZ * cfg.lateral,
        dirX: sample.dirX,
        dirZ: sample.dirZ,
        baseYaw: Math.atan2(sample.dirX, sample.dirZ),
        phase: effT * cfg.speed * 3.8 + idx * 1.7,
        idle: smooth(1 - Math.min(1, mulNow))
      };
    });

    const leadActor = this.actors.find((a) => a.cfg.isLead) || null;

    // 2. gecis: yon + poz
    this.actors.forEach((actor) => {
      const { cfg, mesh } = actor;
      const f = actor.frame;

      // Yurume salinimi (tamamen t'ye bagli, deterministik); dururken kollar/bacaklar sakinlesir
      let bob = poseWalker(mesh, f.phase);
      if (f.idle > 0) {
        const k = 1 - f.idle;
        const { leftArm, rightArm, leftLeg, rightLeg } = mesh.userData;
        leftArm.rotation.x *= k;
        rightArm.rotation.x *= k;
        leftLeg.rotation.x *= k;
        rightLeg.rotation.x *= k;
        bob *= k;
      }

      // Bakis yonu (lookAt)
      let yaw = f.baseYaw;
      let active = null;
      let weight = 0;
      for (const e of actor.looks) {
        const w = this._lookWeight(e, t);
        if (w > 0) {
          active = e;
          weight = w;
        }
      }
      if (active) {
        let targetYaw;
        switch (active.target) {
          case 'back':
            targetYaw = f.baseYaw + Math.PI;
            break;
          case 'left':
            targetYaw = f.baseYaw + Math.PI / 2;
            break;
          case 'right':
            targetYaw = f.baseYaw - Math.PI / 2;
            break;
          case 'lead':
            if (leadActor && leadActor !== actor) {
              targetYaw = Math.atan2(leadActor.frame.wx - f.wx, leadActor.frame.wz - f.wz);
              break;
            }
          // lead kendisiyse kameraya dus
          // eslint-disable-next-line no-fallthrough
          default:
            targetYaw = camPos
              ? Math.atan2(camPos.x - f.wx, camPos.z - f.wz)
              : f.baseYaw + Math.PI;
        }
        yaw = f.baseYaw + angleDelta(f.baseYaw, targetYaw) * weight;
      }

      mesh.position.set(f.wx, 0.12 + bob, f.wz);
      mesh.rotation.y = yaw;

      if (cfg.isLead) {
        // Kamera acilari yol yonunu kullanir; baskarakter doner/durursa kamera sarsilmaz.
        leadPose = actor.pose;
      }

      // Kamera hedefi olabilmesi icin her karakterin duruşu guncellenir (yeni nesne yaratmadan)
      actor.pose.position.set(f.wx, 0.12, f.wz);
      actor.pose.forward.set(f.dirX, 0, f.dirZ);
      if (actor.pose.forward.lengthSq() > 0) actor.pose.forward.normalize();
      else actor.pose.forward.set(0, 0, 1);
    });

    return leadPose;
  }
}
