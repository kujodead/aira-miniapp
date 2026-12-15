// «Умный» поиск без нейросети: правила + словари.
// Понимает типы документов, зоны тела, членов семьи и выражения времени.
import { catName, zoneName } from './store.js';

const CAT_WORDS = {
  blood: ['кров', 'оак', 'гемоглоб', 'биохим', 'глюкоз', 'холестер'],
  urine: ['моч', 'оам'],
  ecg: ['экг', 'кардиогр', 'электрокард'],
  flg: ['флюор', 'флг'],
  mri: ['мрт', 'магнитн'],
  ct: ['кт', 'томограф', 'компьютерн'],
  xray: ['рентген'],
  dent: ['зуб', 'стомат', 'восьмерк', '8-к'],
  recipe: ['рецепт', 'лекарств', 'препарат', 'таблет', 'дозиров'],
  cert: ['справк', '086', 'больничн'],
  consult: ['консультац', 'заключени', 'невролог', 'гастроэнтеролог', 'выписк', 'осмотр', 'узи', 'ээг'],
};

const ZONE_WORDS = {
  head: ['голов', 'мигрен', 'мозг', 'невролог', 'ээг'],
  jaw: ['зуб', 'челюст', 'стомат', 'восьмерк', '8-к', 'десн'],
  heart: ['сердц', 'сердеч', 'экг', 'кардио', 'давлен', 'пульс'],
  lungs: ['лёгк', 'легк', 'флюор', 'кашл', 'дыхан', 'бронх'],
  stomach: ['живот', 'желуд', 'жкт', 'кишеч', 'печен', 'гастро', 'тошн', 'изжог'],
  back: ['спин', 'поясниц', 'позвон', 'шея', 'шеи'],
  knee: ['колен', 'нога', 'ноги', 'ногу', 'сустав'],
};

const MONTHS = ['январ', 'феврал', 'март', 'апрел', 'ма', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'];
const MONTH_NAMES = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];

const STOP = new Set(['найди', 'найти', 'покажи', 'показать', 'все', 'всё', 'мои', 'мой', 'моя', 'мне', 'доки', 'документы', 'документ',
  'собери', 'по', 'за', 'в', 'во', 'на', 'и', 'с', 'со', 'от', 'до', 'где', 'какие', 'какой', 'был', 'была', 'были', 'есть', 'года', 'год',
  'году', 'середине', 'начале', 'конце', 'последний', 'последние', 'прошлом', 'этом', 'пожалуйста', 'aira', 'айра', 'анализ', 'анализы',
  'анализов', 'результаты', 'результат', 'файлы', 'файл', 'мне', 'нужно', 'надо', 'хочу']);

const ADVICE = /(что\s+делать|как\s+леч|чем\s+леч|лечени[ея]\s+|назнач(ь|ить)|диагноз|это\s+(плохо|опасно|нормально)|норм(а|ально)\s+ли|в\s+норме\s+ли|расшифр|интерпрет|что\s+(значит|означает)|какую?\s+таблетк|сколько\s+пить|стоит\s+ли\s+(пить|принимать)|посоветуй|рекоменд)/i;
const NOTE = /(зафиксир|запиши|записать|отметь|сохрани\s+(что|запис)|^болел|^болит|^болела|^тошнит|^температур|^давление|^кружит|^плохо\s+спал|^самочувств)/i;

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
export const detectCats = t => detect(CAT_WORDS, t).filter(c => !(c === 'ct' && !/(^|[^а-я])кт([^а-я]|$)|томограф|компьютерн/i.test(t)));
export const detectZones = t => detect(ZONE_WORDS, t);

export function detectMember(text, members) {
  const ws = words(text);
  for (const m of members) {
    const first = m.name.split(' ')[0].toLowerCase().replace(/ё/g, 'е');
    const st = first.length > 3 ? first.slice(0, -1) : first;
    if (ws.some(w => w.startsWith(st))) return m.id;
  }
  return null;
}

/** Время → диапазон дат { from, to, label } */
export function parseTime(text, now = new Date()) {
  const t = text.toLowerCase().replace(/ё/g, 'е');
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
  return [d.title, d.clinic, catName(d.category), zoneName(d.zone), (d.tags || []).join(' '), d.text, d.conclusion, d.fileName]
    .filter(Boolean).join(' ').toLowerCase().replace(/ё/g, 'е');
}

/** Разбор запроса. Возвращает { intent, ... } */
export function analyze(text, st) {
  const clean = text.trim();
  if (ADVICE.test(clean)) return { intent: 'advice' };
  if (NOTE.test(clean)) {
    const body = clean
      .replace(/[,.!]?\s*(пожалуйста\s*)?(зафиксир[а-яё]*|запиши|записать|отметь|сохрани)(\s+(это|это\s+в\s+дневник|в\s+дневник))?[.!]?/gi, '')
      .replace(/\s{2,}/g, ' ').trim()
      .replace(/^[\s:;,.!—–-]+/, '').replace(/[\s:;,—–-]+$/, '');
    return { intent: 'note', text: body ? body[0].toUpperCase() + body.slice(1) : clean,
      zone: detectZones(clean)[0] || null, memberId: detectMember(clean, st.members) };
  }
  if (/^(привет|здравств|добрый|хай|hello|hi)\b/i.test(clean)) return { intent: 'hello' };
  if (/(что\s+ты\s+умеешь|помощь|help|как\s+пользоват)/i.test(clean)) return { intent: 'help' };
  return { intent: 'search', ...search(clean, st) };
}

export function search(text, st) {
  const memberId = detectMember(text, st.members) || st.currentMemberId;
  const cats = detectCats(text);
  const zones = detectZones(text);
  const time = parseTime(text);
  const memberStems = st.members.map(m => m.name.split(' ')[0].toLowerCase().slice(0, 3));
  const tokens = words(text)
    .filter(w => !STOP.has(w) && w.length > 2 && !/^\d+$/.test(w) && !memberStems.some(s => w.startsWith(s)))
    .filter(w => !MONTHS.some(m => w.startsWith(m)) && !/^(лет|зим|весн|осен|середин|начал|конц)/.test(w))
    .map(stem);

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

  const notes = (zones.length || /самочув|дневник|записи|заметк/i.test(text))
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
  return { category, zone, date, clinic, title: TITLES[category], confident: cats.length > 0 };
}
