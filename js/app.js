import {
  S, initStore, save, setSaveErrorHandler, uid, member, doc, docsOf, isFav, toggleFav,
  removeMember, nameOf, resetAll, CATEGORIES, GROUPS, groupOf, ZONES,
  catName, zoneName, idbPut, idbDel, fileUrl, revokeFileUrl,
} from './store.js';
import { search, guessMeta, detectMember, ru, iso } from './search.js';
import { card, paper, metaGrid, esc } from './docviews.js';
import { createBody2D } from './body2d.js';
import { shareDocument, exportBundlePdf } from './export.js';
import { openPdf } from './pdfjs.js';
import { isInstalled, isIOS, canPrompt, install, onInstallChange, keepStorage, startOffline } from './pwa.js';
import { makeBackup, restoreBackup } from './backup.js';
import { t, lang, setLang, collectStatic } from './i18n.js';
import { track } from './analytics.js';

collectStatic(document.getElementById('app'));

/* ---------- тактильный отклик (Android) ---------- */
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* ignore */ } };
const haptic = () => buzz(8);
const hapticOk = () => buzz([12, 40, 12]);

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const plural = (n, a, b, c) => {
  if (lang() === 'en') return t(n === 1 ? a : c);
  const m10 = n % 10, m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c;
};
const firstName = m => m ? m.name.split(' ')[0] : '';

function toast(msg, ms = 2400, onClick = null) {
  const el = $('#toast');
  el.onclick = onClick ? () => { clearTimeout(toast._t); el.hidden = true; onClick(); } : null;
  el.classList.toggle('clickable', !!onClick);
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; el.onclick = null; el.classList.remove('clickable'); }, ms);
}

/* ---------- показ / скрытие с анимацией ---------- */
const isOpen = el => !el.hidden && !el.classList.contains('leaving');
function show(el) {
  clearTimeout(el._leaveT);
  el.classList.remove('leaving');
  el.hidden = false;
}
function leave(el, ms = 220, done) {
  if (el.hidden) return;
  el.classList.add('leaving');
  clearTimeout(el._leaveT);
  el._leaveT = setTimeout(() => { el.hidden = true; el.classList.remove('leaving'); done && done(); }, ms);
}

/* ---------- back stack (системная кнопка и жест «Назад» + свои) ---------- */
const backStack = [];
let guard = !!(history.state && history.state.guard);
function setGuard() { if (!guard) { history.pushState({ guard: true }, ''); guard = true; } }
function pushBack(fn) { backStack.push(fn); setGuard(); }
function goBack() { const fn = backStack.pop(); if (fn) fn(); }
function dropBack(fn) {
  const i = backStack.lastIndexOf(fn);
  if (i >= 0) backStack.splice(i, 1);
}
window.addEventListener('popstate', () => {
  guard = false;
  if (!backStack.length) return history.back();
  goBack();
  if (backStack.length) setGuard();
});

/* ---------- изображения из IndexedDB ---------- */
async function hydrate(root = document) {
  for (const img of root.querySelectorAll('img[data-file]')) {
    if (img.src) continue;
    const u = await fileUrl(img.dataset.file);
    if (u) img.src = u;
  }
}

/* ---------- табы (Сводка по умолчанию) ---------- */
let tab = 'summary';
function setTab(next) {
  if (next === tab) return;
  if (zoneOpen) closeZone(true);
  if (selectMode) exitSelectMode(true);
  tab = next;
  $$('.screen').forEach(s => {
    s.hidden = s.dataset.tab !== next;
    s.classList.remove('tab-in');
    if (!s.hidden) { void s.offsetWidth; s.classList.add('tab-in'); }
  });
  $$('.tabbar button').forEach(b => b.classList.toggle('active', b.dataset.tab === next));
  haptic();
  render();
}
$$('.tabbar [data-tab]').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));

function render() {
  if (tab === 'profile') renderProfile();
  if (tab === 'summary') renderSummary();
}

/* ---------- ПРОФИЛЬ (2D SVG-силуэт) ---------- */
let body2d = null;
let zoneOpen = null;

function zoneStats(memberId) {
  const docs = docsOf(memberId);
  const byZone = {};
  let noZone = 0;
  for (const d of docs) {
    if (d.zone && ZONES.some(z => z.id === d.zone)) byZone[d.zone] = (byZone[d.zone] || 0) + 1;
    else noZone++;
  }
  return { byZone, noZone, total: docs.length };
}

// длинное имя уменьшаем, чтобы оно помещалось целиком (от 26px до 17px)
function fitName() {
  const el = $('#p-name');
  if (!el.offsetParent) return;
  let size = 26;
  el.style.fontSize = size + 'px';
  while (el.scrollWidth > el.clientWidth + 1 && size > 17) el.style.fontSize = --size + 'px';
}
window.addEventListener('resize', fitName);

function renderProfile() {
  const m = member();
  $('#p-name').textContent = nameOf(m);
  fitName();
  $('#p-meta').textContent = m ? [
    m.age && `${m.age} ${plural(m.age, t('год'), t('года'), t('лет'))}`,
    m.weight && `${m.weight}${lang() === 'en' ? ' ' : ''}${t('кг')}`,
    m.height && `${m.height} ${t('см')}`,
  ].filter(Boolean).join(' • ') : '';
  if (m && !m.name) $('#p-meta').innerHTML = `<button class="fill-btn">${t('Заполнить профиль')}</button>`;

  const { byZone, noZone, total } = zoneStats(m.id);
  body2d && body2d.setZones(Object.keys(byZone));

  const chips = ZONES.filter(z => byZone[z.id]).map(z =>
    `<button class="chip" data-zone="${z.id}"><span class="dot"></span>${esc(z.name)}<span class="count">${byZone[z.id]}</span></button>`
  );
  if (noZone > 0) {
    chips.push(`<button class="chip chip-general" data-zone="__none"><span class="dot"></span>${esc(t('Без зоны'))}<span class="count">${noZone}</span></button>`);
  }
  $('#zone-chips').innerHTML = total
    ? chips.join('')
    : `<span class="chip">${t('Загрузите документы — зоны появятся на теле')}</span>`;

  if (zoneOpen) renderZonePanel(zoneOpen);
}

$('#zone-chips').addEventListener('click', e => { const b = e.target.closest('[data-zone]'); if (b) openZone(b.dataset.zone); });
$('#zone-back').addEventListener('click', goBack);
$('#member-switch').addEventListener('click', () => openFamily());
$('#p-meta').addEventListener('click', e => { if (e.target.closest('.fill-btn')) { haptic(); openMemberForm(member().id, true); } });

function zoneDocs(id) {
  const list = docsOf();
  const filtered = id === '__none'
    ? list.filter(d => !d.zone || !ZONES.some(z => z.id === d.zone))
    : list.filter(d => d.zone === id);
  return filtered.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

function openZone(id) {
  haptic();
  if (tab !== 'profile') setTab('profile');
  const wasOpen = !!zoneOpen;
  zoneOpen = id;
  const scr = $('#screen-profile');
  scr.classList.add('zone-mode');
  $('#zone-back').hidden = false;
  $('#member-switch').hidden = true;
  $('#p-meta').hidden = true;
  const zt = $('#zone-title');
  zt.hidden = false;
  zt.textContent = id === '__none' ? t('Без зоны') : zoneName(id);
  const panel = $('#zone-panel');
  show(panel);
  panel.scrollTop = 0;
  renderZonePanel(id);
  body2d && body2d.focus(id === '__none' ? null : id);
  if (!wasOpen) pushBack(closeZoneBack);
}
function closeZoneBack() { closeZone(false); }
function closeZone(silent) {
  if (silent) dropBack(closeZoneBack);
  zoneOpen = null;
  const scr = $('#screen-profile');
  const panel = $('#zone-panel');
  if (!silent && !panel.hidden) leave(panel, 360);
  else panel.hidden = true;
  scr.classList.remove('zone-mode');
  $('#zone-back').hidden = true;
  $('#member-switch').hidden = false;
  fitName();
  $('#p-meta').hidden = false;
  $('#zone-title').hidden = true;
  body2d && body2d.reset();
}

function renderZonePanel(id) {
  const docs = zoneDocs(id);
  const recent = Date.now() - 1000 * 60 * 60 * 24;
  const panel = $('#zone-panel');
  panel.innerHTML = docs.length
    ? `<div class="doc-grid">${docs.map(d => card(d, { fav: isFav(d.id), isNew: d.uploadedAt && d.uploadedAt > recent })).join('')}</div>
       <div class="dv-actions"><button class="btn" data-action="share-zone">${t('Отправить подборку PDF ({0})', docs.length)}</button></div>`
    : `<div class="empty">${t('Здесь пока пусто')}</div>`;
  hydrate(panel);
}

$('#zone-panel').addEventListener('click', async e => {
  const btn = e.target.closest('[data-action="share-zone"]');
  if (!btn || !zoneOpen) return;
  const docs = zoneDocs(zoneOpen);
  if (!docs.length) return;
  await runExportBundle(docs, btn);
});

/* ---------- СВОДКА: поиск, фильтры, выбор подборки ---------- */
let groupFilter = 'all';
let searchQuery = '';
let searchTrackTimer = null;
let selectMode = false;
const selectedIds = new Set();
const chev = '<svg class="chev" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg>';

function enterSelectMode() {
  if (selectMode) return;
  if (!docsOf().length) return toast(t('Сначала добавьте документы'));
  selectMode = true;
  selectedIds.clear();
  $('#summary-select').classList.add('active');
  $('#select-bar').hidden = false;
  $('#screen-summary').classList.add('select-mode');
  pushBack(exitSelectModeBack);
  updateSelectBar();
  renderSummary();
}
function exitSelectModeBack() { exitSelectMode(false); }
function exitSelectMode(silent) {
  if (!selectMode) return;
  if (silent) dropBack(exitSelectModeBack);
  selectMode = false;
  selectedIds.clear();
  $('#summary-select').classList.remove('active');
  $('#select-bar').hidden = true;
  $('#screen-summary').classList.remove('select-mode');
  renderSummary();
}
function updateSelectBar() {
  const n = selectedIds.size;
  const btn = $('#select-export');
  btn.disabled = n === 0;
  btn.textContent = n ? t('Собрать PDF ({0})', n) : t('Собрать PDF');
}

function renderSummary() {
  const m = member();
  $('#summary-member').innerHTML = `${esc(nameOf(m))} ${chev}`;
  const recent = Date.now() - 1000 * 60 * 60 * 24;
  const allDocs = docsOf().slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const q = searchQuery.trim();
  const sr = q ? search(q, S(), { memberId: m.id }) : null;
  const baseDocs = sr ? sr.docs : allDocs;

  const favs = baseDocs.filter(d => isFav(d.id));
  const inGroup = g => baseDocs.filter(d => g.cats.includes(d.category));
  const present = GROUPS.filter(g => inGroup(g).length);
  const valid = ['all', 'fav', ...present.map(g => g.id)];
  if (!valid.includes(groupFilter)) groupFilter = 'all';

  const tabs = [
    { id: 'all', name: t('Все'), n: baseDocs.length },
    { id: 'fav', name: t('★ Избранное'), n: favs.length },
    ...present.map(g => ({ id: g.id, name: g.name, n: inGroup(g).length })),
  ];
  $('#cat-tabs').innerHTML = tabs.map(x =>
    `<button data-group="${x.id}" class="${x.id === groupFilter ? 'active' : ''}">${esc(x.name)}<span class="n">${x.n}</span></button>`
  ).join('');

  const metaEl = $('#search-meta');
  if (q) {
    const parts = [t('Найдено: {0}', baseDocs.length)];
    if (sr.time && sr.time.label) parts.push(sr.time.label);
    metaEl.textContent = parts.join(' · ');
    metaEl.hidden = false;
  } else {
    metaEl.hidden = true;
  }

  const cards = list => `<div class="doc-grid">${list.map(d => card(d, {
    fav: isFav(d.id),
    isNew: d.uploadedAt && d.uploadedAt > recent,
    selectable: selectMode,
    selected: selectedIds.has(d.id),
  })).join('')}</div>`;
  const empty = text => `<div class="empty"><span class="orb orb-sm"></span><br>${text}</div>`;

  let html;
  if (!allDocs.length) {
    html = empty(t('Документов пока нет.<br>Нажмите «+», чтобы добавить фото или PDF.'));
  } else if (q && !baseDocs.length) {
    html = empty(t('По запросу ничего не найдено.<br>Попробуйте тип документа, клинику или период — например, «анализ крови» или «летом 2025».'));
  } else if (groupFilter === 'fav') {
    html = favs.length ? cards(favs) : empty(t('Отмечайте важные документы звёздочкой —<br>они будут здесь под рукой на приёме у врача.'));
  } else if (q || groupFilter !== 'all') {
    const list = groupFilter === 'all' ? baseDocs : inGroup(GROUPS.find(g => g.id === groupFilter));
    html = list.length ? cards(list) : empty(t('Здесь пока пусто'));
  } else {
    html = present.map(g => {
      const list = inGroup(g);
      return `<section class="group"><div class="group-head"><h2>${esc(g.name)}</h2><span class="n">${list.length}</span>
        <button data-group="${g.id}">${t('Все ›')}</button></div>${cards(list)}</section>`;
    }).join('');
  }
  $('#doc-list').innerHTML = html;
  hydrate($('#doc-list'));
}

function setGroup(id) {
  groupFilter = id;
  haptic();
  renderSummary();
  $('#summary-scroll').scrollTop = 0;
  const b = $(`#cat-tabs [data-group="${id}"]`);
  b && b.scrollIntoView({ inline: 'center', behavior: 'smooth', block: 'nearest' });
}

const searchInput = $('#summary-search');
const searchClear = $('#search-clear');
function setSearch(val) {
  searchQuery = val;
  searchClear.hidden = !val.trim();
  renderSummary();
  clearTimeout(searchTrackTimer);
  const q = val.trim();
  if (q.length >= 2) {
    searchTrackTimer = setTimeout(() => {
      const res = search(q, S(), { memberId: member().id });
      track('search', { results: res.docs.length, hasTime: !!res.time, hasCat: res.cats.length > 0 });
    }, 700);
  }
}
searchInput.addEventListener('input', e => setSearch(e.target.value));
searchClear.addEventListener('click', () => { haptic(); searchInput.value = ''; setSearch(''); searchInput.focus(); });

$('#cat-tabs').addEventListener('click', e => { const b = e.target.closest('[data-group]'); if (b) setGroup(b.dataset.group); });
$('#doc-list').addEventListener('click', e => { const b = e.target.closest('.group-head [data-group]'); if (b) setGroup(b.dataset.group); });
$('#summary-member').addEventListener('click', () => openFamily());
$('#summary-add').addEventListener('click', () => { haptic(); openAdd(); });
$('#summary-select').addEventListener('click', () => { haptic(); selectMode ? exitSelectMode(true) : enterSelectMode(); });
$('#select-cancel').addEventListener('click', () => { haptic(); exitSelectMode(true); });
$('#select-export').addEventListener('click', async () => {
  const docs = docsOf().filter(d => selectedIds.has(d.id)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  if (!docs.length) return;
  const ok = await runExportBundle(docs, $('#select-export'));
  if (ok) exitSelectMode(true);
});

function bundleToast(res, problems) {
  if (res === 'cancelled') return;
  if (problems.length) return toast(t('Не вошли в подборку: {0}', problems.map(d => d.fileName || d.title).join(', ')), 7000);
  if (res === 'downloaded') toast(t('Подборка PDF сохранена в загрузки'), 3000);
  else if (res === 'shared') toast(t('Подборка отправлена'), 2400);
}

async function runExportBundle(docs, btn) {
  const orig = btn.textContent;
  btn.disabled = true;
  btn.textContent = t('Собираю PDF…');
  haptic();
  const problems = [];
  try {
    const res = await exportBundlePdf(docs, {
      onProblem: d => problems.push(d),
      onStage: stage => { if (stage === 'share') btn.textContent = t('Открываю отправку…'); },
    });
    if (res !== 'cancelled') hapticOk();
    bundleToast(res, problems);
    return res !== 'cancelled';
  } catch (err) {
    console.error('export bundle failed', err);
    toast(err && err.message === 'offline' ? t('Нет интернета для первой загрузки сборки PDF') : t('Не удалось собрать PDF'), 3400);
    return false;
  } finally {
    btn.disabled = false;
    btn.textContent = orig;
  }
}

/* ---------- «+»: загрузка документа ---------- */
const ICON = {
  file: '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 18v-6M9 15l3-3 3 3"/></svg>',
  camera: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
};
function openAdd() {
  openSheet(`<h3>${t('Добавить')}</h3><div class="list">
    <button class="list-item" data-add="file"><span class="avatar ic">${ICON.file}</span><span class="li-main">${t('Загрузить документ')}<small>${t('Фото, скан или PDF с телефона')}</small></span></button>
    <button class="list-item" data-add="camera"><span class="avatar ic">${ICON.camera}</span><span class="li-main">${t('Сфотографировать')}<small>${t('Снять бумажный документ камерой')}</small></span></button>
  </div>`, e => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    const a = b.dataset.add;
    goBack();
    if (a === 'file') pickFile();
    if (a === 'camera') pickFile('camera');
  });
}

function pickFile(kind = 'any') {
  const inp = $(kind === 'camera' ? '#camera-input' : '#file-input');
  if (kind !== 'camera') inp.accept = 'image/*,application/pdf';
  inp.value = '';
  inp.click();
}
$('#file-input').addEventListener('change', e => { const f = e.target.files[0]; if (f) handleFile(f); });
$('#camera-input').addEventListener('change', e => { const f = e.target.files[0]; if (f) handleFile(f); });

const MAX_PDF_TEXT_PAGES = 15;
const MAX_PDF_TEXT_CHARS = 20000;
async function pdfText(file) {
  let pdf = null;
  try {
    pdf = await openPdf({ data: await file.arrayBuffer() });
    let out = '';
    const limit = Math.min(pdf.numPages, MAX_PDF_TEXT_PAGES);
    for (let i = 1; i <= limit && out.length < MAX_PDF_TEXT_CHARS; i++) {
      const pg = await pdf.getPage(i);
      const tc = await pg.getTextContent();
      out += tc.items.map(x => x.str).join(' ') + '\n';
    }
    return out.slice(0, MAX_PDF_TEXT_CHARS);
  } catch (e) { console.warn('pdf text', e); return ''; }
  finally { if (pdf) { try { await pdf.destroy(); } catch (e) { /* ignore */ } } }
}

async function handleFile(file) {
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  const isImg = file.type.startsWith('image/');
  if (!isPdf && !isImg) return toast(t('Поддерживаются фото и PDF'));
  if (file.size > 25 * 1024 * 1024) return toast(t('Файл больше 25 МБ'));

  if (isImg) return openPhotoUploadSheet(file);

  // PDF: автоопределение и сразу сохранение с тостом «Исправить»
  toast(t('Обрабатываю PDF…'), 4000);
  const st = S();
  const id = uid('u');
  try { await idbPut(id, file); } catch (e) { console.warn(e); return toast(t('Не хватает места на телефоне, файл не сохранён')); }
  keepStorage();
  const text = await pdfText(file);
  const meta = guessMeta(text, file.name);
  const realMembers = st.members.filter(m => !m.example);
  const detected = detectMember(`${file.name} ${text}`, realMembers);
  const who = (detected && member(detected)) || member();
  const d = {
    id, memberId: who.id, category: meta.category, zone: meta.zone, title: meta.title, clinic: meta.clinic || '',
    date: meta.date || iso(new Date()), kind: 'upload', upload: true, mime: 'application/pdf',
    fileName: file.name, size: file.size, text: text.slice(0, MAX_PDF_TEXT_CHARS), tags: [], uploadedAt: Date.now(),
  };
  st.docs.push(d);
  await save();
  track('upload', { kind: 'pdf', category: d.category, auto: meta.confident });
  hapticOk();
  if (tab !== 'summary') setTab('summary');
  else renderSummary();
  toast(t('Сохранено: {0} · Исправить', d.title), 6000, () => openEditDoc(id));
}

function openPhotoUploadSheet(file) {
  const previewUrl = URL.createObjectURL(file);
  const guess = guessMeta('', file.name);
  let selectedCat = guess.category || 'other';

  const catButtons = CATEGORIES.map(c =>
    `<button type="button" class="cat-pill${c.id === selectedCat ? ' active' : ''}" data-cat="${c.id}">${esc(c.name)}</button>`
  ).join('');

  openSheet(`<h3>${t('Новый документ')}</h3>
    <div class="upload-thumb-wrap"><img src="${previewUrl}" alt=""></div>
    <form class="form" id="uform">
      <label>${t('Тип документа')}
        <div class="cat-pills" id="uform-cats">${catButtons}</div>
      </label>
      <div class="row2">
        <label>${t('Дата')}<input name="date" type="date" value="${esc(guess.date || iso(new Date()))}"></label>
        <label>${t('Зона тела')}<select name="zone"><option value="">—</option>${ZONES.map(z => `<option value="${z.id}" ${z.id === guess.zone ? 'selected' : ''}>${esc(z.name)}</option>`).join('')}</select></label>
      </div>
      <button class="btn red" type="submit">${t('Сохранить')}</button>
    </form>`, e => {
    const cp = e.target.closest('[data-cat]');
    if (cp) {
      selectedCat = cp.dataset.cat;
      haptic();
      $$('#uform-cats [data-cat]').forEach(b => b.classList.toggle('active', b.dataset.cat === selectedCat));
    }
  }, () => URL.revokeObjectURL(previewUrl));

  $('#uform').onsubmit = async e => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = t('Сохраняю…');
    const f = new FormData(e.target);
    const st = S();
    const id = uid('u');
    try { await idbPut(id, file); } catch (err) {
      console.warn(err);
      btn.disabled = false;
      btn.textContent = t('Сохранить');
      return toast(t('Не хватает места на телефоне, файл не сохранён'));
    }
    keepStorage();
    const who = member();
    const d = {
      id, memberId: who.id, category: selectedCat, zone: f.get('zone') || null,
      title: catName(selectedCat), clinic: guess.clinic || '',
      date: f.get('date') || iso(new Date()), kind: 'upload', upload: true, mime: file.type || 'image/jpeg',
      fileName: file.name, size: file.size, text: '', tags: [], uploadedAt: Date.now(),
    };
    st.docs.push(d);
    await save();
    track('upload', { kind: 'image', category: d.category, hasZone: !!d.zone });
    hapticOk();
    goBack();
    if (tab !== 'summary') setTab('summary');
    else renderSummary();
    toast(t('Сохранено: {0} · Исправить', d.title), 5000, () => openEditDoc(id));
  };
}

/* ---------- клик по карточке документа ---------- */
document.addEventListener('click', e => {
  const c = e.target.closest('.doc-card[data-doc]');
  if (!c) return;
  const id = c.dataset.doc;
  if (selectMode && c.closest('#screen-summary')) {
    haptic();
    if (selectedIds.has(id)) selectedIds.delete(id);
    else selectedIds.add(id);
    c.classList.toggle('selected', selectedIds.has(id));
    c.setAttribute('aria-pressed', String(selectedIds.has(id)));
    const chk = c.querySelector('.sel-check');
    chk && chk.classList.toggle('on', selectedIds.has(id));
    updateSelectBar();
    return;
  }
  openDoc(id);
});

/* ---------- ДОКУМЕНТ ---------- */
function openDoc(id) {
  const d = doc(id); if (!d) return;
  haptic();
  const v = $('#doc-view');
  const wasOpen = isOpen(v);
  v.innerHTML = `
    <header class="dv-head">
      <button class="back-btn" data-act="back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
      <h2>${esc(d.title)}</h2>
    </header>
    <div class="dv-body">
      ${metaGrid(d)}
      <div class="dv-actions">
        <button class="btn ${isFav(id) ? 'on' : ''}" data-act="fav"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>${isFav(id) ? t('В избранном') : t('В избранное')}</button>
        <button class="btn" data-act="edit">${t('Исправить')}</button>
      </div>
      ${d.upload ? `<div class="upload-preview" id="up-prev"><div class="pdf-box">${t('Загружаю файл…')}</div></div>` : paper(d)}
      <div class="dv-actions">
        <button class="btn primary" data-act="share">${t('Поделиться файлом')}</button>
        <button class="btn danger" data-act="del">${t('Удалить')}</button>
      </div>
      <p class="disclaimer">${t('Aira хранит и находит документы, но не толкует результаты и не даёт медицинских рекомендаций. Обсудите документ с вашим врачом.')}</p>
    </div>`;
  show(v);
  v.scrollTop = 0;
  v.onclick = async e => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    const act = a.dataset.act;
    if (act === 'back') goBack();
    if (act === 'fav') {
      const on = toggleFav(id);
      haptic();
      toast(on ? t('Добавлено в избранное') : t('Убрано из избранного'));
      openDoc(id);
      render();
    }
    if (act === 'edit') openEditDoc(id);
    if (act === 'share') {
      const orig = a.textContent;
      a.disabled = true;
      a.textContent = t('Подготавливаю…');
      haptic();
      try {
        const res = await shareDocument(d, {
          onStage: stage => { if (stage === 'share') a.textContent = t('Открываю отправку…'); },
        });
        if (res === 'downloaded') toast(t('Файл сохранён в загрузки'), 2800);
        else if (res === 'shared') toast(t('Файл отправлен'), 2200);
      } catch (err) {
        console.error('share doc failed', err);
        const msg = err && err.message === 'missing' ? t('Файл не найден на этом устройстве')
          : err && err.message === 'offline' ? t('Нет интернета для первой загрузки сборки PDF')
          : t('Не удалось поделиться');
        toast(msg, 3400);
      } finally {
        a.disabled = false;
        a.textContent = orig;
      }
    }
    if (act === 'del') {
      const ok = await confirmBox(t('Удалить документ? Файл будет удалён с этого устройства.'));
      if (!ok) return;
      const st = S();
      st.docs = st.docs.filter(x => x.id !== id);
      st.favorites = st.favorites.filter(x => x !== id);
      selectedIds.delete(id);
      await save();
      if (d.upload) { revokeFileUrl(id); idbDel(id).catch(() => {}); }
      goBack(); render(); toast(t('Документ удалён'));
    }
  };
  if (!wasOpen) pushBack(closeDoc);
  if (d.upload) renderUploadPreview(d);
}
function closeDoc() { leave($('#doc-view')); }

async function renderUploadPreview(d) {
  const box = $('#up-prev'); if (!box) return;
  box.dataset.docId = d.id;
  const url = await fileUrl(d.id);
  if (!box.isConnected || box.dataset.docId !== d.id) return;
  if (!url) { box.innerHTML = `<div class="pdf-box">${t('Файл не найден на этом устройстве')}</div>`; return; }
  if (d.mime && d.mime.startsWith('image/')) { box.innerHTML = `<img src="${url}" alt="">`; return; }
  try {
    const pdf = await openPdf({ url });
    if (!box.isConnected || box.dataset.docId !== d.id) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = box.clientWidth || 340;
    const renderRange = async (from, to) => {
      for (let num = from; num <= to; num++) {
        const page = await pdf.getPage(num);
        if (!box.isConnected || box.dataset.docId !== d.id) return;
        const vp0 = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: (width * dpr) / vp0.width });
        const c = document.createElement('canvas');
        c.width = vp.width; c.height = vp.height;
        c.className = 'pdf-page';
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        if (!box.isConnected || box.dataset.docId !== d.id) return;
        if (num === 1) box.innerHTML = '';
        box.appendChild(c);
        if (pdf.numPages > 1) {
          const cap = document.createElement('div');
          cap.className = 'pdf-page-num';
          cap.textContent = t('Страница {0} из {1}', num, pdf.numPages);
          box.appendChild(cap);
        }
      }
    };
    const batch = Math.min(pdf.numPages, 5);
    await renderRange(1, batch);
    if (pdf.numPages > batch && box.isConnected && box.dataset.docId === d.id) {
      const more = document.createElement('button');
      more.className = 'btn';
      more.type = 'button';
      more.textContent = t('Показать ещё страницы ({0})', pdf.numPages - batch);
      more.onclick = async () => {
        more.disabled = true;
        await renderRange(batch + 1, pdf.numPages);
        more.remove();
      };
      box.appendChild(more);
    }
  } catch (e) {
    if (box.isConnected && box.dataset.docId === d.id) {
      const hint = navigator.onLine === false ? `<br><small>${t('Нет интернета для первой загрузки просмотрщика PDF')}</small>` : '';
      box.innerHTML = `<div class="pdf-box">PDF · ${esc(d.fileName || '')}${hint}</div>`;
    }
  }
}

/* ---------- ЧАТ (интерфейс сохранён, временно недоступен) ---------- */
function openChat() {
  const c = $('#chat');
  if (!isOpen(c)) { show(c); pushBack(closeChat); }
}
function closeChat() { leave($('#chat')); }
$$('[data-open-chat]').forEach(b => b.addEventListener('click', () => { haptic(); openChat(); }));
$('#chat-close').addEventListener('click', goBack);
$('#chat-to-search').addEventListener('click', () => {
  haptic();
  goBack();
  if (tab !== 'summary') setTab('summary');
  setTimeout(() => $('#summary-search').focus(), 240);
});
$('#composer').addEventListener('submit', e => e.preventDefault());

/* ---------- шторки (sheets) ---------- */
let sheetCleanup = null;
function runSheetCleanup() {
  if (sheetCleanup) { try { sheetCleanup(); } catch (e) { /* ignore */ } sheetCleanup = null; }
}
function openSheet(html, onClick, onClose) {
  runSheetCleanup();
  sheetCleanup = onClose || null;
  const sh = $('#sheet'), bd = $('#sheet-backdrop');
  const wasOpen = isOpen(sh);
  sh.innerHTML = `<div class="grab"></div>${html}`;
  show(sh); show(bd);
  sh.onclick = onClick || null;
  if (!wasOpen) pushBack(closeSheet);
}
function closeSheet() {
  runSheetCleanup();
  leave($('#sheet'));
  leave($('#sheet-backdrop'));
}
$('#sheet-backdrop').addEventListener('click', goBack);

const confirmBox = async text => window.confirm(text);

/* ---------- настройки ---------- */
$$('[data-open-settings]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); haptic(); openSettings(); }));
function openSettings() {
  const st = S();
  openSheet(`<h3>${t('Настройки')}</h3>
    <div class="list">
      <button class="list-item" data-s="family"><span class="avatar">${esc(nameOf(member())[0])}</span><span class="li-main">${t('Профили семьи')}<small>${t('Сейчас:')} ${esc(nameOf(member()))} · ${t('всего')} ${st.members.length}</small></span>›</button>
    </div>
    <div class="list">
      ${isInstalled() ? '' : `<button class="list-item" data-s="install"><span class="li-main">${t('Установить на телефон')}<small>${t('Иконка на экране и работа без интернета')}</small></span>›</button>`}
      <button class="list-item" data-s="backup"><span class="li-main">${t('Резервная копия')}<small>${t('Сохранить архив или восстановить на новом телефоне')}</small></span>›</button>
    </div>
    <div class="list"><div class="list-item"><span class="li-main">${t('Язык')}</span>
      <span class="seg" role="group">${[['ru', 'Русский'], ['en', 'English']].map(([id, n]) => `<button data-lang="${id}" aria-pressed="${lang() === id}">${n}</button>`).join('')}</span></div>
      <div class="list-item"><span class="li-main">${t('Тема')}</span>
      <span class="seg" role="group">${[['dark', t('Тёмная')], ['light', t('Светлая')]].map(([id, n]) => `<button data-theme-set="${id}" aria-pressed="${theme() === id}">${n}</button>`).join('')}</span></div></div>
    <div class="list">
      <button class="list-item" data-s="privacy"><span class="li-main">${t('Данные и приватность')}<small>${t('Где хранятся документы')}</small></span>›</button>
      <button class="list-item" data-s="reset"><span class="li-main" style="color:var(--danger)">${t('Сбросить всё')}<small>${t('Чистый профиль и пример, как при первом запуске')}</small></span></button>
    </div>`, async e => {
    const l = e.target.closest('[data-lang]');
    if (l) { if (l.dataset.lang !== lang()) switchLang(l.dataset.lang); return; }
    const th = e.target.closest('[data-theme-set]');
    if (th) { if (th.dataset.themeSet !== theme()) switchTheme(th.dataset.themeSet); return; }
    const b = e.target.closest('[data-s]'); if (!b) return;
    const s = b.dataset.s;
    if (s === 'family') openFamily();
    if (s === 'install') openInstall();
    if (s === 'backup') openBackup();
    if (s === 'privacy') openSheet(`<h3>${t('Данные и приватность')}</h3>
      <div class="list"><div class="list-item"><div class="li-main">${t('Все документы и профили хранятся')} <b>${t('только на этом устройстве')}</b> ${t('в памяти приложения (IndexedDB). Никуда не отправляются.')}</div></div>
      <div class="list-item"><div class="li-main">${t('Если удалить приложение или очистить данные браузера, архив пропадёт. Сохраняйте резервную копию: Настройки → «Резервная копия».')}</div></div>
      <div class="list-item"><div class="li-main">${t('Aira не ставит диагнозы, не толкует анализы и не даёт медицинских рекомендаций. Она только хранит, находит и собирает ваши документы.')}</div></div>
      <div class="list-item"><div class="li-main">${t('Демо-профиль «Студент Студентович» вымышлен.')}</div></div></div>`);
    if (s === 'reset') {
      if (!(await confirmBox(t('Удалить все профили и документы с этого устройства? Вернуть их можно только из резервной копии.')))) return;
      if (selectMode) exitSelectMode(true);
      await resetAll();
      while (backStack.length) goBack();
      render(); toast(t('Всё сброшено'));
    }
  });
}

const theme = () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
function switchTheme(id) {
  haptic();
  if (id === 'light') document.documentElement.dataset.theme = 'light'; else delete document.documentElement.dataset.theme;
  $('meta[name="theme-color"]').content = id === 'light' ? '#f3f3f5' : '#000000';
  $('meta[name="apple-mobile-web-app-status-bar-style"]').content = id === 'light' ? 'default' : 'black';
  try { localStorage.setItem('aira.theme', id); } catch (e) { /* ignore */ }
  openSettings();
}

function switchLang(l) {
  haptic(); setLang(l);
  render(); renderInstallCard();
  if (zoneOpen) $('#zone-title').textContent = zoneOpen === '__none' ? t('Без зоны') : zoneName(zoneOpen);
  openSettings();
}

/* ---------- установка на телефон (ненавязчивый баннер в Сводке + пункт в Настройках) ---------- */
async function runInstall() { if (await install()) toast(t('Aira появится на экране телефона')); }
function installSteps() {
  const steps = isIOS()
    ? [t('Откройте эту страницу в <b>Safari</b>'), t('Нажмите кнопку <b>«Поделиться»</b> (квадрат со стрелкой)'), t('Выберите <b>«На экран „Домой“»</b> и нажмите «Добавить»')]
    : [t('Откройте эту страницу в <b>Chrome</b>'), t('Нажмите меню <b>⋮</b> справа вверху'), t('Выберите <b>«Установить приложение»</b> или «Добавить на главный экран»')];
  return `<ol class="steps">${steps.map(x => `<li>${x}</li>`).join('')}</ol>
    ${isIOS() ? `<p class="disclaimer">${t('На iPhone архив в Safari и в установленном приложении раздельный. Сначала установите Aira, потом добавляйте документы. Уже добавленные можно перенести резервной копией.')}</p>` : ''}`;
}
function openInstall() {
  if (canPrompt()) return runInstall();
  openSheet(`<h3>${t('Установить Aira')}</h3>${installSteps()}`);
}
function renderInstallCard() {
  let hidden = false;
  try { hidden = localStorage.getItem('aira.install.hidden') === '1'; } catch (e) { /* ignore */ }
  $('#install-card').innerHTML = isInstalled() || hidden ? '' : `<div class="install-card">
    <span class="li-main">${t('Установите Aira на телефон')}<small>${t('Откроется и без интернета')}</small></span>
    <button class="btn primary" data-i="go">${t('Установить')}</button><button class="x" data-i="hide" aria-label="${t('Скрыть')}">✕</button></div>`;
}
$('#install-card').addEventListener('click', e => {
  const b = e.target.closest('[data-i]'); if (!b) return;
  if (b.dataset.i === 'go') return openInstall();
  try { localStorage.setItem('aira.install.hidden', '1'); } catch (err) { /* ignore */ }
  renderInstallCard();
});
onInstallChange(() => renderInstallCard());

/* ---------- резервная копия ---------- */
function openBackup() {
  openSheet(`<h3>${t('Резервная копия')}</h3>
    <form class="form" id="bform">
      <label>${t('Придумайте пароль, не короче 8 символов')}<input name="p1" type="password" minlength="8" required autocomplete="new-password"></label>
      <label>${t('Повторите пароль')}<input name="p2" type="password" minlength="8" required autocomplete="new-password"></label>
      <button class="btn primary" type="submit">${t('Сохранить копию')}</button>
    </form>
    <p class="disclaimer">${t('Все документы и профили сохранятся в один зашифрованный файл. Без пароля файл не открыть, восстановить пароль нельзя.')}</p>
    <div class="list" style="margin-top:14px"><button class="list-item" data-b="restore"><span class="li-main">${t('Восстановить из копии')}<small>${t('Заменит документы на этом устройстве')}</small></span>›</button></div>`, e => {
    if (e.target.closest('[data-b="restore"]')) { const i = $('#backup-input'); i.value = ''; i.click(); }
  });
  $('#bform').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target); const btn = e.target.querySelector('button');
    if (f.get('p1') !== f.get('p2')) return toast(t('Пароли не совпадают'));
    btn.disabled = true; btn.textContent = t('Шифрую…');
    try {
      const url = URL.createObjectURL(await makeBackup(f.get('p1')));
      const a = document.createElement('a');
      a.href = url; a.download = `aira-${iso(new Date())}.aira`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      track('backup', { action: 'export', docs: S().docs.length });
      hapticOk(); goBack(); toast(t('Копия готова. Не забудьте пароль'), 3500);
    } catch (err) {
      console.error(err); btn.disabled = false; btn.textContent = t('Сохранить копию'); toast(t('Не удалось создать копию'));
    }
  };
}
$('#backup-input').addEventListener('change', e => { const f = e.target.files[0]; if (f) openRestore(f); });
function openRestore(file) {
  openSheet(`<h3>${t('Восстановить архив')}</h3>
    <form class="form" id="rform">
      <label>${t('Пароль от копии «')}${esc(file.name)}»<input name="p" type="password" required autocomplete="off"></label>
      <button class="btn red" type="submit">${t('Заменить архив')}</button>
    </form>
    <p class="disclaimer">${t('Документы на этом устройстве будут заменены данными из копии.')}</p>`);
  $('#rform').onsubmit = async e => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    const pass = new FormData(e.target).get('p');
    btn.disabled = true; btn.textContent = t('Восстанавливаю…');
    try {
      const n = await restoreBackup(file, pass);
      if (selectMode) exitSelectMode(true);
      track('backup', { action: 'restore', docs: n });
      while (backStack.length) goBack();
      render(); hapticOk(); toast(`${t('Архив восстановлен:')} ${n} ${plural(n, t('документ'), t('документа'), t('документов'))}`, 3500);
    } catch (err) {
      btn.disabled = false; btn.textContent = t('Заменить архив');
      toast(err.message === 'password' ? t('Неверный пароль или файл повреждён') : err.message === 'format' ? t('Это не копия Aira') : t('Не удалось восстановить'), 3500);
    }
  };
}

/* ---------- семья (без лимитов) ---------- */
function openFamily() {
  const st = S();
  openSheet(`<h3>${t('Профили')}</h3>
    <div class="list">${st.members.map(m => `<div class="member-row"><button class="list-item" data-m="${m.id}">
      <span class="avatar">${esc(nameOf(m)[0])}</span>
      <span class="li-main">${esc(nameOf(m))}<small>${esc(t(m.relation || ''))}${m.age ? ` · ${m.age} ${plural(m.age, t('год'), t('года'), t('лет'))}` : ''} · ${st.docs.filter(d => d.memberId === m.id).length} ${t('док.')}</small></span>
      ${m.id === st.currentMemberId ? '<svg class="check" viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>' : ''}</button>
      <button class="m-edit" data-edit="${m.id}" aria-label="${esc(`${t('Изменить профиль')}: ${nameOf(m)}`)}"><svg viewBox="0 0 24 24"><path d="M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3"/></svg></button></div>`).join('')}</div>
    <button class="btn" data-m="__add" style="width:100%">${t('+ Добавить члена семьи')}</button>`, e => {
    const ed = e.target.closest('[data-edit]');
    if (ed) { haptic(); return openMemberForm(ed.dataset.edit); }
    const b = e.target.closest('[data-m]'); if (!b) return;
    if (b.dataset.m === '__add') return openMemberForm();
    st.currentMemberId = b.dataset.m; save(); haptic();
    if (zoneOpen) closeZone(true);
    if (selectMode) exitSelectMode(true);
    goBack(); render(); toast(`${t('Профиль:')} ${nameOf(member())}`);
  });
}

const RELATIONS = ['Сын', 'Дочь', 'Мама', 'Папа', 'Брат', 'Сестра', 'Партнёр', 'Другое'];
function openMemberForm(id, close) {
  const st = S(); const old = id ? member(id) : null;
  if (id && !old) return;
  const v = old || {};
  const rels = [...({ 'Я': ['Я'], 'Пример': ['Пример', 'Я'] }[v.relation] || []), ...RELATIONS];
  openSheet(`<h3>${old ? t('Изменить профиль') : t('Новый профиль')}</h3>
    <form class="form" id="mform">
      <label>${t('Имя и фамилия')}<input name="name" required value="${esc(v.name || '')}" placeholder="${t('Например, Маша Студентович')}"></label>
      <label>${t('Кем приходится')}<select name="relation">${rels.map(r => `<option value="${r}" ${r === v.relation ? 'selected' : ''}>${t(r)}</option>`).join('')}</select></label>
      <div class="row3"><label>${t('Возраст')}<input name="age" type="number" inputmode="numeric" min="0" max="120" value="${esc(v.age || '')}"></label>
      <label>${t('Рост, см')}<input name="height" type="number" inputmode="numeric" value="${esc(v.height || '')}"></label>
      <label>${t('Вес, кг')}<input name="weight" type="number" inputmode="numeric" value="${esc(v.weight || '')}"></label></div>
      <button class="btn primary" type="submit">${t('Сохранить')}</button>
      ${old && !close && st.members.length > 1 ? `<button class="btn danger" type="button" id="m-del">${t('Удалить профиль')}</button>` : ''}
    </form>
    ${old && st.members.length < 2 ? `<p class="disclaimer">${t('Это единственный профиль, поэтому удалить его нельзя.')}</p>` : ''}`);
  $('#mform').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const name = String(f.get('name') || '').trim(); if (!name) return;
    const data = { name, relation: f.get('relation'), age: +f.get('age') || null, height: +f.get('height') || null, weight: +f.get('weight') || null };
    if (old) {
      Object.assign(old, data); if (data.relation !== 'Пример') delete old.example;
      save(); hapticOk(); render(); close ? goBack() : openFamily(); return toast(t('Сохранено'));
    }
    const m = { id: uid('m'), ...data };
    st.members.push(m); st.currentMemberId = m.id; save(); hapticOk();
    if (selectMode) exitSelectMode(true);
    goBack(); render(); toast(`${t('Добавлен профиль:')} ${name}`);
  };
  const del = $('#m-del');
  if (del) del.onclick = async () => {
    const n = st.docs.filter(d => d.memberId === id).length;
    if (!(await confirmBox(t('Удалить профиль «{0}»? Вместе с ним удалятся его документы ({1}). Вернуть их можно только из резервной копии.', nameOf(old), n)))) return;
    if (zoneOpen && id === st.currentMemberId) closeZone(true);
    if (selectMode) exitSelectMode(true);
    if (!removeMember(id)) return;
    hapticOk(); render(); openFamily(); toast(t('Профиль удалён'));
  };
}

/* ---------- редактирование документа ---------- */
function openEditDoc(id) {
  const d = doc(id); if (!d) return;
  const st = S();
  openSheet(`<h3>${t('Документ')}</h3>
    <form class="form" id="dform">
      <label>${t('Название')}<input name="title" value="${esc(d.title)}" required></label>
      <div class="row2">
        <label>${t('Тип')}<select name="category">${GROUPS.map(g => `<optgroup label="${esc(g.name)}">${g.cats.map(cid => CATEGORIES.find(c => c.id === cid)).map(c => `<option value="${c.id}" ${c.id === d.category ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>
        <label>${t('Дата')}<input name="date" type="date" value="${esc(d.date || '')}"></label>
      </div>
      <label>${t('Клиника')}<input name="clinic" value="${esc(d.clinic || '')}" placeholder="${t('Например, HELIX')}"></label>
      <div class="row2">
        <label>${t('Зона тела')}<select name="zone"><option value="">—</option>${ZONES.map(z => `<option value="${z.id}" ${z.id === d.zone ? 'selected' : ''}>${esc(z.name)}</option>`).join('')}</select></label>
        <label>${t('Профиль')}<select name="memberId">${st.members.map(m => `<option value="${m.id}" ${m.id === d.memberId ? 'selected' : ''}>${esc(firstName(m) || nameOf(m))}</option>`).join('')}</select></label>
      </div>
      <button class="btn primary" type="submit">${t('Сохранить')}</button>
    </form>`);
  $('#dform').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    Object.assign(d, {
      title: f.get('title').trim() || d.title,
      category: f.get('category'),
      date: f.get('date') || d.date,
      clinic: f.get('clinic').trim(),
      zone: f.get('zone') || null,
      memberId: f.get('memberId'),
    });
    save(); hapticOk(); goBack();
    if (isOpen($('#doc-view'))) openDoc(id);
    render(); toast(t('Сохранено'));
  };
}

/* ---------- поделиться медкартой с экрана Профиль ---------- */
function openProfileShare() {
  const docs = docsOf().slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  if (!docs.length) return toast(t('В этом профиле пока нет документов'));
  openSheet(`<h3>${t('Поделиться с врачом')}</h3><div class="list">
    <button class="list-item" data-ps="pick"><span class="li-main">${t('Выбрать документы в «Сводке»')}<small>${t('Отметьте нужные файлы и соберите один PDF')}</small></span>›</button>
    <button class="list-item" data-ps="all"><span class="li-main">${t('Отправить все документы ({0})', docs.length)}<small>${t('Склеит в один файл «Подборка для врача.pdf»')}</small></span>›</button>
  </div>`, async e => {
    const b = e.target.closest('[data-ps]'); if (!b) return;
    const act = b.dataset.ps;
    if (act === 'pick') {
      goBack();
      setTab('summary');
      enterSelectMode();
      return;
    }
    if (act === 'all') {
      const main = b.querySelector('.li-main');
      const orig = main.innerHTML;
      b.disabled = true;
      main.textContent = t('Собираю PDF…');
      const problems = [];
      try {
        const res = await exportBundlePdf(docs, {
          onProblem: d => problems.push(d),
          onStage: stage => { if (stage === 'share') main.textContent = t('Открываю отправку…'); },
        });
        if (res === 'cancelled') {
          b.disabled = false;
          main.innerHTML = orig;
          return;
        }
        goBack();
        hapticOk();
        bundleToast(res, problems);
      } catch (err) {
        console.error(err);
        b.disabled = false;
        main.innerHTML = orig;
        toast(err && err.message === 'offline' ? t('Нет интернета для первой загрузки сборки PDF') : t('Не удалось собрать PDF'), 3400);
      }
    }
  });
}
$$('[data-share]').forEach(b => b.addEventListener('click', () => { haptic(); openProfileShare(); }));

/* ---------- старт ---------- */
const offerUpdate = () => startOffline(apply => toast(t('Есть новая версия. Нажмите, чтобы обновить'), 15000, apply));

// архив не прочитался: закрываем приложение экраном с повтором и ничего не записываем поверх
function showLoadError() {
  const el = document.createElement('section');
  el.className = 'overlay load-error';
  el.setAttribute('role', 'alert');
  el.innerHTML = `<h2>${t('Не удалось открыть архив')}</h2>
    <p>${t('Документы не удалены и не изменены. Закройте другие вкладки с Aira и попробуйте ещё раз.')}</p>
    <button type="button" class="btn primary">${t('Попробовать ещё раз')}</button>`;
  el.querySelector('button').onclick = () => location.reload();
  $('#app').appendChild(el);
}

async function start() {
  setSaveErrorHandler(() => toast(t('Не удалось сохранить данные на устройстве'), 3500));
  try { await initStore(); } catch (e) {
    console.error('archive load failed', e);
    showLoadError();
    return offerUpdate();
  }
  body2d = createBody2D($('#body-stage'), { onZone: openZone });
  const openParam = new URLSearchParams(location.search).get('open');
  $$('.tabbar button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  render();
  renderInstallCard();
  if (openParam === 'chat') openChat();
  else if (openParam === 'search') setTimeout(() => $('#summary-search').focus(), 100);
  offerUpdate();
}
start();
