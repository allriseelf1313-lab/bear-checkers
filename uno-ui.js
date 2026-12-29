// UNO on screen. Dealing and messages are in table.js, the rules in uno.js.
const UnoGame = app => {
const { $, el, img, src, cid, beep, toast, bearSay, pose } = app, own = Object.hasOwn, NAME = { r: 'แดง', y: 'เหลือง', g: 'เขียว', b: 'ฟ้า' }, SECS = [10, 15, 20, 30, 60];
// Each colour also has a shape, so colours are never the only clue.
const SHAPE = { r: '<path d="M10 17C-1 9 4 2 10 6c6-4 11 3 0 11z"/>', y: '<path d="M10 2l2.500 5.500 5.500.6-4 4 1 6-5-3-5 3 1-6-4-4 5.500-.6z"/>', g: '<path d="M4 16C2 6 9 3 17 3c0 9-4 14-13 13z"/>', b: '<path d="M10 2q7 7 7 11a7 5 0 0 1-14 0q0-4 7-11z"/>' };
const SIGN = { s: '<circle cx="30" cy="30" r="17"/><path d="M18 42 42 18"/>', r: '<path d="M20 40V20l-8 8M20 20l8 8M40 20v20l-8-8M40 40l8-8"/>' };
Object.assign(SIGN, { h: '<path d="M30 11l16 6v13q0 13-16 19-16-6-16-19V17z"/>', x: '<path d="M10 30q20-24 40 0-20 24-40 0z"/><circle cx="30" cy="30" r="5"/>', rk: '<path d="M30 47C8 30 17 13 30 23c13-10 22 7 0 24zM31 22l-6 8 9 4-5 8"/>', bk: '<path d="M16 46V28a14 14 0 0 1 28 0v18l-7-5-7 5-7-5zM25 27v2M35 27v2"/>' });
const SPEC = { wh: ['Shield', 'บล็อกไพ่จั่วแล้วตีกลับไปหาคนที่ลงล่าสุด หรือใช้เปลี่ยนสี'], wx: ['X-Ray', 'เปลี่ยนสี และแอบเห็นไพ่ของคู่แข่งคนละ 1 ใบ'], rk: ['Dead Red', 'ทุกคนที่ไม่มีไพ่สีแดงในมือต้องจั่ว 2 ใบ กันด้วย Shield ไม่ได้'], bk: ['Boo Blue', 'คนที่มีไพ่น้อยที่สุดต้องจั่ว 2 ใบ กันด้วย Shield ไม่ได้'] };
const WORD = { s: 'ข้าม', r: 'ย้อนทิศ', d: 'บวกสอง' }, sayCard = x => SPEC[x] ? SPEC[x][0] : x === 'ww' ? 'เปลี่ยนสี' : x === 'wf' ? 'เปลี่ยนสีบวกสี่' : `${NAME[x[0]]} ${WORD[x[1]] || x[1]}`;
function card(x, tag = 'span') {
  const e = el(tag, 'cd k-' + (x ? x[0] : 'x')); if (!x) { e.innerHTML = `<img src="${Art.presets[0]}" alt="">`; return e; }
  const v = x[1], big = x === 'ww' ? '' : x === 'wf' ? '+4' : v === 'd' ? '+2' : SPEC[x] || SIGN[v] ? '' : v, sg = SIGN[x] || SIGN[v], small = x === 'ww' ? '' : big || `<svg viewBox="6 6 48 48">${sg}</svg>`;
  const wheel = '<svg class="wh" viewBox="0 0 60 60"><path d="M30 30V4A26 26 0 0 0 4 30z" fill="#f8707c"/><path d="M30 30h26A26 26 0 0 0 30 4z" fill="#ffd02e"/><path d="M30 30v26a26 26 0 0 0 26-26z" fill="#58c18c"/><path d="M30 30H4a26 26 0 0 0 26 26z" fill="#5db5ee"/></svg>';
  e.innerHTML = `<i>${small}</i><b>${x[0] === 'w' ? wheel : ''}${big ? `<em>${big}</em>` : sg && x !== 'ww' ? `<svg viewBox="0 0 60 60"${x[0] === 'w' ? ' class="on"' : ''}>${sg}</svg>` : ''}</b>${x[0] === 'w' ? '' : `<u><svg viewBox="0 0 20 20">${SHAPE[x[0]]}</svg></u>`}`;
  e.setAttribute('aria-label', sayCard(x)); return e;
}
const ids = x => typeof x === 'string' && /^[0-9a-f]{12}$/.test(x) ? x : '', int = (x, hi) => Number.isInteger(x) && x >= 0 && x <= hi ? x : 0;
let memo = new Map(), picking = null, wasHand = '';
const T = Table(app, {
  id: 'uno', min: Uno.MIN, max: Uno.MAX, cfg: { secs: 20, sp: 1, call: 0, team: 0 }, cleanCfg: c => SECS.includes(c.secs) ? { secs: c.secs, sp: c.sp ? 1 : 0, call: c.call ? 1 : 0, team: c.team ? 1 : 0 } : null,
  create: (id, pl, c) => Uno.create(id, pl, { secs: c.secs, sp: c.sp, call: c.call, team: c.team && pl.length === 4 ? 1 : 0 }), act: Uno.act, timeout: Uno.timeout, quit: Uno.quit, secs: g => g.ph === 'end' ? 0 : g.rule.secs, pub: Uno.pub, priv: Uno.priv,
  // A bot either plays its turn or, now and then, catches someone who forgot to call.
  bot(g) {
    if (g.ph !== 'play') return null; const p = Uno.now(g), spy = g.open && g.pl.find(q => q.bot && !q.out && q.c !== g.open);
    if (spy && Uno.rnd(3)) { const c = g.open; return { wait: 2600, run: () => Uno.act(g, spy.c, { k: 'catch', c }) || (p.bot && Uno.botTurn(g, p.c)) }; }
    return p.bot ? { wait: 1100 + Uno.rnd(900), run: () => Uno.botTurn(g, p.c) } : null;
  },
  cleanPub(d) {
    if (!['play', 'end'].includes(d.ph) || !Uno.isCard(d.top) || !Uno.COLS.includes(d.col) || !Array.isArray(d.pl) || d.pl.length > Uno.MAX || !Number.isInteger(d.n)) return null;
    const pl = d.pl.filter(p => p && ids(p.c)).map(p => ({ c: p.c, n: str(p.n, 20) || 'เพื่อน', a: /^p[0-9]$/.test(p.a) ? p.a : 'p1', b: p.b ? 1 : 0, k: int(p.k, 108), o: p.o ? 1 : 0, u: p.u ? 1 : 0, h: Array.isArray(p.h) ? p.h.filter(Uno.isCard) : [] })), e = d.ev || {};
    return { id: d.id, v: int(d.v, 1e6), n: d.n, ph: d.ph, rule: { call: d.rule?.call ? 1 : 0, team: d.rule?.team && pl.length === 4 ? 1 : 0 }, top: d.top, col: d.col, dir: d.dir === -1 ? -1 : 1, at: ids(d.at), pend: int(d.pend, 200), drew: d.drew ? 1 : 0, open: ids(d.open), win: ids(d.win), pts: int(d.pts, 9999), deck: int(d.deck, 108), pl, ev: { k: str(e.k, 8), c: ids(e.c), o: ids(e.o), x: Uno.isCard(e.x) ? e.x : '', got: int(e.got, 200), hit: Array.isArray(e.hit) ? e.hit.map(ids).filter(Boolean).slice(0, 8) : [] } };
  },
  turn: g => Uno.now(g).c,
  cleanPriv: p => p && Array.isArray(p.hand) && ids(p.id) ? { id: p.id, v: int(p.v, 1e6), hand: p.hand.filter(Uno.isCard), drew: Uno.isCard(p.drew) ? p.drew : '', mate: Array.isArray(p.mate) ? p.mate.filter(Uno.isCard) : [], peek: Array.isArray(p.peek) ? p.peek.filter(x => x && ids(x.c) && Uno.isCard(x.x)) : [] } : null,
  stale: (g, p, me) => !p || p.id !== g.id || p.hand.length !== me.k || (g.at === cid && !!g.drew !== !!p.drew),
  heard, render, clock(s) { const e = $('#uClock'); if (!e) return; const t = s === null ? '' : String(s); if (e.textContent !== t) e.textContent = t; e.classList.toggle('hot', s !== null && s <= 5); }
});
const n = c => T.who(c).n + (c === cid ? ' (คุณ)' : '');
const EV = {
  start: e => `เริ่มเกม ${n(e.c)} ลงก่อน`, play: e => `${n(e.c)} ลง ${sayCard(e.x)}${e.x[1] === 'k' ? (e.hit.length ? ` ${e.hit.map(n).join(', ')} จั่ว 2 ใบ` : ' ไม่มีใครโดน') : e.x === 'wh' && e.o ? ` ตีกลับไปหา ${n(e.o)}` : e.o && e.x[1] === 's' ? ` ${n(e.o)} โดนข้าม` : ''}`, draw: e => `${n(e.c)} จั่วไพ่`, take: e => `${n(e.c)} จั่ว ${e.got} ใบ`, pass: e => `${n(e.c)} ผ่าน`,
  late: e => `${n(e.c)} หมดเวลา`, uno: e => `${n(e.c)} อูโน่!`, catch: e => `${n(e.c)} จับได้ ${n(e.o)} ลืมพูดอูโน่ จั่ว 2 ใบ`, left: e => `${n(e.c)} ออกจากเกม`, win: e => `${n(e.c)} ชนะ`
};
const pal = (g, c) => { const i = g.rule.team ? g.pl.findIndex(p => p.c === c) : -1; return i < 0 ? '' : g.pl[(i + 2) % 4].c; }, winners = g => [g.win, pal(g, g.win)].filter(Boolean);
const line = e => own(EV, e.k) ? EV[e.k](e) : '';
function heard(d, was) {
  if (was && was.v === d.v && was.ph === d.ph) return; const e = d.ev;
  if (!was || was.n !== d.n) picking = null;
  if (!was && d.ph === 'play') { T.note(`เริ่มเกมอูโน่ ${d.pl.length} คน`); return; }
  if (e.k === 'uno') { bearSay(`${n(e.c)} อูโน่!`); beep(880, 1100); } else if (e.k === 'catch') { T.note(line(e)); beep(400, 300); } else if (e.k === 'left') T.note(line(e)); else if (e.k === 'play') beep(e.hit.length || d.pend ? 300 : 520); else if (e.k !== 'win') beep(400);
  if (d.ph === 'end' && was?.ph === 'play') { T.note(`${winners(d).map(n).join(' กับ ')} ชนะ ได้ ${d.pts} แต้ม`); pose('party', 7000); beep(520, 660, 780, 1040); if (d.pl.some(p => p.c === cid)) app.score(winners(d).includes(cid)); }
  else if (d.at === cid && was && was.at !== cid && d.ph === 'play') beep(700, 900);
}
const put = (sel, key, make) => { if (memo.get(sel) === key) return; memo.set(sel, key); $(sel).replaceChildren(...[].concat(make()).filter(Boolean)); };
const head = (h, p, extra) => { const i = el('span', 'ic2'); i.append(card('ww')); const x = el('div'); x.append(el('h2', '', h), el('p', '', p)); return [i, x, extra]; };
function render() { const g = T.G(), b = $('#uno'); b.classList.toggle('wait', !g); b.classList.toggle('guest', !g && !T.leads()); g ? game(g) : wait(); }
function wait() {
  const k = 'w' + T.waitKey(), me = T.leads(), c = T.cfg(), pl = T.count();
  put('#uTop', k, () => head('ห้องรอ', me ? 'คุณเป็นหัวหน้าห้อง ครบคนแล้วกดเริ่มได้เลย' : 'รอหัวหน้าห้องเริ่มเกม'));
  put('#uFolk', k, T.people); put('#uMid', 'w', () => []); put('#uHand', 'w', () => []);
  put('#uDo', k, () => {
    const i = SECS.indexOf(c.secs), out = [T.botStep(), T.step('เวลาต่อตา', `${c.secs} วินาที`, () => T.change({ secs: SECS[Math.max(0, i - 1)] }), () => T.change({ secs: SECS[Math.min(SECS.length - 1, i + 1)] }))];
    for (const [k, t, tip] of [['sp', 'ไพ่พิเศษ', 'Shield X-Ray Dead Red และ Boo Blue'], ['call', 'ต้องพูดอูโน่', 'ก่อนเหลือใบเดียวต้องกด อูโน่! ถ้าลืมแล้วโดนจับ จั่ว 2 ใบ'], ['team', 'ทีม 2 ต่อ 2', 'ต้องมี 4 คนพอดี คู่ที่นั่งตรงข้ามเห็นไพ่กันได้']]) {
      const s = T.btn(`${t} ${c[k] ? 'เปิด' : 'ปิด'}`, 'rl' + (c[k] ? ' on' : ''), () => { toast(`${t}: ${tip}`); if (me) T.change({ [k]: c[k] ? 0 : 1 }); }); s.setAttribute('aria-pressed', !!c[k]); out.push(s);
    }
    if (!T.local()) out.push(T.btn(T.joined() ? 'ขอดูเฉย ๆ' : 'เข้าร่วมเล่น', T.joined() ? '' : 'go', T.toggle));
    const f = el('div', 'foot2'); if (c.team && pl !== 4) f.append(el('p', 'err', `ทีม 2 ต่อ 2 ต้องมี 4 คนพอดี ตอนนี้ ${pl} คน จะเล่นแบบเดี่ยว`)); if (pl < Uno.MIN) f.append(el('p', 'err', 'ต้องมีอย่างน้อย 2 คน ชวนเพื่อนหรือเพิ่มบอทได้')); if (me) { const b = T.btn('เริ่มเกม', 'go big', T.begin); b.id = 'uGo'; b.disabled = pl < Uno.MIN; f.append(b); } out.push(f); return out;
  });
}
const ORDER = 'rygbw', RANK = '0123456789srdwf', sorted = h => h.slice().sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]) || RANK.indexOf(a[1]) - RANK.indexOf(b[1]));
function game(g) {
  const end = g.ph === 'end', me = T.mine(), P = T.hand(), my = g.at === cid && !end && me && !me.o, ok = my && P && P.hand.length === me.k && !T.busy();
  put('#uTop', [g.id, g.at, g.ph, g.dir, g.n].join(), () => { const c = el('strong', ''); c.id = 'uClock'; return head(end ? `${winners(g).map(n).join(' กับ ')} ชนะ` : my ? 'ตาของคุณ' : `ตาของ ${T.who(g.at).n}`, end ? `ได้ ${g.pts} แต้มจากไพ่ที่เหลือของคนอื่น` : `เล่น${g.dir > 0 ? 'ตามเข็ม' : 'ทวนเข็ม'}นาฬิกา · ${g.rule.team ? 'ทีม 2 ต่อ 2' : `${g.pl.length} คน`}${me ? '' : ' · คุณกำลังดูอยู่'}`, c); }); $('#uTop').classList.toggle('my', !!my);
  // Seats start after me, in playing order.
  const i0 = Math.max(0, g.pl.findIndex(p => p.c === cid)), ring = g.pl.map((_, i) => g.pl[(i0 + i) % g.pl.length]).filter(p => p.c !== cid);
  put('#uFolk', JSON.stringify([g.id, g.at, g.open, g.pl, end, P?.mate, P?.peek]), () => ring.map(p => {
    const e = el('div', ['fk', g.at === p.c && !end && 'turn', p.o && 'dead', end && winners(g).includes(p.c) && 'won', p.c === pal(g, cid) && 'pal'].filter(Boolean).join(' ')), a = el('span', 'av2'); a.append(img(src(T.who(p.c).a)), el('span', 'cnt num', p.k)); e.append(a, el('b', '', p.n));
    if (!end && g.open === p.c && me && !me.o) e.append(T.btn('จับ!', 'grab', () => T.act({ k: 'catch', c: p.c }, false))); else e.append(el('small', p.u ? 'love' : '', p.o ? 'ออกแล้ว' : p.u ? 'อูโน่!' : p.c === pal(g, cid) ? 'ทีมเดียวกัน' : p.k === 1 ? 'ใบเดียว!' : `${p.k} ใบ`));
    const spied = !end && P ? p.c === pal(g, cid) ? sorted(P.mate) : P.peek.filter(x => x.c === p.c).map(x => x.x) : []; if (spied.length) { const h = el('span', 'mini'); spied.slice(0, 14).forEach(x => h.append(card(x))); e.append(h); }
    if (end && p.h.length) { const h = el('span', 'mini'); sorted(p.h).slice(0, 12).forEach(x => h.append(card(x))); e.append(h); } return e;
  }));
  const can = ok ? (P.drew ? [P.drew] : P.hand).filter(x => Uno.fits(x, g)) : [], canDraw = ok && !g.drew;
  put('#uMid', [g.id, g.v, g.top, g.col, g.pend, canDraw, can.length, g.dir].join(), () => {
    const d = T.btn('', 'deck' + (canDraw && !can.length ? ' hint' : ''), () => { if (canDraw) T.act({ k: 'draw' }); }); d.append(card('')); d.append(el('small', '', g.pend ? `จั่ว ${g.pend} ใบ` : `จั่ว (${g.deck})`)); d.disabled = !canDraw; d.setAttribute('aria-label', g.pend ? `จั่ว ${g.pend} ใบ` : 'จั่วไพ่');
    const t = el('div', 'top c-' + g.col); t.append(card(g.top), el('small', '', `สี${NAME[g.col]}`)); const x = el('p', 'evt', line(g.ev)); x.setAttribute('aria-live', 'polite'); const row = el('div', 'piles'); row.append(d, t); return [row, x];
  });
  put('#uHand', [g.id, end, P?.hand.join(), P?.drew, can.join(), !!me, !!my].join(), () => {
    if (!me || end || !P) return []; const free = can.slice(), now = P.hand.join(), h = sorted(P.hand); let fresh = wasHand && P.hand.length > wasHand.split(',').length; wasHand = now;
    const e = el('div', 'hand' + (my ? ' my' : '')); e.style.setProperty('--n', h.length);
    h.forEach((x, i) => { const y = free.includes(x), b = card(x, 'button'); b.type = 'button'; b.classList.toggle('can', y); b.setAttribute('aria-disabled', !y); if (fresh && x === P.hand[P.hand.length - 1]) { b.classList.add('new'); fresh = false; } b.addEventListener('click', () => { if (!y) { if (SPEC[x]) toast(`${SPEC[x][0]}: ${SPEC[x][1]}`); return; } if (Uno.wild(x)) { picking = x; render(); } else T.act({ k: 'play', x }); }); e.append(b); }); return e;
  });
  put('#uDo', [g.id, g.n, g.v, end, picking, ok, can.length, me?.k, me?.u, me?.o, T.leads()].join(), () => {
    if (end) return [el('p', '', me ? winners(g).includes(cid) ? 'คุณชนะ เก่งมาก' : 'แพ้นิดเดียว เอาใหม่นะ' : ''), T.leads() ? T.btn('เล่นอีกเกม', 'go', T.begin) : el('p', '', 'รอหัวหน้าห้องเริ่มเกมใหม่'), T.btn('กลับไปห้องรอ', '', T.dismiss)];
    if (!me || me.o) return el('p', '', 'ดูเกมอยู่ เล่นได้ในเกมถัดไป');
    if (picking && ok) return [el('p', '', 'เลือกสีต่อไป'), ...Uno.COLS.map(c => { const b = T.btn('', 'col k-' + c, () => { const x = picking; picking = null; T.act({ k: 'play', x, col: c }); }); b.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true">${SHAPE[c]}</svg>${NAME[c]}`; return b; }), T.btn('ยกเลิก', '', () => { picking = null; render(); })];
    const out = [el('p', '', !my ? 'รอตาของคุณ' : !ok ? 'กำลังส่ง…' : g.drew ? 'ลงใบที่จั่วได้ หรือกดผ่าน' : can.length ? g.pend ? `โดนจั่ว ${g.pend} ใบ โต้ด้วยไพ่ที่ยกขึ้น หรือแตะกองจั่ว` : 'แตะไพ่ที่ยกขึ้นเพื่อลง หรือจั่ว' : g.pend ? `ไม่มีไพ่โต้ ต้องจั่ว ${g.pend} ใบ` : 'ไม่มีไพ่ที่ลงได้ แตะกองจั่ว')];
    if (ok && g.drew) out.push(T.btn('ผ่าน', '', () => T.act({ k: 'pass' })));
    if (!g.rule.call) return out; const u = T.btn('อูโน่!', 'unob', () => T.act({ k: 'uno' }, false)); u.disabled = me.u || !(me.k === 1 || (me.k === 2 && my)); out.push(u); return out;
  });
}
return { ...T, open(r, bots) { memo.clear(); picking = null; wasHand = ''; T.open(r, bots); } };
};
