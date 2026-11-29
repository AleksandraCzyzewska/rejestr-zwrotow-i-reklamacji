// List of cases in one register: search, filters, sorting, open/closed scope.
// Filter state is kept per register while the page stays open.
import { getRegister, labelOf } from '../models.js';
import { T } from '../strings.js';
import { getSettings, listCases } from '../repo.js';
import { formatDate, todayISO } from '../format.js';
import { SORT_FIELDS, defaultFilters, filterAndSort, hasActiveFilters } from '../filters.js';
import { getFilters, setFilters } from '../filterState.js';
import { hrefs } from '../router.js';
import { deadlineBadge, h, statusBadge } from './components.js';

let controlId = 0;

function labelled(label, control) {
  const id = `flt-${++controlId}`;
  control.id = id;
  return h('div', { class: 'field' }, h('label', { for: id }, label), control);
}

function select(options) {
  return h(
    'select',
    {},
    options.map((o) => h('option', { value: o.value }, o.label)),
  );
}

export async function renderCaseList({ register }) {
  const reg = getRegister(register);
  const [cases, settings] = await Promise.all([listCases(register), getSettings()]);
  const f = T.filters;

  const header = h(
    'div',
    { class: 'page-header' },
    h('h1', {}, reg.plural),
    h('a', { class: 'btn btn-primary', href: reg.newHash }, reg.addLabel),
  );

  if (cases.length === 0) {
    return {
      title: reg.plural,
      node: h(
        'section',
        {},
        header,
        h('div', { class: 'empty' }, h('h2', {}, T.list.emptyTitle), h('p', {}, T.list.emptyText)),
      ),
    };
  }

  const filters = getFilters(register);
  const ctx = { register, settings, today: todayISO() };

  // --- controls ---
  const search = h('input', { type: 'search', placeholder: f.searchPlaceholder, autocomplete: 'off' });
  const statusSel = select([{ value: '', label: f.any }, ...reg.statuses.map((s) => ({ value: s.key, label: s.label }))]);
  const reasonSel = select([{ value: '', label: f.any }, ...reg.reasons.map((r) => ({ value: r.key, label: r.label }))]);
  const deadlineSel = select([
    { value: '', label: f.any },
    ...['ok', 'soon', 'overdue', 'done'].map((k) => ({ value: k, label: f.deadlineStates[k] })),
  ]);
  const fromInput = h('input', { type: 'date' });
  const toInput = h('input', { type: 'date' });
  const sortSel = select(SORT_FIELDS.map((k) => ({ value: k, label: f.sortFields[k] })));
  const dirSel = select([
    { value: 'desc', label: f.desc },
    { value: 'asc', label: f.asc },
  ]);

  const SCOPES = ['open', 'closed', 'all'];
  const scopeButtons = SCOPES.map((key) =>
    h(
      'button',
      {
        type: 'button',
        class: 'seg',
        onclick: () => {
          filters.scope = key;
          update();
        },
      },
      f.scope[key],
    ),
  );

  const clearBtn = h(
    'button',
    {
      type: 'button',
      class: 'btn',
      onclick: () => {
        Object.assign(filters, { ...defaultFilters(), sort: filters.sort, dir: filters.dir });
        update();
      },
    },
    f.clear,
  );

  const bindings = [
    [search, 'query', 'input'],
    [statusSel, 'status', 'change'],
    [reasonSel, 'reason', 'change'],
    [deadlineSel, 'deadline', 'change'],
    [fromInput, 'from', 'change'],
    [toInput, 'to', 'change'],
    [sortSel, 'sort', 'change'],
    [dirSel, 'dir', 'change'],
  ];
  for (const [control, key, eventName] of bindings) {
    control.addEventListener(eventName, () => {
      filters[key] = control.value;
      update();
    });
  }

  const count = h('p', { class: 'muted', role: 'status' });
  const results = h('div', { class: 'results' });

  const filterBar = h(
    'form',
    { class: 'filters', role: 'search', onsubmit: (event) => event.preventDefault() },
    labelled(f.search, search),
    h('div', { class: 'field field-scope' }, h('span', { class: 'label-like', id: 'scope-label' }, f.scopeLabel), h('div', { class: 'seg-group', role: 'group', 'aria-labelledby': 'scope-label' }, scopeButtons)),
    labelled(f.status, statusSel),
    labelled(f.reason, reasonSel),
    labelled(f.deadline, deadlineSel),
    labelled(f.from, fromInput),
    labelled(f.to, toInput),
    labelled(f.sort, sortSel),
    labelled(f.dir, dirSel),
    h('div', { class: 'field field-end' }, clearBtn),
  );

  function buildTable(rows) {
    const body = rows.map(({ c, info }) =>
      h(
        'tr',
        {},
        h('td', { 'data-label': T.list.number }, h('a', { href: hrefs.caseDetail(c.id) }, c.number)),
        h('td', { 'data-label': T.list.reportedAt }, formatDate(c.reportedAt)),
        h('td', { 'data-label': T.list.customer }, c.customer?.name || T.common.none),
        h(
          'td',
          { 'data-label': T.list.product },
          c.product?.name || T.common.none,
          c.product?.sku ? h('small', { class: 'sub' }, `SKU: ${c.product.sku}`) : null,
        ),
        h('td', { 'data-label': T.list.reason }, labelOf(reg.reasons, c.reason) || T.common.none),
        h('td', { 'data-label': T.list.status }, statusBadge(register, c.status)),
        h('td', { 'data-label': T.list.deadline }, deadlineBadge(info)),
      ),
    );
    return h(
      'div',
      { class: 'table-wrap table-cards', tabindex: '0', role: 'region', 'aria-label': reg.plural },
      h(
        'table',
        { class: 'table' },
        h('caption', { class: 'sr-only' }, reg.plural),
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            ['number', 'reportedAt', 'customer', 'product', 'reason', 'status', 'deadline'].map((k) =>
              h('th', { scope: 'col' }, T.list[k]),
            ),
          ),
        ),
        h('tbody', {}, body),
      ),
    );
  }

  function update() {
    setFilters(register, filters);

    // keep controls in sync with the state (also after "clear")
    search.value = filters.query;
    statusSel.value = filters.status;
    reasonSel.value = filters.reason;
    deadlineSel.value = filters.deadline;
    fromInput.value = filters.from;
    toInput.value = filters.to;
    sortSel.value = filters.sort;
    dirSel.value = filters.dir;
    scopeButtons.forEach((btn, i) => btn.setAttribute('aria-pressed', String(SCOPES[i] === filters.scope)));
    clearBtn.hidden = !hasActiveFilters(filters);

    const rows = filterAndSort(cases, filters, ctx);
    count.textContent = f.showing(rows.length, cases.length);
    results.replaceChildren(
      rows.length > 0
        ? buildTable(rows)
        : h('div', { class: 'empty' }, h('h2', {}, f.noResultsTitle), h('p', {}, f.noResultsText)),
    );
  }

  update();

  return {
    title: reg.plural,
    node: h('section', {}, header, filterBar, count, results),
  };
}
