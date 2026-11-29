// Entry point: opens the database, starts the router, renders views.
import { openDb } from './db.js';
import { startRouter } from './router.js';
import { T } from './strings.js';
import { getStorageInfo, isLowOnSpace, requestPersistence, sessionGet, sessionSet } from './storage.js';
import { showBanner } from './ui/banners.js';
import { renderShell, sectionFor } from './ui/layout.js';
import { messageView, notFoundView, toast } from './ui/components.js';
import { renderDashboard } from './ui/dashboard.js';
import { renderCaseList } from './ui/caseList.js';
import { renderCaseForm } from './ui/caseForm.js';
import { renderCaseDetail } from './ui/caseDetail.js';
import { renderSettings } from './ui/settings.js';

async function resolveView(route) {
  let view = null;
  switch (route.name) {
    case 'dashboard':
      view = await renderDashboard();
      break;
    case 'list':
      view = await renderCaseList(route);
      break;
    case 'form':
      view = await renderCaseForm(route);
      break;
    case 'detail':
      view = await renderCaseDetail(route);
      break;
    case 'settings':
      view = await renderSettings();
      break;
    default:
      view = null;
  }
  return view ?? notFoundView();
}

// Asks the browser for persistent storage (once per session) and warns when it is
// refused or space is running low. Never blocks the app.
async function checkStorage() {
  try {
    const info = await getStorageInfo();
    if (info.persisted === false && !sessionGet('persist-asked')) {
      sessionSet('persist-asked', '1');
      const granted = await requestPersistence();
      if (!granted) showBanner('persist', T.storage.notPersisted, [{ label: T.storage.backupNow, href: '#/ustawienia' }]);
    } else if (info.persisted === false) {
      showBanner('persist', T.storage.notPersisted, [{ label: T.storage.backupNow, href: '#/ustawienia' }]);
    }
    if (isLowOnSpace(info)) showBanner('space', T.storage.low, [{ label: T.storage.backupNow, href: '#/ustawienia' }]);
  } catch (err) {
    console.error(err);
  }
}

function installErrorHandlers() {
  const report = (err) => {
    console.error(err);
    try {
      toast(T.common.unexpectedError, 'error');
    } catch {
      /* nothing else to do */
    }
  };
  window.addEventListener('error', (e) => report(e.error ?? e.message));
  window.addEventListener('unhandledrejection', (e) => report(e.reason));
}

async function boot() {
  installErrorHandlers();
  const main = document.getElementById('view');
  const shell = renderShell(document.getElementById('app-header'), main);

  try {
    await openDb();
  } catch (err) {
    console.error(err);
    main.replaceChildren(messageView(T.fatal.title, T.fatal.text));
    return;
  }

  checkStorage();

  let renderToken = 0;
  let lastHash = null;
  startRouter(async (route) => {
    const token = ++renderToken;
    let view;
    try {
      view = await resolveView(route);
    } catch (err) {
      console.error(err);
      view = { title: T.common.errorTitle, node: messageView(T.common.errorTitle, T.common.loadFailed + (err?.message ?? '')) };
    }
    if (token !== renderToken) return; // a newer navigation superseded this one

    shell.setActive(sectionFor(route, view.register));
    document.title = `${view.title} · ${T.appName}`;
    main.replaceChildren(view.node);
    const sameRoute = lastHash === location.hash;
    lastHash = location.hash;
    if (!sameRoute) {
      window.scrollTo(0, 0);
      main.focus({ preventScroll: true });
    }
  });
}

boot();
