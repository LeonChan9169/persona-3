/* screens/system.js — Part 8: submenu SYSTEM melingkar + 7 sub-layar.
   Sub-modul: js/screens/system/{ui,tutorial,config,dictionary,rewind}.js. LOAD DATA, RETURN to TITLE = aksi langsung,
   SAVE DATA = panel kecil di file ini. Kontrak sub-modul: mount(host, ctx, sys) → {guide, hints, onAction, destroy}. */
import { t, store, copyText } from './system/ui.js';
import * as tutorial from './system/tutorial.js';
import * as config from './system/config.js';
import * as dictionary from './system/dictionary.js';
import * as rewind from './system/rewind.js';

const ITEMS = [
  { id: 'tutorial',   l: 'TUTORIAL',        g: ['Panduan navigasi situs', 'How to navigate this site'], m: tutorial },
  { id: 'config',     l: 'CONFIG',          g: ['Atur bahasa, suara, grafis, tampilan', 'Language, sound, graphics, display'], m: config },
  { id: 'dictionary', l: 'DICTIONARY',      g: ['Arti istilah teknis', 'Technical terms explained'], m: dictionary },
  { id: 'load',       l: 'LOAD DATA',       g: ['Lanjutkan ke layar terakhir', 'Continue from the last screen'] },
  { id: 'save',       l: 'SAVE DATA',       g: ['Unduh CV dan salin link', 'Download CV and copy link'] },
  { id: 'rewind',     l: 'REWIND',          g: ['Riwayat pendidikan dan karier', 'Education and career history'], m: rewind },
  { id: 'title',      l: 'RETURN to TITLE', g: ['Kembali ke layar judul', 'Back to the title screen'] },
];
const LAST_OK = ['skill', 'item', 'equip', 'persona', 'stats', 'quest', 'social', 'calendar'];
const A = { cx: -260, cy: 540, r: 1180, pitch: 92, gap: 22, rot0: -18, rotStep: 6, selScale: 1.35, fall: 0.04, padL: 48, padR: 72, base: 700 };
const MENU_HINTS = () => [{ key: '↵', label: 'Confirm', action: 'confirm' }, { key: 'Esc', label: 'Back', action: 'back' }];
let remembered = 0;

function saveView(host, ctx, sys) {
  const E = ctx.esc, cv = String(ctx.data.profile.cv || '');
  const okPath = /^(?!.*\.\.)[\w./-]+$/.test(cv);
  const link = location.href.split('#')[0];
  host.innerHTML = `<div class="sy-sv"><div class="sy-ld__wm" aria-hidden="true">SAVE DATA</div><div class="sy-sv__box">
    <h2>SAVE DATA</h2>
    <a class="sy-btn sk is-sel" role="button" ${okPath ? `href="${E(cv)}" download` : 'aria-disabled="true"'}><span class="in">${E(t('Unduh CV (PDF)', 'Download CV (PDF)'))}</span></a>
    <button class="sy-btn sk" type="button"><span class="in">${E(t('Salin link portofolio', 'Copy portfolio link'))}</span></button>
    <p class="sy-note"></p></div></div>`;
  host.querySelector('.sy-note').textContent = link;
  const btns = [...host.querySelectorAll('.sy-btn')];
  const a = btns[0];
  let i = 0;
  const off = () => {
    a.removeAttribute('href'); a.removeAttribute('download'); a.setAttribute('aria-disabled', 'true');
    a.querySelector('.in').textContent = t('CV belum tersedia', 'CV not available yet');
  };
  if (!okPath) off(); else fetch(cv, { method: 'HEAD' }).then((r) => { if (!r.ok) off(); }).catch(off);

  const mark = (k) => { i = k; btns.forEach((b, j) => b.classList.toggle('is-sel', j === i)); };
  btns.forEach((b, k) => b.addEventListener('mouseenter', () => mark(k)));
  btns[1].addEventListener('click', async () => {
    const ok = await copyText(link);
    sys.flash(ok ? t('Tersalin!', 'Copied!') : t('Gagal menyalin, salin manual', 'Copy failed, copy manually'));
  });
  a.addEventListener('click', () => { if (!a.getAttribute('aria-disabled')) sys.flash(t('Mengunduh CV…', 'Downloading CV…')); });

  return {
    guide: () => t('Unduh CV dan salin link', 'Download CV and copy link'),
    hints: () => MENU_HINTS(),
    onAction(act) {
      if (act === 'up' || act === 'down') { mark(1 - i); return true; }
      if (act === 'confirm') {
        if (i === 0 && a.getAttribute('aria-disabled')) sys.flash(t('CV belum tersedia', 'CV not available yet'));
        else btns[i].click();
        return true;
      }
      return false;
    },
    destroy() {},
  };
}

export default {
  id: 'system',
  label: 'Sistem',
  watermark: 'SYSTEM',
  guide: 'Apa yang ingin kamu atur?',
  hints: MENU_HINTS(),

  mount(root, ctx) {
    let sel = remembered, sub = null, ft = 0, curGuide = '';
    const live = document.getElementById('sr-live');
    root.innerHTML = `<div class="sy-disc" aria-hidden="true"></div><div class="sy-wm" aria-hidden="true">SYSTEM</div>
      <div class="sy-menu"><div class="sy-strip" aria-hidden="true"></div>
        <ul class="sy-list" role="listbox" aria-label="System" tabindex="0"></ul></div>
      <div class="sy-sub" hidden></div>`;
    const menu = root.querySelector('.sy-menu'), strip = root.querySelector('.sy-strip');
    const list = root.querySelector('.sy-list'), host = root.querySelector('.sy-sub');

    const lis = ITEMS.map((it, i) => {
      const li = document.createElement('li');
      li.className = 'sy-it'; li.setAttribute('role', 'option'); li.dataset.i = String(i); li.textContent = it.l;
      list.appendChild(li);
      return li;
    });

    const guide = () => t(ITEMS[sel].g[0], ITEMS[sel].g[1]);
    function setGuide(msg) { if (msg !== curGuide) { curGuide = msg; ctx.setGuide(msg); } }
    function flash(msg) {
      ctx.setGuide(msg);
      if (live) live.textContent = msg;
      clearTimeout(ft);
      ft = setTimeout(() => ctx.setGuide(curGuide), 1600);
    }

    function layout() {
      const n = ITEMS.length;
      lis.forEach((li, i) => {
        const d = i - sel;
        const y = A.cy + (i - (n - 1) / 2) * A.pitch + (d < 0 ? -A.gap : d > 0 ? A.gap : 0);
        const x = A.cx + Math.sqrt(A.r * A.r - (y - A.cy) ** 2);
        const rot = A.rot0 + A.rotStep * i;
        const s = d === 0 ? A.selScale : 1 - A.fall * Math.min(Math.abs(d), 4);
        li.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${rot}deg) scale(${s.toFixed(3)})`;
        li.classList.toggle('is-sel', d === 0);
        li.setAttribute('aria-selected', String(d === 0));
        if (d === 0) {
          const w = li.offsetWidth * A.selScale + A.padL + A.padR;
          strip.style.transform = `translate(${(x - A.padL).toFixed(1)}px,${y.toFixed(1)}px) rotate(${rot}deg) skewX(-12deg) scaleX(${(w / A.base).toFixed(3)})`;
        }
      });
    }
    function select(i) {
      const next = (i + ITEMS.length) % ITEMS.length;
      if (next === sel) return;
      sel = next; remembered = sel;
      layout(); setGuide(guide());
    }

    const subHints = () => (sub.hints ? sub.hints() : [{ key: 'Esc', label: 'Back', action: 'back' }]);
    function open(i = sel) {
      const it = ITEMS[i];
      if (it.id === 'title') { ctx.reset('title'); return; }
      if (it.id === 'load') {
        const last = store('p3.last');
        if (LAST_OK.includes(last)) ctx.go(last);
        else flash(t('Belum ada data tersimpan', 'No saved data yet'));
        return;
      }
      menu.classList.add('is-away');
      host.hidden = false; host.innerHTML = '';
      sub = (it.id === 'save' ? saveView : it.m.mount)(host, ctx, { flash });
      setGuide(sub.guide());
      ctx.setHints(subHints());
    }
    function close() {
      try { sub?.destroy?.(); } catch (err) { console.error(err); }
      sub = null; host.hidden = true; host.innerHTML = '';
      menu.classList.remove('is-away');
      setGuide(guide()); ctx.setHints(MENU_HINTS());
    }

    let lx = -1, ly = -1;
    list.addEventListener('mousemove', (e) => {
      if (e.clientX === lx && e.clientY === ly) return;
      lx = e.clientX; ly = e.clientY;
      const li = e.target.closest('.sy-it');
      if (li) select(Number(li.dataset.i));
    });
    list.addEventListener('click', (e) => {
      const li = e.target.closest('.sy-it');
      if (li) { select(Number(li.dataset.i)); open(Number(li.dataset.i)); }
    });

    layout(); setGuide(guide());
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-ready')));

    return {
      focusEl: list,
      onAction(action, detail) {
        if (sub) {
          let handled = false;
          try { handled = !!sub.onAction(action, detail); } catch (err) { console.error(err); }
          if (handled) { ctx.setHints(subHints()); return true; }
          if (action === 'back') { close(); return true; }
          return false;
        }
        switch (action) {
          case 'up': select(sel - 1); return true;
          case 'down': select(sel + 1); return true;
          case 'confirm': open(); return true;
          default: return false;      // 'back' → router kembali ke Pause Menu
        }
      },
      destroy() { clearTimeout(ft); try { sub?.destroy?.(); } catch { /* abaikan */ } remembered = sel; },
    };
  },
};
