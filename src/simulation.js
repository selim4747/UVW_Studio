import * as THREE from 'three';
import { applyPose, buildCharacterMesh, disposeCharacterMesh } from './characterFactory.js';

const STEP = 1 / 60; // hiz / kovalama tablolari adimi (sabit => deterministik)
const RAMP = 0.3; // dur/hizlan gecis suresi (sn)
const TWO_PI = Math.PI * 2;
const CATCH_DIST = 1.2; // kovalayan, hedefe en fazla bu kadar yaklasir
const RESUME_BLEND = 2.5; // kovalamadan sonra yola donus suresi

// Olay turleri (v0.7)
const STILL_TYPES = new Set(['stop', 'sleep', 'dead']); // hareket durur
const SPEED_TYPES = new Set(['speed', 'run', 'injured', 'crawl']); // hiz carpani uygular
const STANCE_TYPES = new Set(['run', 'injured', 'crawl', 'sleep', 'dead']); // ozel durus / animasyon
const GESTURE_TYPES = new Set(['lookAround', 'headCam', 'wave', 'point']); // v1.0: kafa / kol jestleri (yurumeyi bozmaz)
// [girisSuresi, cikisSuresi] sn
const STANCE_RAMP = {
  run: [0.4, 0.4],
  injured: [0.6, 0.6],
  crawl: [0.5, 0.5],
  sleep: [1.0, 1.0],
  dead: [0.45, 1.4]
};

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

// Cok yuksek hizlarda (x6) bacak tempo'su sikistirilir; gorsel olarak kosma temposu makul kalir.
const cadence = (m) => (m <= 1.5 ? m : 1.5 + (m - 1.5) * 0.35);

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

// ---------------- Poz hesabi (characterFactory.applyPose ile uygulanir) ----------------
const POSE_KEYS = [
  'legL', 'legR', 'armL', 'armR', 'armLz', 'armRz',
  'upperX', 'upperZ', 'rootX', 'rootZ', 'rootY', 'bob', 'shift', 'headYaw', 'blink'
];
const makePose = () => Object.fromEntries(POSE_KEYS.map((k) => [k, 0]));
const resetPose = (p) => POSE_KEYS.forEach((k) => { p[k] = 0; });
const walkP = makePose();
const stanceP = makePose();
const outP = makePose();

function setWalk(p, phase, body, idle) {
  resetPose(p);
  const k = 1 - idle; // dururken kollar/bacaklar sakinlesir
  const s = Math.sin(phase) * body.walkSwing * k;
  p.legL = s;
  p.legR = -s;
  p.armL = -s * 0.75;
  p.armR = s * 0.75;
  p.bob = Math.abs(Math.cos(phase)) * 0.06 * k;
}

function setStance(p, type, phase, body, t, flavor) {
  resetPose(p);
  const s = Math.sin(phase);
  switch (type) {
    case 'run': {
      const amp = Math.min(1.2, body.walkSwing * 1.8);
      p.legL = s * amp;
      p.legR = -s * amp;
      p.armL = -s * amp * 1.2;
      p.armR = s * amp * 1.2;
      p.upperX = 0.32; // one egilme
      p.bob = Math.abs(Math.cos(phase)) * 0.16;
      break;
    }
    case 'injured': {
      // topallama: bir bacak sürüklenir, govde egik, bir el karnda, yana sallanma
      p.legL = s * 0.55;
      p.legR = s * 0.14 + 0.15;
      p.armL = -s * 0.25;
      p.armR = -1.25;
      p.upperX = 0.5;
      p.upperZ = s * 0.1;
      p.rootZ = s * 0.05;
      p.rootY = -Math.abs(s) * 0.06;
      break;
    }
    case 'crawl': {
      p.rootX = Math.PI / 2 - 0.05; // yuzustu
      p.rootY = 0.2;
      p.upperX = -0.6; // bas kalkik
      p.armL = -2.9 + s * 0.5;
      p.armR = -2.9 - s * 0.5;
      p.legL = s * 0.3;
      p.legR = -s * 0.3;
      p.shift = -1;
      break;
    }
    case 'sleep': {
      p.rootX = -Math.PI / 2; // sirtustu
      p.rootY = 0.2;
      p.armLz = -0.12;
      p.armRz = 0.12;
      p.upperX = Math.sin(t * 1.8) * 0.02; // nefes
      p.shift = 1;
      break;
    }
    case 'dead': {
      const prone = flavor > 0.5;
      p.rootX = prone ? Math.PI / 2 : -Math.PI / 2;
      p.rootY = 0.2;
      p.armLz = -1.15;
      p.armRz = 1.15;
      p.legL = 0.3;
      p.legR = -0.35;
      p.upperZ = 0.15;
      p.rootZ = 0.08;
      p.shift = prone ? -1 : 1;
      break;
    }
    default:
      break;
  }
}

function blendPose(out, a, b, w) {
  POSE_KEYS.forEach((k) => {
    out[k] = a[k] + (b[k] - a[k]) * w;
  });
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
        idx: this.actors.length,
        flavor: hash01(c.id, 9),
        halfLen:
          (c.bodyTemplate.legLength + c.bodyTemplate.torsoHeight + 0.4 * c.bodyTemplate.headScale) *
          c.appearance.height * 0.45,
        timeline: null,
        looks: [],
        stances: [],
        gestures: [],
        chases: [],
        chaseEvs: [],
        pose: { position: new THREE.Vector3(), forward: new THREE.Vector3(0, 0, 1) }
      });
    });

    this._buildTimelines();
  }

  // Saniye bazli olaylar:
  // { id, charId, type: stop|lookAt|speed|run|injured|crawl|sleep|dead|chase,
  //   time, duration, target, mult, victimId, after }
  setEvents(events, duration = 60) {
    this.events = Array.isArray(events) ? events : [];
    this.duration = Math.max(1, Number(duration) || 60);
    this._buildTimelines();
  }

  _buildTimelines() {
    // 1. tur: hiz tablosu, bakislar, durus (stance) olaylari
    this.actors.forEach((actor) => {
      const evs = this.events
        .filter((e) => e && e.charId === actor.cfg.id)
        .sort((a, b) => a.time - b.time || String(a.id).localeCompare(String(b.id)));
      const motion = evs.filter((e) => STILL_TYPES.has(e.type) || SPEED_TYPES.has(e.type));
      actor.looks = evs.filter((e) => e.type === 'lookAt');
      actor.stances = evs.filter((e) => STANCE_TYPES.has(e.type));
      actor.gestures = evs.filter((e) => GESTURE_TYPES.has(e.type));
      actor.chaseEvs = evs.filter((e) => e.type === 'chase');
      actor.chases = [];
      actor.timeline = motion.length > 0 ? this._buildSpeedTable(motion) : null;
    });

    // 2. tur: kovalamalar (hedefin yol konumuna bagli oldugu icin tum aktorler hazir olmali)
    this.actors.forEach((actor) => {
      actor.chaseEvs.forEach((ev) => {
        const victim = this.actors.find((a) => a.cfg.id === ev.victimId && a !== actor);
        if (!victim || ev.time >= this.duration) return;
        const startFrame = this._resolve(actor, ev.time, actor.chases.length);
        const table = this._buildChase(actor, ev, startFrame, victim);
        actor.chases.push(table);
        // Kovalarken kosma durusu otomatik uygulanir
        actor.stances.push({ type: 'run', time: table.start, duration: table.end - table.start });
      });
    });
  }

  // Hiz carpani m(t) sabit adimla entegre edilir => efektif sure (mesafe) ve tempo (faz) tablolari.
  // Ayni olay listesi her zaman ayni tabloyu uretir; ileri/geri sarmada sonuc degismez.
  _buildSpeedTable(motion) {
    const count = Math.ceil(this.duration / STEP) + 2;
    const eff = new Float32Array(count);
    const mul = new Float32Array(count);
    const phs = new Float32Array(count);
    const maxDelta = STEP / RAMP;

    // Uyku / olum bitince kalkma animasyonu bitene kadar hareket kapali kalir.
    const stillEnd = (e) => e.time + e.duration + (STANCE_RAMP[e.type] && STILL_TYPES.has(e.type) ? STANCE_RAMP[e.type][1] : 0);

    const targetAt = (tt) => {
      let stopped = false;
      let spd = null;
      let spdStart = -1;
      for (const e of motion) {
        if (STILL_TYPES.has(e.type)) {
          if (tt >= e.time && tt < stillEnd(e)) stopped = true;
        } else if (tt >= e.time && tt < e.time + e.duration && e.time >= spdStart) {
          spd = e.mult;
          spdStart = e.time;
        }
      }
      if (stopped) return 0;
      return spd !== null ? spd : 1;
    };

    let m = 1;
    let d = 0;
    let ph = 0;
    for (let i = 0; i < count; i++) {
      const tgt = targetAt(i * STEP);
      m += Math.max(-maxDelta, Math.min(maxDelta, tgt - m));
      mul[i] = m;
      eff[i] = d;
      phs[i] = ph;
      d += m * STEP;
      ph += cadence(m) * STEP;
    }
    return { eff, mul, phs };
  }

  // Kovalama: kovalayan her adimda hedefin (yol uzerindeki) konumuna dogru ilerler. Sabit adim => deterministik.
  _buildChase(actor, ev, startFrame, victim) {
    const start = ev.time;
    const end = Math.min(ev.time + ev.duration, this.duration);
    const count = Math.max(2, Math.floor((end - start) / STEP) + 1);
    const x = new Float32Array(count);
    const z = new Float32Array(count);
    const yawA = new Float32Array(count);
    const ph = new Float32Array(count);
    const idle = new Float32Array(count);

    const base = Math.max(0.1, actor.cfg.speed);
    const v = actor.cfg.speed * ev.mult;
    let px = startFrame.x;
    let pz = startFrame.z;
    let yaw = Math.atan2(startFrame.dirX, startFrame.dirZ);
    let phase = startFrame.phase;

    for (let i = 0; i < count; i++) {
      const t = start + i * STEP;
      const q = this._pathFrame(victim, t);
      const dx = q.x - px;
      const dz = q.z - pz;
      const dist = Math.hypot(dx, dz);
      const move = Math.min(v * STEP, Math.max(0, dist - CATCH_DIST));

      x[i] = px;
      z[i] = pz;
      yawA[i] = yaw;
      ph[i] = phase;
      const ratio = move / STEP / base;
      idle[i] = smooth(1 - Math.min(1, ratio));

      if (dist > 1e-4) {
        const targetYaw = Math.atan2(dx, dz);
        yaw += angleDelta(yaw, targetYaw) * Math.min(1, STEP * 10);
        px += (dx / dist) * move;
        pz += (dz / dist) * move;
      }
      phase += cadence(ratio) * base * 3.8 * STEP;
    }

    return {
      start,
      end,
      count,
      x,
      z,
      yaw: yawA,
      ph,
      idle,
      after: ev.after === 'resume' ? 'resume' : 'stay',
      last: { x: x[count - 1], z: z[count - 1], yaw: yawA[count - 1], phase: ph[count - 1] }
    };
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

  // v0.6: bir karakterin anlik durusu (kamera hedefi icin). Yoksa null.
  getPose(charId) {
    const actor = this.actors.find((a) => a.cfg.id === charId);
    return actor ? actor.pose : null;
  }

  // Yol uzerindeki (kovalamasiz) konum + yon + yurume fazi
  _pathFrame(actor, t) {
    const { cfg, timeline } = actor;
    const path = cfg.path || this.path;
    const usableLen = Math.max(10, path.total);

    // hold: karakter baslangic noktasinda yerinde durur (olaylarla yine doner / bakar / kovalar)
    const effT = cfg.hold ? 0 : timeline ? this._lookup(timeline.eff, t) : t;
    const mulNow = cfg.hold ? 0 : timeline ? this._lookup(timeline.mul, t) : 1;
    const phaseT = cfg.hold ? 0 : timeline ? this._lookup(timeline.phs, t) : t;

    const startOffset = cfg.offset * usableLen;
    const traveled = startOffset + effT * cfg.speed * (cfg.reverse ? -1 : 1);
    const sample = samplePath(path, traveled);

    // Kaldirim / serit yan kaymasi
    const perpX = -sample.dirZ;
    const perpZ = sample.dirX;

    return {
      x: sample.x + perpX * cfg.lateral,
      z: sample.z + perpZ * cfg.lateral,
      dirX: sample.dirX,
      dirZ: sample.dirZ,
      phase: phaseT * cfg.speed * 3.8 + actor.idx * 1.7,
      idle: smooth(1 - Math.min(1, mulNow))
    };
  }

  // Kovalama tablolarini da hesaba katan gercek konum. limit: sadece ilk 'limit' kovalama dikkate alinir.
  _resolve(actor, t, limit = actor.chases.length) {
    const base = this._pathFrame(actor, t);
    let k = -1;
    for (let i = 0; i < limit; i++) {
      if (actor.chases[i].start <= t + 1e-6) k = i;
    }
    if (k < 0) return base;

    const ch = actor.chases[k];
    if (t <= ch.end) {
      const f = Math.min(ch.count - 1, Math.max(0, (t - ch.start) / STEP));
      const i0 = Math.floor(f);
      const i1 = Math.min(ch.count - 1, i0 + 1);
      const a = f - i0;
      const yaw = ch.yaw[i0] + angleDelta(ch.yaw[i0], ch.yaw[i1]) * a;
      return {
        x: ch.x[i0] + (ch.x[i1] - ch.x[i0]) * a,
        z: ch.z[i0] + (ch.z[i1] - ch.z[i0]) * a,
        dirX: Math.sin(yaw),
        dirZ: Math.cos(yaw),
        phase: ch.ph[i0] + (ch.ph[i1] - ch.ph[i0]) * a,
        idle: ch.idle[i0] + (ch.idle[i1] - ch.idle[i0]) * a
      };
    }

    const last = ch.last;
    if (ch.after === 'stay') {
      return { x: last.x, z: last.z, dirX: Math.sin(last.yaw), dirZ: Math.cos(last.yaw), phase: last.phase, idle: 1 };
    }

    // resume: yola yumusakca don
    const a = smooth((t - ch.end) / RESUME_BLEND);
    if (a >= 1) return base;
    const baseYaw = Math.atan2(base.dirX, base.dirZ);
    const yaw = last.yaw + angleDelta(last.yaw, baseYaw) * a;
    return {
      x: last.x + (base.x - last.x) * a,
      z: last.z + (base.z - last.z) * a,
      dirX: Math.sin(yaw),
      dirZ: Math.cos(yaw),
      phase: base.phase,
      idle: 1 + (base.idle - 1) * a
    };
  }

  _lookWeight(e, t) {
    if (t < e.time || t > e.time + e.duration) return 0;
    return Math.min(smooth((t - e.time) / RAMP), smooth((e.time + e.duration - t) / RAMP));
  }

  // camPos (opsiyonel): 'Kameraya bak' olayi icin kamera konumu.
  evaluateAt(t, camPos) {
    let leadPose = this.defaultPose;

    // 1. gecis: konumlar (yon olaylari baska aktorlerin konumuna bagli olabilir)
    this.actors.forEach((actor) => {
      const r = this._resolve(actor, t);
      actor.frame = {
        wx: r.x,
        wz: r.z,
        dirX: r.dirX,
        dirZ: r.dirZ,
        baseYaw: Math.atan2(r.dirX, r.dirZ),
        phase: r.phase,
        idle: r.idle
      };
    });

    const leadActor = this.actors.find((a) => a.cfg.isLead) || null;

    // 2. gecis: yon + poz
    this.actors.forEach((actor) => {
      const { cfg, mesh } = actor;
      const f = actor.frame;
      const body = mesh.userData.body;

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

      // Yurume pozu (her zaman hesaplanir) ve varsa aktif durus (kos / yarali / surun / uyu / ol)
      setWalk(walkP, f.phase, body, f.idle);

      let st = null;
      let sw = 0;
      for (const e of actor.stances) {
        const ramp = STANCE_RAMP[e.type];
        if (t < e.time || t > e.time + e.duration + ramp[1]) continue;
        const w = smooth((t - e.time) / ramp[0]) * (1 - smooth((t - (e.time + e.duration)) / ramp[1]));
        if (w > 0.001 && (!st || e.time >= st.time)) {
          st = e;
          sw = w;
        }
      }
      actor.stType = st ? st.type : null; // ses motoru icin (adim sesi turu)
      actor.stW = st ? sw : 0;
      if (st) {
        setStance(stanceP, st.type, f.phase, body, t, actor.flavor);
        const wEase = st.type === 'dead' ? sw * sw : sw; // olum: hizlanarak duser
        blendPose(outP, walkP, stanceP, wEase);
      } else {
        blendPose(outP, walkP, walkP, 0);
      }

      // Jestler (v1.0): kafa donusu / el sallama / isaret etme; yurumenin ustune biner
      let ge = null;
      let gw = 0;
      for (const e of actor.gestures) {
        const w = this._lookWeight(e, t);
        if (w > 0.001 && (!ge || e.time >= ge.time)) {
          ge = e;
          gw = w;
        }
      }
      if (ge) {
        const mixTo = (key, val) => {
          outP[key] += (val - outP[key]) * gw;
        };
        if (ge.type === 'lookAround') {
          mixTo('headYaw', 0.95 * Math.sin((t - ge.time) * 1.7));
        } else if (ge.type === 'headCam') {
          const camYaw = camPos ? Math.atan2(camPos.x - f.wx, camPos.z - f.wz) : yaw + Math.PI;
          mixTo('headYaw', Math.max(-1.5, Math.min(1.5, angleDelta(yaw, camYaw))));
        } else if (ge.type === 'wave') {
          mixTo('armR', -2.75 + Math.sin(t * 9) * 0.35);
          mixTo('armRz', 0.3);
        } else if (ge.type === 'point') {
          mixTo('armR', -1.5);
        }
      }

      // Goz kirpma: kendiliginden (karaktere ozgu ritim); uyku/olumde gozler kapali
      const period = 3.1 + actor.flavor * 2;
      const bp = (t + actor.flavor * 10) % period;
      const autoBlink = bp < 0.14 ? 1 - Math.abs(bp / 0.07 - 1) : 0;
      outP.blink = st && (st.type === 'sleep' || st.type === 'dead') ? Math.max(autoBlink, sw) : autoBlink;
      applyPose(mesh, outP);

      // Yatan pozlarda govde merkezi yol noktasinda dursun (kok ayak ucunda)
      const shiftDist = outP.shift * actor.halfLen;
      mesh.position.set(
        f.wx + Math.sin(yaw) * shiftDist,
        0.12 + outP.bob + outP.rootY,
        f.wz + Math.cos(yaw) * shiftDist
      );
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
