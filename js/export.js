// Экспорт и отправка документов врачу:
// - 1 документ: реальный файл через navigator.share({ files }) с откатом на скачивание.
// - Несколько документов: склейка в один PDF («Подборка для врача.pdf») через лениво загружаемый pdf-lib.
import { idbGet, member, nameOf, catName } from './store.js';
import { ru, iso } from './search.js';
import { t } from './i18n.js';
import { track } from './analytics.js';
import { loadPdfJs, openPdf } from './pdfjs.js';

const A4_W = 595.28;
const A4_H = 841.89;
const MARGIN = 24;

let pdfLibP = null;
function loadPdfLib() {
  if (window.PDFLib) return Promise.resolve(window.PDFLib);
  if (!pdfLibP) {
    pdfLibP = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = new URL('vendor/pdf-lib.min.js', document.baseURI).href;
      s.onload = () => (window.PDFLib ? resolve(window.PDFLib) : reject(new Error('PDFLib unavailable')));
      s.onerror = () => { pdfLibP = null; reject(new Error(navigator.onLine === false ? 'offline' : 'vendor')); };
      document.head.appendChild(s);
    });
  }
  return pdfLibP;
}

function sanitizeFileName(name, ext) {
  const clean = String(name || 'document')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 64) || 'document';
  if (ext && !clean.toLowerCase().endsWith(ext.toLowerCase())) return clean + ext;
  return clean;
}

function extFromMime(mime) {
  if (!mime) return '.bin';
  if (mime === 'application/pdf') return '.pdf';
  if (mime === 'image/png') return '.png';
  if (mime === 'image/webp') return '.webp';
  if (mime.startsWith('image/')) return '.jpg';
  return '.bin';
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function canUseNativeShare() {
  // В headless/автоматизированном браузере и на десктопе navigator.share может зависать или мешать;
  // на телефонах/планшетах открываем нативную шторку «Поделиться».
  if (navigator.webdriver) return false;
  if (!navigator.share || !navigator.canShare) return false;
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const mobileUA = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  return coarse || mobileUA;
}

async function shareOrDownloadFile(blob, fileName, title, onStage) {
  const file = new File([blob], fileName, { type: blob.type || 'application/octet-stream' });
  if (canUseNativeShare()) {
    try {
      if (navigator.canShare({ files: [file] })) {
        onStage && onStage('share');
        await navigator.share({ files: [file], title: title || fileName });
        return 'shared';
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancelled';
    }
  }
  downloadBlob(blob, fileName);
  return 'downloaded';
}

async function blobToJpegBytes(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const maxSide = 2200;
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const jpg = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.9));
    return new Uint8Array(await jpg.arrayBuffer());
  } finally {
    URL.revokeObjectURL(url);
  }
}

function wrapText(ctx, text, maxW) {
  const lines = [];
  for (const para of String(text || '').split('\n')) {
    if (!para) { lines.push(''); continue; }
    const words = para.split(/\s+/);
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
  }
  return lines;
}

/** Рендерит текстовый/демо-документ в растровую A4-страницу (с полной поддержкой кириллицы). */
async function renderPaperToJpegBytes(d) {
  const W = 1240, H = 1754, P = 84;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fbfbf8';
  ctx.fillRect(0, 0, W, H);

  const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
  let y = P;

  // Шапка клиники и дата
  ctx.fillStyle = '#0b5fb0';
  ctx.font = `700 30px ${font}`;
  ctx.fillText(d.clinic || 'Aira', P, y + 26);
  ctx.fillStyle = '#666666';
  ctx.font = `500 24px ${font}`;
  const dateStr = d.date ? ru(d.date) : '';
  if (dateStr) {
    const tw = ctx.measureText(dateStr).width;
    ctx.fillText(dateStr, W - P - tw, y + 26);
  }
  y += 46;
  ctx.fillStyle = '#0b5fb0';
  ctx.fillRect(P, y, W - P * 2, 4);
  y += 44;

  // Заголовок
  ctx.fillStyle = '#111111';
  ctx.font = `700 36px ${font}`;
  for (const line of wrapText(ctx, (d.title || catName(d.category)).toUpperCase(), W - P * 2)) {
    ctx.fillText(line, P, y);
    y += 46;
  }
  y += 10;

  // Основной текст
  const m = member(d.memberId);
  const bodyText = d.text || `${t('Пациент')}: ${nameOf(m)}`;
  ctx.fillStyle = '#2a2a2e';
  ctx.font = `400 25px ${font}`;
  for (const line of wrapText(ctx, bodyText, W - P * 2)) {
    if (y > H - 180) break;
    ctx.fillText(line, P, y);
    y += 36;
  }
  y += 18;

  // Таблица показателей (если есть)
  if (d.fields && d.fields.length && y < H - 240) {
    const cols = [P, P + 460, P + 690, P + 860];
    ctx.fillStyle = '#666666';
    ctx.font = `600 22px ${font}`;
    ctx.fillText(t('Показатель'), cols[0], y);
    ctx.fillText(t('Результат'), cols[1], y);
    ctx.fillText(t('Ед.'), cols[2], y);
    ctx.fillText(t('Реф. знач.'), cols[3], y);
    y += 14;
    ctx.fillStyle = '#dddddd';
    ctx.fillRect(P, y, W - P * 2, 2);
    y += 32;

    for (const f of d.fields) {
      if (y > H - 200) break;
      ctx.fillStyle = '#1d1d1f';
      ctx.font = `400 23px ${font}`;
      ctx.fillText(String(f.name || ''), cols[0], y);
      ctx.font = `700 23px ${font}`;
      ctx.fillText(String(f.value || ''), cols[1], y);
      ctx.font = `400 22px ${font}`;
      ctx.fillStyle = '#444444';
      ctx.fillText(String(f.unit || ''), cols[2], y);
      ctx.fillText(String(f.ref || ''), cols[3], y);
      y += 14;
      ctx.fillStyle = '#eeeeee';
      ctx.fillRect(P, y, W - P * 2, 1);
      y += 30;
    }
    y += 16;
  }

  // Заключение
  if (d.conclusion && y < H - 160) {
    const lines = wrapText(ctx, d.conclusion, W - P * 2 - 44);
    const boxH = Math.min(H - y - 100, 58 + lines.length * 34 + 24);
    ctx.fillStyle = '#eef3f9';
    ctx.fillRect(P, y, W - P * 2, boxH);
    ctx.fillStyle = '#111111';
    ctx.font = `700 23px ${font}`;
    ctx.fillText(t('Заключение (текст документа):'), P + 22, y + 36);
    ctx.font = `400 23px ${font}`;
    let cy = y + 72;
    for (const line of lines) {
      if (cy > y + boxH - 16) break;
      ctx.fillText(line, P + 22, cy);
      cy += 34;
    }
  }

  // Нижний колонтитул
  ctx.fillStyle = '#999999';
  ctx.font = `400 20px ${font}`;
  ctx.fillText('Aira', P, H - 40);

  const jpg = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.9));
  return new Uint8Array(await jpg.arrayBuffer());
}

/** Поворот снимка из EXIF (1–8). Телефоны часто хранят вертикальное фото горизонтальным с такой пометкой. */
function jpegOrientation(bytes) {
  try {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (v.getUint16(0) !== 0xffd8) return 1;
    for (let p = 2; p + 4 <= v.byteLength;) {
      const marker = v.getUint16(p);
      if ((marker & 0xff00) !== 0xff00 || marker === 0xffda) return 1;
      if (marker === 0xffe1 && v.getUint32(p + 4) === 0x45786966) { // "Exif"
        const tiff = p + 10;
        const le = v.getUint16(tiff) === 0x4949;
        const ifd = tiff + v.getUint32(tiff + 4, le);
        for (let i = 0, n = v.getUint16(ifd, le); i < n; i++) {
          const at = ifd + 2 + i * 12;
          if (v.getUint16(at, le) !== 0x0112) continue;
          const o = v.getUint16(at + 8, le);
          return o >= 1 && o <= 8 ? o : 1;
        }
        return 1;
      }
      p += 2 + v.getUint16(p + 2);
    }
  } catch (e) { /* повреждённый EXIF — считаем, что поворота нет */ }
  return 1;
}

/** Вписывает картинку в A4. turn — поворот по часовой стрелке: 0, 90, 180 или 270; качество не теряется. */
async function appendImagePage(outDoc, imgBytes, isPng, turn = 0) {
  const embedded = isPng ? await outDoc.embedPng(imgBytes) : await outDoc.embedJpg(imgBytes);
  const side = turn === 90 || turn === 270;
  const srcW = side ? embedded.height : embedded.width;
  const srcH = side ? embedded.width : embedded.height;
  const scale = Math.min((A4_W - MARGIN * 2) / srcW, (A4_H - MARGIN * 2) / srcH);
  const w = srcW * scale;
  const h = srcH * scale;
  const x = (A4_W - w) / 2;
  const y = (A4_H - h) / 2;
  const page = outDoc.addPage([A4_W, A4_H]);
  // pdf-lib вращает вокруг левого нижнего угла картинки, поэтому сдвигаем точку привязки
  page.drawImage(embedded, {
    x: turn === 180 || turn === 270 ? x + w : x,
    y: turn === 90 || turn === 180 ? y + h : y,
    width: embedded.width * scale,
    height: embedded.height * scale,
    rotate: window.PDFLib.degrees(-turn),
  });
}

/** Запасной путь для PDF, которые pdf-lib не умеет копировать (например, с защитой): страницы картинками. */
async function appendRasterPdf(outDoc, data) {
  const pdf = await openPdf({ data });
  try {
    const pages = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const src = await pdf.getPage(n);
      const size = src.getViewport({ scale: 1 });
      const viewport = src.getViewport({ scale: Math.min(3, 2200 / Math.max(size.width, size.height)) });
      const c = document.createElement('canvas');
      c.width = Math.round(viewport.width); c.height = Math.round(viewport.height);
      // intent 'print' не зависит от отрисовки экрана: сборка не замрёт, если приложение свернули
      await src.render({ canvasContext: c.getContext('2d'), viewport, intent: 'print' }).promise;
      const jpg = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.9));
      c.width = c.height = 0; // сразу отдаём память, на телефоне её мало
      pages.push({ size, bytes: new Uint8Array(await jpg.arrayBuffer()) });
    }
    // добавляем только целиком прочитанный файл
    for (const { size, bytes } of pages) {
      const img = await outDoc.embedJpg(bytes);
      outDoc.addPage([size.width, size.height]).drawImage(img, { x: 0, y: 0, width: size.width, height: size.height });
    }
  } finally {
    pdf.destroy().catch(() => {});
  }
}

async function appendDocToPdf(outDoc, d, PDFLib, onProblem) {
  if (d.upload) {
    const blob = await idbGet(d.id).catch(() => null);
    if (!blob) {
      onProblem && onProblem(d);
      return false;
    }
    const isPdf = d.mime === 'application/pdf' || /\.pdf$/i.test(d.fileName || '');
    if (isPdf) {
      try {
        // без ignoreEncryption: иначе защищённый файл молча копируется пустыми страницами
        const src = await PDFLib.PDFDocument.load(await blob.arrayBuffer());
        const copied = await outDoc.copyPages(src, src.getPageIndices());
        copied.forEach(p => outDoc.addPage(p));
        return true;
      } catch (e) {
        console.warn('PDF copy failed, rendering pages instead', d.id, e);
      }
      try { await loadPdfJs(); } catch (e) { throw new Error(navigator.onLine === false ? 'offline' : 'vendor'); }
      try {
        await appendRasterPdf(outDoc, await blob.arrayBuffer());
        return true;
      } catch (e) {
        console.warn('PDF cannot be opened', d.id, e);
        const why = e && e.name === 'PasswordException'
          ? t('Файл защищён паролем и не вошёл в подборку.')
          : t('Файл не удалось открыть, он не вошёл в подборку.');
        const bytes = await renderPaperToJpegBytes({ ...d, text: `${d.fileName || d.title}\n\n${why}` });
        await appendImagePage(outDoc, bytes, false);
        onProblem && onProblem(d);
        return true;
      }
    }
    if (d.mime === 'image/jpeg' || d.mime === 'image/jpg') {
      try {
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const turn = { 1: 0, 3: 180, 6: 90, 8: 270 }[jpegOrientation(bytes)];
        if (turn !== undefined) { // зеркальные снимки (2, 4, 5, 7) выпрямит canvas ниже
          await appendImagePage(outDoc, bytes, false, turn);
          return true;
        }
      } catch (e) { /* convert via canvas */ }
    } else if (d.mime === 'image/png') {
      try {
        await appendImagePage(outDoc, new Uint8Array(await blob.arrayBuffer()), true);
        return true;
      } catch (e) { /* convert via canvas */ }
    }
    const jpgBytes = await blobToJpegBytes(blob);
    await appendImagePage(outDoc, jpgBytes, false);
    return true;
  }
  const paperBytes = await renderPaperToJpegBytes(d);
  await appendImagePage(outDoc, paperBytes, false);
  return true;
}

/** Отправляет один документ как реальный файл (PDF/фото), либо собирает PDF для демо-документа. */
export async function shareDocument(d, { onStage } = {}) {
  let blob, fileName;
  if (d.upload) {
    blob = await idbGet(d.id).catch(() => null);
    if (!blob) throw new Error('missing');
    const ext = extFromMime(d.mime || blob.type);
    fileName = sanitizeFileName(d.fileName || d.title, ext);
  } else {
    onStage && onStage('build');
    const PDFLib = await loadPdfLib();
    const out = await PDFLib.PDFDocument.create();
    await appendDocToPdf(out, d, PDFLib);
    const bytes = await out.save();
    blob = new Blob([bytes], { type: 'application/pdf' });
    fileName = sanitizeFileName(`${d.title}${d.date ? ' ' + d.date : ''}`, '.pdf');
  }
  const result = await shareOrDownloadFile(blob, fileName, d.title, onStage);
  if (result !== 'cancelled') track('share', { mode: 'single', upload: !!d.upload, method: result });
  return result;
}

/** Склеивает выбранные документы в один PDF. onProblem(d) вызывается для документа, который не вошёл. */
export async function exportBundlePdf(docs, { onStage, onProblem } = {}) {
  if (!docs || !docs.length) throw new Error('empty');
  onStage && onStage('build');
  const PDFLib = await loadPdfLib();
  const out = await PDFLib.PDFDocument.create();
  let added = 0;
  for (const d of docs) {
    const ok = await appendDocToPdf(out, d, PDFLib, onProblem);
    if (ok) added++;
  }
  if (!added) throw new Error('missing');
  const bytes = await out.save();
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const fileName = `${t('Подборка для врача')} (${iso(new Date())}).pdf`;
  const result = await shareOrDownloadFile(blob, fileName, t('Подборка для врача'), onStage);
  if (result !== 'cancelled') track('share', { mode: 'bundle', count: added, method: result });
  return result;
}
