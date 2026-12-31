// The pets: dogs, cats, rabbits and birds that come out of eggs. What there is, how one grows and gets hungry, and how each is drawn (from the pictures in pet/).
// A pet's number is its kind times ten plus 1 to 8: 1 to 3 common, 4 and 5 in between, 6 and 7 rare, 8 very rare. Only the very rare ones shine.
const Pets = (() => {
  const MIN = 6e4, KIND = ['สุนัข', 'แมว', 'กระต่าย', 'นก'], TIER = ['ทั่วไป', 'ปานกลาง', 'หายาก', 'หายากมาก'], ODDS = [74, 20, 5, 1], SURE = 88, GEM = 20, WALK = 5, TOP = 15;
  const NAMES = [
    ['ชิบะ', 'บีเกิล', 'พุดเดิ้ล', 'ฮัสกี้', 'คอร์กี้', 'ปอมขาว', 'ดัลเมเชียน', 'สุนัขเทพสุริยัน'],
    ['แมวส้ม', 'แมวดำ', 'แมวลายเสือเทา', 'แมวสามสี', 'วิเชียรมาศ', 'เปอร์เซียขาว', 'แมวหูพับ', 'แมวเทพจันทรา'],
    ['กระต่ายขาว', 'กระต่ายน้ำตาล', 'กระต่ายเทา', 'กระต่ายหูตก', 'กระต่ายดัตช์', 'กระต่ายแองโกร่า', 'กระต่ายซากุระ', 'กระต่ายเทพดารา'],
    ['นกกระจอก', 'นกแก้วเขียว', 'นกฟ้า', 'นกคอกคาเทล', 'เลิฟเบิร์ด', 'นกฮูกหิมะ', 'นกซากุระ', 'นกฟีนิกซ์รุ้ง']];
  const list = NAMES.flatMap((l, k) => l.map((_, i) => k * 10 + i + 1)), kind = id => Math.floor(id / 10), nth = id => id % 10 - 1, of = id => [0, 0, 0, 1, 1, 2, 2, 3][nth(id)], name = id => NAMES[kind(id)][nth(id)], has = id => list.includes(id);

  /* ---------- growing ---------- */
  // Each level asks for more: five in about a day of good care, fifteen in about ten.
  const NEED = [60, 100, 140, 180, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700], FULL = NEED.reduce((a, b) => a + b, 0), HATCH = 30 * MIN;
  const level = x => { let l = 1; for (const n of NEED) { if (x < n) return [l, x, n]; x -= n; l++; } return [TOP, 1, 1]; }, lv = p => p.e ? 0 : level(p.x)[0], stage = l => l < 1 ? 0 : l < WALK ? 1 : l < TOP ? 2 : 3, STAGE = ['ไข่', 'วัยอ่อน', 'กำลังโต', 'โตเต็มวัย'];
  // What it needs, and in how many hours each runs empty. Every point given back is a point of experience.
  const CARE = [['f', 'ให้ข้าว', 'อิ่ม', 10, 35], ['w', 'ให้น้ำ', 'น้ำ', 8, 35], ['j', 'เล่นด้วย', 'ความสุข', 12, 25], ['b', 'อาบน้ำ', 'ความสะอาด', 24, 50]];
  const now = (p, k, t) => { const c = CARE.find(c => c[0] === k); return Math.max(0, Math.min(100, p[k] - Math.max(0, t - p.t) / 36e5 / c[3] * 100)); }, all = (p, t) => CARE.map(c => now(p, c[0], t)), sad = (p, t) => !p.e && all(p, t).some(v => v < 25), strike = (p, t) => !p.e && (now(p, 'f', t) <= 0 || now(p, 'w', t) <= 0);
  function settle(p, t) { const v = all(p, t); CARE.forEach((c, i) => p[c[0]] = Math.round(v[i] * 100) / 100); p.t = t; }
  const born = t => ({ n: '', x: 0, e: t + HATCH, f: 40, w: 40, j: 40, b: 60, t });
  function care(p, k, t) { if (p.e) return null; const c = CARE.find(c => c[0] === k), v = now(p, k, t); if (v > 92) return null; const was = lv(p); settle(p, t); p[k] = Math.min(100, p[k] + c[4]); const got = Math.round(p[k] - v); p.x = Math.min(FULL, p.x + got); return { got, was, lv: lv(p) }; }
  const warm = (p, t) => { if (p.e) p.e = Math.max(t, p.e - MIN); }, hatch = (p, t) => { if (!p.e || p.e > t) return false; Object.assign(p, { e: 0, x: 0, f: 40, w: 40, j: 40, b: 60, t }); return true; };
  const text = s => typeof s === 'string' ? s.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, 14) : '', num = (v, hi, d) => Number.isFinite(v) && v >= 0 && v <= hi ? v : d;
  function clean(s) { const o = { on: 0, p: {} }; for (const id of list) { const q = s?.p?.[id]; if (!q || typeof q !== 'object') continue; o.p[id] = { n: text(q.n), x: Math.floor(num(q.x, FULL, 0)), e: Math.min(num(q.e, 1e14, 0), Date.now() + HATCH), f: num(q.f, 100, 50), w: num(q.w, 100, 50), j: num(q.j, 100, 50), b: num(q.b, 100, 50), t: Math.min(num(q.t, 1e14, Date.now()), Date.now()) }; } if (o.p[s?.on] && lv(o.p[s.on]) >= WALK) o.on = +s.on; return o; }
  // Eggs out of the gacha: s is the purse (tk, gem, hp = tries since the last very rare one, pet).
  function pull(s, n, t = Date.now(), rnd = Math.random) {
    if (s.tk < n) return null; s.tk -= n; return Array.from({ length: n }, () => { let r = rnd() * 100, k = [3, 2, 1].find(k => (r -= ODDS[k]) < 0) || 0; if (++s.hp >= SURE) k = 3; if (k === 3) s.hp = 0; const l = list.filter(i => of(i) === k), id = l[Math.floor(rnd() * l.length)], isNew = !s.pet.p[id]; if (isNew) s.pet.p[id] = born(t); else s.gem += GEM; return { id, isNew, gem: isNew ? 0 : GEM }; });
  }
  // Two devices: nothing that was hatched is ever lost, what both gave is added up, the later one says how hungry it is.
  function merge(b, m, t) {
    const o = { on: 0, p: {} }, B = b?.p || {}, M = m?.p || {}, T = t?.p || {}; for (const id of new Set([...Object.keys(M), ...Object.keys(T), ...Object.keys(B)])) { const x = M[id], y = T[id], z = B[id]; if (!x || !y) { o.p[id] = x || y || z; continue; } const l = x.t > y.t ? x : y; o.p[id] = { ...l, n: z && z.n === x.n ? y.n : x.n || y.n, e: x.e && y.e ? Math.min(x.e, y.e) : 0, x: x.e || y.e ? Math.max(x.x, y.x) : Math.min(FULL, Math.max(x.x, y.x, x.x + y.x - (z ? z.x : Math.min(x.x, y.x)))) }; }
    o.on = b && b.on === m?.on ? t?.on || 0 : m?.on || 0; return o;
  }
  // The one that walks along, as it is told to others: [number, level, name]
  const tag = v => Array.isArray(v) && has(v[0]) && Number.isInteger(v[1]) && v[1] >= WALK && v[1] <= TOP ? [v[0], v[1], text(v[2])] : null;
  const walker = (s, t = Date.now()) => { const p = s.p[s.on]; return p && lv(p) >= WALK && !strike(p, t) ? [s.on, lv(p), p.n || name(s.on)] : null; };

  /* ---------- drawing ---------- */
  // Every pet is a small model with real fur, photographed in 23 poses (pet/<number>.webp, 6 by 4, 288 px each): grown, baby, growing.
  // In a sheet: 0 grown standing, 1-4 walking, 5 eyes shut, 6 happy, 7 sad, 8 asleep; 9-13 baby standing, eyes shut, happy, sad, asleep; 14 growing standing, 15-18 walking, 19-22 the rest.
  const VER = '20261231-58', TAU = Math.PI * 2, F = 288, SCALE = id => kind(id) === 2 ? id === 24 ? [1.85, .76, 0] : [1.95, .86, 0] : kind(id) === 3 ? [1.55, .55, -.03] : [1.74, .7, 0], FORM = [null, { at: 9, walk: 0 }, { at: 14, walk: 1 }, { at: 0, walk: 1 }];
  const files = new Map(), load = f => { let i = files.get(f); if (!i) { i = new Image(); i.decoding = 'async'; i.onerror = () => setTimeout(() => files.delete(f), 5000); i.src = `pet/${f}.webp?v=${VER}`; files.set(f, i); } return i.complete && i.naturalWidth ? i : null; };
  const star4 = (x, a, b, r) => { x.beginPath(); x.moveTo(a, b - r); x.quadraticCurveTo(a, b, a + r, b); x.quadraticCurveTo(a, b, a, b + r); x.quadraticCurveTo(a, b, a - r, b); x.quadraticCurveTo(a, b, a, b - r); x.fill(); }, oval = (x, a, b, r, q) => { x.beginPath(); x.ellipse(a, b, r, q, 0, 0, TAU); };
  // id, st = 1 baby, 2 growing, 3 grown; o: t time, walk 0..1, step, mood '' | happy | sad | eat | sleep, blink. The feet stand on 0,0; a grown one is about 200 high and looks to the right.
  function draw(x, id, st, o = {}) {
    if (!has(id)) return; const { t = 0, walk = 0, step = t * 9, mood = '', blink = 0 } = o, z = [0, .7, .85, 1][st], k = kind(id), form = FORM[st], going = walk > .22 && form.walk, hop = k > 1 ? 1 : .22, up = walk * Math.abs(Math.sin(step)) * 13 * hop, top = of(id) === 3 && !o.plain, img = load(id), breath = going ? 0 : Math.sin(t * 2.2) * .011;
    x.save(); x.scale(z, z); x.fillStyle = 'rgba(20,10,40,.24)'; oval(x, -4, -3, (k === 3 ? 48 : 74) * (1 - up / 110), k === 3 ? 12 : 17); x.fill(); if (top) glow(x, id, t, false);
    if (img) {
      const still = mood === 'happy' || mood === 'eat' && Math.sin(t * 9) > 0 ? 2 : mood === 'sad' ? 3 : mood === 'sleep' ? 4 : blink > .5 || mood === 'eat' ? mood === 'eat' ? 0 : 1 : 0, n = form.at + (going ? 1 + Math.floor((step / TAU * 4 % 4 + 4) % 4) : still ? still + (form.walk ? 4 : 0) : 0), [s, cz, cx] = SCALE(id), d = s * 150; x.translate(0, -up); x.rotate(mood === 'eat' ? .05 + Math.sin(t * 9) * .03 : 0); x.scale(1 - breath * .5, 1 + breath); x.imageSmoothingQuality = 'high'; x.drawImage(img, n % 6 * F, Math.floor(n / 6) * F, F, F, -d / 2 + cx * 150, -d / 2 - cz * 148, d, d);
    } x.restore(); if (top) { x.save(); x.scale(z, z); glow(x, id, t, true); x.restore(); }
  }
  // Only the very rare: light behind it, glitter around it.
  function glow(x, id, t, front) {
    const c = [['#fff3a8', '#ffb52e'], ['#d9c8ff', '#8a5cff'], ['#d4faff', '#4fc3ff'], ['#ffd0f0', '#ff8a4a']][kind(id)]; x.save();
    if (!front) { x.globalCompositeOperation = 'lighter'; const r = 165 + Math.sin(t * 2) * 8, g = x.createRadialGradient(0, -95, 10, 0, -95, r); g.addColorStop(0, c[1] + '99'); g.addColorStop(.5, c[1] + '48'); g.addColorStop(1, c[1] + '00'); x.fillStyle = g; x.fillRect(-r, -95 - r, r * 2, r * 2); }
    for (let i = front ? 0 : 7; i < (front ? 7 : 15); i++) { const u = (t * (.22 + i % 3 * .06) + i * .37) % 1, a = i * 2.4 + t * .5, r = 78 + i % 4 * 15, k = Math.sin(u * Math.PI); x.globalAlpha = k; x.fillStyle = i % 3 ? c[0] : '#fff'; star4(x, Math.cos(a) * r, -30 - u * 150 + Math.sin(a) * 16, 5 + 10 * k * (i % 2 ? 1 : .6)); }
    x.restore();
  }
  // The egg: its colour tells the rarity, its marks the kind. k: how far it is, 0 to 1 (cracks from .6); shake: turned a little
  function egg(x, id, { t = 0, k = 0, shake = 0 } = {}) {
    const top = of(id) === 3, img = load(`e${kind(id)}${of(id)}`), d = 1.34 * 142; x.save(); x.lineJoin = x.lineCap = 'round'; x.fillStyle = 'rgba(20,10,40,.26)'; oval(x, 0, -2, 52, 12); x.fill(); if (top) glow(x, id, t, false); x.rotate(shake); if (img) x.drawImage(img, -d / 2, -d / 2 - .55 * 140, d, d);
    if (k > .6) for (const [c, w, o] of [['rgba(255,255,255,.75)', 2.5, 2], ['#5b3a2e', 3, 0]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); const P = [[-50, -72], [-36, -86], [-22, -68], [-6, -92], [10, -70], [26, -88], [38, -68], [51, -78]], n = Math.ceil((k - .6) / .4 * 7) + 1; P.slice(0, n).forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b + o)); x.stroke(); } x.restore(); if (top) glow(x, id, t, true);
  }
  // A still picture of one: st 0 = the egg
  const pic = (id, st = 3) => { const i = new Image(); i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; i.src = `pet/${st ? `t${id}-${st}` : `e${kind(id)}${of(id)}`}.webp?v=${VER}`; return i; };
  return { list, KIND, TIER, ODDS, SURE, GEM, WALK, TOP, STAGE, CARE, NEED, FULL, HATCH, has, kind, of, name, level, lv, stage, now, all, sad, strike, care, warm, hatch, born, text, clean, pull, merge, tag, walker, draw, egg, pic, load };
})();
