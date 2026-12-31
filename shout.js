// The megaphone: three announcements a day for everybody, more for 5 gems each (those keep until used), seen by all who are online. A new day starts at midnight in Thailand, by the web server's clock.
const Shout = ({ $, store, beep, cid, name, gems, pay, prize }) => {
  const T = 'shout', EACH = 3, COST = 5, MANY = 100, d = $('#dHorn'), inp = $('#hnText'), box = $('#shout'), line = [], count = new Map(); let ahead = 0, busy = false, day = '';
  const today = () => new Date(Date.now() + ahead + 7 * 36e5).toISOString().slice(0, 10);
  const used = () => { try { const s = store('localStorage', 'bc-horn') || {}; return s.d === today() && Number.isInteger(s.n) && s.n > 0 ? s.n : 0; } catch { return 0; } }, bought = () => { const s = store('localStorage', 'bc-horn'); return s && Number.isInteger(s.b) && s.b > 0 ? s.b : 0; }, left = () => Math.max(0, EACH - used()) + bought(), save = (n, b) => store('localStorage', 'bc-horn', { d: today(), n, b });
  function draw() { const n = left(); document.querySelectorAll('.horn').forEach(b => { b.querySelector('b').textContent = n; b.setAttribute('aria-label', `ประกาศทั่วเซิร์ฟ เหลือ ${n} อัน`); }); $('#hnLeft').textContent = n ? `เหลือโทรโข่งฟรี ${n - bought()} จาก ${EACH} อัน${bought() ? ` และที่ซื้อไว้ ${bought()} อัน` : ''}` : 'วันนี้ใช้โทรโข่งครบแล้ว ได้ใหม่ตอน 00.00 น.'; $('#hnGo').disabled = !n; const g = gems(); $('#hnGems').textContent = `มี ${g.toLocaleString('en')} เพชร`; $('#hnBuy').disabled = g < COST; }
  async function clock() { try { const t = Date.parse((await fetch('version.txt?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' })).headers.get('date')); if (t) ahead = t - Date.now(); } catch { /* offline: this device's clock */ } draw(); }
  const tidy = (s, n) => typeof s === 'string' ? s.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, n) : '';
  function next() {
    if (busy) return; const m = line.shift(); if (!m) return; busy = true; box.querySelector('b').textContent = m.n; box.querySelector('span').textContent = m.x; box.querySelector('i')?.remove(); box.classList.toggle('won', !!m.pic); if (m.pic) { const i = document.createElement('i'); i.append(m.pic); box.prepend(i); } box.hidden = false; try { box.hidePopover(); } catch { /* was not shown */ } try { box.showPopover(); } catch { /* older browser: an ordinary box */ }
    m.pic ? beep(784, 988, 1175, 1568) : beep(660, 880, 990); setTimeout(() => { try { box.hidePopover(); } catch { /* as above */ } box.hidden = true; busy = false; setTimeout(next, 400); }, 8000);
  }
  // Somebody drew one of the rarest: only what it was travels (k = which gacha, i = the numbers), the words are put together here.
  function won(m) {
    if (typeof m.f !== 'string' || !/^[0-9a-f]{12}$/.test(m.f) || !Array.isArray(m.i) || line.length > 11) return; const l = m.i.slice(0, 5).map(i => prize(m.k, i)); if (!l.length || !l.every(Boolean)) return; const k = 'w' + m.f + today(), c = count.get(k) || 0; if (c >= 40) return; count.set(k, c + 1);
    line.push({ n: tidy(m.n, 20) || 'ใครบางคน', x: l[0].say || `สุ่มได้ ${l.map(p => p.x).join(' และ ')} ระดับหายากที่สุด ยินดีด้วย!`, pic: l[0].pic }); next();
  }
  function hear(m) {
    if (m.t === 'won') return won(m);
    if (m.t !== 'sh' || typeof m.f !== 'string' || !/^[0-9a-f]{12}$/.test(m.f)) return; const x = tidy(m.x, 80), n = tidy(m.n, 20) || 'ใครบางคน', k = m.f + today(), c = count.get(k) || 0; if (!x || c >= MANY || line.length > 11) return;
    count.set(k, c + 1); if (count.size > 500) count.delete(count.keys().next().value); line.push({ n, x }); next();
  }
  $('#hnForm').addEventListener('submit', e => {
    e.preventDefault(); const x = tidy(inp.value, 80), n = $('#hnNote'); n.textContent = ''; if (!x) { n.textContent = 'พิมพ์ข้อความก่อนนะ'; return inp.focus(); } if (!Net.online()) return n.textContent = 'ยังไม่ได้เชื่อมต่อ ลองอีกครั้ง'; if (!left()) return draw();
    if (used() < EACH) save(used() + 1, bought()); else save(EACH, bought() - 1); const m = { t: 'sh', f: cid, n: name(), x }; Net.pub(T, m); hear(m); inp.value = ''; draw(); d.close();
  });
  $('#hnBuy').addEventListener('click', () => { if (!pay(COST)) return draw(); save(used(), bought() + 1); beep(660, 880); $('#hnNote').textContent = 'ซื้อโทรโข่งแล้ว 1 อัน'; draw(); });
  document.addEventListener('click', e => { if (!e.target.closest('.horn')) return; $('#hnNote').textContent = ''; draw(); document.querySelector('#dMenu').close(); d.showModal(); inp.focus(); });
  setInterval(() => { if (today() !== day) { day = today(); draw(); } }, 5000); document.addEventListener('visibilitychange', () => { if (!document.hidden) clock(); });
  return { say(m) { if (line.length < 12) { line.push(m); next(); } }, won(k, i) { const m = { t: 'won', f: cid, n: name(), k, i }; Net.pub(T, m); won(m); }, start() { Net.on(T, hear); day = today(); draw(); clock(); } };
};
