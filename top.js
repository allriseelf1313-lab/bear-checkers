// The Top spender board on the page of games: number one sits on a throne, numbers two and three stand beside it, the rest are listed.
// Everybody who topped up reports the own total, signed with a key of their own, and all pass the reports on: nobody has to wait for the owner. Where the
// owner's device has seen the slips, its signed figures count instead, and it can take somebody off the board.
const Top = ({ cid, $, el, store, spa, calm }) => {
  const OUT = ['d469ab8b0ab63336']; // taken off the board by the owner, whatever their reports say
  const T = 'top', KEY = 'bc-top', cv = $('#tsHall'), x = cv.getContext('2d'), W = 400, H = 430, TAU = Math.PI * 2; let board = null, folk = [], on = false, seen = false, room = null, last = 0, heard = 0, art = false;
  const tidy = s => typeof s === 'string' ? s.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, 30) : '', body = document.body;
  const reps = new Map(), SLOT = i => 'top/' + i, EC = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' }, S = crypto.subtle, enc = new TextEncoder(), b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)); let key = null, view = [], news = new Set();
  const idOf = async raw => Array.from(new Uint8Array(await S.digest('SHA-256', raw)).slice(0, 8), b => b.toString(16).padStart(2, '0')).join('');
  // Who I am on the board: a pair of keys that stays in this browser.
  const self = () => key ||= (async () => { let j = store('localStorage', 'bc-key'); if (!j || !j.d) { j = await S.exportKey('jwk', (await S.generateKey(EC, true, ['sign', 'verify'])).privateKey); store('localStorage', 'bc-key', j); } const raw = Uint8Array.from([4, ...[j.x, j.y].flatMap(s => [...un64(s.replace(/-/g, '+').replace(/_/g, '/'))])]); return { k: b64(raw), p: await idOf(raw), s: await S.importKey('jwk', { ...j, key_ops: ['sign'] }, EC, false, ['sign']) }; })();

  /* the owner's signed figures: r = [{ p who, n name, b baht, q payments, c look }], x = taken off the board */
  function read(m) { try { const o = JSON.parse(m.l), l = Array.isArray(o) ? o : o.r, x = Array.isArray(o.x) ? o.x.filter(p => typeof p === 'string') : []; const r = l.slice(0, 200).map(r => ({ p: typeof r.p === 'string' ? r.p : '', n: tidy(r.n) || 'ไม่มีชื่อ', b: r.b, q: r.q || 0, c: spa.cleanLook(r.c) })); return r.every(r => Pay.whole(r.b, 0, 1e8)) ? { r, x } : null; } catch { return null; } }
  async function take(m, mine) {
    if (!m || !Pay.whole(m.v, 1, Date.now() + 864e5) || typeof m.l !== 'string' || m.l.length > 40000) return; heard = Math.max(heard, m.v); if (board && m.v <= board.v) return; const a = read(m); if (!a || !await Pay.verify('top', m.l, m.v, m.s) || board && m.v <= board.v) return;
    board = { v: m.v, l: m.l, s: m.s, a }; if (!mine) store('localStorage', KEY, { v: m.v, l: m.l, s: m.s }); draw();
  }
  /* a player's own report: d = { n name, b baht, q payments, c look, t time } */
  async function report(m, cached) {
    if (!m || typeof m.d !== 'string' || m.d.length > 700 || typeof m.k !== 'string' || m.k.length !== 88 || typeof m.s !== 'string' || m.s.length > 100) return; let o, raw; try { o = JSON.parse(m.d); raw = un64(m.k); } catch { return; }
    if (!o || !Pay.whole(o.q, 1, 5000) || !Pay.whole(o.b, 0, o.q * Pay.MOST) || !Pay.whole(o.t, 1.7e12, Date.now() + 864e5)) return; const p = await idOf(raw); if (OUT.includes(p)) return; news.add(p + o.t); const old = reps.get(p); if (old && old.t >= o.t) return;
    try { if (!await S.verify(SIG, await S.importKey('raw', raw, EC, false, ['verify']), un64(m.s), enc.encode(m.d))) return; } catch { return; } if (reps.get(p)?.t >= o.t) return;
    reps.set(p, { p, n: tidy(o.n) || 'ไม่มีชื่อ', b: o.b, q: o.q, c: spa.cleanLook(o.c), t: o.t, m: { t: 'r', k: m.k, d: m.d, s: m.s } }); if (reps.size > 300) reps.delete([...reps.values()].sort((a, b) => a.b - b.b)[0].p); if (!cached) { store('localStorage', 'bc-tops', [...reps.values()].map(r => r.m)); draw(); }
  }
  // Called with what I have paid in all; sent when something about it is new.
  let sending = false; async function mine(b, q, name, look) {
    if (sending || !q) return; sending = true; try { const me = await self(); if (OUT.includes(me.p)) return; const o = { n: name, b, q, c: look }, old = reps.get(me.p), was = old && JSON.parse(old.m.d); if (was) delete was.t; if (JSON.stringify(was) === JSON.stringify(o)) return; const d = JSON.stringify({ ...o, t: Math.max(Date.now(), (old?.t || 0) + 1) }); await report({ k: me.k, d, s: b64(await S.sign(SIG, me.s, enc.encode(d))) }); order().forEach((r, i) => { if (i < 10 || r.p === me.p) send(r, i); }); } finally { sending = false; }
  }
  // The first ten have a line of their own each, which the broker keeps for those who come later; the others are passed on by whoever is here.
  const order = () => [...reps.values()].sort((a, b) => b.b - a.b), tag = r => r.p.slice(0, 6) + r.t % 1e6, send = (r, i) => i < 10 ? Net.keep(SLOT(i), r.m) : Net.pub(T, r.m);
  // Whatever somebody lacks (has = the tags they sent), a few at a time.
  async function spread(skip, has) { let k = 0; for (const [i, r] of order().entries()) if (!has.includes(tag(r)) && !skip.has(r.p + r.t)) { send(r, i); if (++k % 10 === 0) await new Promise(ok => setTimeout(ok, 150)); } }
  const state = () => order().map(tag).join('');
  // On every (re)connection: my own report, which may have been written before there was a line, and the question what I have missed.
  const ask = async () => { Net.pub(T, { t: 'q', v: board ? board.v : 0, h: state() }); hail(true); if (!store('localStorage', 'bc-key')) return; const p = (await self()).p, i = order().findIndex(r => r.p === p); if (i >= 0) send(reps.get(p), i); };
  function hear(m) {
    if (m.t === 'b') return void take(m); if (m.t === 'r') return void report(m); if (m.t === 'i') return void seated(m); if (m.t !== 'q') return; answer(); // somebody came: whoever knows more answers, one is enough
    if (board && m.v < board.v) { heard = 0; setTimeout(() => { if (heard < board.v) { heard = board.v; Net.pub(T, { t: 'b', v: board.v, l: board.l, s: board.s }); } }, 200 + Math.random() * 2600); }
    const has = typeof m.h === 'string' ? m.h : ''; if (order().some(r => !has.includes(tag(r)))) { news = new Set(); setTimeout(() => spread(news, has), 200 + Math.random() * 2600); }
  }
  // Who of those here is one of the first three: they say so with a signature that names their seat (c), so nobody else can wear their frame.
  const seats = new Map(), SEAT = 'seat:'; let badge = null, hailed = false;
  const rank = c => { const p = seats.get(c), i = p ? view.findIndex(r => r.p === p) : -1; return i >= 0 && i < 3 ? i + 1 : 0; };
  async function hail(again) {
    if (!store('localStorage', 'bc-key')) return; const me = await self(), i = view.findIndex(r => r.p === me.p); seats.set(cid, me.p); if (i < 0 || i > 2) { hailed = false; return; } if (hailed && !again) return; hailed = true;
    badge ||= { t: 'i', c: cid, k: me.k, s: b64(await S.sign(SIG, me.s, enc.encode(SEAT + cid))) }; Net.pub(T, badge);
  }
  async function seated(m) {
    if (typeof m.c !== 'string' || !/^[0-9a-f]{12}$/.test(m.c) || m.c === cid || typeof m.k !== 'string' || m.k.length !== 88 || typeof m.s !== 'string' || m.s.length > 100) return;
    try { const raw = un64(m.k), p = await idOf(raw); if (seats.get(m.c) === p || rank(m.c)) return; if (!await S.verify(SIG, await S.importKey('raw', raw, EC, false, ['verify']), un64(m.s), enc.encode(SEAT + m.c))) return; seats.delete(m.c); seats.set(m.c, p); if (seats.size > 300) seats.delete([...seats.keys()].find(c => c !== cid)); } catch { /* not a key */ }
  }
  let hailT = 0; const answer = () => { if (!hailT) hailT = setTimeout(() => { hailT = 0; hail(true); }, 300 + Math.random() * 1200); }; // many may come at once: one answer does

  function ranks() {
    const s = board ? board.a : { r: [], x: [] }, own = new Map(s.r.filter(r => r.p).map(r => [r.p, r])), out = [...reps.values()].map(r => { const o = own.get(r.p); return o && r.q <= o.q ? { ...r, b: o.b } : r; }), names = new Set(out.map(r => r.n));
    out.push(...s.r.filter(r => r.p ? !reps.has(r.p) : !names.has(r.n))); return out.filter(r => r.b > 0 && !s.x.includes(r.p) && !OUT.includes(r.p)).sort((a, b) => b.b - a.b || (a.t || 0) - (b.t || 0));
  }
  const PLAIN = spa.cleanLook({ g: 'm' }), baht = n => n.toLocaleString('en') + ' บาท';
  function draw() {
    const a = view = ranks(); hail(); const off = r => { if (!r.p || typeof Owner === 'undefined' || !Owner.ready()) return []; const b = el('button', '', 'เอาออก'); b.type = 'button'; b.setAttribute('aria-label', `เอา ${r.n} ออกจากอันดับ`); b.addEventListener('click', () => { if (confirm(`เอา ${r.n} ออกจาก Top spender?`)) Owner.ban(r.p); }); return [b]; }; $('#tsKing').replaceChildren(...a.length ? [el('small', '', 'ราชาแห่งการเติม'), el('b', '', a[0].n), el('span', '', baht(a[0].b)), ...off(a[0])] : [el('b', '', 'บัลลังก์ยังว่าง'), el('span', '', 'เติมเงินเป็นคนแรกเพื่อขึ้นนั่ง')]);
    $('#tsList').replaceChildren(...a.slice(1).map((r, i) => { const e = el('li', 'n' + (i + 2)); e.append(el('i', '', i + 2), el('b', '', r.n), el('span', '', baht(r.b)), ...off(r)); return e; })); cv.setAttribute('aria-label', a.length ? `${a[0].n} อันดับ 1 นั่งบนบัลลังก์` : 'บัลลังก์ว่าง');
    folk = a.slice(0, 3).map((r, i) => { const p = spa.person('top' + i, r.n, r.c || PLAIN, [200, 62, 338][i], [352, 361, 367][i]); p.wet = p.sink = 0; p.z = [.43, .2, .185][i]; p.path = []; if (!i) spa.act(p, 'sit'); spa.dress(p.look); return p; }); run();
  }

  /* ----- the hall ----- */
  const gold = (c, x0, y0, x1, y1) => { const g = c.createLinearGradient(x0, y0, x1, y1); [[0, '#8a5200'], [.18, '#f2b632'], [.36, '#fff3b5'], [.55, '#e09a16'], [.78, '#ffdc6b'], [1, '#9a5d04']].forEach(s => g.addColorStop(...s)); return g; };
  const shape = (c, f) => { c.beginPath(); f(c); }, gem = (c, a, b, r, k) => { const g = c.createRadialGradient(a - r * .35, b - r * .4, 0, a, b, r); g.addColorStop(0, '#fff'); g.addColorStop(.3, k[0]); g.addColorStop(1, k[1]); c.fillStyle = g; shape(c, c => c.arc(a, b, r, 0, TAU)); c.fill(); c.strokeStyle = '#7a4700'; c.lineWidth = 1.2; c.stroke(); }, RUBY = ['#ff5a7a', '#9c0030'], SKY = ['#6fd0ff', '#0a4fb0'], LEAF = ['#7af0a8', '#07703a'];
  const star = (c, a, b, r) => { shape(c, c => { c.moveTo(a, b - r); c.quadraticCurveTo(a, b, a + r, b); c.quadraticCurveTo(a, b, a, b + r); c.quadraticCurveTo(a, b, a - r, b); c.quadraticCurveTo(a, b, a, b - r); }); c.fill(); };
  function crown(c, a, b, k) { // its foot at a, b
    c.save(); c.translate(a, b); c.scale(k, k); c.lineJoin = 'round'; shape(c, c => c.ellipse(0, -3, 35, 7, 0, 0, TAU)); c.fillStyle = '#8c1033'; c.fill(); c.fillStyle = gold(c, -40, 0, 40, 0); c.strokeStyle = '#7a4700'; c.lineWidth = 2;
    shape(c, c => { c.moveTo(-35, 2); c.lineTo(-43, -33); c.lineTo(-23, -17); c.lineTo(-13, -43); c.lineTo(0, -21); c.lineTo(13, -43); c.lineTo(23, -17); c.lineTo(43, -33); c.lineTo(35, 2); c.quadraticCurveTo(0, 13, -35, 2); }); c.fill(); c.stroke(); shape(c, c => { c.moveTo(-36, -7); c.quadraticCurveTo(0, 4, 36, -7); }); c.stroke();
    gem(c, -43, -35, 4.5, SKY); gem(c, 43, -35, 4.5, SKY); gem(c, -13, -46, 5, RUBY); gem(c, 13, -46, 5, RUBY); gem(c, 0, 1, 4.6, RUBY); gem(c, -17, -1, 3.4, LEAF); gem(c, 17, -1, 3.4, LEAF); c.restore();
  }
  function build(k) { // everything that stands still, painted once
    const o = el('canvas'); o.width = W * k; o.height = H * k; const c = o.getContext('2d'); c.scale(k, k); c.lineJoin = c.lineCap = 'round'; let g;
    // the throne's back
    const both = f => { for (const m of [-1, 1]) { c.save(); c.translate(200, 0); c.scale(m, 1); f(m); c.restore(); } };
    c.shadowColor = '#ffcf5caa'; c.shadowBlur = 24 * k; c.fillStyle = gold(c, 115, 60, 285, 300); const back = d => c => { c.moveTo(200 - 72 + d, 318); c.lineTo(200 - 82 + d, 130 + d); c.bezierCurveTo(200 - 84 + d, 92 + d, 200 - 44, 88 + d, 200, 58 + d * 1.2); c.bezierCurveTo(200 + 44, 88 + d, 200 + 84 - d, 92 + d, 200 + 82 - d, 130 + d); c.lineTo(200 + 72 - d, 318); c.closePath(); }; shape(c, back(0)); c.fill(); c.shadowBlur = 0; c.strokeStyle = '#7a4700'; c.lineWidth = 2; c.stroke();
    g = c.createRadialGradient(200, 170, 10, 200, 190, 130); g.addColorStop(0, '#e8325a'); g.addColorStop(1, '#7a0a2c'); c.fillStyle = g; shape(c, back(14)); c.fill(); c.stroke(); c.save(); shape(c, back(14)); c.clip(); c.strokeStyle = '#5c062099'; c.lineWidth = 1.6; for (let i = -9; i < 18; i++) { shape(c, c => { c.moveTo(60 + i * 26, 60); c.lineTo(60 + i * 26 + 180, 330); c.moveTo(340 - i * 26, 60); c.lineTo(340 - i * 26 - 180, 330); }); c.stroke(); } for (let r = 0; r < 14; r++) for (let i = 0; i < 12; i++) { const a = 60 + 26 * i + (r % 2) * 13, b = 60 + r * 19.5; g = c.createRadialGradient(a - 1, b - 1, 0, a, b, 3.4); g.addColorStop(0, '#fff6c8'); g.addColorStop(1, '#c98a16'); c.fillStyle = g; shape(c, c => c.arc(a, b, 2.6, 0, TAU)); c.fill(); } c.restore();
    both(() => { c.fillStyle = gold(c, 76, 0, 98, 0); c.strokeStyle = '#7a4700'; c.lineWidth = 1.6; shape(c, c => c.roundRect(76, 126, 15, 206, 6)); c.fill(); c.stroke(); for (const b of [150, 205, 250]) { shape(c, c => c.roundRect(73, b, 21, 8, 4)); c.fill(); c.stroke(); } shape(c, c => c.arc(83.5, 113, 14, 0, TAU)); c.fill(); c.stroke(); gem(c, 83.5, 113, 7, SKY); shape(c, c => { c.moveTo(70, 100); c.bezierCurveTo(58, 74, 34, 92, 46, 104); c.bezierCurveTo(54, 110, 58, 98, 50, 96); }); c.strokeStyle = gold(c, 40, 0, 76, 0); c.lineWidth = 7; c.stroke(); });
    crown(c, 200, 68, 1); gem(c, 200, 88, 9, RUBY);
    // seat, arms and feet
    c.fillStyle = gold(c, 120, 0, 280, 0); c.strokeStyle = '#7a4700'; c.lineWidth = 2; shape(c, c => c.roundRect(118, 306, 164, 26, 8)); c.fill(); c.stroke(); g = c.createLinearGradient(0, 282, 0, 312); g.addColorStop(0, '#ff5a80'); g.addColorStop(1, '#8c1033'); c.fillStyle = g; shape(c, c => c.roundRect(124, 284, 152, 28, 14)); c.fill(); c.stroke(); both(() => { gem(c, 40, 319, 5, LEAF); });
    gem(c, 200, 319, 7, RUBY); both(() => { c.fillStyle = gold(c, 66, 0, 112, 0); shape(c, c => { c.moveTo(72, 262); c.bezierCurveTo(78, 246, 112, 244, 113, 262); c.bezierCurveTo(113, 276, 96, 276, 96, 266); c.lineTo(94, 330); c.quadraticCurveTo(100, 344, 112, 346); c.lineTo(76, 346); c.closePath(); }); c.fill(); c.stroke(); c.fillStyle = '#c21c4a'; shape(c, c => c.ellipse(86, 254, 15, 5, -.12, 0, TAU)); c.fill(); gem(c, 103, 262, 5, RUBY); });
    const front = o; const p = el('canvas'); p.width = o.width; p.height = o.height; const b = p.getContext('2d'); b.scale(k, k); b.lineJoin = 'round';
    // wall, curtains, steps
    g = b.createLinearGradient(0, 330, 0, H); g.addColorStop(0, '#54307c'); g.addColorStop(1, '#2a1248'); b.fillStyle = g; b.fillRect(0, 336, W, H - 336);
    for (let i = 0; i < 3; i++) { const y = 338 + i * 22, w = 125 + i * 25; b.fillStyle = gold(b, 200 - w, 0, 200 + w, 0); shape(b, c => c.roundRect(200 - w, y, w * 2, 7, 3)); b.fill(); g = b.createLinearGradient(0, y + 7, 0, y + 22); g.addColorStop(0, '#fff7ea'); g.addColorStop(1, '#c9b0d8'); b.fillStyle = g; b.fillRect(200 - w + 3, y + 7, w * 2 - 6, 15); const r = 50 + i * 7; b.fillStyle = i % 2 ? '#c21c4a' : '#d32a58'; b.fillRect(200 - r, y, r * 2, 22); b.fillStyle = '#ffd34d'; b.fillRect(200 - r, y, 4, 22); b.fillRect(200 + r - 4, y, 4, 22); }
    b.fillStyle = '#d32a58'; shape(b, c => { c.moveTo(136, 404); c.lineTo(264, 404); c.lineTo(286, H); c.lineTo(114, H); }); b.fill();
    for (const [a, y, k1, k2, k3, n] of [[62, 362, '#f7fbff', '#9fb0c8', '#5a6a86', '2'], [338, 368, '#ffe0bd', '#c97b3c', '#70380e', '3']]) { g = b.createLinearGradient(a - 38, 0, a + 38, 0); g.addColorStop(0, k3); g.addColorStop(.35, k1); g.addColorStop(.7, k2); g.addColorStop(1, k3); b.fillStyle = g; b.strokeStyle = k3; b.lineWidth = 1.5; shape(b, c => c.roundRect(a - 32, y + 6, 64, H - y, 3)); b.fill(); b.stroke(); shape(b, c => c.ellipse(a, y, 42, 9, 0, 0, TAU)); b.fill(); b.stroke(); b.fillStyle = k3; b.font = '700 24px Mali, sans-serif'; b.textAlign = 'center'; b.fillText(n, a, y + 35); }
    for (const m of [0, 1]) { b.save(); if (m) { b.translate(W, 0); b.scale(-1, 1); } for (let i = 0; i < 6; i++) { g = b.createLinearGradient(i * 15, 0, i * 15 + 17, 0); g.addColorStop(0, '#6b0a2a'); g.addColorStop(.45, '#e0335f'); g.addColorStop(1, '#7a0d30'); b.fillStyle = g; const e = 92 - i * 14; shape(b, c => { c.moveTo(i * 17, 0); c.lineTo(i * 17 + 18, 0); c.quadraticCurveTo(i * 12 + 12, 150, i * 4 + 5, 215 - (e > 60 ? 0 : 4)); c.lineTo(i * 4, 215); c.quadraticCurveTo(i * 12, 140, i * 17, 0); }); b.fill(); } g = b.createLinearGradient(0, 215, 0, 330); g.addColorStop(0, '#c12750'); g.addColorStop(1, '#6b0a2a'); b.fillStyle = g; shape(b, c => { c.moveTo(0, 212); c.lineTo(25, 212); c.quadraticCurveTo(40, 270, 32, 338); c.lineTo(0, 338); }); b.fill(); b.fillStyle = gold(b, 0, 0, 30, 0); shape(b, c => c.roundRect(-4, 207, 33, 11, 5)); b.fill(); b.restore(); }
    for (let i = 0; i < 5; i++) { const a = i * 80; g = b.createLinearGradient(0, 0, 0, 44); g.addColorStop(0, '#8c1033'); g.addColorStop(1, '#ee4a74'); b.fillStyle = g; shape(b, c => { c.moveTo(a, 0); c.quadraticCurveTo(a + 40, 74, a + 80, 0); }); b.fill(); b.strokeStyle = '#ffd34d'; b.lineWidth = 3; shape(b, c => { c.moveTo(a, 0); c.quadraticCurveTo(a + 40, 74, a + 80, 0); }); b.stroke(); } b.fillStyle = gold(b, 0, 0, W, 0); b.fillRect(0, 0, W, 6);
    return { front, behind: p, k };
  }
  function robe(c, y) { // a king's robe lies over the throne behind the clothes, which stay as they are
    for (const m of [-1, 1]) { c.save(); c.translate(200, 0); c.scale(m, 1); const f = d => c => { c.moveTo(12, y); c.bezierCurveTo(50 - d, y + 2, 58 - d, y + 50, 66 - d, 330 - d * .4); c.quadraticCurveTo(44, 346 - d, 14, 340 - d); c.closePath(); }; c.fillStyle = '#fffaf0'; shape(c, f(0)); c.fill(); c.strokeStyle = '#c9b8a4'; c.lineWidth = 1; c.stroke(); c.fillStyle = '#2c2030'; for (const [a, b] of [[45, y + 24], [55, y + 52], [60, y + 82], [62, y + 110]]) { shape(c, c => c.ellipse(a, b, 1.5, 3.6, .2, 0, TAU)); c.fill(); } const g = c.createLinearGradient(0, y, 0, 340); g.addColorStop(0, '#d32a58'); g.addColorStop(1, '#6b0a2a'); c.fillStyle = g; shape(c, f(10)); c.fill(); c.restore(); }
  }
  const LIGHTS = Array.from({ length: 26 }, (_, i) => [30 + i * 137.5 % 340, 40 + i * 89.3 % 290, 3 + i % 4 * 1.7, i * 1.7]);
  function paint(dt, t) {
    const k = cv.width / W; if (!room || room.k !== k) room = build(k); x.setTransform(k, 0, 0, k, 0, 0); let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b1055'); g.addColorStop(.6, '#7b2f87'); g.addColorStop(1, '#3b1650'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.save(); x.translate(200, 190); x.rotate(t * .12); for (let i = 0; i < 16; i++) { x.rotate(TAU / 16); g = x.createLinearGradient(0, 0, 0, -270); g.addColorStop(0, i % 2 ? 'rgba(255,226,122,.75)' : 'rgba(255,170,220,.45)'); g.addColorStop(1, 'rgba(255,226,122,0)'); x.fillStyle = g; shape(x, c => { c.moveTo(0, 0); c.lineTo(-26, -270); c.lineTo(26, -270); }); x.fill(); } x.restore(); g = x.createRadialGradient(200, 180, 20, 200, 180, 170); g.addColorStop(0, 'rgba(255,240,180,.75)'); g.addColorStop(1, 'rgba(255,200,90,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.drawImage(room.behind, 0, 0, W, H); x.drawImage(room.front, 0, 0, W, H); const king = folk[0]; for (const p of folk) spa.live(p, dt, t);
    if (king && art) { if (!king.act) spa.act(king, 'sit'); const y = spa.headY(king); robe(x, y + 92); spa.drawPerson(x, king, t); crown(x, 200, y + 20 + Math.sin(t * 2) * .6, 1.08); } if (art) for (const p of folk.slice(1)) spa.drawPerson(x, p, t);
    x.fillStyle = '#fffbe0'; for (const [a, b, r, o] of LIGHTS) { const s = Math.sin(t * 1.9 + o); if (s > 0) { x.globalAlpha = s; star(x, a, b, r * s + 1); } } x.globalAlpha = 1;
  }
  const show = () => on && seen && body.dataset.s === 'games' && !document.hidden;
  let going = false; function frame(now) { if (!show()) { going = false; return; } requestAnimationFrame(frame); if (now - last < 33) return; const dt = Math.min(.06, (now - last) / 1000); last = now; paint(dt, now / 1000); }
  function run() {
    if (!show()) return; const w = Math.round(Math.min(W * 2, cv.clientWidth * Math.min(devicePixelRatio || 1, 2))); if (!w) return; if (cv.width !== w) { cv.width = w; cv.height = Math.round(w * H / W); }
    if (folk.length && !art) spa.chars().then(() => Promise.all(folk.map(p => spa.dress(p.look)))).then(() => { art = true; run(); }).catch(() => 0);
    if (calm) { for (let i = 0; i < 40; i++) folk.forEach(p => spa.live(p, .05, i * .05)); return paint(.05, 1); } if (!going) { going = true; last = 0; requestAnimationFrame(frame); }
  }
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; run(); }, { rootMargin: '80px' }).observe(cv); new MutationObserver(run).observe(body, { attributes: true, attributeFilter: ['data-s'] }); document.addEventListener('visibilitychange', run); new ResizeObserver(run).observe(cv);
  document.addEventListener('board', e => { if (e.detail) take(e.detail, true); draw(); }); // signed on this very device
  return { mine, rank, self, me: () => self().then(m => m.p), start() {
    on = true; draw(); take(store('localStorage', KEY), true); const old = store('localStorage', 'bc-tops'); Promise.all((Array.isArray(old) ? old : []).map(m => report(m, true))).then(draw); Net.on(T, hear, null, ask); for (let i = 0; i < 10; i++) Net.on(SLOT(i), hear); ask();
  } };
};
