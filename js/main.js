/* main.js — titik masuk. Menyusun stage, partikel, data, router, input,
   serta dua layar "Home": Layar Judul dan Pause Menu.
   (Sesuai daftar file 0.11, kedua layar ini hidup di sini, bukan di js/screens/.) */

import { initStage } from './stage.js';
import { createParticles } from './particles.js';
import { initInput } from './input.js';
import { createRouter, MENU_ITEMS } from './router.js';
import { loadData, esc } from './data.js';

import persona from './screens/persona.js';
import skill from './screens/skill.js';
import social from './screens/social.js';
import stats from './screens/stats.js';
import item from './screens/item.js';
import equip from './screens/equip.js';
import quest from './screens/quest.js';
import calendar from './screens/calendar.js';
import system from './screens/system.js';

const $ = (selector) => document.querySelector(selector);

/* ==========================================================================
   Pause Menu — susunan melengkung (0.5)
   Item berbaris pada busur lingkaran besar berpusat di kiri-tengah.
   Samakan dengan .menu-disc di css/menu.css bila angka diubah.
   ========================================================================== */
const ARC = {
  cx: -420, cy: 540, r: 1500,   // pusat & jari-jari busur
  pitch: 88,                    // jarak antar item (px)
  gap: 26,                      // renggang ekstra di sekitar item terpilih
  rotTop: -18, rotStep: 3,      // rotasi: -18° (atas) → +6° (bawah)
  selScale: 1.5,                // skala item terpilih
  falloff: 0.035,               // pengecilan per langkah dari item terpilih
  stripPadLeft: 56,             // strip mulai sedikit di kiri teks
  stripPadRight: 84,            // ruang di kanan teks
  stripBaseW: 700,              // lebar dasar .menu-strip di CSS (px)
};
const DEFAULT_INDEX = 3;        // PERSONA (karya) terpilih saat pertama dibuka
let menuIndex = DEFAULT_INDEX;  // diingat saat kembali dari layar lain

const arcX = (y) => ARC.cx + Math.sqrt(ARC.r * ARC.r - (y - ARC.cy) ** 2);

/* ---------- Layar judul ---------- */
const titleScreen = {
  id: 'title',
  label: 'Layar judul',
  footer: false,

  mount(root, ctx) {
    const p = ctx.data.profile;
    const name = String(p.name || '');
    const size = Math.max(100, Math.min(240, Math.round(2300 / Math.max(name.length, 1))));

    root.innerHTML = `
      <div class="title-slab" aria-hidden="true"></div>
      <div class="title-stripe" aria-hidden="true"></div>
      <div class="title-block stagger" style="--i:0">
        <p class="title-role">${esc(p.role)}</p>
        <h1 class="title-name" style="font-size:${size}px">${esc(name)}</h1>
        <p class="title-tag">${esc(p.tagline)}</p>
      </div>
      <p class="title-press stagger" style="--i:4"><span>PRESS ENTER</span></p>`;

    const open = () => ctx.go('menu');
    root.addEventListener('click', open);

    return {
      onAction(action) {
        if (action === 'confirm') { open(); return true; }
        return action === 'back'; // tidak ada layar sebelumnya
      },
      destroy() { root.removeEventListener('click', open); },
    };
  },
};

/* ---------- Pause Menu ---------- */
const menuScreen = {
  id: 'menu',
  label: 'Pause Menu',
  guide: MENU_ITEMS[DEFAULT_INDEX].guide,
  hints: [
    { key: '↵', label: 'Confirm', action: 'confirm' },
    { key: 'Esc', label: 'Close', action: 'back' },
  ],

  mount(root, ctx) {
    const profile = ctx.data.profile;
    const n = MENU_ITEMS.length;
    let sel = menuIndex;

    root.innerHTML = `
      <div class="menu-disc" aria-hidden="true"></div>
      <div class="menu-vert stagger" style="--i:0" aria-hidden="true">MENU</div>
      <div class="menu-me stagger" style="--i:1" aria-hidden="true">
        <svg class="menu-me__ph" viewBox="0 0 400 520" preserveAspectRatio="xMidYMax meet">
          <path d="M200 40 L270 70 L300 140 L270 210 L200 240 L130 210 L100 140 L130 70 Z"/>
          <path d="M10 520 L40 340 L120 280 L200 262 L280 280 L360 340 L390 520 Z"/>
        </svg>
        <img class="menu-me__img" alt="" hidden>
      </div>
      <div class="status-card stagger" style="--i:2">
        <div class="status-card__in">
          <span class="status-card__label">current status</span>
          <strong class="status-card__value">${esc(profile.status)}</strong>
        </div>
      </div>
      <div class="menu-arc">
        <div class="menu-strip" aria-hidden="true"></div>
        <ul class="menu-list" role="listbox" aria-label="Menu utama" tabindex="0"></ul>
      </div>`;

    /* Potret: tampil bila file ada, jika tidak tetap siluet placeholder */
    const img = root.querySelector('.menu-me__img');
    const ph = root.querySelector('.menu-me__ph');
    img.addEventListener('load', () => { img.hidden = false; ph.hidden = true; });
    if (profile.photo) img.src = profile.photo;

    const arc = root.querySelector('.menu-arc');
    const list = root.querySelector('.menu-list');
    const strip = root.querySelector('.menu-strip');

    const lis = MENU_ITEMS.map((m, i) => {
      const li = document.createElement('li');
      li.id = `menu-opt-${m.id}`;
      li.className = 'menu-item';
      li.setAttribute('role', 'option');
      li.setAttribute('aria-label', `${m.label}: ${m.guide}`);
      li.dataset.index = String(i);
      li.style.setProperty('--i', String(i));
      li.textContent = m.label;
      list.appendChild(li);
      return li;
    });

    function layout() {
      lis.forEach((li, i) => {
        const d = i - sel;
        const baseY = ARC.cy + (i - (n - 1) / 2) * ARC.pitch;
        const y = baseY + (d < 0 ? -ARC.gap : d > 0 ? ARC.gap : 0);
        const x = arcX(y);
        const rot = ARC.rotTop + ARC.rotStep * i;
        const s = d === 0 ? ARC.selScale : 1 - ARC.falloff * Math.min(Math.abs(d), 4);

        li.style.setProperty('--x', `${x.toFixed(1)}px`);
        li.style.setProperty('--y', `${y.toFixed(1)}px`);
        li.style.setProperty('--rot', `${rot}deg`);
        li.style.setProperty('--s', s.toFixed(3));
        li.setAttribute('aria-selected', String(d === 0));

        if (d === 0) {
          strip.style.setProperty('--sx', `${(x - ARC.stripPadLeft).toFixed(1)}px`);
          strip.style.setProperty('--sy', `${y.toFixed(1)}px`);
          strip.style.setProperty('--srot', `${rot}deg`);
          // lebar strip mengikuti panjang label (hanya scaleX → tetap transform)
          const w = li.offsetWidth * ARC.selScale + ARC.stripPadLeft + ARC.stripPadRight;
          strip.style.setProperty('--sk', (w / ARC.stripBaseW).toFixed(3));
        }
      });
      list.setAttribute('aria-activedescendant', lis[sel].id);
    }

    function select(i) {
      const next = (i + n) % n;
      if (next === sel) return;
      sel = next;
      menuIndex = sel;
      layout();
      ctx.setGuide(MENU_ITEMS[sel].guide);
    }

    const open = (i = sel) => ctx.go(MENU_ITEMS[i].id);

    // Mouse: hover memilih, klik membuka. Abaikan mousemove sintetis (posisi sama).
    let lastX = -1, lastY = -1;
    list.addEventListener('mousemove', (e) => {
      if (e.clientX === lastX && e.clientY === lastY) return;
      lastX = e.clientX; lastY = e.clientY;
      const li = e.target.closest('.menu-item');
      if (li) select(Number(li.dataset.index));
    });
    list.addEventListener('click', (e) => {
      const li = e.target.closest('.menu-item');
      if (!li) return;
      const i = Number(li.dataset.index);
      select(i);
      open(i);
    });

    layout();
    ctx.setGuide(MENU_ITEMS[sel].guide);
    // aktifkan transisi setelah posisi awal terpasang
    requestAnimationFrame(() => requestAnimationFrame(() => arc.classList.add('is-ready')));

    return {
      focusEl: list,
      onAction(action) {
        switch (action) {
          case 'up':      select(sel - 1); return true;
          case 'down':    select(sel + 1); return true;
          case 'confirm': open();          return true;
          default:        return false;    // 'back' → router kembali ke layar judul
        }
      },
      destroy() {},
    };
  },
};

/* ==========================================================================
   Boot
   ========================================================================== */
async function boot() {
  const particles = createParticles($('#particles'));
  const stage = initStage({
    stage: $('#stage'),
    onChange: ({ small }) => particles.setPaused('small', small),
  });

  const { data, ok } = await loadData();

  // Tunggu font sebentar agar ukuran teks judul tidak melompat (maks 1,2 dtk)
  if (document.fonts?.ready) {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
  }

  const router = createRouter({
    screensEl: $('#screens'),
    wipeEl: $('#wipe'),
    footerEl: $('#footer'),
    liveEl: $('#sr-live'),
    getData: () => data,
  });

  router.registerAll([
    titleScreen, menuScreen,
    persona, skill, social, stats, item, equip, quest, calendar, system,
  ]);

  initInput({ dispatch: router.dispatch, enabled: () => !stage.isSmall() });

  if (!ok) {
    const notice = $('#notice');
    notice.textContent = 'data/portfolio.json gagal dimuat, memakai data bawaan. Jalankan lewat server statis (mis. Live Server).';
    notice.hidden = false;
    setTimeout(() => { notice.hidden = true; }, 9000);
  }

  const wanted = location.hash.replace(/^#\/?/, '');
  await router.start(router.has(wanted) ? wanted : 'title');
}

boot();
