// Online rooms without any account: browsers talk directly over WebRTC (PeerJS).
// The host's browser is the hub: guests connect to it and it passes everyone's state on.
// BearRoom.join(code, role) -> {presence(obj), onPeers(fn), leave()}
const BearRoom = (() => {
  const PREFIX = 'mhakhos-bear-', fail = c => Object.assign(new Error(c), { code: c });
  const opts = () => window.BEAR_PEER_OPTIONS || {}; // set this to use your own PeerJS server
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // Opens a PeerJS identity. After a reload the old id can stay taken for a short while.
  function open(id) {
    return new Promise((ok, no) => {
      const p = id ? new Peer(id, opts()) : new Peer(opts());
      const t = setTimeout(() => { p.destroy(); no(fail('server')); }, 12000);
      p.on('open', () => { clearTimeout(t); ok(p); });
      p.on('error', e => { if (p.open) return; clearTimeout(t); p.destroy(); no(fail(e.type === 'unavailable-id' ? 'taken' : e.type === 'browser-incompatible' ? 'browser' : 'server')); });
    });
  }
  async function join(code, role, again) {
    const host = role === 'host'; let peer;
    for (let i = 0; ; i++) {
      try { peer = await open(host ? PREFIX + code : ''); break; }
      catch (e) { if (e.code !== 'taken' || !again || i > 7) throw e; await wait(2000); }
    }
    let mine = {}, handler = null, closed = false, hub = null;
    const links = new Map(), others = new Map(); // host: conn -> last heard; both: peer id -> state
    const fire = () => handler && handler({ peers: [{ peer: peer.id, sameTab: true, kind: 'viewer', presence: mine }, ...[...others].map(([k, v]) => ({ peer: k, sameTab: false, kind: 'viewer', presence: v }))] });
    const put = (c, m) => { if (c.open) try { c.send(m); } catch { /* closing */ } };
    const ok = v => v && typeof v === 'object' && !Array.isArray(v) && JSON.stringify(v).length < 8000;
    const relay = () => { for (const c of links.keys()) put(c, { all: [[peer.id, mine], ...[...others].filter(([k]) => k !== c.peer)] }); };

    // --- host side ---
    const drop = c => { if (!links.delete(c)) return; if (![...links.keys()].some(x => x.peer === c.peer)) others.delete(c.peer); c.close(); if (!closed) { relay(); fire(); } };
    const accept = c => {
      if (links.size >= 12) { c.on('open', () => c.close()); return; }
      c.on('open', () => { links.set(c, Date.now()); relay(); });
      c.on('data', m => { if (!links.has(c)) return; links.set(c, Date.now()); if (m && ok(m.me)) { others.set(c.peer, m.me); relay(); fire(); } });
      c.on('close', () => drop(c)); c.on('error', () => drop(c));
    };
    // --- guest side ---
    let heard = 0, retrying = false;
    const dial = () => new Promise((yes, no) => {
      const c = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      const end = e => { clearTimeout(t); peer.off('error', bad); no(e); };
      const bad = e => { if (e.type === 'peer-unavailable') end(fail('noroom')); };
      const t = setTimeout(() => { end(fail('blocked')); c.close(); }, 15000);
      peer.on('error', bad);
      c.on('error', () => end(fail('blocked')));
      c.on('open', () => { clearTimeout(t); peer.off('error', bad); if (closed) return c.close(); hub = c; heard = Date.now(); put(c, { me: mine }); yes(); });
      c.on('data', m => { if (hub !== c) return; heard = Date.now(); if (m && Array.isArray(m.all)) { others.clear(); for (const x of m.all.slice(0, 20)) if (Array.isArray(x) && ok(x[1])) others.set(String(x[0]), x[1]); fire(); } });
      c.on('close', () => { if (hub === c) lost(); });
    });
    async function lost() {
      if (closed || retrying) return;
      retrying = true; const old = hub; hub = null; if (old) old.close(); others.clear(); fire();
      while (!closed && !hub) { await wait(2000); if (closed) break; if (peer.disconnected && !peer.destroyed) peer.reconnect(); try { await dial(); } catch { /* host still away */ } }
      retrying = false;
    }

    peer.on('error', () => {}); // handled where it matters; a stray one must not surface
    peer.on('disconnected', async () => { await wait(1500); if (!closed && !peer.destroyed && peer.disconnected) peer.reconnect(); });
    if (host) peer.on('connection', accept);
    else try { await dial(); } catch (e) { closed = true; peer.destroy(); throw e; }

    const beat = setInterval(() => {
      const now = Date.now();
      if (host) { if (peer.disconnected && !peer.destroyed) peer.reconnect(); for (const [c, t] of links) now - t > 20000 ? drop(c) : put(c, { hi: 1 }); }
      else if (hub) now - heard > 20000 ? lost() : put(hub, { hi: 1 });
    }, 4000);
    const bye = () => { closed = true; clearInterval(beat); peer.destroy(); };
    addEventListener('pagehide', e => { if (!e.persisted) bye(); });
    return {
      async presence(o) { mine = JSON.parse(JSON.stringify(o)); if (host) relay(); else if (hub) put(hub, { me: mine }); },
      onPeers(f) { handler = f; setTimeout(fire); },
      async leave() { handler = null; bye(); }
    };
  }
  return { join };
})();
