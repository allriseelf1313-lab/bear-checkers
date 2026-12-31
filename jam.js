// Music everyone in the hot spring hears together: a shared line of YouTube links.
// There is no server, so each browser keeps the line itself. Songs are only ever added or marked finished, which
// makes every copy agree again whatever order the messages arrive in.
const JamLine = (() => {
  const VID = /^[\w-]{11}$/, KEY = /^[0-9a-f]{12}-[0-9a-z]{1,8}$/, MAX = 40, MINE = 5;
  // The video a link points to, or '' if it is not a link to one video.
  function video(s) {
    s = String(s).trim(); if (/^[\w-]+(\.[\w-]+)+\//.test(s)) s = 'https://' + s; let u; try { u = new URL((/https?:\/\/\S+/.exec(s) || [s])[0]); } catch { return ''; }
    const h = u.hostname.replace(/^(www|m|music)\./, ''), p = u.pathname.split('/').filter(Boolean);
    const v = h === 'youtu.be' ? p[0] : h === 'youtube.com' || h === 'youtube-nocookie.com' ? ['shorts', 'embed', 'live', 'v'].includes(p[0]) ? p[1] : u.searchParams.get('v') : ''; return VID.test(v || '') ? v : '';
  }
  function create(clock = Date.now) {
    const items = new Map(), done = new Set(); let cur = null, t0 = 0, sure = false;
    const list = () => [...items.values()].sort((a, b) => a.s - b.s || (a.k < b.k ? -1 : 1));
    const settle = known => { const c = list()[0] || null; if (c?.k === cur?.k) return false; cur = c; t0 = clock(); sure = known; return true; };
    const put = i => { if (!i || typeof i !== 'object' || !KEY.test(i.k) || !VID.test(i.v) || !Number.isInteger(i.s) || i.s < 0 || i.s > 1e9 || done.has(i.k) || items.has(i.k) || items.size >= MAX) return false; items.set(i.k, { k: i.k, s: i.s, v: i.v, n: typeof i.n === 'string' ? i.n.slice(0, 20) : '', f: i.k.slice(0, 12) }); return true; };
    const end = k => { if (!KEY.test(k) || done.has(k)) return false; done.add(k); if (done.size > 300) done.delete(done.values().next().value); return items.delete(k); };
    return {
      list, cur: () => cur, pos: () => cur ? Math.max(0, (clock() - t0) / 1000) : 0,
      add(f, n, v) {
        const all = list(); if (all.some(i => i.v === v)) return 'same'; if (all.filter(i => i.f === f).length >= MINE) return 'mine'; if (all.length >= MAX) return 'full';
        put({ k: f + '-' + Math.floor(Math.random() * 2e12).toString(36), s: all.length ? all[all.length - 1].s + 1 : 0, v, n }); settle(true); return '';
      },
      finish(k) { const had = end(k); if (had) settle(true); return had; },
      pack: () => ({ q: list().map(({ k, s, v, n }) => ({ k, s, v, n })), d: [...done].slice(-20), c: cur?.k || '', p: Math.round(cur ? (clock() - t0) / 100 : 0) / 10 }),
      merge(m) {
        let ch = false; if (Array.isArray(m.d)) for (const k of m.d.slice(0, 40)) if (typeof k === 'string') ch = end(k) || ch; if (Array.isArray(m.q)) for (const i of m.q.slice(0, MAX)) ch = put(i) || ch;
        const moved = settle(false);
        if (cur && m.c === cur.k && Number.isFinite(m.p) && m.p >= 0 && m.p < 86400) { const at = clock() - m.p * 1000; if (!sure) { t0 = at; sure = true; } else if (at < t0 && t0 - at < 10000) t0 = at; }
        return ch || moved;
      },
      clear() { items.clear(); done.clear(); cur = null; sure = false; }
    };
  }
  return { video, create, MINE };
})();

const Jam = app => {
  const { $, el } = app, line = JamLine.create(), box = $('#jam'), titles = new Map(), votes = new Set();
  const v0 = app.store('localStorage', 'bc-vol'); let vol = Number.isInteger(v0) && v0 >= 0 && v0 <= 100 ? v0 : 60, fold = app.store('localStorage', 'bc-fold') === 1, gone = false, win = false; // win: the player opened the window by hand
  let on = false, listen = app.store('localStorage', 'bc-jam') !== 0, api = null, player = null, ready = false, playing = '', shown = '', snapAt = 0, snapT = 0, seekAt = 0, waitT = 0, errT = 0;
  const mine = i => i.f === app.cid, send = o => { app.send(o); if (o.t === 'm') snapAt = Date.now(); }, share = () => { clearTimeout(snapT); send({ t: 'm', ...line.pack() }); };
  const need = () => Math.floor(app.people() / 2) + 1, thumb = v => `https://i.ytimg.com/vi/${v}/mqdefault.jpg`, name = i => titles.get(i.v) || 'เพลงจาก YouTube';
  const say = s => { const e = $('#jamHint'); e.textContent = s; e.hidden = !s; };

  /* the player */
  function loud() { if (!ready) return; player.setVolume(vol); vol ? player.unMute() : player.mute(); }
  function load() {
    return api ||= new Promise((ok, no) => {
      if (window.YT?.Player) return ok(); const s = document.createElement('script'), was = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { was?.(); ok(); };
      s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { s.remove(); api = null; no(); }; document.head.append(s);
    });
  }
  async function play() {
    const c = line.cur(); if (!on || !listen || !c) { if (ready && playing) player.stopVideo(); playing = ''; return; }
    if (playing === c.k) return; clearTimeout(errT); say('');
    if (!player) {
      playing = c.k; try { await load(); } catch { playing = ''; return say('ต่อ YouTube ไม่ได้ ลองปิดแล้วเปิดเพลงใหม่'); }
      if (player || !on || !listen || !line.cur()) { playing = ''; return player ? play() : undefined; }
      const v = line.cur(); playing = v.k; $('#jamView').replaceChildren(el('div'));
      player = new YT.Player($('#jamView').firstChild, { width: '100%', height: '100%', videoId: v.v, playerVars: { autoplay: 1, playsinline: 1, rel: 0, start: Math.floor(line.pos()), origin: location.origin }, events: { onReady: () => { ready = true; loud(); const n = line.cur(); if (!on || !listen || !n) { player.stopVideo(); playing = ''; } else if (n.k !== playing) { playing = ''; play(); } else player.playVideo(); nudge(); }, onStateChange: state, onError: failed } });
    } else if (ready) { playing = c.k; player.loadVideoById({ videoId: c.v, startSeconds: Math.floor(line.pos()) }); nudge(); }
  }
  // Browsers may refuse to start sound on their own; then one tap on the video does it.
  function nudge() { clearTimeout(waitT); waitT = setTimeout(() => { if (listen && playing && ready && ![1, 3].includes(player.getPlayerState())) { gone = false; fold = false; draw(); say('แตะ ▶ ในวิดีโอเพื่อเริ่มฟัง'); } }, 4000); }
  function state(e) {
    const c = line.cur(); if (!c || playing !== c.k) return; const d = player.getVideoData?.() || {}; if (d.video_id && d.video_id !== c.v) return; // a late word about the song before
    if (e.data === 0) return over(c.k);
    if (e.data !== 1) return; say(''); if (d.title && titles.get(c.v) !== d.title) { titles.set(c.v, d.title); draw(); }
    const len = player.getDuration(), at = line.pos(); if (!len || d.isLive) return; if (at > len + 1) return over(c.k);
    if (Math.abs(player.getCurrentTime() - at) > 5 && Date.now() - seekAt > 8000) { seekAt = Date.now(); player.seekTo(at, true); }
  }
  function failed() {
    const c = line.cur(); if (!c || playing !== c.k) return; say('คลิปนี้เล่นนอก YouTube ไม่ได้ กำลังข้าม');
    errT = setTimeout(() => { if (line.cur()?.k !== c.k) return; if (mine(c)) { app.toast('คลิปนี้เล่นนอก YouTube ไม่ได้ เลยข้ามไปเพลงถัดไป'); over(c.k); } else if (!votes.has(app.cid)) skip(); }, 2500);
  }

  // YouTube's own card for a link: the title, or a refusal if the clip is gone or may not be played on other sites.
  const asked = new Set();
  async function lookUp(v) {
    asked.add(v); try {
      const a = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + v), { signal: AbortSignal.timeout(5000) });
      if ([400, 401, 403, 404].includes(a.status)) return false; const t = app.text((await a.json()).title, 120); if (t) { titles.set(v, t); draw(); }
    } catch {} return true; // no answer is no reason to refuse
  }

  /* the line */
  function over(k) { if (line.finish(k)) { send({ t: 'mn', k }); changed(); } }
  function skip() { const c = line.cur(); if (!c) return; if (mine(c)) return over(c.k); votes.add(app.cid); send({ t: 'mv', k: c.k }); count(); }
  function count() { const c = line.cur(); if (c && votes.size >= need()) over(c.k); else draw(); }
  function changed() { const k = line.cur()?.k || ''; if (k !== shown) { shown = k; votes.clear(); const c = line.cur(); if (c) app.note(`♪ เพลงของ ${mine(c) ? 'คุณ' : c.n || 'เพื่อน'}`); } play(); draw(); }
  function hear(m, here) {
    if (m.t === 'hi') { if (line.cur()) { clearTimeout(snapT); snapT = setTimeout(share, 300 + Math.random() * 1200); } return; }
    if (m.t === 'm') { snapAt = Date.now(); clearTimeout(snapT); if (line.merge({ ...m, q: Array.isArray(m.q) ? m.q.map(i => i && typeof i === 'object' ? { ...i, n: app.text(i.n, 20) } : i) : [] })) changed(); }
    else if (m.t === 'mn') { if (typeof m.k === 'string' && line.finish(m.k)) changed(); }
    else if (m.t === 'mv') { if (here && m.k === line.cur()?.k) { votes.add(m.f); count(); } }
  }
  async function add(s) {
    const v = JamLine.video(s), err = $('#jamErr'); err.hidden = true; if (!v) { err.textContent = 'ใช้ได้เฉพาะลิงก์วิดีโอ YouTube เช่น https://youtu.be/…'; err.hidden = false; return false; }
    if (!line.list().some(i => i.v === v)) { const b = $('#jamForm button'); b.disabled = true; const good = await lookUp(v); b.disabled = false; if (!on) return false; if (!good) { err.textContent = 'คลิปนี้เล่นที่นี่ไม่ได้ อาจถูกลบ เป็นส่วนตัว หรือเจ้าของไม่ให้เล่นนอก YouTube'; err.hidden = false; return false; } }
    const why = line.add(app.cid, app.name(), v); if (why) { err.textContent = { same: 'เพลงนี้อยู่ในคิวแล้ว', mine: `ใส่เพลงรอไว้ได้คนละ ${JamLine.MINE} เพลง รอให้เล่นไปก่อนนะ`, full: 'คิวเพลงเต็มแล้ว' }[why]; err.hidden = false; return false; }
    if (!listen) hearing(true); share(); changed(); app.toast(line.list().length > 1 ? `ใส่เพลงแล้ว อยู่คิวที่ ${line.list().length}` : 'เริ่มเล่นเพลงแล้ว'); return true;
  }
  function hearing(v) { listen = v; app.store('localStorage', 'bc-jam', v ? 1 : 0); play(); draw(); }

  // One window holds it all: the song, the line to add one and the songs that wait. Folded away or closed, the video
  // keeps its size and stays on the page, so the song goes on. The note button opens and closes the window.
  const small = () => matchMedia('(max-width:680px),(max-height:500px)').matches;
  function folding(v) { fold = v; app.store('localStorage', 'bc-fold', v ? 1 : 0); if (!v) win = true; draw(); }
  function closing() { gone = !!line.cur(); win = false; draw(); if (gone && listen) app.toast('ปิดหน้าต่างเพลงแล้ว เพลงยังเล่นต่อ เปิดหน้าต่างอีกครั้งได้ที่เมนู'); $('#tabMenu').focus({ preventScroll: true }); }
  function opening() { win = true; gone = fold = false; $('#jamErr').hidden = true; draw(); if (!small()) $('#jamUrl').focus({ preventScroll: true }); }

  /* what shows */
  function draw() {
    const all = line.list(), c = all[0], wait = all.slice(1); if (on) for (const i of all) if (!titles.has(i.v) && !asked.has(i.v)) lookUp(i.v);
    if (!on || !c) gone = false; const shut = fold && !!c, was = box.hidden; box.hidden = !on || !(c || win); box.classList.toggle('gone', gone); box.inert = gone;
    const seen = !box.hidden && !gone; $('#spaJam').setAttribute('aria-expanded', seen && !shut); $('#spaJam').classList.toggle('hum', gone && listen); $('#spa').classList.toggle('jam', seen && !shut); $('#jamN').textContent = all.length; $('#jamN').hidden = !all.length;
    box.classList.toggle('off', !listen); box.classList.toggle('fold', shut); box.classList.toggle('idle', !c); const f = $('#jamFold'); f.hidden = !c; f.setAttribute('aria-expanded', !shut); f.setAttribute('aria-label', f.title = shut ? 'กางหน้าต่างเพลง' : 'พับหน้าต่างเพลง เพลงยังเล่นต่อ');
    $('#jamT').textContent = c ? name(c) : 'เพลงในบ่อน้ำพุร้อน'; $('#jamBy').textContent = c ? `ใส่โดย ${mine(c) ? 'คุณ' : c.n || 'เพื่อน'}` : 'ทุกคนในบ่อจะได้ยินพร้อมกัน';
    if (c) { const b = $('#jamSkip'), n = need(), own = mine(c) || n < 2; b.textContent = own ? 'ข้าม' : `โหวตข้าม ${votes.size}/${n}`; b.disabled = votes.has(app.cid) && !own; $('#jamOff').textContent = listen ? 'ปิดเพลง' : 'เปิดเพลง'; }
    if (box.hidden) return; $('#jamForm label').textContent = c ? 'ใส่เพลงต่อไป' : 'ใส่เพลงแรก'; $('#jamWait').textContent = wait.length ? ` ${wait.length} เพลง` : ''; $('#jamNone').textContent = c ? 'ยังไม่มีเพลงรอ' : 'ยังไม่มีเพลง'; $('#jamNone').hidden = !!wait.length;
    const key = JSON.stringify(wait.map(i => [i.k, i.n, titles.get(i.v)])), list = $('#jamList'); if (list.dataset.key === key && !was) return; list.dataset.key = key;
    list.replaceChildren(...wait.map((i, x) => {
      const e = el('li'), p = el('img'), d = el('div'); p.src = thumb(i.v); p.alt = ''; p.loading = 'lazy'; d.append(el('b', '', titles.get(i.v) || 'เพลงจาก YouTube'), el('small', '', `ใส่โดย ${mine(i) ? 'คุณ' : i.n || 'เพื่อน'}`)); e.append(el('i', '', x + 1), p, d);
      if (mine(i)) { const b = el('button', '', 'เอาออก'); b.type = 'button'; b.setAttribute('aria-label', `เอา ${titles.get(i.v) || 'เพลงนี้'} ออกจากคิว`); b.addEventListener('click', () => { over(i.k); $('#jamUrl').focus({ preventScroll: true }); }); e.append(b); } return e;
    }));
  }
  $('#spaJam').addEventListener('click', () => box.hidden || gone || box.classList.contains('fold') ? opening() : closing());
  box.addEventListener('keydown', e => { if (e.key === 'Escape') closing(); });
  $('#jamForm').addEventListener('submit', async e => { e.preventDefault(); if (!$('#jamForm button').disabled && await add($('#jamUrl').value)) $('#jamUrl').value = ''; });
  $('#jamHide').addEventListener('click', closing);
  $('#jamFold').addEventListener('click', () => folding(!fold)); const bar = $('#jamVol'), level = () => { $('#jamVolN').textContent = vol; }; bar.value = vol; level();
  bar.addEventListener('input', () => { vol = +bar.value; level(); loud(); }); bar.addEventListener('change', () => app.store('localStorage', 'bc-vol', vol));
  $('#jamSkip').addEventListener('click', skip); $('#jamOff').addEventListener('click', () => hearing(!listen));
  return {
    hear, draw: count,
    start() { on = true; fold = small() || app.store('localStorage', 'bc-fold') === 1; draw(); },
    stop() { on = false; clearTimeout(snapT); clearTimeout(waitT); clearTimeout(errT); if (player) { try { player.destroy(); } catch {} } player = null; ready = false; playing = shown = ''; votes.clear(); line.clear(); say(''); win = false; draw(); },
    // Now and then somebody repeats the line, for anyone who missed a message.
    tick() { if (on && line.cur() && Date.now() - snapAt > 8000 + Math.random() * 6000) share(); },
    test: { line, player: () => player }
  };
};
if (typeof module !== 'undefined') module.exports = JamLine;
