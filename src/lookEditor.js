import { FX_DEFAULT_DURATION, FX_LABELS, FX_TYPES, LOOK_PRESETS } from './cinema.js';
import { MAX_DURATION, WEATHER_LABELS, WEATHER_TYPES, makeStoryId, normalizeFxCue } from './state.js';
import { checkRow, el, field, numberInput, selectInput, sliderRow, textInput } from './uiKit.js';

const MAX_FX = 40;
const pct = (v) => `%${Math.round(v * 100)}`;

// Hikaye sekmesine: Goruntu (sinema), Efekt Olaylari, Kartlar, Hava bolumlerini cizer.
export function renderLookSections(editor) {
  const s = editor.state;
  const root = editor.root;
  const changed = (kind = 'look') => editor._changed(kind);

  const heading = (title, addBtn) => {
    const head = el('div', 'st-head');
    head.appendChild(el('div', 'st-title', title));
    if (addBtn) head.appendChild(addBtn);
    root.appendChild(head);
  };

  // ---------------- Goruntu ----------------
  heading('🎞️ Görüntü (sinema)');
  root.appendChild(
    el(
      'div',
      'st-hint',
      'Film greni, vinyet, tarama çizgileri, kamera sarsıntısı ve güvenlik kamerası (CCTV) görünümü. Hepsi hem önizlemede hem kayıtta görünür.'
    )
  );

  const look = el('div', 'st-card');
  const k = s.cinema;
  const presetOptions = [...Object.entries(LOOK_PRESETS).map(([id, p]) => [id, p.label]), ['custom', 'Özel']];
  look.appendChild(
    field(
      'Hazır görünüm',
      selectInput(presetOptions, k.preset, (id) => {
        if (LOOK_PRESETS[id]) {
          const p = LOOK_PRESETS[id];
          Object.assign(k, { preset: id, grain: p.grain, vignette: p.vignette, scanlines: p.scanlines, shake: p.shake, cctv: p.cctv });
        } else {
          k.preset = 'custom';
        }
        changed();
        editor.render();
      })
    )
  );
  const custom = (key) => (v) => {
    k[key] = v;
    k.preset = 'custom';
    changed();
  };
  look.appendChild(sliderRow('Film greni', { min: 0, max: 1, step: 0.05, value: k.grain, format: pct }, custom('grain')));
  look.appendChild(sliderRow('Vinyet (kenar kararması)', { min: 0, max: 1, step: 0.05, value: k.vignette, format: pct }, custom('vignette')));
  look.appendChild(sliderRow('Tarama çizgileri (VHS)', { min: 0, max: 1, step: 0.05, value: k.scanlines, format: pct }, custom('scanlines')));
  look.appendChild(sliderRow('Kamera sarsıntısı', { min: 0, max: 1, step: 0.05, value: k.shake, format: pct }, custom('shake')));
  look.appendChild(
    sliderRow('Sokak lambası titremesi', { min: 0, max: 1, step: 0.05, value: k.lampFlicker, format: pct }, (v) => {
      k.lampFlicker = v;
      changed();
    })
  );
  look.appendChild(
    checkRow('CCTV bilgileri (REC, kamera adı, saat)', k.cctv, (v) => {
      k.cctv = v;
      k.preset = 'custom';
      changed();
      editor.render();
    })
  );
  if (k.cctv) {
    const row = el('div', 'st-row');
    row.appendChild(field('Kamera adı', textInput(k.camLabel, { maxLength: 14 }, (v) => { k.camLabel = v; changed(); })));
    row.appendChild(field('Saat (SS:DD:SS)', textInput(k.clock, { maxLength: 8, placeholder: '03:14:00' }, (v) => {
      if (/^\d{1,2}:\d{2}:\d{2}$/.test(v)) {
        k.clock = v;
        changed();
      }
    })));
    row.appendChild(field('Tarih', textInput(k.date, { maxLength: 12 }, (v) => { k.date = v; changed(); })));
    look.appendChild(row);
  }
  root.appendChild(look);

  // ---------------- Efekt olaylari ----------------
  const addFx = el('button', 'cta-small', '+ Efekt');
  addFx.addEventListener('click', () => {
    if (s.fxCues.length >= MAX_FX) {
      editor.toast(`En fazla ${MAX_FX} efekt eklenebilir`);
      return;
    }
    s.fxCues.push(
      normalizeFxCue({ id: makeStoryId('fx'), time: Math.round(s.currentTime * 10) / 10, type: 'flash' })
    );
    s.fxCues.sort((a, b) => a.time - b.time);
    changed('fx');
    editor.render();
  });
  heading('✨ Efekt Olayları', addFx);
  root.appendChild(
    el(
      'div',
      'st-hint',
      'Saniyeye bağlı anlık efektler: flaş, glitch, ışık titremesi, karartma, sarsıntı, yakınlaşma darbesi ve şimşek (gök gürültüsü kendiliğinden gelir).'
    )
  );
  if (s.fxCues.length === 0) root.appendChild(el('div', 'st-empty', 'Henüz efekt yok.'));
  s.fxCues.forEach((cue) => {
    const card = el('div', 'st-card');
    card.dataset.itemId = cue.id;
    const row = el('div', 'st-row');
    row.appendChild(
      field(
        'Saniye',
        numberInput(cue.time, { min: 0, max: MAX_DURATION, step: 0.5 }, (v) => {
          cue.time = normalizeFxCue({ ...cue, time: v }).time;
          s.fxCues.sort((a, b) => a.time - b.time);
          changed('fx');
          editor.render();
        })
      )
    );
    row.appendChild(
      field(
        'Efekt',
        selectInput(FX_TYPES.map((t) => [t, FX_LABELS[t]]), cue.type, (v) => {
          cue.type = v;
          cue.duration = FX_DEFAULT_DURATION[v];
          changed('fx');
          editor.render();
        })
      )
    );
    const playBtn = el('button', 'mini-btn', '▶');
    playBtn.title = '3D sahnede bu saniyeden önizle';
    playBtn.addEventListener('click', () => editor.onPreviewAt(Math.max(0, cue.time - 0.7)));
    const delBtn = el('button', 'mini-btn st-del', '🗑️');
    delBtn.addEventListener('click', () => {
      s.fxCues = s.fxCues.filter((x) => x.id !== cue.id);
      changed('fx');
      editor.render();
    });
    const actions = el('div', 'st-actions');
    actions.append(playBtn, delBtn);
    row.appendChild(actions);
    card.appendChild(row);

    const row2 = el('div', 'st-row');
    row2.appendChild(
      field(
        'Süre (sn)',
        numberInput(cue.duration, { min: 0.1, max: 30, step: 0.1 }, (v) => {
          cue.duration = normalizeFxCue({ ...cue, duration: v }).duration;
          changed('fx');
          editor.render();
        })
      )
    );
    row2.appendChild(
      field(
        'Şiddet',
        numberInput(cue.intensity, { min: 0.1, max: 1, step: 0.1 }, (v) => {
          cue.intensity = normalizeFxCue({ ...cue, intensity: v }).intensity;
          changed('fx');
        })
      )
    );
    card.appendChild(row2);
    root.appendChild(card);
  });

  // ---------------- Kartlar ----------------
  heading('🎬 Başlık ve Kapanış Kartları');
  const cards = s.cards;
  const introCard = el('div', 'st-card');
  introCard.appendChild(
    checkRow('Açılış kartı (siyah ekranda daktilo başlık)', cards.intro.enabled, (v) => {
      cards.intro.enabled = v;
      changed('cards');
    })
  );
  const ir = el('div', 'st-row');
  ir.appendChild(field('Başlık', textInput(cards.intro.title, { maxLength: 40 }, (v) => { cards.intro.title = v; changed('cards'); })));
  ir.appendChild(field('Alt başlık', textInput(cards.intro.subtitle, { maxLength: 40 }, (v) => { cards.intro.subtitle = v; changed('cards'); })));
  introCard.appendChild(ir);
  introCard.appendChild(
    sliderRow('Süre', { min: 1, max: 8, step: 0.5, value: cards.intro.duration, format: (v) => `${v} sn` }, (v) => {
      cards.intro.duration = v;
      changed('cards');
    })
  );
  root.appendChild(introCard);

  const outroCard = el('div', 'st-card');
  outroCard.appendChild(
    checkRow('Kapanış kartı (videonun son saniyelerinde)', cards.outro.enabled, (v) => {
      cards.outro.enabled = v;
      changed('cards');
    })
  );
  outroCard.appendChild(field('Metin', textInput(cards.outro.text, { maxLength: 50 }, (v) => { cards.outro.text = v; changed('cards'); })));
  outroCard.appendChild(
    sliderRow('Süre', { min: 1, max: 8, step: 0.5, value: cards.outro.duration, format: (v) => `${v} sn` }, (v) => {
      cards.outro.duration = v;
      changed('cards');
    })
  );
  root.appendChild(outroCard);

  // ---------------- Hava ----------------
  heading('🌦️ Hava');
  const wCard = el('div', 'st-card');
  wCard.appendChild(
    field(
      'Yağış / parçacık',
      selectInput(WEATHER_TYPES.map((t) => [t, WEATHER_LABELS[t]]), s.weather.type, (v) => {
        s.weather.type = v;
        changed('weather');
      })
    )
  );
  wCard.appendChild(
    sliderRow('Yoğunluk', { min: 0.1, max: 1, step: 0.05, value: s.weather.intensity, format: pct }, (v) => {
      s.weather.intensity = v;
      changed('weather');
    })
  );
  root.appendChild(wCard);
}
