import { TEMPLATES, applyTemplate } from './templates.js';
import {
  AUTOSAVE_ID, backupCurrent, deleteProject, exportJson, listProjects, loadProject, parseImport, saveProject, saveTextFile
} from './projects.js';
import { replaceState } from './state.js';
import { el, textInput } from './uiKit.js';

// Hikaye sekmesinin en ustunde: Proje (kaydet / yukle / disa-ice aktar) ve hazir hikaye sablonlari.
export function renderProjects(editor) {
  const s = editor.state;
  const root = editor.root;
  const refresh = () => {
    editor.onProjectChanged();
    editor.render();
  };

  // Iki adimli onay: ilk dokunus etiketi degistirir, ikinci dokunus calistirir.
  const confirmButton = (label, action, cls = 'tool-btn') => {
    const b = el('button', cls, label);
    let armed = false;
    b.addEventListener('click', () => {
      if (!armed) {
        armed = true;
        b.textContent = 'Emin misin? Tekrar dokun';
        setTimeout(() => {
          armed = false;
          b.textContent = label;
        }, 3000);
        return;
      }
      armed = false;
      b.textContent = label;
      action();
    });
    return b;
  };

  const head = el('div', 'st-head');
  head.appendChild(el('div', 'st-title', '📁 Proje'));
  root.appendChild(head);

  const card = el('div', 'st-card');
  const nameRow = el('div', 'st-row');
  const nameField = el('label', 'st-field');
  nameField.appendChild(el('span', 'st-label', 'Proje adı'));
  nameField.appendChild(
    textInput(s.projectName, { maxLength: 40 }, (v) => {
      s.projectName = v || 'Adsız proje';
      editor._changed('project');
    })
  );
  nameRow.appendChild(nameField);
  card.appendChild(nameRow);

  const btnRow = el('div', 'st-row bulk-row');
  const saveBtn = el('button', 'tool-btn accent', '💾 Kaydet');
  saveBtn.addEventListener('click', () => {
    const id = saveProject(s);
    editor._changed('project');
    editor.toast(id ? `"${s.projectName}" kaydedildi` : 'Kaydedilemedi (depolama dolu olabilir)');
    editor.render();
  });
  const copyBtn = el('button', 'tool-btn', '⧉ Kopyasını kaydet');
  copyBtn.addEventListener('click', () => {
    const id = saveProject(s, { asNew: true });
    editor._changed('project');
    editor.toast(id ? 'Kopya kaydedildi' : 'Kaydedilemedi');
    editor.render();
  });
  const newBtn = confirmButton('➕ Yeni proje', () => {
    backupCurrent(s);
    replaceState(s, {});
    s.projectName = 'Yeni proje';
    s.projectId = null;
    editor.toast('Yeni proje açıldı (öncekinin yedeği kütüphanede)');
    refresh();
  });
  btnRow.append(saveBtn, copyBtn, newBtn);
  card.appendChild(btnRow);

  const fileRow = el('div', 'st-row bulk-row');
  const expBtn = el('button', 'tool-btn', '⬆️ Dosyaya aktar (JSON)');
  expBtn.addEventListener('click', async () => {
    try {
      const safe = (s.projectName || 'proje').replace(/[^\w\-]+/g, '_').slice(0, 30);
      const where = await saveTextFile(`evrengezer_${safe}_${Date.now()}.json`, exportJson(s));
      editor.toast(`Proje dosyası: ${where}`);
    } catch (err) {
      console.error(err);
      editor.toast('Dosya yazılamadı (depolama iznini kontrol et)');
    }
  });
  const impInput = document.createElement('input');
  impInput.type = 'file';
  impInput.accept = '.json,application/json';
  impInput.style.display = 'none';
  impInput.addEventListener('change', async () => {
    const file = impInput.files && impInput.files[0];
    if (!file) return;
    const data = parseImport(await file.text());
    impInput.value = '';
    if (!data) {
      editor.toast('Geçerli bir EvrenGezer proje dosyası değil');
      return;
    }
    backupCurrent(s);
    replaceState(s, data);
    s.projectId = null;
    editor.toast('Proje içe aktarıldı (önceki çalışma yedeklendi)');
    refresh();
  });
  const impBtn = el('button', 'tool-btn', '⬇️ Dosyadan yükle');
  impBtn.addEventListener('click', () => impInput.click());
  fileRow.append(expBtn, impBtn, impInput);
  card.appendChild(fileRow);
  root.appendChild(card);

  // Kutuphane
  const list = listProjects();
  if (list.length > 0) {
    root.appendChild(el('div', 'st-hint', 'Kayıtlı projeler:'));
    list.forEach((p) => {
      const row = el('div', 'st-card');
      const top = el('div', 'st-row');
      const when = new Date(p.savedAt).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      const nameBox = el('div', 'proj-name');
      nameBox.appendChild(el('div', 'proj-title', `${p.id === s.projectId ? '▶ ' : ''}${p.name}`));
      nameBox.appendChild(el('div', 'st-hint', when));
      top.appendChild(nameBox);
      const actions = el('div', 'st-actions');
      const loadBtn = confirmButton('Yükle', () => {
        if (p.id !== AUTOSAVE_ID) backupCurrent(s);
        if (loadProject(s, p.id)) {
          editor.toast(`"${p.name}" yüklendi`);
          refresh();
        }
      }, 'mini-btn');
      const delBtn = confirmButton('🗑️', () => {
        deleteProject(p.id);
        if (s.projectId === p.id) s.projectId = null;
        editor.render();
      }, 'mini-btn st-del');
      actions.append(loadBtn, delBtn);
      top.appendChild(actions);
      row.appendChild(top);
      root.appendChild(row);
    });
  }

  // Sablonlar
  const th = el('div', 'st-head');
  th.appendChild(el('div', 'st-title', '🎞️ Hazır Hikâye Şablonları'));
  root.appendChild(th);
  root.appendChild(
    el('div', 'st-hint', 'Şablon sadece hikâye katmanını değiştirir (altyazı, olaylar, tema, ses, efekt, kamera, kartlar, hava). Haritan ve karakterlerin korunur; önceki çalışma otomatik yedeklenir. Takipçi olarak EvrenGezer rolündeki karakter (yoksa havuzun sonuncusu) kullanılır.')
  );
  TEMPLATES.forEach((t) => {
    const c = el('div', 'st-card');
    c.appendChild(el('div', 'proj-title', t.title));
    c.appendChild(el('div', 'st-hint', t.desc));
    c.appendChild(
      confirmButton('Bu şablonu uygula', () => {
        backupCurrent(s);
        if (applyTemplate(s, t.id)) {
          editor.toast(`"${t.title}" uygulandı`);
          refresh();
        }
      })
    );
    root.appendChild(c);
  });
}
