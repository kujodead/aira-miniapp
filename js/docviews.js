// Отрисовка документов: миниатюры для карточек и «бумажный» вид.
import { catName, zoneName, member, nameOf, groupOf } from './store.js';
import { ru } from './search.js';
import { t } from './i18n.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function ecgPath(w = 200, h = 60, beats = 5) {
  let d = `M0 ${h / 2}`;
  const step = w / beats;
  for (let i = 0; i < beats; i++) {
    const x = i * step, m = h / 2;
    d += ` L${x + step * .3} ${m} L${x + step * .36} ${m - 4} L${x + step * .42} ${m} L${x + step * .5} ${m + 3}`
      + ` L${x + step * .54} ${m - h * .42} L${x + step * .58} ${m + h * .22} L${x + step * .62} ${m}`
      + ` L${x + step * .78} ${m - 6} L${x + step * .88} ${m} L${x + step} ${m}`;
  }
  return d;
}

const SCAN_LABEL = { mri: 'MRI', ct: 'CT', xray: 'X-RAY', flg: 'FLG' };

/** Миниатюра документа (HTML-строка внутри .doc-thumb) */
export function thumb(d) {
  if (d.upload) {
    if (d.mime && d.mime.startsWith('image/')) return `<img data-file="${esc(d.id)}" alt="">`;
    return `<div class="pdf-mini">PDF<small>${esc((d.fileName || '').slice(0, 18))}</small></div>`;
  }
  if (d.kind === 'ecg') {
    return `<div class="paper-mini ecg-paper"><div class="pm-head"><span class="pm-logo">${esc((d.clinic || '').split(' ')[0])}</span><span class="pm-red"></span></div>
      <svg class="ecg" viewBox="0 0 200 60" preserveAspectRatio="none"><path d="${ecgPath()}"/></svg>
      <svg class="ecg" viewBox="0 0 200 60" preserveAspectRatio="none"><path d="${ecgPath(200, 60, 6)}"/></svg></div>`;
  }
  if (d.kind === 'scan' && SCAN_LABEL[d.category] && d.category !== 'flg') {
    return `<div class="scan-mini" data-label="${SCAN_LABEL[d.category]}"></div>`;
  }
  const rows = (d.fields || []).slice(0, 7).map(() => '<div class="pm-row"><i></i><i></i><i></i></div>').join('')
    || '<div class="pm-line"></div><div class="pm-line" style="width:80%"></div><div class="pm-line"></div><div class="pm-line" style="width:60%"></div><div class="pm-line"></div>';
  const tint = /^d\d*[13579]$/.test(d.id) ? ' tint' : '';
  return `<div class="paper-mini${tint}">
    <div class="pm-head"><span class="pm-logo">${esc((d.clinic || '').split(' ')[0])}</span><span class="pm-red"></span></div>
    <div class="pm-title">${esc(d.title).toUpperCase()}</div>
    <div class="pm-box"><div class="pm-line" style="width:70%"></div><div class="pm-line" style="width:45%"></div></div>
    ${rows}<div class="pm-line" style="width:90%"></div><div class="pm-line" style="width:75%"></div></div>`;
}

export function card(d, { fav = false, isNew = false, selectable = false, selected = false } = {}) {
  const selBadge = selectable
    ? `<span class="sel-check${selected ? ' on' : ''}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg></span>`
    : '';
  return `<button class="doc-card${selectable ? ' selectable' : ''}${selected ? ' selected' : ''}" data-doc="${esc(d.id)}"${selectable ? ` aria-pressed="${selected}"` : ''}>
    <div class="doc-thumb">${thumb(d)}${isNew && !selectable ? '<span class="badge-new">NEW</span>' : ''}${selBadge}
      ${fav && !selectable ? '<svg class="star fill" viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>' : ''}</div>
    <h3>${esc(d.title)}</h3>
    <div class="clinic">${esc(d.clinic || catName(d.category))}</div>
    <div class="date-row"><span>${t('Дата')}</span><b>${d.date ? ru(d.date) : '—'}</b></div>
  </button>`;
}

/** Полный «бумажный» вид документа */
export function paper(d) {
  const m = member(d.memberId);
  const table = d.fields && d.fields.length ? `<table><tr><th>${t('Показатель')}</th><th>${t('Результат')}</th><th>${t('Ед.')}</th><th>${t('Реф. знач.')}</th></tr>
    ${d.fields.map(f => `<tr><td>${esc(f.name)}</td><td class="v">${esc(f.value)}</td><td>${esc(f.unit)}</td><td>${esc(f.ref)}</td></tr>`).join('')}</table>` : '';
  const visual = d.kind === 'ecg'
    ? `<div class="ecg-strip"><svg viewBox="0 0 200 60" preserveAspectRatio="none"><path d="${ecgPath(200, 60, 7)}"/></svg></div>`
    : d.kind === 'scan' ? '<div class="scan-img"></div>' : '';
  return `<div class="paper">
    <div class="ph"><b>${esc(d.clinic || '')}</b><span>${d.date ? ru(d.date) : ''}</span></div>
    <h4>${esc(d.title)}</h4>
    <div class="pl">${esc(d.text || `${t('Пациент')}: ${nameOf(m)}`)}</div>
    ${visual}${table}
    ${d.conclusion ? `<div class="concl"><b>${t('Заключение (текст документа):')}</b><br>${esc(d.conclusion)}</div>` : ''}
  </div>`;
}

export function metaGrid(d) {
  const m = member(d.memberId);
  return `<div class="dv-meta">
    <div><small>${t('Дата')}</small><b>${d.date ? ru(d.date) : t('не указана')}</b></div>
    <div><small>${t('Клиника')}</small><b>${esc(d.clinic || '—')}</b></div>
    <div><small>${esc(groupOf(d.category).name)}</small><b>${esc(catName(d.category))}</b></div>
    <div><small>${d.zone ? t('Зона') : t('Профиль')}</small><b>${esc(d.zone ? zoneName(d.zone) : (m && m.name ? m.name.split(' ')[0] : nameOf(m)))}</b></div>
  </div>`;
}
