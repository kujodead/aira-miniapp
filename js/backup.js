// Резервная копия архива: один файл .aira, зашифрованный паролем (PBKDF2 + AES-GCM).
// Формат: "AIRA1" | соль 16 | iv 12 | шифротекст [длина JSON 4 | JSON | файлы подряд]
import { S, exportFiles, replaceAll } from './store.js';

const MAGIC = new TextEncoder().encode('AIRA1');
const HEAD = MAGIC.length + 28;

async function keyFrom(password, salt) {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' }, raw,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function makeBackup(password) {
  const files = await exportFiles();
  const { chat, ...state } = S(); // переписку не сохраняем, только архив
  const json = new TextEncoder().encode(JSON.stringify({
    app: 'aira', created: new Date().toISOString(), state,
    files: files.map(f => ({ id: f.id, type: f.blob.type, size: f.blob.size })),
  }));
  const len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, json.length);
  const plain = await new Blob([len, json, ...files.map(f => f.blob)]).arrayBuffer();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(password, salt), plain);
  return new Blob([MAGIC, salt, iv, data], { type: 'application/octet-stream' });
}

const okId = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);
const okNum = v => v == null || typeof v === 'number';
const okRef = v => v == null || v === '' || okId(v);

function check(p) {
  const s = p && p.state;
  const lists = s && ['members', 'docs', 'events', 'notes', 'favorites'].every(k => Array.isArray(s[k]));
  if (!p || p.app !== 'aira' || !lists || !Array.isArray(p.files)) return false;
  return s.members.length > 0
    && s.members.every(m => okId(m.id) && typeof m.name === 'string' && m.name && okNum(m.age) && okNum(m.height) && okNum(m.weight))
    && s.docs.every(d => okId(d.id) && okId(d.memberId) && okRef(d.category) && okRef(d.zone) && typeof d.title === 'string')
    && s.events.every(e => okRef(e.zone) && okRef(e.memberId))
    && s.notes.every(n => okId(n.id) && okRef(n.zone) && typeof n.date === 'string' && typeof n.text === 'string')
    && s.favorites.every(okId) && p.files.every(f => okId(f.id) && Number.isInteger(f.size) && f.size >= 0)
    && s.members.some(m => m.id === s.currentMemberId) && Number.isInteger(s.seq);
}

/** Возвращает число документов. Бросает 'format' или 'password'; архив меняется только после полной проверки. */
export async function restoreBackup(file, password) {
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf.length < HEAD + 16 || !MAGIC.every((b, i) => buf[i] === b)) throw new Error('format');
  const at = MAGIC.length;
  let plain;
  try {
    const key = await keyFrom(password, buf.slice(at, at + 16));
    plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(at + 16, at + 28) }, key, buf.subarray(HEAD));
  } catch (e) { throw new Error('password'); }
  let p, pos;
  try {
    const n = new DataView(plain).getUint32(0);
    p = JSON.parse(new TextDecoder().decode(new Uint8Array(plain, 4, n)));
    pos = 4 + n;
  } catch (e) { throw new Error('format'); }
  if (!check(p) || pos + p.files.reduce((a, f) => a + f.size, 0) !== plain.byteLength) throw new Error('format');
  const files = p.files.map(f => {
    const blob = new Blob([new Uint8Array(plain, pos, f.size)], { type: String(f.type || '') });
    pos += f.size;
    return { id: f.id, blob };
  });
  await replaceAll({ ...p.state, chat: [] }, files);
  return p.state.docs.length;
}
