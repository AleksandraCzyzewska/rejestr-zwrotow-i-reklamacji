// Small DOM helpers. User data is only ever inserted as text nodes
// (never via innerHTML), which prevents script injection.
import { getStatus } from '../models.js';
import { formatDate } from '../format.js';
import { T } from '../strings.js';

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') {
      el.className = value;
    } else if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (value === true) {
      el.setAttribute(key, '');
    } else {
      el.setAttribute(key, String(value));
    }
  }
  appendChildren(el, children);
  return el;
}

function appendChildren(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

let idCounter = 0;

// Labelled form control. `validate(value)` returns a warning text ('' = fine);
// the warning is shown under the field and never blocks saving.
export function formField({
  label,
  name,
  type = 'text',
  value = '',
  required = false,
  hint = '',
  options = null,
  rows = 4,
  attrs = {},
  wide = false,
  validate = null,
}) {
  const id = `f-${name}-${++idCounter}`;
  const hintId = `${id}-hint`;
  const warnId = `${id}-warn`;
  const describedBy = [hint ? hintId : null, validate ? warnId : null].filter(Boolean).join(' ');
  const common = { id, name, required, 'aria-describedby': describedBy || null };
  const text = value === null || value === undefined ? '' : String(value);

  let control;
  if (options) {
    control = h(
      'select',
      common,
      options.map((o) => h('option', { value: o.value }, o.label)),
    );
  } else if (type === 'textarea') {
    control = h('textarea', { ...common, rows });
  } else {
    control = h('input', { ...common, type, ...attrs });
  }
  control.value = text;

  let warning = null;
  if (validate) {
    warning = h('small', { id: warnId, class: 'warning', role: 'status' });
    const run = () => {
      warning.textContent = validate(control.value) || '';
    };
    control.addEventListener('blur', run);
    control.addEventListener('input', () => {
      if (warning.textContent) run();
    });
    if (text) run();
  }

  return h(
    'div',
    { class: wide ? 'field field-wide' : 'field' },
    h('label', { for: id }, label, required ? h('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : null),
    control,
    hint ? h('small', { id: hintId, class: 'hint' }, hint) : null,
    warning,
  );
}

export function statusBadge(registerKey, statusKey) {
  const status = getStatus(registerKey, statusKey);
  return h('span', { class: `badge badge-${status?.tone ?? 'cancelled'}` }, status?.label ?? statusKey);
}

export function deadlineLabel(info) {
  const d = T.deadline;
  switch (info.state) {
    case 'ok':
      return d.inDays(info.daysLeft);
    case 'soon':
      return info.daysLeft === 0 ? d.today : d.inDays(info.daysLeft);
    case 'overdue':
      return d.overdueBy(-info.daysLeft);
    case 'done':
      return info.late ? d.doneLate : d.done;
    default:
      return T.common.none;
  }
}

// Colored badge plus the due date. Text always carries the meaning (not only color).
export function deadlineBadge(info) {
  if (info.state === 'none') return document.createTextNode(T.common.none);
  return h(
    'span',
    { class: 'deadline' },
    h('span', { class: `badge badge-dl-${info.state}` }, deadlineLabel(info)),
    info.state !== 'done' && info.dueDate ? h('small', { class: 'sub' }, `${T.deadline.until} ${formatDate(info.dueDate)}`) : null,
  );
}

export function toast(message, kind = 'info') {
  const container = document.getElementById('toasts');
  if (!container) return;
  const el = h('div', { class: `toast toast-${kind}`, role: kind === 'error' ? 'alert' : 'status' }, message);
  container.append(el);
  setTimeout(() => el.remove(), kind === 'error' ? 8000 : 4000);
}

// Information dialog with a single OK button. `content` is a string or a DOM node.
export function infoDialog(title, content, okLabel = T.backup.ok) {
  return new Promise((resolve) => {
    const dialog = h('dialog', { class: 'dialog', 'aria-label': title });
    dialog.append(
      h('h2', {}, title),
      content instanceof Node ? content : h('p', {}, content),
      h('div', { class: 'dialog-actions' }, h('button', { type: 'button', class: 'btn btn-primary', onclick: () => dialog.close() }, okLabel)),
    );
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve();
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}

// Confirmation that requires typing a word (for irreversible actions).
export function typedConfirmDialog(message, word, { confirmLabel = T.confirm.ok, cancelLabel = T.confirm.cancel } = {}) {
  return new Promise((resolve) => {
    const dialog = h('dialog', { class: 'dialog' });
    const input = h('input', { type: 'text', 'aria-label': word, autocomplete: 'off', spellcheck: 'false' });
    const confirmBtn = h('button', { type: 'button', class: 'btn btn-danger', disabled: true, onclick: () => dialog.close('ok') }, confirmLabel);
    const matches = () => input.value.trim().toLocaleUpperCase('pl') === word.toLocaleUpperCase('pl');
    input.addEventListener('input', () => {
      confirmBtn.disabled = !matches();
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        if (matches()) dialog.close('ok');
      }
    });
    dialog.append(
      h('p', {}, message),
      input,
      h('div', { class: 'dialog-actions' }, h('button', { type: 'button', class: 'btn', onclick: () => dialog.close('cancel') }, cancelLabel), confirmBtn),
    );
    dialog.addEventListener('close', () => {
      const confirmed = dialog.returnValue === 'ok';
      dialog.remove();
      resolve(confirmed);
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}

// `message` is a string or a DOM node.
export function confirmDialog(message, { confirmLabel = T.confirm.ok, cancelLabel = T.confirm.cancel, danger = false } = {}) {
  return new Promise((resolve) => {
    const dialog = h('dialog', { class: 'dialog' });
    const close = (result) => dialog.close(result);
    dialog.append(
      message instanceof Node ? message : h('p', {}, message),
      h(
        'div',
        { class: 'dialog-actions' },
        h('button', { type: 'button', class: 'btn', onclick: () => close('cancel') }, cancelLabel),
        h('button', { type: 'button', class: danger ? 'btn btn-danger' : 'btn btn-primary', onclick: () => close('ok') }, confirmLabel),
      ),
    );
    dialog.addEventListener('close', () => {
      const confirmed = dialog.returnValue === 'ok';
      dialog.remove();
      resolve(confirmed);
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}

export function messageView(title, text, actionHref, actionLabel) {
  return h(
    'section',
    { class: 'message-box' },
    h('h1', {}, title),
    h('p', {}, text),
    actionHref ? h('a', { class: 'btn btn-primary', href: actionHref }, actionLabel) : null,
  );
}

export function notFoundView() {
  return {
    title: T.common.notFoundTitle,
    node: messageView(T.common.notFoundTitle, T.common.notFoundText, '#/pulpit', T.common.goToDashboard),
  };
}
