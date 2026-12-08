/* screens/stats.js — Part 4: STATS (Tentang Saya)
   Kartu karakter: tab PROFIL / ATRIBUT (Z / X), L/R pindah kartu (LEADER → kolaborator).
   Daftar party (kiri) hanya muncul bila data.party berisi. Referensi video 0:32–1:08.
   Semua data dari ctx.data.profile dan ctx.data.party (4.5). Tidak ada angka profil di kode. */

const ROW_H = 88;        // tinggi baris daftar party, sama dengan css/screen-stats.css
const VISIBLE = 8;       // maks baris daftar terlihat
const SWEEP_MS = 300;    // sapuan hitam-putih antar kartu (4.4)
const COUNT_MS = 600;    // angka besar menghitung naik (4.4)
const NOTE_MS = 1800;
const EASE = 'cubic-bezier(.2,.8,.2,1)';
const QUESTION = 'Profil siapa yang ingin kamu lihat?';
const ATTRS = [
  ['creativity', 'Kreativitas'], ['logic', 'Logika'], ['persistence', 'Ketekunan'],
  ['communication', 'Komunikasi'], ['collab', 'Kolaborasi'],
];
const TABS = [{ id: 'profil', label: 'Profil', key: 'Z' }, { id: 'atribut', label: 'Atribut', key: 'X' }];

const arr = (v) => (Array.isArray(v) ? v : []);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v));
const score = (v) => clamp(Math.round(num(v) ?? 0), 0, 99);
const pad2 = (v) => String(Math.max(0, Math.round(v))).padStart(2, '0');
const safeAsset = (a) => {
  const s = String(a || '').trim();
  return /^[\w./-]+$/.test(s) && !s.includes('..') ? s : '';
};

/* Siluet bila foto belum ada / gagal dimuat (buatan sendiri) */
const SILHOUETTE = '<svg class="st-sil" viewBox="0 0 400 440" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'
  + '<circle cx="200" cy="140" r="96"/><path d="M20 440c0-130 70-200 180-200s180 70 180 200z"/></svg>';

function buildCards(data) {
  const p = data.profile || {};
  const months = Math.max(0, ...arr(data.skills).map((s) => num(s.months) ?? 0));
  const numbers = arr(p.numbers).slice(0, 2).map((n) => ({ label: String(n.label ?? ''), value: num(n.value) ?? 0 }));
  const derived = [
    { label: 'Proyek', value: arr(data.projects).length },
    { label: 'Sertifikat', value: arr(data.achievements).filter((a) => !a.locked).length },
  ];
  const leader = {
    kind: 'leader', tag: 'LEADER',
    name: String(p.name || '[NAMA]'), role: String(p.role || ''), level: num(p.level),
    next: String(p.next || ''), bio: String(p.bio || p.tagline || ''), photo: p.photo || '',
    years: num(p.years) ?? Math.round(months / 12),
    bars: { spirit: score(p.bars?.spirit), focus: score(p.bars?.focus) },
    nums: numbers.length ? numbers : derived,
    attrs: p.attributes || {}, edu: arr(p.education).slice(0, 4),
  };
  const party = arr(data.party).filter((m) => m && m.name).map((m) => ({
    kind: 'party', tag: String(m.tag || 'PARTY').toUpperCase() === 'RESERVE' ? 'RESERVE' : 'PARTY',
    name: String(m.name), role: String(m.relation || ''), bio: String(m.note || ''),
    photo: m.photo || '', years: num(m.years),
  }));
  return [leader, ...party];
}

export default {
  id: 'stats',
  label: 'Tentang',
  watermark: 'STATS',
  guide: QUESTION,
  hints: [{ key: 'Esc', label: 'Back', action: 'back' }],

  mount(root, ctx) {
    const esc = ctx.esc;
    const cards = buildCards(ctx.data);
    const n = cards.length;
    const hasParty = n > 1;
    let mode = hasParty ? 'list' : 'card';
    let sel = 0, top = 0, cur = 0, tab = 'profil';
    let sweeping = false, lx = -1, ly = -1, raf = 0, noteTimer = 0, swapTimer = 0, countTimer = 0;

    root.innerHTML = `
      <div class="watermark" aria-hidden="true">STATS</div>
      <div class="st-root" data-mode="${mode}" data-tab="profil">
        <div class="st-pic" aria-hidden="true"><div class="st-wedge"></div><div class="st-frame"><div class="st-slot"></div><div class="st-duo"></div></div></div>
        <div class="st-fshade" aria-hidden="true"></div>
        <section class="st-list" ${hasParty ? '' : 'hidden'}>
          <div class="st-view"><div class="st-rows" role="listbox" aria-label="Daftar profil" tabindex="0"></div></div>
        </section>
        <section class="st-card" aria-label="Kartu profil" tabindex="-1">
          <div class="st-topwrap"></div>
          <div class="st-tabs" role="tablist" aria-label="Tab profil"></div>
          <div class="st-body"></div>
        </section>
        <div class="st-sweep" aria-hidden="true"></div>
      </div>
      <p class="sr-only" role="status" aria-live="polite"></p>`;

    const q = (s) => root.querySelector(s);
    const stRoot = q('.st-root'), slot = q('.st-slot'), listEl = q('.st-list'), rowsEl = q('.st-rows');
    const cardEl = q('.st-card'), topEl = q('.st-topwrap'), tabsEl = q('.st-tabs'), bodyEl = q('.st-body');
    const sweepEl = q('.st-sweep'), liveEl = q('[role="status"]');

    /* ---------- Potret kanan (hitam-putih kontras tinggi; masuk dari kanan) ---------- */
    function setPic(c) {
      const el = document.createElement('div');
      el.className = 'st-ph';
      const src = safeAsset(c.photo);
      if (src) {
        const img = new Image();
        img.alt = '';
        img.decoding = 'async';
        img.addEventListener('error', () => { el.innerHTML = SILHOUETTE; }, { once: true });
        img.src = src;
        el.append(img);
      } else {
        el.innerHTML = SILHOUETTE;
      }
      const old = slot.lastElementChild;
      slot.append(el);
      if (ctx.reducedMotion) { old?.remove(); return; }
      const dx = mode === 'card' ? 90 : 24;
      el.animate([{ opacity: 0, transform: `translateX(${dx}px)` }, { opacity: 1, transform: 'none' }], { duration: 200, easing: EASE });
      if (old) old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: EASE, fill: 'forwards' }).finished.then(() => old.remove(), () => old.remove());
    }

    /* ---------- Angka besar menghitung naik dari 0 (600ms) ---------- */
    function countUp() {
      cancelAnimationFrame(raf);
      const box = q('.st-page--profil .st-big');
      if (!box) return;
      const out = box.querySelector('b'), to = Number(box.dataset.to) || 0;
      if (ctx.reducedMotion || !to) { out.textContent = pad2(to); return; }
      const t0 = performance.now();
      out.textContent = pad2(0);
      const step = (t) => {
        const k = Math.min(1, (t - t0) / COUNT_MS);
        out.textContent = pad2(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }

    /* ---------- Potongan HTML ---------- */
    const bar = (label, v, cls, k) => `<div class="st-bar ${cls}"><small>${label}</small>`
      + `<span class="st-trk"><span class="st-fill" style="--v:${v / 99};--k:${k}"></span></span><b>${v}</b></div>`;

    function topHtml(i) {
      const dots = cards.map((_, k) => `<i class="st-dot${k === i ? ' is-on' : ''}" data-dot="${k}" aria-hidden="true"></i>`).join('');
      return `<div class="st-top"><div class="st-top__in">${n > 1
        ? `<span class="st-arr" role="button" tabindex="-1" aria-label="Kartu sebelumnya" data-act="prev">◂ <b>L</b></span>`
          + `<span class="st-dots">${dots}</span>`
          + `<span class="st-arr" role="button" tabindex="-1" aria-label="Kartu berikutnya" data-act="next"><b>R</b> ▸</span>` : ''}
        <span class="st-top__lbl">Lihat profil</span></div></div>`;
    }

    function tabsHtml(c) {
      return TABS.map((t) => {
        const lock = t.id === 'atribut' && c.kind !== 'leader';
        return `<div class="st-tab" role="tab" tabindex="-1" data-tab="${t.id}" aria-selected="${t.id === tab}"${lock ? ' aria-disabled="true"' : ''}>`
          + `<i aria-hidden="true">${t.key}</i>${t.label}</div>`;
      }).join('');
    }

    function profilePage(c, i) {
      const leader = c.kind === 'leader';
      const hasYears = leader || c.years != null;
      const big = hasYears ? (c.years ?? 0) : i + 1;
      const strip = leader
        ? `<div class="st-nmrow"><b class="st-nm${c.name.length > 18 ? ' is-long' : ''}">${esc(c.name)}</b>`
          + `${c.level != null ? `<span class="st-lv"><small>LV</small><b>${esc(c.level)}</b></span>` : ''}</div>`
          + `${c.next ? `<p class="st-next">NEXT · ${esc(c.next)}</p>` : ''}`
          + `<div class="st-bars">${bar('Semangat', c.bars.spirit, 'is-cyan', 0)}${bar('Fokus', c.bars.focus, 'is-yel', 1)}</div>`
        : `<div class="st-nmrow"><b class="st-nm${c.name.length > 18 ? ' is-long' : ''}">${esc(c.name)}</b></div><p class="st-next">KOLABORATOR</p>`;
      const nums = leader ? c.nums.map((x) => `<span><small>${esc(x.label)}</small><i>•</i><b>${esc(x.value)}</b></span>`).join('') : '';
      return `<div class="st-page st-page--profil${tab === 'profil' ? ' is-on' : ''}" data-page="profil" role="tabpanel" aria-label="Profil ${esc(c.name)}">
        <div class="st-grp">
          <div class="st-band"></div>
          <div class="st-big st-s" style="--i:1" data-to="${big}"><b>${pad2(big)}</b></div>
          <p class="st-biglbl st-s" style="--i:2">${hasYears ? 'Tahun coding' : 'Anggota'}</p>
          <div class="st-name st-s${leader ? '' : ' is-short'}" style="--i:2"><div class="st-name__in">${strip}</div></div>
          ${c.role ? `<p class="st-role st-s${c.role.length > 22 ? ' is-long' : ''}${leader ? '' : ' is-party'}" style="--i:3">${esc(c.role)}</p>` : ''}
          ${nums ? `<div class="st-nums st-s" style="--i:4">${nums}</div>` : ''}
        </div>
        ${c.bio ? `<div class="st-bio st-s" style="--i:5"><p>${esc(c.bio)}</p></div>` : ''}
        <div class="st-plate st-plate--${c.tag.toLowerCase()} st-s" style="--i:6"><b>${esc(c.tag)}</b></div>
      </div>`;
    }

    function attrPage(c) {
      const rows = ATTRS.map(([k, label], j) => {
        const v = score(c.attrs[k]);
        return `<div class="st-ar st-s" role="listitem" aria-label="${label} ${v} dari 99" style="--i:${j + 3}">`
          + `<span class="st-al">${label}</span><span class="st-trk"><span class="st-fill" style="--v:${v / 99};--k:${j}"></span></span><b class="st-av">${v}</b></div>`;
      }).join('');
      const edu = c.edu.length
        ? c.edu.map((e) => `<li class="st-edu__i"><b>${esc(e.school)}</b><small>${esc(e.major)}</small><em>${esc(e.year)}</em></li>`).join('')
        : '<li class="st-edu__i is-q"><b>??????</b><small>Belum ada data pendidikan</small></li>';
      return `<div class="st-page st-page--atribut${tab === 'atribut' ? ' is-on' : ''}" data-page="atribut" role="tabpanel" aria-label="Atribut ${esc(c.name)}">
        <div class="st-hdgrp">
          <div class="st-hdband"></div>
          <div class="st-hdtxt st-s" style="--i:1"><b>${esc(c.name)}</b><span>${esc(c.role)}</span></div>
          ${c.level != null ? `<div class="st-hdlv st-s" style="--i:2"><small>LV</small><b>${esc(c.level)}</b></div>` : ''}
        </div>
        <section class="st-edu st-s" style="--i:3" aria-label="Pendidikan"><h2>PENDIDIKAN</h2><ul>${edu}</ul></section>
        <div class="st-attr" role="list" aria-label="Atribut">${rows}</div>
      </div>`;
    }

    /* ---------- Kartu ---------- */
    function renderCard(i) {
      cur = i;
      const c = cards[i];
      if (c.kind !== 'leader') tab = 'profil';
      stRoot.dataset.tab = tab;
      topEl.innerHTML = topHtml(i);
      tabsEl.innerHTML = tabsHtml(c);
      bodyEl.innerHTML = profilePage(c, i) + (c.kind === 'leader' ? attrPage(c) : '');
      setPic(c);
      clearTimeout(countTimer);
      countTimer = setTimeout(countUp, 0);
      updateHints();
      liveEl.textContent = `Kartu ${c.name}, ${c.tag}, tab ${tab === 'profil' ? 'Profil' : 'Atribut'}`;
    }

    function sweep(swap) {
      if (ctx.reducedMotion) { swap(); return; }
      sweeping = true;
      const mk = (cls, delay) => {
        const s = document.createElement('i');
        s.className = `st-sw ${cls}`;
        sweepEl.append(s);
        return s.animate(
          [{ transform: 'translateX(-1500px) skewX(-12deg)' }, { transform: 'translateX(2300px) skewX(-12deg)' }],
          { duration: SWEEP_MS, delay, easing: EASE, fill: 'both' },
        ).finished;
      };
      const done = Promise.all([mk('st-sw--w', 0), mk('st-sw--b', 40)]);
      swapTimer = setTimeout(swap, 140);
      done.catch(() => {}).then(() => { sweepEl.replaceChildren(); sweeping = false; });
    }

    function move(dir) {
      if (n < 2 || sweeping) return;
      const next = (cur + dir + n) % n;
      sweep(() => { sel = next; renderCard(next); });
    }

    function setTab(id) {
      if (mode !== 'card') return;
      if (id === 'atribut' && cards[cur].kind !== 'leader') { note('Atribut hanya tersedia untuk LEADER'); return; }
      if (id === tab) return;
      tab = id;
      stRoot.dataset.tab = id;
      root.querySelectorAll('.st-page').forEach((p) => p.classList.toggle('is-on', p.dataset.page === id));
      tabsEl.querySelectorAll('.st-tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === id)));
      if (id === 'profil') countUp();
      liveEl.textContent = `Tab ${id === 'profil' ? 'Profil' : 'Atribut'}`;
    }
    const cycleTab = (dir) => setTab(TABS[(TABS.findIndex((t) => t.id === tab) + dir + TABS.length) % TABS.length].id);

    function note(text) {
      ctx.setGuide(text);
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => ctx.setGuide(QUESTION), NOTE_MS);
    }

    function updateHints() {
      if (mode === 'list') {
        ctx.setHints([{ key: '↵', label: 'Profil', action: 'confirm' }, { key: 'Esc', label: 'Back', action: 'back' }]);
      } else {
        ctx.setHints([
          { key: 'Z/X', label: 'Tab', action: 'tabNext' },
          ...(n > 1 ? [{ key: '◂▸', label: 'Kartu', action: 'right' }] : []),
          { key: 'Esc', label: 'Back', action: 'back' },
        ]);
      }
    }

    /* ---------- Daftar party ---------- */
    const rows = cards.map((c, i) => {
      const r = document.createElement('div');
      r.className = 'st-row';
      r.id = `st-opt-${i}`;
      r.dataset.i = String(i);
      r.style.setProperty('--i', String(Math.min(i, VISIBLE)));
      r.setAttribute('role', 'option');
      r.innerHTML = `<div class="st-in"><span class="st-tag st-tag--${c.tag.toLowerCase()}">${esc(c.tag)}</span>`
        + `<b class="st-rn">${esc(c.name)}</b>`
        + `<small class="st-rs">${c.kind === 'leader' ? (c.level != null ? `Lv ${esc(c.level)}` : '') : esc(c.role)}</small></div>`;
      return r;
    });
    if (hasParty) rowsEl.append(...rows);

    function paintList() {
      top = clamp(top, 0, Math.max(0, n - VISIBLE));
      if (sel < top) top = sel;
      if (sel > top + VISIBLE - 1) top = sel - VISIBLE + 1;
      rows.forEach((r, i) => { r.classList.toggle('is-sel', i === sel); r.setAttribute('aria-selected', String(i === sel)); });
      rowsEl.style.transform = `translateY(${-top * ROW_H}px)`;
      rowsEl.setAttribute('aria-activedescendant', `st-opt-${sel}`);
    }

    function select(i) {
      if (i === sel) return;
      sel = i;
      paintList();
      setPic(cards[sel]);
      liveEl.textContent = `${cards[sel].name}, ${cards[sel].tag}`;
    }

    function openCard(i) {
      mode = 'card';
      stRoot.dataset.mode = 'card';
      tab = 'profil';
      sel = i;
      renderCard(i);
      cardEl.focus({ preventScroll: true });
    }

    function closeCard() {
      mode = 'list';
      stRoot.dataset.mode = 'list';
      sel = cur;
      paintList();
      setPic(cards[sel]);
      updateHints();
      rowsEl.focus({ preventScroll: true });
    }

    /* ---------- Mouse ---------- */
    rowsEl.addEventListener('mousemove', (e) => {
      if (e.clientX === lx && e.clientY === ly) return; // abaikan hover akibat geseran daftar
      lx = e.clientX; ly = e.clientY;
      const r = e.target.closest('.st-row');
      if (r) select(Number(r.dataset.i));
    });
    rowsEl.addEventListener('click', (e) => {
      const r = e.target.closest('.st-row');
      if (r) { select(Number(r.dataset.i)); openCard(sel); }
    });
    cardEl.addEventListener('click', (e) => {
      const t = e.target.closest('[data-act], [data-tab], [data-dot]');
      if (!t) return;
      if (t.dataset.act === 'prev') move(-1);
      else if (t.dataset.act === 'next') move(1);
      else if (t.dataset.tab) setTab(t.dataset.tab);
      else if (t.dataset.dot != null && !sweeping && Number(t.dataset.dot) !== cur) {
        const k = Number(t.dataset.dot);
        sweep(() => { sel = k; renderCard(k); });
      }
    });

    /* ---------- Awal ---------- */
    if (mode === 'list') {
      paintList();
      setPic(cards[0]);
      updateHints();
      requestAnimationFrame(() => requestAnimationFrame(() => listEl.classList.add('is-ready')));
    } else {
      // Tanpa kolaborator: langsung kartu LEADER. Hitung naik menunggu wipe keluar selesai.
      renderCard(0);
      clearTimeout(countTimer);
      countTimer = setTimeout(countUp, 260);
    }

    return {
      focusEl: mode === 'list' ? rowsEl : cardEl,
      onAction(action) {
        if (mode === 'list') {
          switch (action) {
            case 'up':      select((sel - 1 + n) % n); return true;
            case 'down':    select((sel + 1) % n);     return true;
            case 'confirm': openCard(sel);             return true;
            case 'left': case 'right': case 'tabPrev': case 'tabNext': return true;
            default:        return false; // back → router kembali ke menu
          }
        }
        switch (action) {
          case 'left':    move(-1);      return true;
          case 'right':   move(1);       return true;
          case 'tabPrev': cycleTab(-1);  return true;
          case 'tabNext': cycleTab(1);   return true;
          case 'back':
            if (hasParty) { closeCard(); return true; } // Esc → daftar; Esc lagi → menu
            return false;
          default:        return true;
        }
      },
      destroy() {
        cancelAnimationFrame(raf);
        clearTimeout(noteTimer); clearTimeout(swapTimer); clearTimeout(countTimer);
      },
    };
  },
};
