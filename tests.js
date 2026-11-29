// Tiny assertion runner (no libraries). Open tests/tests.html via the local server.
import { addDays, computeDeadline, daysBetween, withdrawalWindowExceeded } from '../js/deadlines.js';
import { isValidNrb, validateBankAccount, validateEmail, validatePhone, validateZip } from '../js/validators.js';
import { formatBytes, formatDate, formatMoney, isIsoDate, moneyToInput, normalizeText, parseMoney, pluralDays } from '../js/format.js';
import { defaultFilters, filterAndSort, hasActiveFilters } from '../js/filters.js';
import { fitSize } from '../js/images.js';
import { computeStats } from '../js/stats.js';
import { BACKUP_FORMAT, validateBackup } from '../js/backup.js';
import { isLowOnSpace } from '../js/storage.js';
import { localDateISO } from '../js/format.js';
import { formatNumber } from '../js/numbering.js';
import { getStatus, isClosedStatus } from '../js/models.js';
import { parseHash } from '../js/router.js';

const results = [];

function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (err) {
    results.push({ name, ok: false, error: String(err?.message ?? err) });
  }
}

function eq(actual, expected, label = '') {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) throw new Error(`${label} oczekiwano ${b}, otrzymano ${a}`);
}

const settings = { returnDays: 14, complaintDays: 14, soonDays: 3 };
const complaint = (extra = {}) => ({
  register: 'complaint',
  status: 'reported',
  reportedAt: '2026-11-01',
  decision: {},
  ...extra,
});
const ret = (extra = {}) => ({ register: 'return', status: 'reported', reportedAt: '2026-11-01', decision: {}, ...extra });

// --- dates ---
test('addDays: koniec miesiąca i roku', () => {
  eq(addDays('2026-12-25', 10), '2027-01-04');
  eq(addDays('2026-11-01', 14), '2026-11-15');
});
test('addDays: rok przestępny', () => {
  eq(addDays('2028-02-28', 1), '2028-02-29');
  eq(addDays('2026-02-28', 1), '2026-03-01');
});
test('daysBetween: dodatnie, ujemne, zero', () => {
  eq(daysBetween('2026-11-01', '2026-11-15'), 14);
  eq(daysBetween('2026-11-15', '2026-11-01'), -14);
  eq(daysBetween('2026-11-01', '2026-11-01'), 0);
});
test('daysBetween: zmiana czasu (marzec/październik) nie przesuwa dni', () => {
  eq(daysBetween('2026-03-25', '2026-04-01'), 7);
  eq(daysBetween('2026-10-20', '2026-11-03'), 14);
});
test('formatDate / isIsoDate', () => {
  eq(formatDate('2026-11-28'), '28.11.2026');
  eq(formatDate('bzdura'), '');
  eq(isIsoDate('2026-1-5'), false);
});

// --- deadlines ---
test('reklamacja: w terminie', () => {
  const r = computeDeadline(complaint(), settings, '2026-11-10');
  eq(r.state, 'ok');
  eq(r.dueDate, '2026-11-15');
  eq(r.daysLeft, 5);
});
test('reklamacja: zbliża się (próg 3 dni, włącznie)', () => {
  eq(computeDeadline(complaint(), settings, '2026-11-12').state, 'soon');
  eq(computeDeadline(complaint(), settings, '2026-11-11').state, 'ok');
});
test('reklamacja: ostatni dzień to "soon", dzień po to "overdue"', () => {
  const last = computeDeadline(complaint(), settings, '2026-11-15');
  eq([last.state, last.daysLeft], ['soon', 0]);
  const after = computeDeadline(complaint(), settings, '2026-11-16');
  eq([after.state, after.daysLeft], ['overdue', -1]);
});
test('reklamacja: zakończona przekazaniem decyzji klientowi', () => {
  const r = computeDeadline(complaint({ decision: { communicatedAt: '2026-11-14' } }), settings, '2026-12-30');
  eq([r.state, r.late], ['done', false]);
});
test('reklamacja: decyzja przekazana po terminie oznaczona jako late', () => {
  const r = computeDeadline(complaint({ decision: { communicatedAt: '2026-11-20' } }), settings, '2026-12-30');
  eq([r.state, r.late], ['done', true]);
});
test('reklamacja: sama data decyzji (bez przekazania) nie kończy terminu', () => {
  eq(computeDeadline(complaint({ decision: { decidedAt: '2026-11-05' } }), settings, '2026-11-20').state, 'overdue');
});
test('zwrot: termin liczony od returnDays, kończy go data zwrotu środków', () => {
  eq(computeDeadline(ret(), settings, '2026-11-02').dueDate, '2026-11-15');
  eq(computeDeadline(ret({ decision: { refundedAt: '2026-11-10' } }), settings, '2026-12-01').state, 'done');
  eq(computeDeadline(ret({ decision: { communicatedAt: '2026-11-10' } }), settings, '2026-12-01').state, 'overdue');
});
test('status zamykający daje "done", anulowany daje "none"', () => {
  eq(computeDeadline(complaint({ status: 'closed' }), settings, '2026-12-30').state, 'done');
  eq(computeDeadline(complaint({ status: 'cancelled' }), settings, '2026-12-30').state, 'none');
});
test('zmiana liczby dni w ustawieniach zmienia termin', () => {
  eq(computeDeadline(complaint(), { ...settings, complaintDays: 30 }, '2026-11-20').state, 'ok');
  eq(computeDeadline(complaint(), { ...settings, complaintDays: 30 }, '2026-11-20').dueDate, '2026-12-01');
  eq(computeDeadline(complaint(), { ...settings, soonDays: 10 }, '2026-11-10').state, 'soon');
});
test('brak daty zgłoszenia -> none', () => {
  eq(computeDeadline(complaint({ reportedAt: '' }), settings, '2026-11-10').state, 'none');
});
test('odstąpienie po 14 dniach od dostawy: ostrzeżenie', () => {
  eq(withdrawalWindowExceeded(ret({ deliveryDate: '2026-11-01', reportedAt: '2026-11-15' })), false);
  eq(withdrawalWindowExceeded(ret({ deliveryDate: '2026-11-01', reportedAt: '2026-11-16' })), true);
  eq(withdrawalWindowExceeded(ret({ reportedAt: '2026-11-16' })), false);
  eq(withdrawalWindowExceeded(complaint({ deliveryDate: '2026-01-01', reportedAt: '2026-11-16' })), false);
});

// --- validators ---
test('NRB: poprawny numer (z spacjami i prefiksem PL)', () => {
  eq(isValidNrb('61109010140000071219812874'), true);
  eq(isValidNrb('61 1090 1014 0000 0712 1981 2874'), true);
  eq(isValidNrb('PL61109010140000071219812874'), true);
});
test('NRB: zła suma kontrolna i zła długość', () => {
  eq(isValidNrb('61109010140000071219812875'), false);
  eq(validateBankAccount('61109010140000071219812875') !== '', true);
  eq(validateBankAccount('123') !== '', true);
  eq(validateBankAccount(''), '');
  eq(validateBankAccount('61 1090 1014 0000 0712 1981 2874'), '');
});
test('e-mail, telefon, kod pocztowy', () => {
  eq(validateEmail('jan@example.com'), '');
  eq(validateEmail('jan@'), validateEmail('zle'));
  eq(validateEmail('jan@example.com') === '' && validateEmail('jan@') !== '', true);
  eq(validatePhone('+48 600 700 800'), '');
  eq(validatePhone('600-700-800'), '');
  eq(validatePhone('12') !== '', true);
  eq(validatePhone('abc123456789') !== '', true);
  eq(validateZip('00-950'), '');
  eq(validateZip('00950') !== '', true);
  eq(validateEmail('') + validatePhone('') + validateZip(''), '');
});

// --- money ---
test('parseMoney', () => {
  eq(parseMoney('12,50'), 1250);
  eq(parseMoney('12.5'), 1250);
  eq(parseMoney('1 234,50'), 123450);
  eq(parseMoney('100'), 10000);
  eq(parseMoney(''), null);
  eq(Number.isNaN(parseMoney('abc')), true);
  eq(Number.isNaN(parseMoney('12,505')), true);
  eq(Number.isNaN(parseMoney('-5')), true);
});
test('formatMoney / moneyToInput', () => {
  eq(formatMoney(123450).replace(/\s/g, ' '), '1 234,50 zł');
  eq(formatMoney(null), '');
  eq(moneyToInput(1250), '12,50');
  eq(moneyToInput(null), '');
});
test('pluralDays', () => {
  eq([pluralDays(1), pluralDays(2), pluralDays(5), pluralDays(0)], ['dzień', 'dni', 'dni', 'dni']);
});

// --- misc ---
test('numeracja: formatNumber', () => {
  eq(formatNumber('ZW', 2026, 1), 'ZW/2026/0001');
  eq(formatNumber('RK', 2026, 12345), 'RK/2026/12345');
});
test('statusy: zamykające', () => {
  eq(isClosedStatus('return', 'closed'), true);
  eq(isClosedStatus('complaint', 'diagnosis'), false);
  eq(getStatus('return', 'inspection')?.label, 'Kontrola towaru');
  eq(getStatus('complaint', 'inspection'), null);
});
test('router: parseHash', () => {
  eq(parseHash('#/zwroty'), { name: 'list', register: 'return' });
  eq(parseHash('#/sprawa/abc/edytuj'), { name: 'form', id: 'abc' });
  eq(parseHash('#/sprawa/%E0%A4%A').name, 'notfound');
  eq(parseHash('').name, 'dashboard');
});

// --- filters and sorting ---
const mk = (n, extra = {}) => ({
  id: `c${n}`,
  register: 'complaint',
  number: `RK/2026/${String(n).padStart(4, '0')}`,
  status: 'reported',
  reason: 'flicker',
  reportedAt: '2026-11-10',
  createdAt: `2026-11-10T10:00:0${n}.000Z`,
  customer: { name: 'Jan Kowalski', email: 'jan@example.com' },
  product: { name: 'Lampa wisząca', sku: 'LW-1' },
  orderNumber: `ZAM-${n}`,
  decision: {},
  ...extra,
});
const fctx = { register: 'complaint', settings, today: '2026-11-12' };
const run = (cases, patch) => filterAndSort(cases, { ...defaultFilters(), scope: 'all', ...patch }, fctx).map((r) => r.c.id);

test('normalizeText: wielkość liter i polskie znaki', () => {
  eq(normalizeText('Łódź ŻÓŁĆ Gęślą'), 'lodz zolc gesla');
});
test('formatBytes', () => {
  eq([formatBytes(500), formatBytes(2048), formatBytes(2400000)], ['500 B', '2 KB', '2,3 MB']);
});
test('fitSize: zmniejsza do 1600 px, nie powiększa, zachowuje proporcje', () => {
  eq(fitSize(4000, 3000), { width: 1600, height: 1200 });
  eq(fitSize(3000, 4000), { width: 1200, height: 1600 });
  eq(fitSize(800, 600), { width: 800, height: 600 });
});
test('filtr: zakres otwarte / zamknięte / wszystkie', () => {
  const cases = [mk(1), mk(2, { status: 'closed' }), mk(3, { status: 'cancelled' })];
  eq(run(cases, { scope: 'open' }), ['c1']);
  eq(run(cases, { scope: 'closed' }).sort(), ['c2', 'c3']);
  eq(run(cases, { scope: 'all' }).length, 3);
});
test('wyszukiwanie: numer, klient, SKU, zamówienie, produkt; bez polskich znaków', () => {
  const cases = [
    mk(1, { customer: { name: 'Żaneta Łukasik', email: '' }, product: { name: 'Kinkiet', sku: 'KIN-77' } }),
    mk(2),
  ];
  eq(run(cases, { query: 'zaneta lukasik' }), ['c1']);
  eq(run(cases, { query: 'kin-77' }), ['c1']);
  eq(run(cases, { query: 'RK/2026/0002' }), ['c2']);
  eq(run(cases, { query: 'zam-2' }), ['c2']);
  eq(run(cases, { query: 'wisząca' }), ['c2']);
  eq(run(cases, { query: 'lampa kowalski' }).length, 1);
  eq(run(cases, { query: 'nic takiego' }), []);
});
test('filtry: status, powód, zakres dat (włącznie)', () => {
  const cases = [
    mk(1, { reportedAt: '2026-11-01' }),
    mk(2, { reportedAt: '2026-11-05', reason: 'buzz', status: 'decided' }),
    mk(3, { reportedAt: '2026-11-09' }),
  ];
  eq(run(cases, { status: 'decided' }), ['c2']);
  eq(run(cases, { reason: 'buzz' }), ['c2']);
  eq(run(cases, { from: '2026-11-05', to: '2026-11-09', sort: 'number', dir: 'asc' }), ['c2', 'c3']);
  eq(run(cases, { from: '2026-11-06' }), ['c3']);
});
test('filtr stanu terminu', () => {
  const cases = [mk(1, { reportedAt: '2026-11-11' }), mk(2, { reportedAt: '2026-10-20' }), mk(3, { reportedAt: '2026-11-11', status: 'closed' })];
  eq(run(cases, { deadline: 'ok' }), ['c1']);
  eq(run(cases, { deadline: 'overdue' }), ['c2']);
  eq(run(cases, { deadline: 'done' }), ['c3']);
});
test('sortowanie: data, numer (naturalny), status, termin', () => {
  const cases = [
    mk(2, { reportedAt: '2026-11-03', status: 'decided' }),
    mk(10, { reportedAt: '2026-11-01', status: 'reported' }),
    mk(1, { reportedAt: '2026-11-02', status: 'closed' }),
  ];
  eq(run(cases, { sort: 'reportedAt', dir: 'desc' }), ['c2', 'c1', 'c10']);
  eq(run(cases, { sort: 'reportedAt', dir: 'asc' }), ['c10', 'c1', 'c2']);
  eq(run(cases, { sort: 'number', dir: 'asc' }), ['c1', 'c2', 'c10']);
  eq(run(cases, { sort: 'status', dir: 'asc' }), ['c10', 'c2', 'c1']);
  // deadline: earliest due first; closed (no active deadline) always last, in both directions
  eq(run(cases, { sort: 'deadline', dir: 'asc' }), ['c10', 'c2', 'c1']);
  eq(run(cases, { sort: 'deadline', dir: 'desc' }), ['c2', 'c10', 'c1']);
});
test('hasActiveFilters: sortowanie nie jest filtrem', () => {
  eq(hasActiveFilters(defaultFilters()), false);
  eq(hasActiveFilters({ ...defaultFilters(), sort: 'number', dir: 'asc' }), false);
  eq(hasActiveFilters({ ...defaultFilters(), scope: 'all' }), true);
  eq(hasActiveFilters({ ...defaultFilters(), query: 'x' }), true);
});

// --- statistics ---
const sc = (id, register, extra = {}) => ({
  id,
  register,
  number: `${register === 'return' ? 'ZW' : 'RK'}/2026/${id}`,
  status: 'reported',
  reason: 'flicker',
  reportedAt: '2026-11-18',
  product: { name: 'Lampa', sku: 'LW-1' },
  decision: {},
  closedAt: null,
  ...extra,
});
const statsCases = [
  sc('0001', 'complaint', { reportedAt: '2026-11-01' }), // overdue on 2026-11-20
  sc('0002', 'complaint', { product: { name: 'Lampa wisząca', sku: 'lw-1' } }), // same SKU, ok
  sc('0003', 'complaint', {
    status: 'closed',
    reason: 'buzz',
    reportedAt: '2026-11-01',
    closedAt: '2026-11-11T12:00:00.000Z',
    product: { name: 'Kinkiet', sku: 'K-1' },
    decision: { refundAmount: 5000, refundedAt: '2026-11-11' },
  }),
  sc('0004', 'return', {
    status: 'closed',
    reason: 'withdrawal',
    reportedAt: '2026-11-05',
    closedAt: '2026-11-08T12:00:00.000Z',
    product: { name: 'Plafon', sku: 'PL-2' },
    decision: { refundAmount: 12050, refundedAt: '2026-03-02' },
  }),
  sc('0005', 'return', { reason: 'size', product: { name: 'Bez SKU', sku: '' } }),
];
const stats = computeStats(statsCases, settings, '2026-11-20');

test('statystyki: liczniki per rejestr (otwarte, po terminie, zbliża się)', () => {
  eq(
    [stats.registers.complaint.total, stats.registers.complaint.open, stats.registers.complaint.overdue, stats.registers.complaint.soon],
    [3, 2, 1, 0],
  );
  eq([stats.registers.return.total, stats.registers.return.open], [2, 1]);
});
test('statystyki: najczęstsze powody i produkty (SKU bez rozróżniania wielkości liter)', () => {
  eq(stats.registers.complaint.topReasons.map((r) => [r.key, r.count]), [['flicker', 2], ['buzz', 1]]);
  eq([stats.topProducts[0].sku, stats.topProducts[0].count], ['LW-1', 2]);
  eq(stats.topProducts.length, 4);
  eq(stats.topProducts.some((p) => p.label === 'Bez SKU'), true);
});
test('statystyki: zwrócone kwoty (miesiąc i rok wg daty zwrotu środków)', () => {
  eq(stats.refunds, { month: 5000, year: 17050 });
});
test('statystyki: średni czas zamknięcia, brak danych daje null', () => {
  eq(stats.avgCloseDays, { return: 3, complaint: 10, all: 6.5 });
  eq(computeStats([], settings, '2026-11-20').avgCloseDays, { return: null, complaint: null, all: null });
});
test('localDateISO, isLowOnSpace', () => {
  eq(localDateISO('2026-11-11T12:00:00.000Z'), '2026-11-11');
  eq(localDateISO('bzdura'), '');
  eq(isLowOnSpace({ usage: 1e6, quota: 1e9 }), false);
  eq(isLowOnSpace({ usage: 9.5e8, quota: 1e9 }), true);
  eq(isLowOnSpace({ usage: 91, quota: 100 }), true);
  eq(isLowOnSpace({ usage: null, quota: null }), false);
});

// --- backup validation ---
const bcase = (n, extra = {}) => ({
  id: `id${n}`,
  register: 'complaint',
  number: `RK/2026/${String(n).padStart(4, '0')}`,
  status: 'reported',
  reportedAt: '2026-11-10',
  reason: 'flicker',
  customer: { name: 'Jan', bankAccount: '123' },
  product: { name: 'Lampa', quantity: 1 },
  createdAt: '2026-11-10T10:00:00.000Z',
  updatedAt: '2026-11-10T10:00:00.000Z',
  photoIds: ['p1', 'ghost'],
  history: [],
  notes: [],
  decision: {},
  ...extra,
});
const bphoto = (id, caseId, extra = {}) => ({
  id,
  caseId,
  name: 'a.jpg',
  mime: 'image/jpeg',
  width: 10,
  height: 5,
  createdAt: '2026-11-10T11:00:00.000Z',
  data: 'data:image/jpeg;base64,AAECAw==',
  ...extra,
});
const backupDoc = (extra = {}) => ({
  app: BACKUP_FORMAT,
  schemaVersion: 1,
  exportedAt: '2026-11-28T12:00:00.000Z',
  options: { photos: true, bankAccounts: true },
  settings: { returnDays: 10, complaintDays: 20, soonDays: 2 },
  counters: [{ key: 'RK-2026', value: 1 }],
  cases: [bcase(1), bcase(2, { register: 'return', number: 'ZW/2026/0007', reason: 'size' })],
  photos: [bphoto('p1', 'id1')],
  ...extra,
});

test('import: poprawna kopia jest normalizowana', () => {
  const r = validateBackup(backupDoc());
  eq(r.ok, true);
  eq(r.summary, { returns: 1, complaints: 1, photos: 1, exportedAt: '2026-11-28T12:00:00.000Z', includesPhotos: true, includesBankAccounts: true });
  eq(r.data.cases[0].photoIds, ['p1'], 'photoIds odtworzone z istniejących zdjęć');
  eq(r.data.cases[1].photoIds, []);
  eq(r.data.photos[0].bytes.length, 4);
  eq(r.data.cases[0].customer.bankAccount, '123');
  eq([r.data.settings.returnDays, r.data.settings.complaintDays, r.data.settings.soonDays], [10, 20, 2]);
});
test('import: liczniki nie spadają poniżej największego użytego numeru', () => {
  const counters = Object.fromEntries(validateBackup(backupDoc()).data.counters.map((c) => [c.key, c.value]));
  eq(counters, { 'RK-2026': 1, 'ZW-2026': 7 });
  const noCounters = Object.fromEntries(validateBackup(backupDoc({ counters: undefined })).data.counters.map((c) => [c.key, c.value]));
  eq(noCounters, { 'RK-2026': 1, 'ZW-2026': 7 });
});
test('import: odrzuca obce pliki, nowszy schemat i brak listy spraw', () => {
  eq(validateBackup(null).ok, false);
  eq(validateBackup([]).ok, false);
  eq(validateBackup({ app: 'cos-innego', schemaVersion: 1, cases: [] }).ok, false);
  eq(validateBackup(backupDoc({ schemaVersion: 99 })).ok, false);
  eq(validateBackup(backupDoc({ schemaVersion: 'x' })).ok, false);
  eq(validateBackup(backupDoc({ cases: 'nie lista' })).ok, false);
  eq(validateBackup(backupDoc({ photos: 'nie lista' })).ok, false);
});
test('import: błędy spraw (duplikaty, brak id/numeru, zły rejestr)', () => {
  const bad = validateBackup(
    backupDoc({
      cases: [bcase(1), bcase(1), bcase(3, { number: 'RK/2026/0001' }), bcase(4, { register: 'inny' }), bcase(5, { id: '' }), 'tekst'],
    }),
  );
  eq(bad.ok, false);
  // 2 (powtórzony id + numer) + 1 (numer) + 1 (rejestr) + 1 (pusty id) + 1 (nie obiekt)
  eq(bad.errors.length, 6);
});
test('import: zdjęcia osierocone, uszkodzone i ponad limit są pomijane z ostrzeżeniem', () => {
  const many = Array.from({ length: 10 }, (_, i) => bphoto(`m${i}`, 'id1'));
  const r = validateBackup(
    backupDoc({
      photos: [
        ...many,
        bphoto('orphan', 'brak-takiej-sprawy'),
        bphoto('broken', 'id1', { data: 'data:image/jpeg;base64,@@@nie-base64@@@' }),
        bphoto('svg', 'id1', { data: 'data:image/svg+xml;base64,AAAA' }),
      ],
    }),
  );
  eq(r.ok, true);
  eq(r.data.photos.length, 8, 'maks. 8 zdjęć na sprawę');
  eq(r.data.cases[0].photoIds.length, 8);
  eq(r.warnings.length, 3);
});
test('import: nieprawidłowe wartości są normalizowane (status, ustawienia, closedAt)', () => {
  const r = validateBackup(
    backupDoc({
      settings: { returnDays: -5, complaintDays: 'x', soonDays: 1000 },
      cases: [bcase(1, { status: 'nie-ma-takiego', closedAt: '2026-11-11T10:00:00.000Z' })],
      photos: [],
    }),
  );
  eq(r.ok, true);
  eq(r.data.cases[0].status, 'reported');
  eq(r.data.cases[0].closedAt, null, 'closedAt tylko dla statusów zamykających');
  eq([r.data.settings.returnDays, r.data.settings.complaintDays, r.data.settings.soonDays], [14, 14, 3]);
});

// --- render ---
const failed = results.filter((r) => !r.ok);
const list = document.getElementById('results');
for (const r of results) {
  const li = document.createElement('li');
  li.textContent = `${r.ok ? 'OK' : 'BŁĄD'}: ${r.name}${r.ok ? '' : ` — ${r.error}`}`;
  if (!r.ok) li.className = 'warning';
  list.append(li);
}
document.getElementById('summary').textContent = `Zaliczone: ${results.length - failed.length} z ${results.length}`;
document.title = failed.length ? `FAIL (${failed.length})` : `PASS (${results.length})`;
window.__testResults = results;
