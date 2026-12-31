// Turning a character round with a finger. There are four painted views. A view is never bent: it only narrows evenly on its way to the next one. Half way the next
// view takes its place within a moment, however slowly the finger moves, so two views never stand over each other. One figure is painted per picture, two while
// they change places, so it runs as smoothly as the character standing still.
const Spin = (() => {
  const DIRS = 'frbl', mod = (a, n) => ((a % n) + n) % n, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let pages = null;
  const page = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const facing = a => DIRS[mod(Math.round(a / 90), 4)];
  const FADE = 130, seen = new WeakMap(); // canvas: the view on it, the one before, since when
  // The figure as seen from angle a: paint(context, view) paints one of the four views into a picture as large as this one; its middle is where x stands now.
  function draw(x, a, paint) {
    const w = x.canvas.width, h = x.canvas.height, mid = x.getTransform().e, now = performance.now(), near = Math.round(a / 90), off = a / 90 - near; let s = seen.get(x.canvas);
    if (!s || now - s.at > 400) seen.set(x.canvas, s = { n: near, was: near, from: 0, at: now }); s.at = now;
    if (near !== s.n && (Math.abs(a / 90 - s.n) > .53 || Math.abs(near - s.n) > 1)) { s.was = s.n; s.n = near; s.from = now; }
    const f = clamp((now - s.from) / FADE, 0, 1), k = 1 - .15 * (1 - Math.cos(Math.min(.5, Math.abs(off)) * Math.PI)); if (f === 1 && Math.abs(off) < .01) { x.save(); paint(x, DIRS[mod(s.n, 4)]); x.restore(); return; }
    if (!pages || pages[0][0].width !== w || pages[0][0].height !== h) pages = [page(w, h), page(w, h)];
    const show = (i, n, alpha) => { const [c, z] = pages[i]; z.setTransform(1, 0, 0, 1, 0, 0); z.globalAlpha = 1; z.clearRect(0, 0, w, h); z.save(); paint(z, DIRS[mod(n, 4)]); z.restore(); x.globalAlpha = alpha; x.drawImage(c, mid - mid * k, 0, w * k, h); };
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); const base = x.globalAlpha; if (f < 1) show(0, s.was, base * Math.min(1, (1 - f) * 2)); if (f > 0) show(1, s.n, base * Math.min(1, f * 2)); x.restore();
  }
  // The finger, the arrow keys and the button. tick(now) gives the angle of this moment.
  function hand(cv, button) {
    const s = { a: 0, v: 0, to: null, last: 0 }; let from = null, tap = 0; cv.classList.add('spin'); cv.tabIndex = 0;
    const end = () => { if (!from) return; if (!from.moved) { const t = performance.now(); if (t - tap < 350) s.home(); tap = t; } from = null; cv.classList.remove('held'); };
    cv.addEventListener('pointerdown', e => { if (e.button) return; from = { x: e.clientX, id: e.pointerId, t: performance.now(), moved: false }; s.v = 0; s.to = null; });
    cv.addEventListener('pointermove', e => { if (!from || e.pointerId !== from.id) return; const dx = e.clientX - from.x; if (!from.moved && Math.abs(dx) < 5) return; if (!from.moved) { from.moved = true; try { cv.setPointerCapture(e.pointerId); } catch { /* gone already */ } cv.classList.add('held'); } const t = performance.now(), da = dx * 200 / Math.max(120, cv.clientWidth); s.a += da; s.v = s.v * .5 + da / Math.max(8, t - from.t) * 500; from.x = e.clientX; from.t = t; });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, () => { if (from && performance.now() - from.t > 90) s.v = 0; end(); });
    cv.addEventListener('keydown', e => { const k = { ArrowRight: 45, ArrowLeft: -45 }[e.key]; if (k) { e.preventDefault(); s.v = 0; s.to = (s.to ?? s.a) + k; } else if (e.key === 'Home') { e.preventDefault(); s.home(); } });
    s.home = () => { s.v = 0; s.to = Math.round(s.a / 360) * 360; }; s.round = () => { s.v = 0; s.to = Math.round((s.to ?? s.a) / 360) * 360 + 360; }; s.reset = () => { s.a = s.v = 0; s.to = null; }; button?.addEventListener('click', s.round);
    s.tick = now => { const dt = Math.min(.05, Math.max(0, (now - s.last) / 1000)); s.last = now; if (s.to !== null) { const d = s.to - s.a, m = Math.min(Math.abs(d), Math.min(230, 40 + Math.abs(d) * 5) * dt * (calm ? 9 : 1)); s.a += Math.sign(d) * m; if (Math.abs(s.to - s.a) < .05) { s.a = mod(s.to, 360); s.to = null; } } else if (!from && s.v) { s.a += clamp(s.v, -700, 700) * dt; s.v *= Math.exp(-dt * 3.2); if (Math.abs(s.v) < 4) s.v = 0; } return s.a; };
    return s;
  }
  return { draw, hand, facing };
})();
