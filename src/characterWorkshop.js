import * as THREE from 'three';
import {
  ACCESSORY_LABELS,
  ARCHETYPES,
  ARCHETYPE_IDS,
  MAX_CHARACTERS,
  OUTFIT_LABELS,
  buildCharacterMesh,
  cloneCharacter,
  createCharacter,
  disposeCharacterMesh,
  generateAppearanceVariation,
  poseWalker,
  randomizeBodyTemplate,
  resetPose
} from './characterFactory.js';

const $ = (id) => document.getElementById(id);

const HAIR_LABELS = { short: 'Kısa', tall: 'Dik', bob: 'Küt', bald: 'Kel' };

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// "Karakterler" sekmesi: canli 3D onizleme + iki katmanli varyasyon atolyesi.
//  - draft  : calisma karakteri (havuzda degil). Fizik zari ve varyasyonlar bunun uzerinden.
//  - havuz  : state.characters (simulasyonda yuruyen kasabalilar)
export class CharacterWorkshop {
  constructor(state, { onChange, showToast }) {
    this.state = state;
    this.onChange = onChange;
    this.toast = showToast;

    this.draft = createCharacter({ name: 'Çalışma Karakteri', role: 'townsperson' });
    this.locked = false;
    this.selectedId = null; // null => onizlemede calisma karakteri
    this.mode = 'spin'; // 'spin' | 'walk'
    this.active = false;
    this.archetypeChoice = 'random'; // v0.5: 'random' | adult | child | elder | tall | stocky

    this.mesh = null;
    this.meshDirty = true;
    this.walkT = 0;

    this._initScene();
    this._bind();
    this.renderUI();
  }

  // ---------- Onizleme Sahnesi ----------
  _initScene() {
    this.canvas = $('canvas-preview');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(0x0d121a, 1);
    this.renderer.shadowMap.enabled = true;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
    this.camera.position.set(0, 1.45, 5.4);
    this.camera.lookAt(0, 1.05, 0);

    this.scene.add(new THREE.HemisphereLight(0xcbd5e1, 0x1e293b, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(2.5, 4, 3);
    key.castShadow = true;
    this.scene.add(key);

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(1.3, 40),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  resize() {
    const wrap = this.canvas.parentElement;
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  show() {
    this.active = true;
    this.meshDirty = true;
    this.renderUI();
    requestAnimationFrame(() => this.resize());
  }

  hide() {
    this.active = false;
  }

  // Ana donguden her karede cagrilir (sadece sekme aciksa calisir).
  tick(dt) {
    if (!this.active) return;

    if (this.meshDirty) this._rebuildMesh();

    if (this.mesh) {
      if (this.mode === 'spin') {
        this.mesh.rotation.y += dt * 0.9;
        this.mesh.position.y = 0;
      } else {
        this.walkT += dt;
        const speed = this.mesh.userData.body.walkSpeed;
        const bob = poseWalker(this.mesh, this.walkT * speed * 3.8);
        this.mesh.position.y = bob;
        this.mesh.rotation.y = 0.5;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  _rebuildMesh() {
    if (this.mesh) {
      this.scene.remove(this.mesh);
      disposeCharacterMesh(this.mesh);
      this.mesh = null;
    }
    const c = this.current();
    this.mesh = buildCharacterMesh(c);
    if (this.mode === 'spin') resetPose(this.mesh);
    this.scene.add(this.mesh);
    this.meshDirty = false;
  }

  // ---------- Yardimcilar ----------
  current() {
    if (this.selectedId) {
      const found = this.state.characters.find((c) => c.id === this.selectedId);
      if (found) return found;
      this.selectedId = null;
    }
    return this.draft;
  }

  selected() {
    return this.selectedId ? this.state.characters.find((c) => c.id === this.selectedId) || null : null;
  }

  nextName() {
    let n = this.state.characters.filter((c) => c.role !== 'evrengezer').length + 1;
    const names = new Set(this.state.characters.map((c) => c.name));
    while (names.has(`Kasabalı #${n}`)) n++;
    return `Kasabalı #${n}`;
  }

  poolFull() {
    return this.state.characters.length >= MAX_CHARACTERS;
  }

  changed() {
    this.onChange();
    this.renderUI();
  }

  // ---------- Olaylar ----------
  _bind() {
    // v0.5: karakter tipi secici (secince secilen tipte yeni fizik uretilir)
    const chipBox = $('archetype-chips');
    [['random', '🎲 Rastgele'], ...ARCHETYPE_IDS.map((id) => [id, ARCHETYPES[id].label])].forEach(([id, label]) => {
      const chip = el('button', 'type-chip', label);
      chip.dataset.type = id;
      chip.addEventListener('click', () => {
        this.archetypeChoice = id;
        this.draft = randomizeBodyTemplate(this.draft, Math.random, id);
        this.locked = false;
        this.selectedId = null;
        this.meshDirty = true;
        this.renderUI();
        this.toast(id === 'random' ? 'Tip: rastgele' : `Tip: ${ARCHETYPES[id].label}`);
      });
      chipBox.appendChild(chip);
    });

    $('btn-dice').addEventListener('click', () => {
      this.draft = randomizeBodyTemplate(this.draft, Math.random, this.archetypeChoice);
      this.locked = false;
      this.selectedId = null;
      this.meshDirty = true;
      this.renderUI();
      this.toast('Yeni fizik üretildi (görünüm aynı kaldı)');
    });

    $('btn-lock-vary').addEventListener('click', () => {
      // Fizik kilitlenir; sadece gorunum yenilenir.
      this.draft = generateAppearanceVariation(this.draft);
      this.draft.name = 'Çalışma Karakteri';
      this.locked = true;
      this.selectedId = null;
      this.meshDirty = true;
      this.renderUI();
      this.toast(`Fizik kilitli (${this.draft.bodyTemplate.templateId}) • yeni görünüm`);
    });

    $('btn-add-pool').addEventListener('click', () => {
      if (this.poolFull()) {
        this.toast(`Havuz dolu (en fazla ${MAX_CHARACTERS})`);
        return;
      }
      const name = this.nextName();
      this.state.characters.push(cloneCharacter(this.draft, { name, role: 'townsperson' }));
      this.changed();
      this.toast(`${name} havuza eklendi`);
    });

    $('btn-vary-1').addEventListener('click', () => this._addVariations(1));
    $('btn-vary-5').addEventListener('click', () => this._addVariations(5));

    $('btn-edit-draft').addEventListener('click', () => {
      this.selectedId = null;
      this.meshDirty = true;
      this.renderUI();
    });

    $('btn-preview-mode').addEventListener('click', () => {
      this.mode = this.mode === 'spin' ? 'walk' : 'spin';
      if (this.mesh) {
        this.mesh.position.y = 0;
        if (this.mode === 'spin') resetPose(this.mesh);
      }
      this.renderUI();
    });

    $('btn-lead').addEventListener('click', () => {
      const sel = this.selected();
      if (!sel) return;
      this.state.leadId = sel.id;
      this.changed();
      this.toast(`${sel.name} başrol (kamera bunu takip eder)`);
    });

    $('btn-evren').addEventListener('click', () => {
      const sel = this.selected();
      if (!sel) return;
      if (sel.role === 'evrengezer') {
        sel.role = 'townsperson';
        sel.name = this.nextName();
        this.toast('EvrenGezer işareti kaldırıldı');
      } else {
        // Tek bir EvrenGezer olsun: digerlerinin isaretini kaldir.
        this.state.characters.forEach((c) => {
          if (c.role === 'evrengezer') {
            c.role = 'townsperson';
            c.name = this.nextName();
          }
        });
        sel.role = 'evrengezer';
        sel.name = 'EvrenGezer';
        this.toast('EvrenGezer işaretlendi (paltolu, parlayan gözlü)');
      }
      this.meshDirty = true;
      this.changed();
    });

    $('btn-to-draft').addEventListener('click', () => {
      const sel = this.selected();
      if (!sel) return;
      this.draft = cloneCharacter(sel, { name: 'Çalışma Karakteri', role: 'townsperson' });
      this.locked = true;
      this.selectedId = null;
      this.meshDirty = true;
      this.renderUI();
      this.toast('Çalışmaya alındı: fizik kilitli, varyasyon basabilirsin');
    });

    $('btn-del').addEventListener('click', () => {
      const sel = this.selected();
      if (!sel) return;
      if (this.state.characters.length <= 1) {
        this.toast('Havuzda en az 1 karakter kalmalı');
        return;
      }
      this.state.characters = this.state.characters.filter((c) => c.id !== sel.id);
      if (this.state.leadId === sel.id) this.state.leadId = this.state.characters[0].id;
      this.selectedId = null;
      this.meshDirty = true;
      this.changed();
      this.toast(`${sel.name} silindi`);
    });
  }

  _addVariations(count) {
    const room = MAX_CHARACTERS - this.state.characters.length;
    if (room <= 0) {
      this.toast(`Havuz dolu (en fazla ${MAX_CHARACTERS})`);
      return;
    }
    const n = Math.min(count, room);
    for (let i = 0; i < n; i++) {
      const v = generateAppearanceVariation(this.draft); // bodyTemplate birebir kopya
      v.name = this.nextName();
      this.state.characters.push(v);
    }
    this.changed();
    this.toast(
      n < count
        ? `Havuz doldu: ${n} varyasyon eklendi`
        : `${n} varyasyon basıldı (fizik: ${this.draft.bodyTemplate.templateId})`
    );
  }

  // ---------- Arayuz ----------
  renderUI() {
    const cur = this.current();
    const isDraft = cur === this.draft;
    const b = cur.bodyTemplate;
    const a = cur.appearance;

    $('char-preview-label').textContent = isDraft ? '✏️ Çalışma Karakteri' : cur.name;
    $('btn-preview-mode').textContent = this.mode === 'spin' ? '🔄 Dönüyor' : '🚶 Yürüyor';

    // Bilgi bolumu
    const info = $('char-info');
    info.replaceChildren();
    const roleIcon = cur.role === 'evrengezer' ? ' 🕵️' : '';
    const leadIcon = !isDraft && cur.id === this.state.leadId ? ' ⭐' : '';
    info.appendChild(el('div', 'char-title', `${cur.name}${roleIcon}${leadIcon}`));
    info.appendChild(
      el(
        'div',
        'char-meta',
        `Fizik ${b.templateId}${isDraft && this.locked ? ' 🔒 kilitli' : ''} • Boy ×${a.height.toFixed(2)} • Saç: ${HAIR_LABELS[a.hairStyle]}${a.hasHat ? ' • Şapka' : ''}`
      )
    );
    info.appendChild(
      el(
        'div',
        'char-meta',
        `Tip: ${ARCHETYPES[b.archetype].label} • Kıyafet: ${OUTFIT_LABELS[a.outfit]} • Aksesuar: ${ACCESSORY_LABELS[a.accessory]}`
      )
    );
    info.appendChild(
      el(
        'div',
        'char-meta',
        `Kafa ${b.headScale} • Gövde ${b.torsoWidth}×${b.torsoHeight} • Kol ${b.armLength} • Bacak ${b.legLength} • Eğim ${b.postureTilt} • Hız ${b.walkSpeed}`
      )
    );
    const sw = el('div', 'char-swatches');
    [a.skinTone, a.hairColor, a.eyeColor, a.topColor, a.bottomColor].forEach((color) => {
      const dot = el('span', 'swatch');
      dot.style.background = color;
      sw.appendChild(dot);
    });
    info.appendChild(sw);

    document.querySelectorAll('#archetype-chips .type-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.type === (isDraft ? this.archetypeChoice : b.archetype));
    });

    // Havuz
    $('pool-count').textContent = `Havuz: ${this.state.characters.length}/${MAX_CHARACTERS}`;
    const pool = $('char-pool');
    pool.replaceChildren();
    this.state.characters.forEach((c) => {
      const card = el('button', 'pool-card');
      if (c.id === this.selectedId) card.classList.add('active');
      const dot = el('span', 'swatch');
      dot.style.background = c.appearance.topColor;
      const icons = `${c.id === this.state.leadId ? '⭐' : ''}${c.role === 'evrengezer' ? '🕵️' : ''}`;
      card.append(dot, el('span', 'pool-name', c.name), el('span', 'pool-icons', icons));
      card.addEventListener('click', () => {
        this.selectedId = c.id;
        this.meshDirty = true;
        this.renderUI();
      });
      pool.appendChild(card);
    });

    // Secili karakter aksiyonlari
    const sel = this.selected();
    $('char-selected-actions').style.display = sel ? 'flex' : 'none';
    $('btn-edit-draft').style.display = sel ? 'inline-block' : 'none';
    if (sel) {
      $('btn-lead').classList.toggle('active', sel.id === this.state.leadId);
      $('btn-evren').classList.toggle('active', sel.role === 'evrengezer');
    }
  }
}
