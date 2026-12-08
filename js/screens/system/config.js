/* system/config.js — CONFIG: Umum (bahasa), Suara, Grafis, Tampilan, Tombol. Berlaku langsung + tersimpan. */
import { cfg, saveCfg, t, makeList } from './ui.js';

const TABS = [
  ['Umum', 'General', [{ k: 'lang', l: ['Bahasa', 'Language'], o: [['id', 'Indonesia'], ['en', 'English']] }]],
  ['Suara', 'Sound', [{ k: 'audio', l: ['Audio', 'Audio'] }, { k: 'volume', l: ['Volume', 'Volume'], n: 1 }]],
  ['Grafis', 'Graphics', [{ k: 'particles', l: ['Partikel kelopak', 'Petal particles'] }, { k: 'blur', l: ['Blur latar', 'Background blur'] }]],
  ['Tampilan', 'Display', [{ k: 'hc', l: ['Kontras tinggi', 'High contrast'] }]],
  ['Tombol', 'Keys', null],
];
const KEYS = [
  [['Pilih', 'Select'], '↑ ↓   W S'],
  [['L / R', 'L / R'], '← →   Q E'],
  [['Ganti tab', 'Switch tab'], 'Z   X'],
  [['Konfirmasi', 'Confirm'], 'Enter   Space'],
  [['Kembali', 'Back'], 'Esc   Backspace'],
  [['Kembali (mouse)', 'Back (mouse)'], ['Klik kanan', 'Right click']],
];
const SAFE = /^(?!.*\.\.)[\w./-]+$/;

export function mount(host, ctx) {
  const E = ctx.esc;
  let tab = 0;
  host.innerHTML = `<div class="sy-cf"><div class="sy-ld__wm" aria-hidden="true">CONFIG</div>
    <div class="sy-tabs" role="tablist"></div>
    <div class="sy-box sy-box--cf"><ul class="sy-rows" role="listbox" aria-label="Config"></ul></div>
    <img class="cf-me" alt="" hidden></div>`;
  const $ = (s) => host.querySelector(s);
  const tabsEl = $('.sy-tabs'), rows = $('.sy-rows'), img = $('.cf-me');
  const list = makeList(rows, { rowH: 72, vis: 7 });

  const photo = ctx.data.profile.photoConfig || ctx.data.profile.photo;
  if (typeof photo === 'string' && SAFE.test(photo)) {
    img.addEventListener('load', () => { img.hidden = false; });
    img.src = photo;
  }

  function val(r) {
    const v = cfg[r.k];
    if (r.o) return `◂ ${E((r.o.find((x) => x[0] === v) || [0, v])[1])} ▸`;
    if (r.n) return `<span class="cf-sl"><i style="transform:scaleX(${v / 100})"></i></span><b>${v}</b>`;
    return `<span class="cf-tg" data-on="${v ? 1 : 0}"><i></i></span><b>${E(v ? t('NYALA', 'ON') : t('MATI', 'OFF'))}</b>`;
  }

  function draw(keep = 0) {
    tabsEl.innerHTML = TABS.map((x, i) => `<button class="sy-pill" type="button" role="tab" aria-selected="${i === tab}" data-t="${i}">${E(t(x[0], x[1]))}</button>`).join('');
    const defs = TABS[tab][2];
    rows.innerHTML = defs
      ? defs.map((r) => `<li class="cf-row sk" role="option"><div class="in"><span>${E(t(r.l[0], r.l[1]))}</span><span class="cf-v">${val(r)}</span></div></li>`).join('')
      : KEYS.map((k) => `<li class="cf-row sk" role="option"><div class="in"><span>${E(t(k[0][0], k[0][1]))}</span><span class="cf-v">${E(Array.isArray(k[1]) ? t(k[1][0], k[1][1]) : k[1])}</span></div></li>`).join('');
    list.set(keep);
  }

  function change(d) {
    const r = TABS[tab][2]?.[list.sel];
    if (!r) return;
    if (r.o) {
      const i = r.o.findIndex((x) => x[0] === cfg[r.k]);
      cfg[r.k] = r.o[(i + d + r.o.length) % r.o.length][0];
    } else if (r.n) {
      const nv = cfg[r.k] + d * 10;
      cfg[r.k] = nv > 100 ? 0 : Math.max(0, nv);
    } else {
      cfg[r.k] = !cfg[r.k];
    }
    saveCfg();
    draw(list.sel);
  }

  tabsEl.addEventListener('click', (e) => {
    const b = e.target.closest('.sy-pill');
    if (b) { tab = Number(b.dataset.t); draw(0); }
  });
  rows.addEventListener('click', (e) => {
    const k = [...rows.children].indexOf(e.target.closest('li'));
    if (k >= 0) { list.set(k); change(1); }
  });
  draw(0);

  const go = (n) => { tab = (n + TABS.length) % TABS.length; draw(0); };
  return {
    guide: () => t('Atur bahasa, suara, grafis, tampilan', 'Language, sound, graphics, display'),
    hints: () => [
      { key: '←→', label: t('Ubah', 'Change'), action: 'right' },
      { key: 'Z/X', label: 'Tab', action: 'tabNext' },
      { key: 'Esc', label: 'Back', action: 'back' },
    ],
    onAction(a) {
      switch (a) {
        case 'up': list.move(-1); return true;
        case 'down': list.move(1); return true;
        case 'tabPrev': go(tab - 1); return true;
        case 'tabNext': go(tab + 1); return true;
        case 'left': change(-1); return true;
        case 'right': case 'confirm': change(1); return true;
        default: return false;
      }
    },
    destroy() {},
  };
}
