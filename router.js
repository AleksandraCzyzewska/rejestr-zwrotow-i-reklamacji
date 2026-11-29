// Hash router.
// #/pulpit  #/zwroty  #/reklamacje  #/nowy-zwrot  #/nowa-reklamacja
// #/sprawa/<id>  #/sprawa/<id>/edytuj  #/ustawienia

export function parseHash(hash) {
  let parts;
  try {
    parts = String(hash ?? '')
      .replace(/^#\/?/, '')
      .split('/')
      .filter(Boolean)
      .map(decodeURIComponent);
  } catch {
    return { name: 'notfound' };
  }
  const [a, b, c] = parts;

  if (!a || a === 'pulpit') return { name: 'dashboard' };
  if (a === 'zwroty') return { name: 'list', register: 'return' };
  if (a === 'reklamacje') return { name: 'list', register: 'complaint' };
  if (a === 'nowy-zwrot') return { name: 'form', register: 'return' };
  if (a === 'nowa-reklamacja') return { name: 'form', register: 'complaint' };
  if (a === 'sprawa' && b) {
    if (!c) return { name: 'detail', id: b };
    if (c === 'edytuj') return { name: 'form', id: b };
  }
  if (a === 'ustawienia') return { name: 'settings' };
  return { name: 'notfound' };
}

export const hrefs = {
  dashboard: '#/pulpit',
  settings: '#/ustawienia',
  caseDetail: (id) => `#/sprawa/${encodeURIComponent(id)}`,
  caseEdit: (id) => `#/sprawa/${encodeURIComponent(id)}/edytuj`,
};

export function navigate(hash) {
  if (location.hash === hash) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = hash;
  }
}

export function startRouter(onRoute) {
  const run = () => onRoute(parseHash(location.hash));
  window.addEventListener('hashchange', run);
  run();
}
