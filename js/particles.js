/* particles.js — partikel kelopak (0.6).
   20–30 elemen, 6–14px, pink/cyan, melayang pelan dan berputar.
   Berhenti saat tab tidak aktif / layar kecil, mati saat reduced-motion.
   Hanya transform yang dianimasikan. */

const CLASSES = ['petal--pink', 'petal--cyan', 'petal--cyan2', 'petal--pink'];
const rand = (a, b) => a + Math.random() * (b - a);

export function createParticles(container, { count = 26, width = 1920, height = 1080 } = {}) {
  const n = Math.min(30, Math.max(20, count));
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reasons = new Set();
  const petals = [];
  let raf = 0;
  let last = 0;

  function reset(p, initial) {
    p.size = rand(6, 14);
    p.t = rand(0, 100);
    p.ph = rand(0, Math.PI * 2);
    p.vx = rand(12, 34);        // melayang pelan ke kanan-atas
    p.vy = -rand(8, 26);
    p.amp = rand(6, 18);        // goyangan samping
    p.sw = rand(.6, 1.4);
    p.fs = rand(.8, 2.2);       // kecepatan "membalik"
    p.rot = rand(0, 360);
    p.vr = rand(-70, 70);
    if (initial) {
      p.x = rand(0, width);
      p.y = rand(0, height);
    } else if (Math.random() < .5) {
      p.x = -24;
      p.y = rand(0, height);
    } else {
      p.x = rand(-24, width);
      p.y = height + 24;
    }
    const el = p.el;
    el.style.width = `${p.size}px`;
    el.style.height = `${(p.size * 1.3).toFixed(1)}px`;
    el.style.opacity = rand(.5, .95).toFixed(2);
    el.className = `petal ${CLASSES[Math.floor(Math.random() * CLASSES.length)]}`;
  }

  for (let i = 0; i < n; i++) {
    const p = { el: document.createElement('i') };
    reset(p, true);
    container.appendChild(p.el);
    petals.push(p);
  }

  function draw(p) {
    const flip = .35 + .65 * Math.abs(Math.sin(p.t * p.fs + p.ph));
    p.el.style.transform =
      `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) rotate(${p.rot.toFixed(1)}deg) scaleY(${flip.toFixed(2)})`;
  }

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    for (const p of petals) {
      p.t += dt;
      p.x += (p.vx + Math.sin(p.t * p.sw + p.ph) * p.amp) * dt;
      p.y += (p.vy + Math.cos(p.t * .7 + p.ph) * 6) * dt;
      p.rot += p.vr * dt;
      if (p.x > width + 30 || p.y < -30) reset(p, false);
      draw(p);
    }
    raf = requestAnimationFrame(frame);
  }

  function refresh() {
    const shouldRun = reasons.size === 0 && !mq.matches;
    container.hidden = mq.matches;
    if (shouldRun && !raf) {
      last = performance.now();   // hindari lompatan dt setelah jeda
      raf = requestAnimationFrame(frame);
    } else if (!shouldRun && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function setPaused(reason, paused) {
    if (paused) reasons.add(reason); else reasons.delete(reason);
    refresh();
  }

  document.addEventListener('visibilitychange', () => setPaused('hidden', document.hidden));
  mq.addEventListener('change', refresh);

  petals.forEach(draw);
  if (document.hidden) reasons.add('hidden');
  refresh();

  return { setPaused, count: n };
}
