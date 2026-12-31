// The activity of the closed server: everybody picks one number, once; the server (server/event.ts) draws at the time set, not this page. What it is about
// (names and pictures of the prizes) is in ev/1.bin, sealed with a key that only those who know the server's password have.
const EVENT = window.BEAR_EVENT || { FILE: 'ev/1.bin', ASK: 'https://pktfwwsorhzokvtnkakf.supabase.co/functions/v1/event' };
const Happen = ({ $, el, store, srv, beep, sparkle, name, free }) => {
  const KEY = 'bc-ev', bar = $('#evBar'), d = $('#dEv'), box = $('#evB'), two = n => String(n).padStart(2, '0'); let ev = null, pass = '', st = null, ahead = 0, pick = null, busy = false, note = '', next = 0, clock = 0;
  const own = () => { const s = store('localStorage', KEY); if (s && /^[0-9a-f]{64}$/.test(s.me)) return s; const n = { me: Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('') }; store('localStorage', KEY, n); return n; };
  const now = () => Date.now() + ahead, over = () => now() >= st.draws, shown = () => !!st && (now() < st.ends || !!st.mine?.prize && now() < st.ends + 14 * 864e5);
  async function open1() {
    const k = await srv.secret('ev-seal'); if (!k) return false; const u = new Uint8Array(await (await fetch(EVENT.FILE + '?v=' + document.querySelector('script[data-v]').dataset.v)).arrayBuffer());
    const key = await crypto.subtle.importKey('raw', Uint8Array.from(k.match(/../g), x => parseInt(x, 16)), 'AES-GCM', false, ['decrypt']); ev = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12)))); pass = await srv.secret('ev-pass'); return true;
  }
  async function ask(o) {
    const tok = store('localStorage', 'bc-ln')?.tok, r = await fetch(EVENT.ASK, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...o, ev: ev.id, pass, me: own().me, ...(tok && { tok }) }), signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw Error('event ' + r.status); const a = await r.json(); ahead = a.now - Date.now(); st = a; draw(); later(); return a;
  }
  // Looks again now and then, and just after the draw (not everybody in the same second).
  function later(ms) { clearTimeout(next); if (!shown()) return; const left = st.draws - now(); next = setTimeout(look, ms || Math.min(d.open ? 15e3 : 12e4, left > 0 ? left + 500 + Math.random() * 3000 : 6e5)); }
  async function look() { if (document.hidden && st && !st.drawn && now() < st.draws) return later(); try { await ask({ do: 'see' }); tell(); } catch (e) { console.warn('event', e.message); st ? later(2e4) : next = setTimeout(look, 2e4); } }
  // The result opens by itself once on every device, as soon as nothing else is going on.
  function tell() { if (!st?.won || !st.won.length || own().seen === ev.id) return; if (!free()) return void setTimeout(tell, 4000); store('localStorage', KEY, { ...own(), seen: ev.id }); note = ''; draw(); d.showModal(); beep(784, 988, 1175, 1568); sparkle(120); }
  const left = () => { let s = Math.max(0, Math.ceil((st.draws - now()) / 1000)); const D = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60; s %= 60; return s + m + h + D ? D ? `อีก ${D} วัน ${h} ชม. ${m} นาที` : `อีก ${h ? h + ' ชม. ' : ''}${m} นาที ${s} วินาที` : 'กำลังจับรางวัล…'; };
  const pic = (g, c) => { const i = el('img', c); i.src = g.pic; i.alt = g.n; return i; };
  function names(big) { const l = el('ol', 'evW'); l.append(...st.won.map(w => { const g = ev.gifts[w.prize - 1], e = el('li'), t = el('div'); t.append(el('small', '', 'รางวัลที่ ' + w.prize), el('b', '', w.name), el('span', '', `เลข ${two(w.num)}${big ? ' · ' + g.n : ''}`)); e.append(pic(g), t); return e; })); return l; }
  function draw() {
    bar.hidden = !shown(); if (!st) return; clearInterval(clock); if (shown()) clock = setInterval(tick, 1000); const won = !!st.won?.length; bar.className = won ? 'won' : '';
    if (won) bar.replaceChildren(el('b', 'evH', 'ประกาศผู้โชคดี'), names(false));
    else { const p = el('span', 'evP'), t = el('span', 'evT'); p.append(...ev.gifts.map(g => pic(g))); t.append(el('b', '', ev.name), el('small', '', st.mine ? st.mine.prize ? 'คุณได้รางวัล แตะเพื่อดูรหัสรับของ' : `เลขของคุณคือ ${two(st.mine.num)}` : over() ? 'ปิดรับเลขแล้ว' : 'ลงเลข 2 ตัว ฟรีคนละ 1 ครั้ง' + (st.need ? ' ต้องเชื่อม LINE' : '')), el('i', 'evC')); bar.replaceChildren(p, t); }
    $('#evT').textContent = won ? 'ประกาศผู้โชคดี' : ev.name; if (!d.open || !box.childElementCount || box.dataset.k !== JSON.stringify([st.taken, st.mine, st.won, over(), st.need])) body(); tick();
  }
  function tick() { const t = over() ? st.drawn ? st.won ? '' : 'กิจกรรมจบแล้ว' : 'กำลังจับรางวัล…' : left(); for (const e of document.querySelectorAll('.evC')) if (e.textContent !== t) e.textContent = t; if (!shown()) { bar.hidden = true; clearInterval(clock); } }
  function body() {
    const y = d.scrollTop, won = !!st.won?.length, m = st.mine; box.dataset.k = JSON.stringify([st.taken, m, st.won, over(), st.need]); box.replaceChildren(); if (pick !== null && st.taken.includes(pick)) pick = null;
    if (m?.prize) { const g = ev.gifts[m.prize - 1], e = el('div', 'evY'); e.append(el('b', '', `ยินดีด้วย! คุณได้รางวัลที่ ${m.prize}`), el('span', '', g.n), el('small', '', 'รหัสรับของ'), el('code', '', m.code), el('small', '', 'แคปหน้านี้ส่งให้เจ้าของเว็บเพื่อรับของ อย่าให้คนอื่นเห็นรหัส')); box.append(e); }
    if (won) { const f = el('div', 'evR'); f.append(names(true)); box.append(f); if (m && !m.prize) box.append(el('p', 'evS', `เลขของคุณคือ ${two(m.num)} ครั้งนี้ยังไม่ได้รางวัล ไว้ลุ้นกันใหม่นะ`)); return; }
    const gs = el('div', 'evG'); gs.append(...ev.gifts.map((g, i) => { const e = el('figure'), c = el('figcaption'); c.append(el('b', '', 'รางวัลที่ ' + (i + 1)), g.n); e.append(pic(g), c); return e; })); box.append(gs);
    const w = el('p', 'evD'); w.append('จับรางวัล ', el('b', '', ev.when), el('i', 'evC')); box.append(w);
    if (m) { const e = el('div', 'evM'); e.append(el('span', '', 'เลขของคุณ'), el('b', '', two(m.num)), el('small', '', `ลงชื่อ ${m.name} · มีคนลงแล้ว ${st.taken.length} คน`)); box.append(e); return; }
    if (over()) { box.append(el('p', 'evS', st.drawn ? 'ครั้งนี้ไม่มีใครลงเลข' : 'ปิดรับเลขแล้ว รอประกาศผลสักครู่')); return; }
    if (st.need) { // one LINE account, one number: the server refuses the others
      const e = el('div', 'evL'), b = el('button', 'go', 'เชื่อมกับ LINE'); b.type = 'button'; b.onclick = () => { d.close(); $('#bLine').click(); }; e.append(el('b', '', 'ต้องเชื่อม LINE ก่อนลงเลข'), el('p', '', '1 บัญชี LINE ลงได้ 1 เลข เชื่อมแล้วกลับมาที่นี่เพื่อเลือกเลข ข้อมูลเกมในเครื่องยังอยู่ครบ'), b, el('small', '', `มีคนลงแล้ว ${st.taken.length} คน`)); box.append(e); return;
    }
    box.append(el('p', 'evS', 'เลือกเลข 00 ถึง 99 ได้คนละ 1 ครั้ง เลขละ 1 คน ระบบจะสุ่มจากเลขที่มีคนลง')); const gr = el('div', 'evN'); gr.setAttribute('role', 'group'); gr.setAttribute('aria-label', 'เลือกเลข');
    for (let i = 0; i < 100; i++) { const b = el('button', '', two(i)); b.type = 'button'; b.disabled = st.taken.includes(i); if (b.disabled) b.title = 'มีคนลงแล้ว'; b.setAttribute('aria-pressed', pick === i); b.onclick = () => { pick = i; note = ''; for (const x of gr.children) x.setAttribute('aria-pressed', x === b); foot(); }; gr.append(b); }
    const f = el('div', 'evF'), go = el('button', 'go'), p = el('p'); go.type = 'button'; go.id = 'evGo'; p.setAttribute('role', 'status'); f.append(p, go); box.append(gr, f); go.onclick = send;
    function foot() { go.disabled = pick === null || busy; go.textContent = busy ? 'กำลังส่ง…' : pick === null ? 'เลือกเลขก่อน' : `ยืนยันเลข ${two(pick)}`; p.textContent = note || (pick === null ? '' : 'ยืนยันแล้วเปลี่ยนเลขไม่ได้'); p.className = note ? 'bad' : ''; } box.foot = foot; foot(); d.scrollTop = y;
  }
  async function send() {
    if (busy || pick === null) return; busy = true; note = ''; box.foot(); const n = pick;
    try { const a = await ask({ do: 'pick', num: n, name: name() }); busy = false; note = a.error === 'taken' ? `เลข ${two(n)} เพิ่งมีคนลงไป เลือกเลขอื่นนะ` : a.error === 'closed' ? 'ปิดรับเลขแล้ว' : a.error === 'line' ? 'ต้องเชื่อม LINE ก่อน' : ''; if (a.mine) { pick = null; beep(660, 880, 1175); sparkle(50); } body(); tick(); }
    catch { busy = false; note = 'ส่งไม่สำเร็จ ลองอีกครั้ง'; box.foot(); }
  }
  bar.addEventListener('click', () => { note = ''; body(); tick(); d.showModal(); look(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden && st && shown()) look(); });
  return { async start() { if (!srv.is(1)) return; try { if (await open1()) look(); } catch (e) { console.warn('event', e.message); } } };
};
