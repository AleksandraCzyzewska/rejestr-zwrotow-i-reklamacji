// Settings: deadlines, backup (export / import), browser storage, delete all data.
import { T } from '../strings.js';
import { buildDemoBackup } from '../demoData.js';
import { applyBackup, backupFileName, buildBackup, validateBackup } from '../backup.js';
import { countAll, deleteAllData, exportAll, getSettings, saveSettings } from '../repo.js';
import { formatBytes, formatDateTime } from '../format.js';
import { getStorageInfo, requestPersistence } from '../storage.js';
import { navigate } from '../router.js';
import { confirmDialog, formField, h, infoDialog, toast, typedConfirmDialog } from './components.js';

function deadlinesSection(s) {
  const t = T.settings;
  const form = h(
    'form',
    { class: 'case-form settings-form' },
    h(
      'fieldset',
      {},
      h('legend', {}, t.sectionDeadlines),
      h(
        'div',
        { class: 'grid' },
        formField({ label: t.returnDays, name: 'returnDays', type: 'number', value: s.returnDays, required: true, hint: t.returnDaysHint, attrs: { min: '1', max: '365', step: '1' } }),
        formField({ label: t.complaintDays, name: 'complaintDays', type: 'number', value: s.complaintDays, required: true, hint: t.complaintDaysHint, attrs: { min: '1', max: '365', step: '1' } }),
        formField({ label: t.soonDays, name: 'soonDays', type: 'number', value: s.soonDays, required: true, hint: t.soonDaysHint, attrs: { min: '0', max: '60', step: '1' } }),
      ),
    ),
  );
  const submit = h('button', { type: 'submit', class: 'btn btn-primary' }, T.common.save);
  form.append(h('div', { class: 'form-actions' }, submit));
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const read = (name) => Math.floor(Number(data.get(name)));
    submit.disabled = true;
    try {
      await saveSettings({ returnDays: read('returnDays'), complaintDays: read('complaintDays'), soonDays: read('soonDays') });
      toast(t.saved, 'success');
    } catch (err) {
      console.error(err);
      toast(T.common.saveFailed + (err?.message ?? ''), 'error');
    } finally {
      submit.disabled = false;
    }
  });
  return h('div', {}, form, h('p', { class: 'muted' }, t.note));
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = h('a', { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function backupSection(settings) {
  const b = T.backup;
  const photosBox = h('input', { type: 'checkbox', id: 'opt-photos', checked: true });
  const bankBox = h('input', { type: 'checkbox', id: 'opt-bank' });
  const exportBtn = h('button', { type: 'button', class: 'btn btn-primary' }, b.exportBtn);

  exportBtn.addEventListener('click', async () => {
    exportBtn.disabled = true;
    exportBtn.textContent = b.exporting;
    try {
      const data = await exportAll();
      const blob = await buildBackup(data, { photos: photosBox.checked, bankAccounts: bankBox.checked });
      download(blob, backupFileName());
      await saveSettings({ lastExportAt: new Date().toISOString() });
      toast(b.exported, 'success');
      navigate('#/ustawienia');
    } catch (err) {
      console.error(err);
      toast(b.exportFailed + (err?.message ?? ''), 'error');
      exportBtn.disabled = false;
      exportBtn.textContent = b.exportBtn;
    }
  });

  // Validates a parsed backup, asks for confirmation and replaces all data.
  async function importRaw(raw) {
    const result = validateBackup(raw);
    if (!result.ok) {
      const shown = result.errors.slice(0, 8);
      const list = h('ul', {}, shown.map((e) => h('li', {}, e)), result.errors.length > shown.length ? h('li', {}, b.moreErrors(result.errors.length - shown.length)) : null);
      await infoDialog(b.importErrorTitle, list);
      return;
    }

    const current = await countAll();
    const { summary, warnings } = result;
    const notes = [...warnings];
    if (!summary.includesPhotos) notes.push(b.importNoPhotos);
    if (!summary.includesBankAccounts) notes.push(b.importNoBank);
    const content = h(
      'div',
      {},
      h('h2', {}, b.importConfirmTitle),
      summary.exportedAt ? h('p', {}, b.importFileDate(formatDateTime(summary.exportedAt))) : null,
      h('p', {}, b.importContents(summary.returns, summary.complaints, summary.photos)),
      h('p', {}, b.importCurrent(current.cases, current.photos)),
      notes.length ? h('ul', { class: 'banner banner-warn' }, notes.map((n) => h('li', {}, n))) : null,
    );
    if (!(await confirmDialog(content, { confirmLabel: b.importConfirmBtn, danger: true }))) return;

    await applyBackup(result.data);
    toast(b.imported, 'success');
    navigate('#/pulpit');
  }

  const importInput = h('input', { type: 'file', class: 'sr-only', id: 'import-input', accept: '.json,application/json' });
  const importLabel = h('label', { class: 'btn file-btn', for: 'import-input' }, b.importBtn);

  importInput.addEventListener('change', async () => {
    const file = importInput.files[0];
    importInput.value = '';
    if (!file) return;
    importLabel.textContent = b.importReading;
    try {
      let raw;
      try {
        raw = JSON.parse(await file.text());
      } catch {
        await infoDialog(b.importErrorTitle, b.errors.notJson);
        return;
      }
      await importRaw(raw);
    } catch (err) {
      console.error(err);
      toast(b.importFailed + (err?.message ?? ''), 'error');
    } finally {
      importLabel.textContent = b.importBtn;
    }
  });

  const demoBtn = h('button', { type: 'button', class: 'btn', id: 'demo-btn' }, b.demoBtn);
  demoBtn.addEventListener('click', async () => {
    try {
      await importRaw(buildDemoBackup());
    } catch (err) {
      console.error(err);
      toast(b.importFailed + (err?.message ?? ''), 'error');
    }
  });

  return h(
    'section',
    { class: 'card' },
    h('h2', {}, b.title),
    h('p', {}, b.intro),
    h('div', { class: 'check-list' },
      h('label', { class: 'check-label', for: 'opt-photos' }, photosBox, ` ${b.optPhotos}`),
      h('label', { class: 'check-label', for: 'opt-bank' }, bankBox, ` ${b.optBank}`),
      h('small', { class: 'hint' }, b.optBankWarn),
    ),
    h('div', { class: 'photo-actions' }, exportBtn),
    h('p', { class: 'muted', id: 'last-export' }, settings.lastExportAt ? b.lastExport(formatDateTime(settings.lastExportAt)) : b.neverExported),
    h('h3', {}, b.importTitle),
    h('p', { class: 'muted' }, b.importHint),
    h('div', { class: 'photo-actions' }, importLabel, importInput),
    h('h3', {}, b.demoTitle),
    h('p', { class: 'muted' }, b.demoHint),
    h('div', { class: 'photo-actions' }, demoBtn),
  );
}

function storageSection(info) {
  const s = T.storage;
  const status =
    info.persisted === true ? s.persistedYes : info.persisted === false ? s.persistedNo : s.persistedUnknown;
  const usage =
    Number.isFinite(info.usage) && Number.isFinite(info.quota) ? s.usage(formatBytes(info.usage), formatBytes(info.quota)) : null;

  const statusEl = h('p', { id: 'persist-status' }, status);
  const requestBtn =
    info.persisted === false
      ? h(
          'button',
          {
            type: 'button',
            class: 'btn',
            onclick: async (event) => {
              const granted = await requestPersistence();
              toast(granted ? s.granted : s.denied, granted ? 'success' : 'error');
              if (granted) {
                statusEl.textContent = s.persistedYes;
                event.target.remove();
              }
            },
          },
          s.request,
        )
      : null;

  return h('section', { class: 'card' }, h('h2', {}, s.title), usage ? h('p', {}, usage) : null, statusEl, requestBtn);
}

function dangerSection() {
  const dz = T.danger;
  const button = h(
    'button',
    {
      type: 'button',
      class: 'btn btn-danger-outline',
      onclick: async () => {
        if (!(await confirmDialog(dz.confirm1, { confirmLabel: dz.button, danger: true }))) return;
        if (!(await typedConfirmDialog(dz.confirm2(dz.word), dz.word, { confirmLabel: dz.button }))) return;
        try {
          await deleteAllData();
          toast(dz.done, 'success');
          navigate('#/pulpit');
        } catch (err) {
          console.error(err);
          toast(dz.failed + (err?.message ?? ''), 'error');
        }
      },
    },
    dz.button,
  );
  return h('section', { class: 'card danger-zone' }, h('h2', {}, dz.title), h('p', {}, dz.text), button);
}

export async function renderSettings() {
  const [settings, storage] = await Promise.all([getSettings(), getStorageInfo()]);
  return {
    title: T.settings.title,
    node: h(
      'section',
      {},
      h('h1', {}, T.settings.title),
      deadlinesSection(settings),
      h('div', { class: 'settings-stack' }, backupSection(settings), storageSection(storage), dangerSection()),
    ),
  };
}
