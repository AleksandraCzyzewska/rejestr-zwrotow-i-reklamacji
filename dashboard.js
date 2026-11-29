// Dashboard: open cases per register (with deadline counters), refunds,
// average closing time, top reasons and top products.
import { REGISTERS, REGISTER_KEYS } from '../models.js';
import { T } from '../strings.js';
import { getSettings, listAllCases } from '../repo.js';
import { computeStats } from '../stats.js';
import { formatMoney, todayISO } from '../format.js';
import { presetFilters } from '../filterState.js';
import { h } from './components.js';

const d = T.dashboard;

// A link into the list with a preset filter (set before the hash navigation happens).
function statLink(registerKey, count, label, patch) {
  const reg = REGISTERS[registerKey];
  return h(
    'a',
    { class: 'stat-link', href: reg.listHash, onclick: () => presetFilters(registerKey, patch) },
    h('strong', {}, String(count)),
    ` ${label}`,
  );
}

function registerCard(registerKey, stats) {
  const reg = REGISTERS[registerKey];
  const s = stats.registers[registerKey];
  return h(
    'section',
    { class: 'stat-card stat-card-static', 'aria-label': reg.plural },
    h('a', { class: 'stat-title', href: reg.listHash, onclick: () => presetFilters(registerKey, {}) }, reg.plural),
    h('span', { class: 'stat-value' }, String(s.open)),
    h('span', { class: 'stat-note' }, d.openCases),
    h(
      'div',
      { class: 'stat-links' },
      statLink(registerKey, s.overdue, d.overdue, { scope: 'open', deadline: 'overdue' }),
      statLink(registerKey, s.soon, d.soon, { scope: 'open', deadline: 'soon' }),
      statLink(registerKey, s.total, d.total, { scope: 'all' }),
    ),
  );
}

function simpleTable(headers, rows) {
  return h(
    'div',
    { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': headers[0] },
    h(
      'table',
      { class: 'table table-compact' },
      h('thead', {}, h('tr', {}, headers.map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', {}, rows.map((cells) => h('tr', {}, cells.map((cell) => h('td', {}, cell))))),
    ),
  );
}

function reasonsCard(registerKey, stats) {
  const rows = stats.registers[registerKey].topReasons.map((r) => [r.label, String(r.count)]);
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, d.topReasons(REGISTERS[registerKey].plural)),
    rows.length ? simpleTable([d.colReason, d.colCount], rows) : h('p', { class: 'muted' }, d.noData),
  );
}

export async function renderDashboard() {
  const [cases, settings] = await Promise.all([listAllCases(), getSettings()]);
  const today = todayISO();
  const stats = computeStats(cases, settings, today);

  const monthLabel = new Date(`${today}T12:00:00`).toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' });
  const avg = (value) => (value === null ? d.avgNone : d.days(value));

  const refundsCard = h(
    'section',
    { class: 'card' },
    h('h2', {}, d.refundsTitle),
    h(
      'dl',
      { class: 'details' },
      h('dt', {}, d.thisMonth(monthLabel)),
      h('dd', {}, formatMoney(stats.refunds.month)),
      h('dt', {}, d.thisYear(today.slice(0, 4))),
      h('dd', {}, formatMoney(stats.refunds.year)),
    ),
    h('p', { class: 'muted' }, d.refundsNote),
  );

  const avgCard = h(
    'section',
    { class: 'card' },
    h('h2', {}, d.avgTitle),
    h(
      'dl',
      { class: 'details' },
      REGISTER_KEYS.flatMap((key) => [h('dt', {}, REGISTERS[key].plural), h('dd', {}, avg(stats.avgCloseDays[key]))]),
      h('dt', {}, d.avgAll),
      h('dd', {}, avg(stats.avgCloseDays.all)),
    ),
  );

  const productsCard = h(
    'section',
    { class: 'card card-wide' },
    h('h2', {}, d.topProducts),
    stats.topProducts.length
      ? simpleTable(
          [d.colProduct, d.colSku, d.colCount, d.colSplit],
          stats.topProducts.map((p) => [p.label, p.sku || T.common.none, String(p.count), `${p.byRegister.return} / ${p.byRegister.complaint}`]),
        )
      : h('p', { class: 'muted' }, d.noData),
  );

  return {
    title: d.title,
    node: h(
      'section',
      {},
      h('h1', {}, d.title),
      h('div', { class: 'stat-grid' }, REGISTER_KEYS.map((key) => registerCard(key, stats))),
      h('div', { class: 'card-grid' }, refundsCard, avgCard, REGISTER_KEYS.map((key) => reasonsCard(key, stats)), productsCard),
    ),
  };
}
