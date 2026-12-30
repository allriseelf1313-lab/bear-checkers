// The hot spring: a painted garden people walk around in, with characters cut into parts so that they move.
// Characters and scenery come from pictures in spa/; META says where each part lies in them.
const Spa = app => {
const { $, el, cid } = app, META = {"m":{"eyes":{"f":[[-46,211,28.5,25],[48,211,28.5,25]],"s":[[55,207,20.5,24]]},"parts":{"f.head":[298,0,300,261,-152.0,13],"f.arm":[209,269,61,132,-89.0,279],"f.torso":[898,0,116,181,-58.0,252],"f.legL":[466,269,55,123,-58.0,411],"f.legR":[523,269,56,123,5.0,411],"f.white0":[693,269,50,42,-68.0,194],"f.iris0":[939,269,36,38,-59.0,196],"f.lash0":[20,452,52,31,-73.0,188],"f.white1":[745,269,55,42,22.0,194],"f.iris1":[977,269,35,38,25.0,196],"f.lash1":[842,269,55,41,22.0,187],"s.head":[600,0,296,257,-164.0,16],"s.arm":[272,269,56,127,-46.0,289],"s.up":[330,269,56,127,-46.0,289],"s.torso":[0,269,89,181,-45.0,251],"s.leg":[388,269,76,124,-40.0,411],"s.white0":[802,269,38,42,34.0,190],"s.iris0":[0,452,18,38,52.0,192],"s.lash0":[899,269,38,41,36.0,184],"b.head":[0,0,296,267,-148.5,13],"b.torso":[91,269,116,149,-57.5,284],"b.legL":[581,269,53,123,-56.5,411],"b.legR":[636,269,55,123,3.5,411]},"size":[1024,490]},"f":{"eyes":{"f":[[-48,208,29.5,23.5],[47,208,29.5,23.5]],"s":[[41,202,30,25]]},"parts":{"f.head":[0,0,241,329,-124.0,5],"f.arm":[470,331,69,132,-95.0,280],"f.torso":[763,0,102,163,-51.0,252],"f.legL":[104,331,48,142,-48.0,393],"f.legR":[154,331,47,142,0.0,393],"f.white0":[600,331,48,39,-66.0,194],"f.iris0":[875,331,34,35,-57.0,196],"f.lash0":[541,331,57,40,-77.0,185],"f.white1":[650,331,49,39,17.0,194],"f.iris1":[911,331,34,35,23.0,196],"f.lash1":[757,331,57,38,20.0,186],"s.head":[483,0,278,310,-165.0,20],"s.arm":[376,331,45,139,-32.0,285],"s.up":[423,331,45,139,-32.0,285],"s.torso":[867,0,92,163,-40.0,251],"s.leg":[203,331,69,142,-32.0,393],"s.white0":[816,331,36,38,28.0,189],"s.iris0":[854,331,19,36,42.0,190],"s.lash0":[701,331,54,39,12.0,178],"b.head":[243,0,238,321,-119.5,8],"b.torso":[0,331,102,163,-50.5,252],"b.legL":[274,331,49,142,-48.5,393],"b.legR":[325,331,49,142,0.5,393]},"size":[1024,494]},v:'20261230-7'};
const W = 1199, H = 1312, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, int = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
const load = src => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = `spa/${src}.webp?v=${META.v}`; });

/* ---------- looks ---------- */
// Colours: null keeps the painted one.
const HAIR = [null, [38, 38, 48], [128, 78, 44], [226, 176, 92], [240, 128, 172], [92, 142, 226], [176, 180, 198], [196, 62, 54], [146, 98, 206]];
const SKIN = [null, [1.02, 1.03, 1.05], [.95, .86, .76], [.78, .62, .5], [.56, .43, .36]];
const SHIRT = [null, [255, 178, 206], [160, 214, 250], [255, 226, 130], [170, 232, 200], [206, 184, 250], [92, 92, 112], [238, 104, 104]];
const SHORTS = [null, [44, 66, 128], [132, 136, 150], [130, 84, 54], [178, 54, 74], [54, 118, 88]];
const HEADS = ['ไม่ใส่', 'ผ้าขนหนู', 'ดอกซากุระ', 'หูหมี'];
const PARTS = [['h', 'สีผม', HAIR, [58, 46, 48]], ['k', 'สีผิว', SKIN], ['s', 'สีเสื้อ', SHIRT, [240, 238, 244]], ['p', 'สีกางเกง', SHORTS, [48, 46, 50]]];
const cleanLook = c => c && typeof c === 'object' ? { w: Outfit.clean(c.g === 'f' ? 'f' : 'm', c.w), g: c.g === 'f' ? 'f' : 'm', h: int(c.h, HAIR.length) ? c.h : 0, k: int(c.k, SKIN.length) ? c.k : 0, s: int(c.s, SHIRT.length) ? c.s : 0, p: int(c.p, SHORTS.length) ? c.p : 0, a: int(c.a, HEADS.length) ? c.a : 0 } : null;
const lookKey = c => c.g + c.h + c.k + c.s + c.p, sheets = {}, dyed = new Map();
// Dark cloth and hair keep their shading: the painted brightness decides how much of the new colour shows.
function dye(c) {
  const k = lookKey(c); if (dyed.has(k)) return dyed.get(k); const s = sheets[c.g]; if (!s) return null;
  const cv = document.createElement('canvas'); cv.width = s.art.width; cv.height = s.art.height; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(s.art, 0, 0);
  if (c.h || c.k || c.s || c.p) {
    const im = x.getImageData(0, 0, cv.width, cv.height), d = im.data, m = s.mask, h = HAIR[c.h], sk = SKIN[c.k], sh = SHIRT[c.s], p = SHORTS[c.p], torso = s.torso;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue; const r = d[i], g = d[i + 1], b = d[i + 2], l = (r + g + b) / 3, dark = torso[i >> 2] ? p : h, kd = m[i] / 255, ks = m[i + 1] / 255, kw = m[i + 2] / 255;
      if (dark && kd) { const q = l / (torso[i >> 2] ? 44 : 60), up = Math.min(.8, Math.max(0, q - 1) * .3), lo = Math.min(1, q); for (let j = 0; j < 3; j++) { const v = dark[j] * lo; d[i + j] = lerp(d[i + j], v + (255 - v) * up, kd); } }
      if (sk && ks) for (let j = 0; j < 3; j++) d[i + j] = lerp(d[i + j], Math.min(255, d[i + j] * sk[j]), ks);
      if (sh && kw) for (let j = 0; j < 3; j++) d[i + j] = lerp(d[i + j], Math.min(255, d[i + j] * sh[j] / 238), kw);
    }
    x.putImageData(im, 0, 0);
  }
  if (dyed.size > 24) dyed.delete(dyed.keys().next().value); const out = copy(cv); dyed.set(k, out); return out;
}
// A canvas read back with getImageData stays in slow memory, so what is drawn every frame is a fresh copy.
const copy = (src, x0 = 0, y0 = 0, w = src.width, h = src.height) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(src, -x0, -y0); return c; };
let loading = null, art = {};
const ready = () => loading = loading || Promise.all([load('bath'), load('front'), load('m'), load('m-mask'), load('f'), load('f-mask')]).then(([bath, front, m, mm, f, fm]) => {
  const bg = copy(bath); art = { bath: bg, front: copy(front), door: cutOut(bg, DOOR), plank: cutOut(bg, PLANK) }; art.wing = wings();
  for (const [g, a, k] of [['m', m, mm], ['f', f, fm]]) {
    const cv = document.createElement('canvas'); cv.width = k.width; cv.height = k.height; const x = cv.getContext('2d'); x.drawImage(k, 0, 0); const torso = new Uint8Array(k.width * k.height);
    for (const [n, p] of Object.entries(META[g].parts)) if (n.endsWith('torso')) for (let j = p[1]; j < p[1] + p[3]; j++) torso.fill(1, j * k.width + p[0], j * k.width + p[0] + p[2]);
    sheets[g] = { art: a, mask: x.getImageData(0, 0, cv.width, cv.height).data, torso };
  }
}).catch(e => { loading = null; throw e; });

/* ---------- drawing one character ---------- */
const RIG = { m: { hip: 432, arm: [43, 297], side: -16, leg: 27, foot: 531 }, f: { hip: 414, arm: [38, 292], side: -9, leg: 25, foot: 532 } };
const piece = (x, img, p, dx = 0, dy = 0) => x.drawImage(img, p[0], p[1], p[2], p[3], p[4] + dx, p[5] + dy, p[2], p[3]);
function turned(x, px, py, a, f, sy = 1) { x.save(); x.translate(px, py); x.rotate(a); if (sy !== 1) x.scale(1, sy); x.translate(-px, -py); f(); x.restore(); }
// Feet at 0,0, one unit = one pixel of the painting. pose: dir f b r l, walk 0..1, step (radians), act, t, blink 0..1, look [x,y], tilt.
function figure(x, look, q) {
  if (look.w && Outfit.draw(x, look.g, look.w, q)) return; // until an outfit has loaded, the starter clothes show
  const img = dye(look); if (!img) return; const g = look.g, P = META[g].parts, R = RIG[g], v = q.dir === 'b' ? 'b' : q.dir === 'f' ? 'f' : 's', t = q.t, w = q.walk, sn = Math.sin(q.step), sit = q.act === 'sit' ? q.k : 0, samba = q.act === 'samba', six = samba || q.act === 'six' ? q.k : 0, dance = q.act === 'dance' ? q.k : six, beat = six ? Math.sin(t * (samba ? 5.5 : 7.5)) : 0, wave = q.act === 'wave' ? q.k : 0, breath = Math.sin(t * 2.1) * (1 - w);
  x.save(); x.scale((q.dir === 'l' ? -1 : 1) * (q.flip || 1), 1);
  const hop = samba ? 0 : six ? six * (.5 - .5 * Math.cos(t * 15)) * 3 : dance * Math.abs(Math.sin(t * 7)) * 16, bob = w * (.5 + .5 * Math.cos(q.step * 2)) * 5 + hop - sit * 62; x.translate(0, -R.foot);
  const roll = six ? beat * (samba ? .8 : .35) : Math.sin(t * 3.5); if (dance) x.transform(1, 0, roll * .06 * dance, 1, -roll * .06 * dance * R.foot, 0);
  const legs = (n, px, a, lift, shade) => { const p = P[`${v}.${n}`]; x.save(); if (shade) x.filter = 'none'; x.translate(0, -bob * (sit ? 1 : .5)); turned(x, px, R.hip, a, () => piece(x, img, p, 0, -lift), 1 - sit * .56); x.restore(); };
  if (v === 's') {
    const far = -sn * .46 * w, near = sn * .46 * w;
    turned(x, R.side, R.arm[1] - bob, sn * .45 * w, () => { x.globalAlpha *= .999; piece(x, img, P['s.arm'], 6, -bob); });
    legs('leg', 2, far, (.5 + .5 * Math.sin(q.step + 1.57)) * 6 * w); x.save(); legs('leg', 0, near, (.5 - .5 * Math.sin(q.step + 1.57)) * 6 * w); x.restore();
    piece(x, img, P['s.torso'], 0, -bob);
    turned(x, R.side, R.arm[1] - bob, -sn * .45 * w + breath * .02, () => piece(x, img, P['s.arm'], 0, -bob));
  } else {
    legs('legL', -R.leg, 0, (.5 + .5 * sn) * 13 * w); legs('legR', R.leg, 0, (.5 - .5 * sn) * 13 * w);
    piece(x, img, P[v + '.torso'], 0, -bob);
    for (const m of [1, -1]) { if (dance || wave && m < 0) continue; x.save(); if (m < 0) x.scale(-1, 1); turned(x, -R.arm[0], R.arm[1] - bob, m * sn * .2 * w + .03 * breath - sit * .25, () => piece(x, img, P['f.arm'], 0, -bob)); x.restore(); }
  }
  turned(x, 0, 272 - bob, (q.tilt || 0) + w * Math.sin(q.step) * .014 + dance * roll * .12, () => {
    x.translate(0, -bob + breath * 1.2); piece(x, img, P[v + '.head']);
    const eyes = META[g].eyes[v]; if (eyes) eyes.forEach((e, j) => {
      const open = 1 - q.blink, base = e[1] + e[3] * .72;
      if (open > .14) {
        x.save(); x.translate(0, base); x.scale(1, open); x.translate(0, -base); piece(x, img, P[`${v}.white${j}`]);
        x.save(); x.beginPath(); x.ellipse(e[0], e[1] + 1, e[2] - 2, e[3] - 1, 0, 0, TAU); x.clip(); piece(x, img, P[`${v}.iris${j}`], q.look[0] * (v === 's' ? 1.6 : 3.2), q.look[1] * 2); x.restore();
        piece(x, img, P[`${v}.lash${j}`]); x.restore();
      } else { x.beginPath(); x.strokeStyle = '#2b1410'; x.lineWidth = 5; x.lineCap = 'round'; x.moveTo(e[0] - e[2] * .72, e[1] + 7); x.quadraticCurveTo(e[0], e[1] + e[3] * .85, e[0] + e[2] * .72, e[1] + 7); x.stroke(); }
    });
    if (q.warm && v !== 'b') { x.fillStyle = `rgba(255,96,96,${.26 * q.warm})`; for (const s of v === 's' ? [34] : [-62, 62]) { x.beginPath(); x.ellipse(s, 238, 21, 12, 0, 0, TAU); x.fill(); } }
    if (look.a) hat(x, look, v);
  });
  // A raised arm goes in front of the big head, or it would vanish behind the hair.
  if (v !== 's' && (dance || wave)) for (const m of [1, -1]) { if (!dance && m > 0) continue; x.save(); if (m > 0) x.scale(-1, 1); x.translate(R.arm[0] - 4, R.arm[1] + 4 - bob); x.rotate(-(six ? six * (samba ? 1.05 - m * beat * .55 : 1.4 - m * beat * .42) : dance ? dance * (1.95 + Math.sin(t * 7 + (m > 0 ? 0 : 1)) * .4) : wave * (2.15 + Math.sin(t * 9) * .25))); x.translate(-R.side, -R.arm[1] - 4); piece(x, img, P['s.up']); x.restore(); }
  x.restore();
}
function hat(x, look, v) {
  const f = look.g === 'f'; x.lineJoin = x.lineCap = 'round';
  if (look.a === 1) { // a folded towel, as bathers wear it
    const y = f ? 58 : 46; x.save(); x.translate(v === 's' ? 0 : 0, y); x.rotate(-.05); x.fillStyle = '#fff'; x.strokeStyle = '#8fa9c4'; x.lineWidth = 4; x.beginPath(); x.roundRect(-58, -26, 116, 34, 12); x.fill(); x.stroke(); x.beginPath(); x.roundRect(-50, -44, 100, 26, 12); x.fill(); x.stroke(); x.strokeStyle = '#ff9cc0'; x.lineWidth = 5; x.beginPath(); x.moveTo(-30, -42); x.lineTo(-30, -21); x.moveTo(-34, -15); x.lineTo(-34, 5); x.stroke(); x.restore();
  } else if (look.a === 2) {
    x.save(); x.translate(v === 's' ? -20 : v === 'b' ? -84 : 84, 108); for (let i = 0; i < 5; i++) { x.save(); x.rotate(i * TAU / 5); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-20, -10, -17, -30, -6, -33); x.lineTo(0, -27); x.lineTo(6, -33); x.bezierCurveTo(17, -30, 20, -10, 0, 0); x.fillStyle = '#ffd3e6'; x.fill(); x.strokeStyle = '#e0608f'; x.lineWidth = 2.5; x.stroke(); x.restore(); } x.fillStyle = '#ffc53d'; x.beginPath(); x.arc(0, 0, 6, 0, TAU); x.fill(); x.restore();
  } else if (look.a === 3) for (const s of v === 's' ? [-14] : [-82, 82]) { const y = f ? 78 : 58; x.beginPath(); x.arc(s, y, 31, 0, TAU); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#6b5a66'; x.lineWidth = 4; x.stroke(); if (v !== 'b') { x.beginPath(); x.arc(s, y + 3, 16, 0, TAU); x.fillStyle = '#ffb3cd'; x.fill(); } }
}

/* ---------- the garden: where one can walk ---------- */
const GROUND = [[[95, 905], [215, 870], [300, 925], [450, 985], [640, 1045], [800, 1045], [955, 1090], [985, 1130], [975, 1235], [930, 1290], [660, 1290], [600, 1220], [480, 1185], [400, 1165], [330, 1110], [175, 1045], [150, 960], [95, 930]], [[100, 830], [215, 800], [225, 830], [215, 885], [92, 910]], [[100, 832], [200, 772], [390, 722], [560, 688], [690, 686], [640, 706], [385, 822], [350, 838], [215, 840]], [[196, 716], [284, 698], [300, 735], [205, 778]], [[620, 684], [700, 668], [830, 664], [835, 696], [1095, 704], [1105, 716], [760, 706], [640, 712]], [[222, 828], [350, 806], [625, 872], [622, 892], [226, 852]]];
const POOL = [[372, 815], [560, 748], [650, 720], [760, 706], [1000, 713], [1000, 736], [880, 780], [760, 812], [648, 868], [610, 872]];
const PLANK = [[[638, 875], [790, 830], [1100, 742], [1190, 748], [1190, 765], [745, 916], [640, 898]], [[733, 830], [760, 826], [758, 808], [800, 802], [842, 808], [840, 846], [800, 858], [768, 850], [735, 842]], [[861, 790], [893, 778], [915, 772], [935, 780], [958, 790], [945, 820], [910, 828], [870, 816]], [[922, 792], [924, 760], [932, 738], [946, 738], [955, 765], [953, 792]], [[958, 740], [1000, 740], [998, 797], [962, 797]], [[1003, 775], [1008, 696], [1030, 672], [1046, 672], [1072, 694], [1077, 775], [1040, 784]]];
const DOOR = [[[0, 230], [190, 230], [190, 742], [0, 800]], [[284, 240], [396, 250], [394, 712], [298, 714], [284, 722]]];
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const C = 12, GW = Math.ceil(W / C), GH = Math.ceil(H / C), grid = new Uint8Array(GW * GH); // 0 blocked, 1 ground, 2 water
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = i * C + C / 2, y = j * C + C / 2; grid[j * GW + i] = inside(POOL, x, y) ? 2 : GROUND.some(p => inside(p, x, y)) ? 1 : 0; }
const cell = (x, y) => clamp(Math.floor(y / C), 0, GH - 1) * GW + clamp(Math.floor(x / C), 0, GW - 1), kind = (x, y) => grid[cell(x, y)];
function nearest(x, y) { if (kind(x, y)) return [x, y]; let best = null, bd = 1e9; for (let k = 0; k < grid.length; k++) if (grid[k]) { const a = (k % GW) * C + 6, b = Math.floor(k / GW) * C + 6, d = (a - x) ** 2 + (b - y) ** 2 * 1.5; if (d < bd) { bd = d; best = [a, b]; } } return best; }
function route(x0, y0, x1, y1) {
  [x0, y0] = nearest(x0, y0); [x1, y1] = nearest(x1, y1); const s = cell(x0, y0), e = cell(x1, y1), cost = new Float32Array(grid.length).fill(1e9), from = new Int32Array(grid.length).fill(-1), open = [[0, s]]; cost[s] = 0;
  while (open.length) {
    let b = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[b][0]) b = i; const [, k] = open.splice(b, 1)[0]; if (k === e) break; const i = k % GW, j = Math.floor(k / GW);
    for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { const a = i + di, c = j + dj, n = c * GW + a; if (!di && !dj || a < 0 || c < 0 || a >= GW || c >= GH || !grid[n] || di && dj && (!grid[j * GW + a] || !grid[c * GW + i])) continue; const v = cost[k] + (di && dj ? 1.41 : 1) + (grid[n] !== grid[k] ? 4 : 0); if (v < cost[n]) { cost[n] = v; from[n] = k; open.push([v + Math.hypot(a - e % GW, c - Math.floor(e / GW)), n]); } }
  }
  if (cost[e] > 1e8) return []; const p = [[x1, y1]]; for (let k = from[e]; k >= 0 && k !== s; k = from[k]) p.unshift([(k % GW) * C + 6, Math.floor(k / GW) * C + 6]);
  // Straighten: drop corners that can be walked past directly.
  const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5), z = kind(...a); for (let i = 1; i < n; i++) if (kind(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)) !== z) return false; return kind(...b) === z; };
  const out = []; let at = [x0, y0], i = 0; while (i < p.length) { let j = p.length - 1; while (j > i && !clear(at, p[j])) j--; out.push(p[j]); at = p[j]; i = j + 1; }
  // Round the corners, as long as the shortcut stays on walkable ground.
  const soft = []; for (let i = 0; i < out.length; i++) {
    const a = i ? out[i - 1] : [x0, y0], b = out[i], c = out[i + 1]; if (!c) { soft.push(b); break; }
    const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), d = Math.min(46, la / 2, lc / 2), p = [lerp(b[0], a[0], d / (la || 1)), lerp(b[1], a[1], d / (la || 1))], q = [lerp(b[0], c[0], d / (lc || 1)), lerp(b[1], c[1], d / (lc || 1))], bend = [];
    for (let k = 0; k <= 5; k++) { const t = k / 5; bend.push([0, 1].map(m => (1 - t) ** 2 * p[m] + 2 * t * (1 - t) * b[m] + t * t * q[m])); }
    if (bend.every(e => kind(...e) === kind(...b))) soft.push(...bend); else soft.push(b);
  }
  return soft;
}
const size = y => .4 + (clamp(y, 690, 1290) - 690) * .3 / 600;

/* ---------- people ---------- */
const all = new Map(), muted = new Set(); let me = null, on = false, view = { s: 1, x: 0, y: 0 }, off = [], last = 0, sentAt = 0, sendT = 0, air = 'eve', splash = [];
const START = [470, 1100];
const person = (c, n, look, x, y) => ({ c, n, look, x, y, path: [], dir: 'f', walk: 0, step: 0, act: '', pose: '', k: 0, kv: 0, wind: 0, sq: 0, sv: 0, st: 0, up: 0, nod: 0, nv: 0, actEnd: 0, blink: 0, nextBlink: 1, eye: [0, 0], eyeTo: [0, 0], nextEye: 0, wet: kind(x, y) === 2 ? 1 : 0, sink: kind(x, y) === 2 ? 1 : 0, v: 0, turn: 0, flip: 1, deep: 0, still: 0, hop: 0, say: '', sayEnd: 0, lv: 1, gold: '', seen: Date.now() });
function go(p, x, y) { const r = route(p.x, p.y, x, y); p.path = r; p.act = ''; return r.length; }
function act(p, a) { p.act = a; p.dir = 'f'; p.actEnd = a === 'sit' ? Infinity : performance.now() / 1000 + (['dance', 'six', 'samba'].includes(a) ? 8 : a === 'spin' ? 9 : 2.6); }
// The jumping turn: crouch, once round in the air, land softly, arm up. Four times over.
const SPIN = 1.9, bump = (a, from, to) => a > from && a < to ? Math.sin((a - from) / (to - from) * Math.PI) : 0;
function leap(p) {
  const a = p.st % SPIN / SPIN, z = clamp((a - .14) / .32, 0, 1), k = clamp(p.k, 0, 1), on = p.act === 'spin', turn = z * z * (3 - 2 * z) * 4, side = Math.round(turn), air = z > 0 && z < 1;
  return { up: 4 * z * (1 - z) * (p.wet ? 34 : 96) * k, sq: (.06 * (bump(a, 0, .15) + bump(a, .45, .6)) - (air ? .03 * Math.abs(1 - 2 * z) : 0)) * k, dir: on && air ? 'flbrf'[side] : p.dir, flip: on && air ? Math.cos((turn - side) * Math.PI / 2) : p.flip, arm: Math.min(1, bump(a, .5, 1) * 1.5) * k };
}
function live(p, dt, t) {
  // Speed builds up and dies down instead of jumping; what is left of a step carries on past each corner.
  let rest = 0, from = [p.x, p.y]; for (const e of p.path) { rest += Math.hypot(e[0] - from[0], (e[1] - from[1]) * 1.25); from = e; }
  const want = p.path.length ? Math.min(size(p.y) * (p.wet ? 150 : 255), 26 + rest * 3.4) : 0; p.v += (want - p.v) * (1 - Math.exp(-dt * (want < p.v ? 14 : 7)));
  if (p.path.length) {
    let go = p.v * dt, x0 = p.x, y0 = p.y;
    while (go > 0 && p.path.length) { const [a, b] = p.path[0], d = Math.hypot(a - p.x, (b - p.y) * 1.25); if (d <= go || d < .5) { p.x = a; p.y = b; p.path.shift(); go -= d; } else { p.x += (a - p.x) * go / d; p.y += (b - p.y) * go / d; go = 0; } }
    const dx = p.x - x0, dy = p.y - y0, side = 'rl'.includes(p.dir), dir = Math.abs(dx) > Math.abs(dy) * (side ? .7 : 1) ? dx > 0 ? 'r' : 'l' : dy > 0 ? 'f' : 'b';
    if (dir === p.dir || !dx && !dy) p.turn = 0; else if ((p.turn += dt) > .07 || p.walk < .3) { p.dir = dir; p.turn = 0; p.flip = .72; }
    const was = p.wet, now = kind(p.x, p.y); if (now && (now === 2) !== !!was) { p.hop = 1; p.wet = now === 2 ? 1 : 0; for (let i = 0; i < 9; i++) splash.push({ x: p.x + (Math.random() - .5) * 40, y: p.y, vx: (Math.random() - .5) * 90, vy: -60 - Math.random() * 90, a: 0 }); if (p === me && now === 2) app.beep(300, 420, 240); }
    // The legs keep pace with the ground covered, so the feet do not slide.
    p.step += p.v * dt / size(p.y) * (p.wet ? .038 : .03); p.still = 0;
  } else { p.still += dt; if (p.still > .5 && p.dir !== 'f' && p.wet) { p.dir = 'f'; p.flip = .72; } }
  const pace = p.path.length ? Math.min(1, p.v / (size(p.y) * 150)) : 0; p.walk += (pace - p.walk) * (1 - Math.exp(-dt * 10)); if (p.walk < .004) p.walk = 0;
  p.flip += (1 - p.flip) * (1 - Math.exp(-dt * 14)); p.sink += (p.wet - p.sink) * (1 - Math.exp(-dt * 6)); if (Math.abs(p.wet - p.sink) < .004) p.sink = p.wet;
  const hop0 = p.hop; p.hop = Math.max(0, p.hop - dt * 2.2); p.deep = lerp(p.deep, p.wet && p.still > 1 && !p.act ? 1 : 0, Math.min(1, dt * 1.8));
  if (p.next && !p.path.length) { act(p, p.next); p.next = ''; }
  if (p.act && t > p.actEnd) { p.did = p.act; p.didAt = t; p.act = ''; } p.up = 0; if (p.pose === 'spin') { p.st = t - p.t0; if (p.st >= SPIN * 4 && p.act === 'spin') { p.did = 'spin'; p.didAt = t; p.act = ''; } p.up = leap(p).up; }
  // Poses move on springs: a small wind-up the other way, a little past the mark, then rest. The old pose lets go before the next begins.
  if (p.pose !== p.act && Math.abs(p.k) < .06) { p.pose = p.act; p.k = 0; p.kv = 0; p.st = 0; p.t0 = t; p.wind = p.act ? .13 : 0; }
  // Landing and stopping press the body down a touch; it springs back to its own shape. The head follows a moment late.
  if (hop0 > 0 && !p.hop) p.sv += 1.7; if (p.path.length) p.run = p.walk > .6; else if (p.run && p.walk < .5) { p.run = false; p.sv += .7; p.nv += .9; }
  p.wind = Math.max(0, p.wind - dt); const to = !p.pose || p.pose !== p.act ? 0 : p.wind ? -.14 : 1, stiff = p.path.length ? 700 : 240, damp = to ? 21 : 2 * Math.sqrt(stiff);
  for (let left = Math.min(dt, .1); left > 1e-6; left -= .008) { const h = Math.min(.008, left); p.kv += ((to - p.k) * stiff - p.kv * damp) * h; p.k += p.kv * h; p.sv += (-p.sq * 420 - p.sv * 22) * h; p.sq += p.sv * h; p.nv += (-p.nod * 150 - p.nv * 11) * h; p.nod += p.nv * h; }
  p.nextBlink -= dt; if (p.nextBlink < 0) p.nextBlink = p.deep > .8 && Math.random() < .5 ? 3.5 : 2 + Math.random() * 3; const nap = p.deep > .8 && p.nextBlink > 3 ? 1 : 0;
  p.blink = nap ? Math.min(1, p.blink + dt * 5) : p.nextBlink < .16 ? 1 - Math.abs(p.nextBlink - .08) / .08 : Math.max(0, p.blink - dt * 7);
  p.nextEye -= dt; if (p.nextEye < 0) { p.nextEye = 1 + Math.random() * 2.5; p.eyeTo = p.walk ? [0, 0] : [(Math.random() - .5) * 2, (Math.random() - .5) * 1.4]; } p.eye = [lerp(p.eye[0], p.eyeTo[0], Math.min(1, dt * 9)), lerp(p.eye[1], p.eyeTo[1], Math.min(1, dt * 9))];
}
function drawPerson(x, p, t) {
  const j = p.pose === 'spin' ? leap(p) : null, s = size(p.y), q = { dir: p.dir, flip: p.flip, walk: p.walk, step: p.step, act: p.pose, k: p.k, t: t + p.x * .01, blink: p.blink, look: p.eye, warm: p.deep, tilt: Math.sin(t * .7 + p.x) * .03 - p.nod }, up = (Math.sin(p.hop * Math.PI) ** 2 * 34 + p.up) * s, sq = p.sq + (j ? j.sq : 0), foot = RIG[p.look.g].foot;
  // Samba: quick little steps on the spot, going from side to side.
  const go = p.pose === 'samba' ? clamp(p.k, 0, 1) : 0; if (go) { q.walk = Math.max(q.walk, go); q.step = q.t * 11; }
  if (j) { q.dir = j.dir; q.flip = j.flip; q.act = 'wave'; q.k = j.arm; }
  x.save(); x.translate(p.x + go * Math.sin(q.t * 2.75) * 20 * s, p.y - up);
  const w = p.sink; x.scale(s * (1 + sq), s * (1 - sq)); const down = w * (lerp(foot - 384, foot - 318, p.deep) + Math.sin(t * 1.7 + p.x) * 3), lift = up / s;
  if (w < 1) { x.globalAlpha = 1 - w; x.fillStyle = 'rgba(10,8,24,.38)'; x.beginPath(); x.ellipse(0, 2 + lift, 84, 20, 0, 0, TAU); x.fill(); x.globalAlpha = 1; }
  if (w > 0) {
    // The body stands lower than the surface: clip there, and let a little show through the water.
    x.save(); x.beginPath(); x.rect(-300, -900, 600, 900 + lift); x.clip(); x.translate(0, down); figure(x, p.look, q); x.restore();
    x.save(); x.translate(0, lift); x.beginPath(); x.ellipse(0, 0, 84, 46, 0, 0, Math.PI); x.clip(); x.globalAlpha = .28; x.translate(0, down - lift); figure(x, p.look, q); x.restore();
    x.translate(0, lift); for (let i = 0; i < 3; i++) { const r = (t * .4 + i / 3) % 1; x.globalAlpha = (1 - r) * .55 * w; x.strokeStyle = '#dff8ff'; x.lineWidth = 4; x.beginPath(); x.ellipse(0, 2, 66 + r * 76, 17 + r * 20, 0, 0, TAU); x.stroke(); }
    x.globalAlpha = .5 * w; x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.ellipse(0, 1, 60, 13, 0, .1, Math.PI - .1); x.stroke();
  } else figure(x, p.look, q);
  if (go) for (let i = 0; i < 18; i++) { // paper in green, yellow and blue
    const a = (q.t * .45 + i * .618) % 1, y = down - 520 + a * 500; x.save(); x.globalAlpha = go * Math.min(1, a * 6, (1 - a) * 4); x.translate(((i * 97) % 340) - 170 + Math.sin(q.t * 3 + i) * 14, y); x.rotate(q.t * 3 + i); x.scale(1, .3 + .7 * Math.abs(Math.sin(q.t * 5 + i * 2))); x.fillStyle = ['#2fc46a', '#ffd932', '#3f7bff'][i % 3]; x.fillRect(-7, -5, 14, 10); x.restore();
  }
  if (p.pose === 'six' && p.k > .3) for (const m of [-1, 1]) { // a 6 and a 7 ride on the two hands
    const y = down - 268 - m * Math.sin(q.t * 7.5) * 52; x.save(); x.globalAlpha = Math.min(1, (p.k - .3) * 2); x.font = '700 74px Mali, Anuphan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.lineWidth = 13; x.strokeStyle = '#4a2a08'; x.fillStyle = m < 0 ? '#ffe27a' : '#ff9fc6'; x.strokeText(m < 0 ? '6' : '7', m * 172, y); x.fillText(m < 0 ? '6' : '7', m * 172, y); x.restore();
  }
  x.restore();
}
const headY = p => { const f = RIG[p.look.g].foot, s = size(p.y); return p.y - s * p.up - s * lerp(f - 8 - (p.pose === 'sit' ? 62 * p.k : 0), lerp(384, 318, p.deep) - 10, p.sink); };

/* ---------- the picture ---------- */
const cv = $('#spaView'), ctx = cv.getContext('2d', { alpha: false }), LAMPS = [[648, 377, 90], [263, 370, 70], [852, 511, 55], [1168, 650, 60], [1038, 735, 80], [1150, 990, 150], [1040, 460, 60]], puffs = [], petals = [], snow = [];
const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; })();
const warm = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,190,90,.9)'); g.addColorStop(.4, 'rgba(255,150,50,.35)'); g.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; })();
const path = (x, ps) => { x.beginPath(); for (const p of ps) { p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); } };
const again = (x, a) => x.drawImage(a.c, a.x, a.y);
function cutOut(bg, ps) { const xs = ps.flat().map(p => p[0]), ys = ps.flat().map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), c = document.createElement('canvas'); c.width = Math.max(...xs) - x0; c.height = Math.max(...ys) - y0; const x = c.getContext('2d'); x.translate(-x0, -y0); path(x, ps); x.clip(); x.drawImage(bg, 0, 0); return { c, x: x0, y: y0 }; }
// Wide screens see past the painting: it goes on as its own reflection, out of focus and darker the further out.
function wings() {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; return [c, x]; }, w = 600, h = 656, [full, a] = mk(w, h);
  a.drawImage(art.bath, 0, 0, w, h); a.drawImage(art.front, 0, h * 640 / H, w, h * (H - 640) / H);
  let small = full; for (const k of [2, 4, 8, 16]) { const [c, x] = mk(Math.round(w / k), Math.round(h / k)); x.drawImage(small, 0, 0, c.width, c.height); small = c; }
  return [0, 1].map(right => {
    const [c, x] = mk(w, h), [m, y] = mk(w, h), at = q => right ? q : 1 - q; // at: 0 beside the painting, 1 far out
    let g = y.createLinearGradient(w * at(0), 0, w * at(1), 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.1, '#000'); y.fillStyle = g;
    x.translate(w, 0); x.scale(-1, 1); x.drawImage(full, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
    y.translate(w, 0); y.scale(-1, 1); y.drawImage(small, 0, 0, w, h); y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'destination-in'; y.fillRect(0, 0, w, h);
    x.drawImage(m, 0, 0); g = x.createLinearGradient(w * at(0), 0, w * at(1), 0); g.addColorStop(0, 'rgba(14,10,24,0)'); g.addColorStop(.5, 'rgba(14,10,24,.62)'); g.addColorStop(1, 'rgba(14,10,24,.85)'); x.fillStyle = g; x.fillRect(0, 0, w, h); return c;
  });
}
function scene(x, t, dt) {
  const L = Math.min(0, view.x), R = Math.max(W, view.x + boxW / view.s), over = R - L; // what the screen shows, painting and beyond
  if (L < 0) { x.drawImage(art.wing[0], -W, 0, W + 1, H); x.drawImage(art.wing[1], W - 1, 0, W, H); }
  x.drawImage(art.bath, 0, 0, W, H);
  // glints on the water
  x.save(); path(x, [POOL]); x.clip(); x.globalCompositeOperation = 'lighter'; x.lineWidth = 2; for (let i = 0; i < 26; i++) { const a = 380 + (i * 137) % 640, b = 712 + (i * 61) % 160, k = Math.sin(t * 1.3 + i * 1.7); if (k < 0) continue; x.strokeStyle = `rgba(190,240,235,${k * .2})`; x.beginPath(); x.ellipse(a + Math.sin(t * .5 + i) * 14, b, 16 + 12 * k, 2.5, 0, 0, TAU); x.stroke(); } x.restore();
  const folk = [...all.values(), me].filter(Boolean).sort((a, b) => a.y - b.y), door = p => p.x < 296 && p.y < 742; let plank = false, shut = folk.some(door) ? 0 : 1;
  for (const p of folk) { if (!shut && !door(p) && p.y > 742) { again(x, art.door); shut = 1; } if (!plank && p.y > 880) { again(x, art.plank); plank = true; } drawPerson(x, p, t); if (!shut && door(p)) again(x, art.door); }
  if (!plank) again(x, art.plank);
  for (const d of splash) { d.a += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 300 * dt; x.globalAlpha = Math.max(0, 1 - d.a * 1.6); x.fillStyle = '#e6fbff'; x.beginPath(); x.arc(d.x, d.y, 3.2, 0, TAU); x.fill(); } x.globalAlpha = 1; splash = splash.filter(d => d.a < .65);
  x.drawImage(art.front, 0, 640, W, H - 640);
  while (puffs.length < 16) puffs.push({ x: 400 + Math.random() * 560, y: 730 + Math.random() * 110, a: Math.random(), s: 70 + Math.random() * 90, v: .1 + Math.random() * .1 });
  for (const f of puffs) { f.a += dt * f.v; if (f.a > 1) { f.a = 0; f.x = 400 + Math.random() * 560; } const r = f.s * (1 + f.a * 1.4); x.globalAlpha = Math.sin(f.a * Math.PI) * (air === 'snow' ? .2 : .13); x.drawImage(soft, f.x + Math.sin(t * .4 + f.s) * 18 - r / 2, f.y - f.a * 210 - r / 2, r, r); } x.globalAlpha = 1;
  if (air === 'night') { x.globalCompositeOperation = 'multiply'; x.fillStyle = '#7484c8'; x.fillRect(L, 0, over, H); x.globalCompositeOperation = 'source-over'; } else if (air === 'snow') { x.globalCompositeOperation = 'multiply'; x.fillStyle = '#c4d6f8'; x.fillRect(L, 0, over, H); x.globalCompositeOperation = 'screen'; x.fillStyle = '#26304a'; x.fillRect(L, 0, over, H); x.globalCompositeOperation = 'source-over'; } else if (air === 'day') { x.globalCompositeOperation = 'screen'; x.fillStyle = '#54533c'; x.fillRect(L, 0, over, H); x.globalCompositeOperation = 'source-over'; }
  if (air !== 'day') { x.globalCompositeOperation = 'lighter'; LAMPS.forEach(([a, b, r], i) => { x.globalAlpha = (air === 'night' ? .75 : .3) + Math.sin(t * 5 + i * 2) * .04 + Math.sin(t * 13 + i) * .03; x.drawImage(warm, a - r * 1.5, b - r * 1.5, r * 3, r * 3); }); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  const bits = air === 'snow' ? snow : petals, n = Math.round((air === 'snow' ? 90 : 22) * over / W); if (bits.length > n * 1.5) bits.length = n; while (bits.length < n) bits.push({ x: L + Math.random() * over, y: Math.random() * H, p: Math.random() * 6, s: .6 + Math.random() * .8 });
  for (const f of bits) { f.y += (air === 'snow' ? 60 : 42) * f.s * dt; f.x += (Math.sin(t + f.p) * 24 - 14) * dt; if (f.y > H) { f.y = -10; f.x = L + Math.random() * (over + 150); } if (f.x < L - 10) f.x = R; x.save(); x.translate(f.x, f.y); if (air === 'snow') { x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(0, 0, 3.2 * f.s, 0, TAU); x.fill(); } else { x.rotate(t * f.s + f.p); x.scale(f.s, f.s * (.4 + .6 * Math.abs(Math.sin(t * 1.4 + f.p)))); x.fillStyle = '#ffc4dc'; x.beginPath(); x.ellipse(0, 0, 7, 4.5, 0, 0, TAU); x.fill(); } x.restore(); }
}
function tag(x, p) { // name and speech, in screen pixels
  const a = (p.x - view.x) * view.s, b = (headY(p) - view.y) * view.s; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 13px Anuphan, "Noto Sans Thai", Tahoma, sans-serif';
  if (a < -30 || a > boxW + 30) return;
  const s = `${p.n} · Lv ${p.lv}`, w = x.measureText(s).width + 18; x.fillStyle = p === me ? 'rgba(90,50,20,.86)' : 'rgba(24,18,52,.78)'; x.beginPath(); x.roundRect(a - w / 2, b - 24, w, 22, 11); x.fill(); x.fillStyle = p.gold ? '#ffd76a' : '#fff'; x.fillText(s, a, b - 12.5);
  if (p.say && performance.now() < p.sayEnd && !muted.has(p.c)) {
    x.font = '15px Anuphan, "Noto Sans Thai", Tahoma, sans-serif'; const lines = [], words = [...new Intl.Segmenter('th', { granularity: 'word' }).segment(p.say)].map(q => q.segment); let l = ''; for (const q of words) { if (l && x.measureText(l + q).width > 190) { lines.push(l); l = q; } else l += q; } if (l) lines.push(l);
    const lw = Math.min(260, Math.max(...lines.map(q => x.measureText(q).width))) + 24, h = lines.length * 21 + 12, y = b - 32 - h, c = clamp(a, lw / 2 + 6, boxW - lw / 2 - 6); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(c - lw / 2, y, lw, h, 14); x.fill(); x.beginPath(); x.moveTo(a - 7, y + h - 1); x.lineTo(a + 7, y + h - 1); x.lineTo(a, y + h + 8); x.fill(); x.fillStyle = '#333b66'; lines.forEach((q, i) => x.fillText(q, c, y + 17 + i * 21, 260));
  }
}
let sharp = 2, slow = 0, cam = [0, 0], boxW = 0, boxH = 0; const measure = () => { boxW = cv.clientWidth; boxH = cv.clientHeight; }; addEventListener('resize', measure);
function fitView(snap, dt = 0) {
  if (snap) measure(); const w = boxW, h = boxH, r = Math.min(devicePixelRatio || 1, sharp); if (!w || !h) return; if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  const cover = Math.max(w / W, h / H) * (w < 700 ? 1.12 : 1);
  // On a computer the camera steps back until people stand about a third of the screen high; the painting then sits in the middle.
  const s = w >= 700 && h >= 560 ? Math.max(Math.min(cover, h / H * 1.3), w / W / 3) : cover, inX = v => w / s > W ? (W - w / s) / 2 : clamp(v, 0, W - w / s), tx = inX(me.x - w / s / 2), ty = clamp(me.y - 90 - h / s / 2, 0, H - h / s), f = 1 - Math.exp(-dt * 6);
  // Two gentle steps in a row: the camera starts and stops softly.
  if (snap) { cam = [tx, ty]; view = { s, x: tx, y: ty, r }; return; } cam = [lerp(cam[0], tx, f), lerp(cam[1], ty, f)]; view = { s, x: inX(lerp(view.x, cam[0], f)), y: clamp(lerp(view.y, cam[1], f), 0, H - h / s), r };
}
function draw(t, dt) { ctx.setTransform(view.r * view.s, 0, 0, view.r * view.s, -view.x * view.s * view.r, -view.y * view.s * view.r); scene(ctx, t, dt); ctx.setTransform(view.r, 0, 0, view.r, 0, 0); for (const p of [...all.values(), me]) tag(ctx, p); for (const f of floats) { const a = (t - f.t) / 1.8; if (a > 1) continue; ctx.globalAlpha = 1 - a; ctx.font = '700 20px Mali, Anuphan, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = '#4a2a08'; ctx.fillStyle = '#ffe27a'; const p = [(me.x - view.x) * view.s + 46, (headY(me) - view.y) * view.s + 14 - a * 40]; ctx.strokeText(f.s, ...p); ctx.fillText(f.s, ...p); ctx.globalAlpha = 1; } floats = floats.filter(f => t - f.t < 1.8); }
let floats = [];
function frame(now) {
  if (!on) return; const t = now / 1000, dt = Math.min(.05, t - last || 0); last = t;
  // A phone that cannot keep up gets a slightly softer picture rather than a stuttering one.
  slow = lerp(slow, dt, .04); if (slow > .024 && sharp > 1) { sharp = Math.max(1, Math.min(devicePixelRatio || 1, sharp) - .35); slow = .012; }
  for (const p of all.values()) live(p, dt, t); live(me, dt, t); fitView(false, dt); draw(t, dt); requestAnimationFrame(frame);
}

/* ---------- soaking brings exp ---------- */
let soakMs = 0, soakAt = 0;
function soakTick() {
  if (!on) return; const now = Date.now(), d = Math.min(1500, now - soakAt); soakAt = now; const box = $('#spaSoak'), s = app.soak();
  if (me.wet && !document.hidden) { if (s.left > 0) soakMs += d; } box.hidden = !me.wet; if (!me.wet) return;
  if (s.left > 0 && soakMs >= s.every * 1000) { soakMs = 0; const n = app.soak(true).got; if (n) floats.push({ s: `+${n} EXP`, t: performance.now() / 1000 }); }
  const q = app.soak(); box.querySelector('b').textContent = q.left > 0 ? `แช่น้ำพุร้อน +${q.give} EXP ใน ${Math.ceil(q.every - soakMs / 1000)} วิ` : 'วันนี้แช่ได้ EXP ครบแล้ว'; box.querySelector('small').textContent = `วันนี้ ${q.max - q.left}/${q.max} EXP`; box.querySelector('i').style.width = (q.left > 0 ? soakMs / q.every / 10 : 100) + '%';
}

/* ---------- others in the garden ---------- */
const T = 'spa', where = () => { const e = me.path[me.path.length - 1]; return e ? [Math.round(e[0]), Math.round(e[1])] : [Math.round(me.x), Math.round(me.y)]; };
function tell(now) { clearTimeout(sendT); const wait = 450 - (Date.now() - sentAt); if (wait > 0 && !now) { sendT = setTimeout(() => tell(true), wait); return; } if (!on) return; sentAt = Date.now(); const [lv, gold] = app.rank(); Net.pub(T, { t: 's', f: cid, n: app.name(), l: lv, o: gold ? 1 : 0, c: me.look, x: Math.round(me.x), y: Math.round(me.y), e: where(), a: me.act }); }
const text = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n) : '';
function hear(m) {
  const f = m.f; if (!on || typeof f !== 'string' || !/^[0-9a-f]{12}$/.test(f) || f === cid) return; const had = all.get(f);
  if (m.t === 'hi') jam.hear(m); else if (m.t === 'm' || m.t === 'mn' || m.t === 'mv') return jam.hear(m, !!had);
  if (m.t === 'hi') { clearTimeout(sendT); sendT = setTimeout(() => tell(true), Math.random() * 500); return; }
  if (m.t === 'bye') { if (all.delete(f)) count(); return; }
  if (m.t === 'c') { const s = text(m.x, 100); if (had && s && !muted.has(f)) speak(had, s); return; }
  if (m.t !== 's' || !had && all.size >= 30) return; const look = cleanLook(m.c), n = text(m.n, 20) || 'เพื่อน', ok = v => Number.isFinite(v) && v >= 0 && v <= H; if (!look || !ok(m.x) || !ok(m.y) || !Array.isArray(m.e) || !ok(m.e[0]) || !ok(m.e[1])) return;
  let p = had; if (!p) { p = person(f, n, look, ...nearest(m.x, m.y)); all.set(f, p); note(`${n} เข้ามาที่บ่อน้ำพุร้อน`); count(); tell(); }
  p.n = n; p.look = look; Outfit.ready(look.g, look.w); p.lv = Number.isInteger(m.l) && m.l > 0 && m.l < 1000 ? m.l : 1; p.gold = m.o === 1 ? 'gold' : ''; p.seen = Date.now();
  const e = p.path[p.path.length - 1] || [p.x, p.y]; if (Math.hypot(e[0] - m.e[0], e[1] - m.e[1]) > 14) { if (Math.hypot(p.x - m.x, p.y - m.y) > 260) [p.x, p.y] = nearest(m.x, m.y), p.wet = kind(p.x, p.y) === 2 ? 1 : 0; go(p, ...m.e); }
  const known = ['wave', 'dance', 'six', 'samba', 'spin', 'sit'].includes(m.a); p.next = known && p.path.length ? m.a : ''; // still walking here: the pose begins on arrival
  if (known ? p.act !== m.a && !p.path.length && !(p.did === m.a && performance.now() / 1000 - p.didAt < 2) : false) act(p, m.a); else if (!m.a && p.act === 'sit') p.act = '';
}
function speak(p, s) { p.say = s; p.sayEnd = performance.now() + 4000 + s.length * 60; const e = el('p', ''); e.append(el('b', p.gold, p.n + ' '), s); const l = $('#spaLog'); l.append(e); while (l.children.length > 40) l.firstChild.remove(); l.scrollTop = l.scrollHeight; if (p !== me) app.beep(700); }
function note(s) { const l = $('#spaLog'); l.append(el('p', 'n', s)); while (l.children.length > 40) l.firstChild.remove(); l.scrollTop = l.scrollHeight; }
function count() { $('#spaN').textContent = `${all.size + 1} คนที่นี่`; jam.draw(); }
const jam = Jam({ $, el, cid, store: app.store, toast: app.toast, name: app.name, note, text, people: () => all.size + 1, send: m => Net.pub(T, { ...m, f: cid }) });

/* ---------- coming and going ---------- */
let look = cleanLook(app.store('localStorage', 'bc-char')), fit;
// Outfits and their tickets. Read again before every change, since another tab may have changed them.
const readFit = () => fit = Outfit.load(app.store('localStorage', 'bc-fit'), app.rank()[0]), keepFit = () => app.store('localStorage', 'bc-fit', fit), wearNow = () => { if (look) look.w = fit.wear[look.g]; };
function syncFit() { const had = app.store('localStorage', 'bc-fit'); readFit(); const n = Outfit.level(fit, app.rank()[0]); if (!had || n) keepFit(); if (n) app.toast(`ได้บัตรสุ่มชุด ${n} ใบจากเลเวลอัป`); wearNow(); if ($('#dFit').open) drawFit(); tickets(); }
function won() { readFit(); if (Outfit.win(fit, app.day())) { keepFit(); app.toast('ชนะครั้งแรกของวัน ได้บัตรสุ่มชุด 1 ใบ'); tickets(); } }
const tickets = () => { for (const b of document.querySelectorAll('.fitN')) b.textContent = fit.tk; };
async function start() {
  if (on) return; try { await Promise.all([ready(), Outfit.fetchSet(look.g, look.w).catch(() => 0)]); } catch { app.toast('โหลดฉากไม่สำเร็จ ลองอีกครั้ง'); return app.home(); }
  if (document.body.dataset.s !== 'spa') return; on = true; all.clear(); $('#spaLog').replaceChildren(); me = person(cid, app.name(), look, ...START); hud(); jam.start(); count(); fitView(true); last = performance.now() / 1000; soakMs = 0; soakAt = Date.now(); note('แตะที่ไหนก็ได้เพื่อเดินไป แตะในบ่อเพื่อลงแช่');
  off = [Net.on(T, hear, null, () => { Net.pub(T, { t: 'hi', f: cid }); tell(); }), Net.tick(() => { jam.tick(); if (Date.now() - sentAt > 7000) tell(true); for (const [k, p] of all) if (Date.now() - p.seen > 24000) { all.delete(k); count(); } })]; const iv = setInterval(soakTick, 500); off.push(() => clearInterval(iv));
  Net.pub(T, { t: 'hi', f: cid }); tell(true); requestAnimationFrame(frame);
}
function stop() { if (!on) return; Net.pub(T, { t: 'bye', f: cid }); on = false; clearTimeout(sendT); off.forEach(f => f()); off = []; all.clear(); jam.stop(); document.body.classList.remove('clean'); }
addEventListener('pagehide', () => { if (on) Net.pub(T, { t: 'bye', f: cid }); });
function enter() { if (!look) return edit(true); app.show('spa'); start(); }
function hud() { syncFit(); if (!me) return; const [lv, gold, xp, need, gem, tk] = app.rank(); me.lv = lv; me.gold = gold; me.n = app.name(); $('#spaMe').src = app.pic(); $('#spaLv').textContent = `Lv.${lv}`; $('#spaXp').textContent = `${xp} / ${need}`; $('#spaBar i').style.width = xp / need * 100 + '%'; $('#spaGem').textContent = gem.toLocaleString('en'); $('#spaTk').textContent = tk; }
cv.addEventListener('click', e => {
  if (!on) return; if (document.body.classList.contains('clean')) return document.body.classList.remove('clean'); const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / view.s + view.x, y = (e.clientY - r.top) / view.s + view.y;
  const hit = [...all.values()].sort((a, b) => b.y - a.y).find(p => Math.abs(p.x - x) < 90 * size(p.y) && y < p.y && y > headY(p)); $('#spaWho').hidden = true; if (hit) return card(hit);
  const gx = clamp(x, 0, W - 1); if (go(me, gx, y)) { ring = [gx, y]; tell(); }
});
// On a phone the dances fold away behind one button.
$('#spaDn').addEventListener('click', () => { const o = $('#spaActs').classList.toggle('open'); $('#spaDn').setAttribute('aria-expanded', o); });
let ring = null;
function card(p) { const c = $('#spaWho'), b = el('button', '', muted.has(p.c) ? 'เลิกซ่อนข้อความ' : 'ซ่อนข้อความ'), h = el('button', 'go', 'ทักทาย'); b.type = h.type = 'button'; b.addEventListener('click', () => { muted.has(p.c) ? muted.delete(p.c) : muted.add(p.c); c.hidden = true; }); h.addEventListener('click', () => { c.hidden = true; me.path = []; act(me, 'wave'); sayIt(`สวัสดี ${p.n}`); tell(); }); c.replaceChildren(el('b', p.gold, `${p.n} · Lv ${p.lv}`), h, b); c.hidden = false; }
function sayIt(s) { s = text(s, 100); if (!s) return; speak(me, s); Net.pub(T, { t: 'c', f: cid, x: s }); }
$('#spaForm').addEventListener('submit', e => { e.preventDefault(); const i = $('#spaMsg'); sayIt(i.value); i.value = ''; });
document.querySelectorAll('#spaActs [data-act]').forEach(b => b.addEventListener('click', () => { if (!on) return; const a = b.dataset.act; me.path = []; if (me.wet && a === 'sit') return app.toast('แช่น้ำอยู่แล้ว นั่งสบาย ๆ ได้เลย'); me.dir = 'f'; me.act === a ? me.act = '' : act(me, a); tell(); }));
$('#spaFit').addEventListener('click', () => openFit()); $('#spaDress').addEventListener('click', () => edit(false)); $('#spaBack').addEventListener('click', () => app.home()); $('#spaHome').addEventListener('click', () => app.first()); $('#spaLuck').addEventListener('click', () => app.luck());
$('#spaHide').addEventListener('click', () => { document.body.classList.add('clean'); app.toast('แตะจอเพื่อแสดงปุ่มอีกครั้ง'); });
const AIR = [['eve', 'ยามเย็น'], ['night', 'กลางคืน'], ['snow', 'หิมะตก'], ['day', 'กลางวัน']]; air = app.store('localStorage', 'bc-air') || 'eve'; if (!AIR.some(a => a[0] === air)) air = 'eve';
$('#spaAir').addEventListener('click', () => { const i = (AIR.findIndex(a => a[0] === air) + 1) % AIR.length; air = AIR[i][0]; app.store('localStorage', 'bc-air', air); app.toast(`บรรยากาศ: ${AIR[i][1]}`); });
$('#spaCam').addEventListener('click', () => { if (!on) return; cv.toBlob(b => { if (!b) return; const a = el('a'); a.href = URL.createObjectURL(b); a.download = 'onsen.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); app.toast('บันทึกรูปแล้ว'); }); });

/* ---------- making a character ---------- */
let draft = null, first = false, turn = 0, previewOn = false; const dlg = $('#dChar'), pv = $('#charView');
async function edit(isFirst) { first = isFirst; readFit(); draft = { ...(look || { g: 'm', h: 0, k: 0, s: 0, p: 0, a: 0 }) }; draft.w = fit.wear[draft.g]; turn = 0; choices(); dlg.showModal(); try { await ready(); } catch { dlg.close(); return app.toast('โหลดตัวละครไม่สำเร็จ ลองอีกครั้ง'); } if (!previewOn) { previewOn = true; requestAnimationFrame(preview); } }
function preview(now) { if (!dlg.open) { previewOn = false; return; } const t = now / 1000, x = pv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, pv.width, pv.height); const s = pv.height / 640; x.translate(pv.width / 2, pv.height * .93); x.scale(s, s); x.fillStyle = 'rgba(60,30,30,.25)'; x.beginPath(); x.ellipse(0, 0, 105, 20, 0, 0, TAU); x.fill(); const c = t % 9, w = c > 3 && c < 6 ? 1 : 0; figure(x, draft, { dir: 'frbl'[turn], walk: w, step: t * 9, act: c > 7 ? 'wave' : '', k: clamp((c - 7) * 4, 0, 1), t, blink: t % 3.2 < .16 ? 1 : 0, look: [Math.sin(t * .9), 0], tilt: Math.sin(t) * .03 }); requestAnimationFrame(preview); }
const css = (key, c, base) => key === 'k' ? `rgb(${[252, 224, 206].map((v, i) => Math.min(255, v * (c ? c[i] : 1))).join()})` : `rgb(${(c || base).join()})`;
function choices() {
  const row = (name, items) => { const f = el('fieldset'), l = el('legend', '', name); f.append(l, ...items); return f; }, btn = (cls, on, label, f) => { const b = el('button', cls); b.type = 'button'; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', label); b.addEventListener('click', () => { f(); choices(); }); return b; };
  const word = (t, on, f) => { const b = btn('wd', on, t, f); b.textContent = t; return b; };
  // What is put on here is only kept once the button is pressed.
  const g = draft.g, own = fit.own[g].slice().sort((a, b) => a - b), to = n => () => { draft.g = n; draft.w = fit.wear[n]; }, dress = f => { fit.wear[g] = draft.w; f(); draft.w = fit.wear[g]; Outfit.ready(g, draft.w); };
  const suit = i => { const b = btn('ft', i ? !!draft.w && draft.w.every(n => n === i) : !draft.w, i ? Outfit.NAMES[g][i - 1] : 'ชุดเริ่มต้น', () => dress(() => Outfit.all(fit, g, i))); b.title = i ? Outfit.NAMES[g][i - 1] : 'ชุดเริ่มต้น'; if (i) b.append(shot(g, i)); else b.textContent = 'ชุดเริ่มต้น'; return b; };
  const more = el('button', 'go'); more.type = 'button'; more.append('สุ่มชุดใหม่ · บัตร ', el('span', 'fitN', String(fit.tk)), ' ใบ'); more.addEventListener('click', () => openFit(draft.g));
  const wardrobe = row(`ชุดของฉัน (${own.length}/${Outfit.COUNT[g]})`, [suit(0), ...own.map(suit), more]);
  const mix = Outfit.SLOTS.map((n, s) => {
    const l = el('div', 'mix'), at = draft.w ? own.indexOf(draft.w[s]) : -1, step = (d, t) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-label', `${n} ${d < 0 ? 'ก่อนหน้า' : 'ถัดไป'}`); b.addEventListener('click', () => { dress(() => Outfit.put(fit, g, s, own[(at + d + own.length) % own.length])); choices(); $('#charPick').querySelectorAll('.mix')[s].children[d < 0 ? 1 : 3].focus(); }); return b; };
    l.append(el('b', '', n), step(-1, '‹'), el('span', '', at < 0 ? '' : Outfit.NAMES[g][own[at] - 1]), step(1, '›')); return l;
  });
  $('#charPick').replaceChildren(row('ตัวละคร', [word('ชาย', g === 'm', to('m')), word('หญิง', g === 'f', to('f'))]), wardrobe, ...(draft.w ? own.length > 1 ? [row('สลับทีละชิ้น', mix)] : [el('p', 'tiny', 'มีครบ 2 ชุดเมื่อไร จะสลับผม เสื้อ กางเกง รองเท้า ข้ามชุดกันได้')] : [...PARTS.map(([k, n, list, base]) => row(n, list.map((c, i) => { const b = btn('sw', draft[k] === i, `${n}แบบ ${i + 1}`, () => draft[k] = i); b.style.background = css(k, c, base); return b; }))), row('บนหัว', HEADS.map((h, i) => word(h, draft.a === i, () => draft.a = i)))]));
}
$('#charTurn').addEventListener('click', () => turn = (turn + 1) % 4);
$('#charOk').addEventListener('click', () => { const w = draft.w; readFit(); fit.wear[draft.g] = Outfit.clean(draft.g, w); keepFit(); look = cleanLook(draft); wearNow(); app.store('localStorage', 'bc-char', look); dlg.close(); if (on) { me.look = look; tell(); } else if (first) enter(); });

/* ---------- drawing outfits ---------- */
const df = $('#dFit'), fv = $('#fitView'); let fg = 'm', drawn = 0, busy = false, fitOn = false, shownAt = 0;
const shot = (g, i) => { const e = el('i', 'shot'), t = Outfit.thumb(g, i); e.style.backgroundPosition = `${t.x}% ${t.y}%`; return e; };
function openFit(g) { readFit(); fg = g || (look ? look.g : 'm'); drawn = 0; drawFit(); if (!df.open) df.showModal(); df.scrollTop = 0; if (!fitOn) { fitOn = true; requestAnimationFrame(fitFrame); } }
function drawFit() {
  const own = fit.own[fg], all = Outfit.COUNT[fg], full = own.length >= all; tickets(); $('#fitGem').textContent = app.rank()[4].toLocaleString('en');
  $('#fitM').setAttribute('aria-pressed', fg === 'm'); $('#fitF').setAttribute('aria-pressed', fg === 'f'); $('#fitGo').disabled = busy || full || fit.tk < 1; $('#fitM').disabled = $('#fitF').disabled = busy;
  $('#fitGo b').textContent = full ? 'สะสมครบทุกชุดแล้ว' : 'สุ่ม 1 ชุด'; $('#fitWhy').textContent = full ? '' : fit.tk < 1 ? 'บัตรหมดแล้ว ดูวิธีรับบัตรด้านล่าง' : `ได้ชุดใหม่แน่นอน ไม่มีชุดซ้ำ เหลืออีก ${all - own.length} ชุด`;
  $('#fitSwap').disabled = busy || app.rank()[4] < Outfit.PRICE; $('#fitN2').textContent = `ชุด${fg === 'm' ? 'ผู้ชาย' : 'ผู้หญิง'} (${own.length}/${all})`;
  $('#fitAll').replaceChildren(...Outfit.NAMES[fg].map((n, k) => { const i = k + 1, has = own.includes(i), b = el('button', `ft${has ? '' : ' no'}`); b.type = 'button'; b.setAttribute('aria-pressed', drawn === i); b.setAttribute('aria-label', has ? n : `ชุดที่ ${i} ยังไม่มี`); b.title = has ? n : 'ยังไม่มี'; b.append(shot(fg, i)); b.disabled = !has || busy; b.addEventListener('click', () => showFit(i)); return b; }));
  $('#fitWear').hidden = !drawn || busy; $('#fitName').textContent = busy ? 'กำลังสุ่ม…' : drawn ? Outfit.NAMES[fg][drawn - 1] : 'ใครจะออกมานะ';
}
function showFit(i) { drawn = i; shownAt = performance.now(); Outfit.ready(fg, [i, i, i, i]); drawFit(); df.scrollTop = 0; }
async function pullFit() {
  if (busy) return; readFit(); const i = Outfit.pull(fit, fg); if (!i) return drawFit(); keepFit(); busy = true; drawn = 0; drawFit(); app.beep(440, 520, 620);
  await Promise.all([Outfit.fetchSet(fg, [i, i, i, i]).catch(() => 0), new Promise(r => setTimeout(r, app.calm ? 100 : 1500))]);
  busy = false; readFit(); showFit(i); app.sparkle(100); app.beep(660, 880, 1100, 1320); $('#fitSay').textContent = `ได้ชุด ${Outfit.NAMES[fg][i - 1]}`;
}
function fitFrame(now) {
  if (!df.open) { fitOn = false; return; } const t = now / 1000, x = fv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, fv.width, fv.height); x.translate(fv.width / 2, fv.height * .93); const s = fv.height / 640; x.scale(s, s);
  if (drawn) {
    const a = (now - shownAt) / 1000, c = a % 8, dir = c < 3 ? 'f' : c < 4 ? 'l' : c < 5 ? 'b' : c < 6 ? 'r' : 'f', k = Math.min(1, a * 3); x.fillStyle = 'rgba(40,20,60,.3)'; x.beginPath(); x.ellipse(0, 0, 100, 18, 0, 0, TAU); x.fill(); x.scale(k, k); const i = drawn;
    if (!Outfit.draw(x, fg, [i, i, i, i], { dir, flip: 1, walk: c > 3 && c < 6 ? 1 : 0, step: t * 9, act: c < 2.4 && c > .3 ? 'wave' : '', k: clamp((c - .3) * 4, 0, 1), t, blink: t % 3.2 < .16 ? 1 : 0, look: [0, 0], tilt: Math.sin(t) * .03, warm: 0 })) { x.fillStyle = '#fff'; x.font = '600 30px Mali, sans-serif'; x.textAlign = 'center'; x.fillText('กำลังโหลด…', 0, -260); }
  } else { // the gift the outfit jumps out of
    const j = busy && !app.calm ? 1 : 0, sh = j * Math.sin(t * 38) * .07, h = 1 + j * Math.sin(t * 17) * .04; x.fillStyle = 'rgba(40,20,60,.3)'; x.beginPath(); x.ellipse(0, 0, 150, 22, 0, 0, TAU); x.fill(); x.rotate(sh); x.scale(1, h); x.lineJoin = 'round'; x.lineWidth = 8; x.strokeStyle = '#8a3f78';
    const b = (a, c, w, q, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, c, w, q, 14); x.fill(); x.stroke(); }; b(-125, -210, 250, 210, '#ffb7d5'); b(-145, -270 - j * Math.abs(Math.sin(t * 9)) * 14, 290, 70, '#ff8fbd'); x.fillStyle = '#ffe27a'; x.fillRect(-22, -206, 44, 202); x.fillRect(-22, -266 - j * Math.abs(Math.sin(t * 9)) * 14, 44, 62);
    for (const m of [-1, 1]) { x.save(); x.translate(0, -272); x.scale(m, 1); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(30, -80, 120, -70, 96, -14); x.bezierCurveTo(80, 12, 30, 8, 0, 0); x.fillStyle = '#ffe27a'; x.fill(); x.strokeStyle = '#c98a1a'; x.stroke(); x.restore(); }
    x.fillStyle = '#8a3f78'; x.font = '700 92px Mali, sans-serif'; x.textAlign = 'center'; x.fillText('?', -72, -70); x.fillText('?', 74, -70);
  }
  requestAnimationFrame(fitFrame);
}
$('#fitGo').addEventListener('click', pullFit); for (const [id, g] of [['#fitM', 'm'], ['#fitF', 'f']]) $(id).addEventListener('click', () => { fg = g; drawn = 0; drawFit(); });
$('#fitSwap').addEventListener('click', () => { if (busy) return; readFit(); if (app.spend(Outfit.PRICE)) { fit.tk++; keepFit(); app.beep(660, 880); app.toast(`แลกเพชร ${Outfit.PRICE} เป็นบัตรสุ่มชุด 1 ใบแล้ว`); } drawFit(); });
$('#fitWear').addEventListener('click', () => { if (!drawn) return; readFit(); Outfit.all(fit, fg, drawn); keepFit(); if (!look) { df.close(); return edit(true).then(() => { draft.g = fg; draft.w = fit.wear[fg]; choices(); }); } look = { ...look, g: fg, w: fit.wear[fg] }; app.store('localStorage', 'bc-char', look); if (on) { me.look = look; tell(); } if (dlg.open) { draft = { ...draft, g: fg, w: look.w }; choices(); } df.close(); app.toast(`ใส่ชุด${Outfit.NAMES[fg][drawn - 1]}แล้ว`); });
df.addEventListener('close', () => { if (dlg.open) { const w = draft.w; readFit(); fit.wear[draft.g] = Outfit.clean(draft.g, w) || 0; choices(); } });
syncFit();
return { enter, stop, won, openFit, hud, edit, on: () => on, look: () => look, test: { jam, fit: () => fit, figure, ready, view: () => view, route, kind, nearest, size, me: () => me, all } };
};
