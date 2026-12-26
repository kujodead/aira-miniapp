// Ленивая загрузка pdf.js: чтение текста, просмотр и запасная растеризация при сборке подборки.
const PDFJS = new URL('vendor/pdf.min.mjs', document.baseURI).href;
const PDFJS_WORKER = new URL('vendor/pdf.worker.min.mjs', document.baseURI).href;
let pdfjsP;

export function loadPdfJs() {
  if (!pdfjsP) pdfjsP = import(PDFJS).then(m => {
    m.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    return m;
  }).catch(e => {
    pdfjsP = null;
    throw e;
  });
  return pdfjsP;
}

/** isEvalSupported: false закрывает уязвимость CVE-2024-4367 этой версии pdf.js. */
export async function openPdf(src) {
  const pdfjs = await loadPdfJs();
  return pdfjs.getDocument({ ...src, isEvalSupported: false }).promise;
}
