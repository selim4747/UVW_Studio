import * as THREE from 'three';
import './style.css';
import './characters.css';
import './story.css';
import './themes.css';
import './world.css';
import './timeline.css';
import {
  CAM_LABELS,
  createDemoKeyframes,
  createDemoTown,
  createInitialState,
  makeStoryId,
  saveState
} from './state.js';
import { MapEditor2D } from './mapEditor2D.js';
import { WorldBuilder3D } from './worldBuilder3D.js';
import { TownSimulation } from './simulation.js';
import { CameraDirector } from './cameraDirector.js';
import { VideoRecorder } from './recorder.js';
import { CharacterWorkshop } from './characterWorkshop.js';
import { StoryEditor } from './storyEditor.js';
import { SceneAudio } from './audioEngine.js';
import { Weather } from './weather.js';
import { applyCameraFx, drawCards, drawCinemaBase, drawCinemaFx, fxLevel } from './cinema.js';
import { BUILDING_TYPES, PROP_TYPES } from './worldCatalog.js';
import { drawCaptions } from './captionOverlay.js';
import {
  THEME_IDS,
  THEME_LABELS,
  THEME_SHORT,
  createThemeState,
  evaluateTheme
} from './themes.js';

const state = createInitialState();

// DOM Elemanlari
const tab2d = document.getElementById('tab-2d');
const tabChars = document.getElementById('tab-chars');
const tabStory = document.getElementById('tab-story');
const tab3d = document.getElementById('tab-3d');
const view2d = document.getElementById('view-2d');
const viewChars = document.getElementById('view-chars');
const viewStory = document.getElementById('view-story');
const view3d = document.getElementById('view-3d');
const btnRatio = document.getElementById('btn-ratio');
const frameOverlay = document.getElementById('frame-916-overlay');
const frameBox = document.querySelector('.frame-box');
const captionBox = document.getElementById('caption-box');
const captionCanvas = document.getElementById('canvas-caption');
const captionCtx = captionCanvas.getContext('2d');
const toastEl = document.getElementById('toast');

const hint2d = document.getElementById('hint-2d');
const mapStats = document.getElementById('map-stats');
const bldgControls = document.getElementById('building-controls');
const bldgHeightSlider = document.getElementById('bldg-height');
const bldgHeightVal = document.getElementById('bldg-height-val');
const bldgTypeControls = document.getElementById('building-type-controls');
const propControls = document.getElementById('prop-controls');
const routeControls = document.getElementById('route-controls');
const routeChipsEl = document.getElementById('route-chips');
const kfTargetSel = document.getElementById('kf-target');

const btnPlay = document.getElementById('btn-play');
const btnRewind = document.getElementById('btn-rewind');
const timeDisplay = document.getElementById('time-display');
const timelineSlider = document.getElementById('timeline-slider');
const kfMarkers = document.getElementById('keyframe-markers');
const kfList = document.getElementById('kf-list');
const btnAddKf = document.getElementById('btn-add-kf');
const btnTransToggle = document.getElementById('btn-trans-toggle');
const chkUseKf = document.getElementById('chk-use-kf');
const btnCleanMode = document.getElementById('btn-clean-mode');
const btnExitClean = document.getElementById('btn-exit-clean');
const btnRecord = document.getElementById('btn-record');
const btnAudio = document.getElementById('btn-audio');
const recBadge = document.getElementById('rec-badge');
const recTimer = document.getElementById('rec-timer');

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

// 3D Kurulum
const canvas3d = document.getElementById('canvas-3d');
const renderer = new THREE.WebGLRenderer({
  canvas: canvas3d,
  antialias: true,
  preserveDrawingBuffer: true
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, 1, 0.2, 250);
const worldBuilder = new WorldBuilder3D(scene);
const weather = new Weather(scene); // v1.0: yagmur / kar / kul
const simulation = new TownSimulation(scene);
const director = new CameraDirector(camera, canvas3d);
const recorder = new VideoRecorder(canvas3d, showToast);
recorder.setOnStop(() => {
  state.isPlaying = false;
  btnPlay.textContent = '▶';
  btnRecord.classList.remove('recording');
  btnRecord.textContent = '⏺ Kaydet';
  recBadge.style.display = 'none';
});

// 9:16 cerceve kutusu (piksel). Kesikli cerceve, altyazi onizlemesi ve kayit kirpmasi AYNI kutuyu kullanir.
let frameRectCss = { w: 0, h: 0 };

function computeFrameRect(W, H) {
  let bh = H * 0.92;
  let bw = (bh * 9) / 16;
  if (bw > W * 0.96) {
    bw = W * 0.96;
    bh = (bw * 16) / 9;
  }
  return { w: bw, h: bh };
}

recorder.setResolution(state.options.recordRes);
recorder.setCropProvider(() => {
  const W = canvas3d.clientWidth || 1;
  const H = canvas3d.clientHeight || 1;
  const r = computeFrameRect(W, H);
  return { x: (W - r.w) / 2 / W, y: (H - r.h) / 2 / H, w: r.w / W, h: r.h / H };
});
// v1.0: tek katman: sinema (gren/vinyet/CCTV) -> altyazi -> efektler (flas/glitch) -> baslik kartlari.
// Hem canli onizleme hem kayit karesi ayni fonksiyonu kullanir.
function drawOverlay(ctx, w, h, t) {
  drawCinemaBase(ctx, w, h, t, state);
  drawCaptions(ctx, w, h, t, state.storyBeats);
  drawCinemaFx(ctx, w, h, t, state);
  drawCards(ctx, w, h, t, state);
}
recorder.setOverlayDrawer((ctx, w, h) => drawOverlay(ctx, w, h, state.currentTime));

// v0.4: Atmosfer temasi (saniyeye bagli anahtar kareler)
const themeState = createThemeState();
const themeModesEl = document.getElementById('theme-modes');
let appliedFilter = '';
let lastActiveTheme = '';
recorder.setFilterProvider(() => appliedFilter);

// v0.8: Ses motoru (Web Audio). Ilk dokunusta acilir; kayit akisina karisir.
const audio = new SceneAudio();
recorder.setAudioProvider(() => audio.getStream());
document.addEventListener('pointerdown', () => audio.unlock(), { capture: true });

function syncAudioButton() {
  btnAudio.textContent = state.options.audio.enabled ? '🔊' : '🔇';
}
btnAudio.addEventListener('click', () => {
  state.options.audio.enabled = !state.options.audio.enabled;
  syncAudioButton();
  saveState(state);
  showToast(state.options.audio.enabled ? 'Ses açık' : 'Ses kapalı (kayıtta da sessiz olur)');
});
syncAudioButton();

THEME_IDS.forEach((id) => {
  const btn = document.createElement('button');
  btn.className = 'theme-btn';
  btn.dataset.theme = id;
  btn.textContent = THEME_SHORT[id];
  btn.addEventListener('click', () => addThemeKey(id));
  themeModesEl.appendChild(btn);
});

function addThemeKey(themeId) {
  const t = Number(state.currentTime.toFixed(1));
  const idx = state.themeKeys.findIndex((k) => Math.abs(k.time - t) < 0.25);
  if (idx !== -1) {
    state.themeKeys[idx] = { ...state.themeKeys[idx], themeId };
  } else {
    const hasEarlier = state.themeKeys.some((k) => k.time < t - 0.25);
    state.themeKeys.push({
      id: makeStoryId('th'),
      time: t,
      themeId,
      transition: hasEarlier ? 'smooth' : 'cut'
    });
  }
  state.themeKeys.sort((a, b) => a.time - b.time);
  saveState(state);
  showToast(`${t}s için "${THEME_LABELS[themeId]}" teması kilitlendi`);
}

function applyTheme() {
  evaluateTheme(state.themeKeys, state.currentTime, themeState);
  worldBuilder.applyTheme(themeState, state.currentTime, {
    flicker: state.cinema.lampFlicker,
    lightning: fxLevel(state.fxCues, state.currentTime, 'lightning')
  });

  // Monokrom tema: grayscale + kontrast (canli onizleme CSS ile, kayit Composite canvas filtresiyle)
  const g = themeState.gray;
  const c = themeState.contrast;
  const f = g > 0.01 || Math.abs(c - 1) > 0.01
    ? `grayscale(${g.toFixed(3)}) contrast(${c.toFixed(3)})`
    : '';
  if (f !== appliedFilter) {
    appliedFilter = f;
    canvas3d.style.filter = f;
  }

  if (themeState.activeId !== lastActiveTheme) {
    lastActiveTheme = themeState.activeId;
    themeModesEl.querySelectorAll('.theme-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.theme === lastActiveTheme);
    });
  }
}

let worldDirty = true;
let charsDirty = true;

function syncWorld3D() {
  worldBuilder.rebuild(state.mapData);
  simulation.rebuildPath(state.mapData);
  worldDirty = false;
}

function syncCharacters3D() {
  simulation.setCharacters(state.characters, state.leadId, state.options, state.charControls);
  simulation.setEvents(state.charEvents, state.duration);
  charsDirty = false;
  renderKfTargetOptions();
  renderKeyframesUI();
}

function updateStats() {
  const r = state.mapData.roadPoints.length;
  const b = state.mapData.buildings.length;
  const p = (state.mapData.props || []).length;
  mapStats.textContent = `Yol: ${r} nokta • Bina: ${b} • Obje: ${p}`;
}

// 2D Harita Editoru
const editor2D = new MapEditor2D(document.getElementById('canvas-2d'), state, (reason) => {
  worldDirty = true;
  charsDirty = true; // v0.6: rota noktalari da degismis olabilir
  updateStats();
  saveState(state);
  if (reason) showToast(reason);
});
updateStats();

// Karakter Atolyesi
const workshop = new CharacterWorkshop(state, {
  onChange: () => {
    charsDirty = true;
    saveState(state);
  },
  showToast,
  // v0.6: secili karakter icin 2D haritada Rota aracini ac
  onDrawRoute: (charId) => {
    state.routeCharId = charId;
    switchTab('2d');
    selectTool('route');
    const name = (state.characters.find((c) => c.id === charId) || {}).name || 'karakter';
    showToast(`${name} için rota çiz: haritaya dokun (en az 2 nokta)`);
  }
});

// Hikaye Sekmesi (kasaba kurallari, karakter olaylari, ayarlar)
const story = new StoryEditor(state, {
  onChange: (kind) => {
    if (kind === 'options') {
      recorder.setResolution(state.options.recordRes);
      syncAudioButton();
    }
    if (kind === 'events' || kind === 'options') charsDirty = true; // 3D'ye gecince yeniden kurulur
    if (kind === 'camera') renderKeyframesUI(); // zaman cizelgesinde kamera anahtari tasindi
    saveState(state);
  },
  showToast,
  onPreviewSound: (type, volume) => audio.preview(type, volume),
  // Proje / sablon yuklenince her sey taze durumdan yeniden kurulur
  onProjectChanged: () => {
    worldDirty = true;
    charsDirty = true;
    recorder.setResolution(state.options.recordRes);
    syncAudioButton();
    editor2D.render();
    updateStats();
    renderKeyframesUI();
    updateTimeUI();
    saveState(state);
  },
  onPreviewAt: (t) => {
    state.currentTime = Math.max(0, Math.min(state.duration, t));
    state.useKeyframes = true;
    chkUseKf.checked = true;
    updateTimeUI();
    switchTab('3d');
  }
});

// 2D Arac Butonlari
const toolHints = {
  road: 'Yol noktası eklemek için haritaya dokun.',
  building: 'Bina çizmek için parmağını sürükle (veya tek dokun). Tipi aşağıdan seç.',
  prop: 'Obje yerleştirmek için haritaya dokun (yola doğru döner).',
  route: 'Seçili karakterin kendi rotası: haritaya dokunarak nokta ekle.',
  erase: 'Silmek istediğin objeye, binaya veya yol noktasına dokun.'
};

// v0.5: bina tipi ve sokak objesi seciciler
state.buildingType = 'apartment';
state.propType = 'tree';

function buildChips(containerId, list, key) {
  const box = document.getElementById(containerId);
  list.forEach((item) => {
    const chip = document.createElement('button');
    chip.className = 'type-chip';
    chip.dataset.id = item.id;
    chip.textContent = `${item.icon} ${item.label}`;
    chip.addEventListener('click', () => {
      state[key] = item.id;
      box.querySelectorAll('.type-chip').forEach((c) => c.classList.toggle('active', c.dataset.id === item.id));
    });
    box.appendChild(chip);
  });
  box.querySelector(`.type-chip[data-id="${state[key]}"]`).classList.add('active');
}
buildChips('building-type-chips', BUILDING_TYPES, 'buildingType');
buildChips('prop-type-chips', PROP_TYPES, 'propType');

// v0.6: Rota aracinda hangi karakterin rotasi cizilecek (chip'ler)
function renderRouteChips() {
  routeChipsEl.replaceChildren();
  if (!state.characters.some((c) => c.id === state.routeCharId)) {
    state.routeCharId = state.leadId;
  }
  state.characters.forEach((c) => {
    const chip = document.createElement('button');
    chip.className = 'type-chip';
    const ctl = state.charControls[c.id];
    const hasRoute = ctl && ctl.route.length >= 2;
    chip.textContent = `${c.id === state.leadId ? '⭐ ' : ''}${c.name}${hasRoute ? ' ✔' : ''}`;
    chip.classList.toggle('active', c.id === state.routeCharId);
    chip.addEventListener('click', () => {
      state.routeCharId = c.id;
      renderRouteChips();
      editor2D.render();
    });
    routeChipsEl.appendChild(chip);
  });
}

function selectTool(tool) {
  document.querySelectorAll('.tool-btn[data-tool]').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === tool);
  });
  editor2D.setTool(tool);
  hint2d.textContent = toolHints[tool];
  bldgControls.style.display = tool === 'building' ? 'flex' : 'none';
  bldgTypeControls.style.display = tool === 'building' ? 'flex' : 'none';
  propControls.style.display = tool === 'prop' ? 'flex' : 'none';
  routeControls.style.display = tool === 'route' ? 'flex' : 'none';
  if (tool === 'route') renderRouteChips();
}

document.querySelectorAll('.tool-btn[data-tool]').forEach((btn) => {
  btn.addEventListener('click', () => selectTool(btn.dataset.tool));
});

document.getElementById('btn-route-clear').addEventListener('click', () => {
  const ctl = state.charControls[state.routeCharId];
  if (ctl) ctl.route = [];
  charsDirty = true;
  saveState(state);
  renderRouteChips();
  editor2D.render();
  showToast('Rota silindi: karakter ortak yola döndü');
});

// Alt panel (chip satirlari) uzayip kisalinca harita tuvali yeniden olculsun
new ResizeObserver(() => editor2D.resize()).observe(document.getElementById('canvas-2d'));

bldgHeightSlider.addEventListener('input', () => {
  state.buildingHeight = Number(bldgHeightSlider.value);
  bldgHeightVal.textContent = `${state.buildingHeight}m`;
});

document.getElementById('btn-demo').addEventListener('click', () => {
  state.mapData = createDemoTown();
  state.keyframes = createDemoKeyframes();
  worldDirty = true;
  editor2D.render();
  updateStats();
  renderKeyframesUI();
  saveState(state);
  showToast('Örnek kasaba (T-01) yüklendi');
});

document.getElementById('btn-clear').addEventListener('click', () => {
  state.mapData = { streetWidth: 5.5, roadPoints: [], buildings: [], props: [] };
  worldDirty = true;
  editor2D.render();
  updateStats();
  saveState(state);
  showToast('Harita temizlendi');
});

// Sekme Gecisleri
const tabMap = {
  '2d': [tab2d, view2d],
  chars: [tabChars, viewChars],
  story: [tabStory, viewStory],
  '3d': [tab3d, view3d]
};

function finishRecording() {
  if (recorder.isRecording) recorder.stop();
  state.isPlaying = false;
  btnPlay.textContent = '▶';
  btnRecord.classList.remove('recording');
  btnRecord.textContent = '⏺ Kaydet';
  recBadge.style.display = 'none';
}

function switchTab(mode) {
  Object.entries(tabMap).forEach(([key, [tabBtn, viewEl]]) => {
    tabBtn.classList.toggle('active', key === mode);
    viewEl.classList.toggle('active', key === mode);
  });

  if (mode !== '3d') {
    if (recorder.isRecording) finishRecording();
    state.isPlaying = false;
    btnPlay.textContent = '▶';
  }

  if (mode === 'chars') workshop.show();
  else workshop.hide();

  if (mode === 'story') story.show();
  else story.hide();

  audio.setActive(mode === '3d');

  if (mode === '2d') {
    requestAnimationFrame(() => editor2D.resize());
  } else if (mode === '3d') {
    if (worldDirty) syncWorld3D();
    if (charsDirty) syncCharacters3D();
    requestAnimationFrame(() => resize3D());
  }
}

tab2d.addEventListener('click', () => switchTab('2d'));
tabChars.addEventListener('click', () => switchTab('chars'));
tabStory.addEventListener('click', () => switchTab('story'));
tab3d.addEventListener('click', () => switchTab('3d'));
document.getElementById('btn-go-3d').addEventListener('click', () => switchTab('3d'));

// 9:16 Cerceve
btnRatio.addEventListener('click', () => {
  state.show916 = !state.show916;
  btnRatio.classList.toggle('active', state.show916);
  frameOverlay.classList.toggle('active', state.show916);
});

// 3D Boyutlandirma
function resize3D() {
  const wrap = document.getElementById('stage-3d-wrapper');
  const w = wrap.clientWidth;
  const h = wrap.clientHeight;
  if (w === 0 || h === 0) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  layoutFrame(w, h);
}

// 9:16 cerceve + altyazi kutusunu piksel olarak yerlestirir; altyazi tuvalini keskin cizim icin boyutlar.
function layoutFrame(w, h) {
  const r = computeFrameRect(w, h);
  frameRectCss = r;
  const cssW = `${Math.round(r.w)}px`;
  const cssH = `${Math.round(r.h)}px`;
  [frameBox, captionBox].forEach((box) => {
    box.style.width = cssW;
    box.style.height = cssH;
    box.style.maxWidth = 'none';
  });
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = Math.max(1, Math.round(r.w * dpr));
  const ch = Math.max(1, Math.round(r.h * dpr));
  if (captionCanvas.width !== cw) captionCanvas.width = cw;
  if (captionCanvas.height !== ch) captionCanvas.height = ch;
}

function drawCaptionPreview() {
  const cw = captionCanvas.width;
  const ch = captionCanvas.height;
  if (!cw || !ch) return;
  captionCtx.clearRect(0, 0, cw, ch);
  drawOverlay(captionCtx, cw, ch, state.currentTime);
}

window.addEventListener('resize', () => {
  editor2D.resize();
  workshop.resize();
  resize3D();
});

// Oynatma & Zaman Cizelgesi
function updateTimeUI() {
  timeDisplay.textContent = `${state.currentTime.toFixed(1).padStart(4, '0')}s / ${state.duration.toFixed(1)}s`;
  timelineSlider.value = String(state.currentTime);
}

btnPlay.addEventListener('click', () => {
  state.isPlaying = !state.isPlaying;
  btnPlay.textContent = state.isPlaying ? '⏸' : '▶';
});

btnRewind.addEventListener('click', () => {
  state.currentTime = 0;
  updateTimeUI();
});

timelineSlider.addEventListener('input', () => {
  state.currentTime = Number(timelineSlider.value);
  updateTimeUI();
});

// Kamera Modlari
function highlightCamButton(mode) {
  document.querySelectorAll('.cam-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.cam === mode);
  });
}

document.querySelectorAll('.cam-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.cam;
    state.cameraMode = mode;
    // Kullanici elle kamera sectiyse canli onizlemek icin keyframe kilidini gecici kapat
    if (state.useKeyframes) {
      state.useKeyframes = false;
      chkUseKf.checked = false;
    }
    highlightCamButton(mode);
    if (mode === 'free') {
      showToast('Serbest mod: Sürükle/yakınlaştır, beğendiğin açıyı keyframe ekle!');
    }
  });
});

chkUseKf.addEventListener('change', () => {
  state.useKeyframes = chkUseKf.checked;
});

btnTransToggle.addEventListener('click', () => {
  state.transitionType = state.transitionType === 'cut' ? 'smooth' : 'cut';
  btnTransToggle.textContent = state.transitionType === 'cut' ? 'Geçiş: Kesme' : 'Geçiş: Yumuşak';
});

// Keyframe Yonetimi
function renderKeyframesUI() {
  state.keyframes.sort((a, b) => a.time - b.time);
  kfMarkers.innerHTML = '';
  kfList.innerHTML = '';

  state.keyframes.forEach((kf) => {
    // Timeline uzerindeki elmas isaret
    const dot = document.createElement('div');
    dot.className = 'kf-dot';
    dot.style.left = `${(kf.time / state.duration) * 100}%`;
    kfMarkers.appendChild(dot);

    // Alt chip
    const chip = document.createElement('div');
    chip.className = 'kf-chip';
    const trIcon = kf.transition === 'smooth' ? '〰️' : '⚡';
    const target = kf.targetId ? state.characters.find((c) => c.id === kf.targetId) : null;
    const targetText = target ? ` 🎯${target.name}` : '';
    chip.innerHTML = '';
    const label = document.createElement('span');
    label.textContent = `${kf.time.toFixed(1)}s • ${CAM_LABELS[kf.mode] || kf.mode} ${trIcon}${targetText}`;
    chip.appendChild(label);

    chip.addEventListener('click', () => {
      state.currentTime = kf.time;
      state.useKeyframes = true;
      chkUseKf.checked = true;
      updateTimeUI();
    });

    const delBtn = document.createElement('button');
    delBtn.textContent = '×';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.keyframes = state.keyframes.filter((x) => x.id !== kf.id);
      renderKeyframesUI();
      saveState(state);
    });

    chip.appendChild(delBtn);
    kfList.appendChild(chip);
  });
}

// v0.6: kamera hedefi (acilari baska bir karaktere devretme)
let lastActiveKfId = null;

function renderKfTargetOptions() {
  const prev = state.camTargetId || '';
  kfTargetSel.replaceChildren();
  const lead = document.createElement('option');
  lead.value = '';
  lead.textContent = '⭐ Kamera hedefi: Başrol';
  kfTargetSel.appendChild(lead);
  state.characters
    .filter((c) => c.id !== state.leadId)
    .forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = `🎯 ${c.name}`;
      kfTargetSel.appendChild(opt);
    });
  const keep = [...kfTargetSel.options].some((o) => o.value === prev) ? prev : '';
  kfTargetSel.value = keep;
  state.camTargetId = keep || null;
}

kfTargetSel.addEventListener('change', () => {
  state.camTargetId = kfTargetSel.value || null;
  upsertKeyframe();
  const target = state.characters.find((c) => c.id === state.camTargetId);
  showToast(
    `${Number(state.currentTime.toFixed(1))}s'den itibaren kamera ${target ? target.name : 'Başrol'} hedefinde`
  );
});

function upsertKeyframe() {
  const t = Number(state.currentTime.toFixed(1));
  const existingIdx = state.keyframes.findIndex((k) => Math.abs(k.time - t) < 0.25);

  let customPos = null;
  let customTarget = null;
  if (state.cameraMode === 'free') {
    const cap = director.captureCurrentCustom();
    customPos = cap.customPos;
    customTarget = cap.customTarget;
  }

  const newKf = {
    id: 'kf_' + Date.now(),
    time: t,
    mode: state.cameraMode,
    transition: state.transitionType,
    customPos,
    customTarget,
    targetId: kfTargetSel.value || null
  };

  if (existingIdx !== -1) {
    state.keyframes[existingIdx] = newKf;
  } else {
    state.keyframes.push(newKf);
  }

  state.useKeyframes = true;
  chkUseKf.checked = true;
  lastActiveKfId = null; // secici yeniden eslensin
  renderKeyframesUI();
  saveState(state);
  return t;
}

btnAddKf.addEventListener('click', () => {
  const t = upsertKeyframe();
  showToast(`${t}s için "${CAM_LABELS[state.cameraMode]}" açısı kilitlendi`);
});

// Temiz Ekran Kaydi Modu
btnCleanMode.addEventListener('click', () => {
  document.body.classList.add('clean-mode');
  btnExitClean.style.display = 'block';
  state.useKeyframes = true;
  chkUseKf.checked = true;
  state.currentTime = 0;
  state.isPlaying = true;
  btnPlay.textContent = '⏸';
  requestAnimationFrame(() => resize3D());
});

btnExitClean.addEventListener('click', () => {
  document.body.classList.remove('clean-mode');
  btnExitClean.style.display = 'none';
  requestAnimationFrame(() => resize3D());
});

// Dahili Video Kaydi
let recStartTime = 0;
btnRecord.addEventListener('click', () => {
  if (!recorder.isRecording) {
    state.useKeyframes = true;
    chkUseKf.checked = true;
    state.currentTime = 0;
    state.isPlaying = true;
    btnPlay.textContent = '⏸';

    recorder.setResolution(state.options.recordRes);
    audio.unlock(); // ses akisi kayda eklenebilsin
    if (recorder.start()) {
      recStartTime = performance.now();
      btnRecord.classList.add('recording');
      btnRecord.textContent = '⏹ Durdur';
      recBadge.style.display = 'block';
      showToast(`Kayıt başladı (${state.options.recordRes === '1080' ? '1080×1920' : '720×1280'}). Durdurmak için tekrar bas.`);
    }
  } else {
    finishRecording();
  }
});

// Uygulama arka plana alindiginda render dongusu durabilir; kaydi acik birakma.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && recorder.isRecording) finishRecording();
});

// Ana Dongu
renderKeyframesUI();
syncWorld3D();
syncCharacters3D();
updateTimeUI();

let lastFrame = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;

  // Karakter atolyesi onizlemesi (sadece sekme aciksa cizer)
  if (viewChars.classList.contains('active')) {
    workshop.tick(dt);
    return;
  }

  if (!view3d.classList.contains('active')) return;

  if (state.isPlaying) {
    state.currentTime += dt;
    if (state.currentTime >= state.duration) {
      state.currentTime = 0;
      if (recorder.isRecording) finishRecording();
    }
    updateTimeUI();
  }

  if (recorder.isRecording) {
    const sec = Math.floor((now - recStartTime) / 1000);
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    recTimer.textContent = `${mm}:${ss}`;
  }

  const leadPose = simulation.evaluateAt(state.currentTime, camera.position);
  const { activeMode, activeKfId } = director.update(state, leadPose, (id) => simulation.getPose(id));
  if (state.useKeyframes) {
    highlightCamButton(activeMode);
  }
  // Aktif keyframe degisince kamera hedefi secicisini onunla esle
  if (activeKfId !== lastActiveKfId) {
    lastActiveKfId = activeKfId;
    const kf = state.keyframes.find((k) => k.id === activeKfId);
    const wanted = kf && kf.targetId ? kf.targetId : '';
    if ([...kfTargetSel.options].some((o) => o.value === wanted)) kfTargetSel.value = wanted;
  }

  applyTheme();
  audio.update({
    t: state.currentTime,
    playing: state.isPlaying,
    actors: simulation.actors,
    camera,
    themeState,
    beats: state.storyBeats,
    events: state.charEvents,
    cues: state.soundCues,
    fxCues: state.fxCues,
    audioOpts: state.options.audio
  });
  // Kamera sarsintisi / yakinlasma darbesi: sadece bu kare icin uygulanir, sonra geri alinir
  worldBuilder.sky.follow(camera.position);
  weather.update(camera, state.currentTime, state.weather, canvas3d.height);
  const restoreCamera = applyCameraFx(camera, state.currentTime, state);
  renderer.render(scene, camera);
  restoreCamera();
  drawCaptionPreview();
  if (recorder.isRecording) recorder.captureFrame(); // render'dan hemen sonra: WebGL + altyazi birlesik kare
}

requestAnimationFrame(animate);
