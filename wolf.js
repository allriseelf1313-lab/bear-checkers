// Werewolf rules, no screen and no network: one plain-JSON game G, run by the moderator's browser.
// Roles, points and the "first night nobody dies, first day nobody burns" flow follow
// https://www.online-station.net/entertainment/690636
const Wolf = (() => {
  // pt: balance points; a deck should add up to about 0. t: v village, w wolves' side, o on their own
  const ROLES = {
    villager: { n: 'ชาวบ้าน', en: 'Villager', pt: 1, t: 'v', d: 'ไม่มีพลังพิเศษ ช่วยกันจับสังเกตและโหวตหามนุษย์หมาป่าให้เจอ' },
    seer: { n: 'เทพพยากรณ์', en: 'Seer', pt: 7, t: 'v', d: 'แต่ละคืนส่องได้ 1 คน ว่าเป็นมนุษย์หมาป่าหรือไม่' },
    guard: { n: 'บอดี้การ์ด', en: 'Bodyguard', pt: 3, t: 'v', d: 'แต่ละคืนปกป้องได้ 1 คนไม่ให้ถูกหมาป่าฆ่า เลือกตัวเองไม่ได้ และเลือกคนเดิม 2 คืนติดกันไม่ได้' },
    witch: { n: 'แม่มด', en: 'Witch', pt: 4, t: 'v', d: 'มียาชุบ 1 ขวด ช่วยคนที่กำลังจะตายในคืนนั้น และยาพิษ 1 ขวด กำจัดใครก็ได้ ใช้ได้อย่างละครั้งต่อเกม' },
    hunter: { n: 'นายพราน', en: 'Hunter', pt: 3, t: 'v', d: 'ถ้าถูกกำจัด เลือกยิงคนอื่นตามไปได้ 1 คนทันที' },
    mayor: { n: 'นายกเทศมนตรี', en: 'Mayor', pt: 2, t: 'v', d: 'เสียงโหวตของคุณนับเป็น 2 เสียง' },
    prince: { n: 'เจ้าชาย', en: 'Prince', pt: 3, t: 'v', d: 'ถ้าถูกโหวตเผา จะเผยตัวและรอด แต่ถูกหมาป่าฆ่าได้' },
    cupid: { n: 'กามเทพ', en: 'Cupid', pt: -3, t: 'v', d: 'คืนแรกเลือก 2 คนให้เป็นคู่กัน ถ้าคนหนึ่งตาย อีกคนตายตาม' },
    aura: { n: 'ญาณทิพย์', en: 'Aura Seer', pt: 3, t: 'v', d: 'แต่ละคืนตรวจได้ 1 คน ว่าเป็นตัวละครพิเศษหรือไม่ (ไม่ใช่ทั้งหมาป่าและชาวบ้านธรรมดา)' },
    apprentice: { n: 'ศิษย์เทพพยากรณ์', en: 'Apprentice Seer', pt: 4, t: 'v', d: 'ถ้าเทพพยากรณ์ถูกกำจัด คุณจะได้เป็นเทพพยากรณ์แทน' },
    spell: { n: 'จอมเวท', en: 'Spellcaster', pt: 1, t: 'v', d: 'แต่ละคืนเลือก 1 คน ให้พูดไม่ได้ในวันถัดไป' },
    lycan: { n: 'ลูกครึ่งมนุษย์หมาป่า', en: 'Lycan', pt: -1, t: 'v', d: 'อยู่ฝ่ายชาวบ้าน แต่เทพพยากรณ์จะเห็นคุณเป็นหมาป่า' },
    cursed: { n: 'ผู้ต้องคำสาป', en: 'Cursed', pt: -3, t: 'v', d: 'เริ่มเกมอยู่ฝ่ายชาวบ้าน ถ้าหมาป่าเลือกฆ่าคุณ คุณจะไม่ตายแต่กลายเป็นหมาป่า' },
    wolf: { n: 'มนุษย์หมาป่า', en: 'Werewolf', pt: -6, t: 'w', d: 'แต่ละคืนเลือกเหยื่อ 1 คนร่วมกับหมาป่าตัวอื่น และคุยกันลับ ๆ ได้ตอนกลางคืน' },
    cub: { n: 'ลูกมนุษย์หมาป่า', en: 'Wolf Cub', pt: -8, t: 'w', d: 'เป็นหมาป่าเต็มตัว ถ้าคุณถูกกำจัด คืนถัดไปฝูงจะฆ่าได้ 2 คน' },
    minion: { n: 'สมุนรับใช้', en: 'Minion', pt: -6, t: 'w', d: 'อยู่ฝ่ายหมาป่าและรู้ว่าใครเป็นหมาป่า แต่หมาป่าไม่รู้จักคุณ' },
    sorcerer: { n: 'นางปีศาจ', en: 'Sorcerer', pt: -3, t: 'w', d: 'อยู่ฝ่ายหมาป่า แต่ละคืนตรวจได้ 1 คน ว่าเป็นเทพพยากรณ์หรือไม่' },
    tanner: { n: 'ยาจก', en: 'Tanner', pt: -2, t: 'o', d: 'คุณชนะคนเดียวทันทีถ้าถูกโหวตเผา หมาป่าฆ่าคุณไม่ได้ และคุณไม่ตายด้วยวิธีอื่น' }
  };
  const MIN = 5, MAX = 16;
  const DECKS = {
    5: 'wolf seer guard villager villager', 6: 'wolf minion seer guard villager villager', 7: 'wolf wolf seer guard villager villager villager',
    8: 'wolf wolf seer guard witch cupid villager villager', 9: 'wolf wolf seer guard hunter cupid lycan villager villager', 10: 'wolf wolf seer guard witch hunter lycan cupid cursed villager',
    11: 'wolf wolf wolf seer guard witch hunter lycan villager villager villager', 12: 'wolf wolf wolf seer guard witch hunter mayor cursed villager villager villager',
    13: 'wolf wolf wolf seer guard witch hunter mayor prince cupid cursed villager villager', 14: 'wolf wolf cub minion seer guard witch hunter aura prince mayor villager villager villager',
    15: 'wolf wolf cub minion seer guard witch hunter aura prince mayor apprentice cursed villager villager', 16: 'wolf wolf cub minion seer guard witch hunter aura prince mayor apprentice cursed villager villager villager'
  };
  const suggest = n => (DECKS[Math.max(MIN, Math.min(MAX, n))] || '').split(' ');
  const points = deck => deck.reduce((s, r) => s + ROLES[r].pt, 0);
  // Why a deck cannot be played, or ''.
  function fault(deck, n) {
    const w = deck.filter(isWolf).length;
    if (n < MIN) return `ต้องมีผู้เล่นอย่างน้อย ${MIN} คน`; if (n > MAX) return `เล่นได้ไม่เกิน ${MAX} คน`;
    if (deck.length !== n) return `บทบาทมี ${deck.length} ใบ แต่ผู้เล่นมี ${n} คน`;
    return !w ? 'ต้องมีมนุษย์หมาป่าอย่างน้อย 1 ตัว' : w * 2 >= n ? 'หมาป่ามากเกินไป' : '';
  }
  function isWolf(r) { return r === 'wolf' || r === 'cub'; }
  const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n, any = a => a[rnd(a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length; i > 1;) { const j = rnd(i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const who = (G, c) => G.pl.find(p => p.c === c), alive = G => G.pl.filter(p => p.alive), wolves = G => alive(G).filter(p => isWolf(p.role));
  const TIME = { n0: 30, night: 40, witch: 20, dawn: 7, vote: 40, dusk: 7, hunter: 20 };
  const secs = G => G.ph === 'talk' ? (G.n === 1 ? Math.min(G.talk, 60) : G.talk) : TIME[G.ph] || 0;

  function create(id, players, deck, talk) {
    const roles = shuffle(deck);
    const G = { id, n: 1, ph: '', talk, deck: deck.slice().sort(), pl: shuffle(players).map((p, i) => ({ c: p.c, n: p.n, a: p.a, bot: !!p.bot, alive: true, role: roles[i], first: roles[i], info: [], v: 1 })), acts: {}, news: [], pend: [], hunt: [], after: '', rage: false, heal: true, poison: true, last: '', hush: '', love: [], win: '', sus: {} };
    enter(G, 'n0'); return G;
  }
  function enter(G, ph) { G.ph = ph; G.acts = {}; for (const p of G.pl) p.v++; }
  const tell = (G, p, x) => { p.info.push(x); p.v++; };

  // What a player may do right now: {k kind, n how many to pick, o who can be picked, must: phase waits for it}
  function duty(G, c) {
    const p = who(G, c); if (!p) return null;
    if (G.ph === 'hunter') return G.hunt[0] === c ? { k: 'shoot', n: 1, o: alive(G).map(x => x.c), must: true } : null;
    if (!p.alive) return null;
    const others = alive(G).filter(x => x !== p).map(x => x.c);
    if (G.ph === 'n0') return p.role === 'cupid' ? { k: 'cupid', n: 2, o: alive(G).map(x => x.c), must: true } : { k: 'ok', n: 0, o: [], must: true };
    if (G.ph === 'night') {
      const one = { seer: 'see', aura: 'aura', sorcerer: 'sorc', spell: 'hush' }[p.role];
      if (one) return { k: one, n: 1, o: others, must: true };
      if (p.role === 'guard') return { k: 'guard', n: 1, o: others.filter(x => x !== G.last), must: true };
      if (isWolf(p.role)) return { k: 'kill', n: Math.min(G.rage ? 2 : 1, alive(G).filter(x => !isWolf(x.role)).length), o: alive(G).filter(x => !isWolf(x.role)).map(x => x.c), must: true };
    }
    if (G.ph === 'witch' && p.role === 'witch' && (G.poison || (G.heal && G.pend.length))) return { k: 'witch', n: G.poison ? 1 : 0, o: G.poison ? others : [], save: G.heal ? G.pend.slice() : [], must: true };
    if (G.ph === 'talk') return { k: 'skip', n: 0, o: [] };
    if (G.ph === 'vote') return { k: 'vote', n: 1, o: others, must: true };
    return null;
  }
  // a: {k, t: [ids], save: id}. Returns false if it is not allowed.
  function act(G, c, a) {
    const d = duty(G, c), p = who(G, c), t = Array.isArray(a.t) ? a.t : [];
    if (!d || a.k !== d.k || t.length > d.n || new Set(t).size !== t.length || !t.every(x => d.o.includes(x))) return false;
    if (d.k === 'cupid' && t.length === 1) return false;
    if (a.save && !(d.save || []).includes(a.save)) return false;
    const free = d.k === 'kill' || d.k === 'vote'; // may change until the phase ends
    if (G.acts[c] && !free) return false;
    G.acts[c] = { t, save: a.save || '' };
    const x = t[0] && who(G, t[0]);
    if (x && d.k === 'see') { const y = isWolf(x.role) || x.role === 'lycan'; tell(G, p, `คืนที่ ${G.n}: ${x.n} ${y ? 'เป็นมนุษย์หมาป่า' : 'ไม่ใช่มนุษย์หมาป่า'}`); if (p.bot) (p.know = p.know || {})[x.c] = y; }
    if (x && d.k === 'aura') tell(G, p, `คืนที่ ${G.n}: ${x.n} ${x.role === 'villager' || isWolf(x.role) ? 'ไม่ใช่ตัวละครพิเศษ' : 'เป็นตัวละครพิเศษ'}`);
    if (x && d.k === 'sorc') tell(G, p, `คืนที่ ${G.n}: ${x.n} ${x.role === 'seer' ? 'คือเทพพยากรณ์' : 'ไม่ใช่เทพพยากรณ์'}`);
    p.v++; if (d.k === 'kill') for (const w of wolves(G)) w.v++;
    return true;
  }
  // True when nobody needs more time.
  function ready(G) {
    if (G.ph === 'talk') { const h = alive(G).filter(p => !p.bot); return h.length > 0 && h.every(p => G.acts[p.c]); }
    if (G.ph === 'vote' && top(G).sure) return true;
    const need = G.pl.filter(p => duty(G, p.c)?.must); if (!need.every(p => G.acts[p.c])) return false;
    if (G.ph === 'dawn' || G.ph === 'dusk') return false;
    if (G.ph === 'night') { const k = wolves(G).map(w => (G.acts[w.c]?.t || []).slice().sort().join()); return new Set(k).size < 2; }
    return true;
  }
  const weight = p => p.role === 'mayor' ? 2 : 1;
  function top(G) {
    const n = {}; let all = 0;
    for (const p of alive(G)) { all += weight(p); const t = G.acts[p.c]?.t[0]; if (t) n[t] = (n[t] || 0) + weight(p); }
    const c = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return { c, sure: !!c && n[c] * 2 > all };
  }
  // Removes players with everything that follows from it. why: wolf, burn, poison, shot, love, left
  function kill(G, c, why) {
    const p = who(G, c); if (!p || !p.alive) return;
    if (p.role === 'tanner' && why !== 'burn' && why !== 'left') { if (why === 'shot') G.news.push({ k: 'miss', c }); return; } // only the vote removes the beggar
    p.alive = false; p.why = why; p.day = G.n; G.news.push({ k: why, c, role: p.role });
    if (p.role === 'tanner' && why === 'burn' && !G.win) G.win = 'tanner:' + c;
    if (p.role === 'cub') G.rage = true;
    if (p.role === 'hunter' && why !== 'left') G.hunt.push(c);
    if (p.role === 'seer' && !alive(G).some(x => x.role === 'seer')) { const a = alive(G).find(x => x.role === 'apprentice'); if (a) { a.role = 'seer'; tell(G, a, 'เทพพยากรณ์ตายแล้ว ตอนนี้คุณคือเทพพยากรณ์'); } }
    if (G.love.includes(c)) kill(G, G.love.find(x => x !== c), 'love');
  }
  function over(G) {
    if (!G.win) { const w = wolves(G).length, a = alive(G).length; if (!w) G.win = 'v'; else if (w * 2 >= a) G.win = 'w'; }
    if (G.win) enter(G, 'end'); return !!G.win;
  }
  const settle = (G, then) => { if (G.win) { over(G); return; } if (G.hunt.length && alive(G).length) { G.after = then; enter(G, 'hunter'); return; } if (!over(G)) then === 'night' ? night(G) : enter(G, then); };
  function night(G) { G.n++; G.hush = ''; G.news = []; enter(G, 'night'); }
  const dawn = G => {
    const a = G.pl.find(p => G.acts[p.c] && p.role === 'witch' && p.alive), x = G.ph === 'witch' && a ? G.acts[a.c] : null;
    if (x?.save) { G.pend = G.pend.filter(c => c !== x.save); G.heal = false; }
    const dead = G.pend; G.pend = [];
    if (x?.t[0]) G.poison = false;
    for (const c of dead) kill(G, c, 'wolf'); if (x?.t[0]) kill(G, x.t[0], 'poison');
    if (!G.news.length) G.news.push({ k: 'calm' }); if (G.hush && who(G, G.hush).alive) G.news.push({ k: 'hush', c: G.hush });
    enter(G, 'dawn');
  };
  // Ends the current phase and starts the next.
  function next(G) {
    const A = G.acts;
    if (G.ph === 'n0') {
      const q = alive(G).find(p => p.role === 'cupid'); if (q && A[q.c]?.t.length === 2) { G.love = A[q.c].t.slice(); for (const c of G.love) tell(G, who(G, c), `คุณกับ ${who(G, G.love.find(x => x !== c)).n} เป็นคู่กัน ถ้าคนหนึ่งตาย อีกคนตายตาม`); }
      G.news = [{ k: 'first' }]; return enter(G, 'talk');
    }
    if (G.ph === 'night') {
      const n = {}; for (const w of wolves(G)) for (const t of A[w.c]?.t || []) n[t] = (n[t] || 0) + 1;
      const max = G.rage ? 2 : 1, prey = shuffle(Object.keys(n)).sort((a, b) => n[b] - n[a]).slice(0, max); G.rage = false;
      const g = alive(G).find(p => p.role === 'guard'), safe = g && A[g.c]?.t[0]; G.last = safe || '';
      const s = alive(G).find(p => p.role === 'spell'); G.hush = s && A[s.c]?.t[0] || '';
      G.pend = [];
      for (const c of prey) if (c !== safe) { const p = who(G, c); if (p.role === 'cursed') { p.role = 'wolf'; tell(G, p, 'หมาป่ากัดคุณ ตอนนี้คุณเป็นมนุษย์หมาป่าแล้ว'); for (const w of wolves(G)) if (w !== p) tell(G, w, `${p.n} กลายเป็นหมาป่าแล้ว`); } else if (p.role !== 'tanner') G.pend.push(c); }
      // The witch's turn always runs while the deck has one, so its length gives nothing away.
      return G.deck.includes('witch') && (G.heal || G.poison) ? enter(G, 'witch') : dawn(G);
    }
    if (G.ph === 'witch') return dawn(G);
    if (G.ph === 'dawn') return settle(G, 'talk');
    if (G.ph === 'talk') { G.news = []; return G.n === 1 ? night(G) : enter(G, 'vote'); }
    if (G.ph === 'vote') {
      const v = top(G); G.tally = votes(G); G.news = [];
      if (!v.sure) G.news.push({ k: 'none' });
      else if (who(G, v.c).role === 'prince') { who(G, v.c).shown = true; G.news.push({ k: 'prince', c: v.c }); }
      else kill(G, v.c, 'burn');
      return enter(G, 'dusk');
    }
    if (G.ph === 'dusk') return settle(G, 'night');
    if (G.ph === 'hunter') { const c = G.hunt.shift(), t = A[c]?.t[0]; if (t) kill(G, t, 'shot'); return settle(G, G.after); }
  }
  // A player who leaves for good is out; the phase goes on.
  function quit(G, c) { const p = who(G, c); if (!p?.alive || G.ph === 'end') return; kill(G, c, 'left'); G.pend = G.pend.filter(x => x !== c); for (const q of G.pl) q.v++; if (G.ph !== 'hunter') over(G); }
  const votes = G => Object.fromEntries(alive(G).filter(p => G.acts[p.c]).map(p => [p.c, G.acts[p.c].t[0] || '']));

  // What everyone may know (a death never says the role; all roles are shown when the game ends), and what one player may know.
  const pub = G => ({ id: G.id, n: G.n, ph: G.ph, deck: G.deck, news: G.news.map(x => G.ph === 'end' ? x : { k: x.k, c: x.c }), hush: ['dawn', 'talk', 'vote', 'dusk', 'hunter'].includes(G.ph) ? G.hush : '', hunt: G.ph === 'hunter' ? G.hunt[0] : '', votes: G.ph === 'vote' ? votes(G) : G.ph === 'dusk' ? G.tally : {}, skip: G.ph === 'talk' ? Object.keys(G.acts).length : 0, win: G.win,
    pl: G.pl.map(p => ({ c: p.c, n: p.n, a: p.a, b: p.bot ? 1 : 0, l: p.alive ? 1 : 0, r: p.shown || G.ph === 'end' ? p.role : '', v: p.v })) });
  function priv(G, c) {
    const p = who(G, c); if (!p) return null; const d = duty(G, c), pack = isWolf(p.role) || p.role === 'minion';
    return { id: G.id, v: p.v, ph: G.ph + G.n, role: p.role, mates: pack ? G.pl.filter(x => x !== p && isWolf(x.role)).map(x => x.c) : [], love: G.love.includes(c) ? G.love.find(x => x !== c) : '', info: p.info.slice(-12), duty: d, did: G.acts[c] || null, picks: isWolf(p.role) && G.ph === 'night' ? Object.fromEntries(wolves(G).filter(w => G.acts[w.c]).map(w => [w.c, G.acts[w.c].t])) : {} };
  }
  const won = (G, p) => G.win.startsWith('tanner:') ? G.win.slice(7) === p.c : p.r !== 'tanner' && ROLES[p.r]?.t === G.win;

  /* ---------- bots ---------- */
  function botAct(G, c) {
    const p = who(G, c), d = duty(G, c); if (!d || d.k === 'skip') return;
    const bad = isWolf(p.role) || p.role === 'minion', pal = x => bad && isWolf(who(G, x).role) || G.love.includes(c) && G.love.includes(x);
    let t = [], save = '';
    if (d.k === 'cupid') t = shuffle(d.o).slice(0, 2);
    else if (d.k === 'kill') { const mate = wolves(G).map(w => G.acts[w.c]?.t).find(x => x?.length); t = mate ? mate.slice(0, d.n) : shuffle(d.o).slice(0, d.n); }
    else if (d.k === 'see') t = [any(d.o.filter(x => !(p.know && x in p.know)).concat(d.o.slice(0, p.know && d.o.every(x => x in p.know) ? 1 : 0)))];
    else if (d.k === 'witch') { if (d.save.length && (d.save.includes(c) || rnd(2))) save = d.save.includes(c) ? c : any(d.save); else if (d.n && G.n > 2 && !rnd(4)) t = [any(d.o)]; }
    else if (d.k === 'vote') {
      const n = votes(G), s = x => (pal(x) ? -9 : 0) + (p.know?.[x] === true ? 9 : p.know?.[x] === false ? -5 : 0) + (G.sus[x] || 0) + Object.values(n).filter(v => v === x).length * 1.3 + rnd(100) / 60;
      const b = d.o.map(x => [x, s(x)]).sort((a, b) => b[1] - a[1])[0]; if (b && b[1] > 0) t = [b[0]];
    } else if (d.n) { const o = d.o.filter(x => !pal(x)); if (o.length) t = [any(o)]; }
    act(G, c, { k: d.k, t, save });
  }
  // One line for a bot to say by day; accusations sway the other bots.
  function botTalk(G, c) {
    const p = who(G, c), rest = alive(G).filter(x => x.c !== c); if (!rest.length) return '';
    const hit = p.know && rest.find(x => p.know[x.c]); if (hit) { G.sus[hit.c] = (G.sus[hit.c] || 0) + 4; return any([`ฉันส่องแล้ว ${hit.n} เป็นหมาป่า!`, `เชื่อฉันนะ ${hit.n} คือหมาป่า`]); }
    if (G.n > 1 && rnd(3)) { const o = rest.filter(x => !((isWolf(p.role) || p.role === 'minion') && isWolf(x.role))); if (o.length) { const x = any(o); G.sus[x.c] = (G.sus[x.c] || 0) + 1.2; return any([`${x.n} เงียบผิดปกตินะ`, `ฉันว่า ${x.n} น่าสงสัย`, `${x.n} ลองบอกหน่อยว่าเมื่อคืนทำอะไร`]); } }
    return any(['ฉันเป็นคนดีนะ เชื่อเถอะ', 'ใครมีข้อมูลบ้าง', 'อย่าเพิ่งรีบโหวตมั่วนะ', 'เมื่อคืนได้ยินเสียงหอนด้วย', 'ใจเย็น ๆ ค่อย ๆ คิดกัน']);
  }
  function hearsay(G, c, text) { if (!/หมาป่า|สงสัย|โหวต|เผา/.test(text) || /ไม่ใช่หมาป่า/.test(text)) return; for (const p of alive(G)) if (p.c !== c && p.n.length > 1 && text.includes(p.n)) G.sus[p.c] = (G.sus[p.c] || 0) + 1.5; }
  return { ROLES, MIN, MAX, suggest, points, fault, isWolf, create, duty, act, ready, next, quit, secs, pub, priv, won, botAct, botTalk, hearsay, who, alive, any, rnd };
})();
