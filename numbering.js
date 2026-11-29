// Case numbering: ZW/2026/0001, RK/2026/0001. Counter per register and year.
// Must be called inside a readwrite transaction that includes 'counters',
// so number allocation and saving the case commit together (no duplicates).
import { reqP } from './db.js';
import { getRegister } from './models.js';

export function formatNumber(prefix, year, value) {
  return `${prefix}/${year}/${String(value).padStart(4, '0')}`;
}

export async function nextNumber(tx, registerKey, year) {
  const prefix = getRegister(registerKey).prefix;
  const store = tx.objectStore('counters');
  const key = `${prefix}-${year}`;
  const record = await reqP(store.get(key));
  const value = (record?.value ?? 0) + 1;
  await reqP(store.put({ key, value }));
  return formatNumber(prefix, year, value);
}
