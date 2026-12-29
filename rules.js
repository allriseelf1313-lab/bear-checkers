// Thai checkers rules + bot. Pieces: 0 empty, 1/2 man/king of side 0 (moves up), 3/4 man/king of side 1.
const Rules = (() => {
  const sideOf = p => p > 2 ? 1 : 0, isKing = p => p === 2 || p === 4;
  const start = () => Array.from({ length: 64 }, (_, i) => {
    const r = i >> 3, c = i & 7;
    return (r + c) % 2 ? (r < 2 ? 3 : r > 5 ? 1 : 0) : 0;
  });
  const D = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const at = (r, c) => r < 0 || c < 0 || r > 7 || c > 7 ? -1 : r * 8 + c;
  const dirs = p => isKing(p) ? D : p === 1 ? D.slice(0, 2) : D.slice(2);

  function captures(b, sq) {
    const p = b[sq], out = [];
    for (const [dr, dc] of dirs(p)) {
      let r = (sq >> 3) + dr, c = (sq & 7) + dc;
      if (isKing(p)) while (at(r, c) >= 0 && !b[at(r, c)]) { r += dr; c += dc; }
      const mid = at(r, c), to = at(r + dr, c + dc);
      if (mid >= 0 && to >= 0 && b[mid] && sideOf(b[mid]) !== sideOf(p) && !b[to]) out.push([to, mid]);
    }
    return out;
  }
  // Moves one step on a copy; says whether a man was crowned.
  function step(b, from, to, cap) {
    const n = b.slice(), p = n[from];
    n[from] = 0; n[to] = p;
    if (cap >= 0) n[cap] = 0;
    const crowned = (p === 1 && to < 8) || (p === 3 && to > 55);
    if (crowned) n[to] = p + 1;
    return { b: n, crowned };
  }
  function chain(b, sq, path, caps, out) {
    const cs = captures(b, sq);
    if (!cs.length) { out.push({ path, caps, b }); return; }
    for (const [to, mid] of cs) {
      const s = step(b, sq, to, mid);
      if (s.crowned) out.push({ path: [...path, to], caps: [...caps, mid], b: s.b });
      else chain(s.b, to, [...path, to], [...caps, mid], out);
    }
  }
  // Every complete legal turn: {path, caps, b}. Capturing is compulsory.
  function turns(b, side) {
    const out = [], mine = [];
    for (let i = 0; i < 64; i++) if (b[i] && sideOf(b[i]) === side) mine.push(i);
    for (const i of mine) if (captures(b, i).length) chain(b, i, [i], [], out);
    if (out.length) return out;
    for (const i of mine) for (const [dr, dc] of dirs(b[i])) {
      let r = (i >> 3) + dr, c = (i & 7) + dc;
      while (at(r, c) >= 0 && !b[at(r, c)]) {
        out.push({ path: [i, at(r, c)], caps: [], b: step(b, i, at(r, c), -1).b });
        if (!isKing(b[i])) break;
        r += dr; c += dc;
      }
    }
    return out;
  }
  function score(b, side) {
    let s = 0;
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p) continue;
      const r = i >> 3, c = i & 7, me = sideOf(p);
      const v = isKing(p) ? 290 : 100 + (me ? r : 7 - r) * 4 + (c > 1 && c < 6 ? 3 : 0) + (r === (me ? 0 : 7) ? 8 : 0);
      s += me === side ? v : -v;
    }
    return s;
  }
  const TIMEOUT = {};
  function search(b, side, depth, alpha, beta, end, ply) {
    if (performance.now() > end) throw TIMEOUT;
    const ts = turns(b, side);
    if (!ts.length) return -10000 + ply;
    if (depth <= 0 && (!ts[0].caps.length || ply > 16)) return score(b, side);
    ts.sort((x, y) => y.caps.length - x.caps.length);
    for (const t of ts) {
      const v = -search(t.b, 1 - side, depth - 1, -beta, -alpha, end, ply + 1);
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return alpha;
  }
  function best(b, side, level) {
    const maxDepth = [1, 3, 12][level], noise = [70, 10, 0][level];
    let list = turns(b, side).map(t => ({ t, k: Math.random() }));
    if (list.length < 2) return list[0] && list[0].t;
    const end = performance.now() + 600;
    list.sort((x, y) => x.k - y.k);
    let pick = list[0].t;
    try {
      for (let d = 1; d <= maxDepth; d++) {
        let top = -1e9, choice = null; const vals = new Map();
        for (const m of list) {
          const raw = -search(m.t.b, 1 - side, d - 1, -1e6, noise ? 1e6 : -top, end, 1);
          const v = raw + (m.k - .5) * noise;
          vals.set(m, v);
          if (v > top) { top = v; choice = m; }
        }
        pick = choice.t;
        list.sort((x, y) => vals.get(y) - vals.get(x));
        if (Math.abs(top) > 9000) break;
      }
    } catch (e) { if (e !== TIMEOUT) throw e; }
    return pick;
  }
  return { start, turns, step, best, sideOf, isKing };
})();
