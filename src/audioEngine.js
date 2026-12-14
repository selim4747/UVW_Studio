import * as THREE from 'three';

// EvrenGezer Studio v0.8 - Ses motoru (Web Audio ile uretilir; harici ses dosyasi yok, APK offline calisir)
// Katmanlar: tema ortami (ruzgar, circir, kus, drone, cizirti), adim sesleri, daktilo tiklari,
// kovalamada kalp atisi, uyku nefesi, olum darbesi ve kullanicinin saniyeye bagladigi ses olaylari.
// Cikis hem hoparlore hem de MediaStreamDestination'a gider (video kaydina karisir).

export const CUE_TYPES = ['sting', 'boom', 'whisper', 'creak', 'static', 'bell', 'shriek', 'heartbeat', 'thunder'];
export const CUE_LABELS = {
  sting: 'Gerilim vurgusu',
  boom: 'Gümbürtü',
  whisper: 'Fısıltı',
  creak: 'Gıcırtı',
  static: 'Parazit',
  bell: 'Çan',
  shriek: 'Çığlık (sentetik)',
  heartbeat: 'Kalp atışı',
  thunder: 'Gök gürültüsü'
};

// Tema basina ortam katman seviyeleri
const AMBIENCE = {
  night: { wind: 0.5, crickets: 0.12, drone: 0.08, hiss: 0, birds: 0 },
  day: { wind: 0.2, crickets: 0, drone: 0, hiss: 0, birds: 1 },
  crimson: { wind: 0.55, crickets: 0, drone: 0.34, hiss: 0.03, birds: 0 },
  ash: { wind: 0.45, crickets: 0, drone: 0.1, hiss: 0.14, birds: 0 },
  toxic: { wind: 0.28, crickets: 0.04, drone: 0.22, hiss: 0.02, birds: 0 }
};
const LAYERS = ['wind', 'crickets', 'drone', 'hiss', 'birds'];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rnd = (a, b) => a + Math.random() * (b - a);

export class SceneAudio {
  constructor() {
    this.ctx = null;
    this.active = true; // 3D sekmesi acik mi
    this.lastT = 0;
    this.lastStep = {};
    this.beatId = null;
    this.beatCount = 0;
    this.nextBeat = 0;
    this.nextBreath = 0;
    this.voices = 0;
    this.lastVol = { master: -1, ambience: -1, sfx: -1 };
    this._dir = new THREE.Vector3();
  }

  // Tarayici sesi kullanici dokunusu olmadan baslatmaz; ilk dokunusta cagrilir.
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      try {
        this._init(new Ctx());
      } catch (e) {
        console.error(e);
        return false;
      }
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
    return true;
  }

  setActive(flag) {
    this.active = flag;
    if (this.ctx && !flag) {
      // 3D sekmesinden cikinca her sey sussun; geri donunce update() seviyeleri yeniden kurar
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.lastVol = { master: -1, ambience: -1, sfx: -1 };
    }
  }

  // Kayit icin ses akisi (yoksa null)
  getStream() {
    return this.streamDest ? this.streamDest.stream : null;
  }

  _init(ctx) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.comp = ctx.createDynamicsCompressor();
    this.master.connect(this.comp);
    this.comp.connect(ctx.destination);
    this.streamDest = ctx.createMediaStreamDestination();
    this.comp.connect(this.streamDest);

    this.ambBus = ctx.createGain();
    this.sfxBus = ctx.createGain();
    this.ambBus.connect(this.master);
    this.sfxBus.connect(this.master);

    // 2 sn beyaz gurultu (tum katmanlar paylasir)
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    this._buildAmbience();
  }

  _loopNoise() {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    s.start();
    return s;
  }

  _buildAmbience() {
    const ctx = this.ctx;
    this.layers = {};
    LAYERS.forEach((name) => {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(this.ambBus);
      this.layers[name] = g;
    });

    // Ruzgar: alcak gecirgen gurultu + yavas dalgalanma
    const windLp = ctx.createBiquadFilter();
    windLp.type = 'lowpass';
    windLp.frequency.value = 480;
    const windMod = ctx.createGain();
    windMod.gain.value = 0.65;
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.12;
    const windDepth = ctx.createGain();
    windDepth.gain.value = 0.3;
    windLfo.connect(windDepth);
    windDepth.connect(windMod.gain);
    windLfo.start();
    this._loopNoise().connect(windLp);
    windLp.connect(windMod);
    windMod.connect(this.layers.wind);

    // Circir boceği: 4.3 kHz sine, hizli AM + yavas patlamalar
    const cr = ctx.createOscillator();
    cr.frequency.value = 4300;
    const am = ctx.createGain();
    am.gain.value = 0.5;
    const amLfo = ctx.createOscillator();
    amLfo.type = 'square';
    amLfo.frequency.value = 13;
    const amDepth = ctx.createGain();
    amDepth.gain.value = 0.5;
    amLfo.connect(amDepth);
    amDepth.connect(am.gain);
    const burst = ctx.createGain();
    burst.gain.value = 0.5;
    const burstLfo = ctx.createOscillator();
    burstLfo.frequency.value = 0.85;
    const burstDepth = ctx.createGain();
    burstDepth.gain.value = 0.5;
    burstLfo.connect(burstDepth);
    burstDepth.connect(burst.gain);
    cr.connect(am);
    am.connect(burst);
    burst.connect(this.layers.crickets);
    cr.start();
    amLfo.start();
    burstLfo.start();

    // Drone: iki hafif detune testere, alcak gecirgen, titreme
    const d1 = ctx.createOscillator();
    d1.type = 'sawtooth';
    d1.frequency.value = 55;
    const d2 = ctx.createOscillator();
    d2.type = 'sawtooth';
    d2.frequency.value = 55.8;
    const dLp = ctx.createBiquadFilter();
    dLp.type = 'lowpass';
    dLp.frequency.value = 220;
    const trem = ctx.createGain();
    trem.gain.value = 0.7;
    const tremLfo = ctx.createOscillator();
    tremLfo.frequency.value = 0.25;
    const tremDepth = ctx.createGain();
    tremDepth.gain.value = 0.3;
    tremLfo.connect(tremDepth);
    tremDepth.connect(trem.gain);
    d1.connect(dLp);
    d2.connect(dLp);
    dLp.connect(trem);
    trem.connect(this.layers.drone);
    d1.start();
    d2.start();
    tremLfo.start();

    // Cizirti
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3000;
    this._loopNoise().connect(hp);
    hp.connect(this.layers.hiss);
  }

  // ---------------- Her kare ----------------
  // data: { t, playing, actors, camera, themeState, beats, events, cues, audioOpts }
  update(data) {
    if (!this.ctx) return;
    const { t, playing, actors, camera, themeState, beats, events, cues, fxCues, audioOpts } = data;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Ses seviyeleri
    const on = this.active && audioOpts.enabled;
    const mv = on ? audioOpts.master : 0;
    if (mv !== this.lastVol.master) {
      this.master.gain.setTargetAtTime(mv, now, 0.05);
      this.lastVol.master = mv;
    }
    if (audioOpts.ambience !== this.lastVol.ambience) {
      this.ambBus.gain.setTargetAtTime(audioOpts.ambience, now, 0.05);
      this.lastVol.ambience = audioOpts.ambience;
    }
    if (audioOpts.sfx !== this.lastVol.sfx) {
      this.sfxBus.gain.setTargetAtTime(audioOpts.sfx, now, 0.05);
      this.lastVol.sfx = audioOpts.sfx;
    }

    // Ortam: tema karisimina gore katman seviyeleri (durdurulunca kisilir)
    const aW = AMBIENCE[themeState.aId] || AMBIENCE.night;
    const bW = AMBIENCE[themeState.bId] || AMBIENCE.night;
    const k = themeState.k;
    const fade = playing ? 1 : 0.12;
    const target = {};
    LAYERS.forEach((name) => {
      target[name] = (aW[name] * (1 - k) + bW[name] * k) * fade;
      this.layers[name].gain.setTargetAtTime(target[name] * 0.9, now, 0.4);
    });

    const dt = t - this.lastT;
    const rewind = dt < 0;
    const forward = playing && dt > 0 && dt < 0.25;
    const prevT = forward ? this.lastT : rewind ? -1 : t;
    this.lastT = t;

    if (!on) {
      this.lastStep = {};
      return;
    }

    // Kamera sagi (stereo panlama icin)
    camera.getWorldDirection(this._dir);
    const rx = -this._dir.z;
    const rz = this._dir.x;
    const cp = camera.position;

    if (forward) {
      this._footsteps(actors, cp, rx, rz);
      this._typewriter(beats, t);
      this._birds(target.birds, dt);
    } else {
      // sarma / duraklatma: adim sayaclarini sessizce guncelle
      actors.forEach((a) => {
        if (a.frame) this.lastStep[a.cfg.id] = Math.floor(a.frame.phase / Math.PI);
      });
    }

    // Saniyeye bagli ses olaylari (baslangic: ileri oynatma veya basa sarma)
    if (playing && (forward || (rewind && t < 0.15))) {
      (cues || []).forEach((c) => {
        if (c.time > prevT && c.time <= t) this._cue(c.type, c.volume, 0);
      });
      // Gorsel efektlerin sesleri: simsek -> gok gurultusu (0.7 sn sonra), glitch -> parazit
      (fxCues || []).forEach((f) => {
        if (f.type === 'lightning') {
          const at = f.time + 0.7;
          if (at > prevT && at <= t) this._cue('thunder', 0.9 * f.intensity, 0);
        } else if (f.type === 'glitch' && f.time > prevT && f.time <= t) {
          this._cue('static', 0.5 * f.intensity, 0);
        } else if (f.type === 'redflash' && f.time > prevT && f.time <= t) {
          this._cue('boom', 0.6 * f.intensity, 0);
        }
      });
      (events || []).forEach((e) => {
        if (e.type === 'dead') {
          const hit = e.time + 0.4;
          if (hit > prevT && hit <= t) this._thudAt(actors, e.charId, cp, rx, rz);
        }
      });
    }

    if (playing) this._loops(t, events, actors, cp);
  }

  _panVol(actor, cp, rx, rz, ref = 9) {
    const dx = actor.frame.wx - cp.x;
    const dz = actor.frame.wz - cp.z;
    const d = Math.hypot(dx, dz);
    return {
      vol: 1 / (1 + Math.pow(d / ref, 1.6)),
      pan: clamp((dx * rx + dz * rz) / (d + 1), -1, 1) * 0.85,
      d
    };
  }

  _out(pan) {
    const ctx = this.ctx;
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      p.connect(this.sfxBus);
      return p;
    }
    return this.sfxBus;
  }

  _env(gainNode, now, peak, attack, decay) {
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(peak, now + attack);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + attack + decay);
  }

  // ---------------- Adimlar ----------------
  _footsteps(actors, cp, rx, rz) {
    actors.forEach((actor) => {
      const f = actor.frame;
      if (!f) return;
      const id = actor.cfg.id;
      const idx = Math.floor(f.phase / Math.PI);
      const prev = this.lastStep[id];
      this.lastStep[id] = idx;
      if (prev === undefined || idx === prev) return;

      const type = actor.stW > 0.4 ? actor.stType : null;
      if (type === 'sleep' || type === 'dead') return;
      if (f.idle > 0.6) return;

      const pv = this._panVol(actor, cp, rx, rz);
      if (pv.vol < 0.02 || this.voices > 22) return;
      this._step(pv.vol, pv.pan, type, actor.mesh.userData.body);
    });
  }

  _step(vol, pan, kind, body) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = this._out(pan);
    this.voices += 1;
    setTimeout(() => { this.voices -= 1; }, 300);

    const weight = clamp((body.torsoWidth * body.torsoHeight - 0.15) / 0.9, 0, 1);
    const f0 = (150 - 100 * weight) * rnd(0.92, 1.08) * (kind === 'run' ? 1.2 : 1);

    if (kind === 'crawl') {
      const n = ctx.createBufferSource();
      n.buffer = this.noise;
      n.loopStart = 0;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 520;
      bp.Q.value = 0.8;
      const g = ctx.createGain();
      this._env(g, now, 0.4 * vol, 0.08, 0.22);
      n.connect(bp);
      bp.connect(g);
      g.connect(out);
      n.start(now, Math.random(), 0.34);
      return;
    }

    // Darbe
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, now);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.45, now + 0.09);
    const og = ctx.createGain();
    this._env(og, now, 0.85 * vol * (kind === 'run' ? 1.15 : 1), 0.003, 0.11);
    o.connect(og);
    og.connect(out);
    o.start(now);
    o.stop(now + 0.2);

    // Zemin tikirtisi
    const n = ctx.createBufferSource();
    n.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = (kind === 'run' ? 2400 : 1300) * rnd(0.85, 1.2);
    bp.Q.value = 0.9;
    const ng = ctx.createGain();
    this._env(ng, now, 0.5 * vol, 0.002, 0.05);
    n.connect(bp);
    bp.connect(ng);
    ng.connect(out);
    n.start(now, Math.random(), 0.1);

    // Yarali: ikinci, surunen adim
    if (kind === 'injured') {
      const n2 = ctx.createBufferSource();
      n2.buffer = this.noise;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 700;
      const g2 = ctx.createGain();
      this._env(g2, now + 0.1, 0.35 * vol, 0.04, 0.2);
      n2.connect(lp);
      lp.connect(g2);
      g2.connect(out);
      n2.start(now + 0.1, Math.random(), 0.3);
    }
  }

  _thudAt(actors, charId, cp, rx, rz) {
    const actor = actors.find((a) => a.cfg.id === charId);
    if (!actor || !actor.frame) return;
    const pv = this._panVol(actor, cp, rx, rz, 14);
    if (pv.vol < 0.03) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = this._out(pv.pan);
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(95, now);
    o.frequency.exponentialRampToValueAtTime(32, now + 0.35);
    const g = ctx.createGain();
    this._env(g, now, 1.0 * pv.vol, 0.004, 0.45);
    o.connect(g);
    g.connect(out);
    o.start(now);
    o.stop(now + 0.6);
    const n = ctx.createBufferSource();
    n.buffer = this.noise;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 400;
    const ng = ctx.createGain();
    this._env(ng, now, 0.7 * pv.vol, 0.003, 0.25);
    n.connect(lp);
    lp.connect(ng);
    ng.connect(out);
    n.start(now, Math.random(), 0.35);
  }

  // ---------------- Daktilo ----------------
  _typewriter(beats, t) {
    let beat = null;
    (beats || []).forEach((b) => {
      if (t >= b.start && t < b.end) beat = b;
    });
    if (!beat) {
      this.beatId = null;
      return;
    }
    const text = String(beat.text || '').replace(/\s+/g, ' ').trim();
    const typingDur = Math.min((beat.end - beat.start) * 0.6, Math.max(0.8, text.length / 20));
    const progress = clamp((t - beat.start) / typingDur, 0, 1);
    const count = Math.ceil(text.length * progress);
    if (beat.id !== this.beatId) {
      this.beatId = beat.id;
      this.beatCount = count;
      return;
    }
    if (count > this.beatCount) {
      this._tick(count - this.beatCount);
      this.beatCount = count;
    }
  }

  _tick(n) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const times = Math.min(2, n);
    for (let i = 0; i < times; i++) {
      const at = now + i * 0.012;
      const s = ctx.createBufferSource();
      s.buffer = this.noise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = rnd(2800, 3800);
      bp.Q.value = 3;
      const g = ctx.createGain();
      this._env(g, at, 0.22, 0.001, 0.02);
      s.connect(bp);
      bp.connect(g);
      g.connect(this.sfxBus);
      s.start(at, Math.random(), 0.05);
    }
  }

  // ---------------- Kuslar (gunduz) ----------------
  _birds(weight, dt) {
    if (weight < 0.2 || Math.random() > dt * 0.7 * weight) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 3);
    const base = rnd(2600, 3600);
    for (let i = 0; i < notes; i++) {
      const at = now + i * 0.11;
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(base, at);
      o.frequency.exponentialRampToValueAtTime(base * rnd(1.15, 1.45), at + 0.07);
      const g = ctx.createGain();
      this._env(g, at, 0.5, 0.01, 0.08);
      o.connect(g);
      g.connect(this.layers.birds);
      o.start(at);
      o.stop(at + 0.12);
    }
  }

  // ---------------- Surekli olaylar: kalp atisi, nefes ----------------
  _loops(t, events, actors, cp) {
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Kovalama: kalp atisi hizlanir, kovalayan yaklastikca yukselir
    let chase = null;
    (events || []).forEach((e) => {
      if (e.type === 'chase' && t >= e.time && t <= e.time + e.duration) chase = e;
    });
    if (chase && now >= this.nextBeat) {
      const progress = clamp((t - chase.time) / Math.max(1, chase.duration), 0, 1);
      const bpm = 85 + 75 * progress;
      const a = actors.find((x) => x.cfg.id === chase.charId);
      const v = actors.find((x) => x.cfg.id === chase.victimId);
      let near = 0.5;
      if (a && v && a.frame && v.frame) {
        near = clamp(1 - Math.hypot(a.frame.wx - v.frame.wx, a.frame.wz - v.frame.wz) / 28, 0.15, 1);
      }
      this._heartbeat(0.35 + 0.65 * near);
      this.nextBeat = now + 60 / bpm;
    }

    // Uyuyan karakter yakinda: yavas nefes
    if (now >= this.nextBreath) {
      let best = 0;
      (events || []).forEach((e) => {
        if (e.type !== 'sleep' || t < e.time || t > e.time + e.duration) return;
        const a = actors.find((x) => x.cfg.id === e.charId);
        if (!a || !a.frame) return;
        const d = Math.hypot(a.frame.wx - cp.x, a.frame.wz - cp.z);
        best = Math.max(best, 1 / (1 + Math.pow(d / 8, 1.6)));
      });
      if (best > 0.05) this._breath(best);
      this.nextBreath = now + 3.4;
    }
  }

  _heartbeat(vol) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    [[0, 58, 1], [0.2, 50, 0.7]].forEach(([dt, f, lv]) => {
      const at = now + dt;
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(f, at);
      o.frequency.exponentialRampToValueAtTime(f * 0.6, at + 0.12);
      const g = ctx.createGain();
      this._env(g, at, vol * lv * 0.9, 0.01, 0.16);
      o.connect(g);
      g.connect(this.sfxBus);
      o.start(at);
      o.stop(at + 0.3);
    });
  }

  _breath(vol) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 650;
    bp.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18 * vol, now + 1.0);
    g.gain.linearRampToValueAtTime(0.0001, now + 2.2);
    n.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    n.start(now, Math.random(), 2.3);
  }

  // ---------------- Ses olaylari (kullanici saniyeye baglar) ----------------
  preview(type, volume = 0.8) {
    if (!this.unlock()) return;
    const now = this.ctx.currentTime;
    // Onizleme: sadece secilen ses (ortam katmanlari sessiz), bitince tekrar sustur
    this.ambBus.gain.setTargetAtTime(0, now, 0.02);
    this.master.gain.setTargetAtTime(0.9, now, 0.02);
    this.sfxBus.gain.setTargetAtTime(1, now, 0.02);
    this.lastVol = { master: -1, ambience: -1, sfx: -1 };
    this._cue(type, volume, 0);
    clearTimeout(this._previewTimer);
    this._previewTimer = setTimeout(() => {
      if (!this.active) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    }, 4800);
  }

  _cue(type, volume, pan) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this._out(pan);
    const v = clamp(volume, 0.05, 1);

    const gainEnv = (peak, attack, hold, decay, at = now) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(peak, at + attack);
      g.gain.setValueAtTime(peak, at + attack + hold);
      g.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold + decay);
      g.connect(out);
      return g;
    };

    switch (type) {
      case 'sting': {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(400, now);
        lp.frequency.linearRampToValueAtTime(2200, now + 0.9);
        lp.frequency.linearRampToValueAtTime(300, now + 2.6);
        const g = gainEnv(0.5 * v, 0.04, 0.5, 2.0);
        lp.connect(g);
        [220, 233.1, 349.2, 466.2].forEach((f, i) => {
          const o = ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.value = f * (1 + (i % 2 ? 0.004 : -0.004));
          o.connect(lp);
          o.start(now);
          o.stop(now + 2.8);
        });
        break;
      }
      case 'boom': {
        const o = ctx.createOscillator();
        o.frequency.setValueAtTime(110, now);
        o.frequency.exponentialRampToValueAtTime(28, now + 1.2);
        const g = gainEnv(1.0 * v, 0.004, 0.05, 1.3);
        o.connect(g);
        o.start(now);
        o.stop(now + 1.6);
        const n = ctx.createBufferSource();
        n.buffer = this.noise;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 220;
        const ng = gainEnv(0.6 * v, 0.003, 0.05, 0.9);
        n.connect(lp);
        lp.connect(ng);
        n.start(now, Math.random(), 1.2);
        break;
      }
      case 'whisper': {
        const n = ctx.createBufferSource();
        n.buffer = this.noise;
        const b1 = ctx.createBiquadFilter();
        b1.type = 'bandpass';
        b1.frequency.value = 1400;
        b1.Q.value = 6;
        const b2 = ctx.createBiquadFilter();
        b2.type = 'bandpass';
        b2.frequency.value = 2800;
        b2.Q.value = 6;
        const mod = ctx.createGain();
        mod.gain.value = 0.5;
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 6;
        const depth = ctx.createGain();
        depth.gain.value = 0.5;
        lfo.connect(depth);
        depth.connect(mod.gain);
        const g = gainEnv(0.55 * v, 0.9, 0.8, 1.1);
        n.connect(b1);
        n.connect(b2);
        b1.connect(mod);
        b2.connect(mod);
        mod.connect(g);
        n.start(now, 0, 2);
        lfo.start(now);
        lfo.stop(now + 3);
        break;
      }
      case 'creak': {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(150, now);
        o.frequency.linearRampToValueAtTime(215, now + 0.9);
        o.frequency.linearRampToValueAtTime(170, now + 1.8);
        const vib = ctx.createOscillator();
        vib.frequency.value = 17;
        const vd = ctx.createGain();
        vd.gain.value = 9;
        vib.connect(vd);
        vd.connect(o.frequency);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 650;
        bp.Q.value = 8;
        const g = gainEnv(0.5 * v, 0.2, 1.0, 0.6);
        o.connect(bp);
        bp.connect(g);
        o.start(now);
        vib.start(now);
        o.stop(now + 2);
        vib.stop(now + 2);
        break;
      }
      case 'static': {
        const n = ctx.createBufferSource();
        n.buffer = this.noise;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1500;
        const g = ctx.createGain();
        for (let i = 0; i < 48; i++) g.gain.setValueAtTime(Math.random() * 0.6 * v, now + i * 0.03);
        g.gain.setValueAtTime(0.0001, now + 1.45);
        g.connect(out);
        n.connect(hp);
        hp.connect(g);
        n.start(now, Math.random(), 1.5);
        break;
      }
      case 'bell': {
        [[1, 1], [2.76, 0.55], [5.4, 0.35], [8.9, 0.18]].forEach(([ratio, amp], i) => {
          const o = ctx.createOscillator();
          o.frequency.value = 220 * ratio;
          const g = gainEnv(0.4 * v * amp, 0.004, 0, 4 - i * 0.7);
          o.connect(g);
          o.start(now);
          o.stop(now + 4.2);
        });
        break;
      }
      case 'shriek': {
        const make = (mult) => {
          const o = ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(1100 * mult, now);
          o.frequency.exponentialRampToValueAtTime(2300 * mult, now + 0.7);
          o.frequency.exponentialRampToValueAtTime(1500 * mult, now + 1.6);
          const vib = ctx.createOscillator();
          vib.frequency.value = 12;
          const vd = ctx.createGain();
          vd.gain.value = 60;
          vib.connect(vd);
          vd.connect(o.frequency);
          vib.start(now);
          vib.stop(now + 1.8);
          return o;
        };
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1800;
        bp.Q.value = 2;
        const g = gainEnv(0.45 * v, 0.05, 0.9, 0.8);
        bp.connect(g);
        [1, 1.5].forEach((m) => {
          const o = make(m);
          o.connect(bp);
          o.start(now);
          o.stop(now + 1.8);
        });
        break;
      }
      case 'thunder': {
        // Alcak, uzayan gok gurultusu: dalgalanan filtreli gurultu + derin boom
        const n = ctx.createBufferSource();
        n.buffer = this.noise;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(900, now);
        lp.frequency.exponentialRampToValueAtTime(90, now + 3.2);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.9 * v, now + 0.08);
        g.gain.linearRampToValueAtTime(0.35 * v, now + 0.7);
        g.gain.linearRampToValueAtTime(0.7 * v, now + 1.1);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);
        g.connect(out);
        n.connect(lp);
        lp.connect(g);
        n.start(now, Math.random(), 3.7);
        const o = ctx.createOscillator();
        o.frequency.setValueAtTime(70, now);
        o.frequency.exponentialRampToValueAtTime(30, now + 1.6);
        const og = gainEnv(0.55 * v, 0.05, 0.2, 1.8);
        o.connect(og);
        o.start(now);
        o.stop(now + 2.4);
        break;
      }
      case 'heartbeat': {
        for (let i = 0; i < 6; i++) {
          [[0, 58, 1], [0.2, 50, 0.7]].forEach(([dt, f, lv]) => {
            const at = now + i * 0.8 + dt;
            const o = ctx.createOscillator();
            o.frequency.setValueAtTime(f, at);
            o.frequency.exponentialRampToValueAtTime(f * 0.6, at + 0.12);
            const g = gainEnv(0.9 * v * lv, 0.01, 0, 0.16, at);
            o.connect(g);
            o.start(at);
            o.stop(at + 0.3);
          });
        }
        break;
      }
      default:
        break;
    }
  }
}
