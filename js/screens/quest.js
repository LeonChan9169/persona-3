/* screens/quest.js — Part 6: QUEST (Pengalaman, Sertifikat, Target belajar)
   Tabel dua tab: PENGALAMAN (tanggung jawab di panel "Task") dan SERTIFIKAT
   (yang belum diraih tampil "??????" = target belajar). Referensi video 1:12–1:20.
   Semua isi dari ctx.data.quests dan ctx.data.achievements (6.5).

   Tombol (6.4):
   - L/R, Q, Z/X  pindah tab           - ↑↓ pindah baris (panel Task fade 150ms)
   - E            Sort by No. (terbaru ↔ terlama). input.js memetakan E ke aksi
                  'right', jadi E dibedakan dari → lewat detail.key.
   - Y atau Enter kartu Info kecil     - Esc menutup kartu, Esc lagi kembali ke menu
   - Baris "??????" tidak bisa dibuka: hanya menampilkan petunjuk "Belum diraih". */

const VISIBLE = 7;        // maks baris terlihat; scroll bila lebih (6.3)
const ROW_H = 40;         // tinggi baris (6.3), samakan dengan --q-row di css/screen-quest.css
const MAX_BULLETS = 4;    // bullet di panel Task (selengkapnya di kartu Info)
const FLASH_MS = 1600;

const TABS = [
  { id: 'exp',  label: 'Pengalaman', cols: ['Peran / Proyek', 'Periode'], guide: 'Pengalaman mana yang ingin kamu lihat?' },
  { id: 'cert', label: 'Sertifikat', cols: ['Sertifikat', 'Terbit'],      guide: 'Sertifikat mana yang ingin kamu lihat?' },
];
const LIST_HINTS = [
  { key: 'E',   label: 'Sort by No.', action: 'sort' },
  { key: 'Y',   label: 'Info',        action: 'info' },
  { key: 'Esc', label: 'Back',        action: 'back' },
];

const CHECK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10.5 8 15.5 17 4.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="square"/></svg>';
const LOCK = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="9" width="12" height="9" fill="currentColor"/><path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
const STATES = {
  progress: { label: 'In Progress', cls: 'on',   icon: CHECK, sr: 'sedang berjalan' },
  done:     { label: 'Done',        cls: 'off',  icon: CHECK, sr: 'selesai' },
  earned:   { label: 'Earned',      cls: 'on',   icon: CHECK, sr: 'sudah diraih' },
  locked:   { label: 'Locked',      cls: 'lock', icon: LOCK,  sr: 'belum diraih' },
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/* ---------- Helper ---------- */
const arr = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v === undefined || v === null ? '' : String(v).trim());
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lower = (v) => String(v || '').toLowerCase();
function numOr(v, fallback) {
  if (v === undefined || v === null || v === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}
/* "2026-03" → "Mar 2026"; "2026-03-15" → "15 Mar 2026"; selain itu apa adanya (mis. "[YYYY-MM]") */
function fmtDate(v) {
  const s = str(v);
  const m = s.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/);
  if (m) {
    const mo = Number(m[2]);
    if (mo >= 1 && mo <= 12) return `${m[3] ? `${Number(m[3])} ` : ''}${MONTHS[mo - 1]} ${m[1]}`;
  }
  return s;
}
/* Hanya http(s) tanpa tanda kurung siku (placeholder). Selain itu → tidak ada link. */
function safeHttp(u) {
  const s = str(u);
  return /^https?:\/\//i.test(s) && !/[[\]]/.test(s) ? s : '';
}

/* ---------- Normalisasi data ---------- */
function questState(q) {
  const s = lower(q.status);
  if (/done|selesai|complete/.test(s)) return 'done';
  if (/progress|berjalan|aktif|active/.test(s)) return 'progress';
  return /sekarang|present|now/i.test(str(q.period)) ? 'progress' : 'done';
}
function normQuest(q, k) {
  return {
    kind: 'exp', k, no: numOr(q.no, k + 1), title: str(q.title), when: str(q.period),
    state: questState(q), locked: false,
    tasks: arr(q.tasks).map(str).filter(Boolean),
    org: str(q.org), type: str(q.type), url: safeHttp(q.url),
  };
}
function normAch(a, k) {
  const locked = typeof a.locked === 'boolean' ? a.locked : /lock|terkunci/.test(lower(a.status));
  return {
    kind: 'cert', k, no: numOr(a.no, k + 1), title: str(a.title), when: fmtDate(a.date),
    state: locked ? 'locked' : 'earned', locked,
    tasks: [], issuer: str(a.issuer), hint: str(a.hint),
    updated: fmtDate(a.updated) || fmtDate(a.date),
    url: locked ? '' : safeHttp(a.url),
  };
}
const emptyItem = (kind) => ({ kind, empty: true, locked: true, k: 0, no: null, title: '', when: '', state: '', tasks: [] });

export default {
  id: 'quest',
  label: 'Quest',
  watermark: 'QUEST',
  guide: TABS[0].guide,
  hints: LIST_HINTS,

  mount(root, ctx) {
    const esc = ctx.esc;
    const profile = ctx.data.profile || {};

    const tabs = [
      arr(ctx.data.quests).filter((q) => q && str(q.title)).map(normQuest),
      arr(ctx.data.achievements).filter((a) => a && (str(a.title) || a.locked === true)).map(normAch),
    ];
    const EMPTY = [emptyItem('exp'), emptyItem('cert')];

    let tab = 0;          // 0 pengalaman, 1 sertifikat
    let ord = 0;          // 0 = terbaru dulu (No. menurun), 1 = terlama dulu
    let si = 0, top = 0;  // indeks terpilih + baris paling atas yang terlihat
    let list = [], rows = [], thumbH = 0;
    let cardOpen = false, lx = -1, ly = -1, guideTimer = 0;
    const memo = [null, null]; // item terakhir dilihat per tab

    root.innerHTML = `
      <div class="watermark" aria-hidden="true">QUEST</div>
      <div class="q-me" aria-hidden="true"><img alt="" hidden></div>
      <div class="q-panel" aria-hidden="true"></div>
      <div class="q-fshade" aria-hidden="true"></div>

      <header class="q-head stagger" style="--i:0">
        <button type="button" class="q-arr q-arr--l" data-act="prev" tabindex="-1" aria-label="Tab sebelumnya"><i></i><b>L</b></button>
        <div class="q-tabs" role="tablist" aria-label="Quest">
          ${TABS.map((t, i) => `<button type="button" class="q-tab" role="tab" data-tab="${i}" tabindex="-1" aria-selected="false">${esc(t.label)}</button>`).join('')}
        </div>
        <button type="button" class="q-arr q-arr--r" data-act="next" tabindex="-1" aria-label="Tab berikutnya"><b>R</b><i></i></button>
      </header>

      <section class="q-table stagger" style="--i:1">
        <div class="q-cols" aria-hidden="true">
          <span class="q-c-no"><i class="q-sort"></i>No.</span><span class="q-c-t"></span><span class="q-c-w"></span><span class="q-c-s">Status</span>
        </div>
        <div class="q-view">
          <div class="q-bar" hidden aria-hidden="true"><div class="q-thumb"><i></i></div></div>
          <div class="q-strip"><i></i></div>
          <div class="q-rows" role="listbox" aria-label="Daftar quest" tabindex="0"></div>
        </div>
      </section>

      <section class="q-task stagger" style="--i:2" aria-live="polite"><div class="q-task-in"></div></section>

      <div class="q-dim" hidden></div>
      <div class="q-card" role="dialog" aria-modal="true" aria-label="Detail" tabindex="-1" hidden><div class="q-card-in"></div></div>
      <p class="sr-only" aria-live="polite"></p>`;

    const q = (s) => root.querySelector(s);
    const rowsEl = q('.q-rows'), view = q('.q-view'), strip = q('.q-strip');
    const bar = q('.q-bar'), thumb = q('.q-thumb');
    const panelIn = q('.q-task-in'), card = q('.q-card'), cardIn = q('.q-card-in'), dim = q('.q-dim');
    const liveEl = q('.sr-only');
    const tabEls = [...root.querySelectorAll('.q-tab')];
    const colT = q('.q-c-t'), colW = q('.q-c-w'), sortEl = q('.q-sort');

    /* Ilustrasi diri (profile.photoQuest → photoItem → photoSkill → photo), tampil bila file ada */
    const me = q('.q-me img');
    me.addEventListener('load', () => { me.hidden = false; });
    const meSrc = profile.photoQuest || profile.photoItem || profile.photoSkill || profile.photo;
    if (meSrc) me.src = meSrc;

    /* ---------- Potongan HTML ---------- */
    const chipHtml = (it) => {
      const st = STATES[it.state];
      return st ? `<span class="q-chip q-chip--${st.cls}">${st.icon}<span>${st.label}</span></span>` : '';
    };
    const rowHtml = (it, i) => {
      const st = STATES[it.state];
      const label = it.empty
        ? 'Belum ada data'
        : it.locked
          ? `${it.no}. Belum diraih, terkunci`
          : `${it.no}. ${it.title}, ${it.when || 'tanpa tanggal'}, ${st ? st.sr : ''}`;
      return `<div class="q-row${it.locked ? ' is-locked' : ''}" id="q-opt-${i}" data-i="${i}" role="option" aria-selected="false" aria-label="${esc(label)}" style="--i:${Math.min(i, VISIBLE)}">
        <span class="q-no">${it.no === null ? '—' : esc(it.no)}</span>
        <span class="q-ttl">${esc(it.locked ? '??????' : it.title)}</span>
        <span class="q-when">${esc(it.when || '—')}</span>
        <span class="q-st">${chipHtml(it)}</span></div>`;
    };
    const bullets = (items) => `<ul>${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;

    /* Penanda posisi (● ─ ─ ─) seperti "Last Sighted" di video */
    const posHtml = () => {
      const n = list.length, m = Math.min(n, 12);
      const at = n > 1 ? Math.round((si / (n - 1)) * (m - 1)) : 0;
      return `<div class="q-pos" aria-hidden="true">${Array.from({ length: m }, (_, k) => `<i class="${k === at ? 'on' : ''}"></i>`).join('')}</div>`;
    };

    /* ---------- Panel di bawah tabel ---------- */
    function panelHtml(it) {
      if (it.kind === 'exp') {
        if (it.empty) return '<h2 class="q-task-h">Task</h2><ul><li>Belum ada pengalaman yang ditampilkan.</li></ul>';
        const t = it.tasks.length ? it.tasks : ['Belum ada keterangan.'];
        const more = t.length - MAX_BULLETS;
        return `<h2 class="q-task-h">Task</h2>${bullets(more > 0 ? [...t.slice(0, MAX_BULLETS), `+${more} lagi, tekan Y untuk detail`] : t)}`;
      }
      if (it.empty) return '<h2 class="q-task-h">Petunjuk</h2><ul><li>Belum ada sertifikat atau target yang ditampilkan.</li></ul>';
      if (it.locked) {
        return `<h2 class="q-task-h">Petunjuk</h2>${posHtml()}${bullets(['Belum diraih', ...(it.hint ? [it.hint] : [])])}`;
      }
      const facts = [`Penerbit: ${it.issuer || 'belum diisi'}`, `Terbit: ${it.when || 'belum diisi'}`];
      return `<h2 class="q-task-h">Terakhir diperbarui<small>${esc(it.updated || '—')}</small></h2>${posHtml()}${bullets(facts)}`;
    }
    function paintPanel(fade) {
      panelIn.innerHTML = panelHtml(list[si]);
      if (fade) { // fade 150ms (6.4)
        panelIn.classList.remove('is-fade');
        void panelIn.offsetWidth;
        panelIn.classList.add('is-fade');
      }
    }

    /* ---------- Header, daftar, scrollbar ---------- */
    function paintHead() {
      tabEls.forEach((el, i) => {
        el.classList.toggle('is-on', i === tab);
        el.setAttribute('aria-selected', String(i === tab));
      });
      colT.textContent = TABS[tab].cols[0];
      colW.textContent = TABS[tab].cols[1];
      sortEl.classList.toggle('is-asc', ord === 1);
    }
    function paint(fade) {
      const n = list.length;
      if (si < top) top = si; else if (si > top + VISIBLE - 1) top = si - VISIBLE + 1;
      top = clamp(top, 0, Math.max(0, n - VISIBLE));
      rowsEl.style.transform = `translateY(${-top * ROW_H}px)`;
      strip.style.transform = `translateY(${(si - top) * ROW_H}px)`; // strip meluncur (0.6)
      rows.forEach((r, i) => {
        r.classList.toggle('is-sel', i === si);
        r.setAttribute('aria-selected', String(i === si));
      });
      rowsEl.setAttribute('aria-activedescendant', rows[si].id);
      if (n > VISIBLE) {
        const track = VISIBLE * ROW_H;
        thumb.style.transform = `translateY(${Math.round((track - thumbH) * (top / (n - VISIBLE)))}px)`;
      }
      memo[tab] = list[si];
      paintPanel(fade);
    }
    function sortedItems(t) {
      const a = tabs[t].slice().sort((x, y) => (ord === 0 ? y.no - x.no : x.no - y.no) || x.k - y.k);
      return a.length ? a : [EMPTY[t]];
    }
    function rebuild() {
      list = sortedItems(tab);
      const keep = memo[tab] ? list.indexOf(memo[tab]) : -1;
      si = keep >= 0 ? keep : 0;
      top = 0;
      rowsEl.innerHTML = list.map(rowHtml).join('');
      rows = [...rowsEl.children];
      const over = list.length > VISIBLE;
      bar.hidden = !over;
      if (over) {
        thumbH = Math.max(40, Math.round((VISIBLE * ROW_H * VISIBLE) / list.length));
        thumb.style.height = `${thumbH}px`;
      }
      view.classList.add('is-jump'); // tanpa meluncur saat daftar diganti
      paint(false);
      void view.offsetWidth;
      view.classList.remove('is-jump');
    }

    /* ---------- Pesan sesaat di footer ---------- */
    function flash(text) {
      ctx.setGuide(text);
      clearTimeout(guideTimer);
      guideTimer = setTimeout(() => ctx.setGuide(TABS[tab].guide), FLASH_MS);
      liveEl.textContent = text;
    }

    /* ---------- Aksi ---------- */
    function move(d) {
      si = (si + d + list.length) % list.length;
      paint(true);
    }
    function select(i) {
      if (i === si) return;
      si = i;
      paint(true);
    }
    function setTab(t) {
      if (t === tab) return;
      memo[tab] = list[si];
      tab = t;
      rebuild();
      paintHead();
      ctx.setGuide(TABS[tab].guide);
      liveEl.textContent = `Tab ${TABS[tab].label}`;
      clearTimeout(guideTimer);
    }
    function toggleSort() {
      memo[tab] = list[si]; // pertahankan baris yang sedang dilihat
      ord = ord ? 0 : 1;
      rebuild();
      paintHead();
      flash(`Sort by No.: ${ord ? 'terlama dulu' : 'terbaru dulu'}`);
    }

    /* ---------- Kartu Info (Y) ---------- */
    function cardHtml(it) {
      const dl = (rowsDl) => {
        const r = rowsDl.filter(([, v]) => v);
        return r.length ? `<dl class="q-dl">${r.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : '';
      };
      const isExp = it.kind === 'exp';
      const facts = isExp
        ? dl([['Periode', it.when], ['Jenis', it.type], ['Instansi', it.org]])
        : dl([['Terbit', it.when], ['Penerbit', it.issuer], ['Diperbarui', it.updated !== it.when ? it.updated : '']]);
      const tasks = isExp && it.tasks.length ? bullets(it.tasks.slice(0, 8)) : '';
      const link = it.url
        ? `<a class="q-link" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">${isExp ? 'Buka tautan' : 'Lihat sertifikat'} ↗</a>`
        : '';
      return `<p class="q-card-top"><span class="q-pill">Info</span><b>${esc(it.title)}</b></p>
        <div class="q-card-chip">${chipHtml(it)}</div>${facts}${tasks}${link}`;
    }
    function openCard() {
      const it = list[si];
      if (it.empty) { flash('Belum ada data'); return; }
      if (it.locked) { flash('Belum diraih, tidak bisa dibuka'); return; } // 6.4
      clearTimeout(guideTimer);
      ctx.setGuide(TABS[tab].guide); // buang pesan sesaat sebelumnya
      cardIn.innerHTML = cardHtml(it);
      dim.hidden = false;
      card.hidden = false;
      card.classList.remove('is-open');
      dim.classList.remove('is-open');
      void card.offsetWidth;
      card.classList.add('is-open');
      dim.classList.add('is-open');
      cardOpen = true;
      ctx.setHints([
        ...(it.url ? [{ key: '↵', label: it.kind === 'exp' ? 'Buka tautan' : 'Lihat sertifikat', action: 'confirm' }] : []),
        { key: 'Esc', label: 'Tutup', action: 'back' },
      ]);
      card.focus({ preventScroll: true });
    }
    function closeCard() {
      if (!cardOpen) return;
      cardOpen = false;
      card.hidden = true;
      dim.hidden = true;
      ctx.setHints(LIST_HINTS);
      rowsEl.focus({ preventScroll: true });
    }

    /* ---------- Mouse ---------- */
    const moved = (e) => { if (e.clientX === lx && e.clientY === ly) return false; lx = e.clientX; ly = e.clientY; return true; };
    rowsEl.addEventListener('mousemove', (e) => {
      const r = e.target.closest('.q-row');
      if (r && !cardOpen && moved(e)) select(Number(r.dataset.i));
    });
    rowsEl.addEventListener('click', (e) => {
      const r = e.target.closest('.q-row');
      if (!r || cardOpen) return;
      select(Number(r.dataset.i));
      openCard();
    });
    q('.q-head').addEventListener('click', (e) => {
      if (cardOpen) return;
      const t = e.target.closest('[data-tab]');
      if (t) { setTab(Number(t.dataset.tab)); return; }
      if (e.target.closest('[data-act]')) setTab(1 - tab); // hanya 2 tab: L dan R sama-sama berganti
    });
    dim.addEventListener('click', closeCard);

    rebuild();
    paintHead();
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-ready')));

    return {
      focusEl: rowsEl,
      onAction(action, detail = {}) {
        if (cardOpen) { // kartu terbuka: Esc/Y menutup, Enter membuka link bila ada
          if (action === 'back' || action === 'info' || (action === 'key' && lower(detail.key) === 'y')) { closeCard(); return true; }
          if (action === 'confirm') {
            const a = card.querySelector('a.q-link');
            if (a) a.click(); else closeCard();
            return true;
          }
          return true; // aksi lain diabaikan selama kartu terbuka
        }
        switch (action) {
          case 'left':
          case 'right':
            if (lower(detail.key) === 'e') { toggleSort(); return true; } // E = Sort (dipetakan input.js ke 'right')
            setTab(1 - tab);
            return true;
          case 'tabPrev':
          case 'tabNext': setTab(1 - tab); return true;
          case 'sort': toggleSort(); return true;
          case 'info':
          case 'confirm': openCard(); return true;
          case 'key':
            if (lower(detail.key) === 'y') { openCard(); return true; }
            return false;
          case 'up': move(-1); return true;
          case 'down': move(1); return true;
          default: return false; // 'back' → router kembali ke menu
        }
      },
      destroy() { clearTimeout(guideTimer); },
    };
  },
};
