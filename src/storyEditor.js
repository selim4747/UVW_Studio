import {
  DEFAULT_MULT,
  EVENT_LABELS,
  MAX_SPEED_MULT,
  EVENT_TYPES,
  LOOK_LABELS,
  LOOK_TARGETS,
  MAX_DURATION,
  makeStoryId,
  normalizeBeat,
  normalizeCue,
  normalizeEvent,
  normalizeThemeKey
} from './state.js';
import { THEME_IDS, THEME_LABELS } from './themes.js';
import { RECORD_RESOLUTIONS } from './recorder.js';
import { CUE_LABELS, CUE_TYPES } from './audioEngine.js';
import { renderLookSections } from './lookEditor.js';
import { renderTimeline } from './timelineView.js';
import { renderProjects } from './projectsView.js';

const MAX_BEATS = 24;
const MAX_EVENTS = 60;
const MAX_THEME_KEYS = 20;
const MAX_CUES = 40;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function numberInput(value, { min, max, step }, onChange) {
  const input = document.createElement('input');
  input.type = 'number';
  input.inputMode = 'decimal';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);
  input.addEventListener('change', () => onChange(Number(input.value)));
  return input;
}

function field(label, control) {
  const wrap = el('label', 'st-field');
  wrap.appendChild(el('span', 'st-label', label));
  wrap.appendChild(control);
  return wrap;
}

// "Hikaye" sekmesi: kasaba kurali (altyazi) kartlari, saniye bazli karakter olaylari, ayarlar.
export class StoryEditor {
  constructor(state, { onChange, showToast, onPreviewAt, onPreviewSound, onProjectChanged }) {
    this.state = state;
    this.onChange = onChange; // (kind: 'beats' | 'events' | 'options') => void
    this.toast = showToast;
    this.onPreviewAt = onPreviewAt; // (t) => void
    this.onPreviewSound = onPreviewSound; // (type, volume) => void
    this.onProjectChanged = onProjectChanged; // proje/sablon yuklenince uygulamayi tazeler
    this.root = document.getElementById('story-root');
  }

  show() {
    this.render();
  }

  hide() {}

  _changed(kind) {
    this.onChange(kind);
  }

  render() {
    const scrollTop = this.root.scrollTop;
    this.root.innerHTML = '';
    renderProjects(this); // v1.0: proje kutuphanesi + sablonlar
    renderTimeline(this); // v1.0: gorsel zaman cizelgesi
    this._renderBeats();
    this._renderEvents();
    this._renderThemes();
    this._renderSound();
    renderLookSections(this); // v1.0: goruntu, efektler, kartlar, hava
    this._renderOptions();
    this.root.scrollTop = scrollTop;
  }

  // ---------------- Kasaba Kurallari ----------------
  _renderBeats() {
    const s = this.state;
    const head = el('div', 'st-head');
    head.appendChild(el('div', 'st-title', '📜 Kasaba Kuralları (Altyazı)'));
    const addBtn = el('button', 'cta-small', '+ Kural Ekle');
    addBtn.addEventListener('click', () => {
      if (s.storyBeats.length >= MAX_BEATS) {
        this.toast(`En fazla ${MAX_BEATS} kural eklenebilir`);
        return;
      }
      const lastEnd = s.storyBeats.reduce((m, b) => Math.max(m, b.end), 0);
      const start = Math.min(lastEnd + 1, MAX_DURATION - 1);
      const beat = normalizeBeat({
        id: makeStoryId('sb'),
        start,
        end: Math.min(start + 4, MAX_DURATION),
        text: 'Yeni kural: Bu kasabada...'
      });
      s.storyBeats.push(beat);
      s.storyBeats.sort((a, b) => a.start - b.start);
      this._changed('beats');
      this.render();
    });
    head.appendChild(addBtn);
    this.root.appendChild(head);

    if (s.storyBeats.length === 0) {
      this.root.appendChild(el('div', 'st-empty', 'Henüz kural yok. Altyazı görünmeyecek.'));
    }

    s.storyBeats.forEach((beat) => {
      const card = el('div', 'st-card');
      card.dataset.itemId = beat.id;

      const row = el('div', 'st-row');
      row.appendChild(
        field(
          'Başla (sn)',
          numberInput(beat.start, { min: 0, max: MAX_DURATION - 0.5, step: 0.5 }, (v) => {
            const fixed = normalizeBeat({ ...beat, start: v });
            beat.start = fixed.start;
            beat.end = Math.max(beat.end, beat.start + 0.5);
            s.storyBeats.sort((a, b) => a.start - b.start);
            this._changed('beats');
            this.render();
          })
        )
      );
      row.appendChild(
        field(
          'Bitir (sn)',
          numberInput(beat.end, { min: 0.5, max: MAX_DURATION, step: 0.5 }, (v) => {
            const fixed = normalizeBeat({ ...beat, end: v });
            beat.end = fixed.end;
            this._changed('beats');
            this.render();
          })
        )
      );

      const playBtn = el('button', 'mini-btn', '▶');
      playBtn.title = '3D sahnede bu saniyeden önizle';
      playBtn.addEventListener('click', () => this.onPreviewAt(beat.start));
      const delBtn = el('button', 'mini-btn st-del', '🗑️');
      delBtn.addEventListener('click', () => {
        s.storyBeats = s.storyBeats.filter((b) => b.id !== beat.id);
        this._changed('beats');
        this.render();
      });
      const actions = el('div', 'st-actions');
      actions.append(playBtn, delBtn);
      row.appendChild(actions);
      card.appendChild(row);

      const ta = document.createElement('textarea');
      ta.className = 'st-text';
      ta.rows = 2;
      ta.maxLength = 160;
      ta.value = beat.text;
      ta.placeholder = 'Örn: T-42 Dosyası: Bu kasabada kimse arkasına bakmaz.';
      ta.addEventListener('input', () => {
        beat.text = ta.value;
        this._changed('beats');
      });
      card.appendChild(ta);

      this.root.appendChild(card);
    });
  }

  // ---------------- Karakter Olaylari ----------------
  _charOptions(select, currentId) {
    const s = this.state;
    let found = false;
    s.characters.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c.id;
      const star = c.id === s.leadId ? '⭐ ' : '';
      const spy = c.role === 'evrengezer' ? '🕵️ ' : '';
      opt.textContent = `${star}${spy}${c.name}`;
      if (c.id === currentId) found = true;
      select.appendChild(opt);
    });
    if (!found) {
      const opt = document.createElement('option');
      opt.value = currentId;
      opt.textContent = '(silinmiş karakter)';
      select.appendChild(opt);
    }
    select.value = currentId;
  }

  _renderEvents() {
    const s = this.state;
    const head = el('div', 'st-head');
    head.appendChild(el('div', 'st-title', '🎬 Karakter Olayları'));
    const addBtn = el('button', 'cta-small', '+ Olay Ekle');
    addBtn.addEventListener('click', () => {
      if (s.charEvents.length >= MAX_EVENTS) {
        this.toast(`En fazla ${MAX_EVENTS} olay eklenebilir`);
        return;
      }
      s.charEvents.push(
        normalizeEvent({
          id: makeStoryId('ev'),
          charId: s.leadId,
          type: 'stop',
          time: Math.round(s.currentTime * 10) / 10,
          duration: 2
        })
      );
      s.charEvents.sort((a, b) => a.time - b.time);
      this._changed('events');
      this.render();
    });
    head.appendChild(addBtn);
    this.root.appendChild(head);

    this.root.appendChild(
      el(
        'div',
        'st-hint',
        'Karakter belirli saniyede durur, bakar, koşar, yaralı yürür, sürünür, uyur, ölür veya birini kovalar. Hız en fazla ×6. Uyku ve ölüm bitince karakter ayağa kalkar; kalıcı olması için ⏭ düğmesiyle süreyi sona kadar uzat.'
      )
    );

    // Toplu sablonlar (v1.0): tum karakterlere tek tikla, su anki saniyeden itibaren
    const bulkRow = el('div', 'st-row bulk-row');
    [
      ['❄️ Kasaba donar', 'freeze'],
      ['🏃 Panik', 'panic'],
      ['↩️ Arkasına dön', 'back'],
      ['👋 El sallasın', 'wave']
    ].forEach(([label, kind]) => {
      const b = el('button', 'tool-btn', label);
      b.addEventListener('click', () => this._bulkEvents(kind));
      bulkRow.appendChild(b);
    });
    this.root.appendChild(bulkRow);
    this.root.appendChild(
      el('div', 'st-hint', 'Toplu şablon, şu anki saniyeden başlayarak TÜM karakterlere olay ekler (Başrol dahil).')
    );

    if (s.charEvents.length === 0) {
      this.root.appendChild(el('div', 'st-empty', 'Henüz olay yok.'));
    }

    s.charEvents.forEach((ev) => {
      const card = el('div', 'st-card');
      card.dataset.itemId = ev.id;

      const row1 = el('div', 'st-row');
      const charSel = document.createElement('select');
      this._charOptions(charSel, ev.charId);
      charSel.addEventListener('change', () => {
        ev.charId = charSel.value;
        this._changed('events');
      });
      row1.appendChild(field('Karakter', charSel));

      const typeSel = document.createElement('select');
      EVENT_TYPES.forEach((t) => {
        const opt = document.createElement('option');
        opt.value = t;
        opt.textContent = EVENT_LABELS[t];
        typeSel.appendChild(opt);
      });
      typeSel.value = ev.type;
      typeSel.addEventListener('change', () => {
        ev.type = typeSel.value;
        if (DEFAULT_MULT[ev.type] !== undefined) ev.mult = DEFAULT_MULT[ev.type];
        if (ev.type === 'chase' && !ev.victimId) {
          const other = s.characters.find((c) => c.id !== ev.charId);
          ev.victimId = other ? other.id : null;
        }
        this._changed('events');
        this.render();
      });
      row1.appendChild(field('Olay', typeSel));
      card.appendChild(row1);

      const row2 = el('div', 'st-row');
      row2.appendChild(
        field(
          'Saniye',
          numberInput(ev.time, { min: 0, max: MAX_DURATION, step: 0.5 }, (v) => {
            ev.time = normalizeEvent({ ...ev, time: v }).time;
            s.charEvents.sort((a, b) => a.time - b.time);
            this._changed('events');
            this.render();
          })
        )
      );
      row2.appendChild(
        field(
          'Süre (sn)',
          numberInput(ev.duration, { min: 0.5, max: MAX_DURATION, step: 0.5 }, (v) => {
            ev.duration = normalizeEvent({ ...ev, duration: v }).duration;
            this._changed('events');
            this.render();
          })
        )
      );

      if (ev.type === 'lookAt') {
        const tSel = document.createElement('select');
        LOOK_TARGETS.forEach((t) => {
          const opt = document.createElement('option');
          opt.value = t;
          opt.textContent = LOOK_LABELS[t];
          tSel.appendChild(opt);
        });
        tSel.value = ev.target;
        tSel.addEventListener('change', () => {
          ev.target = tSel.value;
          this._changed('events');
        });
        row2.appendChild(field('Yön', tSel));
      } else if (DEFAULT_MULT[ev.type] !== undefined) {
        // Hizlan / Kos / Yarali yurue / Surun / Kovala: hiz carpani (en fazla x6)
        row2.appendChild(
          field(
            'Hız ×',
            numberInput(ev.mult, { min: 0.3, max: MAX_SPEED_MULT, step: 0.1 }, (v) => {
              ev.mult = normalizeEvent({ ...ev, mult: v }).mult;
              this._changed('events');
              this.render();
            })
          )
        );
      }

      const playBtn = el('button', 'mini-btn', '▶');
      playBtn.title = '3D sahnede bu saniyeden önizle';
      playBtn.addEventListener('click', () => this.onPreviewAt(Math.max(0, ev.time - 1)));
      const endBtn = el('button', 'mini-btn', '⏭');
      endBtn.title = 'Videonun sonuna kadar sürsün';
      endBtn.addEventListener('click', () => {
        ev.duration = normalizeEvent({ ...ev, duration: MAX_DURATION - ev.time }).duration;
        this._changed('events');
        this.render();
      });
      const delBtn = el('button', 'mini-btn st-del', '🗑️');
      delBtn.addEventListener('click', () => {
        s.charEvents = s.charEvents.filter((x) => x.id !== ev.id);
        this._changed('events');
        this.render();
      });
      const actions = el('div', 'st-actions');
      actions.append(playBtn, endBtn, delBtn);
      row2.appendChild(actions);
      card.appendChild(row2);

      // Kovalama: kimi kovalasin, bitince ne yapsin
      if (ev.type === 'chase') {
        const row3 = el('div', 'st-row');
        const victimSel = document.createElement('select');
        const none = document.createElement('option');
        none.value = '';
        none.textContent = '(hedef seç)';
        victimSel.appendChild(none);
        s.characters
          .filter((c) => c.id !== ev.charId)
          .forEach((c) => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = `${c.id === s.leadId ? '⭐ ' : ''}${c.name}`;
            victimSel.appendChild(opt);
          });
        victimSel.value = ev.victimId || '';
        victimSel.addEventListener('change', () => {
          ev.victimId = victimSel.value || null;
          this._changed('events');
        });
        row3.appendChild(field('Kimi kovalasın?', victimSel));

        const afterSel = document.createElement('select');
        [['stay', 'Yerinde kalsın'], ['resume', 'Yoluna dönsün']].forEach(([val, label]) => {
          const opt = document.createElement('option');
          opt.value = val;
          opt.textContent = label;
          afterSel.appendChild(opt);
        });
        afterSel.value = ev.after;
        afterSel.addEventListener('change', () => {
          ev.after = afterSel.value;
          this._changed('events');
        });
        row3.appendChild(field('Bitince', afterSel));
        card.appendChild(row3);
      }

      this.root.appendChild(card);
    });
  }

  _bulkEvents(kind) {
    const s = this.state;
    const t = Math.round(s.currentTime * 10) / 10;
    const make = (charId, type, extra = {}) =>
      normalizeEvent({ id: makeStoryId('ev'), charId, type, time: t, duration: 3, ...extra });
    const list = [];
    s.characters.forEach((c, i) => {
      if (kind === 'freeze') {
        list.push(make(c.id, 'stop', { duration: 4 }), make(c.id, 'lookAt', { duration: 4, target: 'camera' }));
      } else if (kind === 'panic') {
        list.push(make(c.id, 'run', { duration: 6, mult: 2 + (i % 3) }));
      } else if (kind === 'back') {
        list.push(make(c.id, 'lookAt', { duration: 3, target: 'back' }));
      } else if (kind === 'wave') {
        list.push(make(c.id, 'wave', { duration: 3 }));
      }
    });
    if (s.charEvents.length + list.length > MAX_EVENTS) {
      this.toast(`Olay sınırı (${MAX_EVENTS}) aşılır; önce bazı olayları sil`);
      return;
    }
    s.charEvents.push(...list);
    s.charEvents.sort((a, b) => a.time - b.time);
    this._changed('events');
    this.render();
    this.toast(`${s.characters.length} karaktere ${t}s'de olay eklendi`);
  }

  // ---------------- Atmosfer Temalari (saniyeye bagli) ----------------
  _renderThemes() {
    const s = this.state;
    const head = el('div', 'st-head');
    head.appendChild(el('div', 'st-title', '🌗 Atmosfer Temaları'));
    const addBtn = el('button', 'cta-small', '+ Tema Ekle');
    addBtn.addEventListener('click', () => {
      if (s.themeKeys.length >= MAX_THEME_KEYS) {
        this.toast(`En fazla ${MAX_THEME_KEYS} tema anahtarı eklenebilir`);
        return;
      }
      const t = Math.round(s.currentTime * 10) / 10;
      s.themeKeys.push(
        normalizeThemeKey({
          id: makeStoryId('th'),
          time: t,
          themeId: 'day',
          transition: s.themeKeys.some((k) => k.time < t) ? 'smooth' : 'cut'
        })
      );
      s.themeKeys.sort((a, b) => a.time - b.time);
      this._changed('themes');
      this.render();
    });
    head.appendChild(addBtn);
    this.root.appendChild(head);

    this.root.appendChild(
      el(
        'div',
        'st-hint',
        'Tema, seçtiğin saniyede devreye girer. Yumuşak geçiş 2 sn sürer. Hiç anahtar yoksa Gece Sisi geçerlidir. 3D ekranda tema düğmeleriyle de bu saniyeye tema ekleyebilirsin.'
      )
    );

    if (s.themeKeys.length === 0) {
      this.root.appendChild(el('div', 'st-empty', 'Tema anahtarı yok: baştan sona Gece Sisi.'));
    }

    s.themeKeys.forEach((key) => {
      const card = el('div', 'st-card');
      card.dataset.itemId = key.id;
      const row = el('div', 'st-row');

      row.appendChild(
        field(
          'Saniye',
          numberInput(key.time, { min: 0, max: MAX_DURATION, step: 0.5 }, (v) => {
            key.time = normalizeThemeKey({ ...key, time: v }).time;
            s.themeKeys.sort((a, b) => a.time - b.time);
            this._changed('themes');
            this.render();
          })
        )
      );

      const themeSel = document.createElement('select');
      THEME_IDS.forEach((id) => {
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = THEME_LABELS[id];
        themeSel.appendChild(opt);
      });
      themeSel.value = key.themeId;
      themeSel.addEventListener('change', () => {
        key.themeId = themeSel.value;
        this._changed('themes');
      });
      const trSel = document.createElement('select');
      [['smooth', 'Yumuşak'], ['cut', 'Kesme']].forEach(([val, label]) => {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = label;
        trSel.appendChild(opt);
      });
      trSel.value = key.transition;
      trSel.addEventListener('change', () => {
        key.transition = trSel.value;
        this._changed('themes');
      });
      row.appendChild(field('Geçiş', trSel));

      const playBtn = el('button', 'mini-btn', '▶');
      playBtn.title = '3D sahnede bu saniyeden önizle';
      playBtn.addEventListener('click', () => this.onPreviewAt(Math.max(0, key.time - 0.5)));
      const delBtn = el('button', 'mini-btn st-del', '🗑️');
      delBtn.addEventListener('click', () => {
        s.themeKeys = s.themeKeys.filter((k) => k.id !== key.id);
        this._changed('themes');
        this.render();
      });
      const actions = el('div', 'st-actions');
      actions.append(playBtn, delBtn);
      row.appendChild(actions);

      card.appendChild(row);
      card.appendChild(field('Tema', themeSel));
      this.root.appendChild(card);
    });
  }

  // ---------------- Ses (v0.8) ----------------
  _renderSound() {
    const s = this.state;
    const head = el('div', 'st-head');
    head.appendChild(el('div', 'st-title', '🔊 Ses'));
    const addBtn = el('button', 'cta-small', '+ Ses Olayı');
    addBtn.addEventListener('click', () => {
      if (s.soundCues.length >= MAX_CUES) {
        this.toast(`En fazla ${MAX_CUES} ses olayı eklenebilir`);
        return;
      }
      s.soundCues.push(
        normalizeCue({ id: makeStoryId('cu'), time: Math.round(s.currentTime * 10) / 10, type: 'sting', volume: 0.8 })
      );
      s.soundCues.sort((a, b) => a.time - b.time);
      this._changed('sound');
      this.render();
    });
    head.appendChild(addBtn);
    this.root.appendChild(head);

    this.root.appendChild(
      el(
        'div',
        'st-hint',
        'Ortam sesi temaya göre kendiliğinden gelir (rüzgâr, böcekler, kuşlar, uğultu). Adım, daktilo, kalp atışı (kovalamada), nefes (uyurken) ve ölüm darbesi sahneden üretilir. Aşağıdan ayrıca saniyeye ses olayı ekleyebilirsin. Ses videoya kaydedilir; çalması için bir kez dokunmak gerekir.'
      )
    );

    // Ses ayarlari
    const card = el('div', 'st-card');
    const onLabel = el('label', 'st-check');
    const onInput = document.createElement('input');
    onInput.type = 'checkbox';
    onInput.checked = s.options.audio.enabled;
    onInput.addEventListener('change', () => {
      s.options.audio.enabled = onInput.checked;
      this._changed('options');
    });
    onLabel.append(onInput, el('span', undefined, 'Ses açık'));
    card.appendChild(onLabel);

    [['master', 'Genel ses'], ['ambience', 'Ortam sesi'], ['sfx', 'Efekt sesi']].forEach(([key, label]) => {
      const row = el('div', 'ctl-row');
      const headRow = el('div', 'ctl-head');
      headRow.appendChild(el('span', 'ctl-label', label));
      const val = el('span', 'ctl-value', `%${Math.round(s.options.audio[key] * 100)}`);
      headRow.appendChild(val);
      const range = document.createElement('input');
      range.type = 'range';
      range.min = '0';
      range.max = '100';
      range.step = '5';
      range.value = String(Math.round(s.options.audio[key] * 100));
      range.addEventListener('input', () => {
        s.options.audio[key] = Number(range.value) / 100;
        val.textContent = `%${range.value}`;
        this._changed('options');
      });
      row.append(headRow, range);
      card.appendChild(row);
    });
    this.root.appendChild(card);

    if (s.soundCues.length === 0) {
      this.root.appendChild(el('div', 'st-empty', 'Henüz ses olayı yok.'));
    }

    s.soundCues.forEach((cue) => {
      const c = el('div', 'st-card');
      c.dataset.itemId = cue.id;
      const row = el('div', 'st-row');
      row.appendChild(
        field(
          'Saniye',
          numberInput(cue.time, { min: 0, max: MAX_DURATION, step: 0.5 }, (v) => {
            cue.time = normalizeCue({ ...cue, time: v }).time;
            s.soundCues.sort((a, b) => a.time - b.time);
            this._changed('sound');
            this.render();
          })
        )
      );
      const typeSel = document.createElement('select');
      CUE_TYPES.forEach((t) => {
        const opt = document.createElement('option');
        opt.value = t;
        opt.textContent = CUE_LABELS[t];
        typeSel.appendChild(opt);
      });
      typeSel.value = cue.type;
      typeSel.addEventListener('change', () => {
        cue.type = typeSel.value;
        this._changed('sound');
      });
      row.appendChild(field('Ses', typeSel));

      const playBtn = el('button', 'mini-btn', '🔈');
      playBtn.title = 'Sesi dinle';
      playBtn.addEventListener('click', () => this.onPreviewSound(cue.type, cue.volume));
      const delBtn = el('button', 'mini-btn st-del', '🗑️');
      delBtn.addEventListener('click', () => {
        s.soundCues = s.soundCues.filter((x) => x.id !== cue.id);
        this._changed('sound');
        this.render();
      });
      const actions = el('div', 'st-actions');
      actions.append(playBtn, delBtn);
      row.appendChild(actions);
      c.appendChild(row);

      const vrow = el('div', 'ctl-row');
      const vhead = el('div', 'ctl-head');
      vhead.appendChild(el('span', 'ctl-label', 'Seviye'));
      const vval = el('span', 'ctl-value', `%${Math.round(cue.volume * 100)}`);
      vhead.appendChild(vval);
      const vr = document.createElement('input');
      vr.type = 'range';
      vr.min = '10';
      vr.max = '100';
      vr.step = '5';
      vr.value = String(Math.round(cue.volume * 100));
      vr.addEventListener('input', () => {
        cue.volume = Number(vr.value) / 100;
        vval.textContent = `%${vr.value}`;
        this._changed('sound');
      });
      vrow.append(vhead, vr);
      c.appendChild(vrow);

      this.root.appendChild(c);
    });
  }

  // ---------------- Ayarlar ----------------
  _renderOptions() {
    const s = this.state;
    const head = el('div', 'st-head');
    head.appendChild(el('div', 'st-title', '⚙️ Ayarlar'));
    this.root.appendChild(head);

    const card = el('div', 'st-card');

    const revLabel = el('label', 'st-check');
    const revInput = document.createElement('input');
    revInput.type = 'checkbox';
    revInput.checked = Boolean(s.options.reverseWalkers);
    revInput.addEventListener('change', () => {
      s.options.reverseWalkers = revInput.checked;
      this._changed('options');
    });
    revLabel.append(revInput, el('span', undefined, 'Bazı kasabalılar ters yönde yürüsün'));
    card.appendChild(revLabel);
    card.appendChild(el('div', 'st-hint', 'Kapalıyken herkes aynı yöne yürür (varsayılan).'));

    const resSel = document.createElement('select');
    Object.entries(RECORD_RESOLUTIONS).forEach(([key, r]) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = key === '720' ? `${r.label} (hızlı, önerilen)` : `${r.label} (yüksek kalite)`;
      resSel.appendChild(opt);
    });
    resSel.value = s.options.recordRes;
    resSel.addEventListener('change', () => {
      s.options.recordRes = resSel.value;
      this._changed('options');
    });
    card.appendChild(field('Kayıt çözünürlüğü (9:16)', resSel));

    this.root.appendChild(card);
  }
}
