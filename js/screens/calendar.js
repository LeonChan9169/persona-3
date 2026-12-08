/* screens/calendar.js — Part 7: CALENDAR (Jadwal & Ketersediaan). Referensi video 1:52.
   Isi dari ctx.data.timeline (event) dan ctx.data.availability (panel OPEN FOR WORK).

   Tombol: ←/→ (Q/E) ganti bulan · ↑↓ (W/S) pilih tanggal ±1 minggu · Tab/Shift+Tab ±1 hari
           Y panel kerja (↑↓ pilih kartu, Enter = Hubungi → layar Social) · Esc kembali. */

const DAYS = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];
const DAYS_L = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MON = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const TYPES = { project: 'Rilis proyek', certificate: 'Sertifikat', deadline: 'Deadline', event: 'Acara' };
const CW = 110, RH = 100; // ukuran sel; samakan dengan css/screen-calendar.css
const GUIDE = 'Jadwal mana yang ingin kamu lihat?';
const CAL_HINTS = [
  { key: 'L/R', label: 'Bulan', action: 'right' },
  { key: 'Y', label: 'Open for Work', action: 'work' },
  { key: 'Esc', label: 'Back', action: 'back' },
];
const WORK_HINTS = [
  { key: '↵', label: 'Hubungi', action: 'confirm' },
  { key: 'Y', label: 'Kalender', action: 'work' },
  { key: 'Esc', label: 'Back', action: 'back' },
];
const SUN = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="4" fill="currentColor"/><path d="M10 1v3M10 16v3M1 10h3M16 10h3M3.6 3.6l2 2M14.4 14.4l2 2M3.6 16.4l2-2M14.4 5.6l2-2" stroke="currentColor" stroke-width="2"/></svg>';
const MOON = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M14 2a8 8 0 1 0 4 14 7 7 0 0 1-4-14z" fill="currentColor"/></svg>';

const arr = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v === undefined || v === null ? '' : String(v).trim());
const pad = (n) => String(n).padStart(2, '0');
const dim = (y, m) => new Date(y, m + 1, 0).getDate(); // m = 0..11
const key = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

/* Event valid = tanggal YYYY-MM-DD nyata + title. Selain itu dibuang tanpa error. */
function parseEv(t) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str(t && t.date));
  if (!m || !str(t.title)) return null;
  const y = +m[1], mo = +m[2] - 1, d = +m[3];
  if (mo > 11 || d < 1 || d > dim(y, mo)) return null;
  const ty = str(t.type).toLowerCase();
  return { k: key(y, mo, d), title: str(t.title), type: TYPES[ty] ? ty : 'event', desc: str(t.desc) };
}
function fromLabel(s) {
  const m = /^(\d{4})-(\d{2})$/.exec(str(s));
  return m && +m[2] >= 1 && +m[2] <= 12 ? `${MON3[+m[2] - 1]} ${m[1]}` : '';
}

export default {
  id: 'calendar',
  label: 'Calendar',
  watermark: 'CALENDAR',
  guide: GUIDE,
  hints: CAL_HINTS,

  mount(root, ctx) {
    const esc = ctx.esc;
    const av = ctx.data.availability || {};
    const events = new Map();
    arr(ctx.data.timeline).map(parseEv).filter(Boolean).forEach((e) => {
      if (!events.has(e.k)) events.set(e.k, []);
      events.get(e.k).push(e);
    });
    const cards = arr(av.cards).filter((c) => c && str(c.type)).slice(0, 3);

    const now = new Date();
    const TY = now.getFullYear(), TM = now.getMonth(), TD = now.getDate();
    const fromYM = str(av.from);
    const statusTxt = av.open !== true ? 'Belum membuka tawaran kerja'
      : (/^\d{4}-\d{2}$/.test(fromYM) && fromYM > `${TY}-${pad(TM + 1)}` ? `Tersedia mulai ${fromLabel(fromYM)}` : 'Tersedia sekarang');

    let vy = TY, vm = TM, sd = TD, mode = 'cal', wi = 0, lx = -1, ly = -1;

    root.innerHTML = `
      <div class="cal-bg" aria-hidden="true"></div>
      <div class="watermark" aria-hidden="true">CALENDAR</div>
      <div class="cal-fshade" aria-hidden="true"></div>
      <div class="cal-lshade" aria-hidden="true"></div>
      <p class="cal-year" aria-hidden="true"></p>
      <header class="cal-head stagger" style="--i:0">
        <span class="cal-big" aria-hidden="true"></span>
        <button type="button" class="cal-n cal-n--p" data-m="-1" tabindex="-1" aria-label="Bulan sebelumnya"><span class="cal-pn"></span><i></i><b>L</b></button>
        <button type="button" class="cal-n cal-n--n" data-m="1" tabindex="-1" aria-label="Bulan berikutnya"><b>R</b><i></i><span class="cal-pn"></span></button>
      </header>
      <section class="cal-cal stagger" style="--i:1">
        <div class="cal-dow" aria-hidden="true">${DAYS.map((d, i) => `<span class="${i === 0 ? 'is-sun' : i === 6 ? 'is-sat' : ''}">${d}</span>`).join('')}</div>
        <div class="cal-grid" role="grid" tabindex="0">
          <div class="cal-cur" aria-hidden="true"><i></i></div>
          <div class="cal-cells" role="row"></div>
        </div>
      </section>
      <section class="cal-info" aria-live="polite"></section>
      <aside class="cal-work stagger" style="--i:2" aria-label="Open for Work">
        <div class="cal-ban"><span>Open for</span><b>WORK</b></div>
        <ul class="cal-cards">${cards.map((c, i) => {
          const h = arr(c.hours).map(str);
          const ic = h.length ? `<span class="cal-ic" aria-hidden="true"><s class="${h.includes('day') ? 'on' : ''}">${SUN}</s><s class="${h.includes('night') ? 'on' : ''}">${MOON}</s></span>` : '';
          return `<li class="cal-card" data-w="${i}">${ic}<div><b>${esc(c.type)}</b>${str(c.note) ? `<small>${esc(c.note)}</small>` : ''}</div>${str(c.status) ? `<em>${esc(c.status)}</em>` : ''}</li>`;
        }).join('')}</ul>
        <div class="cal-foot"><p class="cal-status">${esc(statusTxt)}</p><button type="button" class="cal-btn" tabindex="-1">Hubungi</button></div>
      </aside>`;

    const q = (s) => root.querySelector(s);
    const grid = q('.cal-grid'), cells = q('.cal-cells'), cur = q('.cal-cur'), info = q('.cal-info');
    const big = q('.cal-big'), year = q('.cal-year');
    const cardEls = [...root.querySelectorAll('.cal-card')];
    const replay = (el, cls) => { el.classList.remove('sw-l', 'sw-r', 'is-pop'); void el.offsetWidth; el.classList.add(cls); };

    function paint(dir) {
      const first = new Date(vy, vm, 1).getDay(), n = dim(vy, vm);
      let h = '';
      for (let d = 1; d <= n; d++) {
        const c = (first + d - 1) % 7, r = Math.floor((first + d - 1) / 7);
        const ev = events.get(key(vy, vm, d)) || [];
        const today = vy === TY && vm === TM && d === TD;
        h += `<div class="cal-d${c === 0 ? ' is-sun' : c === 6 ? ' is-sat' : ''}${today ? ' is-today' : ''}" role="gridcell" id="cd${d}" data-d="${d}" style="grid-column:${c + 1};grid-row:${r + 1}" aria-selected="false" aria-label="${DAYS_L[c]} ${d} ${MON[vm]} ${vy}${today ? ', hari ini' : ''}${ev.length ? `, ${ev.length} agenda` : ''}"><span>${d}</span>${today ? '<em>HARI INI</em>' : ''}${ev.length ? '<i></i>' : ''}</div>`;
      }
      cells.innerHTML = h;
      big.textContent = vm + 1;
      const pn = root.querySelectorAll('.cal-pn');
      pn[0].textContent = ((vm + 11) % 12) + 1;
      pn[1].textContent = ((vm + 1) % 12) + 1;
      year.textContent = `${vy} · ${MON[vm].toUpperCase()}`;
      grid.setAttribute('aria-label', `Kalender ${MON[vm]} ${vy}`);
      if (dir) { replay(cells, dir > 0 ? 'sw-r' : 'sw-l'); replay(big, dir > 0 ? 'sw-r' : 'sw-l'); }
    }

    function select(d) {
      sd = d;
      cells.querySelectorAll('.is-sel').forEach((e) => { e.classList.remove('is-sel'); e.setAttribute('aria-selected', 'false'); });
      const el = cells.querySelector(`[data-d="${d}"]`);
      el.classList.add('is-sel');
      el.setAttribute('aria-selected', 'true');
      grid.setAttribute('aria-activedescendant', `cd${d}`);
      const idx = new Date(vy, vm, 1).getDay() + d - 1;
      cur.style.transform = `translate(${(idx % 7) * CW}px, ${Math.floor(idx / 7) * RH}px)`;

      const ev = events.get(key(vy, vm, d)) || [];
      info.innerHTML = `<div class="cal-tag">${d}/${vm + 1} (${DAYS_L[idx % 7].slice(0, 3)})</div>`
        + (ev.length
          ? ev.slice(0, 3).map((e) => `<div class="cal-ev"><b>${esc(e.title)}</b><span class="cal-pill">${TYPES[e.type]}</span>${e.desc ? `<p>${esc(e.desc)}</p>` : ''}</div>`).join('')
            + (ev.length > 3 ? `<p class="cal-more">+${ev.length - 3} lagi</p>` : '')
          : '<p class="cal-none">Tidak ada agenda</p>');
      replay(info, 'is-pop'); // kartu muncul 150ms (7.3)
    }

    function shift(dm) {
      vm += dm;
      if (vm < 0) { vm = 11; vy--; } else if (vm > 11) { vm = 0; vy++; }
      paint(dm);
      select(vy === TY && vm === TM ? TD : Math.min(sd, dim(vy, vm)));
    }
    function move(n) {
      const nd = sd + n;
      if (nd < 1 || nd > dim(vy, vm)) return false;
      select(nd);
      return true;
    }
    function paintWork() { cardEls.forEach((c, i) => c.classList.toggle('is-sel', mode === 'work' && i === wi)); }
    function setMode(m) {
      mode = m;
      root.classList.toggle('is-work', m === 'work');
      ctx.setHints(m === 'work' ? WORK_HINTS : CAL_HINTS);
      ctx.setGuide(m === 'work' ? 'Tertarik bekerja sama? Tekan Enter untuk menghubungi' : GUIDE);
      paintWork();
    }

    /* ---------- Keyboard (Tab) + mouse ---------- */
    grid.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || mode !== 'cal') return;
      if (move(e.shiftKey ? -1 : 1)) e.preventDefault(); // di tepi bulan: Tab keluar dari grid
    });
    cells.addEventListener('mousemove', (e) => {
      const c = e.target.closest('.cal-d');
      if (!c || (e.clientX === lx && e.clientY === ly)) return;
      lx = e.clientX; ly = e.clientY;
      if (+c.dataset.d !== sd) select(+c.dataset.d);
    });
    cells.addEventListener('click', (e) => {
      const c = e.target.closest('.cal-d');
      if (c) { if (mode === 'work') setMode('cal'); select(+c.dataset.d); }
    });
    q('.cal-head').addEventListener('click', (e) => {
      const b = e.target.closest('[data-m]');
      if (b) shift(+b.dataset.m);
    });
    cardEls.forEach((c, i) => c.addEventListener('click', () => { wi = i; setMode('work'); }));
    q('.cal-btn').addEventListener('click', () => ctx.go('social'));

    paint(0);
    select(sd);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-ready')));

    return {
      focusEl: grid,
      onAction(action, detail = {}) {
        const k = str(detail.key).toLowerCase();
        switch (action) {
          case 'left': shift(-1); return true;
          case 'right': shift(1); return true;
          case 'up':
          case 'down': {
            const s = action === 'up' ? -1 : 1;
            if (mode === 'work') { if (cards.length) { wi = (wi + s + cards.length) % cards.length; paintWork(); } } else move(s * 7);
            return true;
          }
          case 'work': setMode(mode === 'work' ? 'cal' : 'work'); return true;
          case 'key':
            if (k === 'y') { setMode(mode === 'work' ? 'cal' : 'work'); return true; }
            return false;
          case 'confirm':
            if (mode === 'work') { ctx.go('social'); return true; }
            return false;
          case 'back':
            if (mode === 'work') { setMode('cal'); return true; }
            return false; // router kembali ke menu
          default: return false;
        }
      },
      destroy() {},
    };
  },
};
