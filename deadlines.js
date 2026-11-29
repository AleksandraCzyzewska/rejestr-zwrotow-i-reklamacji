// Deadline calculation. Pure functions (no DOM, no storage) so they are easy to test.
// Dates are ISO strings YYYY-MM-DD; all math is done in UTC to avoid DST shifts.
import { isClosedStatus } from './models.js';
import { isIsoDate } from './format.js';

export const WITHDRAWAL_WINDOW_DAYS = 14;
const MS_PER_DAY = 86400000;

const pad = (n) => String(n).padStart(2, '0');

function toUtc(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(iso, days) {
  const date = new Date(toUtc(iso) + days * MS_PER_DAY);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

// Whole days from `fromIso` to `toIso` (negative when `toIso` is earlier).
export function daysBetween(fromIso, toIso) {
  return Math.round((toUtc(toIso) - toUtc(fromIso)) / MS_PER_DAY);
}

// state: 'ok' | 'soon' | 'overdue' | 'done' | 'none'
// - return:    due = reportedAt + returnDays,    completed by decision.refundedAt
// - complaint: due = reportedAt + complaintDays, completed by decision.communicatedAt
// A closed case is 'done'; a cancelled case has no deadline ('none').
export function computeDeadline(c, settings, todayIso) {
  const none = { state: 'none', dueDate: null, daysLeft: null, completedOn: null, late: false };
  if (!c || !isIsoDate(c.reportedAt) || !isIsoDate(todayIso)) return none;
  if (c.status === 'cancelled') return none;

  const isReturn = c.register === 'return';
  const days = isReturn ? settings.returnDays : settings.complaintDays;
  const soonDays = settings.soonDays ?? 3;
  const dueDate = addDays(c.reportedAt, days);

  const completionRaw = isReturn ? c.decision?.refundedAt : c.decision?.communicatedAt;
  const completedOn = isIsoDate(completionRaw) ? completionRaw : null;

  if (completedOn || isClosedStatus(c.register, c.status)) {
    return { state: 'done', dueDate, daysLeft: null, completedOn, late: Boolean(completedOn && completedOn > dueDate) };
  }

  const daysLeft = daysBetween(todayIso, dueDate);
  const state = daysLeft < 0 ? 'overdue' : daysLeft <= soonDays ? 'soon' : 'ok';
  return { state, dueDate, daysLeft, completedOn: null, late: false };
}

// Non-blocking warning: a withdrawal statement filed later than 14 days after delivery.
export function withdrawalWindowExceeded(c) {
  if (!c || c.register !== 'return') return false;
  if (!isIsoDate(c.deliveryDate) || !isIsoDate(c.reportedAt)) return false;
  return daysBetween(c.deliveryDate, c.reportedAt) > WITHDRAWAL_WINDOW_DAYS;
}
