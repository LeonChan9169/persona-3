/* input.js — keyboard + mouse → aksi (tabel 0.7).
   Aksi: up, down, left, right, confirm, back, tabPrev, tabNext.
   Tombol lain diteruskan sebagai aksi 'key' dengan detail.key (mis. "g"). */

const KEY_ACTIONS = new Map([
  ['arrowup', 'up'],    ['w', 'up'],
  ['arrowdown', 'down'], ['s', 'down'],
  ['arrowleft', 'left'], ['q', 'left'],
  ['arrowright', 'right'], ['e', 'right'],
  ['enter', 'confirm'], [' ', 'confirm'],
  ['escape', 'back'],   ['backspace', 'back'],
  ['z', 'tabPrev'],     ['x', 'tabNext'],
]);

const REPEATABLE = new Set(['up', 'down']);
const WHEEL_COOLDOWN_MS = 140;

function isTypingTarget(el) {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export function initInput({ dispatch, enabled = () => true }) {
  window.addEventListener('keydown', (e) => {
    if (!enabled() || e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) return;

    const key = e.key.toLowerCase();
    const action = KEY_ACTIONS.get(key);

    if (action) {
      e.preventDefault();
      if (e.repeat && !REPEATABLE.has(action)) return;
      dispatch(action, { key: e.key, source: 'keyboard', event: e });
    } else if (key.length === 1 && !e.repeat) {
      dispatch('key', { key, source: 'keyboard', event: e });
    }
  });

  let lastWheel = 0;
  window.addEventListener('wheel', (e) => {
    if (!enabled() || Math.abs(e.deltaY) < 4) return;
    const now = performance.now();
    if (now - lastWheel < WHEEL_COOLDOWN_MS) return;
    lastWheel = now;
    dispatch(e.deltaY > 0 ? 'down' : 'up', { source: 'wheel', event: e });
  }, { passive: true });

  // Klik kanan = kembali
  window.addEventListener('contextmenu', (e) => {
    if (!enabled()) return;
    e.preventDefault();
    dispatch('back', { source: 'mouse', event: e });
  });
}
