/* screens/skill.js — Part 2: SKILL (Skill coding)
   Kiri: kategori skill. Kanan: daftar skill (meluncur dari kanan) + kotak Info.
   Referensi video 0:04 dan 0:08–0:12. Semua angka dari ctx.data.skills (2.5). */

const VISIBLE = 8;   // maks baris skill terlihat (2.3)
const ROW_H = 60;    // tinggi baris skill, sama dengan css/screen-skill.css
const SEGMENTS = 10; // segmen level miring (skala level skill 0–10)
const MAX_USED = 3;  // maks nama proyek di kotak Info
const Q_CAT = 'Kategori skill mana yang ingin kamu lihat?';
const Q_SKILL = 'Skill mana yang ingin kamu lihat?';
const CAT_HINTS = [
  { key: '↵', label: 'Lihat skill', action: 'confirm' },
  { key: 'Esc', label: 'Back', action: 'back' },
];
const SKILL_HINTS = [
  { key: '←', label: 'Kategori', action: 'left' },
  { key: 'Esc', label: 'Back', action: 'back' },
];
const arr = (v) => (Array.isArray(v) ? v : []);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* Ikon = mask SVG dari assets/img/icons/<nama>.svg, warnanya ikut currentColor */
function icon(name, cls = '') {
  const n = String(name || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  const st = n ? ` style="-webkit-mask-image:url(assets/img/icons/${n}.svg);mask-image:url(assets/img/icons/${n}.svg)"` : '';
  return `<i class="sk-ic ${cls}" aria-hidden="true"${st}></i>`;
}

export default {
  id: 'skill',
  label: 'Skill',
  watermark: 'SKILL',
  guide: Q_CAT,
  hints: CAT_HINTS,

  mount(root, ctx) {
    const esc = ctx.esc;
    const cats = arr(ctx.data.skills);
    const empty = cats.length === 0;
    const list = empty ? [{ category: '??????', tag: '', level: '?', projects: '?', months: '?', items: [] }] : cats;
    const n = list.length;
    const titles = new Map(arr(ctx.data.projects).map((p) => [p.id, p.title]));
    const profile = ctx.data.profile || {};
    let ci = 0, si = 0, top = 0, mode = 'cat', lx = -1, ly = -1, guideTimer = 0, skillRows = [];

    root.innerHTML = `
      <div class="watermark" aria-hidden="true">SKILL</div>
      <div class="sk-me" aria-hidden="true"><img alt="" hidden></div>
      <section class="sc stagger" style="--i:0">
        <div class="sc-rows" role="listbox" aria-label="Kategori skill" tabindex="0"></div>
        <p class="sc-legend">HP = jumlah proyek · SP = bulan pengalaman</p>
      </section>
      <section class="sp" aria-label="Daftar skill">
        <h2 class="sp-title"></h2>
        <div class="sp-view"><div class="sp-rows" role="listbox" aria-label="Daftar skill" tabindex="-1"></div></div>
        <div class="si"><div class="si-in" aria-live="polite"></div></div>
      </section>`;

    const q = (s) => root.querySelector(s);
    const catSec = q('.sc'), catEl = q('.sc-rows'), panel = q('.sp');
    const titleEl = q('.sp-title'), skillEl = q('.sp-rows'), infoIn = q('.si-in');

    /* Ilustrasi diri (pakai profile.photoSkill bila ada → pose beda dari Home) */
    const me = q('.sk-me img');
    me.addEventListener('load', () => { me.hidden = false; });
    if (profile.photoSkill || profile.photo) me.src = profile.photoSkill || profile.photo;

    /* ---------- Kategori (kiri) ---------- */
    const catRows = list.map((c, i) => {
      const r = document.createElement('div');
      r.className = 'sc-row';
      r.id = `sc-opt-${i}`;
      r.dataset.i = String(i);
      r.setAttribute('role', 'option');
      r.setAttribute('aria-label', `${c.category}${c.tag ? `, ${c.tag}` : ''}, Lv ${c.level}, ${c.projects} proyek, ${c.months} bulan`);
      r.innerHTML = `<span class="sc-in">${icon(c.icon)}
        <span class="sc-nm">${c.tag ? `<small class="sc-tag">${esc(c.tag)}</small>` : ''}<b>${esc(c.category)}</b></span>
        <span class="sc-lv"><small>Lv</small>${esc(c.level)}</span>
        <span class="sc-hp"><small>HP</small>${esc(c.projects)}</span>
        <span class="sc-sp"><small>SP</small>${esc(c.months)}</span></span>`;
      catEl.appendChild(r);
      return r;
    });
    function paintCat() {
      catRows.forEach((r, i) => {
        r.classList.toggle('is-sel', i === ci);
        r.setAttribute('aria-selected', String(i === ci));
      });
      catEl.setAttribute('aria-activedescendant', catRows[ci].id);
    }
    function selectCat(i) {
      if (i === ci) return;
      ci = i;
      paintCat();
    }

    /* ---------- Skill (kanan) ---------- */
    function renderSkills() {
      const c = list[ci];
      titleEl.textContent = c.category;
      si = 0; top = 0;
      skillEl.innerHTML = '';
      skillRows = arr(c.items).map((s, i) => {
        const lv = clamp(Number(s.level) || 0, 0, SEGMENTS);
        const segs = Array.from({ length: SEGMENTS }, (_, k) => `<i class="${k < lv ? 'on' : ''}" style="--s:${k}"></i>`).join('');
        const r = document.createElement('div');
        r.className = 'sr';
        r.id = `sr-opt-${i}`;
        r.dataset.i = String(i);
        r.style.setProperty('--i', String(Math.min(i, VISIBLE)));
        r.setAttribute('role', 'option');
        r.setAttribute('aria-label', `${s.name}, level ${s.level}${s.isNew ? ', baru' : ''}`);
        r.innerHTML = `<span class="sr-in">${icon(s.icon || c.icon)}
          ${s.isNew ? '<b class="sr-new">NEW</b>' : ''}<span class="sr-name">${esc(s.name)}</span>
          <span class="sr-seg" aria-hidden="true">${segs}</span><span class="sr-lv">LV ${esc(s.level)}</span></span>`;
        skillEl.appendChild(r);
        return r;
      });
    }
    function renderInfo() {
      const s = arr(list[ci].items)[si];
      if (!s) { infoIn.innerHTML = ''; return; }
      const used = arr(s.usedIn).slice(0, MAX_USED).map((id) => titles.get(id) || id);
      infoIn.innerHTML = `<h3>Info</h3><p class="si-note">${esc(s.note)}</p>
        <p class="si-used"><b>Dipakai di</b>${used.length ? used.map((t) => `<span>${esc(t)}</span>`).join('') : '<em>Belum dipakai di proyek</em>'}</p>`;
    }
    function paintSkill() {
      if (!skillRows.length) return;
      if (si < top) top = si; else if (si > top + VISIBLE - 1) top = si - VISIBLE + 1;
      skillEl.style.transform = `translateY(${-top * ROW_H}px)`;
      skillRows.forEach((r, i) => {
        r.classList.toggle('is-sel', i === si);
        r.setAttribute('aria-selected', String(i === si));
      });
      skillEl.setAttribute('aria-activedescendant', skillRows[si].id);
      renderInfo();
    }
    function selectSkill(i) {
      if (i === si) return;
      si = i;
      paintSkill();
    }

    /* ---------- Mode ---------- */
    function flashGuide(text) {
      ctx.setGuide(text);
      clearTimeout(guideTimer);
      guideTimer = setTimeout(() => ctx.setGuide(mode === 'cat' ? Q_CAT : Q_SKILL), 1800);
    }
    function open() {
      if (empty || !arr(list[ci].items).length) { flashGuide('Belum ada skill di kategori ini'); return; }
      mode = 'skill';
      renderSkills();
      paintSkill();
      panel.classList.add('is-open');
      catSec.classList.add('is-dim');
      ctx.setHints(SKILL_HINTS);
      ctx.setGuide(Q_SKILL);
      skillEl.focus({ preventScroll: true });
    }
    function close() {
      mode = 'cat';
      panel.classList.remove('is-open');
      catSec.classList.remove('is-dim');
      ctx.setHints(CAT_HINTS);
      ctx.setGuide(Q_CAT);
      catEl.focus({ preventScroll: true });
    }

    /* ---------- Mouse ---------- */
    const moved = (e) => { if (e.clientX === lx && e.clientY === ly) return false; lx = e.clientX; ly = e.clientY; return true; };
    catEl.addEventListener('mousemove', (e) => {
      const r = e.target.closest('.sc-row');
      if (r && mode === 'cat' && moved(e)) selectCat(Number(r.dataset.i));
    });
    catEl.addEventListener('click', (e) => {
      const r = e.target.closest('.sc-row');
      if (!r) return;
      const i = Number(r.dataset.i);
      if (mode === 'skill' && i === ci) return;
      selectCat(i);
      open();
    });
    skillEl.addEventListener('mousemove', (e) => {
      const r = e.target.closest('.sr');
      if (r && moved(e)) selectSkill(Number(r.dataset.i));
    });
    skillEl.addEventListener('click', (e) => {
      const r = e.target.closest('.sr');
      if (r) selectSkill(Number(r.dataset.i));
    });

    paintCat();
    requestAnimationFrame(() => requestAnimationFrame(() => catSec.classList.add('is-ready')));

    return {
      focusEl: catEl,
      onAction(action) {
        if (mode === 'cat') {
          switch (action) {
            case 'up':    selectCat((ci - 1 + n) % n); return true;
            case 'down':  selectCat((ci + 1) % n);     return true;
            case 'right': case 'confirm': open();       return true;
            case 'left':  return true;
            default:      return false; // back → router kembali ke menu
          }
        }
        const m = skillRows.length;
        switch (action) {
          case 'up':   selectSkill((si - 1 + m) % m); return true;
          case 'down': selectSkill((si + 1) % m);     return true;
          case 'left': close();                       return true;
          case 'back': return false; // Esc langsung ke menu (2.4)
          default:     return true;
        }
      },
      destroy() { clearTimeout(guideTimer); },
    };
  },
};
