/* router.js — router layar, transisi wipe putih, footer Command, stub layar.

   KONTRAK LAYAR (dipakai Part 1–8):
   -----------------------------------------------------------------------
   export default {
     id: 'persona',            // sama dengan id di MENU_ITEMS
     label: 'Karya',           // dipakai untuk <title> dan pengumuman screen reader
     watermark: 'PERSONA',     // opsional
     guide: '...',             // kalimat panduan di footer
     hints: [{ key:'↵', label:'Confirm', action:'confirm' }, ...],
     footer: true,             // false = footer disembunyikan
     mount(root, ctx) {        // root = <section class="screen"> kosong
       ...
       return {
         onAction(action, detail) { return true/false; }, // true = sudah ditangani
         destroy() {},
       };
     },
   };

   Aksi: up, down, left, right, confirm, back, tabPrev, tabNext, key.
   Bila onAction tidak menangani 'back', router kembali satu tingkat.

   ctx: { data, go(id), back(), reset(id), setGuide(text), setHints(list),
          reducedMotion, esc }
   ========================================================================== */

import { esc } from './data.js';

/* Urutan menu tetap (0.5). Label memakai istilah game, panduan memakai bahasa portofolio. */
export const MENU_ITEMS = [
  { id: 'skill',    label: 'SKILL',       sub: 'Skill',     guide: 'Lihat kemampuan coding',          question: 'Kategori skill mana yang ingin kamu lihat?' },
  { id: 'item',     label: 'ITEM',        sub: 'Tools',     guide: 'Lihat tools dan software',        question: 'Tools mana yang ingin kamu lihat?' },
  { id: 'equip',    label: 'EQUIP',       sub: 'Setup',     guide: 'Lihat setup dan perangkat kerja', question: 'Setup mana yang ingin kamu lihat?' },
  { id: 'persona',  label: 'PERSONA',     sub: 'Karya',     guide: 'Lihat karya',                     question: 'Karya mana yang ingin kamu lihat?' },
  { id: 'stats',    label: 'STATS',       sub: 'Tentang',   guide: 'Kenali saya lebih dekat',         question: 'Profil siapa yang ingin kamu lihat?' },
  { id: 'quest',    label: 'QUEST',       sub: 'Quest',     guide: 'Lihat pengalaman dan sertifikat', question: 'Pengalaman mana yang ingin kamu lihat?' },
  { id: 'social',   label: 'SOCIAL LINK', sub: 'Kontak',    guide: 'Hubungi saya',                    question: 'Mau terhubung lewat mana?' },
  { id: 'calendar', label: 'CALENDAR',    sub: 'Jadwal',    guide: 'Lihat jadwal dan ketersediaan',   question: 'Jadwal mana yang ingin kamu lihat?' },
  { id: 'system',   label: 'SYSTEM',      sub: 'Sistem',    guide: 'Atur situs dan unduh CV',         question: 'Apa yang ingin kamu atur?' },
];

const EASE = 'cubic-bezier(.2,.8,.2,1)';
const WIPE_IN_MS = 350;
const WIPE_OUT_MS = 300;
const FADE_MS = 150;
const P = 2404; // jarak geser diagonal (px) agar bidang putih keluar-masuk kanvas

const T_START = `translate(${-P}px, ${P}px) rotate(45deg)`;
const T_COVER = 'translate(0px, 0px) rotate(45deg)';
const T_END = `translate(${P}px, ${-P}px) rotate(45deg)`;

const nextFrame = () => new Promise((resolve) => {
  let done = false;
  const finish = () => { if (!done) { done = true; resolve(); } };
  requestAnimationFrame(finish);
  setTimeout(finish, 120); // tab di latar: rAF bisa tertahan
});

export function createRouter({ screensEl, wipeEl, footerEl, liveEl, getData }) {
  const defs = new Map();
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const guideEl = footerEl.querySelector('#ft-guide');
  const hintsEl = footerEl.querySelector('#ft-hints');

  let stack = [];
  let current = null;
  let busy = false;

  /* ---------- Wipe putih ---------- */
  function play(keyframes, duration) {
    const anim = wipeEl.animate(keyframes, { duration, easing: EASE, fill: 'forwards' });
    return anim.finished.catch(() => {});
  }

  async function wipeCover() {
    wipeEl.style.visibility = 'visible';
    if (mq.matches) {
      await play([{ transform: T_COVER, opacity: 0 }, { transform: T_COVER, opacity: 1 }], FADE_MS);
    } else {
      await play([{ transform: T_START }, { transform: T_COVER }], WIPE_IN_MS);
    }
  }

  async function wipeReveal() {
    if (mq.matches) {
      await play([{ transform: T_COVER, opacity: 1 }, { transform: T_COVER, opacity: 0 }], FADE_MS);
    } else {
      await play([{ transform: T_COVER }, { transform: T_END }], WIPE_OUT_MS);
    }
    wipeEl.getAnimations().forEach((a) => a.cancel());
    wipeEl.style.visibility = 'hidden';
  }

  /* ---------- Footer ---------- */
  function setGuide(text) {
    guideEl.textContent = text || '';
    guideEl.classList.remove('is-swap');
    void guideEl.offsetWidth; // restart animasi crossfade + geser
    guideEl.classList.add('is-swap');
  }

  function setHints(list = []) {
    hintsEl.innerHTML = list.map((h) => (
      `<li class="ft-hint" role="button" tabindex="-1" data-action="${esc(h.action || '')}">` +
      `<span class="ft-key" aria-hidden="true">${esc(h.key)}</span><span>${esc(h.label)}</span></li>`
    )).join('');
  }

  hintsEl.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action) dispatch(action, { source: 'mouse' });
  });

  /* ---------- Siklus layar ---------- */
  function makeCtx() {
    return {
      data: getData(),
      go, back, reset,
      setGuide, setHints,
      get reducedMotion() { return mq.matches; },
      esc,
    };
  }

  function teardown() {
    if (!current) return;
    try { current.instance?.destroy?.(); } catch (err) { console.error('[router] destroy gagal', err); }
    current.el.remove();
    current = null;
  }

  function syncUrl(id) {
    // Part 8: ingat layar terakhir untuk SYSTEM > LOAD DATA (localStorage bisa diblokir)
    if (!['title', 'menu', 'system'].includes(id)) { try { localStorage.setItem('p3.last', id); } catch { /* diblokir */ } }
    const url = id === 'title' ? location.pathname + location.search : `#/${id}`;
    try { history.replaceState(null, '', url); } catch { /* abaikan */ }
  }

  async function show(id, { instant = false } = {}) {
    const def = defs.get(id);
    busy = true;

    if (!instant) await wipeCover();
    teardown();

    const el = document.createElement('section');
    el.className = `screen screen--${id}`;
    el.dataset.screen = id;
    el.tabIndex = -1;
    screensEl.appendChild(el);

    const showFooter = def.footer !== false;
    footerEl.hidden = !showFooter;
    if (showFooter) {
      setHints(def.hints || [{ key: 'Esc', label: 'Back', action: 'back' }]);
      setGuide(def.guide || '');
    }

    let instance = {};
    try {
      instance = def.mount(el, makeCtx()) || {};
    } catch (err) {
      console.error(`[router] mount "${id}" gagal`, err);
    }
    current = { id, def, el, instance };

    const name = getData().profile?.name || '';
    document.title = id === 'title' ? `Portofolio — ${name}` : `${def.label || id} — ${name}`;
    liveEl.textContent = def.label ? `Layar ${def.label}` : '';
    syncUrl(id);

    await nextFrame();
    el.classList.add('is-in');          // animasi masuk mulai bersama wipe keluar
    if (!instant) await wipeReveal();

    (instance.focusEl || el).focus?.({ preventScroll: true });
    busy = false;
  }

  /* ---------- API ---------- */
  async function go(id) {
    if (busy || !defs.has(id) || current?.id === id) return;
    stack.push(id);
    await show(id);
  }

  async function back() {
    if (busy || stack.length <= 1) return;
    stack.pop();
    await show(stack[stack.length - 1]);
  }

  async function reset(id = 'title') {
    if (busy || !defs.has(id)) return;
    stack = [id];
    await show(id);
  }

  function dispatch(action, detail = {}) {
    if (busy || !current) return false;
    let handled = false;
    try { handled = !!current.instance?.onAction?.(action, detail); }
    catch (err) { console.error('[router] onAction gagal', err); }
    if (!handled && action === 'back') { back(); return true; }
    return handled;
  }

  function register(def) { defs.set(def.id, def); }
  function registerAll(list) { list.forEach(register); }

  async function start(initialId = 'title') {
    // Deep link (#/skill) tetap punya jalur kembali: title → menu → layar
    const chain = initialId === 'title' ? ['title']
      : initialId === 'menu' ? ['title', 'menu']
      : ['title', 'menu', initialId];
    stack = chain.filter((id) => defs.has(id));
    await show(stack[stack.length - 1], { instant: true });
  }

  return {
    register, registerAll, start,
    go, back, reset, dispatch,
    has: (id) => defs.has(id),
    get current() { return current?.id ?? null; },
    get busy() { return busy; },
  };
}

/* ---------- Stub layar: judul + "Segera hadir" + tombol Back ----------
   Part 1–8 menggantikan file stub dan tidak lagi memakai fungsi ini. */
export function createStub({ id, title, subtitle = '', watermark = title }) {
  const item = MENU_ITEMS.find((m) => m.id === id);
  return {
    id,
    label: subtitle || title,
    watermark,
    guide: item ? item.question : 'Segera hadir',
    hints: [
      { key: '↵', label: 'Back', action: 'confirm' },
      { key: 'Esc', label: 'Back', action: 'back' },
    ],
    mount(root, ctx) {
      root.innerHTML = `
        <div class="watermark" aria-hidden="true">${esc(watermark)}</div>
        <section class="stub-panel stagger" style="--i:0" aria-labelledby="stub-title-${esc(id)}">
          <div class="stub-panel__in">
            <h1 class="stub-title" id="stub-title-${esc(id)}">${esc(title)}</h1>
            ${subtitle ? `<p class="stub-sub">${esc(subtitle)}</p>` : ''}
            <p class="stub-soon">Segera hadir</p>
            <div class="strip-btn" role="button" tabindex="0">◂ Back</div>
          </div>
        </section>`;

      const btn = root.querySelector('.strip-btn');
      btn.addEventListener('click', () => ctx.back());

      return {
        focusEl: btn,
        onAction(action) {
          if (action === 'confirm' || action === 'back') { ctx.back(); return true; }
          return false;
        },
        destroy() {},
      };
    },
  };
}
