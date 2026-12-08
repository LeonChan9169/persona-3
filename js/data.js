/* data.js — pemuat data/portfolio.json + helper kecil.
   Tiap Part membaca kunci miliknya sendiri (lihat 0.8). */

const DEFAULT_URL = 'data/portfolio.json';

/* Data bawaan bila JSON gagal dimuat (mis. dibuka lewat file://). */
export const FALLBACK_DATA = {
  profile: {
    name: '[NAMA]',
    role: '[PERAN]',
    level: 20,
    tagline: '[KALIMAT SINGKAT]',
    photo: 'assets/img/me.png',
    cv: 'assets/cv.pdf',
    status: 'OPEN TO WORK',
  },
  skills: [],
  projects: [],
  social: [],
  tools: [],
  setups: [],
  quests: [],
  achievements: [],
  timeline: [],
  availability: {},
  glossary: [],
};

let store = structuredClone(FALLBACK_DATA);

export async function loadData(url = DEFAULT_URL) {
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    store = {
      ...structuredClone(FALLBACK_DATA),
      ...json,
      profile: { ...FALLBACK_DATA.profile, ...(json.profile || {}) },
    };
    return { data: store, ok: true };
  } catch (error) {
    console.warn(`[data] Gagal memuat ${url}. Memakai data bawaan.`, error);
    store = structuredClone(FALLBACK_DATA);
    return { data: store, ok: false, error };
  }
}

export const getData = () => store;

/* Ambil nilai bersarang: pick('profile.name', '[NAMA]') */
export function pick(path, fallback = undefined, source = store) {
  const value = path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), source);
  return value === undefined || value === null ? fallback : value;
}

/* Escape HTML untuk teks dari JSON yang disisipkan lewat innerHTML. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}
