import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { replaceState, serializeState } from './state.js';

// EvrenGezer Studio v1.0 - Proje kutuphanesi (localStorage) + JSON disa/ice aktarma
const KEY = 'evrengezer_projects_v1';
export const AUTOSAVE_ID = 'autosave';
const FORMAT = 'evrengezer-project';

function readAll() {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeAll(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false; // depolama dolu
  }
}

function newId() {
  return `pr_${Date.now().toString(36)}${Math.floor(Math.random() * 1000).toString(36)}`;
}

export function listProjects() {
  return readAll()
    .map((p) => ({ id: p.id, name: p.name, savedAt: p.savedAt }))
    .sort((a, b) => (a.id === AUTOSAVE_ID ? 1 : b.id === AUTOSAVE_ID ? -1 : b.savedAt - a.savedAt));
}

// Mevcut calismayi kutuphaneye kaydeder. asNew: yeni kopya olusturur. Dondurur: kaydedilen id (basarisizsa null)
export function saveProject(state, { asNew = false, id = null } = {}) {
  const list = readAll();
  const targetId = id || (asNew ? newId() : state.projectId || newId());
  const entry = {
    id: targetId,
    name: targetId === AUTOSAVE_ID ? 'Otomatik yedek' : state.projectName || 'Adsız proje',
    savedAt: Date.now(),
    data: serializeState(state)
  };
  if (targetId !== AUTOSAVE_ID) entry.data.projectId = targetId;
  const idx = list.findIndex((p) => p.id === targetId);
  if (idx === -1) list.push(entry);
  else list[idx] = entry;
  if (!writeAll(list)) return null;
  if (targetId !== AUTOSAVE_ID) state.projectId = targetId;
  return targetId;
}

export function backupCurrent(state) {
  return saveProject(state, { id: AUTOSAVE_ID });
}

export function loadProject(state, id) {
  const p = readAll().find((x) => x.id === id);
  if (!p) return false;
  replaceState(state, p.data);
  state.projectId = id === AUTOSAVE_ID ? null : id;
  return true;
}

export function deleteProject(id) {
  return writeAll(readAll().filter((p) => p.id !== id));
}

// ---------------- Dosya (JSON) ----------------
export function exportJson(state) {
  return JSON.stringify({ format: FORMAT, version: 1, exportedAt: Date.now(), data: serializeState(state) });
}

export function parseImport(text) {
  try {
    const obj = JSON.parse(text);
    if (obj && obj.format === FORMAT && obj.data && typeof obj.data === 'object') return obj.data;
    if (obj && typeof obj === 'object' && (obj.mapData || obj.characters)) return obj; // ham kayit da kabul
  } catch {
    // gecersiz JSON
  }
  return null;
}

// Android'de Documents klasorune, web'de indirme olarak yazar.
export async function saveTextFile(fileName, text) {
  if (Capacitor.isNativePlatform()) {
    await Filesystem.writeFile({
      path: fileName,
      data: text,
      directory: Directory.Documents,
      encoding: 'utf8'
    });
    return `Documents/${fileName}`;
  }
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return fileName;
}
