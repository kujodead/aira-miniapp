// Состояние приложения. Всё хранится только на устройстве пользователя:
// метаданные — в localStorage, сами файлы — в IndexedDB.

import { t } from './i18n.js';

const KEY = 'aira.state.v2'; // v2: демо-профиль «Студент Студентович»
try { localStorage.removeItem('aira.state.v1'); } catch (e) { /* ignore */ }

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

export const PLANS = {
  free: { id: 'free', name: 'Free', price: 0, files: 20, family: 0, ai: 3,
    perks: ['Загрузка фото, PDF и скриншотов', 'До 20 файлов за всё время', 'До 3 AI-запросов в месяц'] },
  pro: { id: 'pro', name: 'Pro', price: 149, files: 50, family: 1, ai: 7,
    perks: ['Всё из Free', 'До 50 файлов', 'До 7 AI-запросов в месяц', 'Поиск документов и AI-сводка', 'Цифровой двойник — можно поделиться с семьёй', '1 член семьи, без рекламы'] },
  premium: { id: 'premium', name: 'Premium', price: 199, files: Infinity, family: 2, ai: Infinity,
    perks: ['Всё из Pro', 'Без ограничений на файлы и AI-запросы', 'До 2 членов семьи'] },
};

export const catName = id => (CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1]).name;
export const zoneName = id => (ZONES.find(z => z.id === id) || { name: '' }).name;

function seed() {
  const d = window.AIRA_DEMO || { members: [], docs: [], events: [], notes: [] };
  const clone = x => JSON.parse(JSON.stringify(x));
  return {
    version: 1,
    members: clone(d.members),
    docs: clone(d.docs),
    events: clone(d.events),
    notes: clone(d.notes),
    favorites: ['d1', 'd7', 'd17'],
    currentMemberId: (d.members[0] || {}).id,
    plan: 'pro',
    chat: [],
    seq: 1000,
  };
}

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore */ }
  return seed();
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('save failed', e); }
}

export const S = () => state;
export const uid = p => `${p}${++state.seq}`;
export const member = id => state.members.find(m => m.id === (id || state.currentMemberId));
export const doc = id => state.docs.find(d => d.id === id);
export const docsOf = memberId => state.docs.filter(d => d.memberId === (memberId || state.currentMemberId));
export const isFav = id => state.favorites.includes(id);
export const plan = () => PLANS[state.plan] || PLANS.free;

export function toggleFav(id) {
  state.favorites = isFav(id) ? state.favorites.filter(x => x !== id) : [...state.favorites, id];
  save();
  return isFav(id);
}

export async function resetAll() {
  localStorage.removeItem(KEY);
  await idbClear();
  dropUrls();
  state = seed();
  save();
}

/* ---------- IndexedDB для файлов ---------- */
let dbp;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open('aira', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
function tx(mode, fn) {
  return db().then(d => new Promise((res, rej) => {
    const tr = d.transaction('files', mode);
    const req = fn(tr.objectStore('files'));
    tr.oncomplete = () => res(req && req.result);
    tr.onerror = () => rej(tr.error);
  }));
}
export const idbPut = (id, blob) => tx('readwrite', s => s.put(blob, id));
export const idbGet = id => tx('readonly', s => s.get(id));
export const idbDel = id => tx('readwrite', s => s.delete(id));
export const idbClear = () => tx('readwrite', s => s.clear()).catch(() => {});

/* ---------- резервная копия ---------- */
export async function exportFiles() {
  const known = new Set(state.docs.filter(d => d.upload).map(d => d.id));
  const keys = await tx('readonly', s => s.getAllKeys());
  const files = [];
  for (const id of keys) if (known.has(id)) files.push({ id, blob: await idbGet(id) });
  return files;
}
// файлы меняются одной транзакцией: либо все, либо ни одного
export async function replaceAll(next, files) {
  await tx('readwrite', s => { s.clear(); files.forEach(f => s.put(f.blob, f.id)); });
  dropUrls();
  state = next;
  save();
}

const urlCache = new Map();
function dropUrls() { urlCache.forEach(u => URL.revokeObjectURL(u)); urlCache.clear(); }
export async function fileUrl(id) {
  if (urlCache.has(id)) return urlCache.get(id);
  const blob = await idbGet(id).catch(() => null);
  if (!blob) return null;
  const u = URL.createObjectURL(blob);
  urlCache.set(id, u);
  return u;
}
