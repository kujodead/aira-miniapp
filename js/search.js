// «Умный» поиск без нейросети: правила + словари.
// Понимает типы документов, зоны тела, членов семьи и выражения времени.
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
  back: ['спин', 'поясниц', 'позвон', 'шея', 'шеи', 'my back', 'back pain', 'back hurt', 'back ache', 'spine', 'log: back'],
  knee: ['колен', 'нога', 'ноги', 'ногу', 'сустав', 'knee'],
};

const MONTHS = ['январ', 'феврал', 'март', 'апрел', 'ма', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'];
const MONTH_NAMES = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];

const STOP = new Set(['найди', 'найти', 'покажи', 'показать', 'все', 'всё', 'мои', 'мой', 'моя', 'мне', 'доки', 'документы', 'документ',
  'собери', 'по', 'за', 'в', 'во', 'на', 'и', 'с', 'со', 'от', 'до', 'где', 'какие', 'какой', 'был', 'была', 'были', 'есть', 'года', 'год',
  'году', 'середине', 'начале', 'конце', 'последний', 'последние', 'прошлом', 'этом', 'пожалуйста', 'aira', 'айра', 'анализ', 'анализы',
  'анализов', 'результаты', 'результат', 'файлы', 'файл', 'мне', 'нужно', 'надо', 'хочу',
  'find', 'show', 'collect', 'all', 'the', 'docs', 'doc', 'documents', 'document', 'from', 'for', 'and', 'with', 'about', 'test', 'tests',
  'results', 'result', 'files', 'file', 'last', 'this', 'year', 'month', 'months', 'years', 'week', 'weeks', 'mid', 'early', 'late', 'please', 'need', 'want', 'get']);
// демо-документы на русском: английские слова сводим к русским основам
const EN_RU = { migraine: 'мигрен', headache: 'головн', hemoglobin: 'гемоглоб', glucose: 'глюкоз', cholesterol: 'холестер', wisdom: 'мудрост', ultrasound: 'узи', eeg: 'ээг', school: 'школ', stomach: 'живот', spine: 'позвоноч' };

const ADVICE = /(что\s+делать|как\s+леч|чем\s+леч|лечени[ея]\s+|назнач(ь|ить)|диагноз|это\s+(плохо|опасно|нормально)|норм(а|ально)\s+ли|в\s+норме\s+ли|расшифр|интерпрет|что\s+(значит|означает)|какую?\s+таблетк|сколько\s+пить|стоит\s+ли\s+(пить|принимать)|посоветуй|рекоменд|what\s+should\s+i\s+(do|take)|how\s+(do\s+i|to|should\s+i)\s+(treat|cure)|diagnos|is\s+(it|this|that)\s+(bad|dangerous|normal|ok)|interpret|what\s+does\s+.*mean|should\s+i\s+(take|drink|worry)|which\s+(pill|medicine)|\badvi[cs]e|recommend)/i;
const NOTE = /(зафиксир|запиши|записать|отметь|сохрани\s+(что|запис)|^болел|^болит|^болела|^тошнит|^температур|^давление|^кружит|^плохо\s+спал|^самочувств|\blog\s+(it|this|that)\b|^log\b|\b(note|write)\s+(it|this|that)\s*(down)?\b|^(my|i\s+had|i\s+have|i\s+feel|i\s+felt)\b)/i;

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
    const y = year || curY;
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
  const src = (list, id) => (list.find(x => x.id === id) || {}).ru; // документы ищем и по русскому названию
  return [d.title, d.clinic, catName(d.category), zoneName(d.zone), src(CATEGORIES, d.category), src(ZONES, d.zone), (d.tags || []).join(' '), d.text, d.conclusion, d.fileName]
    .filter(Boolean).join(' ').toLowerCase().replace(/ё/g, 'е');
}

/** Разбор запроса. Возвращает { intent, ... } */
export function analyze(text, st) {
  const clean = text.trim();
  if (ADVICE.test(clean)) return { intent: 'advice' };
  if (NOTE.test(clean)) {
    const body = clean
      .replace(/[,.!]?\s*(пожалуйста\s*)?(зафиксир[а-яё]*|запиши|записать|отметь|сохрани)(\s+(это|это\s+в\s+дневник|в\s+дневник))?[.!]?/gi, '')
      .replace(/[,.!]?\s*(please\s+)?\b(log|note|write)\b(\s+(it|this|that))?(\s+down)?[.!]?/gi, '')
      .replace(/\s{2,}/g, ' ').trim()
      .replace(/^[\s:;,.!—–-]+/, '').replace(/[\s:;,—–-]+$/, '');
    return { intent: 'note', text: body ? body[0].toUpperCase() + body.slice(1) : clean,
      zone: detectZones(clean)[0] || null, memberId: detectMember(clean, st.members) };
  }
  if (/^(привет|здравств|добрый (день|вечер)|доброе утро|(хай|hello|hi)(?![а-яёa-z]))/i.test(clean)) return { intent: 'hello' };
  if (/(что\s+ты\s+умеешь|помощь|help|как\s+пользоват|what\s+can\s+you\s+do)/i.test(clean)) return { intent: 'help' };
  return { intent: 'search', ...search(clean, st) };
}

export function search(text, st) {
  const memberId = detectMember(text, st.members) || st.currentMemberId;
  const cats = detectCats(text);
  const zones = detectZones(text);
  const time = parseTime(text);
  const memberStems = st.members.filter(m => m.name).flatMap(m => { const s = m.name.split(' ')[0].toLowerCase(); return [s.slice(0, 3), latin(s)]; });
  const tokens = words(text)
    .filter(w => !STOP.has(w) && w.length > 2 && !/^\d+$/.test(w) && !memberStems.some(s => w.startsWith(s)))
    .filter(w => !MONTHS.some(m => w.startsWith(m)) && !/^(лет|зим|весн|осен|середин|начал|конц)/.test(w))
    .filter(w => !MONTHS_EN.includes(w) && !/^(summer|winter|spring|autumn|fall)$/.test(w))
    .map(w => EN_RU[w] || stem(w));

  let pool = st.docs.filter(d => d.memberId === memberId);
  if (time) pool = pool.filter(d => d.date >= time.from && d.date <= time.to);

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
  found.sort((a, b) => b.score - a.score || b.d.date.localeCompare(a.d.date));

  const notes = (zones.length || /самочув|дневник|записи|заметк|diary|entries/i.test(text))
    ? st.notes.filter(n => n.memberId === memberId && (!zones.length || zones.includes(n.zone))
      && (!time || (n.date.slice(0, 10) >= time.from && n.date.slice(0, 10) <= time.to)))
    : [];

  return { memberId, cats, zones, time, docs: found.map(x => x.d), notes };
}

/* ---------- распознавание метаданных загруженного файла ---------- */
const CLINICS = ['HELIX', 'Гемотест', 'Инвитро', 'INVITRO', 'КДЛ', 'СМ-Клиника', 'Медси', 'МЕДСИ', 'КардиоМед', 'МедСкан', 'ТомоПлюс', 'Поликлиника', 'ЛабКвест', 'CMD', 'ЦМД', 'Ситилаб'];

export function guessMeta(text, fileName) {
  const src = `${fileName || ''}\n${text || ''}`;
  const cats = detectCats(src);
  const category = cats[0] || 'other';
  const zone = detectZones(src)[0] || null;

  let date = null;
  const dm = src.match(/(\d{1,2})[./-](\d{1,2})[./-](20\d{2}|19\d{2})/);
  if (dm) date = `${dm[3]}-${pad(dm[2])}-${pad(dm[1])}`;
  else { const im = src.match(/(20\d{2})-(\d{2})-(\d{2})/); if (im) date = im[0]; }

  let clinic = CLINICS.find(c => src.toLowerCase().includes(c.toLowerCase())) || null;
  if (!clinic) { const om = src.match(/(ООО|ГБУЗ|ГБУ|АО)\s+[«"]?([^»"\n]{3,40})/); if (om) clinic = om[2].trim(); }

  const TITLES = {
    blood: /биохим/i.test(src) ? 'Биохимический анализ крови' : 'Анализ крови', urine: 'Анализ мочи', ecg: 'ЭКГ', flg: 'Флюорография',
    mri: 'МРТ', ct: 'Компьютерная томография', xray: 'Рентген', dent: 'Стоматология', recipe: 'Рецепт', cert: 'Справка',
    consult: 'Заключение врача', other: 'Документ',
  };
  return { category, zone, date, clinic, title: tr(TITLES[category]), confident: cats.length > 0 };
}
