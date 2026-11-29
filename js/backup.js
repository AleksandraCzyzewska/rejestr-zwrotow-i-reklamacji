// Backup: build a JSON file from the stored data, and validate/normalize a file before import.
// validateBackup is pure (no DOM, no storage) so it can be tested.
import { DB_NAME, DEFAULT_SETTINGS, MAX_PHOTOS, REGISTER_KEYS, SCHEMA_VERSION, getStatus, isClosedStatus } from './models.js';
import { buildCaseFields, replaceAll } from './repo.js';
import { newId } from './format.js';
import { T } from './strings.js';

export const BACKUP_FORMAT = DB_NAME;

const pad = (n) => String(n).padStart(2, '0');

export function backupFileName(now = new Date()) {
  return `rejestr-kopia-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.json`;
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

// data = result of repo.exportAll(). Returns a Blob with the JSON document.
// Customer bank accounts are left out unless options.bankAccounts is true.
export async function buildBackup(data, { photos = true, bankAccounts = false } = {}, now = new Date()) {
  const cases = data.cases.map((c) => {
    const copy = { ...c, customer: { ...c.customer, bankAccount: bankAccounts ? (c.customer?.bankAccount ?? '') : '' } };
    if (!photos) copy.photoIds = [];
    return copy;
  });

  const { id: _ignored, ...settings } = data.settings ?? {};
  const head = JSON.stringify({
    app: BACKUP_FORMAT,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    options: { photos, bankAccounts },
    settings,
    counters: data.counters,
  });

  // Built as separate parts so a large backup is never one giant string.
  const parts = [head.slice(0, -1), ',"cases":[', cases.map((c) => JSON.stringify(c)).join(',\n'), '],"photos":['];
  if (photos) {
    let first = true;
    for (const p of data.photos) {
      const dataUrl = await blobToDataUrl(p.blob);
      parts.push(
        (first ? '' : ',\n') +
          JSON.stringify({ id: p.id, caseId: p.caseId, name: p.name, mime: p.mime, width: p.width, height: p.height, size: p.size, createdAt: p.createdAt, data: dataUrl }),
      );
      first = false;
    }
  }
  parts.push(']}');
  return new Blob(parts, { type: 'application/json' });
}

// --- validation ---

const isTimestamp = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function int(value, min, max, fallback) {
  return Number.isInteger(value) && value >= min && value <= max ? value : fallback;
}

// Returns { ok: false, errors } or { ok: true, data, summary, warnings }.
// `data` is normalized and safe to store: { cases, photos (with bytes), counters, settings }.
export function validateBackup(raw) {
  const E = T.backup.errors;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.app !== BACKUP_FORMAT) {
    return { ok: false, errors: [E.notBackup] };
  }
  if (!Number.isInteger(raw.schemaVersion) || raw.schemaVersion < 1) return { ok: false, errors: [E.badVersion] };
  if (raw.schemaVersion > SCHEMA_VERSION) return { ok: false, errors: [E.newerVersion] };
  // Older schema versions would be migrated here (none yet).
  if (!Array.isArray(raw.cases)) return { ok: false, errors: [E.casesMissing] };
  if (raw.photos !== undefined && !Array.isArray(raw.photos)) return { ok: false, errors: [E.photosNotList] };

  const errors = [];
  const warnings = [];
  const fallbackTs = isTimestamp(raw.exportedAt) ? raw.exportedAt : '1970-01-01T00:00:00.000Z';
  const ids = new Set();
  const numbers = new Set();
  const cases = [];

  raw.cases.forEach((rc, index) => {
    const where = E.caseLabel(index + 1);
    if (!rc || typeof rc !== 'object' || Array.isArray(rc)) {
      errors.push(`${where}: ${E.notObject}`);
      return;
    }
    const before = errors.length;
    if (typeof rc.id !== 'string' || !rc.id) errors.push(`${where}: ${E.missingId}`);
    else if (ids.has(rc.id)) errors.push(`${where}: ${E.duplicateId}`);
    if (!REGISTER_KEYS.includes(rc.register)) errors.push(`${where}: ${E.badRegister}`);
    const number = text(rc.number, 40);
    if (!number) errors.push(`${where}: ${E.missingNumber}`);
    else if (numbers.has(number)) errors.push(`${where}: ${E.duplicateNumber}`);
    if (errors.length > before) return;

    ids.add(rc.id);
    numbers.add(number);

    const fields = buildCaseFields(rc.register, rc);
    const createdAt = isTimestamp(rc.createdAt) ? rc.createdAt : fallbackTs;
    const history = (Array.isArray(rc.history) ? rc.history : [])
      .filter((h) => h && typeof h === 'object' && getStatus(rc.register, h.to))
      .map((h) => ({
        ts: isTimestamp(h.ts) ? h.ts : createdAt,
        from: getStatus(rc.register, h.from) ? h.from : null,
        to: h.to,
        note: text(h.note, 300),
      }));
    const notes = (Array.isArray(rc.notes) ? rc.notes : [])
      .filter((n) => n && typeof n === 'object' && text(n.text, 2000))
      .map((n) => ({ id: typeof n.id === 'string' && n.id ? n.id : newId(), ts: isTimestamp(n.ts) ? n.ts : createdAt, text: text(n.text, 2000) }));

    cases.push({
      id: rc.id,
      register: rc.register,
      number,
      ...fields,
      photoIds: [], // rebuilt below from the photos that are really in the file
      history,
      notes,
      createdAt,
      updatedAt: isTimestamp(rc.updatedAt) ? rc.updatedAt : createdAt,
      closedAt: isClosedStatus(rc.register, fields.status) && isTimestamp(rc.closedAt) ? rc.closedAt : null,
    });
  });

  if (errors.length > 0) return { ok: false, errors };

  // photos
  const caseById = new Map(cases.map((c) => [c.id, c]));
  const perCase = new Map();
  const photos = [];
  let orphans = 0;
  let broken = 0;
  let overLimit = 0;

  for (const rp of raw.photos ?? []) {
    if (!rp || typeof rp !== 'object' || typeof rp.id !== 'string' || !rp.id) {
      broken += 1;
      continue;
    }
    const owner = caseById.get(rp.caseId);
    if (!owner) {
      orphans += 1;
      continue;
    }
    const match = typeof rp.data === 'string' ? /^data:(image\/(?:jpeg|png|webp));base64,/.exec(rp.data.slice(0, 40)) : null;
    let bytes = null;
    if (match) {
      try {
        bytes = base64ToBytes(rp.data.slice(match[0].length));
      } catch {
        bytes = null;
      }
    }
    if (!bytes || bytes.length === 0) {
      broken += 1;
      continue;
    }
    const count = perCase.get(owner.id) ?? 0;
    if (count >= MAX_PHOTOS) {
      overLimit += 1;
      continue;
    }
    perCase.set(owner.id, count + 1);
    photos.push({
      id: rp.id,
      caseId: owner.id,
      name: text(rp.name, 200) || 'zdjecie.jpg',
      mime: match[1],
      width: int(rp.width, 0, 100000, 0),
      height: int(rp.height, 0, 100000, 0),
      size: bytes.length,
      createdAt: isTimestamp(rp.createdAt) ? rp.createdAt : owner.createdAt,
      bytes,
    });
  }
  // Rebuild each case's photoIds from the photos really present, oldest first
  // (the same order as when photos were added).
  const byCase = new Map();
  for (const ph of photos) {
    if (!byCase.has(ph.caseId)) byCase.set(ph.caseId, []);
    byCase.get(ph.caseId).push(ph);
  }
  for (const c of cases) {
    const own = byCase.get(c.id) ?? [];
    own.sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
    c.photoIds = own.map((ph) => ph.id);
  }
  if (orphans) warnings.push(T.backup.warnings.orphanPhotos(orphans));
  if (broken) warnings.push(T.backup.warnings.badPhotos(broken));
  if (overLimit) warnings.push(T.backup.warnings.tooManyPhotos(overLimit));

  // counters: never lower than the highest number actually used, so new numbers cannot collide
  const counters = new Map();
  for (const rc of Array.isArray(raw.counters) ? raw.counters : []) {
    if (rc && /^(ZW|RK)-\d{4}$/.test(rc.key) && Number.isInteger(rc.value) && rc.value >= 0) counters.set(rc.key, rc.value);
  }
  for (const c of cases) {
    const m = /^(ZW|RK)\/(\d{4})\/(\d+)$/.exec(c.number);
    if (m) {
      const key = `${m[1]}-${m[2]}`;
      counters.set(key, Math.max(counters.get(key) ?? 0, Number(m[3])));
    }
  }

  const s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const settings = {
    returnDays: int(s.returnDays, 1, 365, DEFAULT_SETTINGS.returnDays),
    complaintDays: int(s.complaintDays, 1, 365, DEFAULT_SETTINGS.complaintDays),
    soonDays: int(s.soonDays, 0, 60, DEFAULT_SETTINGS.soonDays),
    lastExportAt: isTimestamp(raw.exportedAt) ? raw.exportedAt : null,
  };

  return {
    ok: true,
    data: { cases, photos, counters: [...counters].map(([key, value]) => ({ key, value })), settings },
    summary: {
      returns: cases.filter((c) => c.register === 'return').length,
      complaints: cases.filter((c) => c.register === 'complaint').length,
      photos: photos.length,
      exportedAt: isTimestamp(raw.exportedAt) ? raw.exportedAt : null,
      includesPhotos: raw.options ? raw.options.photos !== false : photos.length > 0,
      includesBankAccounts: raw.options ? raw.options.bankAccounts === true : false,
    },
    warnings,
  };
}

// Stores validated data (replaces everything).
export async function applyBackup(data) {
  const photos = data.photos.map(({ bytes, ...meta }) => ({ ...meta, blob: new Blob([bytes], { type: meta.mime }) }));
  await replaceAll({ cases: data.cases, photos, counters: data.counters, settings: data.settings });
}
