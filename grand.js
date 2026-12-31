// Opening something rare from the gacha: light gathers, a flash, then beams, rings, fireworks and glitter over the whole window, and people clap.
// t: 1 = very rare, 2 = the rarest. Everything is drawn on one canvas that lets every tap through; the sounds are made here, no files.
const Grand = ({ calm, audio }) => {
  const TAU = Math.PI * 2, HUE = { 1: ['#ffb3e8', '#d9a0ff', '#ffffff', '#8fdcff'], 2: ['#ffe27a', '#fff6cf', '#ff9fe0', '#a9f0ff', '#ffc53d'], 4: ['#ffffff', '#8ff0ff', '#4fd8f5', '#cfc4ff', '#ffc4ec'] }; let claps = null, clapping = null;
  /* ----- sound ----- */
  // A room of people: each claps in a rhythm of the own, a little unevenly; every clap is a very short burst of noise with a ring of its own.
  function crowd(ac) {
    const sr = 22050, len = 5.2, b = ac.createBuffer(1, sr * len, sr), d = b.getChannelData(0);
    for (let p = 0; p < 26; p++) {
      const every = .19 + Math.random() * .09, f = 900 + Math.random() * 1500, loud = .25 + Math.random() * .75, w = TAU * f / sr, r = .93, stop = 3.4 + Math.random() * 1.6; let at = Math.random() * .35;
      while (at < stop) { const i0 = Math.floor(at * sr), g = loud * Math.min(1, .35 + at * 1.6) * Math.min(1, Math.max(0, len - .2 - at) / 1.6); let y1 = 0, y2 = 0; for (let i = 0; i < 900 && i0 + i < d.length; i++) { const x = (Math.random() * 2 - 1) * Math.exp(-i / 90), y = x + 2 * r * Math.cos(w) * y1 - r * r * y2; y2 = y1; y1 = y; d[i0 + i] += y * g * .1; } at += every * (.9 + Math.random() * .2); }
    }
    let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] /= m || 1; return b;
  }
  function applause(t) { const ac = audio(); if (!ac) return; try { claps ||= crowd(ac); clapping?.stop(); const s = ac.createBufferSource(), g = ac.createGain(), n = ac.currentTime, l = t > 1 ? 5.2 : 3; s.buffer = claps; g.gain.setValueAtTime(t > 1 ? .5 : .32, n); g.gain.setValueAtTime(t > 1 ? .5 : .32, n + l - 1.2); g.gain.linearRampToValueAtTime(.0001, n + l); s.connect(g).connect(ac.destination); s.start(); s.stop(n + l); clapping = s; s.onended = () => { if (clapping === s) clapping = null; }; } catch { /* no audio here */ } }
  const tone = (ac, f0, f1, at, l, v, type = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + l); g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(v, n + Math.min(.03, l / 4)); g.gain.exponentialRampToValueAtTime(.0008, n + l); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + l + .02); };
  function rise(s) { const ac = audio(); if (!ac) return; try { tone(ac, 180, 1400, 0, s, .07, 'triangle'); tone(ac, 270, 2100, .05, s, .04); } catch { /* as above */ } }
  function boom(t) { const ac = audio(); if (!ac) return; try { tone(ac, 170, 38, 0, .7, .35); for (const [i, f] of (t > 1 ? [523, 659, 784, 1047, 1319, 1568] : [523, 659, 784, 1047]).entries()) tone(ac, f, f, i * .07, 1.5 - i * .1, .07, 'triangle'); if (t > 1) for (let i = 0; i < 10; i++) tone(ac, 1800 + Math.random() * 1800, 2400 + Math.random() * 1500, .7 + i * .13, .22, .025); } catch { /* as above */ } }

  /* ----- picture ----- */
  const spike = (x, X, Y, r, a) => { x.save(); x.translate(X, Y); x.rotate(a); x.beginPath(); for (let j = 0; j < 8; j++) { const l = j % 2 ? r * .2 : r, e = j * TAU / 8; x.lineTo(Math.cos(e) * l, Math.sin(e) * l); } x.closePath(); x.fill(); x.restore(); };
  // host: the open window, at: the element the thing comes out of, show(): brings it to light, quick: hardly any gathering before it
  function reveal({ t, host, at, show, quick, words }) {
    if (calm) { show(); applause(t); return; }
    const c = document.createElement('canvas'), k = Math.min(1.5, devicePixelRatio || 1), w = innerWidth, h = innerHeight, x = c.getContext('2d'), col = HUE[t], box = at.getBoundingClientRect(), X = box.left + box.width / 2, Y = box.top + box.height / 2, R = Math.max(60, Math.min(box.width, box.height) / 2), far = Math.hypot(w, h), G = quick ? .28 : t > 1 ? .95 : .6, END = G + (t > 1 ? 5 : 3.2), rnd = Math.random;
    c.className = 'grand'; c.setAttribute('aria-hidden', 'true'); c.width = w * k; c.height = h * k; document.querySelectorAll('.grand').forEach(e => e.remove()); host.append(c); rise(G);
    const come = Array.from({ length: quick ? 30 : 90 }, (_, i) => ({ a: rnd() * TAU, r: R * 1.5 + rnd() * far * .4, d: rnd() * .35, s: 2 + rnd() * 4, c: col[i % col.length] }));
    const out = Array.from({ length: t > 1 ? 120 : 60 }, (_, i) => ({ a: rnd() * TAU, v: 160 + rnd() * 620, s: 4 + rnd() * 9, l: 1 + rnd() * 1.4, c: col[i % col.length], g: rnd() * 3 }));
    const shots = Array.from({ length: t > 1 ? 9 : 3 }, (_, i) => ({ x: w * (.1 + .8 * ((i * .618 + rnd() * .2) % 1)), y: h * (.1 + rnd() * .4), at: .35 + i * (t > 1 ? .36 : .5), c: col[(i * 2 + 1) % col.length], n: t > 1 ? 34 : 22, v: 130 + rnd() * 120 }));
    const rain = Array.from({ length: t > 1 ? 80 : 26 }, (_, i) => ({ x: rnd() * w, d: rnd() * 2.6, v: 120 + rnd() * 190, s: 3 + rnd() * 6, c: col[i % col.length], p: rnd() * 6 })); let open = false; const t0 = performance.now();
    const go = () => { open = true; show(); boom(t); setTimeout(() => applause(t), 350); };
    function frame(now) {
      const s = (now - t0) / 1000; if (!open && s >= G) go(); if (s > END || !c.isConnected) { if (!open) go(); return c.remove(); }
      requestAnimationFrame(frame); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h); const u = s - G, dim = Math.min(1, s / G) * (u < 0 ? .62 : Math.max(0, .62 - u * .34)); x.fillStyle = `rgba(14,4,34,${dim})`; x.fillRect(0, 0, w, h);
      if (u >= 0) { x.globalCompositeOperation = 'destination-out'; const g = x.createRadialGradient(X, Y, R * .7, X, Y, R * 1.7); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, w, h); } x.globalCompositeOperation = 'lighter'; // what came out is not in the dark
      if (u < 0) { // gathering
        const p = s / G, g = x.createRadialGradient(X, Y, 0, X, Y, R * (.6 + p * 1.7)); g.addColorStop(0, '#ffffff'); g.addColorStop(.35, col[0] + 'cc'); g.addColorStop(1, col[0] + '00'); x.globalAlpha = .35 + p * .6; x.fillStyle = g; x.fillRect(X - R * 3, Y - R * 3, R * 6, R * 6);
        for (const q of come) { const e = Math.max(0, Math.min(1, (p - q.d) / (1 - q.d))), r = q.r * (1 - e * e * e), a = q.a + e * 2.6; if (!e) continue; x.globalAlpha = Math.min(1, e * 3); x.fillStyle = q.c; spike(x, X + Math.cos(a) * r, Y + Math.sin(a) * r, q.s * (2.4 - e), a); }
      } else {
        const beams = Math.max(0, 1 - u / (END - G)); if (beams) for (let i = 0; i < (t > 1 ? 18 : 12); i++) { const a = i / (t > 1 ? 18 : 12) * TAU + u * (i % 2 ? .22 : -.16), l = far * Math.min(1, u * 3) * (i % 3 ? .75 : 1), wd = .045 + (i % 3) * .02, r0 = R * 1.05, g = x.createRadialGradient(X, Y, r0, X, Y, Math.max(r0 + 1, l)); g.addColorStop(0, col[i % col.length] + '00'); g.addColorStop(.12, col[i % col.length] + 'b0'); g.addColorStop(1, col[i % col.length] + '00'); x.globalAlpha = beams * (t > 1 ? .62 : .42); x.fillStyle = g; x.beginPath(); x.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0); x.arc(X, Y, Math.max(r0, l), a - wd, a + wd); x.fill(); }
        for (let i = 0; i < (t > 1 ? 4 : 2); i++) { const v = (u - i * .16) / .9; if (v <= 0 || v >= 1) continue; x.globalAlpha = (1 - v) * .9; x.strokeStyle = col[i % col.length]; x.lineWidth = 2 + (1 - v) * 16; x.beginPath(); x.arc(X, Y, R * .5 + (1 - (1 - v) ** 3) * far * .55, 0, TAU); x.stroke(); }
        for (const q of out) { const v = u / q.l; if (v >= 1) continue; const r = q.v * (1 - (1 - v) ** 2.2) * .8; x.globalAlpha = (1 - v) ** .7; x.fillStyle = q.c; spike(x, X + Math.cos(q.a) * r, Y + Math.sin(q.a) * r + u * u * 60, q.s * (1.3 - v * .6), q.g + u * 3); }
        for (const f of shots) { const v = (u - f.at) / 1.5; if (v <= 0 || v >= 1) continue; const e = 1 - (1 - v) ** 3; if (v < .12) { x.globalAlpha = 1 - v / .12; x.fillStyle = '#fff'; x.beginPath(); x.arc(f.x, f.y, 26, 0, TAU); x.fill(); } for (let i = 0; i < f.n; i++) { const a = i / f.n * TAU, r = f.v * e * (i % 2 ? 1 : .62), px = f.x + Math.cos(a) * r, py = f.y + Math.sin(a) * r + v * v * 70; x.globalAlpha = (1 - v) * (.6 + .4 * Math.sin(u * 40 + i)); x.fillStyle = i % 3 ? f.c : '#fff'; x.beginPath(); x.arc(px, py, 3.2 * (1 - v * .5), 0, TAU); x.fill(); x.strokeStyle = f.c; x.lineWidth = 1.6; x.beginPath(); x.moveTo(px, py); x.lineTo(px - Math.cos(a) * 13 * (1 - v), py - Math.sin(a) * 13 * (1 - v)); x.stroke(); } }
        for (const q of rain) { const v = u - q.d; if (v < 0) continue; const y = -10 + v * q.v; if (y > h) continue; x.globalAlpha = Math.min(1, (END - s) * 1.2) * (.45 + .55 * Math.abs(Math.sin(u * 5 + q.p))); x.fillStyle = q.c; spike(x, q.x + Math.sin(u * 1.4 + q.p) * 16, y, q.s, q.p + u * 2); }
        if (u < .5) { x.globalCompositeOperation = 'source-over'; x.globalAlpha = (1 - u / .5) ** 1.5; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
        if (words && u > .15 && u < 3) { // the words over it
          const a = Math.min(1, (u - .15) / .35), z = 1 + (1 - a) ** 2 * 1.6, z2 = Math.min(1, (3 - u) * 2.5), size = Math.min(54, w / 10.5), y = Math.max(size, box.top + size * .55); x.globalCompositeOperation = 'source-over'; x.globalAlpha = a * z2; x.save(); x.translate(w < 900 ? w / 2 : X, y); x.scale(z, z); x.rotate(Math.sin(u * 5) * .012); x.font = `700 ${size}px Mali, Anuphan, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = size * .24; x.strokeStyle = '#5a1240'; x.strokeText(words, 0, 0); const g = x.createLinearGradient(0, -size * .5, 0, size * .5); g.addColorStop(0, '#fffbe0'); g.addColorStop(.5, '#ffd83a'); g.addColorStop(1, '#ff9a2e'); x.fillStyle = g; x.fillText(words, 0, 0); x.restore();
        }
      }
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    }
    requestAnimationFrame(frame); setTimeout(() => { if (!open) { c.remove(); go(); } }, G * 1000 + 700); // a page in the background draws no frames
  }
  return { reveal, applause };
};
