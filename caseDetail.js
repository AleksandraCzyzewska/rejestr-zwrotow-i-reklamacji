// Case card: details, deadline, decision, status change with history, notes.
import { GOODS_CONDITIONS, DECISION_TYPES, MAX_PHOTOS, getRegister, getStatus, labelOf, LIGHT_SOURCES, VOLTAGES } from '../models.js';
import { T } from '../strings.js';
import { addNote, addPhoto, changeStatus, deleteCase, deleteNote, deletePhoto, getCase, getSettings, listPhotos } from '../repo.js';
import { daysBetween, computeDeadline, withdrawalWindowExceeded } from '../deadlines.js';
import { compressImage } from '../images.js';
import { formatBytes, formatDate, formatDateTime, formatMoney, todayISO } from '../format.js';
import { hrefs, navigate } from '../router.js';
import { confirmDialog, deadlineBadge, h, statusBadge, toast } from './components.js';

function details(rows) {
  return h(
    'dl',
    { class: 'details' },
    rows.map(([term, value]) => [
      h('dt', {}, term),
      h('dd', {}, value === '' || value === null || value === undefined ? T.common.none : value),
    ]),
  );
}

function section(title, rows, extraClass = '') {
  return h('section', { class: `card ${extraClass}`.trim() }, h('h2', {}, title), details(rows));
}

function historyText(registerKey, entry) {
  const label = (key) => getStatus(registerKey, key)?.label ?? key;
  const sp = T.statusPanel;
  const change = entry.from ? `${label(entry.from)} ${sp.arrow} ${label(entry.to)}` : `${sp.statusSet}: ${label(entry.to)}`;
  return entry.note ? `${change} (${entry.note})` : change;
}

function photoErrorMessage(err, name) {
  const p = T.photos;
  switch (err?.code) {
    case 'NOT_IMAGE':
      return p.notImage(name);
    case 'TOO_BIG':
      return p.tooBig(name);
    case 'UNREADABLE':
      return p.unreadable(name);
    case 'PHOTO_LIMIT':
      return p.limit(MAX_PHOTOS);
    default:
      return p.failed(name) + (err?.message ?? '');
  }
}

// Full-size preview with delete. The object URL is released when the dialog closes.
function openPhotoDialog(caseId, photo, refresh) {
  const p = T.photos;
  const url = URL.createObjectURL(photo.blob);
  const dialog = h('dialog', { class: 'dialog dialog-photo', 'aria-label': p.alt(photo.name) });
  const closeBtn = h('button', { type: 'button', class: 'btn', onclick: () => dialog.close() }, p.close);
  const deleteBtn = h(
    'button',
    {
      type: 'button',
      class: 'btn btn-danger-outline',
      onclick: async () => {
        if (!(await confirmDialog(p.confirmDelete, { confirmLabel: T.common.delete, danger: true }))) return;
        try {
          await deletePhoto(caseId, photo.id);
          dialog.close();
          toast(p.deleted, 'success');
          refresh();
        } catch (err) {
          console.error(err);
          toast(p.deleteFailed + (err?.message ?? ''), 'error');
        }
      },
    },
    p.delete,
  );
  dialog.append(
    h('img', { class: 'photo-full', src: url, alt: p.alt(photo.name) }),
    h('p', { class: 'muted' }, `${photo.name} · ${photo.width}×${photo.height} px · ${formatBytes(photo.size ?? photo.blob.size)}`),
    h('div', { class: 'dialog-actions' }, deleteBtn, closeBtn),
  );
  dialog.addEventListener('close', () => {
    URL.revokeObjectURL(url);
    dialog.remove();
  });
  document.body.append(dialog);
  dialog.showModal();
}

function photosCard(c, photos, refresh) {
  const p = T.photos;
  const input = h('input', { type: 'file', class: 'sr-only', accept: 'image/*', multiple: true, id: 'photo-input' });
  const addLabel = h('label', { class: 'btn btn-primary file-btn', for: 'photo-input' }, p.add);

  input.addEventListener('change', async () => {
    const files = [...input.files];
    input.value = '';
    if (files.length === 0) return;

    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      toast(p.limit(MAX_PHOTOS), 'error');
      return;
    }
    if (files.length > remaining) toast(p.someSkipped(MAX_PHOTOS), 'error');
    const batch = files.slice(0, remaining);

    input.disabled = true;
    addLabel.setAttribute('aria-disabled', 'true');
    let added = 0;
    for (const [index, file] of batch.entries()) {
      addLabel.textContent = p.adding(index + 1, batch.length);
      try {
        await addPhoto(c.id, await compressImage(file));
        added += 1;
      } catch (err) {
        if (err?.code !== 'NOT_IMAGE' && err?.code !== 'TOO_BIG' && err?.code !== 'UNREADABLE') console.error(err);
        toast(photoErrorMessage(err, file.name), 'error');
        if (err?.code === 'PHOTO_LIMIT') break;
      }
    }
    if (added > 0) toast(p.added(added), 'success');
    refresh();
  });

  const thumbs =
    photos.length === 0
      ? h('p', { class: 'muted' }, p.empty)
      : h(
          'ul',
          { class: 'photo-grid' },
          photos.map((photo) => {
            const url = URL.createObjectURL(photo.blob);
            const img = h('img', { src: url, alt: p.alt(photo.name), loading: 'lazy' });
            const release = () => URL.revokeObjectURL(url);
            img.addEventListener('load', release);
            img.addEventListener('error', release);
            return h(
              'li',
              {},
              h('button', { type: 'button', class: 'photo-thumb', 'aria-label': p.open(photo.name), onclick: () => openPhotoDialog(c.id, photo, refresh) }, img),
            );
          }),
        );

  return h(
    'section',
    { class: 'card card-wide' },
    h('h2', {}, p.title(photos.length, MAX_PHOTOS)),
    h('p', { class: 'muted' }, p.hint),
    h('div', { class: 'photo-actions' }, addLabel, input),
    thumbs,
  );
}

// Returns null when the case does not exist.
export async function renderCaseDetail({ id }) {
  const [c, settings, photos] = await Promise.all([getCase(id), getSettings(), listPhotos(id)]);
  if (!c) return null;
  const reg = getRegister(c.register);
  const f = T.form;
  const t = T.decision;
  const dec = c.decision ?? {};
  const info = computeDeadline(c, settings, todayISO());
  const addr = c.customer.address;
  const addressText = [addr.street, [addr.zip, addr.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  const power = c.product.powerW === null || c.product.powerW === undefined ? '' : `${c.product.powerW} W`;
  const isComplaint = c.register === 'complaint';
  const refresh = () => navigate(hrefs.caseDetail(c.id));

  const deleteBtn = h(
    'button',
    {
      type: 'button',
      class: 'btn btn-danger-outline',
      onclick: async () => {
        const ok = await confirmDialog(T.detail.confirmDelete(c.number), { confirmLabel: T.common.delete, danger: true });
        if (!ok) return;
        try {
          await deleteCase(c.id);
          toast(T.detail.deleted(c.number), 'success');
          navigate(reg.listHash);
        } catch (err) {
          console.error(err);
          toast(T.detail.deleteFailed + (err?.message ?? ''), 'error');
        }
      },
    },
    T.common.delete,
  );

  // --- status change + history ---
  const sp = T.statusPanel;
  const statusSelect = h(
    'select',
    { id: 'new-status', name: 'status' },
    reg.statuses.map((s) => h('option', { value: s.key, selected: s.key === c.status }, s.label)),
  );
  const statusNote = h('input', { id: 'status-note', name: 'note', type: 'text', maxlength: '300' });
  const statusSubmit = h('button', { type: 'submit', class: 'btn btn-primary' }, sp.change);
  const statusForm = h(
    'form',
    {
      class: 'inline-form',
      onsubmit: async (event) => {
        event.preventDefault();
        if (statusSelect.value === c.status) {
          toast(sp.pickOther, 'info');
          return;
        }
        statusSubmit.disabled = true;
        try {
          await changeStatus(c.id, statusSelect.value, statusNote.value);
          toast(sp.changed, 'success');
          refresh();
        } catch (err) {
          console.error(err);
          toast(sp.failed + (err?.message ?? ''), 'error');
          statusSubmit.disabled = false;
        }
      },
    },
    h('div', { class: 'field' }, h('label', { for: 'new-status' }, sp.newStatus), statusSelect),
    h('div', { class: 'field field-grow' }, h('label', { for: 'status-note' }, sp.note), statusNote),
    statusSubmit,
  );
  const history = [...(c.history ?? [])].reverse();
  const statusCard = h(
    'section',
    { class: 'card card-wide' },
    h('h2', {}, sp.title),
    statusForm,
    h('h3', {}, sp.history),
    h(
      'ol',
      { class: 'timeline' },
      history.map((entry) =>
        h('li', {}, h('time', { datetime: entry.ts }, formatDateTime(entry.ts)), ' — ', historyText(c.register, entry)),
      ),
    ),
  );

  // --- notes ---
  const nt = T.notes;
  const noteInput = h('textarea', { id: 'new-note', name: 'note', rows: '3', maxlength: '2000' });
  const noteSubmit = h('button', { type: 'submit', class: 'btn btn-primary' }, nt.add);
  const noteForm = h(
    'form',
    {
      class: 'note-form',
      onsubmit: async (event) => {
        event.preventDefault();
        if (!noteInput.value.trim()) return;
        noteSubmit.disabled = true;
        try {
          await addNote(c.id, noteInput.value);
          toast(nt.added, 'success');
          refresh();
        } catch (err) {
          console.error(err);
          toast(nt.addFailed + (err?.message ?? ''), 'error');
          noteSubmit.disabled = false;
        }
      },
    },
    h('div', { class: 'field' }, h('label', { for: 'new-note' }, nt.label), noteInput),
    noteSubmit,
  );
  const notes = [...(c.notes ?? [])].reverse();
  const notesCard = h(
    'section',
    { class: 'card card-wide' },
    h('h2', {}, nt.title),
    noteForm,
    notes.length === 0
      ? h('p', { class: 'muted' }, nt.empty)
      : h(
          'ul',
          { class: 'notes' },
          notes.map((n) =>
            h(
              'li',
              {},
              h('div', { class: 'note-meta' }, h('time', { datetime: n.ts }, formatDateTime(n.ts))),
              h('p', { class: 'pre' }, n.text),
              h(
                'button',
                {
                  type: 'button',
                  class: 'btn btn-small',
                  onclick: async () => {
                    if (!(await confirmDialog(nt.confirmDelete, { confirmLabel: nt.delete, danger: true }))) return;
                    try {
                      await deleteNote(c.id, n.id);
                      refresh();
                    } catch (err) {
                      console.error(err);
                      toast(nt.deleteFailed + (err?.message ?? ''), 'error');
                    }
                  },
                },
                nt.delete,
              ),
            ),
          ),
        ),
  );

  // --- warnings ---
  const banners = [];
  if (withdrawalWindowExceeded(c)) {
    banners.push(
      h('p', { class: 'banner banner-warn', role: 'note' }, T.warnings.withdrawalLate(daysBetween(c.deliveryDate, c.reportedAt))),
    );
  }

  const node = h(
    'article',
    {},
    h(
      'div',
      { class: 'page-header' },
      h(
        'div',
        {},
        h('p', { class: 'eyebrow' }, reg.singular),
        h('h1', {}, c.number),
        h('div', { class: 'badge-row' }, statusBadge(c.register, c.status), deadlineBadge(info)),
      ),
      h(
        'div',
        { class: 'actions' },
        h('a', { class: 'btn btn-primary', href: hrefs.caseEdit(c.id) }, T.common.edit),
        deleteBtn,
      ),
    ),
    banners,
    h(
      'div',
      { class: 'card-grid' },
      section(T.detail.sectionCase, [
        [reg.reportedAtLabel, formatDate(c.reportedAt)],
        [T.deadline.title, info.state === 'none' ? '' : deadlineBadge(info)],
        [f.reason, labelOf(reg.reasons, c.reason)],
        [f.description, c.description ? h('span', { class: 'pre' }, c.description) : ''],
      ]),
      section(T.detail.sectionOrder, [
        [f.orderNumber, c.orderNumber],
        [f.orderDate, formatDate(c.orderDate)],
        [f.deliveryDate, formatDate(c.deliveryDate)],
      ]),
      section(T.detail.sectionCustomer, [
        [f.customerName, c.customer.name],
        [f.customerEmail, c.customer.email],
        [f.customerPhone, c.customer.phone],
        [T.detail.address, addressText],
        [f.bankAccount, c.customer.bankAccount],
      ]),
      section(T.detail.sectionProduct, [
        [f.productName, c.product.name],
        [f.sku, c.product.sku],
        [f.quantity, String(c.product.quantity)],
        [f.lightSource, labelOf(LIGHT_SOURCES, c.product.lightSource)],
        [f.powerW, power],
        [f.voltage, labelOf(VOLTAGES, c.product.voltage)],
        [f.brand, c.product.brand],
        [f.serialOrBatch, c.product.serialOrBatch],
      ]),
      section(t.section, [
        [t.type, labelOf(DECISION_TYPES[c.register], dec.type)],
        [t.decidedAt, formatDate(dec.decidedAt)],
        isComplaint ? [t.communicatedAt, formatDate(dec.communicatedAt)] : null,
        [t.refundAmount, formatMoney(dec.refundAmount)],
        [t.refundedAt, formatDate(dec.refundedAt)],
        [t.shippingCost, formatMoney(dec.shippingCost)],
        [t.lossCost, formatMoney(dec.lossCost)],
        [t.goodsCondition, labelOf(GOODS_CONDITIONS, dec.goodsCondition)],
        [t.restock, dec.restock ? t.yes : t.no],
      ].filter(Boolean)),
      photosCard(c, photos, refresh),
      statusCard,
      notesCard,
    ),
    h(
      'p',
      { class: 'muted' },
      `${T.detail.createdAt}: ${formatDateTime(c.createdAt)} · ${T.detail.updatedAt}: ${formatDateTime(c.updatedAt)}`,
    ),
    h('p', {}, h('a', { href: reg.listHash }, `← ${T.common.backToList}`)),
  );

  return { title: c.number, register: c.register, node };
}
