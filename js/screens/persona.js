/* screens/persona.js — Part 1: PERSONA (Karya)
   Daftar karya (kiri) + gambar (kanan). Enter membuka detail. Data: ctx.data.projects (1.6). */

const ROW_H = 56;
const VISIBLE = 10;
const EASE = 'cubic-bezier(.2,.8,.2,1)';
const QUESTION = 'Karya mana yang ingin kamu lihat?';
const LIST_HINTS = [
  { key: '↵', label: 'Detail', action: 'confirm' },
  { key: 'Esc', label: 'Back', action: 'back' },
];
const DETAIL_HINTS = [
  { key: '↵', label: 'Live', action: 'confirm' },
  { key: 'G', label: 'Source', action: 'source' },
  { key: 'Esc', label: 'Back', action: 'back' },
];
const STATS = [['design', 'Desain'], ['code', 'Kode'], ['perf', 'Performa'], ['a11y', 'Aksesibilitas'], ['creative', 'Kreativitas']];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cat = (p) => String(p.category || '').slice(0, 7); // kolom arcana: maks 7 huruf

export default {
  id: 'persona',
  label: 'Karya',
  watermark: 'PERSONA',
  guide: QUESTION,
  hints: LIST_HINTS,

  mount(root, ctx) {
    const esc = ctx.esc;
    const projects = Array.isArray(ctx.data.projects) ? ctx.data.projects : [];
    const empty = projects.length === 0;
    const items = empty ? [{ title: '??????', category: '???', level: '?' }] : projects;
    const n = items.length;
    let sel = 0, top = 0, mode = 'list', moving = false, lx = -1, ly = -1, guideTimer = 0, curPic = null;

    root.innerHTML = `
      <div class="watermark" aria-hidden="true">PERSONA</div>
      <section class="pl stagger" style="--i:0">
        <div class="pl-view">
          <div class="pl-rows" role="listbox" aria-label="Daftar karya" tabindex="0"><div class="pl-strip" aria-hidden="true"></div></div>
        </div>
        <div class="pl-bar" aria-hidden="true"><i></i></div>
      </section>
      <div class="pl-img" aria-hidden="true"></div>
      <section class="pd" aria-label="Detail karya" hidden></section>
      <div class="pd-flash" aria-hidden="true" hidden></div>`;

    const q = (s) => root.querySelector(s);
    const listEl = q('.pl'), rowsEl = q('.pl-rows'), strip = q('.pl-strip');
    const bar = q('.pl-bar'), thumb = q('.pl-bar i');
    const picEl = q('.pl-img'), detailEl = q('.pd'), flash = q('.pd-flash');

    const rows = items.map((p, i) => {
      const r = document.createElement('div');
      r.className = 'pl-row';
      r.id = `pl-opt-${i}`;
      r.dataset.i = String(i);
      r.setAttribute('role', 'option');
      r.innerHTML = `<span class="pl-in"><span class="pl-c">${esc(cat(p))}</span><span class="pl-lv">Lv${esc(p.level)}</span><span class="pl-t">· ${esc(p.title)}</span></span>`;
      rowsEl.appendChild(r);
      return r;
    });

    /* ---------- Gambar (screenshot / placeholder) ---------- */
    const placeholder = (p) => `<div class="pl-ph"><span>${esc(empty ? '?' : p.title)}</span></div>`;
    function makePic(p) {
      const d = document.createElement('div');
      d.className = 'pl-pic';
      if (empty || !p.cover) { d.innerHTML = placeholder(p); return d; }
      const img = new Image();
      img.alt = ''; img.draggable = false;
      img.addEventListener('error', () => { d.innerHTML = placeholder(p); });
      img.src = p.cover;
      d.appendChild(img);
      return d;
    }
    function setPic(animated = true) {
      const next = makePic(items[sel]);
      picEl.appendChild(next);
      const old = curPic;
      if (animated && !ctx.reducedMotion) {
        next.animate([{ opacity: 0, translate: '24px 0' }, { opacity: 1, translate: '0 0' }], { duration: 200, easing: EASE });
        if (old) {
          old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished
            .then(() => old.remove()).catch(() => old.remove());
        }
      } else if (old) old.remove();
      curPic = next;
    }

    /* ---------- Daftar ---------- */
    function paint() {
      if (sel < top) top = sel; else if (sel > top + VISIBLE - 1) top = sel - VISIBLE + 1;
      rowsEl.style.transform = `translateY(${-top * ROW_H}px)`;
      strip.style.transform = `translate(40px, ${sel * ROW_H}px)`; // strip meluncur (transition 180ms)
      rows.forEach((r, i) => {
        r.classList.toggle('is-sel', i === sel);
        r.setAttribute('aria-selected', String(i === sel));
      });
      rowsEl.setAttribute('aria-activedescendant', rows[sel].id);
      if (n > VISIBLE) {
        const h = VISIBLE * ROW_H;
        thumb.style.height = `${(h * VISIBLE) / n}px`;
        thumb.style.transform = `translateY(${(h * top) / n}px)`;
      } else bar.hidden = true;
    }
    function select(i) {
      if (i === sel) return;
      sel = i;
      paint();
      setPic();
    }

    /* ---------- Detail ---------- */
    function detailHTML(p, i) {
      const f = Array.isArray(p.features) ? p.features : [];
      const t = Array.isArray(p.tech) ? p.tech : [];
      const s = p.stats || {};
      const dots = items.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
      const bars = STATS.map(([k, label], x) => {
        const v = clamp(Number(s[k]) || 0, 0, 100);
        return `<div class="pd-st" style="--i:${x};--v:${v / 100}"><span>${label}</span><div class="pd-bar"><i></i></div><b>${v}</b></div>`;
      }).join('');
      return `
        <div class="pd-top"><div class="pd-top__in">
          <button class="pd-arr" data-a="-1" tabindex="-1" aria-label="Karya sebelumnya">◂ L</button>
          <span class="pd-dots" aria-hidden="true">${dots}</span>
          <button class="pd-arr" data-a="1" tabindex="-1" aria-label="Karya berikutnya">R ▸</button>
        </div></div>
        <div class="pd-no" aria-hidden="true">${String(i + 1).padStart(2, '0')}</div>
        <div class="pd-info">
          <span class="pd-cat">${esc(cat(p))}</span>
          <h2 class="pd-title">${esc(p.title)}</h2>
          <p class="pd-meta"><b>Lv ${esc(p.level)}</b><span>${esc(p.year)}</span></p>
          <p class="pd-sum">${esc(p.summary)}</p>
        </div>
        <div class="pd-atk"><div><small>Fitur</small><strong>${f.length}</strong></div><div><small>Teknologi</small><strong>${t.length}</strong></div></div>
        <div class="pd-tech">${t.map((x) => `<span>${esc(x)}</span>`).join('')}</div>
        <div class="pd-feat"><div class="pd-feat__in">
          <h3>Fitur</h3><ul>${f.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
          <p class="pd-next"><b>NEXT</b> ${esc(p.next)}</p>
        </div></div>
        <div class="pd-stats"><div class="pd-stats__in">${bars}</div></div>
        <div class="pd-img"></div>`;
    }
    function renderDetail() {
      detailEl.innerHTML = detailHTML(items[sel], sel);
      detailEl.querySelector('.pd-img').appendChild(makePic(items[sel]));
    }
    function openDetail() {
      if (empty) return;
      mode = 'detail';
      listEl.hidden = true; picEl.hidden = true; detailEl.hidden = false;
      renderDetail();
      ctx.setHints(DETAIL_HINTS);
      ctx.setGuide('Detail karya');
    }
    function closeDetail() {
      mode = 'list';
      detailEl.hidden = true; detailEl.innerHTML = '';
      listEl.hidden = false; picEl.hidden = false;
      paint(); setPic(false);
      ctx.setHints(LIST_HINTS);
      ctx.setGuide(QUESTION);
    }
    async function move(dir) { // wipe pendek lalu ganti proyek
      if (moving || n < 2) return;
      moving = true;
      const run = (kf) => (ctx.reducedMotion ? Promise.resolve()
        : flash.animate(kf, { duration: 130, easing: EASE, fill: 'forwards' }).finished.catch(() => {}));
      flash.hidden = false;
      await run([{ transform: 'translateX(-110%) skewX(-12deg)' }, { transform: 'translateX(0) skewX(-12deg)' }]);
      sel = (sel + dir + n) % n;
      renderDetail();
      await run([{ transform: 'translateX(0) skewX(-12deg)' }, { transform: 'translateX(110%) skewX(-12deg)' }]);
      flash.getAnimations().forEach((a) => a.cancel());
      flash.hidden = true;
      moving = false;
    }
    function openLink(kind) {
      const u = items[sel].links?.[kind];
      if (u && /^https?:\/\//i.test(u)) { window.open(u, '_blank', 'noopener,noreferrer'); return; }
      ctx.setGuide('Link belum tersedia');
      clearTimeout(guideTimer);
      guideTimer = setTimeout(() => ctx.setGuide(mode === 'list' ? QUESTION : 'Detail karya'), 1800);
    }

    /* ---------- Mouse ---------- */
    rowsEl.addEventListener('mousemove', (e) => {
      if (e.clientX === lx && e.clientY === ly) return;
      lx = e.clientX; ly = e.clientY;
      const r = e.target.closest('.pl-row');
      if (r) select(Number(r.dataset.i));
    });
    rowsEl.addEventListener('click', (e) => {
      const r = e.target.closest('.pl-row');
      if (!r) return;
      select(Number(r.dataset.i));
      openDetail();
    });
    detailEl.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]');
      if (a) move(Number(a.dataset.a));
    });

    paint();
    setPic(false);
    requestAnimationFrame(() => requestAnimationFrame(() => listEl.classList.add('is-ready')));

    return {
      focusEl: rowsEl,
      onAction(action, d) {
        if (mode === 'list') {
          switch (action) {
            case 'up':      select((sel - 1 + n) % n); return true;
            case 'down':    select((sel + 1) % n);     return true;
            case 'confirm': openDetail();              return true;
            default:        return false; // back → router kembali ke menu
          }
        }
        switch (action) {
          case 'left': case 'tabPrev':  move(-1); return true;
          case 'right': case 'tabNext': move(1);  return true;
          case 'confirm': openLink('live');       return true;
          case 'source':  openLink('repo');       return true;
          case 'key':     if (d?.key === 'g') openLink('repo'); return true;
          case 'back':    closeDetail();          return true;
          default:        return true;
        }
      },
      destroy() { clearTimeout(guideTimer); },
    };
  },
};
