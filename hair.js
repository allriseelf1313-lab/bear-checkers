// The hair gacha: 45 hairstyles for her that only come out of here. Drawing the lots is in frames.js; this is the window.
// A common one is simply there. A rare one waits in its light until it is tapped.
function HairBox({ $, el, app }) {
  const H = Frames.HAIR, dlg = $('#dHair'), cv = $('#hbView'), stage = $('#hbStage'), say = $('#hbSay'), VER = '20261230-10', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let busy = false, shown = 61, running = false, wait = [], turn = 0, popAt = 0; const pause = ms => new Promise(ok => setTimeout(ok, calm ? Math.min(ms, 200) : ms));
  const thumb = n => { const e = el('i'), rows = Math.ceil(Outfit.count('f', 0) / 10); e.style.backgroundImage = `url(wear/th-hf.webp?v=${VER})`; e.style.backgroundSize = `1000% ${rows * 100}%`; e.style.backgroundPosition = `${(n - 1) % 10 / 9 * 100}% ${Math.floor((n - 1) / 10) / (rows - 1) * 100}%`; return e; };
  const word = n => { const t = H.of(n), e = el('span', 'ht h' + t, H.TIER[t]); return e; }, name = n => `ทรงผมแบบที่ ${n}`;

  // the girl on the stage
  function frame(now) {
    if (!dlg.open) { running = false; return; } requestAnimationFrame(frame); if (cv.hidden) return;
    const x = cv.getContext('2d'), t = now / 1000, k = Math.min(1, (now - popAt) / 420), s = cv.height / 640 * (1 - (1 - k) ** 3 * .5); if (!shown) return;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.translate(cv.width / 2, cv.height * .95); x.scale(s, s); app.model(x, shown, t);
  }
  function show(n, pop) { shown = n; cv.hidden = false; if (pop) popAt = performance.now(); Outfit.fetchSet('f', [n, 0, 0, 0, 0, 0]).catch(() => 0); }
  function purse() {
    const l = app.luck(); $('#hbTk b').textContent = l.tk; $('#hbGem b').textContent = l.gem.toLocaleString('en'); const no = busy || wait.length > 0; $('#hbOne').disabled = no || l.tk < 1; $('#hbTen').disabled = no || l.tk < 10;
  }
  function draw() {
    purse(); const own = app.luck().hair; $('#hbN').textContent = `ทรงผมของฉัน (${Object.keys(own).length}/${H.all.length})`; const fresh = new Set(wait);
    $('#hbAll').replaceChildren(...[2, 1, 0].flatMap(t => [word(t === 2 ? 61 : t ? 21 : 41), ...H.all.filter(n => H.of(n) === t).map(n => {
      const has = own[n] && !fresh.has(n), b = el('button', `hc h${t}${has ? '' : ' no'}`); b.type = 'button'; b.setAttribute('aria-label', `${name(n)} ${H.TIER[t]} ${has ? 'มีแล้ว' : 'ยังไม่มี'}`); b.append(thumb(n)); if (has && own[n] > 1) b.append(el('small', '', 'x' + own[n]));
      b.addEventListener('click', () => { if (busy || wait.length) return; look(n); }); return b;
    })]));
  }
  // n on the stage with its name, and a button to try it on when it is owned
  function look(n, note, pop) {
    stage.className = 'h' + H.of(n); $('#hbTen10').replaceChildren(); $('#hbOrb').hidden = true; show(n, pop); const out = [word(n), el('b', '', name(n))];
    if (app.luck().hair[n]) { const b = el('button', 'wear', 'ลองใส่'); b.type = 'button'; b.addEventListener('click', () => { dlg.close(); app.wear(n); }); out.push(b); } else out.push(el('small', '', 'ยังไม่มีทรงนี้')); if (note) out.push(el('small', '', note)); say.replaceChildren(...out);
  }
  const gain = g => g.isNew ? 'ทรงใหม่!' : `ได้ซ้ำ รับเพชร ${g.gem}`;
  function light(t) { if (t > 1) app.beep(523, 659, 784, 1047, 1319, 1568); else app.beep(523, 659, 784, 1047); }
  async function pull(n) {
    if (busy || wait.length) return; const got = app.pull(n); if (!got) return purse(); busy = true; const mine = ++turn; purse(); wait = got.filter(g => H.of(g.n)).map(g => g.n); purse();
    cv.hidden = true; $('#hbTen10').replaceChildren(); const orb = $('#hbOrb'); orb.hidden = false; orb.disabled = true; orb.className = ''; orb.setAttribute('aria-label', 'กำลังเปิด'); stage.className = 'shake'; say.replaceChildren(el('b', '', 'กำลังหมุน…')); stage.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); app.beep(330, 392, 440); await pause(1100); if (mine !== turn) return;
    if (n === 1) {
      const g = got[0], t = H.of(g.n); if (!t) { busy = false; look(g.n, gain(g)); app.beep(660, 784); return draw(); }
      stage.className = `lit h${t}`; orb.disabled = false; orb.setAttribute('aria-label', 'แตะเพื่อรับทรงผม'); say.replaceChildren(el('b', 'tap', 'มีแสงออกมา! แตะเพื่อรับ')); light(t); busy = false; orb.focus({ preventScroll: true });
      orb.onclick = () => { orb.onclick = null; wait = []; look(g.n, gain(g), true); stage.classList.add('won'); app.sparkle(t > 1 ? 300 : 150); app.beep(784, 1047, 1319, 1568); draw(); }; return;
    }
    orb.hidden = true; stage.className = 'ten'; const best = Math.max(...got.map(g => H.of(g.n))); if (best) light(best); else app.beep(660, 784);
    const left = new Set(got.filter(g => H.of(g.n))), tell = () => { const gem = got.reduce((s, g) => s + g.gem, 0); if (left.size) { const all = el('button', 'wear', 'รับทั้งหมด'); all.type = 'button'; all.addEventListener('click', () => { for (const g of [...left]) g.open(); }); say.replaceChildren(el('b', 'tap', `มีแสงออกมา ${left.size} ลูก! แตะเพื่อรับ`), ...(left.size > 1 ? [all] : [])); } else { wait = []; say.replaceChildren(el('b', '', `ได้ทรงใหม่ ${got.filter(g => g.isNew).length} แบบ`), el('small', '', `${gem ? `ได้ซ้ำ รับเพชร ${gem} · ` : ''}แตะทรงผมเพื่อดูใกล้ ๆ`)); draw(); } };
    $('#hbTen10').replaceChildren(...got.map((g, i) => {
      const t = H.of(g.n), b = el('button', `hc h${t}${t ? ' orb' : ''}`); b.type = 'button'; b.style.animationDelay = calm ? '0s' : i * .07 + 's';
      const open = () => { b.classList.remove('orb'); b.replaceChildren(thumb(g.n)); if (g.isNew) b.append(el('small', '', 'ใหม่')); b.setAttribute('aria-label', `${name(g.n)} ${H.TIER[t]}`); };
      g.open = () => { left.delete(g); open(); b.classList.add('got'); app.sparkle(t > 1 ? 220 : 90); app.beep(784, 1047, 1319); tell(); };
      if (t) { b.setAttribute('aria-label', 'แสงจากทรงผมหายาก แตะเพื่อรับ'); b.append(el('span', 'ball')); } else open();
      b.addEventListener('click', () => { if (left.has(g)) g.open(); else if (!left.size) look(g.n, gain(g)); }); return b;
    }));
    busy = false; tell(); draw();
  }
  $('#hbOne').addEventListener('click', () => pull(1)); $('#hbTen').addEventListener('click', () => pull(10));
  $('#hbTk').addEventListener('click', () => { if (!busy) { app.toast(app.swap() ? `แลกเพชร ${Frames.PRICE} เป็นตั๋ว 1 ใบแล้ว` : `ใช้เพชร ${Frames.PRICE} แลกตั๋วได้ 1 ใบ ตอนนี้เพชรยังไม่พอ`); purse(); } });
  // Closing before tapping loses nothing: what was drawn is already kept.
  dlg.addEventListener('close', () => { turn++; busy = false; if (wait.length) { wait = []; app.toast('เก็บทรงผมที่สุ่มได้ไว้ให้แล้ว'); } app.closed(); });
  $('#hbOdds').replaceChildren(...[2, 1, 0].map(t => { const e = el('li'); e.append(word(t === 2 ? 61 : t ? 21 : 41), el('span', '', `${H.all.filter(n => H.of(n) === t).length} แบบ${t ? ' มีแสง แตะเพื่อรับ' : ''}`), el('b', '', H.ODDS[t] + '%')); return e; }));
  return async () => { app.luck(); wait = []; busy = false; dlg.showModal(); dlg.scrollTop = 0; look(61 + Math.floor(Math.random() * 5)); draw(); try { await app.ready(); } catch { return app.toast('โหลดตัวละครไม่สำเร็จ ลองอีกครั้ง'); } if (!running) { running = true; requestAnimationFrame(frame); } };
}
