// Format validators. Each returns '' when the value is fine (or empty),
// otherwise a Polish warning message. They never block saving.
import { T } from './strings.js';

export function validateEmail(value) {
  const s = String(value ?? '').trim();
  if (!s) return '';
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? '' : T.validation.email;
}

export function validatePhone(value) {
  const s = String(value ?? '').trim();
  if (!s) return '';
  if (!/^\+?[\d\s()-]+$/.test(s)) return T.validation.phone;
  const digits = s.replace(/\D/g, '').length;
  return digits >= 9 && digits <= 15 ? '' : T.validation.phone;
}

export function validateZip(value) {
  const s = String(value ?? '').trim();
  if (!s) return '';
  return /^\d{2}-\d{3}$/.test(s) ? '' : T.validation.zip;
}

// Polish NRB / IBAN: 26 digits (optional "PL" prefix, spaces allowed), mod-97 checksum.
export function isValidNrb(value) {
  const s = String(value ?? '').replace(/[\s-]/g, '').toUpperCase();
  const digits = s.startsWith('PL') ? s.slice(2) : s;
  if (!/^\d{26}$/.test(digits)) return false;
  // Move the first 4 characters ("PL" + 2 check digits) to the end; PL = 2521.
  const rearranged = `${digits.slice(2)}2521${digits.slice(0, 2)}`;
  let remainder = 0;
  for (const ch of rearranged) {
    remainder = (remainder * 10 + Number(ch)) % 97;
  }
  return remainder === 1;
}

export function validateBankAccount(value) {
  const s = String(value ?? '').replace(/[\s-]/g, '').toUpperCase();
  if (!s) return '';
  const digits = s.startsWith('PL') ? s.slice(2) : s;
  if (!/^\d{26}$/.test(digits)) return T.validation.bankFormat;
  return isValidNrb(s) ? '' : T.validation.bankChecksum;
}
