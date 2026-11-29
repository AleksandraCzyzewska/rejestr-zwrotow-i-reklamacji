// Domain constants: registers, statuses, reasons, decision types, lists.
// Labels here are domain vocabulary shown in the UI (Polish).

export const DB_NAME = 'rejestr-zwrotow-i-reklamacji';
export const SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS = Object.freeze({
  returnDays: 14,
  complaintDays: 14,
  soonDays: 3,
  lastExportAt: null,
});

// tone -> CSS class badge-<tone>
const RETURN_STATUSES = [
  { key: 'reported', label: 'Zgłoszony', tone: 'new' },
  { key: 'waiting_customer', label: 'Oczekuje na klienta', tone: 'waiting' },
  { key: 'in_transit', label: 'Towar w drodze', tone: 'progress' },
  { key: 'received', label: 'Towar odebrany', tone: 'progress' },
  { key: 'inspection', label: 'Kontrola towaru', tone: 'progress' },
  { key: 'decided', label: 'Decyzja podjęta', tone: 'decided' },
  { key: 'fulfilment', label: 'Realizacja (zwrot środków / wymiana)', tone: 'decided' },
  { key: 'closed', label: 'Zamknięty', tone: 'done', closed: true },
  { key: 'cancelled', label: 'Anulowany', tone: 'cancelled', closed: true },
];

const COMPLAINT_STATUSES = [
  { key: 'reported', label: 'Zgłoszona', tone: 'new' },
  { key: 'waiting_customer', label: 'Oczekuje na klienta', tone: 'waiting' },
  { key: 'in_transit', label: 'Towar w drodze', tone: 'progress' },
  { key: 'received', label: 'Towar odebrany', tone: 'progress' },
  { key: 'diagnosis', label: 'Diagnoza', tone: 'progress' },
  { key: 'decided', label: 'Decyzja podjęta', tone: 'decided' },
  { key: 'fulfilment', label: 'Realizacja (naprawa / wymiana / zwrot / obniżka)', tone: 'decided' },
  { key: 'closed', label: 'Zamknięta', tone: 'done', closed: true },
  { key: 'cancelled', label: 'Anulowana', tone: 'cancelled', closed: true },
];

const RETURN_REASONS = [
  { key: 'withdrawal', label: 'Odstąpienie bez podania przyczyny' },
  { key: 'style', label: 'Nie pasuje stylem / kolorem' },
  { key: 'size', label: 'Nie pasuje rozmiarem' },
  { key: 'expectations', label: 'Niezgodny z oczekiwaniami' },
  { key: 'wrong_order', label: 'Błędnie zamówiony' },
  { key: 'damaged', label: 'Otrzymano uszkodzony' },
  { key: 'other', label: 'Inne' },
];

const COMPLAINT_REASONS = [
  { key: 'no_light', label: 'Nie świeci / nie włącza się' },
  { key: 'flicker', label: 'Migotanie' },
  { key: 'buzz', label: 'Buczenie lub szum' },
  { key: 'overheat', label: 'Przegrzewanie się' },
  { key: 'transport_damage', label: 'Uszkodzenie w transporcie' },
  { key: 'broken_shade', label: 'Pęknięty lub uszkodzony klosz / szkło' },
  { key: 'defect', label: 'Wada wykonania / korozja / łuszczenie' },
  { key: 'controller', label: 'Nie działa pilot / ściemniacz / sterownik' },
  { key: 'not_as_described', label: 'Niezgodność z opisem' },
  { key: 'missing_parts', label: 'Brak elementów w zestawie' },
  { key: 'other', label: 'Inne' },
];

// Used from stage 2 (decision section); defined here so models stay in one place.
export const DECISION_TYPES = {
  return: [
    { key: 'refund', label: 'Zwrot środków' },
    { key: 'partial_refund', label: 'Częściowy zwrot środków' },
    { key: 'exchange', label: 'Wymiana' },
    { key: 'refusal', label: 'Odmowa' },
  ],
  complaint: [
    { key: 'repair', label: 'Naprawa' },
    { key: 'exchange', label: 'Wymiana' },
    { key: 'price_reduction', label: 'Obniżenie ceny' },
    { key: 'refund', label: 'Zwrot pieniędzy (odstąpienie)' },
    { key: 'rejected', label: 'Odrzucona' },
  ],
};

export const MAX_PHOTOS = 8;

export const GOODS_CONDITIONS = [
  { key: 'like_new', label: 'Jak nowy' },
  { key: 'damaged', label: 'Uszkodzony' },
  { key: 'to_repair', label: 'Do naprawy' },
  { key: 'to_dispose', label: 'Do utylizacji' },
];

export const LIGHT_SOURCES = [
  { key: 'led', label: 'LED wbudowany' },
  { key: 'e27', label: 'E27' },
  { key: 'e14', label: 'E14' },
  { key: 'gu10', label: 'GU10' },
  { key: 'gu53', label: 'GU5.3' },
  { key: 'g9', label: 'G9' },
  { key: 'other', label: 'Inne' },
  { key: 'none', label: 'Brak źródła światła' },
];

export const VOLTAGES = [
  { key: '230', label: '230 V' },
  { key: '24', label: '24 V' },
  { key: '12', label: '12 V' },
  { key: 'other', label: 'Inne' },
];

export const REGISTERS = {
  return: {
    key: 'return',
    prefix: 'ZW',
    singular: 'Zwrot',
    plural: 'Zwroty',
    addLabel: 'Dodaj zwrot',
    newTitle: 'Nowy zwrot',
    editTitle: 'Edycja zwrotu',
    listHash: '#/zwroty',
    newHash: '#/nowy-zwrot',
    reportedAtLabel: 'Data wpływu oświadczenia o odstąpieniu',
    statuses: RETURN_STATUSES,
    reasons: RETURN_REASONS,
    defaultStatus: 'reported',
  },
  complaint: {
    key: 'complaint',
    prefix: 'RK',
    singular: 'Reklamacja',
    plural: 'Reklamacje',
    addLabel: 'Dodaj reklamację',
    newTitle: 'Nowa reklamacja',
    editTitle: 'Edycja reklamacji',
    listHash: '#/reklamacje',
    newHash: '#/nowa-reklamacja',
    reportedAtLabel: 'Data zgłoszenia reklamacji',
    statuses: COMPLAINT_STATUSES,
    reasons: COMPLAINT_REASONS,
    defaultStatus: 'reported',
  },
};

export const REGISTER_KEYS = Object.keys(REGISTERS);

export function getRegister(key) {
  const reg = REGISTERS[key];
  if (!reg) throw new Error(`Nieznany rejestr: ${key}`);
  return reg;
}

export function getStatus(registerKey, statusKey) {
  return getRegister(registerKey).statuses.find((s) => s.key === statusKey) ?? null;
}

export function isClosedStatus(registerKey, statusKey) {
  return Boolean(getStatus(registerKey, statusKey)?.closed);
}

export function labelOf(list, key) {
  return list.find((item) => item.key === key)?.label ?? '';
}
