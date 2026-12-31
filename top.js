// The Top spender board on the page of games: number one sits on a throne, numbers two and three stand beside it, the rest are listed.
// Everybody who topped up reports the own total, signed with a key of their own, and all pass the reports on: nobody has to wait for the owner. Where the
// owner's device has seen the slips, its signed figures count instead, and it can take somebody off the board.
const Top = ({ cid, $, el, store, spa, calm }) => {
  const OUT = ['d469ab8b0ab63336']; // taken off the board by the owner, whatever their reports say
  const T = 'top', KEY = 'bc-top', cv = $('#tsHall'), x = cv.getContext('2d'), hall = Throne(el), { W, H } = hall, TAU = Math.PI * 2; let board = null, folk = [], on = false, seen = false, room = null, last = 0, heard = 0, art = false;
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
    const a = view = ranks(); hail(); const off = r => { if (!r.p || typeof Owner === 'undefined' || !Owner.ready()) return []; const b = el('button', '', 'เอาออก'); b.type = 'button'; b.setAttribute('aria-label', `เอา ${r.n} ออกจากอันดับ`); b.addEventListener('click', () => { if (confirm(`เอา ${r.n} ออกจาก Top spender?`)) Owner.ban(r.p); }); return [b]; }; $('#tsKing').replaceChildren(...a.length ? [el('small', '', 'ราชาแห่งการโดเนท'), el('b', '', a[0].n), el('span', '', baht(a[0].b)), ...off(a[0])] : [el('b', '', 'บัลลังก์ยังว่าง'), el('span', '', 'โดเนทเป็นคนแรกเพื่อขึ้นนั่ง')]);
    $('#tsList').replaceChildren(...a.slice(1).map((r, i) => { const e = el('li', 'n' + (i + 2)); e.append(el('i', '', i + 2), el('b', '', r.n), el('span', '', baht(r.b)), ...off(r)); return e; })); cv.setAttribute('aria-label', a.length ? `${a[0].n} อันดับ 1 นั่งบนบัลลังก์` : 'บัลลังก์ว่าง');
    folk = a.slice(0, 3).map((r, i) => { const p = spa.person('top' + i, r.n, r.c || PLAIN, [200, 62, 338][i], [392, 401, 407][i]); p.wet = p.sink = 0; p.z = [.43, .2, .185][i]; p.path = []; if (!i) spa.act(p, 'sit'); spa.dress(p.look); return p; }); run();
  }

  /* ----- the hall (drawn in throne.js) ----- */
  const shape = (c, f) => { c.beginPath(); f(c); };
  function robe(c, y) { // a king's robe lies over the throne behind the clothes, which stay as they are
    for (const m of [-1, 1]) { c.save(); c.translate(200, 0); c.scale(m, 1); const f = d => c => { c.moveTo(12, y); c.bezierCurveTo(50 - d, y + 2, 58 - d, y + 50, 66 - d, 370 - d * .4); c.quadraticCurveTo(44, 386 - d, 14, 380 - d); c.closePath(); }; c.fillStyle = '#fffaf0'; shape(c, f(0)); c.fill(); c.strokeStyle = '#c9b8a4'; c.lineWidth = 1; c.stroke(); c.fillStyle = '#2c2030'; for (const [a, b] of [[45, y + 24], [55, y + 52], [60, y + 82], [62, y + 110]]) { shape(c, c => c.ellipse(a, b, 1.5, 3.6, .2, 0, TAU)); c.fill(); } const g = c.createLinearGradient(0, y, 0, 380); g.addColorStop(0, '#d32a58'); g.addColorStop(1, '#6b0a2a'); c.fillStyle = g; shape(c, f(10)); c.fill(); c.restore(); }
  }
  // Whoever is up there is never quite still: they breathe, sway, tilt the head and now and then greet.
  function idle(p, i, t) {
    const a = t + i * 2.3; p.nod = Math.sin(a * .8) * .035 + Math.sin(a * .37) * .02; p.drag = Math.sin(a * 1.1) * .22; p.airy = Math.max(0, Math.sin(a * .6)) * .12;
    if (i) { const w = a % 11 < 2.6; if (w !== !!p.hi) { p.hi = w; spa.act(p, w ? 'wave' : ''); } }
  }
  function sway(p, i, t, f) { const a = t + i * 2.3, y = p.y - (i ? 0 : 20); x.save(); x.translate(p.x, y); x.rotate(Math.sin(a * .9) * (i ? .012 : .016)); x.scale(1 - Math.sin(a * 1.8) * .004, 1 + Math.sin(a * 1.8) * .009); x.translate(-p.x, -y); f(); x.restore(); }
  function paint(dt, t) {
    const k = cv.width / W; if (!room || room.k !== k) room = hall.build(k); x.setTransform(k, 0, 0, k, 0, 0); let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1d0a45'); g.addColorStop(.55, '#7b2f87'); g.addColorStop(1, '#3b1650'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.drawImage(room.behind, 0, 0, W, H);
    x.save(); x.beginPath(); x.rect(0, 0, W, 372); x.clip(); x.globalCompositeOperation = 'lighter'; x.translate(200, 190); x.rotate(t * .1); for (let i = 0; i < 16; i++) { x.rotate(TAU / 16); g = x.createLinearGradient(0, 0, 0, -250); g.addColorStop(0, i % 2 ? 'rgba(255,214,110,.5)' : 'rgba(255,150,210,.3)'); g.addColorStop(1, 'rgba(255,226,122,0)'); x.fillStyle = g; shape(x, c => { c.moveTo(0, 0); c.lineTo(-24, -250); c.lineTo(24, -250); }); x.fill(); } x.restore();
    x.drawImage(room.front, 0, 0, W, H); hall.glow(x, t, room); const king = folk[0]; for (const [i, p] of folk.entries()) { spa.live(p, dt, t); if (!calm) idle(p, i, t); }
    if (king && art) {
      if (!king.act) spa.act(king, 'sit'); const y = spa.headY(king); robe(x, y + 92);
      sway(king, 0, t, () => { spa.drawPerson(x, king, t); const a = Math.sin(t * .7 + king.ph) * .03 - king.nod; x.save(); x.translate(200, y + 88); x.rotate(a); x.translate(-200, -y - 88); g = x.createRadialGradient(200, y - 10, 4, 200, y - 10, 62); g.addColorStop(0, 'rgba(255,240,170,.55)'); g.addColorStop(1, 'rgba(255,220,120,0)'); x.fillStyle = g; x.fillRect(130, y - 74, 140, 130); hall.wear(x, room, 200, y + 15, .86); const s = Math.max(0, Math.sin(t * 2.2)); x.fillStyle = '#fff'; if (s > .2) { hall.star(x, 200, y + 15, s * 11); hall.star(x, 200, y - 52, s * 8); } x.restore(); });
    }
    if (art) for (const [i, p] of folk.entries()) if (i) sway(p, i, t, () => spa.drawPerson(x, p, t)); hall.shine(x, t);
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
  return { who: c => seats.get(c) || '', mine, rank, self, me: () => self().then(m => m.p), start() {
    on = true; draw(); take(store('localStorage', KEY), true); const old = store('localStorage', 'bc-tops'); Promise.all((Array.isArray(old) ? old : []).map(m => report(m, true))).then(draw); Net.on(T, hear, null, ask); for (let i = 0; i < 10; i++) Net.on(SLOT(i), hear); ask();
  } };
};
