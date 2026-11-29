// Header with navigation. Highlights the current section.
import { T } from '../strings.js';
import { h } from './components.js';

const SECTIONS = [
  { key: 'dashboard', label: T.nav.dashboard, href: '#/pulpit' },
  { key: 'return', label: T.nav.returns, href: '#/zwroty' },
  { key: 'complaint', label: T.nav.complaints, href: '#/reklamacje' },
  { key: 'settings', label: T.nav.settings, href: '#/ustawienia' },
];

export function renderShell(headerEl, mainEl) {
  const skip = h(
    'a',
    {
      class: 'skip-link',
      href: '#',
      onclick: (event) => {
        event.preventDefault();
        mainEl.focus();
      },
    },
    T.skipLink,
  );

  const links = new Map();
  const list = h('ul', { class: 'nav-list' });
  for (const section of SECTIONS) {
    const link = h('a', { href: section.href }, section.label);
    links.set(section.key, link);
    list.append(h('li', {}, link));
  }

  headerEl.replaceChildren(
    skip,
    h(
      'div',
      { class: 'header-inner' },
      h('a', { class: 'brand', href: '#/pulpit' }, T.appName),
      h('nav', { 'aria-label': T.navLabel }, list),
    ),
  );

  return {
    setActive(sectionKey) {
      for (const [key, link] of links) {
        if (key === sectionKey) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
    },
  };
}

// Which nav section a route belongs to.
export function sectionFor(route, caseRegister) {
  if (route.name === 'dashboard') return 'dashboard';
  if (route.name === 'settings') return 'settings';
  if (route.register) return route.register;
  return caseRegister ?? null;
}
