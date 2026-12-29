// UNO rules, no screen and no network: one plain-JSON game G, run by the browser that started it.
// The rules follow Ocho, https://platoapp.com/th/เกม/ocho; saying UNO on the last card is an extra option.
// A card is two letters: colour r y g b and 0-9, s skip, r reverse, d draw two; ww wild, wf wild draw four.
// Special: wh Shield, wx X-Ray, rk Dead Red, bk Boo Blue.
const Uno = (() => {
  const COLS = ['r', 'y', 'g', 'b'], MIN = 2, MAX = 8, HAND = 8, SPECIAL = ['wh', 'wx', 'rk', 'bk'];
  const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const shuffle = a => { for (let i = a.length; i > 1;) { const j = rnd(i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const full = sp => COLS.flatMap(c => ['0', ...'123456789srd', ...'123456789srd'].map(v => c + v)).concat(Array(4).fill('ww'), Array(4).fill('wf'), sp ? [...SPECIAL, ...SPECIAL] : []);
  const wild = x => x[0] === 'w', isCard = x => typeof x === 'string' && /^([rygb][0-9srd]|w[wfhx]|[rb]k)$/.test(x);
  const worth = x => wild(x) ? 50 : /\d/.test(x[1]) ? +x[1] : 20;
  const who = (G, c) => G.pl.find(p => p.c === c), left = G => G.pl.filter(p => !p.out);
  // rule: {secs, sp: special cards, call: must say UNO, team: 2 against 2, partners sit opposite}
  function create(id, players, rule) {
    const draw = shuffle(full(rule.sp)), pl = shuffle(players.slice()).map(p => ({ c: p.c, n: p.n, a: p.a, bot: !!p.bot, hand: draw.splice(-HAND), v: 1 }));
    const k = draw.findIndex(x => /\d/.test(x[1])), [first] = draw.splice(k, 1);
    return { id, v: 1, n: 1, ph: 'play', rule, pl, draw, pile: [first], col: first[0], dir: 1, at: 0, pend: 0, from: '', drew: '', open: '', win: '', pts: 0, ev: { k: 'start', c: pl[0].c } };
  }
  const now = G => G.pl[G.at], top = G => G.pile[G.pile.length - 1];
  const mate = (G, c) => { if (!G.rule.team) return null; const i = G.pl.findIndex(p => p.c === c); return i < 0 ? null : G.pl[(i + 2) % 4]; };
  function fits(x, t) { // t: {top, col, pend}
    if (t.pend) return x === 'wf' || x === 'wh' || x[1] === 'd'; // any draw card adds to the chain, a Shield sends it back
    return wild(x) || x[0] === t.col || (!wild(t.top) && x[1] === t.top[1]);
  }
  const state = G => ({ top: top(G), col: G.col, pend: G.pend });
  const playable = (G, c) => { const p = who(G, c); if (G.ph !== 'play' || !p || now(G) !== p) return []; const h = G.drew ? [G.drew] : p.hand; return h.filter(x => fits(x, state(G))); };
  const bump = (G, p) => { const m = mate(G, p.c); if (m) m.v++; };
  function give(G, p, n) {
    let got = 0;
    while (n-- > 0) { if (!G.draw.length) { const t = G.pile.pop(); G.draw = shuffle(G.pile); G.pile = [t]; } if (!G.draw.length) break; p.hand.push(G.draw.pop()); got++; }
    p.v++; bump(G, p); p.uno = false; if (G.open === p.c && p.hand.length !== 1) G.open = ''; return got;
  }
  function step(G, by = 1) { for (; by > 0; by--) do G.at = (G.at + G.dir + G.pl.length) % G.pl.length; while (G.pl[G.at].out); G.n++; G.drew = ''; }
  const finish = (G, c) => { const m = mate(G, c); G.ph = 'end'; G.win = c; G.open = ''; G.pts = left(G).filter(p => p.c !== c && p !== m).reduce((s, p) => s + p.hand.reduce((a, x) => a + worth(x), 0), 0); G.ev = { k: 'win', c }; G.n++; for (const p of G.pl) p.v++; };
  // a: {k:'play',x,col} {k:'draw'} {k:'pass'} {k:'uno'} {k:'catch',c}. False if not allowed.
  function act(G, c, a) {
    const p = who(G, c); if (G.ph !== 'play' || !p || p.out) return false;
    if (a.k === 'uno') { if (!G.rule.call || p.uno || !(p.hand.length === 1 || (p.hand.length === 2 && now(G) === p))) return false; p.uno = true; if (G.open === c) G.open = ''; G.ev = { k: 'uno', c }; G.v++; return true; }
    if (a.k === 'catch') { if (!G.open || G.open !== a.c || a.c === c) return false; const q = who(G, a.c); give(G, q, 2); G.open = ''; G.ev = { k: 'catch', c, o: q.c }; G.v++; return true; }
    if (now(G) !== p) return false;
    if (a.k === 'play') {
      if (!playable(G, c).includes(a.x) || (wild(a.x) && !COLS.includes(a.col))) return false;
      p.hand.splice(p.hand.lastIndexOf(a.x), 1); p.v++; bump(G, p); p.peek = []; G.pile.push(a.x); G.col = wild(a.x) ? a.col : a.x[0]; G.open = ''; G.ev = { k: 'play', c, x: a.x };
      if (G.rule.call && p.hand.length === 1 && !p.uno) G.open = c; if (p.hand.length !== 1) p.uno = false;
      G.v++; const two = left(G).length === 2, plus = a.x === 'wf' ? 4 : a.x[1] === 'd' ? 2 : 0;
      if (!p.hand.length) { finish(G, c); return true; }
      if (a.x[1] === 'r' && !wild(a.x)) { G.dir *= -1; step(G, two ? 2 : 1); }
      else if (a.x[1] === 's') { step(G); G.ev.o = now(G).c; step(G); }
      else if (plus) { G.pend += plus; G.from = c; step(G); G.ev.o = now(G).c; }
      else if (a.x === 'wh' && G.pend) { const i = G.pl.findIndex(q => q.c === G.from && !q.out && q !== p); G.from = c; step(G); if (i >= 0) G.at = i; G.ev.o = now(G).c; }
      else if (a.x === 'wx') { p.peek = left(G).filter(q => q !== p && q !== mate(G, c) && q.hand.length).map(q => ({ c: q.c, x: q.hand[rnd(q.hand.length)] })); step(G); }
      else if (a.x[1] === 'k') { const l = left(G), min = Math.min(...l.map(q => q.hand.length)), hit = l.filter(q => a.x === 'rk' ? !q.hand.some(x => x[0] === 'r') : q.hand.length === min); for (const q of hit) give(G, q, 2); G.ev.hit = hit.map(q => q.c); step(G); }
      else step(G);
      return true;
    }
    if (a.k === 'draw') {
      if (G.drew) return false; G.open = ''; G.v++;
      if (G.pend) { G.ev = { k: 'take', c, got: give(G, p, G.pend) }; G.pend = 0; step(G); return true; }
      const got = give(G, p, 1); G.ev = { k: 'draw', c }; const x = got && p.hand[p.hand.length - 1];
      if (x && fits(x, state(G))) G.drew = x; else step(G); return true;
    }
    if (a.k === 'pass') { if (!G.drew) return false; G.ev = { k: 'pass', c }; G.v++; step(G); return true; }
    return false;
  }
  function timeout(G) { const c = now(G).c; if (G.drew) return act(G, c, { k: 'pass' }); act(G, c, { k: 'draw' }); if (G.ph === 'play' && G.drew && now(G).c === c) act(G, c, { k: 'pass' }); G.ev = { k: 'late', c }; }
  function quit(G, c) {
    const p = who(G, c); if (!p || p.out || G.ph === 'end') return; const mine = now(G) === p;
    G.draw.unshift(...p.hand); p.hand = []; p.peek = []; if (mine) { G.pend = 0; step(G); } p.out = true; p.v++; G.v++; if (G.open === c) G.open = ''; G.ev = { k: 'left', c };
    const l = left(G); if (l.length === 1 || (l.length === 2 && mate(G, l[0].c) === l[1])) finish(G, l[0].c);
  }
  const pub = G => ({ id: G.id, v: G.v, n: G.n, ph: G.ph, rule: G.rule, top: top(G), col: G.col, dir: G.dir, at: now(G).c, pend: G.pend, drew: G.drew ? 1 : 0, open: G.open, win: G.win, pts: G.pts, ev: G.ev, deck: G.draw.length, pl: G.pl.map(p => ({ c: p.c, n: p.n, a: p.bot ? p.a : '', b: p.bot ? 1 : 0, k: p.hand.length, o: p.out ? 1 : 0, u: p.uno && p.hand.length === 1 ? 1 : 0, h: G.ph === 'end' ? p.hand : [] })) });
  const priv = (G, c) => { const p = who(G, c); return p && { id: G.id, v: G.v, hand: p.hand.slice(), drew: now(G) === p ? G.drew : '', peek: p.peek || [], mate: mate(G, c)?.hand || [] }; };
  function botTurn(G, c) {
    const p = who(G, c), o = playable(G, c); if (!o.length) return act(G, c, { k: G.drew ? 'pass' : 'draw' });
    const n = {}; for (const x of p.hand) if (!wild(x)) n[x[0]] = (n[x[0]] || 0) + 1;
    const col = COLS.slice().sort((a, b) => (n[b] || 0) - (n[a] || 0) || rnd(3) - 1)[0], step1 = G.pl[(G.at + G.dir + G.pl.length) % G.pl.length], near = !step1.out && step1.hand.length < 3;
    const s = x => (wild(x) ? (near ? 6 : -8) : 0) + (/[srdkhx]/.test(x[1]) ? (near ? 9 : 2) : 0) + (n[x[0]] || 0) + rnd(100) / 90;
    const x = o.map(y => [y, s(y)]).sort((a, b) => b[1] - a[1])[0][0];
    if (p.hand.length === 2 && rnd(5)) act(G, c, { k: 'uno' }); return act(G, c, { k: 'play', x, col });
  }
  return { SPECIAL, mate, COLS, MIN, MAX, create, act, timeout, quit, pub, priv, playable, fits, wild, worth, isCard, botTurn, who, now, left, rnd };
})();
