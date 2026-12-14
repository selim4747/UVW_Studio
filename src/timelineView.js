import { THEME_LABELS } from './themes.js';
import { EVENT_LABELS, MAX_DURATION } from './state.js';
import { FX_LABELS } from './cinema.js';
import { CUE_LABELS } from './audioEngine.js';
import { el } from './uiKit.js';

// EvrenGezer Studio v1.0 - Gorsel zaman cizelgesi (Hikaye sekmesinin ustunde)
// Altyazi, kamera, tema, ses, efekt ve karakter olaylari seritlerde gorunur; bloklar surukleyerek tasinir,
// sag kenardan tutup uzatilir (olay/altyazi/efekt). Bloga dokununca ilgili kart acilir.

const ZOOMS = [6, 10, 16, 24]; // px / saniye
const LANE_H = 28;
const RULER_H = 22;
const THEME_COLOR = { night: '#3b82f6', day: '#facc15', crimson: '#dc2626', ash: '#d4d4d4', toxic: '#22c55e' };
const EVENT_COLOR = {
  stop: '#94a3b8', lookAt: '#38bdf8', speed: '#a3e635', run: '#f97316', injured: '#fb7185', crawl: '#c084fc',
  sleep: '#818cf8', dead: '#9ca3af', chase: '#ef4444', lookAround: '#67e8f9', headCam: '#67e8f9',
  wave: '#fde047', point: '#fde047'
};
const FX_COLOR = '#f472b6';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const snapTo = (v, step) => Math.round(v / step) * step;
const fix1 = (v) => Math.round(v * 10) / 10;

export function renderTimeline(editor) {
  const s = editor.state;
  const root = editor.root;
  const zoomIdx = editor._tlZoom === undefined ? 1 : editor._tlZoom;
  const PX = ZOOMS[zoomIdx];
  const total = MAX_DURATION;

  // ---- baslik ve kontroller
  const head = el('div', 'st-head');
  head.appendChild(el('div', 'st-title', '🕒 Zaman Çizelgesi'));
  const ctrl = el('div', 'tl-controls');
  const zm = el('button', 'mini-btn', '−');
  const zp = el('button', 'mini-btn', '+');
  const here = el('button', 'cta-small', '▶ Buradan oynat');
  zm.addEventListener('click', () => {
    editor._tlZoom = Math.max(0, zoomIdx - 1);
    editor.render();
  });
  zp.addEventListener('click', () => {
    editor._tlZoom = Math.min(ZOOMS.length - 1, zoomIdx + 1);
    editor.render();
  });
  here.addEventListener('click', () => editor.onPreviewAt(s.currentTime));
  ctrl.append(zm, zp, here);
  head.appendChild(ctrl);
  root.appendChild(head);
  root.appendChild(
    el('div', 'st-hint', 'Bloğu sürükleyerek zamanını değiştir, sağ kenarından tutup uzat/kısalt. Dokununca kartı açılır. Cetvele dokunarak oynatma noktasını koy.')
  );

  // ---- seritler
  const nameOf = (id) => {
    const c = s.characters.find((x) => x.id === id);
    return c ? c.name : '(silinmiş)';
  };
  const themeKeys = s.themeKeys;
  const lanes = [];

  lanes.push({
    label: '📜 Altyazı',
    items: s.storyBeats.map((b) => ({
      id: b.id, kind: 'beats', label: b.text, color: '#38bdf8', resizable: true, minLen: 0.5, snap: 0.5,
      get: () => ({ start: b.start, len: b.end - b.start }),
      set: (st, ln) => { b.start = st; b.end = fix1(st + ln); }
    }))
  });
  lanes.push({
    label: '🎥 Kamera',
    items: s.keyframes.map((k) => ({
      id: k.id, kind: 'camera', label: '', point: true, color: '#e2e8f0', title: `${k.time}s kamera`,
      get: () => ({ start: k.time, len: 0.8 }),
      set: (st) => { k.time = st; }
    }))
  });
  lanes.push({
    label: '🌗 Tema',
    items: themeKeys.map((k, i) => {
      const next = themeKeys[i + 1];
      const len = Math.max(0.8, (next ? next.time : total) - k.time);
      return {
        id: k.id, kind: 'themes', label: THEME_LABELS[k.themeId], color: THEME_COLOR[k.themeId] || '#94a3b8',
        get: () => ({ start: k.time, len }),
        set: (st) => { k.time = st; }
      };
    })
  });
  lanes.push({
    label: '🔊 Ses',
    items: s.soundCues.map((c) => ({
      id: c.id, kind: 'sound', label: '', point: true, color: '#fbbf24', title: CUE_LABELS[c.type],
      get: () => ({ start: c.time, len: 0.8 }),
      set: (st) => { c.time = st; }
    }))
  });
  lanes.push({
    label: '✨ Efekt',
    items: s.fxCues.map((c) => ({
      id: c.id, kind: 'fx', label: FX_LABELS[c.type], color: FX_COLOR, resizable: true, minLen: 0.1, snap: 0.1,
      get: () => ({ start: c.time, len: c.duration }),
      set: (st, ln) => { c.time = st; c.duration = fix1(ln); }
    }))
  });
  // karakter olaylari: olayi olan her karakter icin bir serit
  s.characters.forEach((ch) => {
    const evs = s.charEvents.filter((e) => e.charId === ch.id);
    if (evs.length === 0) return;
    lanes.push({
      label: `🧍 ${ch.name}`,
      items: evs.map((e) => ({
        id: e.id, kind: 'events', label: EVENT_LABELS[e.type], color: EVENT_COLOR[e.type] || '#94a3b8',
        resizable: true, minLen: 0.5, snap: 0.5,
        get: () => ({ start: e.time, len: e.duration }),
        set: (st, ln) => { e.time = st; e.duration = fix1(ln); }
      }))
    });
  });
  const orphan = s.charEvents.filter((e) => !s.characters.some((c) => c.id === e.charId));
  if (orphan.length) {
    lanes.push({
      label: '🧍 (silinmiş)',
      items: orphan.map((e) => ({
        id: e.id, kind: 'events', label: EVENT_LABELS[e.type], color: '#64748b', resizable: true, minLen: 0.5, snap: 0.5,
        get: () => ({ start: e.time, len: e.duration }),
        set: (st, ln) => { e.time = st; e.duration = fix1(ln); }
      }))
    });
  }

  // ---- DOM
  const box = el('div', 'tl-box');
  const labels = el('div', 'tl-labels');
  const spacer = el('div', 'tl-label tl-spacer');
  spacer.style.height = `${RULER_H}px`;
  labels.appendChild(spacer);
  lanes.forEach((ln) => {
    const l = el('div', 'tl-label', ln.label);
    l.style.height = `${LANE_H}px`;
    labels.appendChild(l);
  });

  const scroll = el('div', 'tl-scroll');
  const inner = el('div', 'tl-inner');
  inner.style.width = `${total * PX + 24}px`;

  // cetvel
  const ruler = el('div', 'tl-ruler');
  ruler.style.height = `${RULER_H}px`;
  const step = PX >= 16 ? 2 : 5;
  for (let t = 0; t <= total; t += step) {
    const tick = el('div', 'tl-tick', `${t}`);
    tick.style.left = `${t * PX}px`;
    ruler.appendChild(tick);
  }
  const setTimeFromEvent = (e) => {
    const rect = inner.getBoundingClientRect();
    s.currentTime = clamp(snapTo((e.clientX - rect.left) / PX, 0.1), 0, total);
    playhead.style.left = `${s.currentTime * PX}px`;
    editor.toast(`Oynatma noktası: ${fix1(s.currentTime)} sn`);
  };
  ruler.addEventListener('click', setTimeFromEvent);
  inner.appendChild(ruler);

  const playhead = el('div', 'tl-playhead');
  playhead.style.left = `${s.currentTime * PX}px`;

  lanes.forEach((ln) => {
    const laneEl = el('div', 'tl-lane');
    laneEl.style.height = `${LANE_H}px`;
    ln.items.forEach((it) => {
      const g = it.get();
      const b = el('div', `tl-block${it.point ? ' point' : ''}`, it.label);
      b.style.background = it.color;
      b.style.left = `${g.start * PX}px`;
      b.style.width = it.point ? '16px' : `${Math.max(14, g.len * PX)}px`;
      if (it.point) b.style.marginLeft = '-8px';
      if (it.title) b.title = it.title;
      if (it.resizable) b.appendChild(el('div', 'tl-handle'));
      attachDrag(b, it, PX, total, editor);
      laneEl.appendChild(b);
    });
    inner.appendChild(laneEl);
  });
  inner.appendChild(playhead);
  scroll.appendChild(inner);
  box.append(labels, scroll);
  root.appendChild(box);

  // yatay kaydirma konumunu koru
  scroll.scrollLeft = editor._tlScroll || 0;
  scroll.addEventListener('scroll', () => {
    editor._tlScroll = scroll.scrollLeft;
  });
}

function attachDrag(block, it, PX, total, editor) {
  block.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const orig = it.get();
    const startX = e.clientX;
    const grabHandle = it.resizable && e.offsetX > block.clientWidth - 14;
    let moved = false;
    block.setPointerCapture(e.pointerId);
    block.classList.add('dragging');

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      if (Math.abs(dx) > 3) moved = true;
      if (!moved) return;
      const snap = it.snap || 0.5;
      const dt = snapTo(dx / PX, snap);
      if (grabHandle) {
        const len = clamp(fix1(orig.len + dt), it.minLen, total - orig.start);
        it.set(orig.start, len);
        block.style.width = `${Math.max(14, len * PX)}px`;
      } else {
        const start = clamp(fix1(orig.start + dt), 0, Math.max(0, total - (it.point ? 0 : orig.len)));
        it.set(start, orig.len);
        block.style.left = `${start * PX}px`;
      }
    };
    const onUp = () => {
      block.removeEventListener('pointermove', onMove);
      block.removeEventListener('pointerup', onUp);
      block.removeEventListener('pointercancel', onUp);
      block.classList.remove('dragging');
      if (moved) {
        sortAll(editor.state);
        editor._changed(it.kind);
        editor.render();
      } else {
        const card = editor.root.querySelector(`[data-item-id="${it.id}"]`);
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card.classList.add('card-flash');
          setTimeout(() => card.classList.remove('card-flash'), 1200);
        }
      }
    };
    block.addEventListener('pointermove', onMove);
    block.addEventListener('pointerup', onUp);
    block.addEventListener('pointercancel', onUp);
  });
}

function sortAll(s) {
  s.storyBeats.sort((a, b) => a.start - b.start);
  s.keyframes.sort((a, b) => a.time - b.time);
  s.themeKeys.sort((a, b) => a.time - b.time);
  s.soundCues.sort((a, b) => a.time - b.time);
  s.fxCues.sort((a, b) => a.time - b.time);
  s.charEvents.sort((a, b) => a.time - b.time);
}
