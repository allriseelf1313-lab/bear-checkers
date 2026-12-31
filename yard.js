// The living room of a game room: a page of its own beside the game and the chat, so that nothing stands in front of the board. Everybody's character walks about in
// it, sits on the sofa and the armchairs, and what is said in the chat appears above the heads.
// Characters are drawn and moved by spa.js; this file only holds the room. Places travel as 0..1000 across and 0..100 in depth; everything here is measured in the
// picture's own pixels (lounge/day.webp, 1600 x 1100, made with server/pets3d/lounge.py), of which a part is in sight that follows my character.
const Yard = app => {
  const { $, el, cid, spa, send } = app, page = $('#lounge'), box = $('#yardBox'), cv = $('#yard'), x = cv.getContext('2d'), row = $('#yardActs'), all = new Map(), MAX = 16, W = 1600, H = 1100;
  const ACTS = [['wave', 'ทักทาย'], ['dance', 'เต้น'], ['six', '67'], ['spin', 'หมุน'], ['sit', 'นั่ง'], ['lie', 'นอน']], NAPS = spa.NAPS.map((n, i) => ['lie' + (i + 1), n]), KNOWN = [...ACTS, ...NAPS].map(a => a[0]), rests = a => a === 'sit' || spa.lies(a), // poses that are kept until something else is done
    clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const SEATS = [[264, 638], [551, 600], [717, 600], [884, 600], [1050, 600], [1336, 638]]; // the front edge of each cushion
  let sentU = 0, sentUAt = 0, cost = 0, me = null, at = '', w = 0, h = 0, S = .5, cam = 0, ratio = 1, on = false, art = false, last = 0, look = 0, sentT = 0, sentAt = 0, spot = [500, 50], walked = app.store('localStorage', 'bc-yard') === 1, bg = null, bgOf = '';
  const X = v => 90 + v / 1000 * 1420, Y = d => 755 + d / 100 * 315, unX = p => clamp(Math.round((p - 90) / 1.42), 0, 1000), unY = p => clamp(Math.round((p - 755) / 3.15), 0, 100), size = y => .5 + .2 * clamp((y - 755) / 315, 0, 1);
  // Somebody sits on a seat when resting exactly in front of it.
  const chair = p => p.to[1] === 0 ? SEATS.find(s => unX(s[0]) === p.to[0]) : null, seated = p => p.act === 'sit' && !p.path.length && chair(p);

  function settle() {
    if (!app.shown()) { w = 0; return; } const b = box.getBoundingClientRect(), a = Math.round(b.width), c = Math.round(b.height), r = Math.min(devicePixelRatio || 1, 2); if (a < 40 || c < 40) { w = 0; return; } paper(); if (a === w && c === h && r === ratio) return;
    const back = !w; w = a; h = c; ratio = r; cv.width = Math.round(w * ratio); cv.height = Math.round(h * ratio); S = Math.max(w / W, h / H);
    if (back) for (const p of people()) { p.x = X(p.to[0]); p.y = Y(p.to[1]); p.wasX = p.x; p.path = []; if (p.next) { spa.act(p, p.next); p.next = ''; } p.rest = seated(p) ? 1 : 0; } cam = aim();
  }
  const aim = () => clamp((me ? me.x : W / 2) - w / S / 2, 0, Math.max(0, W - w / S));
  function paper() { const t = new Date().getHours(), n = t >= 18 || t < 6 ? 'night' : 'day'; if (n === bgOf) return; bgOf = n; const i = new Image(); i.onload = () => { if (bgOf === n) bg = i; }; i.src = `lounge/${n}.webp?v=20261231-70`; }
  const people = () => me ? [...all.values(), me] : [...all.values()];
  const join = (c, n, l, to) => { const p = spa.person(c, n, l, X(to[0]), Y(to[1])); p.wet = p.sink = 0; p.z = size(p.y); p.quick = 1.5; p.wide = W; p.rest = 0; p.to = [...to]; return p; };
  function walk(p, to, act) { p.to = [...to]; if (!w) { p.x = X(to[0]); p.y = Y(to[1]); p.path = []; p.act = ''; if (act) spa.act(p, act); return; } p.path = [[X(to[0]), Y(to[1])]]; p.act = ''; p.next = act || ''; }

  /* what the others are told: my look and where I am going */
  const clean = m => { if (!m || typeof m !== 'object') return null; const c = spa.cleanLook(m.c), ok = (v, n) => Number.isInteger(v) && v >= 0 && v <= n; return c && ok(m.x, 1000) && ok(m.y, 100) ? { c, x: m.x, y: m.y, a: KNOWN.includes(m.a) ? m.a : '', u: ok(m.u, 10) ? m.u : 0 } : null; };
  const self = () => spa.look() ? { c: spa.look(), x: spot[0], y: spot[1], a: rests(me?.next) ? me.next : rests(me?.act) ? me.act : '', u: me?.want || 0 } : null;
  function tell(a = '') { clearTimeout(sentT); const wait = 350 - (Date.now() - sentAt); if (wait > 0) { sentT = setTimeout(() => tell(a), wait); return; } sentAt = Date.now(); send({ t: 'go', x: spot[0], y: spot[1], a }); }
  function hear(c, m) { const p = all.get(c); if (p && m.t === 'md') return spa.told(p, m.u); const ok = (v, n) => Number.isInteger(v) && v >= 0 && v <= n; if (p && ok(m.x, 1000) && ok(m.y, 100)) go(p, m.x, m.y, KNOWN.includes(m.a) ? m.a : ''); }
  function go(p, a, b, act) { if (Math.abs(p.to[0] - a) > 2 || Math.abs(p.to[1] - b) > 2) walk(p, [a, b], act); else if (act) { if (p.path.length) p.next = act; else if (p.act !== act) spa.act(p, act); } else if (rests(p.act)) p.act = ''; }

  // Who is here now, taken from the room twice a second.
  function gather() {
    const id = app.place(), l = spa.look(); if (id !== at) { at = id; all.clear(); me = null; spot = [200 + Math.round(Math.random() * 600), 10 + Math.round(Math.random() * 80)]; }
    $('#yardAct').hidden = !!l; row.hidden = !l;
    if (!l) me = null; else if (!me) { me = join(cid, app.name(), l, spot); load(l); } else if (me.look !== l) { me.look = l; load(l); app.push(); }
    if (me) { me.n = app.name(); me.gold = app.gold(); me.salt = app.salt(); if (!walked && !me.say) { me.say = 'แตะพื้นเพื่อเดิน แตะโซฟาเพื่อนั่ง'; me.sayEnd = Infinity; } }
    const here = app.members().filter(m => m.w).slice(0, MAX - 1), ids = new Set(here.map(m => m.c)); for (const k of all.keys()) if (!ids.has(k)) all.delete(k);
    for (const m of here) {
      let p = all.get(m.c); if (!p) { p = join(m.c, m.n, m.w.c, [m.w.x, m.w.y]); p.src = m.w; spa.told(p, m.w.u); all.set(m.c, p); load(p.look); if (rests(m.w.a)) spa.act(p, m.w.a); }
      p.n = m.n; p.gold = m.gold; p.salt = m.salt; if (p.src !== m.w) { p.src = m.w; spa.told(p, m.w.u); if (JSON.stringify(p.look) !== JSON.stringify(m.w.c)) { p.look = m.w.c; load(p.look); } if (m.w.a || rests(p.act) || Math.abs(p.to[0] - m.w.x) > 2 || Math.abs(p.to[1] - m.w.y) > 2) go(p, m.w.x, m.w.y, m.w.a); }
    }
  }
  const load = l => spa.dress(l);

  /* drawing */
  function words(s) { const l = ['']; for (const { segment: q } of new Intl.Segmenter('th', { granularity: 'word' }).segment(s)) { if (l[l.length - 1] && x.measureText(l[l.length - 1] + q).width > 175) { if (l.length === 2) { l[1] += '…'; break; } l.push(''); } l[l.length - 1] += q; } return l; }
  // Names and words are written in the size of the screen, whatever the size of the room.
  const place = p => [(p.x + (p.slide || 0) - cam) * S, (spa.headY(p) - (H - h / S)) * S];
  function label(p) {
    const [px, y] = place(p); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 12px Anuphan, "Noto Sans Thai", Tahoma, sans-serif'; const tw = Math.min(120, x.measureText(p.n).width) + 16; if (px < -30 || px > w + 30) return; const a = clamp(px, tw / 2 + 2, w - tw / 2 - 2);
    x.fillStyle = p === me ? 'rgba(199,47,108,.92)' : 'rgba(40,32,84,.82)'; x.beginPath(); x.roundRect(a - tw / 2, y - 18, tw, 18, 9); x.fill(); x.fillStyle = p.gold ? '#ffe08a' : '#fff'; x.fillText(p.n, a, y - 8.5, 120); const top = app.rank(p.c); p.over = p.salt ? spa.titled(x, a, y - 20, true) : 0; if (top) p.over += spa.honour(x, top, clamp(px, 78, w - 78), y - 21 - p.over, .7, performance.now() / 1000);
  }
  function bubble(p, now) {
    if (!p.say || now > p.sayEnd) { p.say = ''; return; } const [px, hy] = place(p); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 14px Anuphan, "Noto Sans Thai", Tahoma, sans-serif'; const l = words(p.say), rank = app.rank(p.c), bw = Math.max(rank ? 76 : 0, Math.min(200, Math.max(...l.map(q => x.measureText(q).width))) + 18), bh = l.length * 18 + 8, y = Math.max(rank ? 24 : 2, hy - (rank ? 34 : 27) - (p.over || 0) - bh), side = bw / 2 + (rank ? 12 : 4), c = clamp(px, side, w - side);
    if (rank) spa.plaque(x, rank, c - bw / 2, y, bw, bh, clamp(px, 8, w - 8), now / 1000); else { const q = clamp(px, c - bw / 2 + 14, c + bw / 2 - 14); x.fillStyle = '#fff'; x.strokeStyle = '#ffb3cf'; x.lineWidth = 2; x.beginPath(); x.roundRect(c - bw / 2, y, bw, bh, 11); x.fill(); x.stroke(); x.beginPath(); x.moveTo(q - 5, y + bh); x.lineTo(q + 5, y + bh); x.lineTo(q, y + bh + 6); x.fill(); } x.fillStyle = '#333b66'; l.forEach((q, i) => x.fillText(q, c, y + 13.5 + i * 18, 200));
  }
  function frame(now) {
    if (!app.active()) { on = false; all.clear(); me = null; at = ''; w = 0; return; }
    requestAnimationFrame(frame); if (now - look > 500) { look = now; settle(); gather(); } if (document.hidden || !w || !bg) { last = now; return; } if (now - last < (all.size > 7 ? 45 : cost < 7 && people().some(p => p.walk) ? 12 : 30)) return; // thirty times a second is plenty, more where somebody walks and the device is quick
    const began = performance.now(), dt = Math.min(.06, (now - last) / 1000), t = now / 1000, top = H - h / S; last = now;
    x.setTransform(ratio * S, 0, 0, ratio * S, -cam * S * ratio, -top * S * ratio); x.drawImage(bg, 0, 0, W, H);
    if (bgOf === 'night') { const g = x.createRadialGradient(1480, 520, 10, 1480, 560, 330); g.addColorStop(0, `rgba(255,170,70,${.2 + .06 * Math.sin(t * 7) + .04 * Math.sin(t * 13.3)})`); g.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = g; x.fillRect(1100, 200, 500, 700); }
    if (art) {
      const l = people(); for (const p of l) {
        p.z = size(p.y); const s = seated(p); p.on = s ? 1 : 0; p.rest = clamp((p.rest || 0) + dt * (s ? 5 : -6), 0, 1); if (s) p.seat = s; spa.live(p, dt, t); p.slide = p.lay ? (clamp(p.x, 235 * p.z, W - 200 * p.z) - p.x) * p.lay : 0;
        p.floor = p.y; if (p.rest && p.seat) { const k = p.rest * p.rest * (3 - 2 * p.rest); p.y += (p.seat[1] - p.y) * k; }
      }
      for (const q of [...l, ...l.map(p => p.pet).filter(Boolean)].sort((a, b) => (a.floor ?? a.y) - (b.floor ?? b.y))) q.look ? spa.drawPerson(x, q, t) : spa.drawPet(x, q, t);
      cam += (aim() - cam) * (1 - Math.exp(-dt * 3)); x.setTransform(ratio, 0, 0, ratio, 0, 0); for (const p of l) label(p); for (const p of l) bubble(p, now); for (const p of l) p.y = p.floor;
    }
    if (me && me.want !== sentU && now - sentUAt > 450) { sentU = me.want; sentUAt = now; send({ t: 'md', u: sentU }); } cost += (performance.now() - began - cost) * .05;
  }
  function start() {
    if (on) return; on = true; last = look = 0; settle(); gather(); requestAnimationFrame(frame);
    if (!art) spa.chars().then(() => art = true).catch(() => 0);
  }

  /* taps and buttons */
  function step(a, b, act = '') { if (!me) return; spot = [a, b]; walk(me, spot, act); show(); if (!walked) { walked = true; app.store('localStorage', 'bc-yard', 1); me.say = ''; } tell(act); }
  cv.addEventListener('click', e => {
    if (!me || !w) return; const r = cv.getBoundingClientRect(), a = (e.clientX - r.left) / S + cam, b = (e.clientY - r.top) / S + H - h / S, taken = new Set([...all.values()].filter(p => p.act === 'sit' || p.next === 'sit').map(chair)), s = b < 740 && b > 420 && SEATS.some(s => Math.abs(s[0] - a) < 95) && SEATS.filter(s => Math.abs(s[0] - a) < 420 && !taken.has(s)).sort((c, d) => Math.abs(c[0] - a) - Math.abs(d[0] - a))[0];
    if (s) { if (seated(me) !== s) step(unX(s[0]), 0, 'sit'); } else step(unX(a), unY(b));
  });
  $('#yardAct').addEventListener('click', () => spa.edit(false, () => { gather(); app.push(); }));
  cv.addEventListener('keydown', e => { const d = { ArrowLeft: [-90, 0], ArrowRight: [90, 0], ArrowUp: [0, -25], ArrowDown: [0, 25] }[e.key]; if (d && me) { e.preventDefault(); step(clamp(spot[0] + d[0], 0, 1000), clamp(spot[1] + d[1], 0, 100)); } });
  // The poses; lying down asks how first.
  const show = () => row.classList.remove('nap', 'mood');
  const pose = a => { show(); if (!me) return; const up = rests(a) && me.act === a; if (me.path.length) me.next = a; else if (up) me.act = ''; else spa.act(me, a); tell(up ? '' : a); };
  const mood = el('button', '', 'สีหน้า'); mood.type = 'button'; mood.addEventListener('click', () => { row.classList.add('mood'); row.querySelector('.fc').focus({ preventScroll: true }); });
  row.append(mood, ...spa.faceRow('fc', n => { show(); if (me) spa.pull(me, me.want === n ? 0 : n); }), ...[...ACTS, ...NAPS].map(([a, n]) => { const b = el('button', a !== 'lie' && spa.lies(a) ? 'how' : '', n); b.type = 'button'; if (b.className) b.setAttribute('aria-label', 'นอน' + n); b.addEventListener('click', () => { if (a !== 'lie') return pose(a); if (me && spa.lies(me.act)) return pose(me.act); row.classList.add('nap'); row.querySelector('.how').focus({ preventScroll: true }); }); return b; }), (() => { const b = el('button', 'fit', 'แต่งตัว'); b.type = 'button'; b.addEventListener('click', () => spa.edit(false)); return b; })());
  new ResizeObserver(() => { if (on) settle(); }).observe(box);
  return { start, self, clean, hear, moved: () => { if (on) settle(); }, say(c, s) { const p = c === cid ? me : all.get(c); if (p && !/^\[\[/.test(s)) { p.say = s; p.sayEnd = performance.now() + 3500 + s.length * 50; } }, test: { me: () => me, all, spot: () => spot, X, Y, SEATS, chair, seated, view: () => ({ w, h, S, cam }) } };
};
