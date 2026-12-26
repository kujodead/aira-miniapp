// Локальный слой анонимной продуктовой аналитики (без ПДн и сетевых вызовов на этапе 1).
// На этапе 2 достаточно задать endpoint (VPS в РФ) для отправки накопленных событий.

const KEY = 'aira.analytics.v1';
const MAX_EVENTS = 250;
let endpoint = null;

function loadQueue() {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function saveQueue(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX_EVENTS)));
  } catch (e) { /* ignore quota */ }
}

function sanitizeProps(props) {
  if (!props || typeof props !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(props)) {
    if (typeof v === 'number' || typeof v === 'boolean') out[k] = v;
    else if (typeof v === 'string' && v.length <= 64) out[k] = v;
  }
  return out;
}

/** Записывает анонимное событие без персональных данных. */
export function track(event, props = {}) {
  if (!event || typeof event !== 'string') return;
  const entry = { event, ts: Date.now(), props: sanitizeProps(props) };
  const queue = loadQueue();
  queue.push(entry);
  saveQueue(queue);
  if (endpoint && typeof navigator !== 'undefined' && navigator.sendBeacon) {
    try {
      navigator.sendBeacon(endpoint, JSON.stringify(entry));
    } catch (e) { /* ignore */ }
  }
}

export function setAnalyticsEndpoint(url) { endpoint = url || null; }
export function getTrackedEvents() { return loadQueue(); }
export function clearTrackedEvents() {
  try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
}
