// EvrenGezer Studio v0.3 - Sinematik daktilo altyazi katmani
// Saf cizim fonksiyonu: ayni kod hem canli onizlemede hem Composite kayit canvas'inda calisir.
// Sonuc yalnizca (t, beats, w, h)'e baglidir => deterministik.

const FONT = '"Courier New", Courier, monospace';
const wrapCache = { key: '', lines: [], maxLine: 0 };

export function findActiveBeat(beats, t) {
  let found = null;
  for (const b of beats || []) {
    if (t >= b.start && t < b.end) found = b;
  }
  return found;
}

function wrapLines(ctx, text, maxW, key) {
  if (wrapCache.key === key) return wrapCache;
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const word of words) {
    const test = cur ? `${cur} ${word}` : word;
    if (!cur || ctx.measureText(test).width <= maxW) {
      cur = test;
    } else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  let maxLine = 0;
  lines.forEach((l) => {
    maxLine = Math.max(maxLine, ctx.measureText(l).width);
  });
  wrapCache.key = key;
  wrapCache.lines = lines;
  wrapCache.maxLine = maxLine;
  return wrapCache;
}

// ctx: 9:16 bir canvas'in 2D baglami, w/h: o canvas'in piksel boyutu.
// Canvas'i TEMIZLEMEZ (kayitta video karesinin ustune cizilir).
export function drawCaptions(ctx, w, h, t, beats) {
  const beat = findActiveBeat(beats, t);
  if (!beat) return;
  const text = String(beat.text || '').replace(/\s+/g, ' ').trim();
  if (!text) return;

  const local = t - beat.start;
  const alpha = Math.max(0, Math.min(1, local / 0.2, (beat.end - t) / 0.45));
  if (alpha <= 0) return;

  const fontSize = Math.max(8, Math.round(w * 0.048));
  const lineH = fontSize * 1.5;

  ctx.save();
  ctx.font = `700 ${fontSize}px ${FONT}`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  const maxW = w * 0.8;
  const wrapped = wrapLines(ctx, text, maxW, `${fontSize}|${maxW}|${text}`);
  const lines = wrapped.lines;

  // Instagram/TikTok arayuzu icin guvenli alan: yazi blogu alt kenari %76
  const bottom = h * 0.76;
  const blockH = lines.length * lineH;
  const top = bottom - blockH;
  const x0 = (w - wrapped.maxLine) / 2;

  // Alt karartma (sinematik gradyan)
  const gTop = top - fontSize * 3;
  const gBottom = bottom + fontSize * 2.2;
  const g = ctx.createLinearGradient(0, gTop, 0, gBottom);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.4, `rgba(0,0,0,${(0.62 * alpha).toFixed(3)})`);
  g.addColorStop(0.8, `rgba(0,0,0,${(0.62 * alpha).toFixed(3)})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, gTop, w, gBottom - gTop);

  // Daktilo ilerlemesi
  const typingDur = Math.min((beat.end - beat.start) * 0.6, Math.max(0.8, text.length / 20));
  const progress = Math.max(0, Math.min(1, local / typingDur));
  let remaining = Math.ceil(text.length * progress);

  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = fontSize * 0.35;
  ctx.fillStyle = `rgba(236,246,255,${alpha.toFixed(3)})`;

  let cursorX = x0;
  let cursorY = top + fontSize;
  for (let i = 0; i < lines.length; i++) {
    const y = top + i * lineH + fontSize;
    const n = Math.max(0, Math.min(remaining, lines[i].length));
    if (n > 0) {
      const part = lines[i].slice(0, n);
      ctx.fillText(part, x0, y);
      cursorX = x0 + ctx.measureText(part).width;
      cursorY = y;
    }
    remaining -= lines[i].length + 1;
    if (remaining <= 0) break;
  }

  // Yanip sonen imlec
  if ((t * 2) % 1 < 0.6) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = `rgba(56,189,248,${alpha.toFixed(3)})`;
    ctx.fillRect(cursorX + fontSize * 0.08, cursorY - fontSize * 0.82, fontSize * 0.5, fontSize * 0.95);
  }

  ctx.restore();
}
