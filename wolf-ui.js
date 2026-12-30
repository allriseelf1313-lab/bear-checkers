// Werewolf on screen and over the network. The browser of whoever starts the game is the moderator:
// it runs Wolf (wolf.js), tells everyone the public part, and seals each player's secret with a key
// only that player and the moderator share. A deputy keeps a sealed copy and takes over if it drops.
const WolfGame = app => {
const { $, el, img, src, cid, beep, toast, bearSay, pose, store } = app;
const note = t => app.had(t) || app.note(t); // a reload must not repeat the news
const R = Wolf.ROLES, own = Object.hasOwn, ID = /^[0-9a-f]{12}$/;
const TALKS = [60, 90, 150, 240], BOTS = [['ถั่วแดง', 'p5'], ['ส้มจี๊ด', 'p6'], ['ปุยฝ้าย', 'p3'], ['น้ำผึ้ง', 'p2'], ['ข้าวตัง', 'p8'], ['หมูตุ๋น', 'p9'], ['ลูกพีช', 'p1'], ['โกโก้', 'p7'], ['ปีกแก้ว', 'p4'], ['ก้อนเมฆ', 'p0']];
let room = null, H = null, V = null, P = null, B = null, cfg = { talk: 90, bots: 0, r: null }, joined = 1, chosen = [], rescue = '', pend = null, hide = false, closed = '';
let heardPub = 0, asked = 0, sent = {}, told = new Set(), got = new Set(), pics = new Map(), pair = null, secret = new Map(), copyT = 0, enterAt = 0;

/* ---------- pictures ---------- */
const HEAD = '<path d="M4 3l5 4h6l5-4 0 9-3 5-5 4-5-4-3-5z"/><path d="M8 11l2 1M16 11l-2 1M11 16h2" stroke="#fff" stroke-width="1.600"/>';
const ICON = {
  villager: '<path d="M3 13q9-4 18 0-9 4-18 0zM7 12q0-8 5-8t5 8z"/><path d="M8 19q4 2 8 0" fill="none"/>', seer: '<path d="M2 12q10-13 20 0-10 13-20 0z"/><circle cx="12" cy="12" r="3.500" fill="#fff"/>',
  guard: '<path d="M12 2l8 3v7q0 7-8 10-8-3-8-10V5z"/><path d="M8 12l3 3 5-6" stroke="#fff" stroke-width="2" fill="none"/>', witch: '<path d="M9 3h6v5l5 10q1 3-2 3H6q-3 0-2-3L9 8z"/><path d="M7 15h10" stroke="#fff" stroke-width="2"/>',
  hunter: '<circle cx="12" cy="12" r="7" fill="none" stroke-width="2.500"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6" stroke-width="2.500"/>', mayor: '<path d="M12 2l3 6.500 7 .8-5 5 1.300 7L12 18l-6.300 3.300 1.300-7-5-5 7-.8z"/>',
  prince: '<path d="M3 19 2 7l6 5 4-8 4 8 6-5-1 12z"/>', cupid: '<path d="M12 21C-3 11 4 1 12 7c8-6 15 4 0 14z"/>', aura: '<path d="M12 2l2.500 7.500L22 12l-7.500 2.500L12 22l-2.500-7.500L2 12l7.500-2.500z"/>',
  apprentice: '<path d="M2 12q10-13 20 0-10 13-20 0z" fill="none" stroke-width="2.200"/><circle cx="12" cy="12" r="3"/>', spell: '<path d="M3 4h18v12H11l-5 5v-5H3z"/><path d="M8 7l8 6M16 7l-8 6" stroke="#fff" stroke-width="2"/>',
  lycan: '<path d="M4 3l5 4h3v14l-5-4-3-5z"/><path d="M12 7h3l5-4v9l-3 5-5 4" fill="none" stroke-width="1.800"/>', cursed: '<path d="M4 4h16q0 8-3 8l-2 8-3-8-3 8-2-8Q4 12 4 4z"/>', wolf: HEAD, cub: `<g transform="translate(4 5) scale(.68)">${HEAD}</g>`,
  minion: '<ellipse cx="12" cy="16" rx="6" ry="5"/><circle cx="5" cy="10" r="2.500"/><circle cx="10" cy="5.500" r="2.500"/><circle cx="15" cy="5.500" r="2.500"/><circle cx="19" cy="10" r="2.500"/>', sorcerer: '<circle cx="12" cy="10" r="8"/><path d="M6 21h12l-2-4H8z"/><path d="M8 9q1-3 4-3" stroke="#fff" stroke-width="2" fill="none"/>',
  tanner: '<path d="M12 2q8 10 8 14a8 7 0 0 1-16 0q0-4 8-14z"/><path d="M9 18q3-3 6 0M9 13v1M15 13v1" stroke="#fff" stroke-width="1.800" fill="none"/>'
};
const SIDE = { v: 'ฝ่ายชาวบ้าน', w: 'ฝ่ายหมาป่า', o: 'เล่นคนเดียว' };
const badge = (r, cls = '') => { const s = el('span', `ro t-${R[r].t} ${cls}`); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round" stroke-linecap="round">${ICON[r]}</svg>`; return s; };
const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 2a10 10 0 1 0 7 14A9 9 0 0 1 15 2z" fill="#ffe27a"/></svg>', SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6" fill="#ffc22e"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M20 4l-2 2M6 18l-2 2" stroke="#ffc22e" stroke-width="2.500" stroke-linecap="round"/></svg>';

/* ---------- who is here ---------- */
const now = () => Date.now(), local = () => !!room?.info.local, here = () => room ? [...room.members.values()].filter(m => !m.gone) : [];
const boss = () => !room ? cid : [...here(), { c: cid, j: room.born }].sort((a, b) => a.j - b.j || (a.c < b.c ? -1 : 1))[0].c, leads = () => !!room && boss() === cid;
const G = () => V && V.d.id !== closed ? V.d : null, on = () => !!G() && G().ph !== 'end';
const mine = () => G()?.pl.find(p => p.c === cid), playing = () => on() && !!mine()?.l;
const who = c => { const p = G()?.pl.find(x => x.c === c), m = room?.members.get(c); return { n: p?.n || (c === cid ? app.name() : m?.n) || 'เพื่อน', a: c === cid ? app.pic() : p?.b ? p.a : m?.a || pics.get(c) || 'p1' }; };
const comers = () => [...(joined ? [{ c: cid, n: app.name(), rd: joined }] : []), ...here().filter(m => m.rd).map(m => ({ c: m.c, n: m.n, rd: m.rd }))].sort((a, b) => a.rd - b.rd || (a.c < b.c ? -1 : 1)).slice(0, Wolf.MAX);
const seats = () => { const p = comers(); return p.concat(BOTS.slice(0, Math.min(cfg.bots, Wolf.MAX - p.length)).map(([n, a], i) => ({ c: 'b0700000000' + i, n, a, bot: true }))); };
function deck(n) { if (!cfg.r) return n < Wolf.MIN ? [] : Wolf.suggest(n); const d = Object.entries(cfg.r).flatMap(([r, k]) => Array(k).fill(r)); while (d.length < n) d.push('villager'); return d; }

/* ---------- sealed messages ---------- */
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function ready() { if (!pair) { const k = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']); pair = { k, pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)) }; } }
async function keyOf(c) {
  const k = room?.members.get(c)?.k; if (!k) return null;
  if (!secret.has(k)) secret.set(k, crypto.subtle.importKey('raw', un64(k), { name: 'ECDH', namedCurve: 'P-256' }, false, []).then(p => crypto.subtle.deriveKey({ name: 'ECDH', public: p }, pair.k.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])).catch(() => null));
  return secret.get(k);
}
async function whisper(t, to, x) { const r = room, k = await keyOf(to); if (k && r === room) r.send({ t, to, d: await Net.seal(JSON.stringify(x), k) }); }
async function opened(from, d) { const k = await keyOf(from); if (!k || typeof d !== 'string') return null; try { return JSON.parse(await Net.unseal(d, k)); } catch { return null; } }

/* ---------- the moderator ---------- */
const LEAST = { n0: 4, night: 9, witch: 9, vote: 3, hunter: 2 };
const span = g => g.ph === 'talk' && !Wolf.alive(g).some(p => !p.bot) ? 12 : Wolf.secs(g);
function begin() {
  const pl = seats(), d = deck(pl.length), bad = Wolf.fault(d, pl.length); if (bad) return toast(bad);
  sent = {}; H = { G: Wolf.create(uid(), pl, d, cfg.talk), term: Math.max((V?.term || 0) + 1, Math.floor(now() / 1000)), q: 0 }; stage(); out(); room.list();
}
function stage() {
  const g = H.G, t = now(), rnd = (a, b) => t + (a + Math.random() * (b - a)) * 1000; H.at = t; H.end = t + span(g) * 1000; H.plan = [];
  const bots = g.pl.filter(p => p.bot);
  if (g.ph === 'talk') { const len = Math.min(span(g) * .7, 45); for (const p of bots.filter(p => p.alive && p.c !== g.hush).sort(() => Math.random() - .5).slice(0, 6)) H.plan.push({ c: p.c, at: rnd(2, len), say: 1 }); }
  else for (const p of bots) if (Wolf.duty(g, p.c)) H.plan.push({ c: p.c, at: g.ph === 'n0' ? rnd(.5, 2.5) : g.ph === 'vote' ? rnd(4, 14) : rnd(3, 8) });
}
function run() {
  if (!H) return; const g = H.G, t = now(); let ch = false;
  if (g.ph === 'end') { if (t - H.at > 16000) { H = null; keep(); } return; }
  for (const x of H.plan.filter(x => x.at <= t)) {
    H.plan.splice(H.plan.indexOf(x), 1); if (!x.say) { Wolf.botAct(g, x.c); ch = true; continue; }
    const s = Wolf.botTalk(g, x.c); if (s) { room.send({ t: 'wt', c: x.c, x: s }); app.post(who(x.c), s); }
  }
  if (t - room.born > 30000) for (const p of g.pl) if (p.alive && !p.bot && p.c !== cid && !room.members.has(p.c)) { Wolf.quit(g, p.c); ch = true; }
  if (g.ph === 'end') stage();
  else if (t >= H.end || (t - H.at > (LEAST[g.ph] || 0) * 1000 && Wolf.ready(g))) { Wolf.next(g); stage(); ch = true; }
  if (ch) out();
}
// Tell everyone what changed.
function out() {
  const g = H.G; H.q++; const m = { t: 'w', term: H.term, q: H.q, h: cid, left: H.end - now(), d: Wolf.pub(g) }; m.d.pl.forEach(p => { delete p.v; if (!p.b) delete p.a; });
  room.send(m); H.said = now(); hearPub(cid, JSON.parse(JSON.stringify(m)));
  if (!H) return;
  for (const p of g.pl) if (!p.bot && sent[p.c] !== p.v) { sent[p.c] = p.v; hand(p.c); }
  keep(); if (!copyT && !local()) copyT = setTimeout(copy, 700);
}
function hand(c) { const x = H && Wolf.priv(H.G, c); if (!x) return; c === cid ? hearPriv(JSON.parse(JSON.stringify(x))) : whisper('wp', c, x); }
function copy() { copyT = 0; if (!H || !room) return; const d = here().sort((a, b) => a.j - b.j)[0]; if (d) whisper('wb', d.c, { G: H.G, left: H.end - now(), term: H.term }); }
const keep = () => store('sessionStorage', 'bc-wolf', H ? { id: room.info.id, G: H.G, left: H.end - now(), term: H.term, q: H.q } : null);
function take(x, term, q) { H = { G: x.G, term, q }; stage(); H.end = now() + Math.max(4000, x.left || 0); sent = {}; out(); }
function doAct(c, a) {
  if (!H || !a || typeof a !== 'object' || a.ph !== H.G.ph + H.G.n || !Wolf.act(H.G, c, { k: a.k, t: a.t, save: a.save || '' })) { if (H) hand(c); return; }
  if (a.k === 'kill') for (const p of Wolf.alive(H.G)) if (p.bot && Wolf.isWolf(p.role)) H.G.acts[p.c] = { t: a.t.slice(), save: '' }; // bot wolves follow the people in their pack
  out();
}
// Wolves by night, and the dead with the onlookers, talk where the others cannot hear.
function relay(c, ch, id, x) {
  if (!H) return; const g = H.G, p = Wolf.who(g, c), pack = q => q && q.alive && Wolf.isWolf(q.role);
  if (ch === 'pack' ? !pack(p) || !['n0', 'night', 'witch'].includes(g.ph) : p?.alive) return;
  const to = ch === 'pack' ? g.pl.filter(pack).map(q => q.c) : [cid, ...room.members.keys()].filter(q => !Wolf.who(g, q)?.alive);
  const m = { ch, id, c, x }; for (const q of to) if (q !== c) q === cid ? hearSide(m) : whisper('wr', q, m);
}

/* ---------- what arrives ---------- */
const ids = (a, n = 20) => Array.isArray(a) ? a.filter(x => typeof x === 'string' && ID.test(x)).slice(0, n) : [];
function cleanPub(d) {
  if (!d || typeof d.id !== 'string' || !ID.test(d.id) || !Number.isInteger(d.n) || !['n0', 'night', 'witch', 'dawn', 'talk', 'vote', 'dusk', 'hunter', 'end'].includes(d.ph) || !Array.isArray(d.pl) || d.pl.length > Wolf.MAX) return null;
  const pl = d.pl.filter(p => p && ID.test(p.c)).map(p => ({ c: p.c, n: str(p.n, 20) || 'เพื่อน', b: p.b ? 1 : 0, a: /^p[0-9]$/.test(p.a) ? p.a : 'p1', l: p.l ? 1 : 0, r: own(R, p.r) ? p.r : '' }));
  const v = {}; if (d.votes && typeof d.votes === 'object') for (const k of Object.keys(d.votes).slice(0, 20)) if (ID.test(k)) v[k] = ID.test(d.votes[k]) ? d.votes[k] : '';
  return { id: d.id, n: d.n, ph: d.ph, pl, deck: Array.isArray(d.deck) ? d.deck.filter(r => own(R, r)).slice(0, Wolf.MAX) : [], news: Array.isArray(d.news) ? d.news.filter(x => x && typeof x.k === 'string').slice(0, 30).map(x => ({ k: x.k, c: str(x.c, 12), role: own(R, x.role) ? x.role : '' })) : [], hush: str(d.hush, 12), hunt: str(d.hunt, 12), votes: v, skip: +d.skip || 0, win: str(d.win, 20) };
}
function hearPub(from, m) {
  const d = cleanPub(m.d); if (!d || !Number.isFinite(m.term) || !Number.isFinite(m.q) || m.h !== from) return;
  if (V && (m.term < V.term || (m.term === V.term && m.q <= V.q))) return;
  if (H && from !== cid) { H = null; keep(); }
  const was = V, turn = !was || was.d.id !== d.id || was.d.ph + was.d.n !== d.ph + d.n; heardPub = now();
  V = { term: m.term, q: m.q, h: from, d, end: now() + Math.min(600000, Math.max(0, +m.left || 0)) };
  if (!was || was.d.id !== d.id) { closed = ''; P = null; hide = false; if (d.ph !== 'end' && d.pl.some(p => p.c === cid)) note('เริ่มเกม Werewolf แล้ว ดูบทบาทของคุณได้เลย'); app.push(); }
  if (turn) { chosen = []; rescue = ''; pend = null; enterAt = now(); announce(d); if (d.ph === 'end') ended(d, was); room.list(); }
  render();
}
function hearPriv(x) {
  if (!x || !own(R, x.role) || !V || x.id !== V.d.id) return; const k = x.duty;
  const was = P; P = { id: x.id, ph: str(x.ph, 12), role: x.role, mates: ids(x.mates), love: str(x.love, 12), info: Array.isArray(x.info) ? x.info.slice(-12).map(s => str(s, 160)) : [], did: x.did && Array.isArray(x.did.t) ? { t: ids(x.did.t), save: str(x.did.save, 12) } : null,
    picks: x.picks && typeof x.picks === 'object' ? Object.fromEntries(Object.entries(x.picks).slice(0, 16).map(([a, b]) => [a, ids(b)])) : {}, duty: k && typeof k.k === 'string' ? { k: k.k, n: +k.n || 0, o: ids(k.o), save: ids(k.save) } : null };
  if (was && was.id === P.id && P.info.length && P.info[P.info.length - 1] !== was.info[was.info.length - 1]) { note(P.info[P.info.length - 1]); beep(700, 900); }
  // A new moderator may hold a slightly older copy: give it my choice again.
  if (!P.did && !pend && was?.did && was.id === P.id && was.ph === P.ph && P.duty?.k === was.duty?.k) { pend = { a: { k: P.duty.k, t: was.did.t, save: was.did.save, ph: P.ph }, at: 0 }; setTimeout(() => pend && push(), 50); }
  if (P.did) { pend = null; if (P.ph === V.d.ph + V.d.n && ['kill', 'vote'].includes(P.duty?.k)) chosen = P.did.t.slice(); }
  render();
}
const LABEL = { pack: 'ฝูงหมาป่า', ghost: 'ห้องวิญญาณ' };
function hearSide(m) { if (!m || !own(LABEL, m.ch) || typeof m.x !== 'string' || got.has(m.id)) return; got.add(m.id); const w = who(str(m.c, 12)); app.post({ n: `${LABEL[m.ch]} · ${w.n}`, a: w.a }, m.x.slice(0, 160)); beep(760); }
async function hear(m, x) {
  if (!room) return;
  if (x.t === 'w') return hearPub(m.c, x);
  if (x.t === 'wt') { if (V && m.c === V.h && V.d.pl.some(p => p.b && p.c === x.c) && typeof x.x === 'string') { app.post(who(x.c), x.x.slice(0, 160)); beep(760); } return; }
  if (x.t === 'wq') { if (H) hand(m.c); return; }
  if (x.to !== cid || !['wp', 'wa', 'wb', 'wc', 'wr'].includes(x.t)) return;
  const r = room, d = await opened(m.c, x.d); if (!d || r !== room) return;
  if (x.t === 'wp' && m.c === V?.h) hearPriv(d);
  if (x.t === 'wa') doAct(m.c, d);
  if (x.t === 'wb' && m.c === V?.h && d.G?.id) B = d;
  if (x.t === 'wc' && H && typeof d.x === 'string') relay(m.c, d.ch, str(d.id, 12), d.x.slice(0, 160));
  if (x.t === 'wr' && m.c === V?.h) hearSide(d);
}
const NEWS = {
  first: () => 'เช้าวันแรก ยังไม่มีใครตาย คุยทำความรู้จักกันได้เลย', calm: () => 'เช้านี้ทุกคนปลอดภัย ไม่มีใครตาย', none: () => 'เสียงโหวตไม่ถึงครึ่ง วันนี้ไม่มีใครถูกเผา',
  wolf: (n, r) => `${n} ถูกฆ่าเมื่อคืน บทบาทคือ${r}`, poison: (n, r) => `${n} ถูกฆ่าเมื่อคืน บทบาทคือ${r}`, burn: (n, r) => `${n} ถูกโหวตเผา บทบาทคือ${r}`, prince: n => `${n} คือเจ้าชาย จึงรอดจากการเผา`,
  miss: n => `นายพรานยิง ${n} แต่ ${n} ไม่ตาย`, shot: (n, r) => `นายพรานยิง ${n} บทบาทคือ${r}`, love: (n, r) => `${n} ตายตามคู่รัก บทบาทคือ${r}`, left: (n, r) => `${n} ออกจากหมู่บ้าน บทบาทคือ${r}`, hush: n => `${n} ถูกจอมเวทห้ามพูดวันนี้`
};
const line = x => own(NEWS, x.k) ? NEWS[x.k](who(x.c).n, x.role ? R[x.role].n : '') : '';
function announce(d) {
  for (const x of d.news) { const k = [d.id, d.n, x.k, x.c].join(); if (told.has(k)) continue; told.add(k); const s = line(x); if (s) note(s); }
  const s = { night: 'ทุกคนหลับตา หมาป่าออกล่าแล้ว', talk: 'เช้าแล้ว ตื่นได้', vote: 'ได้เวลาโหวตแล้ว' }[d.ph]; if (s) { bearSay(s); d.ph === 'night' ? pose('nap', 9000) : pose('stand', 1500); }
  d.ph === 'night' ? beep(330, 260) : beep(520, 660);
}
const winText = d => d.win === 'v' ? 'ฝ่ายชาวบ้านชนะ' : d.win === 'w' ? 'ฝ่ายหมาป่าชนะ' : `${who(d.win.slice(7)).n} ชนะคนเดียวในฐานะยาจก`;
function ended(d, was) { note(winText(d)); pose('party', 8000); beep(520, 660, 780, 1040); const p = d.pl.find(x => x.c === cid); if (p && was?.d.id === d.id && was.d.ph !== 'end') app.score(Wolf.won(d, p)); }

/* ---------- acting ---------- */
function act(t, save = '') {
  if (!G() || !P?.duty) return; pend = { a: { k: P.duty.k, t: t.slice(), save, ph: G().ph + G().n }, at: 0 }; beep(620); push(); render();
}
function push() { if (!pend || !V) return; pend.at = now(); V.h === cid ? doAct(cid, pend.a) : whisper('wa', V.h, pend.a); }
function tap(c) {
  const d = P?.duty; if (!d || !d.o.includes(c) || !fresh() || (P.did && !['kill', 'vote'].includes(d.k))) return;
  const i = chosen.indexOf(c); if (i >= 0) chosen.splice(i, 1); else { if (chosen.length >= d.n) chosen.shift(); chosen.push(c); }
  if (d.k === 'kill' || d.k === 'vote') act(chosen); else { beep(420); render(); }
}
const fresh = () => !!P && !!G() && P.id === G().id && P.ph === G().ph + G().n;
// Where a message I type now would go: all, pack, ghost, or a reason why it cannot.
function voice() {
  const g = G(), p = mine(); if (!on()) return { ch: 'all' };
  if (!p || !p.l) return { ch: 'ghost', tip: 'คุยกับวิญญาณและผู้ชม คนที่ยังเล่นอยู่ไม่เห็น' };
  if (['n0', 'night', 'witch'].includes(g.ph)) return P && Wolf.isWolf(P.role) ? { ch: 'pack', tip: 'คุยลับกับฝูงหมาป่า' } : { no: 'กลางคืนทุกคนหลับอยู่ พูดไม่ได้' };
  return g.hush === cid ? { no: 'วันนี้คุณถูกจอมเวทห้ามพูด' } : { ch: 'all' };
}
function say(t, pic) {
  const v = voice(); if (v.no) return toast(v.no); if (v.ch === 'all') return 'all'; if (pic) return toast('ช่องนี้ส่งได้เฉพาะข้อความ');
  const id = uid(); got.add(id); app.post({ n: LABEL[v.ch], a: app.pic() }, t, true); V.h === cid ? relay(cid, v.ch, id, t) : whisper('wc', V.h, { ch: v.ch, id, x: t });
}

/* ---------- screen ---------- */
const box = $('#village'), memo = new Map();
const put = (sel, key, make) => { if (memo.get(sel) === key) return; memo.set(sel, key); const e = $(sel), r = make(); e.replaceChildren(...[].concat(r).filter(Boolean)); };
const btn = (t, cls, f) => { const b = el('button', cls, t); b.type = 'button'; b.addEventListener('click', f); return b; };
const TITLE = { n0: 'คืนแรก', night: 'กลางคืน', witch: 'กลางคืน', dawn: 'รุ่งเช้า', talk: 'กลางวัน คุยกัน', vote: 'โหวตเผา', dusk: 'ผลโหวต', hunter: 'นายพรานยิงสั่งลา', end: 'จบเกม' };
const ASK = {
  ok: 'จำบทบาทของคุณไว้ แล้วกดรับทราบ', cupid: 'เลือก 2 คนให้เป็นคู่กัน', see: 'เลือก 1 คนที่จะส่อง', aura: 'เลือก 1 คนที่จะตรวจพลัง', sorc: 'เลือก 1 คน ดูว่าเป็นเทพพยากรณ์ไหม', hush: 'เลือก 1 คนให้พูดไม่ได้พรุ่งนี้',
  guard: 'เลือก 1 คนที่จะปกป้อง', kill: 'แตะเลือกเหยื่อ เปลี่ยนใจได้จนกว่าทั้งฝูงจะเลือกตรงกัน', shoot: 'คุณตายแล้ว เลือกยิงได้อีก 1 คน', vote: 'แตะคนที่จะโหวตเผา เปลี่ยนใจได้จนหมดเวลา', skip: 'คุยกันหาตัวหมาป่า ถ้าคุยจบแล้วกดข้าม', witch: 'จะใช้ยาคืนนี้ไหม'
};
const DO = { cupid: 'จับคู่', see: 'ส่อง', aura: 'ตรวจ', sorc: 'ตรวจ', hush: 'ห้ามพูด', guard: 'ปกป้อง', shoot: 'ยิง' };
function render() {
  if (!room || !app.active()) return; const g = G();
  document.body.dataset.night = g && ['n0', 'night', 'witch'].includes(g.ph) ? 1 : 0; box.classList.toggle('wait', !g); box.classList.toggle('guest', !g && !leads());
  g ? game(g) : lobby(); app.crowd(); clock();
  const v = voice(), i = $('#msg'); i.disabled = !!v.no; i.placeholder = v.no || v.tip || 'พิมพ์ข้อความ';
}
function clock() {
  const g = G(), t = $('#wClock'); if (!t) return; const s = !g || g.ph === 'end' ? '' : String(Math.max(0, Math.ceil((V.end - now()) / 1000)));
  if (t.textContent !== s) t.textContent = s; t.classList.toggle('hot', s !== '' && +s <= 10);
}
function game(g) {
  const p = mine(), d = fresh() ? P.duty : null, end = g.ph === 'end';
  put('#wTop', [g.id, g.ph, g.n, g.win].join(), () => {
    const i = el('span', 'ic2'); i.innerHTML = ['n0', 'night', 'witch'].includes(g.ph) ? MOON : SUN;
    const x = el('div'); x.append(el('h2', '', end ? winText(g) : TITLE[g.ph] + (g.ph === 'n0' ? '' : ` ${['night', 'witch'].includes(g.ph) ? 'คืน' : 'วัน'}ที่ ${g.n}`)), el('p', '', end ? 'เปิดบทบาทของทุกคนแล้ว' : `เหลือ ${g.pl.filter(q => q.l).length} จาก ${g.pl.length} คน`)); const c = el('strong', ''); c.id = 'wClock'; return [i, x, c];
  });
  const role = P && P.id === g.id ? P.role : p?.r;
  put('#wRole', [g.id, role, hide, P?.info.join('|'), P?.love, p?.l, !!p].join(), () => {
    if (!p) return el('p', 'fine', 'คุณกำลังดูเกมนี้อยู่ เล่นได้ในเกมถัดไป'); if (!role) return el('p', 'fine', 'กำลังรับบทบาท…');
    if (hide) { const b = btn('แตะเพื่อดูบทบาทของคุณ', 'peek', () => { hide = false; render(); }); return b; }
    const x = el('div'), h = el('b', '', R[role].n); h.append(el('small', `t-${R[role].t}`, SIDE[R[role].t])); x.append(h, el('p', '', R[role].d));
    if (P?.love) x.append(el('p', 'love', `คู่รักของคุณคือ ${who(P.love).n}`));
    const info = (P?.info || []).filter(s => /^คืนที่/.test(s)).slice(-4); if (info.length) { const u = el('ul'); info.forEach(s => u.append(el('li', '', s))); x.append(u); }
    return [badge(role, 'lg'), x, btn('ซ่อน', '', () => { hide = true; render(); })];
  });
  folk(g, d);
  put('#wDo', [g.id, g.ph, g.n, d?.k, chosen.join(), rescue, !!pend, JSON.stringify(P?.did), g.skip, g.hunt, p?.l, g.hush, end].join(), () => deed(g, d, p, end));
}
function folk(g, d) {
  const f = $('#wFolk'); if (memo.get('folk') !== g.id) { memo.set('folk', g.id); f.replaceChildren(...g.pl.map(q => { const b = el('button', 'fk'); b.type = 'button'; b.dataset.c = q.c; const pic = el('span', 'av2'); pic.append(img(src(who(q.c).a))); b.append(pic, el('b', '', q.n + (q.c === cid ? ' (คุณ)' : '')), el('small')); b.addEventListener('click', () => tap(q.c)); return b; })); }
  const n = {}, by = {}; for (const [a, b] of Object.entries(g.votes)) if (b) { n[b] = (n[b] || 0) + 1; (by[b] = by[b] || []).push(who(a).n); }
  const picks = fresh() ? Object.values(P.picks).flat() : [], free = d && (!P.did || ['kill', 'vote'].includes(d.k));
  for (const e of f.children) {
    const c = e.dataset.c, q = g.pl.find(x => x.c === c), role = q.r || (c === cid && P && !hide ? P.role : '') || (P?.id === g.id && !hide && P.mates.includes(c) ? 'wolf' : ''), can = !!free && d.o.includes(c), im = e.querySelector('img'), a = src(who(c).a);
    if (im.getAttribute('src') !== a) im.src = a;
    e.className = ['fk', !q.l && 'dead', can && 'can', chosen.includes(c) && 'sel', g.win && Wolf.won(g, q) && 'won'].filter(Boolean).join(' '); e.setAttribute('aria-disabled', !can); e.setAttribute('aria-pressed', chosen.includes(c));
    const k = [role, n[c], picks.filter(x => x === c).length, g.hush === c, !!by[c] && by[c].join(), q.l, P?.love === c].join(); if (e.dataset.k === k) continue; e.dataset.k = k;
    e.querySelectorAll('.ro,.cnt').forEach(x => x.remove()); if (role) e.querySelector('.av2').append(badge(role));
    const v = n[c] || picks.filter(x => x === c).length; if (v) e.querySelector('.av2').append(el('span', 'cnt', v));
    e.querySelector('small').textContent = by[c] ? `โหวตโดย ${by[c].join(', ')}` : !q.l ? (role ? R[role].n : 'ตายแล้ว') : q.r ? R[q.r].n : g.hush === c ? 'พูดไม่ได้วันนี้' : P?.love === c && !hide ? 'คู่รัก' : role && c !== cid ? 'หมาป่า' : '';
  }
}
function deed(g, d, p, end) {
  if (end) return [el('p', '', mine() ? (Wolf.won(g, mine()) ? 'คุณชนะ ยินดีด้วย' : 'คุณแพ้ เกมหน้าเอาใหม่นะ') : ''), btn('กลับไปห้องรอ', 'go', () => { closed = g.id; memo.clear(); render(); app.push(); })];
  const news = ['dawn', 'dusk'].includes(g.ph) ? g.news.map(line).filter(Boolean) : []; if (news.length) return news.map(s => el('p', 'big2', s));
  if (d && d.k === 'shoot' || p?.l && d) {
    const free = ['kill', 'vote'].includes(d.k);
    if (d.k === 'skip') return [el('p', '', ASK.skip), btn(P.did || pend ? `รอคนอื่น (ข้ามแล้ว ${g.skip} คน)` : `ข้ามไป${g.n === 1 ? 'กลางคืน' : 'โหวต'}`, 'go', () => act([]))].map((e, i) => { if (i && (P.did || pend)) e.disabled = true; return e; });
    if (!free && (P.did || pend)) return el('p', '', P.did ? 'เรียบร้อย รอคนอื่นสักครู่' : 'กำลังส่ง…');
    if (d.k === 'ok') return [el('p', '', ASK.ok), btn('รับทราบ', 'go', () => act([]))];
    if (free) return [el('p', '', (d.k === 'kill' && d.n > 1 ? 'คืนนี้ล่าได้ 2 คน ' : '') + ASK[d.k]), btn(d.k === 'vote' ? 'งดออกเสียง' : 'คืนนี้ไม่ล่า', P.did && !P.did.t.length ? 'go' : '', () => { chosen = []; act([]); })];
    const names = chosen.map(c => who(c).n).join(' กับ ');
    if (d.k === 'witch') {
      const r = d.save.map(c => btn(`${rescue === c ? 'เลือกชุบ' : 'ชุบ'} ${who(c).n}`, rescue === c ? 'go' : '', () => { rescue = rescue === c ? '' : c; render(); }));
      return [el('p', '', `${d.save.length ? `คืนนี้ ${d.save.map(c => who(c).n).join(' และ ')} กำลังจะตาย ` : ''}${d.n ? 'แตะผู้เล่นถ้าจะวางยาพิษ' : ''}`), ...r, btn(rescue || names ? `ยืนยัน${names ? ` วางยา ${names}` : ''}` : 'ไม่ใช้ยา', 'go', () => act(chosen, rescue))];
    }
    const ok = btn(names ? `${DO[d.k]} ${names}` : DO[d.k], 'go', () => act(chosen)); ok.disabled = chosen.length < d.n; return [el('p', '', ASK[d.k]), ok, btn(d.k === 'shoot' ? 'ไม่ยิง' : 'ไม่ใช้พลัง', '', () => act([]))];
  }
  return el('p', '', g.ph === 'hunter' ? `รอ ${who(g.hunt).n} ตัดสินใจ` : p && !p.l ? 'คุณตายแล้ว ดูต่อและคุยในห้องวิญญาณได้' : !p ? 'ดูเกมอยู่' : ['night', 'witch'].includes(g.ph) ? 'คุณหลับอยู่ รอเช้าสักครู่' : 'รอสักครู่');
}
// Before a game: who plays, which roles, how long to talk.
function lobby() {
  const me = leads(), pl = seats(), d = deck(pl.length), bad = Wolf.fault(d, pl.length), chief = room.members.get(boss()); if (!me && chief?.cfg) cfg = chief.cfg;
  put('#wTop', 'wait' + me, () => { const i = el('span', 'ic2'); i.innerHTML = MOON; const x = el('div'); x.append(el('h2', '', 'ห้องรอ'), el('p', '', me ? 'คุณเป็นหัวหน้าห้อง เลือกบทบาทแล้วกดเริ่มได้เลย' : 'รอหัวหน้าห้องเริ่มเกม')); return [i, x]; });
  put('#wRole', 'j' + !!joined + local(), () => local() ? null : [el('p', '', joined ? 'คุณจะได้เล่นในเกมนี้' : 'คุณจะดูเฉย ๆ'), btn(joined ? 'ขอดูเฉย ๆ' : 'เข้าร่วมเล่น', joined ? '' : 'go', () => { joined = joined ? 0 : now(); app.push(); render(); })]);
  memo.delete('folk');
  put('#wFolk', JSON.stringify([pl, me, pl.map(p => who(p.c).a.slice(-12))]), () => pl.map(p => { const e = el('div', 'fk'), a = el('span', 'av2'); a.append(img(src(p.bot ? p.a : who(p.c).a))); e.append(a, el('b', '', p.n + (p.c === cid ? ' (คุณ)' : '')), el('small', '', p.bot ? 'บอท' : p.c === boss() ? 'หัวหน้าห้อง' : '')); return e; }));
  put('#wDo', JSON.stringify([me, cfg, pl.length, bad]), () => {
    const set = f => { f(); app.push(); render(); }, count = r => d.filter(x => x === r).length, out = [];
    const step = (label, val, dec, inc) => { const e = el('div', 'step'), a = btn('−', '', dec), b = btn('+', '', inc); a.setAttribute('aria-label', 'ลด' + label); b.setAttribute('aria-label', 'เพิ่ม' + label); a.disabled = b.disabled = !me; e.append(el('span', '', label), a, el('b', '', val), b); return e; };
    const people = pl.filter(p => !p.bot).length;
    out.push(step('บอท', String(pl.length - people), () => set(() => cfg = { ...cfg, bots: Math.max(0, cfg.bots - 1) }), () => set(() => cfg = { ...cfg, bots: Math.min(BOTS.length, Wolf.MAX - people, cfg.bots + 1) })));
    out.push(step('เวลาคุย', `${cfg.talk} วินาที`, () => set(() => cfg = { ...cfg, talk: TALKS[Math.max(0, TALKS.indexOf(cfg.talk) - 1)] }), () => set(() => cfg = { ...cfg, talk: TALKS[Math.min(TALKS.length - 1, TALKS.indexOf(cfg.talk) + 1)] })));
    const spec = () => { const r = {}; for (const x of d) if (x !== 'villager') r[x] = (r[x] || 0) + 1; return r; }, rs = el('div', 'roles');
    if (d.length) out.push(step('มนุษย์หมาป่า', String(count('wolf')), () => set(() => { const r = spec(); r.wolf = Math.max(0, (r.wolf || 0) - 1); cfg = { ...cfg, r }; }), () => set(() => { const r = spec(); r.wolf = Math.min(4, (r.wolf || 0) + 1); cfg = { ...cfg, r }; })));
    for (const k of Object.keys(R)) if (k !== 'wolf' && d.length) {
      const c = count(k), b = btn('', 'rl' + (c ? ' on' : ''), () => k === 'villager' ? tell(k) : me ? set(() => { const r = spec(); r[k] ? delete r[k] : r[k] = 1; cfg = { ...cfg, r }; }) : tell(k));
      b.append(badge(k), el('span', '', R[k].n + (k === 'villager' ? ` ${c}` : ''))); b.title = R[k].d; b.setAttribute('aria-pressed', !!c); rs.append(b);
    }
    out.push(rs); const f = el('div', 'foot2');
    if (d.length) f.append(el('p', 'fine', `แต้มสมดุลรวม ${Wolf.points(d)} ยิ่งใกล้ 0 ยิ่งสูสี`)); if (cfg.r && me) f.append(btn('ใช้ชุดแนะนำ', '', () => set(() => cfg = { ...cfg, r: null })));
    if (bad) f.append(el('p', 'err', bad + (pl.length < Wolf.MIN ? ' ชวนเพื่อนเพิ่มหรือเพิ่มบอทได้' : '')));
    if (me) { const b = btn('เริ่มเกม', 'go big', begin); b.id = 'wGo'; b.disabled = !!bad; f.append(b); } out.push(f); return out;
  });
}
const tell = k => toast(`${R[k].n}: ${R[k].d}`);
function book() { $('#wBook').replaceChildren(...['v', 'w', 'o'].flatMap(t => [el('h3', '', SIDE[t]), ...Object.values(R).filter(r => r.t === t).map(r => { const e = el('div', 'bk'), x = el('div'); x.append(el('b', '', `${r.n} (${r.en})`), el('p', '', r.d)); e.append(badge(Object.keys(R).find(k => R[k] === r)), x); return e; })])); $('#dBook').showModal(); }

/* ---------- running ---------- */
function beat() {
  if (!room || !app.active()) return; const t = now();
  for (const m of room.members.values()) pics.set(m.c, m.a);
  if (H) { run(); if (H && t - H.said > 4000) out(); if (H && t >= (H.mirror || 0)) { H.mirror = t + 6000; copy(); } }
  else if (on() && V.h !== cid) {
    if (B && B.G.id === V.d.id && B.G.ph !== 'end' && t - heardPub > (room.members.has(V.h) ? 12000 : 3000)) { const b = B; B = null; note('ผู้ดำเนินเกมหลุด เครื่องของคุณดูแลเกมต่อแล้ว'); take(b, V.term + 1, 0); }
    else if (t - heardPub > 50000) { note('ผู้ดำเนินเกมหลุดไป เกมนี้จบกลางคัน'); closed = V.d.id; memo.clear(); render(); }
    else if (mine() && !fresh() && t - enterAt > 1200 && t - asked > 1800) { asked = t; room.send({ t: 'wq' }); }
    if (pend && t - pend.at > 2500) push();
  } else if (on() && t - heardPub > 50000) { closed = V.d.id; memo.clear(); render(); }
  clock();
}
setInterval(beat, 300); Net.tick(beat);
return {
  book, render, voice, say, playing,
  self: () => ({ k: pair.pub, rd: joined, cfg, seat: playing() ? 0 : -1 }),
  listing: () => ({ s: [0, 0], p: [room?.info.lock ? '' : who(boss()).n, ''], play: on() }),
  clean: m => ({ k: typeof m.k === 'string' && /^[A-Za-z0-9+/=]{80,100}$/.test(m.k) ? m.k : '', rd: Number.isFinite(m.rd) ? m.rd : 0, seat: m.seat === 0 ? 0 : -1, cfg: m.cfg && TALKS.includes(m.cfg.talk) && Number.isInteger(m.cfg.bots) && m.cfg.bots >= 0 && m.cfg.bots <= 10 ? { talk: m.cfg.talk, bots: m.cfg.bots, r: m.cfg.r && typeof m.cfg.r === 'object' ? Object.fromEntries(Object.entries(m.cfg.r).filter(([k, n]) => own(R, k) && Number.isInteger(n) && n > 0 && n < 5)) : null } : null }),
  hear, hearsay: (c, t) => { if (H) Wolf.hearsay(H.G, c, t); },
  tag(c) { const p = G()?.pl.find(x => x.c === c); return p ? p.l ? 'ผู้เล่น' : 'ตายแล้ว' : on() ? 'ผู้ชม' : 'อยู่ในห้องรอ'; },
  prepare: ready,
  open(r, bots) {
    room = r; H = V = P = B = pend = null; joined = r.born; chosen = []; rescue = ''; closed = ''; sent = {}; memo.clear(); cfg = { talk: r.info.local ? 60 : 90, bots: bots || 0, r: null };
    const s = store('sessionStorage', 'bc-wolf'); if (s && s.id === r.info.id && s.G) take(s, s.term, s.q + 5); render();
  },
  close() { if (H && !local()) copy(); room = H = V = P = B = null; store('sessionStorage', 'bc-wolf', null); document.body.dataset.night = 0; memo.clear(); $('#msg').disabled = false; $('#msg').placeholder = 'พิมพ์ข้อความ'; }
};
};
