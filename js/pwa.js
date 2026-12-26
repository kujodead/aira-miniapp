// Установка на телефон, обновления и защита хранилища от очистки.
let promptEvent = null;
let onChange = () => {};

export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const canPrompt = () => !!promptEvent;

window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptEvent = e; onChange(); });
window.addEventListener('appinstalled', () => { promptEvent = null; onChange(); });

export const onInstallChange = fn => { onChange = fn; };

/** Системное окно установки. true — пользователь согласился. */
export async function install() {
  if (!promptEvent) return false;
  const p = promptEvent;
  promptEvent = null;
  p.prompt();
  const { outcome } = await p.userChoice;
  onChange();
  return outcome === 'accepted';
}

/** Просим браузер не удалять архив при нехватке места. */
export async function keepStorage() {
  try { return !!(navigator.storage && navigator.storage.persist && await navigator.storage.persist()); } catch (e) { return false; }
}

/** Тихо прогревает кэш тяжёлых библиотек (pdf.js, pdf-lib) в фоне, когда есть сеть. */
function scheduleVendorWarm(reg) {
  let done = false;
  const run = () => {
    if (done || !navigator.onLine) return;
    const conn = navigator.connection;
    if (conn && conn.saveData) return;
    const target = navigator.serviceWorker.controller || reg.active;
    if (!target) return;
    done = true;
    try { target.postMessage('warm-vendor'); } catch (e) { /* ignore */ }
  };
  const kick = () => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 5000 });
    else setTimeout(run, 2500);
  };
  if (document.readyState === 'complete') kick();
  else window.addEventListener('load', kick, { once: true });
  window.addEventListener('online', run);
}

/** onUpdate(apply) вызывается, когда скачана новая версия. */
export async function startOffline(onUpdate) {
  if (!('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.register('sw.js');
    let asked = false;
    const offer = sw => onUpdate(() => { asked = true; sw.postMessage('update'); });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) location.reload(); });
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const sw = reg.installing;
      sw && sw.addEventListener('statechange', () => { if (sw.state === 'installed' && navigator.serviceWorker.controller) offer(sw); });
    });
    navigator.serviceWorker.ready.then(readyReg => scheduleVendorWarm(readyReg)).catch(() => {});
  } catch (e) { console.warn('service worker', e); }
}
