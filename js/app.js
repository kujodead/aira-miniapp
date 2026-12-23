import { S, save, uid, member, doc, docsOf, isFav, toggleFav, plan, removeMember, nameOf, filesUsed, familyUsed, resetAll, PLANS, CATEGORIES, GROUPS, groupOf, ZONES,
  catName, zoneName, idbPut, idbDel, fileUrl } from './store.js';
import { analyze, guessMeta, detectMember, ru, iso, pad } from './search.js';
import { card, paper, metaGrid, esc } from './docviews.js';
import { isInstalled, isIOS, canPrompt, install, onInstallChange, keepStorage, startOffline } from './pwa.js';
import { makeBackup, restoreBackup } from './backup.js';
import { t, lang, setLang, collectStatic } from './i18n.js';

collectStatic(document.getElementById('app'));

/* ---------- тактильный отклик (Android) ---------- */
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
const haptic = () => buzz(8);
const hapticOk = () => buzz([12, 40, 12]);

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const plural = (n, a, b, c) => { if (lang() === 'en') return t(n === 1 ? a : c); const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };
const nowLocal = () => { const d = new Date(); return `${iso(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const hhmm = s => s ? s.slice(11, 16) : '';
const firstName = m => m ? m.name.split(' ')[0] : '';
const nameGen = m => { const f = firstName(m); if (lang() === 'en') return f + '’s'; return /а$/.test(f) ? f.slice(0, -1) + 'ы' : /я$/.test(f) ? f.slice(0, -1) + 'и' : f + 'а'; };

function toast(msg, ms = 2400, onClick = null) {
  const el = $('#toast');
  el.onclick = onClick;
  el.textContent = msg; el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (el.hidden = true), ms);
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
// Пока открыт экран поверх, в истории лежит одна запись-«страж»:
// системное «Назад» снимает её и закрывает верхний экран, а не всё приложение.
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

/* ---------- табы ---------- */
let tab = 'profile';
function setTab(next) {
  if (next === tab) return;
  if (zoneOpen) closeZone(true);
  tab = next;
  $$('.screen').forEach(s => {
    s.hidden = s.dataset.tab !== next;
    s.classList.remove('tab-in');
    if (!s.hidden) { void s.offsetWidth; s.classList.add('tab-in'); }
  });
  $$('.tabbar button').forEach(b => b.classList.toggle('active', b.dataset.tab === next));
  body3d && body3d.setActive(next === 'profile');
  haptic();
  render();
}
$$('.tabbar [data-tab]').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));

function render() {
  if (tab === 'profile') renderProfile();
  if (tab === 'summary') renderSummary();
}

/* ---------- ПРОФИЛЬ ---------- */
let body3d = null;
let zoneOpen = null;

function zoneStats(memberId) {
  const st = S();
  const res = {};
  for (const z of ZONES) {
    const docs = st.docs.filter(d => d.memberId === memberId && d.zone === z.id).length;
    const ev = st.events.filter(e => e.memberId === memberId && e.zone === z.id).length;
    const nt = st.notes.filter(n => n.memberId === memberId && n.zone === z.id).length;
    if (docs + ev + nt) res[z.id] = docs + ev + nt;
  }
  return res;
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
  $('#p-meta').textContent = m ? [m.age && `${m.age} ${plural(m.age, t('год'), t('года'), t('лет'))}`, m.weight && `${m.weight}${lang() === 'en' ? ' ' : ''}${t('кг')}`, m.height && `${m.height} ${t('см')}`].filter(Boolean).join(' • ') : '';
  if (!m.name) $('#p-meta').innerHTML = `<button class="fill-btn">${t('Заполнить профиль')}</button>`;
  const stats = zoneStats(m.id);
  body3d && body3d.setZones(Object.keys(stats));
  $('#zone-chips').innerHTML = Object.keys(stats).length
    ? ZONES.filter(z => stats[z.id]).map(z => `<button class="chip" data-zone="${z.id}"><span class="dot"></span>${z.name}<span class="count">${stats[z.id]}</span></button>`).join('')
    : `<span class="chip">${t('Загрузите документы — зоны появятся на теле')}</span>`;
  if (zoneOpen) renderZonePanel(zoneOpen);
}

$('#zone-chips').addEventListener('click', e => { const b = e.target.closest('[data-zone]'); if (b) openZone(b.dataset.zone); });
$('#zone-back').addEventListener('click', goBack);
$('#member-switch').addEventListener('click', () => openFamily());
$('#p-meta').addEventListener('click', e => { if (e.target.closest('.fill-btn')) { haptic(); openMemberForm(member().id, true); } });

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
  zt.textContent = zoneName(id);
  const panel = $('#zone-panel');
  show(panel);
  panel.scrollTop = 0;
  renderZonePanel(id);
  body3d && body3d.focus(id);
  if (!wasOpen) pushBack(closeZoneBack);
}
function closeZoneBack() { closeZone(false); }
function closeZone(silent) {
  if (silent) dropBack(closeZoneBack);
  zoneOpen = null;
  const scr = $('#screen-profile');
  const panel = $('#zone-panel');
  if (!silent && !panel.hidden) {
    // панель гаснет и схлопывается, а 3D-область плавно растягивается обратно
    leave(panel, 520);
  } else {
    panel.hidden = true;
  }
  scr.classList.remove('zone-mode');
  $('#zone-back').hidden = true;
  $('#member-switch').hidden = false;
  fitName();
  $('#p-meta').hidden = false;
  $('#zone-title').hidden = true;
  body3d && body3d.reset();
}

function renderZonePanel(id) {
  const st = S(); const m = member();
  const events = st.events.filter(e => e.memberId === m.id && e.zone === id)
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
  const notes = st.notes.filter(n => n.memberId === m.id && n.zone === id).sort((a, b) => b.date.localeCompare(a.date));
  const docs = st.docs.filter(d => d.memberId === m.id && d.zone === id).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const today = iso(new Date());
  const status = e => e.status === 'unscheduled' || !e.date ? t('не запланировано') : ru(e.date);
  const cls = e => e.status === 'unscheduled' || !e.date ? '' : (e.status === 'planned' || e.date > today) ? 'planned' : 'done';
  $('#zone-panel').innerHTML = `
    ${events.length ? `<div class="timeline">${events.map(e => `<div class="tl-item ${cls(e)}"><div class="tl-title">${esc(e.title)}</div><div class="tl-date">${status(e)}</div></div>`).join('')}</div>` : ''}
    ${docs.length ? `<div class="file-row">${docs.map(d => `<button class="file-pill" data-doc="${d.id}">
        <span class="ficon" data-ext="${d.upload && d.mime && d.mime.startsWith('image/') ? 'IMG' : 'PDF'}"></span>
        <span><b>${esc(d.fileName || d.title)}</b><small>${d.date ? ru(d.date) : ''} • ${esc(d.clinic || catName(d.category))}</small></span></button>`).join('')}</div>` : ''}
    ${notes.length ? `<div class="section-label">${t('Самочувствие')}</div><div class="timeline">${notes.map(n => `<div class="tl-item note"><div class="tl-title">${esc(n.text)}</div><div class="tl-date">${ru(n.date)} ${hhmm(n.date)}</div></div>`).join('')}</div>` : ''}
    ${!events.length && !docs.length && !notes.length ? `<div class="empty">${t('Здесь пока пусто')}</div>` : ''}
    <div class="dv-actions"><button class="btn" data-action="note-zone">${t('Записать самочувствие')}</button></div>`;
}
$('#zone-panel').addEventListener('click', e => {
  const d = e.target.closest('[data-doc]'); if (d) return openDoc(d.dataset.doc);
  if (e.target.closest('[data-action="note-zone"]')) openChat(`${t('Зафиксируй:')} ${zoneName(zoneOpen).toLowerCase()} — `);
});

async function initBody() {
  try {
    const { createBody } = await import('./body3d.js');
    body3d = createBody($('#body-stage'), { onZone: openZone, light: theme() === 'light' });
    $('#body-loading').remove();
    renderProfile();
  } catch (e) {
    console.error(e);
    $('#body-loading').textContent = t('3D недоступно — выберите зону ниже');
  }
}

/* ---------- СВОДКА ---------- */
let groupFilter = 'all';
const chev = '<svg class="chev" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg>';
function renderSummary() {
  const m = member();
  $('#summary-member').innerHTML = `${esc(nameOf(m))} ${chev}`;
  const recent = Date.now() - 1000 * 60 * 60 * 24;
  const docs = docsOf().slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const favs = docs.filter(d => isFav(d.id));
  const inGroup = g => docs.filter(d => g.cats.includes(d.category));
  const present = GROUPS.filter(g => inGroup(g).length);
  const valid = ['all', 'fav', ...present.map(g => g.id)];
  if (!valid.includes(groupFilter)) groupFilter = 'all';

  const tabs = [{ id: 'all', name: t('Все'), n: docs.length }, { id: 'fav', name: t('★ Избранное'), n: favs.length },
    ...present.map(g => ({ id: g.id, name: g.name, n: inGroup(g).length }))];
  $('#cat-tabs').innerHTML = tabs.map(x =>
    `<button data-group="${x.id}" class="${x.id === groupFilter ? 'active' : ''}">${x.name}<span class="n">${x.n}</span></button>`).join('');

  const cards = list => `<div class="doc-grid">${list.map(d => card(d, { fav: isFav(d.id), isNew: d.uploadedAt && d.uploadedAt > recent })).join('')}</div>`;
  const empty = text => `<div class="empty"><span class="orb orb-sm"></span><br>${text}</div>`;
  let html;
  if (!docs.length) html = empty(t('Документов пока нет.<br>Нажмите «+», чтобы добавить фото или PDF.'));
  else if (groupFilter === 'all') {
    html = present.map(g => {
      const list = inGroup(g);
      return `<section class="group"><div class="group-head"><h2>${g.name}</h2><span class="n">${list.length}</span>
        <button data-group="${g.id}">${t('Все ›')}</button></div>${cards(list)}</section>`;
    }).join('');
  } else if (groupFilter === 'fav') {
    html = favs.length ? cards(favs) : empty(t('Отмечайте важные документы звёздочкой —<br>они будут здесь под рукой на приёме у врача.'));
  } else {
    html = cards(inGroup(GROUPS.find(g => g.id === groupFilter)));
  }
  $('#doc-list').innerHTML = html;
  hydrate($('#doc-list'));
}
function setGroup(id) {
  groupFilter = id; haptic(); renderSummary();
  $('#summary-scroll').scrollTop = 0;
  const b = $(`#cat-tabs [data-group="${id}"]`);
  b && b.scrollIntoView({ inline: 'center', behavior: 'smooth', block: 'nearest' });
}
$('#cat-tabs').addEventListener('click', e => { const b = e.target.closest('[data-group]'); if (b) setGroup(b.dataset.group); });
$('#doc-list').addEventListener('click', e => { const b = e.target.closest('.group-head [data-group]'); if (b) setGroup(b.dataset.group); });
$('#summary-member').addEventListener('click', () => openFamily());
$('#summary-add').addEventListener('click', () => { haptic(); openAdd(); });

/* ---------- «+»: выбор, что добавить ---------- */
const ICON = {
  photo: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M4 17l5-4 3 2 4-4 4 4"/></svg>',
  file: '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 18v-6M9 15l3-3 3 3"/></svg>',
  camera: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M5 4h10l4 4v12H5z"/><path d="M8 12h8M8 16h5"/></svg>',
};
function openAdd() {
  openSheet(`<h3>${t('Добавить')}</h3><div class="list">
    <button class="list-item" data-add="file"><span class="avatar ic">${ICON.file}</span><span class="li-main">${t('Загрузить документ')}<small>${t('Фото, скан или PDF с телефона')}</small></span></button>
    <button class="list-item" data-add="camera"><span class="avatar ic">${ICON.camera}</span><span class="li-main">${t('Сфотографировать')}<small>${t('Снять бумажный документ камерой')}</small></span></button>
    <button class="list-item" data-add="note"><span class="avatar ic">${ICON.note}</span><span class="li-main">${t('Записать самочувствие')}<small>${t('«Болела голова вечером»')}</small></span></button>
  </div>`, e => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    const a = b.dataset.add;
    goBack();
    if (a === 'file') pickFile();
    if (a === 'camera') pickFile('camera');
    if (a === 'note') openChat(t('Зафиксируй: '));
  });
}

// «+» в чате: только загрузка документа
function openAttach() {
  const row = (kind, icon, name, hint) => `<button class="list-item" data-pick="${kind}"><span class="avatar ic">${icon}</span><span class="li-main">${name}<small>${hint}</small></span></button>`;
  openSheet(`<h3>${t('Загрузить документ')}</h3><div class="list">
    ${row('photo', ICON.photo, t('Фото'), t('Выбрать из галереи'))}
    ${row('pdf', ICON.file, t('Документ'), t('PDF с телефона'))}
    ${row('camera', ICON.camera, t('Сделать новое фото'), t('Снять бумажный документ камерой'))}
  </div>`, e => {
    const b = e.target.closest('[data-pick]'); if (!b) return;
    goBack(); pickFile(b.dataset.pick);
  });
}

document.addEventListener('click', e => {
  const c = e.target.closest('.doc-card[data-doc]');
  if (c) openDoc(c.dataset.doc);
});

/* ---------- ДОКУМЕНТ ---------- */
function openDoc(id) {
  const d = doc(id); if (!d) return;
  haptic();
  const v = $('#doc-view');
  const wasOpen = isOpen(v);
  const evs = S().events.filter(e => (e.docIds || []).includes(id));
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
      ${evs.length ? `<div class="section-label">${t('Связано с событиями')}</div><div class="list">${evs.map(e => `<div class="list-item"><div class="li-main">${esc(e.title)}<small>${e.date ? ru(e.date) : t('не запланировано')}</small></div></div>`).join('')}</div>` : ''}
      <div class="dv-actions">
        <button class="btn" data-act="share">${t('Поделиться')}</button>
        ${d.upload ? `<button class="btn danger" data-act="del">${t('Удалить')}</button>` : ''}
      </div>
      <p class="disclaimer">${t('Aira хранит и находит документы, но не толкует результаты и не даёт медицинских рекомендаций. Обсудите документ с вашим врачом.')}</p>
    </div>`;
  show(v);
  v.scrollTop = 0;
  v.onclick = async e => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    const act = a.dataset.act;
    if (act === 'back') goBack();
    if (act === 'fav') { const on = toggleFav(id); haptic(); toast(on ? t('Добавлено в избранное') : t('Убрано из избранного')); openDoc(id); render(); }
    if (act === 'edit') openEditDoc(id);
    if (act === 'share') shareText(docShareText(d));
    if (act === 'del') {
      const ok = await confirmBox(t('Удалить документ? Файл будет удалён с этого устройства.'));
      if (!ok) return;
      const st = S();
      st.docs = st.docs.filter(x => x.id !== id);
      st.favorites = st.favorites.filter(x => x !== id);
      save(); idbDel(id).catch(() => {});
      goBack(); render(); toast(t('Документ удалён'));
    }
  };
  if (!wasOpen) pushBack(closeDoc);
  if (d.upload) renderUploadPreview(d);
}
function closeDoc() { leave($('#doc-view')); }

async function renderUploadPreview(d) {
  const box = $('#up-prev'); if (!box) return;
  const url = await fileUrl(d.id);
  if (!url) { box.innerHTML = `<div class="pdf-box">${t('Файл не найден на этом устройстве')}</div>`; return; }
  if (d.mime && d.mime.startsWith('image/')) { box.innerHTML = `<img src="${url}" alt="">`; return; }
  try {
    const pdfjs = await loadPdfJs();
    const pdf = await pdfjs.getDocument({ url, isEvalSupported: false }).promise;
    const page = await pdf.getPage(1);
    const vp0 = page.getViewport({ scale: 1 });
    const scale = (box.clientWidth * 2) / vp0.width;
    const vp = page.getViewport({ scale });
    const c = document.createElement('canvas');
    c.width = vp.width; c.height = vp.height;
    c.style.cssText = 'width:100%;border-radius:10px;background:#fff';
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    box.innerHTML = '';
    box.appendChild(c);
    if (pdf.numPages > 1) box.insertAdjacentHTML('beforeend', `<p class="disclaimer">${t('Страница 1 из')} ${pdf.numPages}</p>`);
  } catch (e) {
    box.innerHTML = `<div class="pdf-box">PDF · ${esc(d.fileName || '')}</div>`;
  }
}

function docShareText(d) {
  const m = member(d.memberId);
  return `${d.title}\n${m && m.name ? m.name + '\n' : ''}${t('Дата')}: ${d.date ? ru(d.date) : '—'}\n${t('Клиника')}: ${d.clinic || '—'}`
    + (d.fields ? '\n\n' + d.fields.map(f => `${f.name}: ${f.value} ${f.unit} (${t('реф.')} ${f.ref})`).join('\n') : '')
    + (d.conclusion ? `\n\n${d.conclusion}` : '') + '\n\n' + t('— из Aira');
}

/* ---------- ЧАТ ---------- */
// искать предлагаем, только когда в профиле есть документы
const suggests = () => docsOf().length
  ? [t('Найди анализы крови в середине 2025'), t('Болела спина весь день, зафиксируй'), t('Покажи рецепты')]
  : [t('Болела спина весь день, зафиксируй'), t('Что ты умеешь?')];
const bulb = '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>';

function openChat(prefill) {
  const c = $('#chat');
  if (!isOpen(c)) { show(c); pushBack(closeChat); renderChat(); }
  if (typeof prefill === 'string') {
    const inp = $('#composer-input');
    inp.value = prefill; autoGrow(); inp.focus();
    inp.setSelectionRange(prefill.length, prefill.length);
  }
}
function closeChat() { leave($('#chat')); render(); }
$$('[data-open-chat]').forEach(b => b.addEventListener('click', e => { if (e.target.closest('[data-open-settings]')) return; haptic(); openChat(); }));
$('#chat-close').addEventListener('click', goBack);
let clears = 0;
$('#chat-clear').addEventListener('click', async () => {
  haptic();
  if (!(await confirmBox(t('Очистить чат? Документы и записи останутся.')))) return;
  clears++; S().chat = []; save(); renderChat();
});

function renderChat() {
  const st = S();
  const has = st.chat.length > 0;
  $('#chat').classList.toggle('compact', has);
  $('#chat-clear').disabled = !has;
  $('#suggests').innerHTML = has ? '' : suggests().map(s => `<button class="suggest" data-q="${esc(s)}">${bulb}${esc(s)}</button>`).join('');
  $('#messages').innerHTML = st.chat.map(msgHtml).join('');
  hydrate($('#messages'));
  scrollChat();
}
function scrollChat() { const s = $('#chat-scroll'); requestAnimationFrame(() => (s.scrollTop = s.scrollHeight)); }

function msgHtml(m) {
  const time = `<time>${hhmm(m.time)}</time>`;
  if (m.from === 'user' && m.kind === 'file') {
    const isImg = m.mime && m.mime.startsWith('image/');
    return `<div class="msg user"><div class="bubble file-bubble">
      <div class="fthumb">${isImg ? `<img data-file="${esc(m.fileId)}" alt="">` : '<div class="pdf-mini" style="font-size:14px">PDF</div>'}</div>
      <div><div class="fname">${esc(m.name)}</div><small>${(m.size / 1024 / 1024).toFixed(1)} MB</small>${time}</div></div></div>`;
  }
  if (m.from === 'user') return `<div class="msg user"><div class="bubble">${esc(m.text)}${time}</div></div>`;
  const docs = (m.docIds || []).map(doc).filter(Boolean);
  return `<div class="msg bot"><span class="orb orb-xs"></span><div class="bubble">${m.html}${time}</div></div>
    ${docs.length ? `<div class="results">${docs.map(d => card(d, { fav: isFav(d.id) })).join('')}</div>` : ''}
    ${m.chips && m.chips.length ? `<div class="msg-chips">${m.chips.map(c => `<button class="${c.primary ? 'primary' : ''}" data-chip="${esc(c.a)}">${esc(c.l)}</button>`).join('')}</div>` : ''}`;
}

function push(msg) {
  const st = S();
  msg.id = uid('m'); msg.time = msg.time || nowLocal();
  st.chat.push(msg);
  if (st.chat.length > 80) st.chat = st.chat.slice(-80);
  save();
  if (isOpen($('#chat'))) renderChat();
}

function typing() {
  $('#suggests').innerHTML = '';
  $('#chat').classList.add('compact');
  $('#messages').insertAdjacentHTML('beforeend', '<div class="msg bot" id="typing"><span class="orb orb-xs thinking"></span><div class="bubble typing"><i></i><i></i><i></i></div></div>');
  scrollChat();
  return () => { const el = $('#typing'); el && el.remove(); };
}
const wait = ms => new Promise(r => setTimeout(r, ms));

async function ask(text) {
  text = text.trim(); if (!text) return;
  push({ from: 'user', kind: 'text', text });
  const stop = typing(); const n = clears;
  await wait(450 + Math.random() * 450);
  stop();
  if (n !== clears) return; // чат очистили, пока Aira отвечала
  push(reply(text));
}

function reply(text) {
  const st = S();
  const a = analyze(text, st);
  const cur = member();

  if (a.intent === 'advice') return { from: 'bot', html:
    t('Я не даю медицинских советов и не толкую результаты — это может сделать только врач.\n\nНо я могу быстро найти нужные документы, чтобы показать их на приёме.'),
    chips: [{ l: t('Найти анализы крови'), a: t('q:Найди анализы крови') }, { l: t('Что ты умеешь?'), a: t('q:Что ты умеешь?') }] };

  if (a.intent === 'hello' || a.intent === 'help') return { from: 'bot', html:
    t('Привет{0}! Я Aira — храню твою медицинскую историю.\n\n• <b>Пришли фото или PDF</b> — я сохраню документ и разложу по полочкам\n• <b>Спроси</b>: «найди ЭКГ за прошлый год», «покажи рецепты»\n• <b>Запиши самочувствие</b>: «болела голова вечером, зафиксируй»\n\nЯ не ставлю диагнозы и не даю советов — только нахожу и показываю твои документы.', cur && cur.name ? ', ' + esc(firstName(cur)) : ''),
    chips: [{ l: t('Загрузить документ'), a: 'upload', primary: true }, ...(docsOf().length ? [{ l: t('Покажи рецепты'), a: `q:${t('Покажи рецепты')}` }] : [])] };

  if (a.intent === 'note') {
    const m = member(a.memberId) || cur;
    const n = { id: uid('n'), memberId: m.id, date: nowLocal(), zone: a.zone, text: a.text };
    st.notes.push(n); save(); hapticOk();
    return { from: 'bot', html:
      `${t('Записал в дневник самочувствия:')}\n«${esc(n.text)}»\n\n${t('Профиль')}: ${esc(nameOf(m))}${n.zone ? `\n${t('Зона')}: ${esc(zoneName(n.zone))}` : ''}\n${t('Время')}: ${ru(n.date)} ${hhmm(n.date)}`,
      chips: [...(n.zone ? [{ l: t('Открыть «{0}»', zoneName(n.zone)), a: `zone:${n.zone}:${m.id}` }] : []), { l: t('Отменить'), a: `undo-note:${n.id}` }] };
  }

  // поиск
  const m = member(a.memberId) || cur;
  const forWho = m.id !== cur.id ? t(' у {0}', esc(lang() === 'en' ? firstName(m) : nameGen(m))) : '';
  const when = a.time ? lang() === 'en' ? ` (${esc(a.time.label)})` : ` ${esc(/^(за|в) /.test(a.time.label) ? a.time.label : 'за ' + a.time.label)}` : '';
  const docs = a.docs.slice(0, 12);
  if (!docs.length && !a.notes.length) {
    return { from: 'bot', html: t('Ничего не нашёл{0}{1}.\n\nПопробуй по-другому: «анализ крови», «ЭКГ», «рецепты», «справки», или укажи период — «в 2025», «прошлым летом».', forWho, when),
      chips: [{ l: t('Показать все документы'), a: 'tab:summary' }, { l: t('Загрузить документ'), a: 'upload' }] };
  }
  let html = docs.length
    ? t('Нашёл {0} {1}{2}{3}:', docs.length, plural(docs.length, t('документ'), t('документа'), t('документов')), forWho, when) + '\n' + docs.slice(0, 6).map(d => `• <b>${esc(d.title)}</b> — ${esc(d.clinic || '')}, ${ru(d.date)}`).join('\n') + (docs.length > 6 ? '\n' + t('…и ещё {0}', docs.length - 6) : '')
    : t('Документов{0}{1} не нашёл.', forWho, when);
  if (a.notes.length) html += '\n\n' + t('Записи о самочувствии:') + '\n' + a.notes.slice(0, 5).map(n => `• ${ru(n.date)} — ${esc(n.text)}`).join('\n');
  const chips = [];
  if (m.id !== cur.id) chips.push({ l: t('Перейти в профиль {0}', nameGen(m)), a: `member:${m.id}` });
  if (a.zones[0]) chips.push({ l: t('Открыть «{0}»', zoneName(a.zones[0])), a: `zone:${a.zones[0]}:${m.id}` });
  return { from: 'bot', html, docIds: docs.map(d => d.id), chips };
}

// ввод
const inp = $('#composer-input');
function autoGrow() {
  inp.style.height = 'auto';
  inp.style.height = Math.min(inp.scrollHeight, 120) + 'px';
  $('#composer').classList.toggle('has-text', !!inp.value.trim());
}
inp.addEventListener('input', autoGrow);
inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#composer').requestSubmit(); } });
$('#composer').addEventListener('submit', e => {
  e.preventDefault();
  const v = inp.value; inp.value = ''; autoGrow();
  haptic(); ask(v);
});
$('#suggests').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) { haptic(); ask(b.dataset.q); } });
$('#messages').addEventListener('click', e => {
  const c = e.target.closest('[data-chip]'); if (c) chipAction(c.dataset.chip);
});

function chipAction(a) {
  haptic();
  const [kind, x, y] = a.split(':');
  const rest = a.slice(kind.length + 1);
  const st = S();
  if (kind === 'q') return ask(rest);
  if (kind === 'upload') return pickFile();
  if (kind === 'open') return openDoc(x);
  if (kind === 'edit') return openEditDoc(x);
  if (kind === 'plans') return openPlans();
  if (kind === 'tab') { while (backStack.length) goBack(); return setTab(x); }
  // профиль из старого сообщения могли удалить
  if ((kind === 'member' && !member(x)) || (kind === 'zone' && y && !member(y))) return toast(t('Этот профиль удалён'));
  if (kind === 'member') { st.currentMemberId = x; save(); render(); return toast(`${t('Профиль:')} ${nameOf(member())}`); }
  if (kind === 'zone') {
    if (y && y !== st.currentMemberId) { st.currentMemberId = y; save(); }
    while (backStack.length) goBack();
    setTab('profile'); renderProfile();
    return openZone(x);
  }
  if (kind === 'undo-note') {
    st.notes = st.notes.filter(n => n.id !== x); save();
    return push({ from: 'bot', html: t('Запись удалена.') });
  }
  if (kind === 'setcat') {
    const d = doc(x); if (!d) return;
    d.category = y;
    if (d.title === '\u0414\u043e\u043a\u0443\u043c\u0435\u043d\u0442' || d.title === 'Document') d.title = catName(y);
    save();
    return push({ from: 'bot', html: `${t('Готово')}: <b>${esc(d.title)}</b> → «${esc(catName(y))}».`, docIds: [d.id] });
  }
}

/* ---------- загрузка файлов ---------- */
// kind: any — фото и PDF, photo — галерея, pdf — документ, camera — новый снимок
function pickFile(kind = 'any') {
  const p = plan();
  if (filesUsed() >= p.files) {
    openChat();
    return push({ from: 'bot', html: t('На тарифе {0} можно хранить до {1} файлов — лимит исчерпан.', `<b>${p.name}</b>`, p.files), chips: [{ l: t('Тарифы'), a: 'plans', primary: true }] });
  }
  const inp = $(kind === 'camera' ? '#camera-input' : '#file-input');
  if (kind !== 'camera') inp.accept = { photo: 'image/*', pdf: 'application/pdf' }[kind] || 'image/*,application/pdf';
  inp.value = '';
  inp.click();
}
$('#attach-btn').addEventListener('click', () => { haptic(); openAttach(); });
$('#file-input').addEventListener('change', e => { const f = e.target.files[0]; if (f) handleFile(f); });
$('#camera-input').addEventListener('change', e => { const f = e.target.files[0]; if (f) handleFile(f); });

const PDFJS = new URL('vendor/pdf.min.mjs', document.baseURI).href;
const PDFJS_WORKER = new URL('vendor/pdf.worker.min.mjs', document.baseURI).href;
let pdfjsP; // isEvalSupported: false закрывает уязвимость CVE-2024-4367 этой версии pdf.js
function loadPdfJs() {
  if (!pdfjsP) pdfjsP = import(PDFJS).then(m => {
    m.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    return m;
  });
  return pdfjsP;
}
async function pdfText(file) {
  try {
    const pdfjs = await loadPdfJs();
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
    let out = '';
    for (let i = 1; i <= Math.min(pdf.numPages, 3); i++) {
      const pg = await pdf.getPage(i);
      const tc = await pg.getTextContent();
      out += tc.items.map(x => x.str).join(' ') + '\n';
    }
    return out;
  } catch (e) { console.warn('pdf text', e); return ''; }
}

async function handleFile(file) {
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  const isImg = file.type.startsWith('image/');
  if (!isPdf && !isImg) return toast(t('Поддерживаются фото и PDF'));
  if (file.size > 25 * 1024 * 1024) return toast(t('Файл больше 25 МБ'));
  openChat();
  const st = S();
  const id = uid('u');
  try { await idbPut(id, file); } catch (e) { console.warn(e); return toast(t('Не хватает места на телефоне, файл не сохранён')); }
  keepStorage();
  push({ from: 'user', kind: 'file', fileId: id, name: file.name, size: file.size, mime: isPdf ? 'application/pdf' : file.type });
  const stop = typing();
  const text = isPdf ? await pdfText(file) : '';
  await wait(600);
  const meta = guessMeta(text, file.name);
  const who = member(detectMember(`${file.name} ${text}`, st.members)) || member();
  const d = {
    id, memberId: who.id, category: meta.category, zone: meta.zone, title: meta.title, clinic: meta.clinic || '',
    date: meta.date || iso(new Date()), kind: 'upload', upload: true, mime: isPdf ? 'application/pdf' : file.type,
    fileName: file.name, size: file.size, text: text.slice(0, 5000), tags: [], uploadedAt: Date.now(),
  };
  st.docs.push(d); save();
  stop(); hapticOk();
  const lines = [`<b>${esc(d.title)}</b>`, `${t('Дата')}: ${ru(d.date)}${meta.date ? '' : ` (${t('дата загрузки')})`}`, `${t('Клиника')}: ${esc(d.clinic || t('не определена'))}`, `${t('Профиль')}: ${esc(nameOf(who))}`];
  if (meta.confident) {
    push({ from: 'bot', html: `${t('Принял твой документ!')}\n${t('Записал:')}\n${lines.join('\n')}`, chips: [{ l: t('Открыть'), a: `open:${id}`, primary: true }, { l: t('Исправить'), a: `edit:${id}` }] });
  } else {
    push({ from: 'bot', html: `${t('Принял файл и сохранил.')}\n${isImg ? t('Текст с фото в прототипе не распознаётся — подскажи, что это за документ:') : t('Тип не удалось определить автоматически — подскажи, что это за документ:')}`,
      chips: CATEGORIES.filter(c => c.id !== 'other').map(c => ({ l: c.name, a: `setcat:${id}:${c.id}` })).concat([{ l: t('Исправить вручную'), a: `edit:${id}` }]) });
  }
}

/* ---------- шторки (sheets) ---------- */
function openSheet(html, onClick) {
  const sh = $('#sheet'), bd = $('#sheet-backdrop');
  const wasOpen = isOpen(sh);
  sh.innerHTML = `<div class="grab"></div>${html}`;
  show(sh); show(bd);
  sh.onclick = onClick || null;
  if (!wasOpen) pushBack(closeSheet);
}
function closeSheet() { leave($('#sheet')); leave($('#sheet-backdrop')); }
$('#sheet-backdrop').addEventListener('click', goBack);

const confirmBox = async text => window.confirm(text);

// настройки
$$('[data-open-settings]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); haptic(); openSettings(); }));
function openSettings() {
  const st = S(); const p = plan();
  openSheet(`<h3>${t('Настройки')}</h3>
    <div class="list">
      <button class="list-item" data-s="family"><span class="avatar">${esc(nameOf(member())[0])}</span><span class="li-main">${t('Профили семьи')}<small>${t('Сейчас:')} ${esc(nameOf(member()))} · ${t('всего')} ${st.members.length}</small></span>›</button>
      <button class="list-item" data-s="plans"><span class="avatar">★</span><span class="li-main">${t('Тариф {0}', p.name)}<small>${t('Файлов:')} ${filesUsed()} ${t('из')} ${p.files === Infinity ? '∞' : p.files}</small></span>›</button>
    </div>
    <div class="list">
      ${isInstalled() ? '' : `<button class="list-item" data-s="install"><span class="li-main">${t('Установить на телефон')}<small>${t('Иконка на экране и работа без интернета')}</small></span>›</button>`}
      <button class="list-item" data-s="backup"><span class="li-main">${t('Резервная копия')}<small>${t('Сохранить архив или восстановить на новом телефоне')}</small></span>›</button>
    </div>
    <div class="list"><div class="list-item"><span class="li-main">${t('Язык')}</span>
      <span class="seg" role="group">${[['ru', '\u0420\u0443\u0441\u0441\u043a\u0438\u0439'], ['en', 'English']].map(([id, n]) => `<button data-lang="${id}" aria-pressed="${lang() === id}">${n}</button>`).join('')}</span></div>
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
    if (s === 'plans') openPlans();
    if (s === 'install') openInstall();
    if (s === 'backup') openBackup();
    if (s === 'privacy') openSheet(`<h3>${t('Данные и приватность')}</h3>
      <div class="list"><div class="list-item"><div class="li-main">${t('Это прототип. Все документы и записи хранятся')} <b>${t('только на этом устройстве')}</b> ${t('в памяти приложения. Никуда не отправляются.')}</div></div>
      <div class="list-item"><div class="li-main">${t('Если удалить приложение или очистить данные браузера, архив пропадёт. Сохраняйте резервную копию: Настройки → «Резервная копия».')}</div></div>
      <div class="list-item"><div class="li-main">${t('Aira не ставит диагнозы, не толкует анализы и не даёт медицинских рекомендаций. Она только хранит, находит и показывает ваши документы.')}</div></div>
      <div class="list-item"><div class="li-main">${t('Демо-профиль «Студент Студентович» вымышлен.')}</div></div></div>`);
    if (s === 'reset') {
      if (!(await confirmBox(t('Удалить все профили, документы и записи с этого устройства? Вернуть их можно только из резервной копии.')))) return;
      await resetAll(); while (backStack.length) goBack(); render(); toast(t('Всё сброшено'));
    }
  });
}

const theme = () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
function switchTheme(id) {
  haptic();
  if (id === 'light') document.documentElement.dataset.theme = 'light'; else delete document.documentElement.dataset.theme;
  $('meta[name="theme-color"]').content = id === 'light' ? '#f3f3f5' : '#000000';
  try { localStorage.setItem('aira.theme', id); } catch (e) { /* ignore */ }
  body3d && body3d.setTheme(id === 'light');
  openSettings();
}

function switchLang(l) {
  haptic(); setLang(l);
  render(); renderInstallCard();
  if (zoneOpen) $('#zone-title').textContent = zoneName(zoneOpen);
  if (isOpen($('#chat'))) renderChat();
  openSettings();
}

// установка на телефон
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
// при первом открытии сайта предлагаем добавить Aira на главный экран
function openWelcome() {
  openSheet(`<div class="welcome" id="welcome"><img src="icons/icon-192.png" alt="" width="72" height="72">
    <h3>${t('Добавьте Aira на главный экран')}</h3>
    <p>${t('Будет открываться как обычное приложение, даже без интернета.')}</p></div>
    ${canPrompt() ? `<button class="btn red" data-w="go">${t('Установить')}</button>` : installSteps()}
    <button class="btn" data-w="later">${t('Позже')}</button>`, e => {
    const b = e.target.closest('[data-w]'); if (!b) return;
    goBack();
    if (b.dataset.w === 'go') runInstall();
  });
}
function welcomeOnce() {
  try {
    if (isInstalled() || localStorage.getItem('aira.welcome') === '1') return;
    localStorage.setItem('aira.welcome', '1');
  } catch (e) { return; }
  openWelcome();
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
onInstallChange(() => {
  renderInstallCard();
  // браузер разрешил установку уже после показа окна: меняем шаги на кнопку
  if (canPrompt() && $('#welcome') && isOpen($('#sheet'))) openWelcome();
});

// резервная копия
function openBackup() {
  openSheet(`<h3>${t('Резервная копия')}</h3>
    <form class="form" id="bform">
      <label>${t('Придумайте пароль, не короче 8 символов')}<input name="p1" type="password" minlength="8" required autocomplete="new-password"></label>
      <label>${t('Повторите пароль')}<input name="p2" type="password" minlength="8" required autocomplete="new-password"></label>
      <button class="btn primary" type="submit">${t('Сохранить копию')}</button>
    </form>
    <p class="disclaimer">${t('Все документы, профили и записи сохранятся в один зашифрованный файл. Переписка с Aira в него не входит. Без пароля файл не открыть, восстановить пароль нельзя.')}</p>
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
    <p class="disclaimer">${t('Документы и записи на этом устройстве будут заменены данными из копии.')}</p>`);
  $('#rform').onsubmit = async e => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    const pass = new FormData(e.target).get('p');
    btn.disabled = true; btn.textContent = t('Восстанавливаю…');
    try {
      const n = await restoreBackup(file, pass);
      while (backStack.length) goBack();
      render(); hapticOk(); toast(`${t('Архив восстановлен:')} ${n} ${plural(n, t('документ'), t('документа'), t('документов'))}`, 3500);
    } catch (err) {
      btn.disabled = false; btn.textContent = t('Заменить архив');
      toast(err.message === 'password' ? t('Неверный пароль или файл повреждён') : err.message === 'format' ? t('Это не копия Aira') : t('Не удалось восстановить'), 3500);
    }
  };
}

// семья
function openFamily() {
  const st = S(); const p = plan();
  openSheet(`<h3>${t('Профили')}</h3>
    <div class="list">${st.members.map(m => `<div class="member-row"><button class="list-item" data-m="${m.id}">
      <span class="avatar">${esc(nameOf(m)[0])}</span>
      <span class="li-main">${esc(nameOf(m))}<small>${esc(t(m.relation || ''))}${m.age ? ` · ${m.age} ${plural(m.age, t('год'), t('года'), t('лет'))}` : ''} · ${st.docs.filter(d => d.memberId === m.id).length} ${t('док.')}</small></span>
      ${m.id === st.currentMemberId ? '<svg class="check" viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>' : ''}</button>
      <button class="m-edit" data-edit="${m.id}" aria-label="${esc(`${t('Изменить профиль')}: ${nameOf(m)}`)}"><svg viewBox="0 0 24 24"><path d="M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3"/></svg></button></div>`).join('')}</div>
    <button class="btn" data-m="__add" style="width:100%">${t('+ Добавить члена семьи')}</button>
    <p class="disclaimer">${t('Тариф {0}', p.name)}: ${t('до')} ${p.family} ${plural(p.family, t('члена'), t('членов'), t('членов'))} ${t('семьи.')}</p>`, e => {
    const ed = e.target.closest('[data-edit]');
    if (ed) { haptic(); return openMemberForm(ed.dataset.edit); }
    const b = e.target.closest('[data-m]'); if (!b) return;
    if (b.dataset.m === '__add') {
      if (familyUsed() >= p.family) { toast(t('На тарифе {0} лимит членов семьи', p.name)); return openPlans(); }
      return openMemberForm();
    }
    st.currentMemberId = b.dataset.m; save(); haptic();
    if (zoneOpen) closeZone(true);
    goBack(); render(); toast(`${t('Профиль:')} ${nameOf(member())}`);
  });
}

const RELATIONS = ['Сын', 'Дочь', 'Мама', 'Папа', 'Брат', 'Сестра', 'Партнёр', 'Другое'];
// одна форма на новый профиль (без id) и на изменение существующего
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
    goBack(); render(); toast(`${t('Добавлен профиль:')} ${name}`);
  };
  const del = $('#m-del');
  if (del) del.onclick = async () => {
    const n = st.docs.filter(d => d.memberId === id).length;
    if (!(await confirmBox(t('Удалить профиль «{0}»? Вместе с ним удалятся его документы ({1}) и записи. Вернуть их можно только из резервной копии.', nameOf(old), n)))) return;
    if (zoneOpen && id === st.currentMemberId) closeZone(true);
    if (!removeMember(id)) return;
    hapticOk(); render(); openFamily();
    if (isOpen($('#chat'))) renderChat();
    toast(t('Профиль удалён'));
  };
}

// тарифы
function openPlans() {
  const st = S(); const p = plan();
  const pct = p.files === Infinity ? 5 : Math.min(100, (filesUsed() / p.files) * 100);
  openSheet(`<h3>${t('Тарифы')}</h3>
    <div class="list"><div class="list-item"><div class="li-main">${t('Файлов:')} ${filesUsed()} ${t('из')} ${p.files === Infinity ? '∞' : p.files}
      <div class="meter"><i style="width:${pct}%"></i></div><small>${t('Членов семьи:')} ${familyUsed()} ${t('из')} ${p.family}</small></div></div></div>
    <div class="plans">${Object.values(PLANS).map(x => `<div class="plan ${x.id === p.id ? 'current' : ''}">
      <div class="plan-head"><b>${x.name}</b><span>${x.price ? `${x.price}₽<small>/${t('мес')}</small>` : '0₽'}</span></div>
      <ul>${x.perks.map(k => `<li>${esc(t(k))}</li>`).join('')}</ul>
      ${x.id === p.id ? `<button class="btn" disabled style="width:100%">${t('Текущий тариф')}</button>` : `<button class="btn ${x.price ? 'red' : ''}" data-plan="${x.id}" style="width:100%">${x.price ? t('Подключить за {0}₽', x.price) : t('Перейти на Free')}</button>`}
    </div>`).join('')}</div>
    <p class="disclaimer">${t('Прототип: оплата не подключена, тариф переключается сразу для демонстрации.')}</p>`, e => {
    const b = e.target.closest('[data-plan]'); if (!b) return;
    st.plan = b.dataset.plan; save(); hapticOk();
    toast(t('Тариф {0} включён (демо, без оплаты)', PLANS[st.plan].name));
    openPlans();
  });
}

// редактирование документа
function openEditDoc(id) {
  const d = doc(id); if (!d) return;
  const st = S();
  openSheet(`<h3>${t('Документ')}</h3>
    <form class="form" id="dform">
      <label>${t('Название')}<input name="title" value="${esc(d.title)}" required></label>
      <div class="row2">
        <label>${t('Тип')}<select name="category">${GROUPS.map(g => `<optgroup label="${g.name}">${g.cats.map(id => CATEGORIES.find(c => c.id === id)).map(c => `<option value="${c.id}" ${c.id === d.category ? 'selected' : ''}>${c.name}</option>`).join('')}</optgroup>`).join('')}</select></label>
        <label>${t('Дата')}<input name="date" type="date" value="${esc(d.date || '')}"></label>
      </div>
      <label>${t('Клиника')}<input name="clinic" value="${esc(d.clinic || '')}" placeholder="${t('Например, HELIX')}"></label>
      <div class="row2">
        <label>${t('Зона тела')}<select name="zone"><option value="">—</option>${ZONES.map(z => `<option value="${z.id}" ${z.id === d.zone ? 'selected' : ''}>${z.name}</option>`).join('')}</select></label>
        <label>${t('Профиль')}<select name="memberId">${st.members.map(m => `<option value="${m.id}" ${m.id === d.memberId ? 'selected' : ''}>${esc(firstName(m) || nameOf(m))}</option>`).join('')}</select></label>
      </div>
      <button class="btn primary" type="submit">${t('Сохранить')}</button>
    </form>`);
  $('#dform').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    Object.assign(d, { title: f.get('title').trim() || d.title, category: f.get('category'), date: f.get('date') || d.date,
      clinic: f.get('clinic').trim(), zone: f.get('zone') || null, memberId: f.get('memberId') });
    save(); hapticOk(); goBack();
    if (isOpen($('#doc-view'))) openDoc(id);
    if (isOpen($('#chat'))) renderChat();
    render(); toast(t('Сохранено'));
  };
}

/* ---------- поделиться ---------- */
function profileShareText() {
  const m = member(); const docs = docsOf().sort((a, b) => b.date.localeCompare(a.date));
  return `${t('Медкарта')}: ${nameOf(m)}\n${m.age ? m.age + ' ' + plural(m.age, t('год'), t('года'), t('лет')) + ' · ' : ''}${m.weight ? m.weight + ` ${t('кг')} · ` : ''}${m.height ? m.height + ` ${t('см')}` : ''}\n\n${t('Документы')} (${docs.length}):\n`
    + docs.slice(0, 15).map(d => `• ${ru(d.date)} — ${d.title}${d.clinic ? ' (' + d.clinic + ')' : ''}`).join('\n') + '\n\n' + t('— из Aira');
}
async function shareText(text) {
  haptic();
  if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); toast(t('Скопировано — вставьте в чат с врачом')); }
  catch (e) { toast(t('Не удалось поделиться')); }
}
$$('[data-share]').forEach(b => b.addEventListener('click', () => shareText(profileShareText())));

/* ---------- старт ---------- */
if (!window.AIRA_DEMO) toast(t('Не удалось загрузить демо-данные'));
const openParam = new URLSearchParams(location.search).get('open');
$$('.tabbar button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
render();
renderInstallCard();
initBody();
if (openParam === 'chat') openChat(); else welcomeOnce();
startOffline(apply => toast(t('Есть новая версия. Нажмите, чтобы обновить'), 15000, apply));
