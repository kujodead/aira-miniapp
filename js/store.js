// Состояние приложения. Всё хранится только на устройстве пользователя в IndexedDB:
// хранилище 'meta' — состояние (профили, метаданные документов, избранное),
// хранилище 'files' — бинарные файлы (фото, PDF).

import { t } from './i18n.js';
import { AIRA_DEMO } from './data.js';

const LEGACY_LS_KEY = 'aira.state.v2';
const STATE_KEY = 'state';
const DB_NAME = 'aira';
const DB_VERSION = 2;

// Конкретный тип документа (для распознавания и поиска)
export const CATEGORIES = [
  { id: 'blood', name: 'Анализ крови' },
  { id: 'urine', name: 'Анализ мочи' },
  { id: 'ecg', name: 'ЭКГ' },
  { id: 'flg', name: 'Флюорография' },
  { id: 'mri', name: 'МРТ' },
  { id: 'ct', name: 'КТ' },
  { id: 'xray', name: 'Рентген' },
  { id: 'consult', name: 'Заключение врача' },
  { id: 'dent', name: 'Стоматология' },
  { id: 'recipe', name: 'Рецепт' },
  { id: 'cert', name: 'Справка' },
  { id: 'other', name: 'Другое' },
];

// Группы, которые видит пользователь в «Сводке»
export const GROUPS = [
  { id: 'labs', name: 'Анализы', cats: ['blood', 'urine'] },
  { id: 'exams', name: 'Обследования', cats: ['ecg', 'flg', 'mri', 'ct', 'xray'] },
  { id: 'reports', name: 'Заключения', cats: ['consult', 'dent'] },
  { id: 'recipes', name: 'Рецепты', cats: ['recipe'] },
  { id: 'certs', name: 'Справки', cats: ['cert'] },
  { id: 'other', name: 'Другое', cats: ['other'] },
];
export const groupOf = cat => GROUPS.find(g => g.cats.includes(cat)) || GROUPS[GROUPS.length - 1];

export const ZONES = [
  { id: 'head', name: 'Голова' },
  { id: 'jaw', name: 'Зубы и челюсть' },
  { id: 'heart', name: 'Сердце' },
  { id: 'lungs', name: 'Лёгкие' },
  { id: 'stomach', name: 'Живот и ЖКТ' },
  { id: 'back', name: 'Спина' },
  { id: 'knee', name: 'Колено' },
];

// названия показываются на выбранном языке; ru — исходное, нужно поиску
for (const x of [...CATEGORIES, ...GROUPS, ...ZONES]) {
  x.ru = x.name;
  Object.defineProperty(x, 'name', { get: () => t(x.ru) });
}

export const catName = id => (CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1]).name;
export const zoneName = id => (ZONES.find(z => z.id === id) || { name: '' }).name;

function seed() {
  const clone = x => JSON.parse(JSON.stringify(x));
  return {
    version: 2,
    // новый пользователь начинает с пустого профиля, пример лежит рядом в списке
    members: [{ id: 'me', name: '', relation: 'Я', age: null, height: null, weight: null }, ...clone(AIRA_DEMO.members)],
    docs: clone(AIRA_DEMO.docs),
    favorites: ['d1', 'd7'],
    currentMemberId: 'me',
    seq: 1000,
  };
}

export function normalizeState(raw) {
  if (!raw || !Array.isArray(raw.members) || !raw.members.length) return seed();
  const members = raw.members;
  const docs = Array.isArray(raw.docs) ? raw.docs : [];
  const docIds = new Set(docs.map(d => d.id));
  const favorites = Array.isArray(raw.favorites) ? raw.favorites.filter(id => docIds.has(id)) : [];
  const currentMemberId = members.some(m => m.id === raw.currentMemberId) ? raw.currentMemberId : members[0].id;
  const seq = Number.isInteger(raw.seq) ? raw.seq : 1000;
  return { version: 2, members, docs, favorites, currentMemberId, seq };
}

let state = seed();
let loaded = false; // пока архив не прочитан, записывать состояние нельзя: затрём чужие данные

/* ---------- IndexedDB ---------- */
let dbp;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_VERSION);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('files')) d.createObjectStore('files');
      if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
    };
    r.onsuccess = () => {
      r.result.onclose = () => { dbp = null; }; // браузер сам закрыл базу — откроем заново
      res(r.result);
    };
    r.onerror = () => { dbp = null; rej(r.error); };
  });
  return dbp;
}

function txStore(storeName, mode, fn) {
  return db().then(d => new Promise((res, rej) => {
    const tr = d.transaction(storeName, mode);
    const req = fn(tr.objectStore(storeName));
    tr.oncomplete = () => res(req && req.result);
    tr.onerror = () => rej(tr.error);
    tr.onabort = () => rej(tr.error || new Error('Transaction aborted'));
  }));
}

export const idbPut = (id, blob) => txStore('files', 'readwrite', s => s.put(blob, id));
export const idbGet = id => txStore('files', 'readonly', s => s.get(id));
export const idbDel = id => txStore('files', 'readwrite', s => s.delete(id));
export const idbClear = () => txStore('files', 'readwrite', s => s.clear()).catch(() => {});

let saveChain = Promise.resolve();
let onSaveError = null;
export function setSaveErrorHandler(fn) { onSaveError = fn; }

export function save() {
  if (!loaded) {
    if (onSaveError) onSaveError(new Error('not loaded'));
    return saveChain;
  }
  const snapshot = JSON.parse(JSON.stringify(state));
  saveChain = saveChain
    .then(() => txStore('meta', 'readwrite', s => s.put(snapshot, STATE_KEY)))
    .catch(e => {
      console.warn('IndexedDB save failed', e);
      if (onSaveError) onSaveError(e);
    });
  return saveChain;
}

async function readState(tries = 3) {
  for (let i = 1; ; i++) {
    try { return await txStore('meta', 'readonly', s => s.get(STATE_KEY)); } catch (e) {
      console.warn('IndexedDB read failed', e);
      dbp = null;
      if (i >= tries) throw e;
      await new Promise(r => setTimeout(r, 250 * i));
    }
  }
}

/**
 * Загружает состояние из IndexedDB; при первом запуске переносит данные из localStorage.
 * Если базу прочитать не удалось, бросает ошибку и ничего не записывает.
 */
export async function initStore() {
  loaded = false;
  const saved = await readState();
  loaded = true;
  if (saved) {
    state = normalizeState(saved);
    return state;
  }

  // Миграция из legacy localStorage (v2 -> IndexedDB)
  let migrated = null;
  try {
    const raw = localStorage.getItem(LEGACY_LS_KEY);
    if (raw) migrated = normalizeState(JSON.parse(raw));
  } catch (e) { /* ignore */ }

  state = migrated || seed();
  try {
    await txStore('meta', 'readwrite', s => s.put(JSON.parse(JSON.stringify(state)), STATE_KEY));
    if (migrated) {
      try { localStorage.removeItem(LEGACY_LS_KEY); } catch (e) { /* ignore */ }
    }
  } catch (e) {
    console.warn('IndexedDB init save failed', e);
  }
  return state;
}

export const S = () => state;
export const uid = p => `${p}${++state.seq}`;
export const member = id => state.members.find(m => m.id === (id || state.currentMemberId));
// у незаполненного профиля имени ещё нет
export const nameOf = m => m ? m.name || t('Мой профиль') : '';
export const doc = id => state.docs.find(d => d.id === id);
export const docsOf = memberId => state.docs.filter(d => d.memberId === (memberId || state.currentMemberId));
export const isFav = id => state.favorites.includes(id);

export function toggleFav(id) {
  state.favorites = isFav(id) ? state.favorites.filter(x => x !== id) : [...state.favorites, id];
  save();
  return isFav(id);
}

// удаляет профиль со всеми документами; единственный профиль не удаляется
export function removeMember(id) {
  if (state.members.length < 2 || !member(id)) return false;
  const gone = state.docs.filter(d => d.memberId === id);
  const ids = new Set(gone.map(d => d.id));
  state.members = state.members.filter(m => m.id !== id);
  state.docs = state.docs.filter(d => !ids.has(d.id));
  state.favorites = state.favorites.filter(x => !ids.has(x));
  if (state.currentMemberId === id) state.currentMemberId = state.members[0].id;
  save();
  gone.filter(d => d.upload).forEach(d => { revokeFileUrl(d.id); idbDel(d.id).catch(() => {}); });
  return true;
}

export async function resetAll() {
  try { localStorage.removeItem(LEGACY_LS_KEY); } catch (e) { /* ignore */ }
  await db().then(d => new Promise((res, rej) => {
    const tr = d.transaction(['files', 'meta'], 'readwrite');
    tr.objectStore('files').clear();
    tr.objectStore('meta').clear();
    tr.oncomplete = () => res();
    tr.onerror = () => rej(tr.error);
  })).catch(() => {});
  dropUrls();
  state = seed();
  await save();
}

/* ---------- резервная копия ---------- */
export async function exportFiles() {
  const known = new Set(state.docs.filter(d => d.upload).map(d => d.id));
  const keys = await txStore('files', 'readonly', s => s.getAllKeys());
  const files = [];
  for (const id of keys) if (known.has(id)) files.push({ id, blob: await idbGet(id) });
  return files;
}

// состояние и файлы меняются одной атомарной транзакцией: либо всё, либо ничего
export async function replaceAll(next, files) {
  const clean = normalizeState(next);
  const snapshot = JSON.parse(JSON.stringify(clean));
  await db().then(d => new Promise((res, rej) => {
    const tr = d.transaction(['files', 'meta'], 'readwrite');
    const fs = tr.objectStore('files');
    fs.clear();
    files.forEach(f => fs.put(f.blob, f.id));
    tr.objectStore('meta').put(snapshot, STATE_KEY);
    tr.oncomplete = () => res();
    tr.onerror = () => rej(tr.error);
    tr.onabort = () => rej(tr.error || new Error('Restore aborted'));
  }));
  dropUrls();
  state = clean;
}

const urlCache = new Map();
function dropUrls() { urlCache.forEach(u => URL.revokeObjectURL(u)); urlCache.clear(); }
export function revokeFileUrl(id) {
  const u = urlCache.get(id);
  if (u) { URL.revokeObjectURL(u); urlCache.delete(id); }
}
export async function fileUrl(id) {
  if (urlCache.has(id)) return urlCache.get(id);
  const blob = await idbGet(id).catch(() => null);
  if (!blob) return null;
  const u = URL.createObjectURL(blob);
  urlCache.set(id, u);
  return u;
}
