// The top-up window: amount, the owner's QR, the slip. A real slip (its own QR says which transfer it is) gives the coupons at once. The slip then
// waits on this device until the owner's page has taken it into the Excel list.
const QR = 'pay-qr.png'; // the picture of the owner's PromptPay QR; while it is empty nothing can be sent
const TopUp = app => {
  const { $, el, store } = app, d = $('#dTop'), amt = $('#tpAmt'), go = $('#tpGo'), KEY = 'bc-pay'; let slip = '', ref = '', off = null, busy = false;
  const list = k => { try { const a = store('localStorage', k); return Array.isArray(a) ? a : []; } catch { return []; } }, all = () => list(KEY).filter(r => r && Pay.isId(r.id) && Pay.whole(r.baht, 1, Pay.MOST));
  const waiting = () => all().filter(r => r.slip), keep = a => { while (a.length > 40 && a.some(r => !r.slip)) a.splice(a.findIndex(r => !r.slip), 1); store('localStorage', KEY, a); };
  const wallet = () => { let w = store('localStorage', 'bc-wal'); if (!/^[0-9a-f]{12}$/.test(w || '')) store('localStorage', 'bc-wal', w = uid()); return w; };
  const baht = () => { const n = Number(amt.value); return Pay.whole(n, 1, Pay.MOST) ? n : 0; }, say = (t, good) => { const e = $('#tpNote'); e.textContent = t; e.className = good ? 'good' : ''; };
  function draw() {
    const n = baht(); $('#tpGet').textContent = n ? `ได้ ${(n * Pay.RATE).toLocaleString('en')} คูปอง` : `ใส่จำนวนเต็ม 1 ถึง ${Pay.MOST.toLocaleString('en')} บาท`; $('#tpQr').hidden = !QR; $('#tpOff').hidden = !!QR; $('#tpPick').hidden = !QR; go.disabled = busy || !QR || !n || !slip;
    $('#tpPic').hidden = !slip; if (slip) $('#tpPic').src = slip; $('#tpPick span').textContent = busy ? 'กำลังอ่านสลิป…' : slip ? 'เปลี่ยนรูปสลิป' : 'แนบสลิปโอนเงิน';
    const a = all().reverse().slice(0, 6); $('#tpMine').hidden = !a.length; $('#tpList').replaceChildren(...a.map(r => { const e = el('li', 'ok'), t = el('span'); t.append(el('b', '', `${r.baht} บาท`), el('small', '', new Date(r.at).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))); e.append(t, el('span', 'st', `ได้ ${(r.baht * Pay.RATE).toLocaleString('en')} คูปอง`)); return e; }));
  }
  const reader = () => window.jsQR ? Promise.resolve() : new Promise((ok, no) => { const s = el('script'); s.src = 'jsqr.js?v=20261230-18b'; s.onload = ok; s.onerror = no; document.head.append(s); });
  // Looks for the slip's QR in the whole picture, then in overlapping parts of it at full size.
  function find(im) {
    const c = el('canvas'), x = c.getContext('2d', { willReadFrequently: true }), W = im.width, H = im.height, look = (sx, sy, sw, sh, side) => { const k = Math.min(3, side / Math.max(sw, sh)); c.width = Math.max(1, sw * k); c.height = Math.max(1, sh * k); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height); const r = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height); return r ? Pay.slipRef(r.data) : ''; };
    for (const side of [1000, 1600, 700]) { const r = look(0, 0, W, H, side); if (r) return r; } const w = W * .6, h = Math.min(H, w * 1.1); for (let y = H - h; ; y -= h / 2) { y = Math.max(0, y); for (const sx of [W - w, 0, W * .2]) { const r = look(sx, y, w, h, 800); if (r) return r; } if (!y) return ''; }
  }
  function shrink(im) { const c = el('canvas'), x = c.getContext('2d'); for (const [side, q] of [[1100, .6], [950, .5], [800, .45], [640, .4]]) { const k = Math.min(1, side / Math.max(im.width, im.height)); c.width = Math.max(1, im.width * k); c.height = Math.max(1, im.height * k); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); const u = c.toDataURL('image/jpeg', q); if (u.length < 64000) return u; } throw Error('big'); }
  // While a slip waits: ask whether the owner's page has it, and send it if not.
  const ask = () => { const a = waiting(); if (a.length) Net.pub(Pay.IN, { t: 'ask', ids: a.slice(0, 20).map(r => r.id) }); };
  // For the Top spender board: how I look and what I am called now, for the owner alone to read.
  let told = ''; async function me(again) { if (!all().length) return; const o = { wal: wallet(), name: app.name(), c: app.look() }, s = JSON.stringify(o); if (s === told && !again) return; told = s; Net.pub(Pay.IN, { t: 'me', ...await Pay.lock(o) }); }
  function listen() { if (all().length && !off) off = Net.on(Pay.OUT, hear, null, ask); ask(); }
  setInterval(() => { if (off) { ask(); me(); } }, 20000);
  const sent = new Map();
  async function hear(m) {
    if (m.t === 'hi') return void setTimeout(() => { ask(); me(true); }, Math.random() * 1500); if (!Pay.isId(m.id)) return; const r = waiting().find(r => r.id === m.id); if (!r) return;
    if (m.t === 'new') { if (Date.now() - (sent.get(m.id) || 0) < 15000) return; sent.set(m.id, Date.now()); return Net.pub(Pay.IN, { t: 'req', id: m.id, ...await Pay.lock({ id: m.id, baht: r.baht, at: r.at, ref: r.ref, name: r.name, wal: wallet(), c: app.look(), slip: r.slip }) }); }
    if (m.t === 'st' && await Pay.verify(m.id, 'got', 0, m.s)) { const a = all(), q = a.find(r => r.id === m.id); if (q) { delete q.slip; keep(a); } ask(); }
  }
  amt.addEventListener('input', draw); $('#tpFile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f || busy) return; slip = ref = ''; say(''); busy = true; draw(); await new Promise(r => setTimeout(r, 60)); let im; try { im = await createImageBitmap(f); } catch { busy = false; draw(); return say('เปิดรูปนี้ไม่ได้ ลองใช้ไฟล์ JPG หรือ PNG'); }
    try { await reader(); const r = find(im); if (!r) say('อ่าน QR บนสลิปไม่ได้ ใช้รูปสลิปเต็มใบจากแอปธนาคารนะ'); else if (list('bc-ref').includes(r)) say('สลิปนี้ใช้รับคูปองไปแล้ว'); else { slip = shrink(im); ref = r; } } catch { say('อ่านสลิปไม่สำเร็จ ลองอีกครั้ง'); } busy = false; draw();
  });
  $('#tpForm').addEventListener('submit', e => {
    e.preventDefault(); const n = baht(); if (!QR || !n || !slip || busy) return; const refs = list('bc-ref'); if (refs.includes(ref)) return say('สลิปนี้ใช้รับคูปองไปแล้ว'); if (waiting().length > 29) return say('มีสลิปรอส่งถึงเจ้าของเว็บมากเกินไป ลองใหม่ภายหลัง');
    const a = all(), id = uid() + uid(); a.push({ id, baht: n, at: Date.now(), ref, name: app.name(), slip }); keep(a); store('localStorage', 'bc-ref', [...refs, ref].slice(-1000)); if (!all().some(r => r.id === id) || !list('bc-ref').includes(ref)) return say('เครื่องนี้เก็บข้อมูลไม่ได้ ลองออกจากโหมดส่วนตัวก่อน');
    slip = ref = ''; app.give(n * Pay.RATE); app.beep(660, 880, 1100, 1320); app.sparkle(120); say(`ได้ ${(n * Pay.RATE).toLocaleString('en')} คูปองแล้ว ขอบคุณนะ`, true); listen(); draw();
  });
  if (QR) $('#tpQr img').src = QR;
  document.addEventListener('click', e => { if (e.target.closest('.topup')) { say(''); draw(); d.showModal(); d.scrollTop = 0; } });
  return { start() { listen(); if (store('localStorage', 'bc-own')) { const s = el('script'); s.src = 'owner.js?v=20261230-18b'; document.head.append(s); } } }; // the owner's own device also takes in slips while playing
};
