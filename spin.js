// Turning a character round with a finger. There are four painted views; between two of them each row of both is led into the outline of the other, what is
// on it slides round as on a ball, and the one gives way to the other half way, so that it turns in one move.
const Spin = (() => {
  const DIRS = 'frbl', ROW = 5, N = 9, mod = (a, n) => ((a % n) + n) % n, ease = v => v * v * (3 - 2 * v), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let pages = null;
  const page = (w, h, read) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', read ? { willReadFrequently: true } : undefined)]; };
  const facing = a => DIRS[mod(Math.round(a / 90), 4)];
  // Where the figure begins and ends in every row, evened out from row to row.
  function outline(c, [s, z]) {
    const w = s.width, h = s.height, n = h; z.clearRect(0, 0, w, h); z.drawImage(c, 0, 0, w, h); const L = new Float32Array(n), R = new Float32Array(n), k = c.width / w; let d;
    try { d = z.getImageData(0, 0, w, h).data; } catch { return [L.fill(c.width * .2), R.fill(c.width * .8)]; }
    for (let y = 0; y < n; y++) { let a = 0, b = w - 1; const at = x => d[(y * w + x) * 4 + 3] > 205; while (a < w && !at(a)) a++; while (b > a && !at(b)) b--; if (a >= w) { L[y] = R[y] = c.width / 2; } else { L[y] = a * k; R[y] = (b + 1) * k; } }
    for (const v of [L, R]) for (let i = 0; i < 3; i++) for (let y = 1, p = v[0]; y < n - 1; y++) { const o = v[y]; v[y] = (p + o * 2 + v[y + 1]) / 4; p = o; }
    return [L, R];
  }
  function lay(x, c, [L, R], TL, TR, s) {
    const W = c.width; for (let y = 0; y < L.length; y++) {
      const m = (L[y] + R[y]) / 2, w = Math.max(2, (R[y] - L[y]) / 2), tm = (TL[y] + TR[y]) / 2, tw = Math.max(1, (TR[y] - TL[y]) / 2); if (w < 3) continue; const f = u => tm + tw * (Math.abs(u) < 1 ? u + s * (1 - u * u) : u); let u0 = -1.25, x0 = f(u0);
      for (let i = 0; i <= N; i++) { const u1 = i < N ? -1 + 2 * (i + .5) / N : 1.25, x1 = f(u1), a = clamp(m + w * u0, 0, W), b = clamp(m + w * u1, 0, W); if (b - a > .2) x.drawImage(c, a, y * ROW, b - a, ROW, x0 + (a - m - w * u0) / w * tw, y * ROW, (x1 - x0) * (b - a) / (w * (u1 - u0)) + .6, ROW + .4); u0 = u1; x0 = x1; }
    }
  }
  // The figure as seen from angle a: paint(context, view) paints one of the four views into a picture as large as this one.
  function draw(x, a, paint) {
    const n = Math.floor(a / 90), t = a / 90 - n, d = i => DIRS[mod(i, 4)]; if (t < .012 || t > .988) { x.save(); paint(x, d(t > .5 ? n + 1 : n)); x.restore(); return; }
    const w = x.canvas.width, h = x.canvas.height; if (!pages || pages[0][0].width !== w || pages[0][0].height !== h) pages = [page(w, h), page(w, h), page(w, h), page(Math.ceil(w / ROW), Math.ceil(h / ROW), true)];
    const [A, B, M, S] = pages; for (const [[c, z], i] of [[A, n], [B, n + 1]]) { z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, w, h); z.save(); paint(z, d(i)); z.restore(); }
    const oa = outline(A[0], S), ob = outline(B[0], S), q = ease(t), mix = i => oa[i].map((v, y) => v + (ob[i][y] - v) * q), L = mix(0), R = mix(1), f = ease(clamp((t - .34) / .32, 0, 1)), K = .42; x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
    if (f < 1) lay(x, A[0], oa, L, R, K * Math.sin(t * Math.PI / 2));
    if (f) { M[1].clearRect(0, 0, w, h); lay(M[1], B[0], ob, L, R, -K * Math.sin((1 - t) * Math.PI / 2)); x.globalAlpha = f; x.drawImage(M[0], 0, 0); } x.restore();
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
    s.tick = now => { const dt = Math.min(.05, Math.max(0, (now - s.last) / 1000)); s.last = now; if (s.to !== null) { const d = s.to - s.a, m = Math.min(Math.abs(d), Math.min(150, 14 + Math.abs(d) * 4) * dt * (calm ? 9 : 1)); s.a += Math.sign(d) * m; if (Math.abs(s.to - s.a) < .05) { s.a = mod(s.to, 360); s.to = null; } } else if (!from && s.v) { s.a += clamp(s.v, -700, 700) * dt; s.v *= Math.exp(-dt * 3.2); if (Math.abs(s.v) < 4) s.v = 0; } return s.a; };
    return s;
  }
  return { draw, hand, facing };
})();
