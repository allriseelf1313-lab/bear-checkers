// Animated pictures for the chat. The free brokers only carry small messages, so a large GIF is taken apart here,
// made smaller (size, frames, colours) and put together again. Nothing leaves the browser before that.
const Gif = (() => {
  const MAX = 130000, SIDE = 480, is = u => u.length > 20 && u[0] === 71 && u[1] === 73 && u[2] === 70 && u[3] === 56, dims = u => [u[6] | u[7] << 8, u[8] | u[9] << 8];
  function unpack(src, min, total) { // the picture data's own compression (LZW)
    const out = new Uint8Array(total), pre = new Uint16Array(4096), ch = new Uint8Array(4096), st = new Uint8Array(4097), clear = 1 << min; let size = min + 1, next = clear + 2, old = -1, first = 0, bits = 0, n = 0, i = 0, o = 0; for (let k = 0; k < clear; k++) ch[k] = k;
    while (o < total) {
      while (n < size) { if (i >= src.length) return out; bits |= src[i++] << n; n += 8; } let c = bits & (1 << size) - 1; bits >>>= size; n -= size;
      if (c === clear) { size = min + 1; next = clear + 2; old = -1; continue; } if (c === clear + 1) return out; if (old < 0) { if (c >= clear) return out; out[o++] = first = c; old = c; continue; }
      const now = c; let s = 0; if (c >= next) { if (c > next) return out; st[s++] = first; c = old; } while (c >= clear) { st[s++] = ch[c]; c = pre[c]; } st[s++] = first = ch[c]; while (s && o < total) out[o++] = st[--s];
      if (next < 4096) { pre[next] = old; ch[next++] = first; if (next === 1 << size && size < 12) size++; } old = now;
    } return out;
  }
  // Reads a GIF frame by frame; each(canvas, milliseconds) gets the picture as it looks at that moment.
  async function read(u, each) {
    const [W, H] = dims(u); if (!W || !H || W * H > 4e6) throw Error('size'); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), t = document.createElement('canvas'), tx = t.getContext('2d');
    let p = 13, all = null, ms = 100, clear = -1, how = 0, count = 0; if (u[10] & 128) { const n = 3 << (u[10] & 7) + 1; all = u.subarray(p, p + n); p += n; }
    while (p < u.length) {
      const b = u[p++]; if (b === 0x3b) break;
      if (b === 0x21) { const k = u[p++]; if (k === 0xf9) { how = u[p + 1] >> 2 & 7; clear = u[p + 1] & 1 ? u[p + 4] : -1; ms = (u[p + 2] | u[p + 3] << 8) * 10; if (ms < 20) ms = 100; } while (p < u.length && u[p]) p += u[p] + 1; p++; continue; }
      if (b !== 0x2c) break; const L = u[p] | u[p + 1] << 8, T = u[p + 2] | u[p + 3] << 8, w = u[p + 4] | u[p + 5] << 8, h = u[p + 6] | u[p + 7] << 8, f = u[p + 8]; p += 9; let pal = all; if (f & 128) { const n = 3 << (f & 7) + 1; pal = u.subarray(p, p + n); p += n; }
      const min = u[p++], parts = []; let len = 0; while (p < u.length && u[p]) { parts.push(u.subarray(p + 1, p + 1 + u[p])); len += u[p]; p += u[p] + 1; } p++; if (!w || !h || w * h > 4e6 || !pal || min < 2 || min > 8 || ++count > 900) break;
      const d = new Uint8Array(len); let o = 0; for (const q of parts) { d.set(q, o); o += q.length; } const ix = unpack(d, min, w * h), im = new ImageData(w, h), a = new Uint32Array(im.data.buffer), col = new Uint32Array(256); for (let i = 0; i * 3 + 2 < pal.length; i++) col[i] = 0xff000000 | pal[i * 3 + 2] << 16 | pal[i * 3 + 1] << 8 | pal[i * 3];
      const put = (y, r) => { for (let i = 0, s = r * w, e = y * w; i < w; i++) { const v = ix[s + i]; if (v !== clear) a[e + i] = col[v]; } }; if (f & 64) { let r = 0; for (const [s, k] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let y = s; y < h; y += k) put(y, r++); } else for (let y = 0; y < h; y++) put(y, y);
      const was = how === 3 ? x.getImageData(0, 0, W, H) : null; t.width = w; t.height = h; tx.putImageData(im, 0, 0); x.drawImage(t, L, T); each(c, ms); if (how === 2) x.clearRect(L, T, w, h); else if (was) x.putImageData(was, 0, 0); how = 0; clear = -1; ms = 100;
      if (count % 6 === 0) await new Promise(r => setTimeout(r));
    } return count;
  }
  function colours(frames, n) { // the n colours that suit all frames best: the box with the widest spread is halved again and again
    const hist = new Map(); for (const f of frames) for (let i = 0; i < f.d.length; i += 4 * 3) { const k = f.d[i] >> 3 << 10 | f.d[i + 1] >> 3 << 5 | f.d[i + 2] >> 3; hist.set(k, (hist.get(k) || 0) + 1); }
    const cut = c => { let best = 0, at = 0; for (const s of [10, 5, 0]) { let lo = 31, hi = 0; for (const [k] of c) { const v = k >> s & 31; if (v < lo) lo = v; if (v > hi) hi = v; } if (hi - lo > best) { best = hi - lo; at = s; } } return { c, best, at, n: c.reduce((a, q) => a + q[1], 0) }; }; const boxes = [cut([...hist])];
    while (boxes.length < n) { let b = null; for (const q of boxes) if (q.best && (!b || q.best * Math.sqrt(q.n) > b.best * Math.sqrt(b.n))) b = q; if (!b) break; b.c.sort((p, q) => (p[0] >> b.at & 31) - (q[0] >> b.at & 31)); let s = 0, i = 0; while (i < b.c.length - 1 && s + b.c[i][1] <= b.n / 2) s += b.c[i++][1]; i = Math.max(1, i); boxes.splice(boxes.indexOf(b), 1, cut(b.c.slice(0, i)), cut(b.c.slice(i))); }
    return boxes.map(b => [10, 5, 0].map(s => Math.round(b.c.reduce((a, [k, q]) => a + ((k >> s & 31) * 8 + 4) * q, 0) / b.n)));
  }
  function pack(ix, min, out) {
    const clear = 1 << min, buf = []; let size = min + 1, next = clear + 2, bits = 0, n = 0, map = new Map(); const put = c => { bits |= c << n; n += size; while (n >= 8) { buf.push(bits & 255); bits >>>= 8; n -= 8; } };
    put(clear); let cur = ix[0]; for (let i = 1; i < ix.length; i++) { const k = cur << 8 | ix[i], f = map.get(k); if (f !== undefined) { cur = f; continue; } put(cur); if (next < 4096) { map.set(k, next); if (next++ === 1 << size) size++; } else { put(clear); map = new Map(); size = min + 1; next = clear + 2; } cur = ix[i]; }
    put(cur); put(clear + 1); if (n) buf.push(bits & 255); out.push(min); for (let i = 0; i < buf.length; i += 255) { const p = buf.slice(i, i + 255); out.push(p.length); for (const v of p) out.push(v); } out.push(0);
  }
  function write(frames, w, h, n) {
    const pal = colours(frames, n - 1), gone = n - 1, bits = Math.log2(n), out = [71, 73, 70, 56, 57, 97, w & 255, w >> 8, h & 255, h >> 8, 0x80 | bits - 1, 0, 0]; for (let i = 0; i < n; i++) out.push(...(pal[i] || [0, 0, 0])); out.push(0x21, 0xff, 11, ...[...'NETSCAPE2.0'].map(c => c.charCodeAt(0)), 3, 1, 0, 0, 0);
    const near = new Int16Array(32768).fill(-1); let last = null;
    for (const f of frames) {
      const ix = new Uint8Array(w * h); for (let i = 0; i < ix.length; i++) { const r = f.d[i * 4], g = f.d[i * 4 + 1], b = f.d[i * 4 + 2], k = r >> 3 << 10 | g >> 3 << 5 | b >> 3; let v = near[k]; if (v < 0) { let bd = 1e9; pal.forEach((q, j) => { const e = (q[0] - r) ** 2 * 2 + (q[1] - g) ** 2 * 4 + (q[2] - b) ** 2 * 3; if (e < bd) { bd = e; v = j; } }); near[k] = v; } ix[i] = v; }
      const now = ix.slice(); if (last) for (let i = 0; i < ix.length; i++) if (ix[i] === last[i]) ix[i] = gone; last = now; const cs = Math.max(2, Math.round(f.ms / 10)); // what did not change is left out
      out.push(0x21, 0xf9, 4, 4 | 1, cs & 255, cs >> 8, gone, 0, 0x2c, 0, 0, 0, 0, w & 255, w >> 8, h & 255, h >> 8, 0); pack(ix, Math.max(2, bits), out); if (out.length > MAX * 1.6) return null;
    } out.push(0x3b); return new Uint8Array(out);
  }
  async function shrink(u) {
    const [W, H] = dims(u); if (u.length <= MAX && W <= SIDE && H <= SIDE) return u; let time = 0; const marks = []; { let p = 0; await read(u, (c, ms) => { marks.push(ms); }); p = marks.length; if (!p) throw Error('empty'); } time = marks.reduce((a, b) => a + b, 0);
    for (const [side, most, n] of [[220, 26, 64], [180, 22, 64], [150, 18, 32], [120, 14, 32], [96, 10, 16], [80, 8, 16]]) {
      const s = Math.min(1, side / Math.max(W, H)), w = Math.max(1, Math.round(W * s)), h = Math.max(1, Math.round(H * s)), frames = [], step = Math.max(time / most, 60), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; let at = 0, due = 0;
      await read(u, (from, ms) => { if (at >= due - 1 && frames.length < most) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(from, 0, 0, w, h); frames.push({ d: x.getImageData(0, 0, w, h).data, ms }); due = Math.max(due + step, at); } else if (frames.length) frames[frames.length - 1].ms += ms; at += ms; });
      const r = write(frames, w, h, n); if (r && r.length <= MAX) return r; await new Promise(r => setTimeout(r));
    } throw Error('big');
  }
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  // A GIF somebody sent: only small ones are shown.
  function safe(s) { if (!/^R0lGOD[A-Za-z0-9+/]+={0,2}$/.test(s) || s.length > MAX * 1.34 + 8) return ''; let u; try { u = Uint8Array.from(atob(s.slice(0, 32)), c => c.charCodeAt(0)); } catch { return ''; } const [w, h] = dims(u); return is(u) && w && h && w <= SIDE && h <= SIDE ? 'data:image/gif;base64,' + s : ''; }
  return { shrink, b64, safe, is, read, CUT: 45000, PARTS: Math.ceil(MAX * 1.34 / 45000) + 1 };
})();
