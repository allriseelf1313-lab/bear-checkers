// The hair and wing gacha: 45 hairstyles and 10 gowns for her and 46 pairs of wings for everybody that only come out of here. Drawing the lots is in frames.js; this is the window.
// A common one is simply there. A rare one waits in its light until it is tapped.
function HairBox({ $, el, app }) {
  const H = Frames.HAIR, dlg = $('#dHair'), cv = $('#hbView'), stage = $('#hbStage'), say = $('#hbSay'), VER = '20261230-23', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let busy = false, shown = 61, running = false, wait = [], turn = 0, popAt = 0; const pause = ms => new Promise(ok => setTimeout(ok, calm ? Math.min(ms, 200) : ms));
  const thumb = id => { const slot = H.gown(id) ? 7 : H.wing(id) ? 6 : 0, n = id - (slot === 7 ? H.GOWN : slot ? H.WING : 0), e = el('i'), rows = Math.ceil(Outfit.count('f', slot) / 10); e.style.backgroundImage = `url(wear/th-${Outfit.file('f', slot)}.webp?v=${VER})`; e.style.backgroundSize = `1000% ${rows * 100}%`; e.style.backgroundPosition = `${(n - 1) % 10 / 9 * 100}% ${Math.floor((n - 1) / 10) / Math.max(1, rows - 1) * 100}%`; return e; };
  const word = n => { const t = H.of(n), e = el('span', 'ht h' + t, H.TIER[t]); return e; }, name = n => H.gown(n) ? `ชุดราตรีแบบที่ ${n - H.GOWN}` : H.wing(n) ? `ปีกแบบที่ ${n - H.WING}` : `ทรงผมแบบที่ ${n}`, one = t => H.all.find(n => H.of(n) === t);

  // the girl on the stage
  function frame(now) {
    if (!dlg.open) { running = false; return; } requestAnimationFrame(frame); if (cv.hidden) return;
    const x = cv.getContext('2d'), t = now / 1000, k = Math.min(1, (now - popAt) / 420), s = cv.height / 690 * (1 - (1 - k) ** 3 * .5); if (!shown) return;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.translate(cv.width / 2, cv.height * .95); x.scale(s, s); app.model(x, shown, t);
  }
  function show(n, pop) { shown = n; cv.hidden = false; if (pop) popAt = performance.now(); Outfit.fetchSet('f', H.gown(n) ? [0, 0, 0, 0, 0, 0, 0, n - H.GOWN] : H.wing(n) ? [0, 0, 0, 0, 0, 0, n - H.WING] : [n, 0, 0, 0, 0, 0]).catch(() => 0); }
  function purse() {
    const l = app.luck(); $('#hbTk b').textContent = l.tk; $('#hbGem b').textContent = l.gem.toLocaleString('en'); const no = busy || wait.length > 0; $('#hbOne').disabled = no || l.tk < 1; $('#hbTen').disabled = no || l.tk < 10;
  }
  function draw() {
    purse(); const { hair: own, hg } = app.luck(), left = H.SURE - hg; $('#hbSure b').textContent = left > 1 ? `อีก ${left} ครั้ง ได้ทองแน่นอน 1 ชิ้น` : 'ครั้งต่อไปได้ทองแน่นอน 1 ชิ้น!'; $('#hbSure small').textContent = `${hg}/${H.SURE}`; $('#hbSure i').style.width = hg / H.SURE * 100 + '%'; $('#hbN').textContent = `ของฉัน (${Object.keys(own).length}/${H.all.length})`; const fresh = new Set(wait);
    $('#hbAll').replaceChildren(...H.ORDER.flatMap(t => [word(one(t)), ...H.all.filter(n => H.of(n) === t).map(n => {
      const has = own[n] && !fresh.has(n), b = el('button', `hc h${t}${has ? '' : ' no'}`); b.type = 'button'; b.setAttribute('aria-label', `${name(n)} ${H.TIER[t]} ${has ? 'มีแล้ว' : 'ยังไม่มี'}`); b.append(thumb(n)); if (has && own[n] > 1) b.append(el('small', '', 'x' + own[n]));
      b.addEventListener('click', () => { if (busy || wait.length) return; look(n); }); return b;
    })]));
  }
  // n on the stage with its name, and a button to try it on when it is owned
  function look(n, note, pop) {
    stage.className = 'h' + H.of(n); $('#hbTen10').replaceChildren(); $('#hbOrb').hidden = true; show(n, pop); const out = [word(n), el('b', '', name(n))];
    if (app.luck().hair[n]) { const b = el('button', 'wear', 'ลองใส่'); b.type = 'button'; b.addEventListener('click', () => { dlg.close(); app.wear(n); }); out.push(b); } else out.push(el('small', '', 'ยังไม่มีแบบนี้')); if (note) out.push(el('small', '', note)); say.replaceChildren(...out);
  }
  const gain = g => g.isNew ? 'ของใหม่!' : `ได้ซ้ำ รับเพชร ${g.gem}`;
  function light(t) { if (t > 1) app.beep(523, 659, 784, 1047, 1319, 1568); else app.beep(523, 659, 784, 1047); }
  async function pull(n) {
    if (busy || wait.length) return; const got = app.pull(n); if (!got) return purse(); busy = true; const mine = ++turn; purse(); wait = got.filter(g => H.lit(H.of(g.n))).map(g => g.n); purse();
    cv.hidden = true; $('#hbTen10').replaceChildren(); const orb = $('#hbOrb'); orb.hidden = false; orb.disabled = true; orb.className = ''; orb.setAttribute('aria-label', 'กำลังเปิด'); stage.className = 'shake'; say.replaceChildren(el('b', '', 'กำลังหมุน…')); stage.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); app.beep(330, 392, 440); await pause(1100); if (mine !== turn) return;
    if (n === 1) {
      const g = got[0], t = H.of(g.n); if (!H.lit(t)) { busy = false; look(g.n, gain(g)); app.beep(660, 784); return draw(); }
      stage.className = `lit h${t}`; orb.disabled = false; orb.setAttribute('aria-label', 'แตะเพื่อรับ'); say.replaceChildren(el('b', 'tap', 'มีแสงออกมา! แตะเพื่อรับ')); light(t); busy = false; orb.focus({ preventScroll: true });
      orb.onclick = () => { orb.onclick = null; wait = []; look(g.n, gain(g), true); stage.classList.add('won'); app.sparkle(t > 1 ? 300 : 150); app.beep(784, 1047, 1319, 1568); draw(); }; return;
    }
    orb.hidden = true; stage.className = 'ten'; const best = Math.max(...got.map(g => H.lit(H.of(g.n)) ? H.of(g.n) : 0)); if (best) light(best); else app.beep(660, 784);
    const left = new Set(got.filter(g => H.lit(H.of(g.n)))), tell = () => { const gem = got.reduce((s, g) => s + g.gem, 0); if (left.size) { const all = el('button', 'wear', 'รับทั้งหมด'); all.type = 'button'; all.addEventListener('click', () => { for (const g of [...left]) g.open(); }); say.replaceChildren(el('b', 'tap', `มีแสงออกมา ${left.size} ลูก! แตะเพื่อรับ`), ...(left.size > 1 ? [all] : [])); } else { wait = []; say.replaceChildren(el('b', '', `ได้ของใหม่ ${got.filter(g => g.isNew).length} แบบ`), el('small', '', `${gem ? `ได้ซ้ำ รับเพชร ${gem} · ` : ''}แตะแต่ละชิ้นเพื่อดูใกล้ ๆ`)); draw(); } };
    $('#hbTen10').replaceChildren(...got.map((g, i) => {
      const t = H.of(g.n), b = el('button', `hc h${t}${H.lit(t) ? ' orb' : ''}`); b.type = 'button'; b.style.animationDelay = calm ? '0s' : i * .07 + 's';
      const open = () => { b.classList.remove('orb'); b.replaceChildren(thumb(g.n)); if (g.isNew) b.append(el('small', '', 'ใหม่')); b.setAttribute('aria-label', `${name(g.n)} ${H.TIER[t]}`); };
      g.open = () => { left.delete(g); open(); b.classList.add('got'); app.sparkle(t > 1 ? 220 : 90); app.beep(784, 1047, 1319); tell(); };
      if (H.lit(t)) { b.setAttribute('aria-label', 'แสงจากของหายาก แตะเพื่อรับ'); b.append(el('span', 'ball')); } else open();
      b.addEventListener('click', () => { if (left.has(g)) g.open(); else if (!left.size) look(g.n, gain(g)); }); return b;
    }));
    busy = false; tell(); draw();
  }
  $('#hbOne').addEventListener('click', () => pull(1)); $('#hbTen').addEventListener('click', () => pull(10));
  $('#hbTk').addEventListener('click', () => { if (!busy) { app.toast(app.swap() ? `แลกเพชร ${Frames.PRICE} เป็นตั๋ว 1 ใบแล้ว` : `ใช้เพชร ${Frames.PRICE} แลกตั๋วได้ 1 ใบ ตอนนี้เพชรยังไม่พอ`); purse(); } });
  // Closing before tapping loses nothing: what was drawn is already kept.
  dlg.addEventListener('close', () => { turn++; busy = false; if (wait.length) { wait = []; app.toast('เก็บของที่สุ่มได้ไว้ให้แล้ว'); } app.closed(); });
  $('#hbOdds').replaceChildren(...H.ORDER.map(t => { const e = el('li'), has = H.all.filter(n => H.of(n) === t), w = has.filter(H.wing).length, d = has.filter(H.gown).length, h = has.length - w - d; e.append(word(one(t)), el('span', '', [h && `ผม ${h}`, d && `ชุด ${d}`, w && `ปีก ${w}`].filter(Boolean).join(' · ') + ' แบบ' + (H.lit(t) ? ' มีแสง' : '')), el('b', '', H.ODDS[t] + '%')); return e; }));
  const open = async () => { app.luck(); wait = []; busy = false; dlg.showModal(); dlg.scrollTop = 0; look(201 + Math.floor(Math.random() * 10)); draw(); try { await app.ready(); } catch { return app.toast('โหลดตัวละครไม่สำเร็จ ลองอีกครั้ง'); } if (!running) { running = true; requestAnimationFrame(frame); } };
  open.draw = () => { if (dlg.open) draw(); }; return open;
}
