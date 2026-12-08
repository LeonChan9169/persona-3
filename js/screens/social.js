/* screens/social.js — Part 3: SOCIAL LINK (sosial media & kontak)
   Daftar platform (kiri) → Enter membuka kartu detail. Referensi video 1:24–1:44.
   Semua data dari ctx.data.social (3.5). Tidak ada email/nomor telepon di kode. */

const ROW_H = 92;       // tinggi baris daftar, sama dengan css/screen-social.css
const VISIBLE = 8;      // maks baris daftar terlihat
const STARS = 10;       // jumlah bintang = rank maksimum (3.2)
const MAX_LIST = 4;     // maks link terkait di panel LIST
const FLASH_MS = 1500;  // umpan balik "Tersalin!" (3.4)
const EASE = 'cubic-bezier(.2,.8,.2,1)';
const QUESTION = 'Mau terhubung lewat mana?';
const LIST_HINTS = [
  { key: '↵', label: 'Detail', action: 'confirm' },
  { key: 'Esc', label: 'Back', action: 'back' },
];

const arr = (v) => (Array.isArray(v) ? v : []);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rankOf = (p) => clamp(Math.round(Number(p.rank) || 0), 0, STARS);

function roman(num) {
  let n = num, out = '';
  for (const [r, v] of [['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]]) {
    while (n >= v) { out += r; n -= v; }
  }
  return out;
}

/* Hanya http(s), mailto, tel. Placeholder ber-kurung siku dianggap belum diisi. */
function safeUrl(u) {
  const s = String(u || '').trim();
  if (!/^(https?:\/\/|mailto:|tel:)/i.test(s) || /[[\]]/.test(s)) return '';
  return s;
}
function hostOf(u) {
  try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; }
}
function openUrl(u) {
  const href = safeUrl(u);
  if (!href) return false;
  const a = document.createElement('a');
  a.href = href;
  if (/^https?:/i.test(href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* coba cadangan */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}
const safeAsset = (a) => {
  const s = String(a || '').trim();
  return /^[\w./-]+$/.test(s) && !s.includes('..') ? s : '';
};
const target = (p) => p.copy || (safeUrl(p.url) ? hostOf(p.url) : '') || 'Link belum diisi';
const rankNote = (p) => {
  if (p.rankNote) return p.rankNote;
  const r = rankOf(p);
  return r >= STARS ? 'Prioritas utama untuk dihubungi' : r >= 7 ? 'Sangat aktif' : r >= 4 ? 'Cukup aktif' : r >= 1 ? 'Jarang aktif' : '';
};

export default {
  id: 'social',
  label: 'Kontak',
  watermark: 'SOCIAL LINK',
  guide: QUESTION,
  hints: LIST_HINTS,

  mount(root, ctx) {
    const esc = ctx.esc;
    const raw = arr(ctx.data.social);
    const empty = raw.length === 0;
    const items = empty ? [{ platform: '??????', handle: '', rank: 0, desc: '', url: '', avatar: '', list: [], copy: null }] : raw;
    const n = items.length;
    let sel = 0, top = 0, fi = 0, mode = 'list', lx = -1, ly = -1, guideTimer = 0, copyTimer = 0;
    let curAv = null, curLinks = [];

    root.innerHTML = `
      <div class="watermark" aria-hidden="true">SOCIAL LINK</div>
      <section class="sl">
        <div class="sl-view"><div class="sl-rows" role="listbox" aria-label="Daftar platform" tabindex="0"></div></div>
      </section>
      <div class="sa" aria-hidden="true"><div class="sa-frame"></div></div>
      <div class="sn" aria-hidden="true"><span><b></b></span></div>
      <section class="sd" aria-label="Detail kontak" tabindex="-1" hidden></section>
      <p class="sr-only" role="status" aria-live="polite"></p>`;

    const q = (s) => root.querySelector(s);
    const listSec = q('.sl'), rowsEl = q('.sl-rows'), frame = q('.sa-frame');
    const nameEl = q('.sn b'), detailEl = q('.sd'), liveEl = q('.sr-only');

    /* ---------- Avatar besar (crossfade + geser 24px, 200ms) ---------- */
    function setPic(p, dir = 1) {
      const el = document.createElement('div');
      el.className = 'sa-pic';
      const a = safeAsset(p.avatar);
      if (a) {
        el.style.cssText = `-webkit-mask-image:url(${a});mask-image:url(${a})`;
      } else {
        el.classList.add('is-ph');
        el.textContent = (p.platform || '?').trim().charAt(0).toUpperCase();
      }
      frame.appendChild(el);
      const old = curAv;
      curAv = el;
      nameEl.textContent = p.handle || p.platform;
      if (old && !ctx.reducedMotion) {
        el.animate([{ opacity: 0, transform: `translateX(${24 * dir}px)` }, { opacity: 1, transform: 'none' }], { duration: 200, easing: EASE });
        old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: EASE, fill: 'forwards' }).finished.then(() => old.remove(), () => old.remove());
      } else if (old) {
        old.remove();
      }
    }

    /* ---------- Daftar ---------- */
    const rows = items.map((p, i) => {
      const r = document.createElement('div');
      const rank = rankOf(p);
      r.className = 'sl-row';
      r.id = `sl-opt-${i}`;
      r.dataset.i = String(i);
      r.style.setProperty('--i', String(Math.min(i, VISIBLE)));
      r.setAttribute('role', 'option');
      r.setAttribute('aria-label', empty ? 'Belum ada kontak' : `${p.platform}, ${p.handle}, rank ${rank}${rank >= STARS ? ', maksimum' : ''}`);
      r.innerHTML = `<span class="sl-in"><span class="sl-no">${empty ? '?' : roman(i + 1)}</span>
        <span class="sl-nm"><b>${esc(p.platform)}</b><small>${esc(p.handle)}</small></span>
        <span class="sl-rk"><small>RANK</small><strong>${empty ? '?' : rank}</strong>${rank >= STARS ? '<em>MAX</em>' : ''}</span></span>`;
      rowsEl.appendChild(r);
      return r;
    });

    function paintList() {
      if (sel < top) top = sel; else if (sel > top + VISIBLE - 1) top = sel - VISIBLE + 1;
      rowsEl.style.transform = `translateY(${-top * ROW_H}px)`;
      rows.forEach((r, i) => {
        r.classList.toggle('is-sel', i === sel);
        r.setAttribute('aria-selected', String(i === sel));
      });
      rowsEl.setAttribute('aria-activedescendant', rows[sel].id);
    }
    function select(i) {
      if (i === sel) return;
      const dir = i > sel ? 1 : -1;
      sel = i;
      paintList();
      setPic(items[sel], dir);
    }

    /* ---------- Umpan balik singkat di footer + pembaca layar ---------- */
    function currentGuide() { return mode === 'list' ? QUESTION : `Terhubung lewat ${items[sel].platform}`; }
    function flashGuide(text) {
      ctx.setGuide(text);
      liveEl.textContent = text;
      clearTimeout(guideTimer);
      guideTimer = setTimeout(() => ctx.setGuide(currentGuide()), FLASH_MS);
    }

    /* ---------- Detail ---------- */
    function detailHints(p) {
      return [
        { key: '↵', label: 'Buka', action: 'confirm' },
        ...(p.copy ? [{ key: 'C', label: 'Salin', action: 'copy' }] : []),
        { key: 'Esc', label: 'Back', action: 'back' },
      ];
    }
    function paintFocus() {
      detailEl.querySelectorAll('[data-f]').forEach((el) => el.classList.toggle('is-focus', Number(el.dataset.f) === fi));
    }
    function renderDetail() {
      const p = items[sel];
      const rank = rankOf(p);
      curLinks = arr(p.list).slice(0, MAX_LIST).map((l) => ({ label: String(l?.label || ''), url: String(l?.url || '') }));
      clearTimeout(copyTimer);

      const dots = items.map((_, i) => `<i class="${i === sel ? 'on' : ''}" data-i="${i}"></i>`).join('');
      const stars = Array.from({ length: STARS }, (_, k) => `<i class="${k < rank ? 'on' : ''}" style="--k:${k}"></i>`).join('');
      const linkRows = curLinks.map((l, k) => `
        <div class="sd-li" role="button" tabindex="-1" data-f="${k + 1}">
          <span>◆ ${esc(l.label || hostOf(l.url) || 'Link')}</span><small>${esc(hostOf(l.url))}</small></div>`).join('');
      const note = rankNote(p);
      const tgt = target(p);
      const info = p.short || (tgt !== p.handle ? tgt : ''); // jangan ulang handle yang sudah ada di name plate

      detailEl.innerHTML = `
        <div class="sd-top"><div class="sd-top__in">
          <span class="sd-arr" role="button" tabindex="-1" data-d="-1" aria-label="Platform sebelumnya">◂ <small>L</small></span>
          <h2 class="sd-ttl">SOCIAL LINK</h2>
          <div class="sd-dots" aria-hidden="true">${dots}</div>
          <span class="sd-arr" role="button" tabindex="-1" data-d="1" aria-label="Platform berikutnya"><small>R</small> ▸</span>
        </div></div>
        <div class="sd-strip stagger" style="--i:1"><div class="sd-strip__in">
          <div class="sd-id"><span class="sd-no">${roman(sel + 1)}</span>
            <div><small>PLATFORM</small><h2 class="sd-name${p.platform.length > 9 ? ' is-long' : ''}">${esc(p.platform)}</h2></div></div>
          <div class="sd-rank"><div><small>RANK</small><strong>${rank}</strong></div>${rank >= STARS ? '<em>MAX</em>' : ''}</div>
          <div class="sd-stars" role="img" aria-label="Rank ${rank} dari ${STARS}">${stars}</div>
        </div></div>
        <p class="sd-desc stagger" style="--i:2">${esc(p.desc)}</p>
        <div class="sd-act stagger" style="--i:3">
          <span class="sd-btn${safeUrl(p.url) ? '' : ' is-dim'}" role="button" tabindex="-1" data-f="0"><kbd>↵</kbd><span>Buka</span></span>
          ${p.copy ? '<span class="sd-btn sd-copy" role="button" tabindex="-1"><kbd>C</kbd><span class="sd-lbl">Salin</span></span>' : ''}
        </div>
        ${curLinks.length ? `<div class="sd-list stagger" style="--i:4"><div class="sd-list__in"><h3>LIST</h3>${linkRows}</div></div>` : ''}
        <div class="sd-info stagger" style="--i:3"><div class="sd-info__in">
          <h3>Info</h3>${info ? `<p class="sd-a">${esc(info)}</p>` : ''}${note ? `<p class="sd-b">${esc(note)}</p>` : ''}
        </div></div>`;
      paintFocus();
      ctx.setHints(detailHints(p));
      ctx.setGuide(currentGuide());
      liveEl.textContent = `${p.platform}, ${p.handle}, rank ${rank} dari ${STARS}`;
    }

    function openDetail() {
      if (empty) { flashGuide('Belum ada kontak'); return; }
      mode = 'detail';
      fi = 0;
      listSec.hidden = true;
      detailEl.hidden = false;
      renderDetail();
      detailEl.focus({ preventScroll: true });
    }
    function closeDetail() {
      mode = 'list';
      clearTimeout(copyTimer);
      detailEl.hidden = true;
      listSec.hidden = false;
      paintList();
      ctx.setHints(LIST_HINTS);
      ctx.setGuide(QUESTION);
      rowsEl.focus({ preventScroll: true });
    }
    function goTo(i) {
      if (i === sel) return;
      const dir = i > sel ? 1 : -1;
      sel = i;
      fi = 0;
      setPic(items[sel], dir);
      renderDetail();
    }
    const move = (d) => goTo((sel + d + n) % n);

    function openFocus() {
      const url = fi === 0 ? items[sel].url : curLinks[fi - 1]?.url;
      if (!openUrl(url)) flashGuide('Link belum tersedia');
    }
    async function copyMain() {
      const p = items[sel];
      if (!p.copy) return;
      const ok = await copyText(String(p.copy));
      flashGuide(ok ? 'Tersalin!' : 'Gagal menyalin, salin manual');
      const lbl = detailEl.querySelector('.sd-lbl');
      if (!lbl) return;
      lbl.textContent = ok ? 'Tersalin!' : 'Gagal';
      lbl.parentElement.classList.toggle('is-done', ok);
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        const l = detailEl.querySelector('.sd-lbl');
        if (l) { l.textContent = 'Salin'; l.parentElement.classList.remove('is-done'); }
      }, FLASH_MS);
    }

    /* ---------- Mouse ---------- */
    const moved = (e) => { if (e.clientX === lx && e.clientY === ly) return false; lx = e.clientX; ly = e.clientY; return true; };
    rowsEl.addEventListener('mousemove', (e) => {
      const r = e.target.closest('.sl-row');
      if (r && mode === 'list' && moved(e)) select(Number(r.dataset.i));
    });
    rowsEl.addEventListener('click', (e) => {
      const r = e.target.closest('.sl-row');
      if (!r) return;
      select(Number(r.dataset.i));
      openDetail();
    });
    detailEl.addEventListener('mousemove', (e) => {
      const f = e.target.closest('[data-f]');
      if (f && moved(e) && Number(f.dataset.f) !== fi) { fi = Number(f.dataset.f); paintFocus(); }
    });
    detailEl.addEventListener('click', (e) => {
      const t = e.target;
      const a = t.closest('[data-d]');
      if (a) { move(Number(a.dataset.d)); return; }
      const dot = t.closest('[data-i]');
      if (dot) { goTo(Number(dot.dataset.i)); return; }
      if (t.closest('.sd-copy')) { copyMain(); return; }
      const f = t.closest('[data-f]');
      if (f) { fi = Number(f.dataset.f); paintFocus(); openFocus(); }
    });

    setPic(items[0], 1);
    paintList();
    requestAnimationFrame(() => requestAnimationFrame(() => listSec.classList.add('is-ready')));

    return {
      focusEl: rowsEl,
      onAction(action, d) {
        if (mode === 'list') {
          switch (action) {
            case 'up':      select((sel - 1 + n) % n); return true;
            case 'down':    select((sel + 1) % n);     return true;
            case 'confirm': openDetail();              return true;
            case 'left': case 'right': return true;
            default:        return false; // back → router kembali ke menu
          }
        }
        const cnt = 1 + curLinks.length;
        switch (action) {
          case 'up':   fi = (fi - 1 + cnt) % cnt; paintFocus(); return true;
          case 'down': fi = (fi + 1) % cnt;       paintFocus(); return true;
          case 'left': case 'tabPrev':  move(-1); return true;
          case 'right': case 'tabNext': move(1);  return true;
          case 'confirm': openFocus();            return true;
          case 'copy':    copyMain();             return true;
          case 'key':     if (d?.key === 'c') copyMain(); return true;
          case 'back':    closeDetail();          return true; // Esc → daftar; Esc lagi → menu
          default:        return true;
        }
      },
      destroy() { clearTimeout(guideTimer); clearTimeout(copyTimer); },
    };
  },
};
