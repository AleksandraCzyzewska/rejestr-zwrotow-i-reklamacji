// Dashboard statistics. Pure function: cases in, numbers out.
import { computeDeadline, daysBetween } from './deadlines.js';
import { REGISTER_KEYS, getRegister, isClosedStatus, labelOf } from './models.js';
import { isIsoDate, localDateISO, normalizeText } from './format.js';

const TOP_N = 5;

const roundOne = (n) => Math.round(n * 10) / 10;

function topEntries(map, limit) {
  return [...map.values()]
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'pl'))
    .slice(0, limit);
}

// Returns:
// {
//   registers: { return|complaint: { total, open, overdue, soon, topReasons: [{key,label,count}] } },
//   topProducts: [{ label, sku, count, byRegister: { return, complaint } }],
//   refunds: { month, year },                 // grosze, by decision.refundedAt
//   avgCloseDays: { return, complaint, all }  // null when nothing was closed
// }
export function computeStats(cases, settings, todayIso) {
  const registers = {};
  const reasonMaps = {};
  const closeSums = { return: { days: 0, n: 0 }, complaint: { days: 0, n: 0 } };
  for (const key of REGISTER_KEYS) {
    registers[key] = { total: 0, open: 0, overdue: 0, soon: 0, topReasons: [] };
    reasonMaps[key] = new Map();
  }

  const products = new Map();
  const refunds = { month: 0, year: 0 };
  const monthPrefix = todayIso.slice(0, 7);
  const yearPrefix = todayIso.slice(0, 4);

  // Oldest first, so labels (e.g. the product name for a SKU) do not depend on storage order.
  const ordered = [...cases].sort((a, b) => ((a.createdAt ?? '') < (b.createdAt ?? '') ? -1 : (a.createdAt ?? '') > (b.createdAt ?? '') ? 1 : 0));

  for (const c of ordered) {
    const reg = registers[c.register];
    if (!reg) continue;
    reg.total += 1;

    if (!isClosedStatus(c.register, c.status)) reg.open += 1;
    const info = computeDeadline(c, settings, todayIso);
    if (info.state === 'overdue') reg.overdue += 1;
    if (info.state === 'soon') reg.soon += 1;

    if (c.reason) {
      const label = labelOf(getRegister(c.register).reasons, c.reason) || c.reason;
      const entry = reasonMaps[c.register].get(c.reason) ?? { key: c.reason, label, count: 0 };
      entry.count += 1;
      reasonMaps[c.register].set(c.reason, entry);
    }

    const sku = (c.product?.sku ?? '').trim();
    const name = (c.product?.name ?? '').trim();
    if (sku || name) {
      const key = sku ? `sku:${normalizeText(sku)}` : `name:${normalizeText(name)}`;
      const entry = products.get(key) ?? { label: name || sku, sku, count: 0, byRegister: { return: 0, complaint: 0 } };
      entry.count += 1;
      entry.byRegister[c.register] += 1;
      products.set(key, entry);
    }

    const amount = c.decision?.refundAmount;
    const refundedAt = c.decision?.refundedAt;
    if (Number.isInteger(amount) && amount > 0 && isIsoDate(refundedAt)) {
      if (refundedAt.startsWith(yearPrefix)) refunds.year += amount;
      if (refundedAt.startsWith(monthPrefix)) refunds.month += amount;
    }

    if (c.status === 'closed' && c.closedAt && isIsoDate(c.reportedAt)) {
      const closedOn = localDateISO(c.closedAt);
      if (closedOn) {
        closeSums[c.register].days += Math.max(0, daysBetween(c.reportedAt, closedOn));
        closeSums[c.register].n += 1;
      }
    }
  }

  for (const key of REGISTER_KEYS) registers[key].topReasons = topEntries(reasonMaps[key], TOP_N);

  const avg = (sum) => (sum.n > 0 ? roundOne(sum.days / sum.n) : null);
  const all = { days: closeSums.return.days + closeSums.complaint.days, n: closeSums.return.n + closeSums.complaint.n };

  return {
    registers,
    topProducts: topEntries(products, TOP_N),
    refunds,
    avgCloseDays: { return: avg(closeSums.return), complaint: avg(closeSums.complaint), all: avg(all) },
  };
}
