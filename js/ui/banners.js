// Dismissible notices above the page content (e.g. storage warnings).
import { T } from '../strings.js';
import { sessionGet, sessionSet } from '../storage.js';
import { h } from './components.js';

// actions: [{ label, href }]. A dismissed banner stays hidden for the browser session.
export function showBanner(id, message, actions = []) {
  const container = document.getElementById('banners');
  if (!container || sessionGet(`banner-dismissed:${id}`)) return;
  if ([...container.children].some((el) => el.dataset.banner === id)) return;

  const node = h(
    'div',
    { class: 'banner banner-warn banner-row', role: 'status', 'data-banner': id },
    h('span', { class: 'banner-text' }, message),
    actions.map((a) => h('a', { class: 'btn btn-small', href: a.href }, a.label)),
    h(
      'button',
      {
        type: 'button',
        class: 'btn btn-small',
        onclick: () => {
          sessionSet(`banner-dismissed:${id}`, '1');
          node.remove();
        },
      },
      T.common.dismiss,
    ),
  );
  container.append(node);
}
