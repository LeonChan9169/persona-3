/* system/ui.js — pengaturan (localStorage + try/catch), bahasa, helper daftar untuk sub-layar System.
   Diimpor system.js saat boot, jadi pengaturan tersimpan langsung berlaku di seluruh situs. */
const CK = 'p3.config';
export const DEFAULTS = { lang: 'id', audio: false, volume: 50, particles: true, blur: true, hc: false };

export function store(key, val) {            // val undefined = baca, selain itu = tulis
  try {
    if (val === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, val);
  } catch { /* localStorage diblokir: pakai nilai bawaan */ }
  return null;
}

function load() {
  let raw = {};
  try { raw = JSON.parse(store(CK) || '{}') || {}; } catch { raw = {}; }
  const c = { ...DEFAULTS, ...(typeof raw === 'object' ? raw : {}) };
  if (c.lang !== 'en') c.lang = 'id';
  c.volume = Math.min(100, Math.max(0, Math.round(Number(c.volume)) || 0));
  ['audio', 'particles', 'blur', 'hc'].forEach((k) => { c[k] = !!c[k]; });
  return c;
}

export const cfg = load();

/* Terapkan ke dokumen. Audio belum ada (audio.js): hanya dicatat di data-audio / event 'p3:config'. */
export function apply() {
  const h = document.documentElement;
  h.lang = cfg.lang;
  h.classList.toggle('cfg-noparticles', !cfg.particles);
  h.classList.toggle('cfg-noblur', !cfg.blur);
  h.classList.toggle('cfg-hc', cfg.hc);
  h.dataset.audio = cfg.audio ? 'on' : 'off';
  h.dataset.volume = String(cfg.volume);
  window.dispatchEvent(new CustomEvent('p3:config', { detail: { ...cfg } }));
}
export function saveCfg() { store(CK, JSON.stringify(cfg)); apply(); }
apply();

export const t = (id, en) => (cfg.lang === 'en' && en ? en : id);

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* cadangan */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

const win = (sel, off, vis) => (sel < off ? sel : sel >= off + vis ? sel - vis + 1 : off);

/* Daftar bergulir: baris tinggi tetap, jendela `vis` baris, geser via transform, batang scroll opsional. */
export function makeList(ul, { rowH, vis, bar, onSel }) {
  let sel = 0, off = 0;
  const rows = () => [...ul.children];
  const api = {
    get sel() { return sel; },
    set(i) {
      const r = rows(), n = r.length;
      if (bar) bar.hidden = n <= vis;
      if (!n) return;
      sel = ((i % n) + n) % n;
      off = win(sel, off, vis);
      ul.style.transform = `translateY(${-off * rowH}px)`;
      r.forEach((el, k) => { el.classList.toggle('is-sel', k === sel); el.setAttribute('aria-selected', String(k === sel)); });
      if (bar && n > vis) {
        const th = bar.firstElementChild;
        th.style.height = `${Math.round(vis * rowH * vis / n)}px`;
        th.style.transform = `translateY(${Math.round(off / n * vis * rowH)}px)`;
      }
      onSel?.(sel);
    },
    move(d) { api.set(sel + d); },
  };
  ul.addEventListener('mousemove', (e) => {
    const k = rows().indexOf(e.target.closest('li'));
    if (k >= 0 && k !== sel) api.set(k);
  });
  return api;
}
