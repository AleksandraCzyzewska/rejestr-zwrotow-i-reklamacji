// Data access: cases, photos (deleted with a case), settings.
import { runTx, reqP } from './db.js';
import { nextNumber } from './numbering.js';
import {
  DECISION_TYPES,
  DEFAULT_SETTINGS,
  GOODS_CONDITIONS,
  MAX_PHOTOS,
  SCHEMA_VERSION,
  getRegister,
  isClosedStatus,
} from './models.js';
import { isIsoDate, newId, todayISO } from './format.js';

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const date = (v) => (isIsoDate(v) ? v : '');

// Money values are integers (grosze) >= 0, otherwise null.
const money = (v) => {
  const n = num(v);
  return n !== null && Number.isInteger(n) && n >= 0 ? n : null;
};

function buildDecision(registerKey, input) {
  const d = input ?? {};
  return {
    type: DECISION_TYPES[registerKey].some((t) => t.key === d.type) ? d.type : '',
    decidedAt: date(d.decidedAt),
    communicatedAt: date(d.communicatedAt),
    refundAmount: money(d.refundAmount),
    refundedAt: date(d.refundedAt),
    shippingCost: money(d.shippingCost),
    lossCost: money(d.lossCost),
    goodsCondition: GOODS_CONDITIONS.some((g) => g.key === d.goodsCondition) ? d.goodsCondition : '',
    restock: d.restock === true,
  };
}

// Whitelists and normalizes form input into the stored case shape.
export function buildCaseFields(registerKey, input) {
  const reg = getRegister(registerKey);
  const customer = input.customer ?? {};
  const address = customer.address ?? {};
  const product = input.product ?? {};
  const quantity = Math.floor(num(product.quantity) ?? 1);

  return {
    status: reg.statuses.some((s) => s.key === input.status) ? input.status : reg.defaultStatus,
    reportedAt: date(input.reportedAt) || todayISO(),
    orderNumber: str(input.orderNumber),
    orderDate: date(input.orderDate),
    deliveryDate: date(input.deliveryDate),
    customer: {
      name: str(customer.name),
      email: str(customer.email),
      phone: str(customer.phone),
      address: { street: str(address.street), zip: str(address.zip), city: str(address.city) },
      bankAccount: str(customer.bankAccount),
    },
    product: {
      name: str(product.name),
      sku: str(product.sku),
      quantity: quantity >= 1 ? quantity : 1,
      lightSource: str(product.lightSource),
      powerW: num(product.powerW),
      voltage: str(product.voltage),
      brand: str(product.brand),
      serialOrBatch: str(product.serialOrBatch),
    },
    reason: reg.reasons.some((r) => r.key === input.reason) ? input.reason : '',
    description: str(input.description),
    decision: buildDecision(registerKey, input.decision),
  };
}

export async function createCase(registerKey, input) {
  getRegister(registerKey);
  const now = new Date().toISOString();
  const year = new Date(now).getFullYear();
  const fields = buildCaseFields(registerKey, input);

  return runTx(['cases', 'counters'], 'readwrite', async (tx) => {
    const number = await nextNumber(tx, registerKey, year);
    const record = {
      id: newId(),
      register: registerKey,
      number,
      ...fields,
      photoIds: [],
      history: [{ ts: now, from: null, to: fields.status, note: 'Utworzono sprawę' }],
      notes: [],
      createdAt: now,
      updatedAt: now,
      closedAt: isClosedStatus(registerKey, fields.status) ? now : null,
    };
    await reqP(tx.objectStore('cases').add(record));
    return record;
  });
}

export async function updateCase(id, input) {
  return runTx(['cases'], 'readwrite', async (tx) => {
    const store = tx.objectStore('cases');
    const existing = await reqP(store.get(id));
    if (!existing) throw new Error('Sprawa nie istnieje');

    const now = new Date().toISOString();
    const fields = buildCaseFields(existing.register, input);
    const history = [...(existing.history ?? [])];
    let closedAt = existing.closedAt ?? null;

    if (fields.status !== existing.status) {
      history.push({ ts: now, from: existing.status, to: fields.status, note: '' });
      closedAt = isClosedStatus(existing.register, fields.status) ? now : null;
    }

    const record = { ...existing, ...fields, history, closedAt, updatedAt: now };
    await reqP(store.put(record));
    return record;
  });
}

// Quick status change from the case card, with an optional note in the history.
export async function changeStatus(id, status, note = '') {
  return runTx(['cases'], 'readwrite', async (tx) => {
    const store = tx.objectStore('cases');
    const existing = await reqP(store.get(id));
    if (!existing) throw new Error('Sprawa nie istnieje');
    const reg = getRegister(existing.register);
    if (!reg.statuses.some((s) => s.key === status)) throw new Error('Nieznany status');
    if (status === existing.status) return existing;

    const now = new Date().toISOString();
    const record = {
      ...existing,
      status,
      history: [...(existing.history ?? []), { ts: now, from: existing.status, to: status, note: str(note).slice(0, 300) }],
      closedAt: isClosedStatus(existing.register, status) ? now : null,
      updatedAt: now,
    };
    await reqP(store.put(record));
    return record;
  });
}

export async function addNote(id, text) {
  const clean = str(text);
  if (!clean) throw new Error('Notatka jest pusta');
  if (clean.length > 2000) throw new Error('Notatka jest za długa (maks. 2000 znaków)');
  return runTx(['cases'], 'readwrite', async (tx) => {
    const store = tx.objectStore('cases');
    const existing = await reqP(store.get(id));
    if (!existing) throw new Error('Sprawa nie istnieje');
    const now = new Date().toISOString();
    const record = { ...existing, notes: [...(existing.notes ?? []), { id: newId(), ts: now, text: clean }], updatedAt: now };
    await reqP(store.put(record));
    return record;
  });
}

export async function deleteNote(id, noteId) {
  return runTx(['cases'], 'readwrite', async (tx) => {
    const store = tx.objectStore('cases');
    const existing = await reqP(store.get(id));
    if (!existing) throw new Error('Sprawa nie istnieje');
    const record = { ...existing, notes: (existing.notes ?? []).filter((n) => n.id !== noteId), updatedAt: new Date().toISOString() };
    await reqP(store.put(record));
    return record;
  });
}

export async function getCase(id) {
  const record = await runTx(['cases'], 'readonly', (tx) => reqP(tx.objectStore('cases').get(id)));
  return record ?? null;
}

// Newest first. Filters and sorting come in stage 3.
export async function listCases(registerKey) {
  getRegister(registerKey);
  const records = await runTx(['cases'], 'readonly', (tx) =>
    reqP(tx.objectStore('cases').index('register').getAll(registerKey)),
  );
  return records.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
}

export async function deleteCase(id) {
  return runTx(['cases', 'photos'], 'readwrite', async (tx) => {
    await reqP(tx.objectStore('cases').delete(id));
    const photoStore = tx.objectStore('photos');
    const keys = await reqP(photoStore.index('caseId').getAllKeys(id));
    for (const key of keys) {
      await reqP(photoStore.delete(key));
    }
  });
}

// Photos live in their own store; the case keeps the ordered list of ids.
// The limit is checked inside the transaction, so two tabs cannot exceed it.
export async function addPhoto(caseId, { blob, name, mime, width, height }) {
  return runTx(['cases', 'photos'], 'readwrite', async (tx) => {
    const cases = tx.objectStore('cases');
    const existing = await reqP(cases.get(caseId));
    if (!existing) throw new Error('Sprawa nie istnieje');
    const ids = existing.photoIds ?? [];
    if (ids.length >= MAX_PHOTOS) {
      const err = new Error(`Limit ${MAX_PHOTOS} zdjęć na sprawę`);
      err.code = 'PHOTO_LIMIT';
      throw err;
    }
    const now = new Date().toISOString();
    const photo = {
      id: newId(),
      caseId,
      name: str(name).slice(0, 200) || 'zdjecie.jpg',
      mime,
      width,
      height,
      size: blob.size,
      blob,
      createdAt: now,
    };
    await reqP(tx.objectStore('photos').add(photo));
    await reqP(cases.put({ ...existing, photoIds: [...ids, photo.id], updatedAt: now }));
    return photo;
  });
}

export async function listPhotos(caseId) {
  const photos = await runTx(['photos'], 'readonly', (tx) => reqP(tx.objectStore('photos').index('caseId').getAll(caseId)));
  return photos.sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
}

export async function deletePhoto(caseId, photoId) {
  return runTx(['cases', 'photos'], 'readwrite', async (tx) => {
    await reqP(tx.objectStore('photos').delete(photoId));
    const cases = tx.objectStore('cases');
    const existing = await reqP(cases.get(caseId));
    if (existing) {
      await reqP(
        cases.put({ ...existing, photoIds: (existing.photoIds ?? []).filter((id) => id !== photoId), updatedAt: new Date().toISOString() }),
      );
    }
  });
}

export async function getSettings() {
  const record = await runTx(['settings'], 'readonly', (tx) => reqP(tx.objectStore('settings').get('main')));
  const { id, ...rest } = record ?? {};
  return { ...DEFAULT_SETTINGS, ...rest, schemaVersion: SCHEMA_VERSION };
}

export async function saveSettings(patch) {
  return runTx(['settings'], 'readwrite', async (tx) => {
    const store = tx.objectStore('settings');
    const existing = (await reqP(store.get('main'))) ?? { id: 'main' };
    const record = { ...DEFAULT_SETTINGS, ...existing, ...patch, id: 'main', schemaVersion: SCHEMA_VERSION };
    await reqP(store.put(record));
    const { id, ...rest } = record;
    return rest;
  });
}

export async function listAllCases() {
  return runTx(['cases'], 'readonly', (tx) => reqP(tx.objectStore('cases').getAll()));
}

export async function countAll() {
  return runTx(['cases', 'photos'], 'readonly', async (tx) => ({
    cases: await reqP(tx.objectStore('cases').count()),
    photos: await reqP(tx.objectStore('photos').count()),
  }));
}

const ALL_STORES = ['cases', 'photos', 'counters', 'settings'];

// Everything needed for a backup, read in one consistent transaction.
export async function exportAll() {
  return runTx(ALL_STORES, 'readonly', async (tx) => ({
    cases: await reqP(tx.objectStore('cases').getAll()),
    photos: await reqP(tx.objectStore('photos').getAll()),
    counters: await reqP(tx.objectStore('counters').getAll()),
    settings: (await reqP(tx.objectStore('settings').get('main'))) ?? null,
  }));
}

// Replaces ALL data in one transaction: it either fully succeeds or changes nothing.
// photos: [{ id, caseId, name, mime, width, height, size, createdAt, blob }]
export async function replaceAll({ cases, photos, counters, settings }) {
  return runTx(ALL_STORES, 'readwrite', async (tx) => {
    for (const name of ALL_STORES) await reqP(tx.objectStore(name).clear());
    for (const record of cases) await reqP(tx.objectStore('cases').add(record));
    for (const photo of photos) await reqP(tx.objectStore('photos').add(photo));
    for (const counter of counters) await reqP(tx.objectStore('counters').put(counter));
    await reqP(tx.objectStore('settings').put({ ...DEFAULT_SETTINGS, ...settings, id: 'main', schemaVersion: SCHEMA_VERSION }));
  });
}

export async function deleteAllData() {
  return runTx(ALL_STORES, 'readwrite', async (tx) => {
    for (const name of ALL_STORES) await reqP(tx.objectStore(name).clear());
  });
}
