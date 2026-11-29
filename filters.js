// List filtering and sorting. Pure functions (no DOM, no storage).
import { computeDeadline } from './deadlines.js';
import { getRegister, isClosedStatus } from './models.js';
import { normalizeText } from './format.js';

export const SORT_FIELDS = ['reportedAt', 'deadline', 'number', 'status'];

export function defaultFilters() {
  return {
    query: '',
    scope: 'open', // 'open' | 'closed' | 'all'
    status: '',
    reason: '',
    deadline: '', // '' | 'ok' | 'soon' | 'overdue' | 'done'
    from: '', // reportedAt >= from (YYYY-MM-DD)
    to: '', // reportedAt <= to
    sort: 'reportedAt',
    dir: 'desc',
  };
}

// Sort order alone is not a "filter": it does not enable the "clear filters" button.
export function hasActiveFilters(filters) {
  const defaults = defaultFilters();
  return ['query', 'scope', 'status', 'reason', 'deadline', 'from', 'to'].some((key) => filters[key] !== defaults[key]);
}

function searchText(c) {
  return normalizeText(
    [c.number, c.customer?.name, c.customer?.email, c.product?.name, c.product?.sku, c.orderNumber].filter(Boolean).join(' '),
  );
}

// Returns [{ c, info }] where info is the deadline info of the case.
// ctx = { register, settings, today }
export function filterAndSort(cases, filters, ctx) {
  const terms = normalizeText(filters.query).split(/\s+/).filter(Boolean);
  const rows = [];

  for (const c of cases) {
    const closed = isClosedStatus(c.register, c.status);
    if (filters.scope === 'open' && closed) continue;
    if (filters.scope === 'closed' && !closed) continue;
    if (filters.status && c.status !== filters.status) continue;
    if (filters.reason && c.reason !== filters.reason) continue;
    if (filters.from && c.reportedAt < filters.from) continue;
    if (filters.to && c.reportedAt > filters.to) continue;

    const info = computeDeadline(c, ctx.settings, ctx.today);
    if (filters.deadline && info.state !== filters.deadline) continue;

    if (terms.length > 0) {
      const haystack = searchText(c);
      if (!terms.every((term) => haystack.includes(term))) continue;
    }
    rows.push({ c, info });
  }

  const statusOrder = getRegister(ctx.register).statuses.map((s) => s.key);
  const sign = filters.dir === 'asc' ? 1 : -1;
  const activeDue = (row) => (['ok', 'soon', 'overdue'].includes(row.info.state) ? row.info.dueDate : null);

  rows.sort((a, b) => {
    let result = 0;
    switch (filters.sort) {
      case 'number':
        result = a.c.number.localeCompare(b.c.number, 'pl', { numeric: true });
        break;
      case 'status':
        result = statusOrder.indexOf(a.c.status) - statusOrder.indexOf(b.c.status);
        break;
      case 'deadline': {
        const da = activeDue(a);
        const db = activeDue(b);
        // Cases without an active deadline always go last, in either direction.
        if (da === null && db !== null) return 1;
        if (da !== null && db === null) return -1;
        if (da !== null && db !== null) result = da < db ? -1 : da > db ? 1 : 0;
        break;
      }
      default:
        result = a.c.reportedAt < b.c.reportedAt ? -1 : a.c.reportedAt > b.c.reportedAt ? 1 : 0;
    }
    if (result !== 0) return result * sign;
    // Stable tie-breaker: newest created first.
    return a.c.createdAt < b.c.createdAt ? 1 : a.c.createdAt > b.c.createdAt ? -1 : 0;
  });

  return rows;
}
