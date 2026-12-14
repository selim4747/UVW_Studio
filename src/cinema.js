// EvrenGezer Studio v1.0 - Sinema paketi: film greni, vinyet, tarama cizgisi, CCTV/VHS, efekt olaylari,
// kamera sarsintisi ve baslik/kapanis kartlari.
// Hepsi (t, ayarlar)'a bagli deterministik cizimlerdir; ayni fonksiyon canli onizlemede ve kayit karesinde calisir.

export const FX_TYPES = ['flash', 'redflash', 'glitch', 'flicker', 'blackout', 'shake', 'punch', 'lightning'];
export const FX_LABELS = {
  flash: 'Beyaz flaş',
  redflash: 'Kırmızı flaş',
  glitch: 'Glitch (bozulma)',
  flicker: 'Işık titremesi',
  blackout: 'Karartma',
  shake: 'Kamera sarsıntısı',
  punch: 'Yakınlaşma darbesi',
  lightning: 'Şimşek'
};
export const FX_DEFAULT_DURATION = {
  flash: 0.5, redflash: 0.8, glitch: 0.9, flicker: 2.5, blackout: 1.5, shake: 1.5, punch: 0.8, lightning: 1.2
};

export const LOOK_PRESETS = {
  clean: { label: 'Temiz', grain: 0, vignette: 0, scanlines: 0, shake: 0, cctv: false },
  cinematic: { label: 'Sinematik', grain: 0.35, vignette: 0.5, scanlines: 0, shake: 0.12, cctv: false },
  vhs: { label: 'VHS', grain: 0.55, vignette: 0.35, scanlines: 0.55, shake: 0.2, cctv: false },
  cctv: { label: 'CCTV (güvenlik kamerası)', grain: 0.5, vignette: 0.45, scanlines: 0.4, shake: 0.04, cctv: true }
};

export const DEFAULT_CINEMA = {
  preset: 'clean',
  grain: 0,
  vignette: 0,
  scanlines: 0,
  shake: 0,
  lampFlicker: 0,
  cctv: false,
  camLabel: 'KAM 02',
  clock: '03:14:00',
  date: '03.11.1997'
};

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

// Karedeki sahte-rastgele sayi (t'ye bagli, tekrar uretilebilir)
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// ---------------- Efekt olaylari ----------------
// Tur icin aktif olaylarin zarfi (0..1); birden fazlaysa en yuksegi.
export function fxLevel(cues, t, type) {
  let best = 0;
  for (const c of cues || []) {
    if (c.type !== type) continue;
    const dur = Math.max(0.1, c.duration);
    if (t < c.time || t > c.time + dur) continue;
    const p = (t - c.time) / dur;
    let e;
    switch (type) {
      case 'flash':
      case 'redflash':
        e = (1 - p) * (1 - p);
        break;
      case 'lightning': {
        const pulse = (q, w) => Math.max(0, 1 - Math.abs(q) / w);
        e = Math.max(pulse(p - 0.05, 0.08), 0.75 * pulse(p - 0.22, 0.1), 0.45 * pulse(p - 0.4, 0.2));
        break;
      }
      case 'punch':
        e = p < 0.15 ? p / 0.15 : 1 - smooth((p - 0.15) / 0.85);
        break;
      case 'blackout':
        e = Math.min(smooth(p / 0.15), 1 - smooth((p - 0.85) / 0.15));
        break;
      case 'shake':
        e = 1 - smooth(p);
        break;
      default:
        e = 1; // glitch, flicker: icinde sabit zarf
    }
    best = Math.max(best, e * (c.intensity === undefined ? 1 : c.intensity));
  }
  return best;
}

// ---------------- Kamera ----------------
// Kamera sarsintisi: sinus toplami (surekli, deterministik). amount ~ 0..1
export function shakeOffsets(t, amount) {
  const a = amount;
  return {
    px: a * 0.05 * (Math.sin(t * 17.3) + 0.6 * Math.sin(t * 31.7 + 1.3)),
    py: a * 0.04 * (Math.sin(t * 13.1 + 0.7) + 0.5 * Math.sin(t * 27.9 + 2.1)),
    rz: a * 0.006 * (Math.sin(t * 11.3 + 0.4) + 0.5 * Math.sin(t * 23.1)),
    rx: a * 0.004 * Math.sin(t * 19.7 + 1.1)
  };
}

// Sahneye uygulanacak kamera efektleri. Dondurdugu fonksiyon render'dan sonra kamerayi eski haline getirir.
export function applyCameraFx(camera, t, state) {
  const base = state.cinema.shake;
  const boost = fxLevel(state.fxCues, t, 'shake');
  const amount = Math.min(2.5, base + boost * 2);
  const punch = fxLevel(state.fxCues, t, 'punch');
  if (amount < 0.001 && punch < 0.001) return () => {};

  const saved = {
    x: camera.position.x,
    y: camera.position.y,
    z: camera.position.z,
    qx: camera.quaternion.x,
    qy: camera.quaternion.y,
    qz: camera.quaternion.z,
    qw: camera.quaternion.w,
    fov: camera.fov
  };

  if (amount >= 0.001) {
    const o = shakeOffsets(t, amount);
    camera.translateX(o.px);
    camera.translateY(o.py);
    camera.rotateZ(o.rz);
    camera.rotateX(o.rx);
  }
  if (punch >= 0.001) {
    camera.fov = saved.fov * (1 - 0.3 * punch);
    camera.updateProjectionMatrix();
  }

  return () => {
    camera.position.set(saved.x, saved.y, saved.z);
    camera.quaternion.set(saved.qx, saved.qy, saved.qz, saved.qw);
    if (camera.fov !== saved.fov) {
      camera.fov = saved.fov;
      camera.updateProjectionMatrix();
    }
  };
}

// ---------------- Katman cizimi ----------------
let noisePattern = null;
let noiseCanvas = null;

function getNoise(ctx) {
  if (noisePattern) return noisePattern;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  if (!g || !g.createImageData) return null;
  const img = g.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() < 0.5 ? 255 : 0;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = Math.floor(Math.random() * 255);
  }
  g.putImageData(img, 0, 0);
  noiseCanvas = c;
  noisePattern = ctx.createPattern(c, 'repeat');
  return noisePattern;
}

function fmtClock(base, t) {
  const m = /^(\d{1,2}):(\d{2}):(\d{2})$/.exec(base || '');
  let sec = m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
  sec = Math.floor(sec + t) % 86400;
  const p = (n) => String(n).padStart(2, '0');
  return `${p(Math.floor(sec / 3600))}:${p(Math.floor((sec % 3600) / 60))}:${p(sec % 60)}`;
}

// Altyazidan ONCE: vinyet, tarama cizgileri, gren, CCTV bilgileri
export function drawCinemaBase(ctx, w, h, t, state) {
  const k = state.cinema;
  ctx.save();

  if (k.vignette > 0.01) {
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${(0.9 * k.vignette).toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  if (k.scanlines > 0.01) {
    ctx.fillStyle = `rgba(0,0,0,${(0.22 * k.scanlines).toFixed(3)})`;
    const step = Math.max(3, Math.round(w / 180));
    for (let y = 0; y < h; y += step) ctx.fillRect(0, y, w, Math.max(1, step / 3));
    // yavasca kayan parlak bant (VHS)
    const band = ((t * 0.12) % 1.3) * h - h * 0.15;
    const bg = ctx.createLinearGradient(0, band, 0, band + h * 0.12);
    bg.addColorStop(0, 'rgba(255,255,255,0)');
    bg.addColorStop(0.5, `rgba(255,255,255,${(0.06 * k.scanlines).toFixed(3)})`);
    bg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, band, w, h * 0.12);
  }

  if (k.grain > 0.01) {
    const pat = getNoise(ctx);
    if (pat) {
      const frame = Math.floor(t * 24);
      const ox = Math.floor(hash(frame) * 128);
      const oy = Math.floor(hash(frame + 91) * 128);
      const scale = Math.max(1, w / 360);
      ctx.save();
      ctx.globalAlpha = 0.22 * k.grain;
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);
      ctx.fillStyle = pat;
      ctx.fillRect(-ox / scale, -oy / scale, w / scale + 130, h / scale + 130);
      ctx.restore();
    }
  }

  if (k.cctv) {
    const fs = Math.round(w * 0.034);
    ctx.font = `700 ${fs}px "Courier New", monospace`;
    ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = fs * 0.2;
    const pad = w * 0.06;
    const top = h * 0.045; // sosyal medya arayuzunun altinda kalmasin
    ctx.fillStyle = '#f1f5f9';
    ctx.textAlign = 'left';
    if (Math.floor(t * 1.2) % 2 === 0) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(pad + fs * 0.4, top + fs * 0.55, fs * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f1f5f9';
    ctx.fillText('REC', pad + fs * 1.1, top);
    ctx.textAlign = 'right';
    ctx.fillText(k.camLabel || 'KAM 01', w - pad, top);
    ctx.textAlign = 'left';
    ctx.fillText(`${k.date}  ${fmtClock(k.clock, t)}`, pad, h - h * 0.12);

    // kose isaretleri
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(241,245,249,0.75)';
    ctx.lineWidth = Math.max(2, w * 0.004);
    const m = w * 0.045;
    const L = w * 0.07;
    [[m, m * 1.3, 1, 1], [w - m, m * 1.3, -1, 1], [m, h - m * 1.3, 1, -1], [w - m, h - m * 1.3, -1, -1]].forEach(
      ([x, y, sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(x, y + sy * L);
        ctx.lineTo(x, y);
        ctx.lineTo(x + sx * L, y);
        ctx.stroke();
      }
    );
  }

  ctx.restore();
}

// Altyazidan SONRA: flaslar, glitch, titreme, karartma, simsek
export function drawCinemaFx(ctx, w, h, t, state) {
  const cues = state.fxCues;
  if (!cues || cues.length === 0) return;
  const flash = fxLevel(cues, t, 'flash');
  const red = fxLevel(cues, t, 'redflash');
  const light = fxLevel(cues, t, 'lightning');
  const glitch = fxLevel(cues, t, 'glitch');
  const flick = fxLevel(cues, t, 'flicker');
  const black = fxLevel(cues, t, 'blackout');
  if (flash + red + light + glitch + flick + black < 0.001) return;

  ctx.save();
  if (flash > 0.001) {
    ctx.fillStyle = `rgba(255,255,255,${(0.92 * flash).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (light > 0.001) {
    ctx.fillStyle = `rgba(214,226,255,${(0.7 * light).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (red > 0.001) {
    ctx.fillStyle = `rgba(220,20,20,${(0.55 * red).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (flick > 0.001) {
    const frame = Math.floor(t * 18);
    const dark = hash(frame * 7.3) > 0.45 ? 0.55 + 0.4 * hash(frame * 3.1) : 0;
    ctx.fillStyle = `rgba(0,0,0,${(dark * flick).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (glitch > 0.001) {
    const frame = Math.floor(t * 20);
    const bars = 5 + Math.floor(8 * glitch);
    for (let i = 0; i < bars; i += 1) {
      const y = hash(frame * 13 + i) * h;
      const bh = (0.008 + hash(frame * 5 + i * 3) * 0.05) * h;
      const shift = (hash(frame + i * 11) - 0.5) * w * 0.25 * glitch;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,255,255,0.28)' : 'rgba(255,0,90,0.28)';
      ctx.fillRect(shift, y, w, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(-shift, y + bh * 0.4, w, bh * 0.25);
    }
    ctx.fillStyle = `rgba(0,0,0,${(0.12 * glitch).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (black > 0.001) {
    ctx.fillStyle = `rgba(0,0,0,${black.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

// ---------------- Baslik / kapanis kartlari ----------------
export const DEFAULT_CARDS = {
  intro: { enabled: false, title: 'T-42 DOSYASI', subtitle: 'BÖLÜM 1', duration: 3 },
  outro: { enabled: false, text: 'DEVAMI GELECEK...', duration: 3 }
};

function typedText(text, local, speed = 16) {
  return text.slice(0, Math.max(0, Math.floor(local * speed)));
}

export function drawCards(ctx, w, h, t, state) {
  const cards = state.cards;
  if (!cards) return;
  const FONT = '"Courier New", Courier, monospace';
  const intro = cards.intro;
  const outro = cards.outro;

  const drawCard = (alpha, lines) => {
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((ln) => {
      ctx.font = `700 ${Math.round(w * ln.size)}px ${FONT}`;
      ctx.fillStyle = ln.color.replace('ALPHA', alpha.toFixed(3));
      ctx.fillText(ln.text, w / 2, h * ln.y);
    });
    ctx.restore();
  };

  if (intro && intro.enabled && t < intro.duration) {
    const alpha = clamp01((intro.duration - t) / 0.7);
    const title = typedText(intro.title.toUpperCase(), t, 14);
    const sub = typedText(intro.subtitle.toUpperCase(), Math.max(0, t - 0.9), 16);
    const cursor = Math.floor(t * 2) % 2 === 0 ? '▌' : ' ';
    ctx.save();
    drawCard(alpha, [
      { text: title + cursor, size: 0.085, y: 0.46, color: 'rgba(241,245,249,ALPHA)' },
      { text: sub, size: 0.05, y: 0.55, color: 'rgba(239,68,68,ALPHA)' }
    ]);
    ctx.fillStyle = `rgba(239,68,68,${(0.8 * alpha).toFixed(3)})`;
    const lw = Math.min(w * 0.5, Math.max(0, (t - 0.4) * w * 0.4));
    ctx.fillRect((w - lw) / 2, h * 0.5, lw, Math.max(2, w * 0.004));
    ctx.restore();
  }

  if (outro && outro.enabled) {
    const start = state.duration - outro.duration;
    if (t >= start) {
      const alpha = clamp01((t - start) / 0.8);
      const txt = typedText(outro.text, t - start - 0.6, 14);
      const cursor = Math.floor(t * 2) % 2 === 0 ? '▌' : ' ';
      drawCard(alpha, [{ text: txt + cursor, size: 0.062, y: 0.5, color: 'rgba(241,245,249,ALPHA)' }]);
    }
  }
}
