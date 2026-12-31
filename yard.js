// In a game room everybody's character walks about, as tall as in the hot spring, on a strip of ground in the game itself.
// Where one stands in front of the board, the cards or a button, it is drawn see-through, and taps go to what is behind. Where the game has no room
// for the strip (and on a phone's chat page) the ground under the chat is used. A tap on the ground walks there.
// Characters are drawn and moved by spa.js; this file only holds the strip of ground. Places travel as 0..1000 across and 0..100 in depth.
const Yard = app => {
  const { $, el, cid, spa, send } = app, mid = $('#mid'), box = $('#yardBox'), cv = $('#yard'), x = cv.getContext('2d'), row = $('#yardActs'), all = new Map(), MAX = 16;
  const ACTS = [['wave', 'ทักทาย'], ['dance', 'เต้น'], ['six', '67'], ['spin', 'หมุน'], ['sit', 'นั่ง'], ['lie', 'นอน']], NAPS = spa.NAPS.map((n, i) => ['lie' + (i + 1), n]), KNOWN = [...ACTS, ...NAPS].map(a => a[0]), rests = a => a === 'sit' || spa.lies(a), // poses that are kept until something else is done
    clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let sentU = 0, sentUAt = 0, cost = 0, host = null, me = null, at = '', w = 0, h = 0, size = .17, deep = 34, ratio = 1, on = false, art = false, last = 0, look = 0, sentT = 0, sentAt = 0, spot = [500, 50], walked = app.store('localStorage', 'bc-yard') === 1;
  const X = v => 30 + v / 1000 * Math.max(1, w - 60), Y = d => h - 5 - deep + d / 100 * deep, unX = p => clamp(Math.round((p - 30) / Math.max(1, w - 60) * 1000), 0, 1000), unY = p => clamp(Math.round((p - h + 5 + deep) / deep * 100), 0, 100);

  // The strip that is in sight: the one in the game, or the ground under the chat.
  function settle() {
    const lane = [...document.querySelectorAll('main .lane')].find(e => e.offsetHeight), to = lane && !app.chatPage() ? lane : mid; if (to !== host) { host?.classList.remove('yards'); host = to; host.classList.add('yards'); host.append(box); row.hidden = true; w = 0; }
    const W = host.clientWidth, H = host.clientHeight; if (!W || H < (host === mid ? 100 : 30)) { w = 0; box.hidden = true; return; } box.hidden = false; cover(); if (W === w && H === hostH && innerHeight === winH) return; winH = innerHeight; measure(W, H); cover();
  }
  let hostH = 0, winH = 0, over = [];
  // What must stay readable behind the characters, in the canvas's own places.
  function cover() {
    const b = cv.getBoundingClientRect(); over = host === mid ? [] : [...document.querySelectorAll('#wTop>*,#wRole>*,#uTop>*,#wrap,#acts button,#left .pl,#uFolk>*,#uMid>*,#uMid .card,#wFolk>*,#wDo button')].map(e => e.getBoundingClientRect()).filter(r => r.width && r.bottom > b.top && r.top < b.bottom).map(r => [r.left - b.left, r.top - b.top, r.width, r.height]);
  }
  function measure(W, H) {
    w = W; hostH = H; size = innerHeight * .24 / 531; if (host === mid) size = Math.min(size, H * .42 / 531); deep = Math.round(host === mid ? Math.min(20, H * .05) : Math.min(26, H * .28)); h = Math.round(size * 531 * 1.12) + deep + 78;
    mid.style.setProperty('--yard', host === mid ? Math.round(size * 531 + deep) + 'px' : '');  ratio = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(w * ratio); cv.height = Math.round(h * ratio); cv.style.height = h + 'px';
    for (const p of people()) { p.x = X(p.to[0]); p.y = Y(p.to[1]); p.wasX = p.x; p.path = []; }
  }
  const people = () => me ? [...all.values(), me] : [...all.values()];
  const join = (c, n, l, to) => { const p = spa.person(c, n, l, X(to[0]), Y(to[1])); p.wet = p.sink = 0; p.z = size; p.quick = 1; p.to = [...to]; return p; };
  function walk(p, to, act) { p.to = [...to]; p.path = [[X(to[0]), Y(to[1])]]; p.act = ''; p.next = act || ''; }

  /* what the others are told: my look and where I am going */
  const clean = m => { if (!m || typeof m !== 'object') return null; const c = spa.cleanLook(m.c), ok = (v, n) => Number.isInteger(v) && v >= 0 && v <= n; return c && ok(m.x, 1000) && ok(m.y, 100) ? { c, x: m.x, y: m.y, a: KNOWN.includes(m.a) ? m.a : '', u: ok(m.u, 10) ? m.u : 0 } : null; };
  const self = () => spa.look() ? { c: spa.look(), x: spot[0], y: spot[1], a: rests(me?.next) ? me.next : rests(me?.act) ? me.act : '', u: me?.want || 0 } : null;
  function tell(a = '') { clearTimeout(sentT); const wait = 350 - (Date.now() - sentAt); if (wait > 0) { sentT = setTimeout(() => tell(a), wait); return; } sentAt = Date.now(); send({ t: 'go', x: spot[0], y: spot[1], a }); }
  function hear(c, m) { const p = all.get(c); if (p && m.t === 'md') return spa.told(p, m.u); const ok = (v, n) => Number.isInteger(v) && v >= 0 && v <= n; if (p && w && ok(m.x, 1000) && ok(m.y, 100)) go(p, m.x, m.y, KNOWN.includes(m.a) ? m.a : ''); }
  function go(p, a, b, act) { if (Math.abs(p.to[0] - a) > 2 || Math.abs(p.to[1] - b) > 2) walk(p, [a, b], act); else if (act) { if (p.path.length) p.next = act; else if (p.act !== act) spa.act(p, act); } else if (rests(p.act)) p.act = ''; }

  // Who is here now, taken from the room twice a second.
  function gather() {
    const id = app.place(), l = spa.look(); if (id !== at) { at = id; all.clear(); me = null; spot = [Math.round(Math.random() < .6 ? 20 + Math.random() * 230 : 700 + Math.random() * 120), Math.round(Math.random() * 100)]; row.hidden = true; }
    $('#yardAct').textContent = l ? 'ท่าทาง' : 'สร้างตัวละคร'; $('#yardAct').setAttribute('aria-expanded', !row.hidden);
    if (!l) me = null; else if (!me) { me = join(cid, app.name(), l, spot); load(l); } else if (me.look !== l) { me.look = l; load(l); app.push(); }
    if (me) { me.n = app.name(); me.gold = app.gold(); if (!walked && !me.say) { me.say = 'แตะพื้นเพื่อเดิน'; me.sayEnd = Infinity; } }
    const here = app.members().filter(m => m.w).slice(0, MAX - 1), ids = new Set(here.map(m => m.c)); for (const k of all.keys()) if (!ids.has(k)) all.delete(k);
    for (const m of here) {
      let p = all.get(m.c); if (!p) { p = join(m.c, m.n, m.w.c, [m.w.x, m.w.y]); p.src = m.w; spa.told(p, m.w.u); all.set(m.c, p); load(p.look); if (rests(m.w.a)) spa.act(p, m.w.a); }
      p.n = m.n; p.gold = m.gold; if (p.src !== m.w) { p.src = m.w; spa.told(p, m.w.u); if (JSON.stringify(p.look) !== JSON.stringify(m.w.c)) { p.look = m.w.c; load(p.look); } if (m.w.a || rests(p.act) || Math.abs(p.to[0] - m.w.x) > 2 || Math.abs(p.to[1] - m.w.y) > 2) go(p, m.w.x, m.w.y, m.w.a); }
    }
  }
  const load = l => spa.dress(l);

  /* drawing */
  function words(s) { const l = ['']; for (const { segment: q } of new Intl.Segmenter('th', { granularity: 'word' }).segment(s)) { if (l[l.length - 1] && x.measureText(l[l.length - 1] + q).width > 175) { if (l.length === 2) { l[1] += '…'; break; } l.push(''); } l[l.length - 1] += q; } return l; }
  function label(p) {
    const y = spa.headY(p); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 12px Anuphan, "Noto Sans Thai", Tahoma, sans-serif'; const tw = Math.min(120, x.measureText(p.n).width) + 16, a = clamp(p.x, tw / 2 + 2, w - tw / 2 - 2);
    x.fillStyle = p === me ? 'rgba(199,47,108,.92)' : 'rgba(40,32,84,.82)'; x.beginPath(); x.roundRect(a - tw / 2, y - 18, tw, 18, 9); x.fill(); x.fillStyle = p.gold ? '#ffe08a' : '#fff'; x.fillText(p.n, a, y - 8.5, 120);
  }
  function bubble(p, now) {
    if (!p.say || now > p.sayEnd) { p.say = ''; return; } x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 14px Anuphan, "Noto Sans Thai", Tahoma, sans-serif'; const l = words(p.say), rank = app.rank(p.c), bw = Math.max(rank ? 76 : 0, Math.min(200, Math.max(...l.map(q => x.measureText(q).width))) + 18), bh = l.length * 18 + 8, y = Math.max(rank ? 24 : 2, spa.headY(p) - (rank ? 34 : 27) - bh), side = bw / 2 + (rank ? 12 : 4), c = clamp(p.x, side, w - side);
    if (rank) spa.plaque(x, rank, c - bw / 2, y, bw, bh, p.x, now / 1000); else { x.fillStyle = '#fff'; x.strokeStyle = '#ffb3cf'; x.lineWidth = 2; x.beginPath(); x.roundRect(c - bw / 2, y, bw, bh, 11); x.fill(); x.stroke(); x.beginPath(); x.moveTo(p.x - 5, y + bh); x.lineTo(p.x + 5, y + bh); x.lineTo(p.x, y + bh + 6); x.fill(); } x.fillStyle = '#333b66'; l.forEach((q, i) => x.fillText(q, c, y + 13.5 + i * 18, 200));
  }
  function frame(now) {
    if (!app.active()) { on = false; all.clear(); me = null; at = ''; x.clearRect(0, 0, cv.width, cv.height); return; }
    requestAnimationFrame(frame); if (document.hidden || !art) { last = now; if (now - look > 500) { look = now; settle(); gather(); } return; } if (now - last < (all.size > 7 ? 45 : cost < 7 && people().some(p => p.walk) ? 12 : 30)) return; // a small picture beside the game: thirty times a second is plenty, more where somebody walks and the device is quick
    const began = performance.now();
    const dt = Math.min(.06, (now - last) / 1000), t = now / 1000; last = now; if (now - look > 500) { look = now; settle(); gather(); } if (!w) return;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(ratio, 0, 0, ratio, 0, 0); const l = people().sort((a, b) => a.y - b.y);
    for (const p of l) { p.wide = w; p.z = size * (.9 + .16 * clamp((p.y - Y(0)) / deep, 0, 1)); spa.live(p, dt, t); p.slide = p.lay ? (clamp(p.x, 235 * p.z, w - 200 * p.z) - p.x) * p.lay : 0; } for (const q of [...l, ...l.map(p => p.pet).filter(Boolean)].sort((a, b) => a.y - b.y)) q.look ? spa.drawPerson(x, q, t) : spa.drawPet(x, q, t); if (over.length) { x.save(); x.beginPath(); for (const r of over) x.rect(...r); x.clip('nonzero'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, 0, w, h); x.restore(); } if (me && me.want !== sentU && now - sentUAt > 450) { sentU = me.want; sentUAt = now; send({ t: 'md', u: sentU }); } for (const p of l) label(p); for (const p of l) bubble(p, now); cost += (performance.now() - began - cost) * .05;
  }
  function start() {
    if (on) return; on = true; last = look = 0; settle(); gather(); requestAnimationFrame(frame);
    if (!art) spa.chars().then(() => art = true).catch(() => 0);
  }

  /* taps and buttons */
  function step(a, b) { if (!me) return; spot = [a, b]; walk(me, spot); row.hidden = true; if (!walked) { walked = true; app.store('localStorage', 'bc-yard', 1); me.say = ''; } tell(); }
  const tap = e => {
    if (!me || !w || host !== e.currentTarget || e.target.closest('button,a,.m,.note')) return; const r = host.getBoundingClientRect(), py = e.clientY - r.bottom + h; if (host === mid && py < Y(0) - 70) return; step(unX(e.clientX - r.left), unY(py));
  };
  for (const e of [mid, ...document.querySelectorAll('main .lane')]) e.addEventListener('click', tap);
  $('#yardAct').addEventListener('click', () => { if (!spa.look()) return spa.edit(false, () => { gather(); app.push(); }); show(row.hidden); });
  $('#yardAct').addEventListener('keydown', e => { const d = { ArrowLeft: -120, ArrowRight: 120 }[e.key]; if (d && me) { e.preventDefault(); step(clamp(spot[0] + d, 0, 1000), spot[1]); } });
  // The poses; lying down asks how first.
  const show = open => { row.hidden = !open; row.classList.remove('nap', 'mood'); $('#yardAct').setAttribute('aria-expanded', open); };
  const pose = a => { show(false); if (!me) return; const up = rests(a) && me.act === a; if (me.path.length) me.next = a; else if (up) me.act = ''; else spa.act(me, a); tell(up ? '' : a); };
  const mood = el('button', '', 'สีหน้า'); mood.type = 'button'; mood.addEventListener('click', () => { row.classList.add('mood'); row.querySelector('.fc').focus({ preventScroll: true }); });
  row.append(mood, ...spa.faceRow('fc', n => { show(false); if (me) spa.pull(me, me.want === n ? 0 : n); }), ...[...ACTS, ...NAPS].map(([a, n]) => { const b = el('button', a !== 'lie' && spa.lies(a) ? 'how' : '', n); b.type = 'button'; if (b.className) b.setAttribute('aria-label', 'นอน' + n); b.addEventListener('click', () => { if (a !== 'lie') return pose(a); if (me && spa.lies(me.act)) return pose(me.act); row.classList.add('nap'); row.querySelector('.how').focus({ preventScroll: true }); }); return b; }), (() => { const b = el('button', 'fit', 'แต่งตัว'); b.type = 'button'; b.addEventListener('click', () => { row.hidden = true; spa.edit(false); }); return b; })());
  new ResizeObserver(() => { if (on) settle(); }).observe($('main'));
  return { start, self, clean, hear, moved: () => { if (on) settle(); }, say(c, s) { const p = c === cid ? me : all.get(c); if (p && !/^\[\[/.test(s)) { p.say = s; p.sayEnd = performance.now() + 3500 + s.length * 50; } }, test: { me: () => me, all, spot: () => spot, X, Y } };
};
