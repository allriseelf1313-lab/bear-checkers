{
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, calm ? Math.min(ms, 60) : ms));
const store = (area, k, v) => { try { const s = window[area]; if (v === undefined) return JSON.parse(s.getItem(k)); v === null ? s.removeItem(k) : s.setItem(k, JSON.stringify(v)); } catch { return null; } };
const uid = () => Math.random().toString(36).slice(2, 10);
const pick = a => a[Math.floor(Math.random() * a.length)];
const COLOR = ['ชมพู', 'เหลือง'];

/* ---------- state ---------- */
// Profile picture: "p0".."p4" = a drawn one, otherwise a data URI.
const saved = store('localStorage', 'bc-me') || {};
const prof = [Object.assign({ n: '', a: 'p1' }, saved.a), Object.assign({ n: '', a: 'p3' }, saved.b)];
let face = saved.face !== false, sound = saved.sound !== false;
const src = a => /^p[0-4]$/.test(a) ? Art.presets[+a[1]] : a;
let mode = 'bot', level = 1, wins = [0, 0], chat = [], hist = [], speaker = 0;
let S, sel = null, prog = null, busy = false, epoch = 0, hint = null, talk = [null, null];
const fresh = g => ({ g, v: 0, b: Rules.start(), t: (g - 1) % 2, q: 0, lm: null, over: null, rs: false }); // over: 0/1 winner, 2 draw
const net = { room: null, code: '', role: '', cid: store('sessionStorage', 'bc-cid') || uid(), opp: null, oppHere: false, seat: 0, msgs: [], seen: new Set(), clean: true, small: '', people: 0 };
store('sessionStorage', 'bc-cid', net.cid);
const view = () => mode === 'net' && net.seat === 1 ? 1 : 0;
const mySide = () => mode === 'net' ? net.seat : 0;
const player = i => {
  if (mode === 'net') { if (net.seat === i) return { n: prof[0].n || 'ฉัน', a: prof[0].a }; const o = net.names?.[i]; return o || { n: 'รอเพื่อน…', a: 'p0' }; }
  if (i === 0) return { n: prof[0].n || 'ผู้เล่น 1', a: prof[0].a };
  return mode === 'bot' ? { n: 'หมีขาว', a: 'p0' } : { n: prof[1].n || 'ผู้เล่น 2', a: prof[1].a };
};
const canPlay = () => S.over === null && !busy && (mode === 'two' || (mode === 'bot' ? S.t === 0 : S.t === net.seat && net.oppHere));
const saveMe = () => store('localStorage', 'bc-me', { a: prof[0], b: prof[1], face, sound });
const saveGame = () => store('sessionStorage', 'bc-game', { mode, level, wins, S, hist: hist.slice(-60), chat: chat.slice(-50), net: mode === 'net' ? { code: net.code, role: net.role, opp: net.opp } : null });

/* ---------- sound ---------- */
let ac;
function beep(...fs) {
  if (!sound) return;
  try {
    ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume().catch(() => {});
    fs.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .09; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .17); });
  } catch { /* no audio here */ }
}

/* ---------- board ---------- */
const board = $('#board'), cells = [], els = new Map();
for (let i = 0; i < 64; i++) {
  const dark = ((i >> 3) + (i & 7)) % 2, e = document.createElement(dark ? 'button' : 'i');
  if (dark) { e.type = 'button'; e.addEventListener('click', () => tap(view() ? 63 - i : i)); }
  board.append(e); cells.push(e);
}
const place = (el, sq) => { const p = view() ? 63 - sq : sq; el.style.transform = `translate(${(p & 7) * 100}%,${(p >> 3) * 100}%)`; };
function skin(el, p) {
  const s = Rules.sideOf(p), d = document.createElement('div');
  el.className = 'pc s' + s;
  if (face) { const im = new Image(); im.alt = ''; im.src = src(player(s).a); d.append(im); }
  if (Rules.isKing(p)) d.insertAdjacentHTML('beforeend', Art.crown);
  el.replaceChildren(d);
}
function rebuild() {
  for (const e of els.values()) e.remove();
  els.clear();
  const b = prog ? prog.b : S.b;
  b.forEach((p, sq) => { if (!p) return; const e = document.createElement('div'); skin(e, p); place(e, sq); board.append(e); els.set(sq, e); });
  paint();
}
async function animate(b, from, to, cap) {
  const e = els.get(from), r = Rules.step(b, from, to, cap ?? -1);
  els.delete(from); els.set(to, e); place(e, to);
  await wait(230);
  if (cap !== undefined) { const c = els.get(cap); els.delete(cap); c.classList.add('gone'); setTimeout(() => c.remove(), 220); beep(520, 700); } else beep(420);
  if (r.crowned) { skin(e, r.b[to]); beep(600, 800, 1050); }
  return r.b;
}
// Turns that still match what the player has tapped so far.
const options = () => {
  const ts = Rules.turns(S.b, S.t);
  if (prog) return ts.filter(t => prog.path.every((q, i) => t.path[i] === q));
  return sel === null ? ts : ts.filter(t => t.path[0] === sel);
};
function paint() {
  const b = prog ? prog.b : S.b, play = canPlay(), ts = play ? Rules.turns(S.b, S.t) : [];
  const starts = new Set(prog ? [] : ts.map(t => t.path[0])), k = prog ? prog.path.length : 1;
  const tos = new Set(play && (prog || sel !== null) ? options().map(t => t.path[k]) : []);
  const cur = prog ? prog.path[k - 1] : sel;
  cells.forEach((e, i) => {
    if (e.tagName === 'I') return;
    const sq = view() ? 63 - i : i, p = b[sq];
    e.className = [starts.has(sq) && 'can', cur === sq && 'sel', tos.has(sq) && 'to', !prog && S.lm && (S.lm[0] === sq || S.lm[S.lm.length - 1] === sq) && 'last', hint && hint.includes(sq) && 'hint'].filter(Boolean).join(' ');
    e.setAttribute('aria-label', `แถว ${(i >> 3) + 1} ช่อง ${(i & 7) + 1} ${p ? (Rules.isKing(p) ? 'ฮอส' : 'เบี้ย') + COLOR[Rules.sideOf(p)] : 'ว่าง'}${tos.has(sq) ? ' เดินมาได้' : ''}`);
  });
  const must = ts[0]?.caps.length;
  [['#pTop', 1 - view()], ['#pBot', view()]].forEach(([id, i]) => {
    const e = $(id), p = player(i), on = S.over === null && S.t === i;
    e.className = `pl s${i}${on ? ' on' : ''}`;
    e.querySelector('img').src = src(p.a);
    e.querySelector('b').textContent = p.n;
    const left = b.filter(x => x && Rules.sideOf(x) === i).length, sm = e.querySelector('small');
    let st = `หมาก${COLOR[i]} เหลือ ${left} ตัว`;
    if (on && mode === 'net' && net.seat >= 0 && !net.oppHere) st = 'รอเพื่อนเข้าห้อง';
    else if (on) st = mode === 'bot' && i === 1 ? 'กำลังคิด…' : play && must ? 'ถึงตาเดิน ต้องกินหมาก' : `ถึงตาเดิน เหลือ ${left} ตัว`;
    sm.className = talk[i] ? 'talk' : ''; sm.textContent = talk[i] || st;
    const w = e.querySelector('strong'); w.textContent = wins[i]; const l = document.createElement('span'); l.textContent = 'ชนะ'; w.append(l);
  });
  const o = $('#over'); o.hidden = S.over === null || busy;
  if (!o.hidden) {
    const draw = S.over === 2, mine = mode === 'two' || S.over === mySide(), w = draw ? null : player(S.over);
    o.querySelector('img').src = Art.stickers[draw ? 'wow' : mine ? 'love' : mode === 'bot' ? 'laugh' : 'cry'];
    o.querySelector('h2').textContent = draw ? 'เสมอกัน' : `${w.n} ชนะ`;
    o.querySelector('p').textContent = draw ? 'สูสีมากทั้งสองฝ่าย' : S.rs ? 'อีกฝ่ายขอยอมแพ้' : 'อีกฝ่ายไม่มีหมากให้เดินแล้ว';
    $('#bAgain').hidden = mode === 'net' && net.seat < 0;
  }
  $('#bUndo').hidden = $('#bHint').hidden = mode === 'net';
  $('#bLink').hidden = mode !== 'net' || net.oppHere; if (mode !== 'net' || net.oppHere) $('#link').hidden = true;
  $('#bUndo').disabled = busy || !hist.length || (mode === 'bot' && S.t === 1 && S.over === null);
  $('#bHint').disabled = !play || !!prog;
  $('#bGive').disabled = S.over !== null || busy || (mode === 'net' && (net.seat < 0 || !net.oppHere)) || (mode === 'bot' && S.t === 1);
  $('#info').textContent = mode === 'net' ? `ห้อง ${net.code} · ${net.people} คน` : mode === 'bot' ? 'คุยกับหมีขาว' : 'สลับคนพิมพ์ที่รูปด้านล่าง';
  const sp = mode === 'two' ? speaker : Math.max(0, mySide());
  $('#who').className = 's' + sp; $('#who img').src = src(mode === 'two' ? player(speaker).a : prof[0].a);
  $('#who').setAttribute('aria-label', mode === 'two' ? `กำลังพิมพ์เป็น ${player(speaker).n} กดเพื่อสลับ` : 'แก้ชื่อและรูปของฉัน');
}
async function tap(sq) {
  if (!canPlay()) return;
  hint = null;
  const k = prog ? prog.path.length : 1;
  if (prog || sel !== null) {
    const t = options().find(t => t.path[k] === sq);
    if (t) {
      const id = epoch, from = t.path[k - 1], base = prog ? prog.b : S.b, path = t.path.slice(0, k + 1);
      busy = true; const nb = await animate(base, from, sq, t.caps[k - 1]);
      if (id !== epoch) return;
      busy = false;
      if (t.path.length === k + 1) { prog = null; sel = null; commit(t); }
      else { prog = { path, b: nb }; paint(); }
      return;
    }
    if (prog) return;
  }
  sel = S.b[sq] && Rules.turns(S.b, S.t).some(t => t.path[0] === sq) ? sq : null;
  paint();
}
function commit(t, remote) {
  const before = S, was = S.b[t.path[0]], now = t.b[t.path[t.path.length - 1]], crowned = was !== now, me = S.t;
  hist.push(before);
  const q = t.caps.length || !Rules.isKing(was) ? 0 : S.q + 1;
  S = { g: S.g, v: S.v + 1, b: t.b, t: 1 - me, q, lm: t.path, over: null, rs: false };
  if (!Rules.turns(S.b, S.t).length) S.over = me; else if (q >= 40) S.over = 2;
  net.clean = false; sel = prog = null;
  if (S.over !== null) finish();
  else if (mode === 'bot') {
    if (crowned) bot(me ? 'myKing' : 'yourKing');
    else if (t.caps.length > 1 || (t.caps.length && Math.random() < .45)) bot(me ? 'iEat' : 'youEat');
  } else if (crowned) bearSay('ว้าว ได้ฮอสแล้ว');
  if (mode === 'net' && !remote) publish();
  paint(); saveGame(); think();
}
function finish() {
  if (S.over < 2) wins[S.over]++;
  beep(520, 660, 780, 1040);
  note(S.over === 2 ? 'ตานี้เสมอกัน' : `${player(S.over).n} ชนะตานี้`);
  if (mode === 'bot') bot(S.over === 2 ? 'draw' : S.over ? 'win' : 'lose'); else bearSay('สนุกมากเลย');
  hop();
}
async function think() {
  if (mode !== 'bot' || S.t !== 1 || S.over !== null) return;
  const id = epoch; await new Promise(r => setTimeout(r, 550)); if (id !== epoch) return;
  const t = Rules.best(S.b, 1, level); await runTurn(t);
}
async function runTurn(t, remote) {
  const id = epoch; busy = true; paint();
  let b = S.b;
  for (let i = 1; i < t.path.length; i++) { b = await animate(b, t.path[i - 1], t.path[i], t.caps[i - 1]); if (id !== epoch) return; await wait(90); if (id !== epoch) return; }
  busy = false; commit(t, remote);
}
function reset(state) { epoch++; busy = false; sel = prog = hint = null; S = state; rebuild(); saveGame(); }
function newGame(first) {
  hist = [];
  reset(fresh(first ? 1 : S.g + 1));
  note(`เกมใหม่ ${player(S.t).n} เดินก่อน`);
  if (mode === 'net') publish();
  think();
}

/* ---------- chat ---------- */
const log = $('#log');
function draw(m) {
  if (m.note) { const p = document.createElement('div'); p.className = 'note'; p.textContent = m.note; log.append(p); }
  else {
    const e = document.createElement('div'), im = new Image(), box = document.createElement('div'), n = document.createElement('small');
    e.className = 'm' + (m.me ? ' me' : ''); im.alt = ''; im.src = src(m.a); n.textContent = m.n; box.append(n);
    const st = /^\[\[(\w+)\]\]$/.exec(m.t);
    if (st && Object.hasOwn(Art.stickers, st[1])) { const i = new Image(); i.className = 'st'; i.src = Art.stickers[st[1]]; i.alt = 'สติกเกอร์หมี' + Art.moods[st[1]]; box.append(i); }
    else { const p = document.createElement('p'); p.textContent = m.t; box.append(p); }
    e.append(im, box); log.append(e);
  }
  while (log.children.length > 120) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
}
function push(m) { chat.push(m); if (chat.length > 120) chat.shift(); draw(m); saveGame(); }
const note = t => push({ note: t });
const talkT = [];
function post(side, who, t, me) {
  push({ n: who.n, a: who.a, t, me });
  if (side >= 0) { talk[side] = t.startsWith('[[') ? 'ส่งสติกเกอร์' : t; clearTimeout(talkT[side]); talkT[side] = setTimeout(() => { talk[side] = null; paint(); }, 5000); paint(); }
}
const LINES = {
  hello: ['สวัสดี เรามาเล่นกันเถอะ', 'หวัดดีจ้า วันนี้อากาศดี ผีเสื้อเยอะเลย'],
  iEat: ['หม่ำ ๆ อร่อยจัง', 'ขอกินตัวนี้นะ', 'งั่ม!'], youEat: ['โอ๊ย หมากเรา', 'กินเก่งจังเลยนะ', 'ตานี้เราเผลอไปหน่อย'],
  myKing: ['เราได้ฮอสแล้ว เย้', 'มงกุฎสวยไหม'], yourKing: ['ว้าว ได้ฮอสแล้วเหรอ', 'น่ากลัวแล้วสิแบบนี้'],
  win: ['เราชนะ! เล่นอีกตาไหม', 'ชนะแล้ว แต่เธอเล่นดีมากเลย'], lose: ['แพ้แล้ว เธอเก่งมาก', 'ยอมเลย ขอแก้มือได้ไหม'], draw: ['เสมอกัน สูสีสุด ๆ'],
  praise: ['เขินเลย ขอบคุณนะ', 'เธอก็เก่งเหมือนกัน'], cute: ['เธอก็น่ารักนะ', 'ขอกอดทีหนึ่ง'], fun: ['ฮ่าฮ่าฮ่า', 'ขำอะไรน่ะ ขำด้วย'], sad: ['ไม่เป็นไรนะ เดี๋ยวก็พลิกกลับมาได้', 'เราอยู่ตรงนี้นะ สู้ ๆ'],
  rules: ['ถ้ากินได้ต้องกินนะ กดปุ่มกติกาด้านบนดูได้เลย'], name: ['เราชื่อหมีขาว ชอบเดินเล่นกับผีเสื้อ'], hint: ['กดปุ่มขอคำใบ้ได้เลย ไม่ถือว่าโกง'], food: ['เราชอบปลากับน้ำผึ้ง', 'พูดเรื่องกินแล้วหิวเลย'], bye: ['บ๊ายบาย แล้วมาเล่นกันอีกนะ'],
  any: ['อื้ม ๆ ฟังอยู่นะ', 'จริงเหรอ เล่าต่อสิ', 'เห็นด้วยเลย', 'คุยไปเดินไปแบบนี้สนุกดี', 'ดูสิ ผีเสื้อบินผ่านไปแล้ว']
};
const KEYS = [[/สวัสดี|หวัดดี|ดีจ้า|ฮัลโหล|hello|\bhi\b/i, 'hello'], [/ใบ้|ช่วย|เดินไง|hint/i, 'hint'], [/กติกา|กฎ|เล่นยังไง|rule/i, 'rules'], [/ชื่อ/, 'name'], [/น่ารัก|รัก|cute|love/i, 'cute'], [/เก่ง|สุดยอด/, 'praise'], [/555|ฮ่า|ขำ|laugh|lol/i, 'fun'], [/เศร้า|แพ้|แย่|ร้องไห้|cry/i, 'sad'], [/กิน|หิว|ข้าว|ขนม/, 'food'], [/บาย|ไปก่อน|bye/i, 'bye']];
function bot(k) { const id = epoch, t = pick(LINES[k]); setTimeout(() => { if (mode === 'bot' && id === epoch) { post(1, player(1), t, false); bearSay(t); beep(760); } }, 500); }
function send(t) {
  t = t.trim().slice(0, 160); if (!t) return;
  if (mode === 'two') return post(speaker, player(speaker), t, speaker === 0);
  post(mySide(), { n: prof[0].n || (mode === 'net' ? 'ฉัน' : 'ผู้เล่น 1'), a: prof[0].a }, t, true);
  if (mode === 'net') { net.msgs.push([uid(), t]); publish(); }
  else { const k = KEYS.find(x => x[0].test(t)); bot(k ? k[1] : 'any'); }
}
$('#form').addEventListener('submit', e => { e.preventDefault(); const i = $('#msg'); send(i.value); i.value = ''; store('sessionStorage', 'bc-draft', null); });
$('#msg').value = store('sessionStorage', 'bc-draft') || '';
$('#msg').addEventListener('input', e => store('sessionStorage', 'bc-draft', e.target.value));
$('#who').addEventListener('click', () => { if (mode === 'two') { speaker = 1 - speaker; paint(); } else openSetup(); });
for (const k in Art.stickers) {
  const b = document.createElement('button'), i = new Image(); b.type = 'button'; b.setAttribute('aria-label', 'ส่งสติกเกอร์หมี' + Art.moods[k]); i.src = Art.stickers[k]; i.alt = ''; b.append(i);
  b.addEventListener('click', () => send(`[[${k}]]`)); $('#stk').append(b);
}

/* ---------- the bear and the butterflies ---------- */
const bear = $('#bear'), say = $('#say'); bear.innerHTML = Art.walker;
const bw = { x: 40, dir: 1, walk: true, until: 0 }; let sayT;
function bearSay(t) { say.textContent = t; say.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => say.hidden = true, 3200); putSay(); }
function putSay() { const W = $('#mid').clientWidth, w = say.offsetWidth; say.style.transform = `translateX(${Math.max(6, Math.min(W - w - 6, bw.x + 52 - w / 2))}px)`; }
function hop() { bear.classList.remove('hop'); void bear.offsetWidth; bear.classList.add('hop'); }
bear.addEventListener('click', () => { hop(); beep(660, 880); bearSay(pick(['โฮ่ ๆ จั๊กจี้', 'เดินเล่นอยู่น่ะ', 'สู้ ๆ นะ', 'เห็นผีเสื้อไหม', 'กอดหน่อย'])); });
const flies = [['#ff8db7', '#ffd95c'], ['#6fc1f0', '#fff'], ['#ffd95c', '#ff8db7'], ['#ff8db7', '#6fc1f0'], ['#fff', '#ffb0cd']].map(([a, b], i) => {
  const host = i < 2 ? $('#mid') : $('#sky'); host.insertAdjacentHTML('beforeend', Art.butterfly(a, b));
  return { e: host.lastElementChild, host, p: i * 1.9 + 1, s: .75 + i * .11 };
});
let lastT = 0;
function frame(now) {
  const dt = Math.min(50, now - lastT) / 1000, T = now / 1000; lastT = now;
  const W = $('#mid').clientWidth - 104;
  if (now > bw.until) { bw.walk = !bw.walk || Math.random() < .5; bw.until = now + (bw.walk ? 4000 + Math.random() * 5000 : 1500 + Math.random() * 1500); if (Math.random() < .3) bw.dir *= -1; }
  if (bw.walk) bw.x += bw.dir * 30 * dt;
  if (bw.x > W) { bw.x = W; bw.dir = -1; } if (bw.x < 0) { bw.x = 0; bw.dir = 1; }
  pose();
  for (const f of flies) {
    const w = f.host.clientWidth - 30, h = f.host.clientHeight - 30, t = T * f.s * .33 + f.p * 7;
    const x = w * (.5 + .34 * Math.sin(t) + .15 * Math.sin(t * 2.3 + f.p)), y = h * (.45 + .3 * Math.sin(t * 1.3 + f.p) + .1 * Math.sin(t * 3.7)) + 5 * Math.sin(T * 5 + f.p);
    f.e.style.transform = `translate(${x}px,${y}px) rotate(${18 * Math.sin(t * 2)}deg)`;
  }
  if (!calm) requestAnimationFrame(frame);
}
const flip = $('#flip');
function pose() { bear.style.transform = `translateX(${bw.x}px)`; bear.classList.toggle('walk', bw.walk); flip.setAttribute('transform', bw.dir < 0 ? 'translate(130 0) scale(-1 1)' : ''); if (!say.hidden) putSay(); }
requestAnimationFrame(frame);

/* ---------- profiles ---------- */
async function readPic(file) {
  const url = URL.createObjectURL(file);
  try { const im = new Image(); im.src = url; await im.decode(); return square(im, 256, .85); } finally { URL.revokeObjectURL(url); }
}
function square(im, n, q) {
  const c = document.createElement('canvas'), k = Math.min(im.naturalWidth, im.naturalHeight), x = c.getContext('2d');
  c.width = c.height = n; x.fillStyle = '#fff'; x.fillRect(0, 0, n, n);
  x.drawImage(im, (im.naturalWidth - k) / 2, (im.naturalHeight - k) / 2, k, k, 0, 0, n, n);
  return c.toDataURL('image/jpeg', q);
}
// Friends get a small copy: everything a player sends live must fit in 4 KB.
async function shrink(a) {
  if (/^p\d$/.test(a)) return a;
  const im = new Image(); im.src = a; await im.decode();
  for (const [n, q] of [[72, .6], [64, .5], [56, .45], [48, .4], [36, .3]]) { const s = square(im, n, q); if (s.length < 2100) return s; }
  return 'p1';
}
prof.forEach((p, i) => {
  const e = document.createElement('div'); e.className = `prof s${i}`; e.id = 'prof' + i;
  e.innerHTML = `<img alt="รูปโปรไฟล์"><div><label for="nm${i}">${i ? 'ชื่อผู้เล่น 2' : 'ชื่อของคุณ'}</label><input type="text" id="nm${i}" maxlength="20" autocomplete="off" placeholder="ตั้งชื่อเล่น"></div><div class="row pick" style="grid-column:1/-1">${Art.presets.map((s, k) => `<button type="button" data-k="p${k}" aria-label="ตัวละครแบบที่ ${k + 1}"><img src="${s}" alt=""></button>`).join('')}<label class="up"><input type="file" id="f${i}" accept="image/*">เลือกรูปจากเครื่อง</label></div><p class="err" style="grid-column:1/-1;margin:0" role="status" hidden></p>`;
  $('#profs').append(e);
  const err = e.querySelector('.err'), show = () => { e.querySelector('img').src = src(p.a); e.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === p.a)); };
  const set = a => { p.a = a; err.hidden = true; show(); changed(); };
  const nm = e.querySelector('input[type=text]'); nm.value = p.n; nm.addEventListener('input', () => { p.n = nm.value.trim(); changed(); });
  e.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => set(b.dataset.k)));
  const load = async f => { if (!f) return; try { set(await readPic(f)); } catch { err.textContent = 'เปิดรูปนี้ไม่ได้ ลองใช้ไฟล์ JPG หรือ PNG'; err.hidden = false; } };
  e.querySelector('[type=file]').addEventListener('change', ev => { load(ev.target.files[0]); ev.target.value = ''; });
  e.addEventListener('dragover', ev => ev.preventDefault());
  e.addEventListener('drop', ev => { ev.preventDefault(); load(ev.dataTransfer.files[0]); });
  show();
});
let picFor = null;
async function changed() {
  saveMe(); if (S) rebuild();
  if (mode === 'net' && net.room) { await fitPic(); publish(); }
}
async function fitPic() { const a = prof[0].a; if (picFor === a) return; try { net.small = await shrink(a); } catch { net.small = 'p1'; } picFor = a; }

/* ---------- setup dialog ---------- */
const setup = $('#setup'), formMode = () => $('[name=mode]:checked').value;
function syncSetup() { const m = formMode(); $('#prof1').hidden = m !== 'two'; $('#oBot').hidden = m !== 'bot'; $('#oNet').hidden = m !== 'net'; $('#bStart').hidden = m === 'net'; }
function openSetup() { $(`[name=mode][value=${mode}]`).checked = true; $(`[name=lv][value="${level}"]`).checked = true; $('#face').checked = face; syncSetup(); setup.showModal(); }
$('#modes').addEventListener('change', syncSetup);
$('#face').addEventListener('change', e => { face = e.target.checked; changed(); });
$('#bNew').addEventListener('click', openSetup); $('#bClose').addEventListener('click', () => setup.close());
$('#bStart').addEventListener('click', () => { const m = formMode(); leave(); mode = m; level = +$('[name=lv]:checked').value; wins = [0, 0]; talk = [null, null]; clearChat(); setup.close(); newGame(true); if (mode === 'bot') bot('hello'); });
const clearChat = () => { chat = []; log.replaceChildren(); };
$('#bRules').addEventListener('click', () => $('#rules').showModal()); $('#bRok').addEventListener('click', () => $('#rules').close());
const sndLabel = () => { const b = $('#bSnd'); b.textContent = 'เสียง: ' + (sound ? 'เปิด' : 'ปิด'); b.setAttribute('aria-pressed', sound); };
$('#bSnd').addEventListener('click', () => { sound = !sound; sndLabel(); saveMe(); beep(660); }); sndLabel();
$('#bAgain').addEventListener('click', () => { if (S.over !== null) newGame(); });
$('#bUndo').addEventListener('click', () => {
  if (!hist.length || busy) return;
  if (S.over !== null && S.over < 2) wins[S.over] = Math.max(0, wins[S.over] - 1);
  let s = hist.pop(); while (mode === 'bot' && s.t === 1 && hist.length) s = hist.pop();
  reset(s); think();
});
$('#bHint').addEventListener('click', () => { if (!canPlay() || prog) return; const t = Rules.best(S.b, S.t, 2); if (t) { hint = t.path; sel = t.path[0]; paint(); bearSay('ลองเดินช่องสีชมพูดูสิ'); } });
let giveT; const give = $('#bGive'), calmGive = () => { clearTimeout(giveT); giveT = 0; give.textContent = 'ยอมแพ้'; };
give.addEventListener('click', () => {
  if (!giveT) { give.textContent = 'กดอีกครั้งเพื่อยอมแพ้'; giveT = setTimeout(calmGive, 3500); return; }
  calmGive(); if (S.over !== null || busy) return;
  const loser = mode === 'net' ? net.seat : S.t; hist.push(S); prog = sel = hint = null;
  S = { ...S, v: S.v + 1, over: 1 - loser, rs: true, lm: null }; net.clean = false; finish(); if (mode === 'net') publish(); rebuild(); saveGame();
});

/* ---------- online rooms ---------- */
// Each player publishes one state object; net.js carries it. Host = side 0.
const netErr = t => $('#netErr').textContent = t;
const NETMSG = { noroom: 'ไม่พบห้องนี้ ตรวจรหัสอีกครั้ง และให้เจ้าของห้องเปิดหน้าเกมค้างไว้', blocked: 'ต่อกับเครื่องเพื่อนไม่ได้ เครือข่ายอาจปิดกั้น ลองเปลี่ยนไปใช้เน็ตมือถือ', server: 'ติดต่อเซิร์ฟเวอร์จับคู่ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง', browser: 'เบราว์เซอร์นี้เล่นออนไลน์ไม่ได้ ลองใช้ Chrome หรือ Safari รุ่นใหม่', taken: 'รหัสห้องนี้มีคนใช้อยู่ กดสร้างห้องอีกครั้ง' };
const invite = () => location.href.split('#')[0] + '#' + net.code;
$('#bLink').addEventListener('click', async () => {
  const b = $('#bLink');
  try { await navigator.clipboard.writeText(invite()); b.textContent = 'คัดลอกแล้ว ส่งให้เพื่อนได้เลย'; setTimeout(() => b.textContent = 'คัดลอกลิงก์ชวนเพื่อน', 2500); }
  catch { const i = $('#link'); i.hidden = false; i.value = invite(); i.focus(); i.select(); }
});
async function enter(code, role, opp, again) {
  netErr('กำลังเชื่อมต่อ…'); $('#bMake').disabled = $('#bJoin').disabled = true;
  try {
    const room = await BearRoom.join(code, role, again);
    leave(); mode = 'net'; wins = [0, 0]; hist = []; talk = [null, null];
    Object.assign(net, { room, code, role, opp: opp || null, oppHere: false, gone: 0, seat: role === 'host' ? 0 : 1, msgs: [], seen: new Set(), clean: true, names: [], people: 1 });
    await fitPic(); clearChat(); reset(fresh(1));
    note(role === 'host' ? `รหัสห้องคือ ${code} กดปุ่มคัดลอกลิงก์แล้วส่งให้เพื่อนได้เลย` : `เข้าห้อง ${code} แล้ว`);
    room.onPeers(c => { if (net.room === room) hear(c.peers); }, () => { if (net.room === room) { net.oppHere = false; note('การเชื่อมต่อหลุด ลองเข้าห้องใหม่อีกครั้ง'); paint(); } });
    publish(); netErr(''); if (setup.open) setup.close(); return true;
  } catch (e) { netErr(NETMSG[e.code] || 'เข้าห้องไม่สำเร็จ ลองอีกครั้ง'); return false; }
  finally { $('#bMake').disabled = $('#bJoin').disabled = false; }
}
function leave() { const r = net.room; net.room = null; net.oppHere = false; if (r) r.leave().catch(() => {}); }
const bytes = o => new TextEncoder().encode(JSON.stringify(o)).length;
function publish() {
  if (!net.room) return;
  const o = { r: net.role, c: net.cid, n: prof[0].n || (net.role === 'host' ? 'เจ้าของห้อง' : 'เพื่อน'), a: net.small, o: net.opp, m: net.msgs = net.msgs.slice(-6), s: { ...S, b: S.b.join('') } };
  while (o.m.length > 1 && bytes(o) > 3900) o.m = o.m.slice(1);
  net.room.presence(o).catch(() => {});
}
// Peers' data is untrusted: check every field before use.
const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
function cleanState(s) {
  if (!s || !int(s.g, 1, 9999) || !int(s.v, 0, 9999) || !int(s.t, 0, 1) || !int(s.q, 0, 99) || typeof s.b !== 'string' || !/^[0-4]{64}$/.test(s.b)) return null;
  if (s.over !== null && !int(s.over, 0, 2)) return null;
  if (s.lm !== null && !(Array.isArray(s.lm) && s.lm.length > 1 && s.lm.length < 20 && s.lm.every(x => int(x, 0, 63)))) return null;
  const b = [...s.b].map(Number); if (b.some((p, i) => p && !(((i >> 3) + (i & 7)) % 2))) return null;
  return { g: s.g, v: s.v, b, t: s.t, q: s.q, lm: s.lm, over: s.over, rs: !!s.rs };
}
function cleanPeer(p) {
  const x = p.presence || {}; if (p.sameTab || p.kind !== 'viewer' || typeof x.c !== 'string' || x.c === net.cid) return null;
  const a = typeof x.a === 'string' && (/^p[0-4]$/.test(x.a) || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{20,4000}$/.test(x.a)) ? x.a : 'p1';
  return { c: x.c, host: x.r === 'host', n: String(x.n || 'เพื่อน').slice(0, 20), a, o: x.o, s: cleanState(x.s), m: Array.isArray(x.m) ? x.m.slice(-6) : [] };
}
const HOLD = 45000;
function hear(raw) {
  net.raw = raw;
  const ps = raw.map(cleanPeer).filter(Boolean); net.people = ps.length + 1;
  const host = ps.find(p => p.host), had = net.oppHere, oldSeat = net.seat; let opp;
  if (net.role === 'host') {
    opp = ps.find(p => !p.host && p.c === net.opp);
    // Keep a dropped player's seat for a while, so a reload does not hand it to a spectator.
    if (opp) net.gone = 0; else if (net.opp && !net.gone) { const room = net.room; net.gone = Date.now(); setTimeout(() => { if (net.room === room && net.gone) hear(net.raw); }, HOLD + 100); }
    if (!opp && !(net.opp && Date.now() - net.gone < HOLD) && (opp = ps.find(p => !p.host))) { net.gone = 0; const again = net.opp; net.opp = opp.c; if (again) { wins = [0, 0]; hist = []; reset({ ...fresh(S.g + 1), t: 0 }); } publish(); }
    if (opp) net.names[1] = opp;
  } else if (host) {
    net.seat = host.o === net.cid || !host.o ? 1 : -1;
    opp = host.o === net.cid ? host : null; net.names[0] = host;
    if (net.seat < 0) { const g = ps.find(p => p.c === host.o); if (g) net.names[1] = g; }
  }
  net.oppHere = !!opp;
  if (opp && !had) { note(`${opp.n} อยู่ในห้องแล้ว`); beep(660, 880); bearSay('เพื่อนมาแล้ว'); }
  if (!opp && had) note('เพื่อนหลุดจากห้อง รอกลับมาเล่นต่อได้');
  if (net.seat < 0 && oldSeat >= 0) note('ห้องเต็มแล้ว ชมเกมและคุยแชทได้');
  for (const p of ps) for (const m of p.m) {
    if (!Array.isArray(m) || typeof m[0] !== 'string' || typeof m[1] !== 'string') continue;
    const k = p.c + m[0]; if (net.seen.has(k)) continue; net.seen.add(k);
    post(p.host ? 0 : p.c === (net.role === 'host' ? net.opp : host?.o) ? 1 : -1, p, m[1].slice(0, 160), false); beep(760);
  }
  net.last = net.seat < 0 ? host : opp; follow(); if (!busy && !prog) rebuild(); else paint();
}
// Take over the other player's newer state; a move is replayed through our own rules.
function follow() {
  const r = net.last?.s; if (!r || busy) return;
  const newer = r.g > S.g || (r.g === S.g && (r.v > S.v || (r.v === S.v && r.rs && !S.rs)));
  if (!newer) return;
  if (r.g === S.g && r.v === S.v + 1 && r.lm && !r.rs && (net.seat < 0 || S.t !== net.seat)) {
    const t = Rules.turns(S.b, S.t).find(t => t.path.join() === r.lm.join());
    if (t) runTurn(t, true).then(follow);
    return;
  }
  if (r.g === S.g && r.rs && net.seat >= 0 && r.over === net.seat && S.over === null) { hist.push(S); S = { ...S, v: r.v, over: r.over, rs: true, lm: null }; prog = sel = null; finish(); publish(); rebuild(); saveGame(); return; }
  if (net.clean || net.seat < 0) { net.clean = r.v === 0; hist = []; reset(r); if (net.seat >= 0) publish(); return; }
  if (r.g > S.g && r.v === 0 && (S.over !== null || net.role !== 'host')) { hist = []; reset({ ...fresh(r.g), t: r.t }); note(`เกมใหม่ ${player(S.t).n} เดินก่อน`); publish(); }
}
$('#bMake').addEventListener('click', () => enter(String(10000 + Math.floor(Math.random() * 90000)), 'host'));
$('#bJoin').addEventListener('click', () => { const c = $('#code').value.trim(); /^\d{5}$/.test(c) ? enter(c, 'guest') : netErr('ใส่รหัสห้องเป็นตัวเลข 5 หลัก'); });

/* ---------- start ---------- */
$('#logo').src = Art.stickers.happy;
const old = store('sessionStorage', 'bc-game'), invited = (/^#(\d{5})$/.exec(location.hash) || [])[1];
function showInvite() { openSetup(); $('[name=mode][value=net]').checked = true; syncSetup(); $('#code').value = invited; netErr('ตั้งชื่อ เลือกรูป แล้วกดเข้าห้องได้เลย'); }
S = fresh(1);
if (invited && old?.net?.code !== invited) { rebuild(); showInvite(); }
else if (old && old.S && old.mode !== 'net') {
  ({ mode, level, wins, S, hist, chat } = old); chat.forEach(draw); rebuild(); think();
} else {
  rebuild();
  if (old?.net?.code) { rebuild(); enter(old.net.code, old.net.role, old.net.opp, true).then(ok => { if (!ok) { mode = 'net'; openSetup(); mode = 'bot'; paint(); } }); }
  else { bot('hello'); openSetup(); }
}
}
