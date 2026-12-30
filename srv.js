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
    set = true; draw(); return true;
  }
  function draw() {
    $('#srvNow b').textContent = LIST[cur || 0].n; $('#srvNow').classList.toggle('vip', cur === 1); LIST.forEach((s, i) => { const b = $('#srv' + i); b.querySelector('b').textContent = s.n; b.classList.toggle('now', set && cur === i); b.setAttribute('aria-current', set && cur === i); });
  }
  const ask = v => { $('#srvPw').hidden = !v; $('#srv1').setAttribute('aria-expanded', v); if (v) { $('#srvErr').textContent = ''; $('#srvIn').value = ''; $('#srvIn').focus(); } };
  const end = v => { const f = done; done = null; if (d.open) d.close(); if (f) f(v); };
  async function choose(i) {
    if (busy) return; if (set && cur === i) return end(true); if (i === 1 && !await fits(store('localStorage', KEY))) return ask(true);
    const moved = set; cur = i; store('sessionStorage', 'bc-srv', i); if (moved) { store('sessionStorage', 'bc-go', 1); return location.reload(); } // every line of the old server is closed by starting afresh
    end(await ready());
  }
  function open(locked) { draw(); ask(false); if (!d.open) d.showModal(); if (locked) ask(true); return new Promise(ok => { done?.(false); done = ok; }); }
  $('#srv0').addEventListener('click', () => choose(0)); $('#srv1').addEventListener('click', () => choose(1)); d.addEventListener('close', () => end(false)); $('#srvNow').addEventListener('click', () => open());
  $('#srvPw').addEventListener('submit', async e => {
    e.preventDefault(); const v = $('#srvIn').value.trim(); if (busy || !v) return; busy = true; $('#srvPw .go').disabled = true; $('#srvErr').textContent = 'กำลังตรวจรหัสผ่าน…';
    const h = await derive(v).catch(() => ''), ok = h && await fits(h); busy = false; $('#srvPw .go').disabled = false; if (!d.open) return; if (!ok) { $('#srvErr').textContent = 'รหัสผ่านไม่ถูกต้อง'; return $('#srvIn').select(); } store('localStorage', KEY, h); if (!store('localStorage', KEY)) { $('#srvErr').textContent = 'เครื่องนี้เก็บข้อมูลไม่ได้ ลองออกจากโหมดส่วนตัวก่อน'; return; } choose(1);
  });
  return {
    ready, tag: () => cur === 1 ? '2-' : '', is: i => (cur || 0) === i,
    // want: the server a link leads to. Answers whether somebody is in.
    async enter(want) { if (want !== null && !(set && cur === want)) { if (want === 1 && !await fits(store('localStorage', KEY))) return open(true); await choose(want); return set && cur === want; } return cur !== null && await ready() || open(); }
  };
};
