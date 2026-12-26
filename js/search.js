// Локальный поиск по документам без нейросети: правила + словари.
// Понимает типы документов, зоны тела, клиники, текст PDF и выражения времени.
import { catName, zoneName, CATEGORIES, ZONES } from './store.js';
import { t as tr } from './i18n.js';

const CAT_WORDS = {
  blood: ['кров', 'оак', 'гемоглоб', 'биохим', 'глюкоз', 'холестер', 'blood', 'hemoglob', 'glucose', 'cholester'],
  urine: ['моч', 'оам', 'urin'],
  ecg: ['экг', 'кардиогр', 'электрокард', 'ecg', 'ekg', 'electrocard'],
  flg: ['флюор', 'флг', 'fluorogr'],
  mri: ['мрт', 'магнитн', 'mri'],
  ct: ['кт', 'томограф', 'компьютерн', 'ct', 'tomogr'],
  xray: ['рентген', 'x-ray', 'xray'],
  dent: ['зуб', 'стомат', 'восьмерк', '8-к', 'dentist', 'dental', 'tooth', 'teeth'],
  recipe: ['рецепт', 'лекарств', 'препарат', 'таблет', 'дозиров', 'prescri', 'medication', 'pills'],
  cert: ['справк', '086', 'больничн', 'certific'],
  consult: ['консультац', 'заключени', 'невролог', 'гастроэнтеролог', 'выписк', 'осмотр', 'узи', 'ээг', 'consult', 'discharge', 'ultrasound', 'neurolog'],
};

const ZONE_WORDS = {
  head: ['голов', 'мигрен', 'мозг', 'невролог', 'ээг', 'head', 'migrain', 'brain', 'neurolog'],
  jaw: ['зуб', 'челюст', 'стомат', 'восьмерк', '8-к', 'десн', 'tooth', 'teeth', 'jaw', 'dentist', 'dental'],
  heart: ['сердц', 'сердеч', 'экг', 'кардио', 'давлен', 'пульс', 'heart', 'ecg', 'ekg', 'pulse'],
  lungs: ['лёгк', 'легк', 'флюор', 'кашл', 'дыхан', 'бронх', 'lung', 'chest', 'cough'],
  stomach: ['живот', 'желуд', 'жкт', 'кишеч', 'печен', 'гастро', 'тошн', 'изжог', 'stomach', 'belly', 'nausea'],
  back: ['спин', 'поясниц', 'позвон', 'шея', 'шеи', 'spine'],
  knee: ['колен', 'нога', 'ноги', 'ногу', 'сустав', 'knee'],
};

const MONTHS = ['январ', 'феврал', 'март', 'апрел', 'ма', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'];
const MONTH_NAMES = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];

const STOP = new Set(['найди', 'найти', 'покажи', 'показать', 'все', 'всё', 'мои', 'мой', 'моя', 'мне', 'доки', 'документы', 'документ',
  'собери', 'по', 'за', 'в', 'во', 'на', 'и', 'с', 'со', 'от', 'до', 'где', 'какие', 'какой', 'был', 'была', 'были', 'есть', 'года', 'год',
  'году', 'середине', 'начале', 'конце', 'последний', 'последние', 'прошлом', 'прошлым', 'прошлой', 'прошлую', 'прошлый', 'этом', 'этим', 'этой', 'эту', 'пожалуйста', 'aira', 'айра', 'анализ', 'анализы',
  'анализов', 'результаты', 'результат', 'файлы', 'файл', 'нужно', 'надо', 'хочу',
  'find', 'show', 'collect', 'all', 'the', 'docs', 'doc', 'documents', 'document', 'from', 'for', 'and', 'with', 'about', 'test', 'tests',
  'results', 'result', 'files', 'file', 'last', 'this', 'year', 'month', 'months', 'years', 'week', 'weeks', 'mid', 'early', 'late', 'please', 'need', 'want', 'get']);

const EN_RU = { migraine: 'мигрен', headache: 'головн', hemoglobin: 'гемоглоб', glucose: 'глюкоз', cholesterol: 'холестер', wisdom: 'мудрост', ultrasound: 'узи', eeg: 'ээг', school: 'школ', stomach: 'живот', spine: 'позвоноч' };

export const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const ru = s => s ? s.slice(0, 10).split('-').reverse().join('.') : '';

const stem = w => w.length > 5 ? w.slice(0, w.length - 2) : w.length > 3 ? w.slice(0, w.length - 1) : w;
const words = s => s.toLowerCase().replace(/ё/g, 'е').split(/[^a-zа-я0-9-]+/i).filter(Boolean);

function detect(map, text) {
  const t = text.toLowerCase().replace(/ё/g, 'е');
  const ws = words(t);
  return Object.keys(map).filter(k => map[k].some(w => {
    const ww = w.replace(/ё/g, 'е');
    return ww.length <= 3 ? ws.some(x => x === ww || x.startsWith(ww) && ww.length >= 3 && !/^\d/.test(ww)) : t.includes(ww);
  }));
}
export const detectCats = t => detect(CAT_WORDS, t).filter(c => !(c === 'ct' && !/(^|[^а-я])кт([^а-я]|$)|томограф|компьютерн|\bct\b|tomogr/i.test(t)));
export const detectZones = t => detect(ZONE_WORDS, t);

const LAT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const latin = s => [...s].map(c => LAT[c] ?? c).join('');

export function detectMember(text, members) {
  const ws = words(text);
  for (const m of members) {
    if (!m.name) continue; // незаполненный профиль
    const first = m.name.split(' ')[0].toLowerCase().replace(/ё/g, 'е');
    const st = first.length > 3 ? first.slice(0, -1) : first;
    if (ws.some(w => w.startsWith(st) || w === latin(first))) return m.id;
  }
  return null;
}

const MONTHS_EN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
function parseTimeEn(s, now) {
  const curY = now.getFullYear();
  const yearM = s.match(/\b(20\d{2})\b/);
  const year = yearM ? +yearM[1] : /last\s+year/.test(s) ? curY - 1 : /this\s+year/.test(s) ? curY : null;
  const range = (y1, m1, y2, m2, label) => ({ from: `${y1}-${pad(m1)}-01`, to: iso(new Date(y2, m2, 0)), label });
  const last = s.match(/last\s+(\d+\s+)?(week|month)s?\b|last\s+(\d+)\s+years\b/);
  if (last) {
    const n = parseInt(last[1] || last[3]) || 1, d = new Date(now);
    if (last[2] === 'week') d.setDate(d.getDate() - 7 * n);
    else if (last[2] === 'month') d.setMonth(d.getMonth() - n);
    else d.setFullYear(d.getFullYear() - n);
    return { from: iso(d), to: iso(now), label: last[0] };
  }
  for (const [re, m1, m2, l] of [[/winter/, 12, 2, 'winter'], [/spring/, 3, 5, 'spring'], [/summer/, 6, 8, 'summer'], [/autumn|\bfall\b/, 9, 11, 'autumn']]) if (re.test(s)) {
    const y = year || (new RegExp(`last\\s+${l}`).test(s) && now.getMonth() + 1 <= m2 ? curY - 1 : curY);
    return m1 === 12 ? range(y - 1, 12, y, 2, `${l} ${y}`) : range(y, m1, y, m2, `${l} ${y}`);
  }
  if (year && /\b(mid|middle)\b/.test(s)) return range(year, 5, year, 8, `mid ${year}, May–August`);
  if (year && /\b(early|beginning|start)\b/.test(s)) return range(year, 1, year, 4, `early ${year}, January–April`);
  if (year && /\b(late|end)\b/.test(s)) return range(year, 9, year, 12, `late ${year}, September–December`);
  const i = MONTHS_EN.findIndex(m => new RegExp(m === 'may' ? '\\b(in|from|for)\\s+may\\b|\\bmay\\s+20' : `\\b${m}\\b`).test(s));
  if (i >= 0) { const y = year || (i > now.getMonth() ? curY - 1 : curY); return range(y, i + 1, y, i + 1, `${MONTHS_EN[i][0].toUpperCase()}${MONTHS_EN[i].slice(1)} ${y}`); }
  return year ? range(year, 1, year, 12, String(year)) : null;
}

/** Время → диапазон дат { from, to, label } */
export function parseTime(text, now = new Date()) {
  const t = text.toLowerCase().replace(/ё/g, 'е');
  if (!/[а-я]/.test(t) && /[a-z]/.test(t)) return parseTimeEn(t, now);
  const yearM = t.match(/\b(20\d{2})\b/);
  let year = yearM ? +yearM[1] : null;
  const curY = now.getFullYear();
  if (!year && /прошл(ом|ый|ого)\s+год/.test(t)) year = curY - 1;
  if (!year && /(этом|текущем)\s+год/.test(t)) year = curY;
  const range = (y1, m1, y2, m2, label) => ({ from: `${y1}-${pad(m1)}-01`, to: iso(new Date(y2, m2, 0)), label });

  const last = t.match(/последн(ий|ие|юю|их)\s+(\d+\s+)?(месяц|месяца|месяцев|недел|полгода|год|года|лет)/);
  if (last) {
    const n = last[2] ? parseInt(last[2]) : 1;
    const d = new Date(now);
    if (last[3].startsWith('недел')) d.setDate(d.getDate() - 7 * n);
    else if (last[3] === 'полгода') d.setMonth(d.getMonth() - 6);
    else if (last[3].startsWith('месяц')) d.setMonth(d.getMonth() - n);
    else d.setFullYear(d.getFullYear() - n);
    return { from: iso(d), to: iso(now), label: `за ${last[0]}` };
  }
  const exact = t.match(/(\d{1,2})[./](\d{1,2})[./](20\d{2})/);
  if (exact) { const s = `${exact[3]}-${pad(exact[2])}-${pad(exact[1])}`; return { from: s, to: s, label: ru(s) }; }

  const seasons = [
    [/зим(ой|а|у)/, 12, 2, 'зимой'], [/весн(ой|а|у)/, 3, 5, 'весной'],
    [/лет(ом|о)/, 6, 8, 'летом'], [/осен(ью|ь)/, 9, 11, 'осенью'],
  ];
  for (const [re, m1, m2, l] of seasons) if (re.test(t)) {
    const y = year || (/прошл(ым|ой|ую|ого|ый)/.test(t) ? curY - 1 : curY);
    return m1 === 12 ? range(y - 1, 12, y, 2, `${l} ${y}`) : range(y, m1, y, m2, `${l} ${y}`);
  }
  if (year && /середин/.test(t)) return range(year, 5, year, 8, `в середине ${year} (май–август)`);
  if (year && /начал/.test(t)) return range(year, 1, year, 4, `в начале ${year} (январь–апрель)`);
  if (year && /конц|конец/.test(t)) return range(year, 9, year, 12, `в конце ${year} (сентябрь–декабрь)`);

  const ws = words(t);
  for (let i = 0; i < 12; i++) {
    const hit = ws.find(w => i === 4 ? /^ма(й|я|е|ю)$/.test(w) : w.startsWith(MONTHS[i]));
    if (hit) {
      let y = year || curY;
      if (!year && i > now.getMonth()) y -= 1;
      return range(y, i + 1, y, i + 1, `${MONTH_NAMES[i]} ${y}`);
    }
  }
  if (year) return range(year, 1, year, 12, `${year} год`);
  return null;
}

function haystack(d) {
  const src = (list, id) => (list.find(x => x.id === id) || {}).ru;
  return [d.title, d.clinic, catName(d.category), zoneName(d.zone), src(CATEGORIES, d.category), src(ZONES, d.zone), (d.tags || []).join(' '), d.text, d.conclusion, d.fileName]
    .filter(Boolean).join(' ').toLowerCase().replace(/ё/g, 'е');
}

export function search(text, st, { memberId: forcedMemberId = null, now = new Date() } = {}) {
  const memberId = forcedMemberId || detectMember(text, st.members) || st.currentMemberId;
  const cats = detectCats(text);
  const zones = detectZones(text);
  const time = parseTime(text, now);
  const memberStems = forcedMemberId ? [] : st.members.filter(m => m.name).flatMap(m => {
    const s = m.name.split(' ')[0].toLowerCase();
    return [s.slice(0, 3), latin(s)];
  });
  const tokens = words(text)
    .filter(w => !STOP.has(w) && w.length > 1 && !/^\d+$/.test(w) && !memberStems.some(s => w.startsWith(s)))
    .filter(w => !MONTHS.some(m => w.startsWith(m)) && !/^(лет|зим|весн|осен|середин|начал|конц)/.test(w))
    .filter(w => !MONTHS_EN.includes(w) && !/^(summer|winter|spring|autumn|fall)$/.test(w))
    .map(w => EN_RU[w] || stem(w));

  let pool = st.docs.filter(d => d.memberId === memberId);
  if (time) pool = pool.filter(d => d.date && d.date >= time.from && d.date <= time.to);

  const scored = pool.map(d => {
    const h = haystack(d);
    let score = 0;
    if (cats.includes(d.category)) score += 3;
    if (d.zone && zones.includes(d.zone)) score += 2;
    for (const tk of tokens) if (h.includes(tk)) score += 1;
    return { d, score };
  });

  const hasCriteria = cats.length || zones.length || tokens.length;
  let found = hasCriteria ? scored.filter(x => x.score > 0) : scored;
  if (cats.length) {
    const strict = found.filter(x => cats.includes(x.d.category) || (x.d.zone && zones.includes(x.d.zone)));
    if (strict.length) found = strict;
  }
  found.sort((a, b) => b.score - a.score || (b.d.date || '').localeCompare(a.d.date || ''));

  return { memberId, cats, zones, time, docs: found.map(x => x.d) };
}

/* ---------- распознавание метаданных загруженного файла ---------- */
const CLINICS = ['HELIX', 'Гемотест', 'Инвитро', 'INVITRO', 'КДЛ', 'СМ-Клиника', 'Медси', 'КардиоМед', 'МедСкан', 'ТомоПлюс', 'Поликлиника', 'ЛабКвест', 'CMD', 'ЦМД', 'Ситилаб'];

const BIRTH = /рожд|(^|[^а-я])д[./]?\s?р([^а-я]|$)|birth|\bdob\b/;
const SAMPLE = /забор|взят|сбора|дата\s+(исследован|анализ|прием|выполнен|осмотр|консультац|выдач|выписк)|sampl|collect/;

/** Дата документа: дата рождения и даты из будущего не подходят, дата забора или приёма важнее остальных. */
function guessDate(src, now = new Date()) {
  const s = src.toLowerCase().replace(/ё/g, 'е');
  const tomorrow = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  const found = [];
  const add = (m, y, mo, d) => {
    const dt = new Date(+y, +mo - 1, +d);
    if (dt.getMonth() !== +mo - 1 || dt.getDate() !== +d) return; // 45.13.2025 — не дата
    found.push({ at: m.index + m[1].length, end: m.index + m[0].length, date: iso(dt) });
  };
  for (const m of s.matchAll(/(^|\D)(\d{1,2})[./-](\d{1,2})[./-]((?:19|20)\d{2})(?!\d)/g)) add(m, m[4], m[3], m[2]);
  for (const m of s.matchAll(/(^|\D)((?:19|20)\d{2})-(\d{2})-(\d{2})(?!\d)/g)) add(m, m[2], m[3], m[4]);
  found.sort((a, b) => a.at - b.at);
  found.forEach((x, i) => {
    // подпись стоит перед датой: смотрим не дальше предыдущей даты
    const label = s.slice(Math.max(i ? found[i - 1].end : 0, x.at - 40), x.at);
    const birth = BIRTH.test(label) || /^\s*г\.?\s?р/.test(s.slice(x.end, x.end + 6));
    const sample = SAMPLE.test(label);
    x.birth = birth && !sample;
    x.sample = sample && !birth;
  });

  let list = found.filter(x => !x.birth && x.date <= tomorrow);
  // подписи и значения бывают в разных колонках: тогда датой рождения считаем самую раннюю
  if (BIRTH.test(s) && !found.some(x => x.birth) && new Set(list.map(x => x.date)).size > 1) {
    const first = list.map(x => x.date).sort()[0];
    list = list.filter(x => x.date !== first);
  }
  const best = list.find(x => x.sample) || list[0];
  return best ? best.date : null;
}

export function guessMeta(text, fileName) {
  const src = `${fileName || ''}\n${text || ''}`;
  const cats = detectCats(src);
  const category = cats[0] || 'other';
  const zone = detectZones(src)[0] || null;

  const date = guessDate(src);

  let clinic = CLINICS.find(c => src.toLowerCase().includes(c.toLowerCase())) || null;
  if (!clinic) { const om = src.match(/(ООО|ГБУЗ|ГБУ|АО)\s+[«"]?([^»"\n]{3,40})/); if (om) clinic = om[2].trim(); }

  const TITLES = {
    blood: /биохим/i.test(src) ? 'Биохимический анализ крови' : 'Анализ крови', urine: 'Анализ мочи', ecg: 'ЭКГ', flg: 'Флюорография',
    mri: 'МРТ', ct: 'Компьютерная томография', xray: 'Рентген', dent: 'Стоматология', recipe: 'Рецепт', cert: 'Справка',
    consult: 'Заключение врача', other: 'Документ',
  };
  return { category, zone, date, clinic, title: tr(TITLES[category]), confident: cats.length > 0 };
}
