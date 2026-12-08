/* system/dictionary.js — DICTIONARY: glosarium dari JSON `glossary` [{term, desc}]. */
import { t, makeList } from './ui.js';

export function mount(host, ctx) {
  const E = ctx.esc;
  const items = (Array.isArray(ctx.data.glossary) ? ctx.data.glossary : [])
    .filter((g) => g && typeof g === 'object' && g.term);
  const rows = items.length ? items : [{ term: '??????', desc: t('Belum ada istilah.', 'No terms yet.') }];
  host.innerHTML = `<div class="sy-ld"><div class="sy-ld__wm" aria-hidden="true">DICTIONARY</div>
    <div class="sy-bar"><i></i></div>
    <div class="sy-box"><ul class="sy-rows" role="listbox" aria-label="Dictionary">${rows.map((g) => `<li class="sy-row sk" role="option"><span class="in">${E(g.term)}</span></li>`).join('')}</ul></div>
    <article class="sy-desc sk" aria-live="polite"><div class="in"><h2></h2><p></p></div></article></div>`;
  const h2 = host.querySelector('.sy-desc h2'), p = host.querySelector('.sy-desc p');
  const list = makeList(host.querySelector('.sy-rows'), {
    rowH: 56, vis: 9, bar: host.querySelector('.sy-bar'),
    onSel: (i) => { h2.textContent = rows[i].term; p.textContent = rows[i].desc || ''; },
  });
  list.set(0);

  return {
    guide: () => t('Arti istilah teknis', 'Technical terms explained'),
    hints: () => [{ key: '↑↓', label: t('Pilih', 'Select'), action: 'down' }, { key: 'Esc', label: 'Back', action: 'back' }],
    onAction(a) {
      if (a === 'up') { list.move(-1); return true; }
      if (a === 'down') { list.move(1); return true; }
      return false;
    },
    destroy() {},
  };
}
