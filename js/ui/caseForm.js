// Create / edit form for both registers.
import { DECISION_TYPES, GOODS_CONDITIONS, LIGHT_SOURCES, VOLTAGES, getRegister } from '../models.js';
import { T } from '../strings.js';
import { createCase, getCase, updateCase } from '../repo.js';
import { moneyToInput, parseMoney, todayISO } from '../format.js';
import { hrefs, navigate } from '../router.js';
import { validateBankAccount, validateEmail, validatePhone, validateZip } from '../validators.js';
import { h, formField, toast } from './components.js';

const MONEY_FIELDS = ['refundAmount', 'shippingCost', 'lossCost'];

function blankCase(reg) {
  return {
    status: reg.defaultStatus,
    reportedAt: todayISO(),
    reason: '',
    description: '',
    orderNumber: '',
    orderDate: '',
    deliveryDate: '',
    customer: { name: '', email: '', phone: '', address: { street: '', zip: '', city: '' }, bankAccount: '' },
    product: { name: '', sku: '', quantity: 1, lightSource: '', powerW: null, voltage: '', brand: '', serialOrBatch: '' },
    decision: {},
  };
}

function collect(formData) {
  const v = (name) => String(formData.get(name) ?? '').trim();
  return {
    status: v('status'),
    reportedAt: v('reportedAt'),
    reason: v('reason'),
    description: v('description'),
    orderNumber: v('orderNumber'),
    orderDate: v('orderDate'),
    deliveryDate: v('deliveryDate'),
    customer: {
      name: v('customerName'),
      email: v('customerEmail'),
      phone: v('customerPhone'),
      address: { street: v('street'), zip: v('zip'), city: v('city') },
      bankAccount: v('bankAccount'),
    },
    product: {
      name: v('productName'),
      sku: v('sku'),
      quantity: v('quantity'),
      lightSource: v('lightSource'),
      powerW: v('powerW'),
      voltage: v('voltage'),
      brand: v('brand'),
      serialOrBatch: v('serialOrBatch'),
    },
    decision: {
      type: v('decisionType'),
      decidedAt: v('decidedAt'),
      communicatedAt: v('communicatedAt'),
      refundAmount: parseMoney(v('refundAmount')),
      refundedAt: v('refundedAt'),
      shippingCost: parseMoney(v('shippingCost')),
      lossCost: parseMoney(v('lossCost')),
      goodsCondition: v('goodsCondition'),
      restock: formData.get('restock') === 'on',
    },
  };
}

// True when any stored value triggers a format warning.
function hasWarnings(input) {
  return Boolean(
    validateEmail(input.customer.email) ||
      validatePhone(input.customer.phone) ||
      validateZip(input.customer.address.zip) ||
      validateBankAccount(input.customer.bankAccount),
  );
}

const withPlaceholder = (list) => [
  { value: '', label: T.common.choose },
  ...list.map((item) => ({ value: item.key, label: item.label })),
];

// Returns null when editing a case that does not exist.
export async function renderCaseForm(route) {
  let existing = null;
  let registerKey = route.register;
  if (route.id) {
    existing = await getCase(route.id);
    if (!existing) return null;
    registerKey = existing.register;
  }
  const reg = getRegister(registerKey);
  const d = existing ?? blankCase(reg);
  const dec = d.decision ?? {};
  const f = T.form;
  const t = T.decision;
  const isComplaint = registerKey === 'complaint';

  const money = (name, label, value) =>
    formField({ label, name, value: moneyToInput(value), hint: t.moneyHint, attrs: { inputmode: 'decimal' } });

  const form = h(
    'form',
    { class: 'case-form', autocomplete: 'off' },
    h(
      'fieldset',
      {},
      h('legend', {}, f.sectionCase),
      h(
        'div',
        { class: 'grid' },
        formField({
          label: f.status,
          name: 'status',
          value: d.status,
          required: true,
          options: reg.statuses.map((s) => ({ value: s.key, label: s.label })),
        }),
        formField({ label: reg.reportedAtLabel, name: 'reportedAt', type: 'date', value: d.reportedAt, required: true }),
        formField({
          label: f.reason,
          name: 'reason',
          value: d.reason,
          required: true,
          options: withPlaceholder(reg.reasons),
        }),
        formField({ label: f.description, name: 'description', type: 'textarea', value: d.description, wide: true }),
      ),
    ),
    h(
      'fieldset',
      {},
      h('legend', {}, f.sectionOrder),
      h(
        'div',
        { class: 'grid' },
        formField({ label: f.orderNumber, name: 'orderNumber', value: d.orderNumber }),
        formField({ label: f.orderDate, name: 'orderDate', type: 'date', value: d.orderDate }),
        formField({ label: f.deliveryDate, name: 'deliveryDate', type: 'date', value: d.deliveryDate }),
      ),
    ),
    h(
      'fieldset',
      {},
      h('legend', {}, f.sectionCustomer),
      h(
        'div',
        { class: 'grid' },
        formField({ label: f.customerName, name: 'customerName', value: d.customer.name, required: true }),
        formField({
          label: f.customerEmail,
          name: 'customerEmail',
          value: d.customer.email,
          attrs: { inputmode: 'email' },
          validate: validateEmail,
        }),
        formField({ label: f.customerPhone, name: 'customerPhone', type: 'tel', value: d.customer.phone, validate: validatePhone }),
        formField({ label: f.street, name: 'street', value: d.customer.address.street }),
        formField({ label: f.zip, name: 'zip', value: d.customer.address.zip, validate: validateZip }),
        formField({ label: f.city, name: 'city', value: d.customer.address.city }),
        formField({
          label: f.bankAccount,
          name: 'bankAccount',
          value: d.customer.bankAccount,
          hint: f.bankAccountHint,
          attrs: { inputmode: 'numeric' },
          validate: validateBankAccount,
          wide: true,
        }),
      ),
    ),
    h(
      'fieldset',
      {},
      h('legend', {}, f.sectionProduct),
      h(
        'div',
        { class: 'grid' },
        formField({ label: f.productName, name: 'productName', value: d.product.name, required: true, wide: true }),
        formField({ label: f.sku, name: 'sku', value: d.product.sku }),
        formField({
          label: f.quantity,
          name: 'quantity',
          type: 'number',
          value: d.product.quantity,
          required: true,
          attrs: { min: '1', step: '1' },
        }),
        formField({ label: f.lightSource, name: 'lightSource', value: d.product.lightSource, options: withPlaceholder(LIGHT_SOURCES) }),
        formField({ label: f.powerW, name: 'powerW', type: 'number', value: d.product.powerW, attrs: { min: '0', step: 'any' } }),
        formField({ label: f.voltage, name: 'voltage', value: d.product.voltage, options: withPlaceholder(VOLTAGES) }),
        formField({ label: f.brand, name: 'brand', value: d.product.brand }),
        formField({ label: f.serialOrBatch, name: 'serialOrBatch', value: d.product.serialOrBatch }),
      ),
    ),
    h(
      'fieldset',
      {},
      h('legend', {}, t.section),
      h(
        'div',
        { class: 'grid' },
        formField({ label: t.type, name: 'decisionType', value: dec.type ?? '', options: withPlaceholder(DECISION_TYPES[registerKey]) }),
        formField({ label: t.decidedAt, name: 'decidedAt', type: 'date', value: dec.decidedAt ?? '' }),
        isComplaint
          ? formField({ label: t.communicatedAt, name: 'communicatedAt', type: 'date', value: dec.communicatedAt ?? '' })
          : null,
        money('refundAmount', t.refundAmount, dec.refundAmount),
        formField({ label: t.refundedAt, name: 'refundedAt', type: 'date', value: dec.refundedAt ?? '' }),
        money('shippingCost', t.shippingCost, dec.shippingCost),
        money('lossCost', t.lossCost, dec.lossCost),
        formField({
          label: t.goodsCondition,
          name: 'goodsCondition',
          value: dec.goodsCondition ?? '',
          options: withPlaceholder(GOODS_CONDITIONS),
        }),
        h(
          'div',
          { class: 'field field-check' },
          h('label', { class: 'check-label' }, h('input', { type: 'checkbox', name: 'restock', checked: dec.restock === true }), ` ${t.restock}`),
        ),
      ),
    ),
  );

  // A bad money value blocks saving (unlike format warnings): clear the error on edit.
  for (const name of MONEY_FIELDS) {
    form.elements[name].addEventListener('input', (event) => event.target.setCustomValidity(''));
  }

  const submit = h('button', { type: 'submit', class: 'btn btn-primary' }, T.common.save);
  const cancelHref = existing ? hrefs.caseDetail(existing.id) : reg.listHash;
  form.append(h('div', { class: 'form-actions' }, submit, h('a', { class: 'btn', href: cancelHref }, T.common.cancel)));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    let badMoney = null;
    for (const name of MONEY_FIELDS) {
      const el = form.elements[name];
      el.setCustomValidity('');
      if (Number.isNaN(parseMoney(el.value))) {
        el.setCustomValidity(T.validation.money);
        badMoney ??= el;
      }
    }
    if (badMoney) {
      badMoney.reportValidity();
      return;
    }

    submit.disabled = true;
    submit.textContent = T.common.saving;
    try {
      const input = collect(new FormData(form));
      const saved = existing ? await updateCase(existing.id, input) : await createCase(registerKey, input);
      toast(hasWarnings(input) ? T.validation.warningsSaved : f.saved(saved.number), hasWarnings(input) ? 'info' : 'success');
      navigate(hrefs.caseDetail(saved.id));
    } catch (err) {
      console.error(err);
      toast(T.common.saveFailed + (err?.message ?? ''), 'error');
      submit.disabled = false;
      submit.textContent = T.common.save;
    }
  });

  const title = existing ? `${reg.editTitle} ${existing.number}` : reg.newTitle;
  return {
    title,
    register: registerKey,
    node: h(
      'section',
      {},
      h('h1', {}, title),
      h('p', { class: 'muted' }, `* ${T.common.required}`),
      existing ? null : h('p', { class: 'muted' }, T.photos.hintNew),
      form,
    ),
  };
}
