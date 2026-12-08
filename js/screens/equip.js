/* screens/equip.js — Part 5: EQUIP (Stack dan perangkat)
   Kiri: daftar setup. Kanan: 5 slot bertumpuk + panel Effect. Panel perbandingan
   muncul saat berpindah setup (C = pasang/tutup). Referensi video 0:16–0:20 dan 2:28–2:44.
   Semua isi dari ctx.data.setups (5.5). */

const SETUP_VISIBLE = 10; // maks baris setup terlihat
const SETUP_H = 64;       // tinggi baris setup, sama dengan css/screen-equip.css
const COMPARE_MS = 4000;  // panel perbandingan tampil otomatis selama ini
const Q_LIST = 'Setup mana yang ingin kamu lihat?';
const Q_SLOT = 'Slot mana yang ingin kamu lihat?';
const LIST_HINTS_ONE = [
  { key: '↵', label: 'Lihat slot', action: 'confirm' },
  { key: 'Esc', label: 'Back', action: 'back' },
];
const LIST_HINTS = [
  { key: '↵', label: 'Lihat slot', action: 'confirm' },
  { key: 'C', label: 'Bandingkan', action: 'compare' },
  { key: 'Esc', label: 'Back', action: 'back' },
];
const SLOT_HINTS_ONE = [{ key: 'Esc', label: 'Setup', action: 'back' }];
const SLOT_HINTS = [
  { key: 'C', label: 'Bandingkan', action: 'compare' },
  { key: 'Esc', label: 'Setup', action: 'back' },
];

/* Lima slot (5.3). `role` = arti di portofolio, bisa diganti per setup lewat `labels`. */
const SLOTS = [
  { key: 'weapon',    label: 'Weapon',           role: 'Bahasa utama',                 stat: 'Performa' },
  { key: 'armorBody', label: 'Armor (Body)',     role: 'Framework / library utama',    stat: 'Stabilitas' },
  { key: 'armorFoot', label: 'Armor (Footwear)', role: 'Build tool / package manager', stat: 'Kecepatan' },
  { key: 'accessory', label: 'Accessory',        role: 'Plugin / library favorit',     stat: 'Bonus' },
  { key: 'outfit',    label: 'Outfit',           role: 'Editor + tema + OS',           stat: 'Kenyamanan' },
];

const arr = (v) => (Array.isArray(v) ? v : []);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* 040 → nol di depan diredupkan (seperti di game) */
function pad3(v) {
  const s = String(clamp(Math.round(v), 0, 999)).padStart(3, '0');
  const z = s.match(/^0*/)[0].length;
  return `${z ? `<u>${s.slice(0, z)}</u>` : ''}${s.slice(z)}`;
}

/* ---------- Ikon: mask SVG, huruf bila file tidak ada ---------- */
function iconSrc(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  if (/^[a-z0-9-]+$/i.test(s)) return `assets/img/icons/${s.toLowerCase()}.svg`;
  if (/^[\w./-]+\.svg$/i.test(s) && !s.includes('..')) return s;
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
  el.className = 'eq-ic';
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
  id: 'equip',
  label: 'Setup',
  watermark: 'EQUIP',
  guide: Q_LIST,
  hints: LIST_HINTS,

  mount(root, ctx) {
    const esc = ctx.esc;
    const profile = ctx.data.profile || {};

    /* Normalisasi data satu kali */
    const setups = arr(ctx.data.setups).filter((s) => s && s.name).map((s) => {
      const labels = s.labels && typeof s.labels === 'object' ? s.labels : {};
      const slots = SLOTS.map((def) => {
        const raw = (s.slots && s.slots[def.key]) || {};
        const sc = Number(raw.score);
        return {
          ...def,
          role: String(labels[def.key] || def.role),
          name: raw.name ? String(raw.name) : '??????',
          score: Number.isFinite(sc) && sc > 0 ? clamp(Math.round(sc), 1, 999) : 0,
          note: String(raw.note || ''),
          icon: raw.icon,
        };
      });
      const scored = slots.filter((x) => x.score > 0);
      return {
        name: String(s.name),
        icon: s.icon,
        effect: String(s.effect || ''),
        slots,
        avg: scored.length ? Math.round(scored.reduce((a, x) => a + x.score, 0) / scored.length) : 0,
      };
    });
    const empty = setups.length === 0;
    const list = empty ? [{
      name: '??????', icon: '', effect: '', avg: 0,
      slots: SLOTS.map((d) => ({ ...d, name: '??????', score: 0, note: '', icon: '' })),
    }] : setups;
    const n = list.length;

    let si = 0;            // setup terpilih
    let pi = null;         // setup yang dilihat sebelumnya (pembanding)
    let sl = 0;            // slot terpilih
    let mode = 'list';     // 'list' | 'slot'
    let pin = false, flash = false, flashTimer = 0, guideTimer = 0;
    let ctop = 0, lx = -1, ly = -1;
    let slotEls = [];

    root.innerHTML = `
      <div class="watermark" aria-hidden="true">EQUIP</div>
      <div class="eq-me" aria-hidden="true"><img alt="" hidden></div>
      <div class="eq-fshade" aria-hidden="true"></div>
      <section class="el stagger" style="--i:0">
        <div class="el-view"><div class="el-rows" role="listbox" aria-label="Daftar setup" tabindex="0"></div></div>
        <p class="el-legend">SKOR = rata-rata skor slot · C = bandingkan setup</p>
      </section>
      <section class="es stagger" style="--i:1" aria-label="Slot setup">
        <header class="es-head">
          <button type="button" class="es-arr es-arr--l" data-act="prev" tabindex="-1" aria-label="Setup sebelumnya"><i></i><b>L</b></button>
          <div class="es-mid"><h2 class="es-name"></h2><div class="es-dots" aria-hidden="true"></div></div>
          <button type="button" class="es-arr es-arr--r" data-act="next" tabindex="-1" aria-label="Setup berikutnya"><b>R</b><i></i></button>
        </header>
        <div class="es-slots" role="listbox" aria-label="Slot setup" tabindex="-1"></div>
        <div class="ef"><div class="ef-in" aria-live="polite"></div></div>
      </section>
      <aside class="ec" aria-label="Perbandingan setup" aria-hidden="true"><div class="ec-in"></div></aside>
      <p class="sr-only" aria-live="polite"></p>`;

    const q = (s) => root.querySelector(s);
    const listEl = q('.el-rows'), esEl = q('.es'), slotsEl = q('.es-slots');
    const nameEl = q('.es-name'), dotsEl = q('.es-dots'), efIn = q('.ef-in');
    const cmpEl = q('.ec'), cmpIn = q('.ec-in'), liveEl = q('.sr-only');

    /* Ilustrasi diri (profile.photoEquip → photoSkill → photo), tampil bila file ada */
    const me = q('.eq-me img');
    me.addEventListener('load', () => { me.hidden = false; });
    const meSrc = profile.photoEquip || profile.photoSkill || profile.photo;
    if (meSrc) me.src = meSrc;

    /* ---------- Daftar setup (kiri) ---------- */
    const listRows = list.map((s, i) => {
      const r = document.createElement('div');
      r.className = 'el-row';
      r.id = `el-opt-${i}`;
      r.dataset.i = String(i);
      r.setAttribute('role', 'option');
      r.setAttribute('aria-label', `${s.name}${s.avg ? `, skor rata-rata ${s.avg}` : ''}`);
      r.innerHTML = `<span class="el-in"><span class="el-ico"></span>
        <b class="el-nm">${esc(s.name)}</b>
        <span class="el-sc${s.avg ? '' : ' is-zero'}"><small>SKOR</small>${s.avg ? esc(s.avg) : '—'}</span></span>`;
      r.querySelector('.el-ico').replaceWith(iconEl([s.icon], s.name));
      listEl.appendChild(r);
      return r;
    });
    function paintList() {
      if (si < ctop) ctop = si; else if (si > ctop + SETUP_VISIBLE - 1) ctop = si - SETUP_VISIBLE + 1;
      listEl.style.transform = `translateY(${-ctop * SETUP_H}px)`;
      listRows.forEach((r, i) => {
        r.classList.toggle('is-sel', i === si && mode === 'list');
        r.classList.toggle('is-cur', i === si && mode === 'slot');
        r.setAttribute('aria-selected', String(i === si));
      });
      listEl.setAttribute('aria-activedescendant', listRows[si].id);
    }

    /* ---------- Header setup ---------- */
    function paintHead() {
      nameEl.textContent = list[si].name;
      dotsEl.innerHTML = n <= 8
        ? list.map((_, i) => `<i class="${i === si ? 'on' : ''}"></i>`).join('')
        : `<span>${si + 1} / ${n}</span>`;
    }

    /* ---------- Lima slot (kanan) ---------- */
    function renderSlots() {
      const s = list[si];
      slotsEl.innerHTML = '';
      slotEls = s.slots.map((d, k) => {
        const el = document.createElement('div');
        el.className = 'esl';
        el.id = `es-opt-${k}`;
        el.dataset.i = String(k);
        el.style.setProperty('--i', String(k));
        el.setAttribute('role', 'option');
        el.setAttribute('aria-label', `${d.label}, ${d.role}: ${d.name}${d.score ? `, ${d.stat} ${d.score}` : ''}`);
        el.innerHTML = `<span class="esl-lbl"><b>${esc(d.label)}</b><span>${esc(d.role)}</span></span>
          <span class="esl-row"><span class="esl-in"><span class="esl-ico"></span>
            <span class="esl-name">${esc(d.name)}</span>
            ${d.score ? `<span class="esl-sc"><small>${esc(d.stat)}</small><em class="esl-dl"></em><strong>${pad3(d.score)}</strong></span>` : ''}
          </span></span>`;
        el.querySelector('.esl-ico').replaceWith(iconEl([d.icon], d.name));
        slotsEl.appendChild(el);
        return el;
      });
    }
    function paintSlots() {
      slotEls.forEach((el, k) => {
        el.classList.toggle('is-sel', mode === 'slot' && k === sl);
        el.setAttribute('aria-selected', String(mode === 'slot' && k === sl));
        // penanda naik/turun/sama terhadap setup pembanding
        const dl = el.querySelector('.esl-dl');
        if (!dl) return;
        const a = pi !== null ? list[pi].slots[k].score : 0;
        const b = list[si].slots[k].score;
        let txt = '', cls = '';
        if (a > 0 && b > 0) { txt = b > a ? '▲' : b < a ? '▼' : '•'; cls = b > a ? 'up' : b < a ? 'down' : 'same'; }
        dl.textContent = txt;
        dl.className = `esl-dl ${cls}`;
      });
      if (mode === 'slot') slotsEl.setAttribute('aria-activedescendant', slotEls[sl].id);
    }

    /* ---------- Panel Effect ---------- */
    function paintEffect() {
      const s = list[si];
      const slot = mode === 'slot' ? s.slots[sl] : null;
      const useNote = !!(slot && slot.note);
      const pill = useNote ? 'Slot' : 'Effect';
      const title = useNote ? slot.name : `+${s.name}`;
      const text = useNote ? slot.note : (s.effect || 'Belum ada keterangan.');
      efIn.innerHTML = `<p class="ef-top"><span class="ef-pill">${esc(pill)}</span><b>${esc(title)}</b></p>
        <p class="ef-txt"><span class="ii-pill">Info</span><span>${esc(text)}</span></p>`;
    }

    /* ---------- Panel perbandingan ---------- */
    function paintCompare() {
      if (pi === null || !list[pi]) { cmpIn.innerHTML = ''; return; }
      const a = list[pi], b = list[si];
      const fmt = (v) => (v > 0 ? pad3(v) : '—');
      const delta = (x, y) => {
        if (!(x > 0 && y > 0)) return { cls: 'nil', txt: '—' };
        const d = y - x;
        return d > 0 ? { cls: 'up', txt: `▲ +${d}` } : d < 0 ? { cls: 'down', txt: `▼ ${d}` } : { cls: 'same', txt: '• 0' };
      };
      const rows = SLOTS.map((def, k) => ({ def, a: a.slots[k], b: b.slots[k] }))
        .filter((r) => r.a.score > 0 || r.b.score > 0);
      const body = rows.map((r) => {
        const d = delta(r.a.score, r.b.score);
        return `<div class="ec-r"><div class="ec-l"><b>${esc(r.def.stat)}</b>
          <span>${fmt(r.a.score)} ▸ ${fmt(r.b.score)}</span><em class="${d.cls}">${d.txt}</em></div>
          <p>${esc(r.a.name)} ▸ ${esc(r.b.name)}</p></div>`;
      }).join('');
      const t = delta(a.avg, b.avg);
      cmpIn.innerHTML = `<h3>Dibanding</h3>
        <p class="ec-names"><span>${esc(a.name)}</span><i>▸</i><b>${esc(b.name)}</b></p>
        ${body || '<p class="ec-none">Belum ada skor untuk dibandingkan.</p>'}
        <div class="ec-r ec-total"><div class="ec-l"><b>Rata-rata</b><span>${fmt(a.avg)} ▸ ${fmt(b.avg)}</span><em class="${t.cls}">${t.txt}</em></div></div>`;
    }
    function applyCompare() {
      const on = n > 1 && pi !== null && (pin || flash);
      cmpEl.classList.toggle('is-on', on);
      cmpEl.setAttribute('aria-hidden', String(!on));
      esEl.classList.toggle('is-cmp', on);
    }
    function flashCompare() {
      flash = true;
      clearTimeout(flashTimer);
      flashTimer = setTimeout(() => { flash = false; applyCompare(); }, COMPARE_MS);
      paintCompare();
      applyCompare();
    }
    function toggleCompare() {
      if (n < 2) { flashGuide('Hanya ada satu setup'); return; }
      if (pi === null) pi = (si - 1 + n) % n; // belum pernah pindah: bandingkan dengan setup di atasnya
      pin = !pin;
      flash = false;
      clearTimeout(flashTimer);
      paintCompare();
      paintSlots();
      applyCompare();
      flashGuide(pin ? 'Perbandingan dipasang' : 'Perbandingan ditutup');
    }

    /* ---------- Aksi ---------- */
    function flashGuide(text) {
      ctx.setGuide(text);
      clearTimeout(guideTimer);
      guideTimer = setTimeout(() => ctx.setGuide(mode === 'list' ? Q_LIST : Q_SLOT), 1500);
    }
    function hintsFor() {
      if (mode === 'list') return n > 1 ? LIST_HINTS : LIST_HINTS_ONE;
      return n > 1 ? SLOT_HINTS : SLOT_HINTS_ONE;
    }
    function switchSetup(i) {
      i = (i + n) % n;
      if (i === si) return;
      pi = si;
      si = i;
      renderSlots();
      paintSlots();
      paintHead();
      paintEffect();
      paintList();
      liveEl.textContent = `Setup ${list[si].name}`;
      flashCompare();
    }
    function enterSlots() {
      mode = 'slot';
      paintList();
      paintSlots();
      paintEffect();
      ctx.setHints(hintsFor());
      ctx.setGuide(Q_SLOT);
      slotsEl.focus({ preventScroll: true });
    }
    function leaveSlots() {
      mode = 'list';
      paintList();
      paintSlots();
      paintEffect();
      ctx.setHints(hintsFor());
      ctx.setGuide(Q_LIST);
      listEl.focus({ preventScroll: true });
    }
    function selectSlot(k) {
      if (k === sl) return;
      sl = k;
      paintSlots();
      paintEffect();
    }

    /* ---------- Mouse ---------- */
    const moved = (e) => { if (e.clientX === lx && e.clientY === ly) return false; lx = e.clientX; ly = e.clientY; return true; };
    listEl.addEventListener('mousemove', (e) => {
      const r = e.target.closest('.el-row');
      if (r && mode === 'list' && moved(e)) switchSetup(Number(r.dataset.i));
    });
    listEl.addEventListener('click', (e) => {
      const r = e.target.closest('.el-row');
      if (!r) return;
      switchSetup(Number(r.dataset.i));
      if (mode !== 'slot') enterSlots();
    });
    slotsEl.addEventListener('mousemove', (e) => {
      const r = e.target.closest('.esl');
      if (!r || !moved(e)) return;
      if (mode !== 'slot') enterSlots();
      selectSlot(Number(r.dataset.i));
    });
    slotsEl.addEventListener('click', (e) => {
      const r = e.target.closest('.esl');
      if (!r) return;
      if (mode !== 'slot') enterSlots();
      selectSlot(Number(r.dataset.i));
    });
    q('.es-head').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (b) switchSetup(si + (b.dataset.act === 'prev' ? -1 : 1));
    });

    renderSlots();
    paintHead();
    paintList();
    paintSlots();
    paintEffect();
    ctx.setHints(hintsFor());
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-ready')));

    return {
      focusEl: listEl,
      onAction(action, d) {
        switch (action) {
          case 'left':  switchSetup(si - 1); return true;
          case 'right': switchSetup(si + 1); return true;
          case 'tabPrev': case 'tabNext': return true;
          case 'compare': toggleCompare(); return true;
          case 'key': if (d?.key === 'c') toggleCompare(); return true;
          case 'up':
            if (mode === 'list') switchSetup(si - 1); else selectSlot((sl - 1 + SLOTS.length) % SLOTS.length);
            return true;
          case 'down':
            if (mode === 'list') switchSetup(si + 1); else selectSlot((sl + 1) % SLOTS.length);
            return true;
          case 'confirm':
            if (mode === 'list') enterSlots();
            return true;
          case 'back':
            if (mode === 'slot') { leaveSlots(); return true; }
            return false; // dari daftar setup → router kembali ke menu
          default: return false;
        }
      },
      destroy() { clearTimeout(flashTimer); clearTimeout(guideTimer); },
    };
  },
};
