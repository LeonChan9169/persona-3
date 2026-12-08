/* stage.js — kanvas tetap 1920x1080 yang di-scale mengikuti jendela (0.2).
   Letterbox hitam bila rasio berbeda. Di bawah 1024px: peringatan desktop only. */

export const STAGE_W = 1920;
export const STAGE_H = 1080;
export const MIN_WIDTH = 1024;

export function initStage({ stage, onChange } = {}) {
  const root = document.documentElement;
  let scale = 1;
  let small = false;
  let raf = 0;

  function fit() {
    raf = 0;
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;

    small = w < MIN_WIDTH;
    root.classList.toggle('is-small', small);

    scale = Math.min(w / STAGE_W, h / STAGE_H);
    const x = Math.round((w - STAGE_W * scale) / 2);
    const y = Math.round((h - STAGE_H * scale) / 2);
    stage.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;

    if (typeof onChange === 'function') onChange({ scale, small, width: w, height: h });
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(fit);
  }

  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', schedule);
  fit();

  return {
    fit,
    getScale: () => scale,
    isSmall: () => small,
  };
}
