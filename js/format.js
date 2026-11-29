// Dates, ids. Dates are stored as ISO strings (YYYY-MM-DD or full ISO timestamps).

export function todayISO() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

// Full ISO timestamp -> local calendar date YYYY-MM-DD.
export function localDateISO(timestamp) {
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function isIsoDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

// 2026-11-28 -> 28.11.2026
export function formatDate(iso) {
  if (!isIsoDate(iso)) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

// Full ISO timestamp -> 28.11.2026 13:06
export function formatDateTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(date)
    .replace(',', '');
}

// Lowercase, no diacritics ("Łódź" -> "lodz"): for case-insensitive search.
export function normalizeText(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l');
}

// 1536 -> "2 KB", 2400000 -> "2,3 MB"
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

// 1 -> "dzień", everything else -> "dni" (za 2 dni, za 5 dni, za 0 dni).
export function pluralDays(n) {
  return n === 1 ? 'dzień' : 'dni';
}

// Money is stored in grosze (integers).
// "12,50" / "12.5" / "1 234,50" -> 1250 / 1250 / 123450; "" -> null; invalid -> NaN.
export function parseMoney(text) {
  const s = String(text ?? '').replace(/[\s ]/g, '');
  if (s === '') return null;
  const m = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(s);
  if (!m) return NaN;
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
}

// 123450 -> "1 234,50 zł"
export function formatMoney(grosze) {
  if (grosze === null || grosze === undefined || Number.isNaN(grosze)) return '';
  // useGrouping 'always': Polish locale skips the separator for 4-digit numbers by default.
  return new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN', useGrouping: 'always' }).format(grosze / 100);
}

// 1250 -> "12,50" (value for a text input)
export function moneyToInput(grosze) {
  if (grosze === null || grosze === undefined || Number.isNaN(grosze)) return '';
  return (grosze / 100).toFixed(2).replace('.', ',');
}

// crypto.randomUUID is only available in secure contexts (https, localhost).
export function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0'));
  return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10).join('')}`;
}
