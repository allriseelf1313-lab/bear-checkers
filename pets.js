// The pets: dogs, cats, rabbits and birds that come out of eggs. What there is, how one grows and gets hungry, and how each is drawn (from the pictures in pet/).
// A pet's number is its kind times ten plus 1 to 8: 1 to 3 common, 4 and 5 in between, 6 and 7 rare, 8 very rare. Only the very rare ones shine.
const Pets = (() => {
  const MIN = 6e4, KIND = ['สุนัข', 'แมว', 'กระต่าย', 'นก'], TIER = ['ทั่วไป', 'ปานกลาง', 'หายาก', 'หายากมาก'], ODDS = [74, 20, 5, 1], SURE = 88, GEM = 20, COST = 50, SELL = 20, MOST = 100, WALK = 5, GROW = 10, TOP = 15;
  const NAMES = [
    ['ชิบะ', 'บีเกิล', 'พุดเดิ้ล', 'ฮัสกี้', 'คอร์กี้', 'ปอมขาว', 'ดัลเมเชียน', 'สุนัขเทพสุริยัน'],
    ['แมวส้ม', 'แมวดำ', 'แมวลายเสือเทา', 'แมวสามสี', 'วิเชียรมาศ', 'เปอร์เซียขาว', 'แมวหูพับ', 'แมวเทพจันทรา'],
    ['กระต่ายขาว', 'กระต่ายน้ำตาล', 'กระต่ายเทา', 'กระต่ายหูตก', 'กระต่ายดัตช์', 'กระต่ายแองโกร่า', 'กระต่ายซากุระ', 'กระต่ายเทพดารา'],
    ['นกกระจอก', 'นกแก้วเขียว', 'นกฟ้า', 'นกคอกคาเทล', 'เลิฟเบิร์ด', 'นกฮูกหิมะ', 'นกซากุระ', 'นกฟีนิกซ์รุ้ง']];
  const list = NAMES.flatMap((l, k) => l.map((_, i) => k * 10 + i + 1)), kind = id => Math.floor(id / 10), nth = id => id % 10 - 1, of = id => [0, 0, 0, 1, 1, 2, 2, 3][nth(id)], name = id => NAMES[kind(id)][nth(id)], has = id => list.includes(id);

  /* ---------- growing ---------- */
  // Each level asks for more: five in about a day of good care, fifteen in about ten.
  const NEED = [60, 100, 140, 180, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700], FULL = NEED.reduce((a, b) => a + b, 0), HATCH = 30 * MIN;
  const level = x => { let l = 1; for (const n of NEED) { if (x < n) return [l, x, n]; x -= n; l++; } return [TOP, 1, 1]; }, lv = p => p.e ? 0 : level(p.x)[0], stage = l => l < 1 ? 0 : l < WALK ? 1 : l < GROW ? 2 : l < TOP ? 3 : 4, STAGE = ['ไข่', 'วัยอ่อน', 'วัยซน', 'กำลังโต', 'โตเต็มวัย'];
  // What it needs, and in how many hours each runs empty. Every point given back is a point of experience.
  const CARE = [['f', 'ให้ข้าว', 'อิ่ม', 10, 35], ['w', 'ให้น้ำ', 'น้ำ', 8, 35], ['j', 'เล่นด้วย', 'ความสุข', 12, 25], ['b', 'อาบน้ำ', 'ความสะอาด', 24, 50]];
  const now = (p, k, t) => { const c = CARE.find(c => c[0] === k); return Math.max(0, Math.min(100, p[k] - Math.max(0, t - p.t) / 36e5 / c[3] * 100)); }, all = (p, t) => CARE.map(c => now(p, c[0], t)), sad = (p, t) => !p.e && all(p, t).some(v => v < 25), strike = (p, t) => !p.e && (now(p, 'f', t) <= 0 || now(p, 'w', t) <= 0);
  function settle(p, t) { const v = all(p, t); CARE.forEach((c, i) => p[c[0]] = Math.round(v[i] * 100) / 100); p.t = t; }
  // An egg is only its rarity (r) and when it hatches (e): which animal it is, is drawn as it hatches, so nobody can know before. (k: eggs from the first version knew.)
  const fresh = t => ({ n: '', x: 0, e: 0, f: 40, w: 40, j: 40, b: 60, t }), uid = () => 'e' + Array.from(crypto.getRandomValues(new Uint8Array(6)), v => v.toString(16).padStart(2, '0')).join('');
  function care(p, k, t) { if (p.e) return null; const c = CARE.find(c => c[0] === k), v = now(p, k, t); if (v > 92) return null; const was = lv(p); settle(p, t); p[k] = Math.min(100, p[k] + c[4]); const got = Math.round(p[k] - v); p.x = Math.min(FULL, p.x + got); return { got, was, lv: lv(p) }; }
  const warm = (g, t) => { if (g) g.e = Math.max(t, g.e - MIN); }, eggs = s => Object.keys(s.g).length;
  // s the purse, u the egg's name in s.pet.g
  function hatch(s, u, t, rnd = Math.random) { const g = s.pet.g[u]; if (!g || g.e > t) return null; const l = list.filter(i => of(i) === g.r), id = g.k || l[Math.floor(rnd() * l.length)], isNew = !s.pet.p[id]; delete s.pet.g[u]; if (isNew) s.pet.p[id] = fresh(t); else s.gem += GEM; return { id, isNew, gem: isNew ? 0 : GEM }; }
  function sell(s, u) { if (!s.pet.g[u]) return 0; delete s.pet.g[u]; s.gem += SELL; return SELL; }
  const text = s => typeof s === 'string' ? s.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, 14) : '', num = (v, hi, d) => Number.isFinite(v) && v >= 0 && v <= hi ? v : d;
  function clean(s) {
    const o = { on: 0, p: {}, g: {} }, far = Date.now() + HATCH; for (const id of list) { const q = s?.p?.[id]; if (!q || typeof q !== 'object') continue; if (q.e > 0) { o.g['k' + id] = { r: of(id), e: Math.min(num(q.e, 1e14, far), far), k: id }; continue; } o.p[id] = { n: text(q.n), x: Math.floor(num(q.x, FULL, 0)), e: 0, f: num(q.f, 100, 50), w: num(q.w, 100, 50), j: num(q.j, 100, 50), b: num(q.b, 100, 50), t: Math.min(num(q.t, 1e14, Date.now()), Date.now()) }; }
    if (s?.g && typeof s.g === 'object') for (const [u, q] of Object.entries(s.g).slice(0, MOST * 3)) if (/^(e[0-9a-f]{12}|k\d\d?)$/.test(u) && q && [0, 1, 2, 3].includes(q.r)) o.g[u] = { r: q.r, e: Math.min(num(q.e, 1e14, far) || 1, far), ...(has(q.k) && of(q.k) === q.r ? { k: q.k } : {}) };
    if (o.p[s?.on] && lv(o.p[s.on]) >= WALK) o.on = +s.on; return o;
  }
  // Eggs out of the gacha: s is the purse (tk, gem, hp = tries since the last very rare one, pet).
  function pull(s, n, t = Date.now(), rnd = Math.random) {
    if (s.tk < n * COST || eggs(s.pet) + n > MOST) return null; s.tk -= n * COST; return Array.from({ length: n }, () => { let x = rnd() * 100, r = [3, 2, 1].find(k => (x -= ODDS[k]) < 0) || 0; if (++s.hp >= SURE) r = 3; if (r === 3) s.hp = 0; const u = uid(); s.pet.g[u] = { r, e: t + HATCH }; return { u, r }; });
  }
  // Two devices: nothing that was hatched is ever lost, what both gave is added up, the later one says how hungry it is. An egg that one of them no longer has was hatched or sold there.
  function merge(b, m, t) {
    const old = q => !q || !q.g, raw = [b, m, t], [cb, cm, ct] = raw.map(clean), o = { on: 0, p: {}, g: {} }, B = cb.p, M = cm.p, T = ct.p; for (const id of new Set([...Object.keys(M), ...Object.keys(T), ...Object.keys(B)])) { const x = M[id], y = T[id], z = B[id]; if (!x || !y) { o.p[id] = x || y || z; continue; } const l = x.t > y.t ? x : y; o.p[id] = { ...l, n: z && z.n === x.n ? y.n : x.n || y.n, x: Math.min(FULL, Math.max(x.x, y.x, x.x + y.x - (z ? z.x : Math.min(x.x, y.x)))) }; }
    const side = (c, q) => old(q) ? { ...cb.g, ...c.g } : c.g, G = side(cm, m), H = side(ct, t); for (const u of new Set([...Object.keys(G), ...Object.keys(H)])) { const x = G[u], y = H[u]; if (x && y) o.g[u] = { ...x, e: Math.min(x.e, y.e) }; else if (!cb.g[u] && !(x || y).k) o.g[u] = x || y; else if (!cb.g[u] && !o.p[(x || y).k]) o.g[u] = x || y; }
    o.on = cb.on === cm.on ? ct.on : cm.on; if (!o.p[o.on]) o.on = 0; return o;
  }
  // The one that walks along, as it is told to others: [number, level, name]
  const tag = v => Array.isArray(v) && has(v[0]) && Number.isInteger(v[1]) && v[1] >= WALK && v[1] <= TOP ? [v[0], v[1], text(v[2])] : null;
  const walker = (s, t = Date.now()) => { const p = s.p[s.on]; return p && lv(p) >= WALK && !strike(p, t) ? [s.on, lv(p), p.n || name(s.on)] : null; };

  /* ---------- drawing ---------- */
  // Every pet is a small model with real fur, photographed in 15 poses at each of its four ages (pet/<number>-<age>.webp, 4 by 4, 288 px each, 320 from the third age on).
  // In a sheet: 0 eyes open, 1 shut, 2 mouth half open, 3 smiling a little, 4 smiling, 5 sad, 6 asleep, 7-14 one round of steps.
  const TAU = Math.PI * 2, SCALE = id => kind(id) === 2 ? id === 24 ? [1.85, .76, 0] : [1.95, .86, 0] : kind(id) === 3 ? [1.55, .55, -.03] : [1.74, .7, 0], SIZE = [0, .7, .85, .9, .95], WIDE = [0, 1, 1, 1.1, 1.27];
  const files = new Map(), load = f => { let i = files.get(f); if (!i) { i = new Image(); i.decoding = 'async'; i.onerror = () => setTimeout(() => files.delete(f), 5000); i.src = mark(`pet/${f}.webp`); files.set(f, i); } return i.complete && i.naturalWidth ? i : null; };
  const star4 = (x, a, b, r) => { x.beginPath(); x.moveTo(a, b - r); x.quadraticCurveTo(a, b, a + r, b); x.quadraticCurveTo(a, b, a, b + r); x.quadraticCurveTo(a, b, a - r, b); x.quadraticCurveTo(a, b, a, b - r); x.fill(); }, oval = (x, a, b, r, q) => { x.beginPath(); x.ellipse(a, b, r, q, 0, 0, TAU); };
  // How wide the picture of a pet is, where the middle of its head is above its feet, how big the head is, and how far one round of steps takes it.
  const wide = (id, st) => SCALE(id)[0] * WIDE[st] * SIZE[st] * 150, head = (id, st) => { const d = wide(id, st), k = kind(id); return [d * .14, d * [0, .48, .51, .55, .54][st] * (k > 1 ? .87 : 1), d * .2]; }, stride = st => [0, 48, 66, 88, 108][st];
  // Faces do not jump: for somebody that is drawn again and again (o.who) the mouth opens and closes and the eyes shut a little at a time.
  const faces = new WeakMap(), to = (v, w, s) => v < w ? Math.min(w, v + s) : Math.max(w, v - s);
  function face(o, mood, t) {
    const goal = { h: mood === 'happy' ? 1 : 0, e: mood === 'eat' ? 1 : 0, s: mood === 'sad' ? 1 : 0, z: mood === 'sleep' ? 1 : 0, b: o.blink && !mood ? 1 : 0 }; if (!o.who) return goal; let f = faces.get(o.who); if (!f) faces.set(o.who, f = { ...goal, t }); const dt = Math.max(0, Math.min(.1, t - f.t)); f.t = t; for (const [k, s] of [['h', .3], ['e', .25], ['s', .35], ['z', .5], ['b', .07]]) f[k] = to(f[k], goal[k], dt / s); return f;
  }
  // id, st = 1 baby, 2 young, 3 growing, 4 grown; o: t time, walk 0..1, step, mood '' | happy | sad | eat | sleep, blink, who. The feet stand on 0,0; a grown one is about 230 high and looks to the right.
  function draw(x, id, st, o = {}) {
    if (!has(id)) return; const { t = 0, walk = 0, step = t * 9, mood = '' } = o, z = SIZE[st], k = kind(id), going = walk > .22, hop = k > 1 ? 1 : .18, up = walk * Math.abs(Math.sin(step)) * 13 * hop, top = of(id) === 3 && !o.plain, img = load(`${id}-${st}`), breath = going ? 0 : Math.sin(t * 2.2) * .011, f = face(o, mood, t), body = [0, 1, 1, 1.1, 1.2][st];
    x.save(); x.scale(z, z); x.fillStyle = 'rgba(20,10,40,.24)'; oval(x, -4, -3, (k === 3 ? 48 : 74) * body * (1 - up / 110), (k === 3 ? 12 : 17) * body); x.fill(); if (top) glow(x, id, t, false);
    if (img) {
      let show = [[going ? 7 + Math.floor((step / TAU * 8 % 8 + 8) % 8) : 0, 1]]; const add = (n, a) => { if (a > .97) show = [[n, 1]]; else if (a > .03) show.push([n, a]); };
      if (!going) { const chew = f.e * (.5 - .5 * Math.cos(t * 9)); add(5, f.s); add(2, chew); add(3, Math.min(1, f.h * 2)); add(4, f.h * 2 - 1); add(1, f.b); add(6, f.z); }
      const [s, cz, cx] = SCALE(id), d = s * 150 * WIDE[st], F = img.naturalWidth / 4, a = x.globalAlpha; x.translate(0, -up); x.rotate(f.e * (.05 + Math.sin(t * 9) * .02)); x.scale(1 - breath * .5, 1 + breath); x.imageSmoothingQuality = 'high'; for (const [n, v] of show) { x.globalAlpha = a * v; x.drawImage(img, n % 4 * F, Math.floor(n / 4) * F, F, F, -d / 2 + cx * 150, -d / 2 - cz * WIDE[st] * 148, d, d); } x.globalAlpha = a;
    } x.restore(); if (top) { x.save(); x.scale(z * body, z * body); glow(x, id, t, true); x.restore(); }
  }
  // Only the very rare: light behind it, glitter around it.
  function glow(x, id, t, front) {
    const c = [['#fff3a8', '#ffb52e'], ['#d9c8ff', '#8a5cff'], ['#d4faff', '#4fc3ff'], ['#ffd0f0', '#ff8a4a']][kind(id)]; x.save();
    if (!front) { x.globalCompositeOperation = 'lighter'; const r = 165 + Math.sin(t * 2) * 8, g = x.createRadialGradient(0, -95, 10, 0, -95, r); g.addColorStop(0, c[1] + '99'); g.addColorStop(.5, c[1] + '48'); g.addColorStop(1, c[1] + '00'); x.fillStyle = g; x.fillRect(-r, -95 - r, r * 2, r * 2); }
    for (let i = front ? 0 : 7; i < (front ? 7 : 15); i++) { const u = (t * (.22 + i % 3 * .06) + i * .37) % 1, a = i * 2.4 + t * .5, r = 78 + i % 4 * 15, k = Math.sin(u * Math.PI); x.globalAlpha = k; x.fillStyle = i % 3 ? c[0] : '#fff'; star4(x, Math.cos(a) * r, -30 - u * 150 + Math.sin(a) * 16, 5 + 10 * k * (i % 2 ? 1 : .6)); }
    x.restore();
  }
  // The egg: its colour tells the rarity r, nothing tells the animal. k: how far it is, 0 to 1 (cracks from .6); shake: turned a little
  function egg(x, r, { t = 0, k = 0, shake = 0 } = {}) {
    const top = r === 3, img = load('g' + r), d = 1.34 * 142; x.save(); x.lineJoin = x.lineCap = 'round'; x.fillStyle = 'rgba(20,10,40,.26)'; oval(x, 0, -2, 52, 12); x.fill(); if (top) glow(x, 8, t, false); x.rotate(shake); if (img) x.drawImage(img, -d / 2, -d / 2 - .55 * 140, d, d);
    if (k > .6) for (const [c, w, o] of [['rgba(255,255,255,.75)', 2.5, 2], ['#5b3a2e', 3, 0]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); const P = [[-50, -72], [-36, -86], [-22, -68], [-6, -92], [10, -70], [26, -88], [38, -68], [51, -78]], n = Math.ceil((k - .6) / .4 * 7) + 1; P.slice(0, n).forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b + o)); x.stroke(); } x.restore(); if (top) glow(x, 8, t, true);
  }
  // Still pictures: of a pet at an age, of an egg by its rarity
  const still = f => { const i = new Image(); i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; i.src = mark(`pet/${f}.webp`); return i; }, pic = (id, st = 4) => still(`t${id}-${st}`), eggPic = r => still('g' + r);
  return { list, KIND, TIER, ODDS, SURE, GEM, WALK, GROW, TOP, wide, head, stride, STAGE, CARE, NEED, FULL, HATCH, has, kind, of, name, level, lv, stage, now, all, sad, strike, care, warm, hatch, fresh, text, clean, pull, merge, tag, walker, draw, egg, eggPic, pic, load, COST, SELL, MOST, eggs, sell };
})();
