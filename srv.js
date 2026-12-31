// Two servers: the same game, but people, rooms, the hot spring and the announcements of one are never seen in the other. Top-ups and the
// Top spender board are common to both. The first is open to all and lives where the game always was. The second needs a password: the address
// of its messages and the key they are sealed with come from it, so without the password there is nothing to read. Only a digest (chk) is kept here.
const Srv = app => {
  const { $, store } = app, d = $('#dSrv'), KEY = 'bc-s2', enc = new TextEncoder();
  const LIST = [{ n: 'หลุมหลบภัยวัยรุ่นสยาม' }, { n: 'หลุมหลบภัยวัยรุ่นทองหล่อ', chk: '7449d942524efb6c2d9e92241a4ad025d22202c30f75e53f2f1cf593905f8ca8', ...window.BEAR_SRV }];
  const hex = u => Array.from(new Uint8Array(u), b => b.toString(16).padStart(2, '0')).join(''), fits = async h => typeof h === 'string' && /^[0-9a-f]{128}$/.test(h) && hex(await crypto.subtle.digest('SHA-256', un(h))) === LIST[1].chk, un = h => Uint8Array.from(h.match(/../g), x => parseInt(x, 16));
  const derive = async pw => hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('mhakhos-bear/srv/2'), iterations: 400000 }, await crypto.subtle.importKey('raw', enc.encode('bear-srv:' + pw), 'PBKDF2', false, ['deriveBits']), 512));
  let cur = [0, 1].includes(store('sessionStorage', 'bc-srv')) ? store('sessionStorage', 'bc-srv') : null, set = false, done = null, busy = false;
  // Points the network at the chosen server, once, before it starts.
  async function ready() {
    if (set) return true; if (cur === 1) { const h = store('localStorage', KEY); if (!await fits(h)) { cur = null; store('sessionStorage', 'bc-srv', null); return false; } const u = un(h); Net.realm(`s/${h.slice(0, 32)}/`, await crypto.subtle.importKey('raw', u.slice(32), 'AES-GCM', false, ['encrypt', 'decrypt'])); }
    set = true; Frames.rates(cur === 1 ? 1 : 0); app.entered(); draw(); return true;
  }
  /* how many are in each: whoever opens the list asks (q), and one of those inside answers with the number they see (n), nothing else */
  const T = 'count', seen = [null, null], told = [0, 0]; let here = null, rank = 0, off = null, poll = 0, since = 0;
  const ask1 = () => { Net.pub(T, { t: 'q' }); }, count = i => set && cur === i && here !== null ? here : seen[i] ?? (Date.now() - since > 3500 && Net.online() ? 0 : null);
  function hear(m) {
    if (m.t === 'n' && [0, 1].includes(m.s) && Number.isInteger(m.c) && m.c >= 0 && m.c < 10000) { told[m.s] = Date.now(); seen[m.s] = m.c; return draw(); }
    if (m.t === 'q' && set && here !== null) { const t = Date.now(); setTimeout(() => { if (told[cur || 0] < t) { told[cur || 0] = Date.now(); Net.pub(T, { t: 'n', s: cur || 0, c: here }); } }, 60 + Math.min(rank, 8) * 300); } // the first in line answers, the next only if nobody did
  }
  const listen = () => { off ||= Net.on(T, hear, null, () => { if (d.open) { since = Date.now(); ask1(); } }); };
  function watch() { Net.start(); listen(); since = Date.now(); seen.fill(null); ask1(); clearInterval(poll); poll = setInterval(() => { if (!d.open) return clearInterval(poll); for (const i of [0, 1]) if (Date.now() - told[i] > 12000 && Date.now() - since > 3500 && Net.online()) seen[i] = 0; draw(); if (!document.hidden) ask1(); }, 4000); }
  const tail = i => { const n = count(i); return n === null ? ' (…)' : ` (${n.toLocaleString('en')} คน)`; };
  function draw() {
    $('#srvNow b').textContent = LIST[cur || 0].n; $('#srvNow i').textContent = here === null ? '' : `(${here} คน)`; $('#srvNow').classList.toggle('vip', cur === 1); LIST.forEach((s, i) => { const b = $('#srv' + i); b.querySelector('b').replaceChildren(s.n, Object.assign(document.createElement('i'), { textContent: tail(i) })); b.classList.toggle('now', set && cur === i); b.setAttribute('aria-current', set && cur === i); });
  }
  const ask = v => { $('#srvPw').hidden = !v; $('#srv1').setAttribute('aria-expanded', v); if (v) { $('#srvErr').textContent = ''; $('#srvIn').value = ''; $('#srvIn').focus(); } };
  const end = v => { const f = done; done = null; if (d.open) d.close(); if (f) f(v); };
  async function choose(i) {
    if (busy) return; if (set && cur === i) return end(true); if (i === 1 && !await fits(store('localStorage', KEY))) return ask(true);
    const moved = set; cur = i; store('sessionStorage', 'bc-srv', i); if (moved) { store('sessionStorage', 'bc-go', 1); return location.reload(); } // every line of the old server is closed by starting afresh
    end(await ready());
  }
  function open(locked) { watch(); draw(); ask(false); if (!d.open) d.showModal(); if (locked) ask(true); return new Promise(ok => { done?.(false); done = ok; }); }
  $('#srv0').addEventListener('click', () => choose(0)); $('#srv1').addEventListener('click', () => choose(1)); d.addEventListener('close', () => end(false)); $('#srvNow').addEventListener('click', () => open());
  $('#srvPw').addEventListener('submit', async e => {
    e.preventDefault(); const v = $('#srvIn').value.trim(); if (busy || !v) return; busy = true; $('#srvPw .go').disabled = true; $('#srvErr').textContent = 'กำลังตรวจรหัสผ่าน…';
    const h = await derive(v).catch(() => ''), ok = h && await fits(h); busy = false; $('#srvPw .go').disabled = false; if (!d.open) return; if (!ok) { $('#srvErr').textContent = 'รหัสผ่านไม่ถูกต้อง'; return $('#srvIn').select(); } store('localStorage', KEY, h); if (!store('localStorage', KEY)) { $('#srvErr').textContent = 'เครื่องนี้เก็บข้อมูลไม่ได้ ลองออกจากโหมดส่วนตัวก่อน'; return; } choose(1);
  });
  return {
    ready, listen, people(n, before) { here = n; rank = before; draw(); }, tag: () => cur === 1 ? '2-' : '', is: i => (cur || 0) === i,
    // A key for one use, made from the key of the closed server; nothing for those who are not in it.
    secret: async use => { const h = set && cur === 1 && store('localStorage', KEY); return h ? hex(await crypto.subtle.digest('SHA-256', enc.encode(use + ':' + h))) : ''; },
    // want: the server a link leads to. Answers whether somebody is in.
    async enter(want) { if (want !== null && !(set && cur === want)) { if (want === 1 && !await fits(store('localStorage', KEY))) return open(true); await choose(want); return set && cur === want; } return cur !== null && await ready() || open(); }
  };
};
