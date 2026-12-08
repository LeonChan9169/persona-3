/* system/rewind.js — REWIND: riwayat pendidikan dan karier dari JSON `timeline` (type edu / work) sebagai slot save.
   Entri dengan date YYYY-MM (bukan YYYY-MM-DD) otomatis diabaikan Calendar, jadi tidak bentrok. */
import { t, makeList } from './ui.js';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const fmt = (d) => { const m = /^(\d{4})-(\d{2})/.exec(String(d || '')); return m && MON[m[2] - 1] ? `${MON[m[2] - 1]} ${m[1]}` : String(d || ''); };
const IC = {
  edu: ['Pendidikan', 'M12 3 1 9l11 6 9-4.9V17h2V9L12 3zM5 13.2V17c0 1.7 3.1 3 7 3s7-1.3 7-3v-3.8l-7 3.8-7-3.8z'],
  work: ['Karier', 'M9 3v2H3v14h18V5h-6V3H9zm2 2h2v1h-2V5zM5 7h14v3H5V7zm0 5h5v2h4v-2h5v5H5v-5z'],
};

export function mount(host, ctx) {
  const E = ctx.esc;
  const data = (Array.isArray(ctx.data.timeline) ? ctx.data.timeline : [])
    .filter((e) => e && typeof e === 'object' && e.title && /^(edu|work)$/i.test(String(e.type)))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));   // terbaru di atas
  const html = data.length ? data.map((e) => {
    const ic = IC[String(e.type).toLowerCase()];
    return `<li class="rw-row sk" role="option"><div class="in"><span>${E(fmt(e.date))}</span>
      <span class="rw-i"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ic[1]}"/></svg><span class="sr-only">${ic[0]}</span></span>
      <span class="rw-t">${E(e.title)}</span><span class="rw-p">${E(e.place || '')}</span>
      <span>Lv ${E(e.level ?? '?')}</span><span>${E(e.duration || '')}</span></div></li>`;
  }).join('') : `<li class="rw-row sk" role="option"><div class="in"><span>??????</span></div></li>`;

  host.innerHTML = `<div class="sy-rw"><div class="sy-ld__wm" aria-hidden="true">REWIND</div>
    <div class="sy-bar rw-bar"><i></i></div>
    <div class="sy-box sy-box--rw"><ul class="sy-rows" role="listbox" aria-label="Rewind">${html}</ul></div></div>`;
  const list = makeList(host.querySelector('.sy-rows'), { rowH: 88, vis: 8, bar: host.querySelector('.sy-bar') });
  list.set(0);

  return {
    guide: () => t('Riwayat pendidikan dan karier', 'Education and career history'),
    hints: () => [{ key: '↑↓', label: t('Pilih', 'Select'), action: 'down' }, { key: 'Esc', label: 'Back', action: 'back' }],
    onAction(a) {
      if (a === 'up') { list.move(-1); return true; }
      if (a === 'down') { list.move(1); return true; }
      return false;
    },
    destroy() {},
  };
}
