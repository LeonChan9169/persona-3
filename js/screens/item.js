/* screens/item.js — Part 5: ITEM (Tools dan software)
   Kiri: kategori tools. Kanan: daftar tools + kotak Info. L/R mengganti urutan
   (Terbaru / Abjad / Paling lama). Referensi video 0:08–0:12.
   Semua isi dari ctx.data.tools (5.5). */

const VISIBLE = 8;       // maks baris tools terlihat
const ROW_H = 60;        // tinggi baris tools, sama dengan css/screen-item.css
const CAT_VISIBLE = 10;  // maks baris kategori terlihat (5.4)
const CAT_H = 64;        // tinggi baris kategori
const NEW_MONTHS = 6;    // < 6 bulan = tools baru (5.2)
const Q_CAT = 'Tools mana yang ingin kamu lihat?';
const Q_TOOL = 'Tools mana yang ingin kamu pilih?';
const ORDERS = [
  { id: 'new', label: 'Terbaru' },
  { id: 'abc', label: 'Abjad' },
  { id: 'old', label: 'Paling lama' },
];
const CAT_HINTS = [
  { key: '↵', label: 'Lihat tools', action: 'confirm' },
  { key: 'L/R', label: 'Urutan', action: 'right' },
  { key: 'Esc', label: 'Back', action: 'back' },
];
const TOOL_HINTS = [
  { key: 'L/R', label: 'Urutan', action: 'right' },
  { key: 'Esc', label: 'Kategori', action: 'back' },
];

const arr = (v) => (Array.isArray(v) ? v : []);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- Lama pakai ---------- */
function monthsOf(t) {
  const m = Number(t.months);
  if (t.months !== undefined && t.months !== null && t.months !== '' && Number.isFinite(m) && m >= 0) return Math.round(m);
  const y = Number(t.years);
  if (t.years !== undefined && t.years !== null && t.years !== '' && Number.isFinite(y) && y >= 0) return Math.round(y * 12);
  return null; // belum diisi
}
function yearsText(m) {
  const y = m / 12;
  return Number.isInteger(y) ? String(y) : y.toFixed(1).replace('.', ',');
}
function durShort(m) {
  if (m === null) return '?';
  if (m < 1) return '<1 bln';
  if (m < 12) return `${m} bln`;
  return yearsText(m);
}
function durLong(m) {
  if (m === null) return 'Lama pakai belum diisi';
  if (m < 1) return 'Kurang dari 1 bulan';
  if (m < 12) return `${m} bulan`;
  return `${yearsText(m)} tahun`;
}

/* ---------- Ikon: mask SVG (warna ikut currentColor), huruf bila file tidak ada ---------- */
function iconSrc(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  if (/^[a-z0-9-]+$/i.test(s)) return `assets/img/icons/${s.toLowerCase()}.svg`; // nama ikon
  if (/^[\w./-]+\.svg$/i.test(s) && !s.includes('..')) return s;                  // path svg
  return '';
}
const probes = new Map();
function canLoad(src) {
  if (!probes.has(src)) {
    probes.set(src, new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(true);
      im.onerror = () => resolve(false);
      im.src = src;
    }));
  }
  return probes.get(src);
}
function iconEl(srcs, letter) {
  const el = document.createElement('i');
  el.className = 'it-ic';
  el.setAttribute('aria-hidden', 'true');
  el.textContent = (String(letter || '').match(/[\p{L}\p{N}]/u)?.[0] || '?').toUpperCase(); // huruf/angka pertama, lewati "["
  (async () => {
    for (const s of srcs.map(iconSrc).filter(Boolean)) {
      if (await canLoad(s)) {
        el.style.webkitMaskImage = `url("${s}")`;
        el.style.maskImage = `url("${s}")`;
        el.classList.add('has-mask');
        el.textContent = '';
        return;
      }
    }
  })();
  return el;
}

export default {
  id: 'item',
  label: 'Tools',
  watermark: 'ITEM',
  guide: Q_CAT,
  hints: CAT_HINTS,

  mount(root, ctx) {
    const esc = ctx.esc;
    const profile = ctx.data.profile || {};

    /* Normalisasi data: hitung bulan + status NEW satu kali */
    const cats = arr(ctx.data.tools).map((c) => ({
      category: String(c?.category || 'Tanpa nama'),
      icon: c?.icon,
      items: arr(c?.items).filter((t) => t && t.name).map((t, k) => {
        const m = monthsOf(t);
        return {
          name: String(t.name),
          info: String(t.info || ''),
          icon: t.icon,
          m,
          isNew: typeof t.isNew === 'boolean' ? t.isNew : (m !== null && m < NEW_MONTHS),
          k,
        };
      }),
    }));
    const empty = cats.length === 0;
    const list = empty ? [{ category: '??????', icon: '', items: [] }] : cats;
    const n = list.length;

    let ci = 0;          // kategori terpilih
    let ord = 0;         // urutan: 0 terbaru, 1 abjad, 2 paling lama
    let ti = 0;          // indeks tools (sudah terurut) = yang terakhir dilihat
    let top = 0, ctop = 0, mode = 'cat', lx = -1, ly = -1, guideTimer = 0;
    let rows = [], sorted = [];
    const memo = new Map(); // kategori → tools yang terakhir dilihat

    root.innerHTML = `
      <div class="watermark" aria-hidden="true">ITEM</div>
      <div class="it-me" aria-hidden="true"><img alt="" hidden></div>
      <div class="it-fshade" aria-hidden="true"></div>
      <section class="ic stagger" style="--i:0">
        <div class="ic-view"><div class="ic-rows" role="listbox" aria-label="Kategori tools" tabindex="0"></div></div>
        <p class="ic-legend">TOOLS = jumlah tools · NEW = tools baru (&lt; 6 bulan)</p>
      </section>
      <section class="io stagger" style="--i:1" aria-label="Daftar tools">
        <header class="io-head">
          <button type="button" class="io-arr io-arr--l" data-act="prev" tabindex="-1" aria-label="Urutan sebelumnya"><i></i><b>L</b></button>
          <div class="io-mid"><h2 class="io-ord"></h2><div class="io-dots" aria-hidden="true"></div></div>
          <button type="button" class="io-arr io-arr--r" data-act="next" tabindex="-1" aria-label="Urutan berikutnya"><b>R</b><i></i></button>
        </header>
        <div class="io-view"><div class="io-rows" role="listbox" aria-label="Daftar tools" tabindex="-1"></div></div>
        <div class="ii"><div class="ii-in" aria-live="polite"></div></div>
      </section>
      <p class="sr-only" aria-live="polite"></p>`;

    const q = (s) => root.querySelector(s);
    const catEl = q('.ic-rows'), toolEl = q('.io-rows'), infoIn = q('.ii-in');
    const ordEl = q('.io-ord'), dotsEl = q('.io-dots'), liveEl = q('.sr-only');

    /* Ilustrasi diri (profile.photoItem → photoSkill → photo), tampil bila file ada */
    const me = q('.it-me img');
    me.addEventListener('load', () => { me.hidden = false; });
    const meSrc = profile.photoItem || profile.photoSkill || profile.photo;
    if (meSrc) me.src = meSrc;

    /* ---------- Kategori (kiri) ---------- */
    const catRows = list.map((c, i) => {
      const nNew = c.items.filter((t) => t.isNew).length;
      const r = document.createElement('div');
      r.className = 'ic-row';
      r.id = `ic-opt-${i}`;
      r.dataset.i = String(i);
      r.setAttribute('role', 'option');
      r.setAttribute('aria-label', `${c.category}, ${c.items.length} tools${nNew ? `, ${nNew} baru` : ''}`);
      r.innerHTML = `<span class="ic-in"><span class="ic-ico"></span>
        <b class="ic-nm">${esc(c.category)}</b>
        <span class="ic-n"><small>TOOLS</small>${c.items.length}</span>
        <span class="ic-w${nNew ? '' : ' is-zero'}"><small>NEW</small>${nNew}</span></span>`;
      r.querySelector('.ic-ico').replaceWith(iconEl([c.icon], c.category));
      catEl.appendChild(r);
      return r;
    });
    function paintCat() {
      if (ci < ctop) ctop = ci; else if (ci > ctop + CAT_VISIBLE - 1) ctop = ci - CAT_VISIBLE + 1;
      catEl.style.transform = `translateY(${-ctop * CAT_H}px)`;
      catRows.forEach((r, i) => {
        r.classList.toggle('is-sel', i === ci && mode === 'cat');
        r.classList.toggle('is-cur', i === ci && mode === 'tool');
        r.setAttribute('aria-selected', String(i === ci));
      });
      catEl.setAttribute('aria-activedescendant', catRows[ci].id);
    }

    /* ---------- Urutan ---------- */
    function sortItems(c) {
      const a = c.items.slice();
      if (ord === 1) {
        a.sort((x, y) => x.name.localeCompare(y.name, 'id', { sensitivity: 'base' }) || x.k - y.k);
        return a;
      }
      a.sort((x, y) => {
        if (x.m === null && y.m === null) return x.k - y.k;
        if (x.m === null) return 1;                      // belum diisi selalu di bawah
        if (y.m === null) return -1;
        const d = ord === 0 ? x.m - y.m : y.m - x.m;
        if (d) return d;
        if (ord === 0 && x.isNew !== y.isNew) return x.isNew ? -1 : 1;
        return x.k - y.k;
      });
      return a;
    }
    function paintHead() {
      ordEl.textContent = ORDERS[ord].label;
      dotsEl.innerHTML = ORDERS.map((o, i) => `<i class="${i === ord ? 'on' : ''}"></i>`).join('');
    }

    /* ---------- Tools (kanan) ---------- */
    function renderRows() {
      const c = list[ci];
      sorted = sortItems(c);
      const keep = memo.get(ci);
      const at = keep ? sorted.indexOf(keep) : -1;
      ti = at >= 0 ? at : 0;
      top = 0;
      toolEl.innerHTML = '';
      rows = sorted.map((t, i) => {
        const r = document.createElement('div');
        r.className = 'ir';
        r.id = `ir-opt-${i}`;
        r.dataset.i = String(i);
        r.style.setProperty('--i', String(Math.min(i, VISIBLE)));
        r.setAttribute('role', 'option');
        r.setAttribute('aria-label', `${t.name}, ${durLong(t.m)}${t.isNew ? ', baru' : ''}`);
        r.innerHTML = `<span class="ir-in"><span class="ir-ico"></span>
          ${t.isNew ? '<b class="ir-new">NEW</b>' : ''}<span class="ir-name">${esc(t.name)}</span>
          <span class="ir-x"><i>×</i>${esc(durShort(t.m))}</span></span>`;
        r.querySelector('.ir-ico').replaceWith(iconEl([t.icon, c.icon], t.name));
        toolEl.appendChild(r);
        return r;
      });
      if (!rows.length) {
        toolEl.innerHTML = '<p class="io-empty">Belum ada tools di kategori ini</p>';
      }
    }
    function paintTools() {
      if (rows.length) {
        if (ti < top) top = ti; else if (ti > top + VISIBLE - 1) top = ti - VISIBLE + 1;
        toolEl.style.transform = `translateY(${-top * ROW_H}px)`;
        rows.forEach((r, i) => {
          r.classList.toggle('is-sel', i === ti && mode === 'tool');
          r.classList.toggle('is-last', i === ti && mode === 'cat');
          r.setAttribute('aria-selected', String(i === ti));
        });
        toolEl.setAttribute('aria-activedescendant', rows[ti].id);
        memo.set(ci, sorted[ti]);
      }
      paintInfo();
    }
    function paintInfo() {
      const t = sorted[ti];
      if (!t) { infoIn.innerHTML = `<p class="ii-top"><span class="ii-pill">Info</span><b>${esc(list[ci].category)}</b></p><p class="ii-txt">Belum ada tools di kategori ini.</p>`; return; }
      infoIn.innerHTML = `<p class="ii-top"><span class="ii-pill">Info</span><b>${esc(t.name)}</b>
          <em>${esc(durLong(t.m))}${t.isNew ? ' · baru' : ''}</em></p>
        <p class="ii-txt">${esc(t.info || 'Belum ada keterangan.')}</p>`;
    }

    /* ---------- Aksi ---------- */
    function selectCat(i) {
      if (i === ci) return;
      ci = i;
      renderRows();
      paintCat();
      paintTools();
    }
    function selectTool(i) {
      if (i === ti || !rows.length) return;
      ti = i;
      paintTools();
    }
    function setOrder(delta) {
      ord = (ord + delta + ORDERS.length) % ORDERS.length;
      memo.set(ci, sorted[ti]); // pertahankan tools yang sedang dilihat
      renderRows();
      paintHead();
      paintTools();
      flashGuide(`Urutan: ${ORDERS[ord].label}`);
      liveEl.textContent = `Urutan: ${ORDERS[ord].label}`;
    }
    function flashGuide(text) {
      ctx.setGuide(text);
      clearTimeout(guideTimer);
      guideTimer = setTimeout(() => ctx.setGuide(mode === 'cat' ? Q_CAT : Q_TOOL), 1500);
    }
    function enterTool() {
      if (!rows.length) { flashGuide('Belum ada tools di kategori ini'); return false; }
      mode = 'tool';
      paintCat();
      paintTools();
      ctx.setHints(TOOL_HINTS);
      ctx.setGuide(Q_TOOL);
      toolEl.focus({ preventScroll: true });
      return true;
    }
    function leaveTool() {
      mode = 'cat';
      paintCat();
      paintTools();
      ctx.setHints(CAT_HINTS);
      ctx.setGuide(Q_CAT);
      catEl.focus({ preventScroll: true });
    }

    /* ---------- Mouse ---------- */
    const moved = (e) => { if (e.clientX === lx && e.clientY === ly) return false; lx = e.clientX; ly = e.clientY; return true; };
    catEl.addEventListener('mousemove', (e) => {
      const r = e.target.closest('.ic-row');
      if (r && mode === 'cat' && moved(e)) selectCat(Number(r.dataset.i));
    });
    catEl.addEventListener('click', (e) => {
      const r = e.target.closest('.ic-row');
      if (!r) return;
      const i = Number(r.dataset.i);
      if (mode === 'tool' && i !== ci) { mode = 'cat'; }
      selectCat(i);
      enterTool();
    });
    toolEl.addEventListener('mousemove', (e) => {
      const r = e.target.closest('.ir');
      if (!r || !moved(e)) return;
      if (mode !== 'tool') enterTool();
      selectTool(Number(r.dataset.i));
    });
    toolEl.addEventListener('click', (e) => {
      const r = e.target.closest('.ir');
      if (!r) return;
      if (mode !== 'tool') enterTool();
      selectTool(Number(r.dataset.i));
    });
    root.querySelector('.io-head').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (b) setOrder(b.dataset.act === 'prev' ? -1 : 1);
    });

    renderRows();
    paintHead();
    paintCat();
    paintTools();
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-ready')));

    return {
      focusEl: catEl,
      onAction(action) {
        switch (action) {
          case 'left':  setOrder(-1); return true;
          case 'right': setOrder(1);  return true;
          case 'tabPrev': case 'tabNext': return true;
          case 'up':
            if (mode === 'cat') selectCat((ci - 1 + n) % n);
            else if (rows.length) selectTool((ti - 1 + rows.length) % rows.length);
            return true;
          case 'down':
            if (mode === 'cat') selectCat((ci + 1) % n);
            else if (rows.length) selectTool((ti + 1) % rows.length);
            return true;
          case 'confirm':
            if (mode === 'cat') enterTool();
            return true;
          case 'back':
            if (mode === 'tool') { leaveTool(); return true; }
            return false; // dari daftar kategori → router kembali ke menu
          default: return false;
        }
      },
      destroy() { clearTimeout(guideTimer); },
    };
  },
};
