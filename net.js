// Messages between players, through free public MQTT brokers (no account, no server of our own).
// Every message goes to all brokers and is de-duplicated, so one broker being down is fine.
// Room traffic is AES-GCM encrypted; in a password room the key comes from the password.
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('');
const Net = (() => {
  const URLS = window.BEAR_BROKERS || ['wss://public:public@public.cloud.shiftr.io:443', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const PRE = 'mhakhos-bear/v2/', subs = new Map(), enc = new TextEncoder(), dec = new TextDecoder();
  // A server with a password has its own address and key (srv.js). Only top-ups, the Top spender board and the number of people are common to all servers.
  let pre = '', rk = null; const at = t => pre && !/^(top|pay|count)(\/|$)/.test(t) ? pre + t : t, realm = (p, k) => { pre = p; rk = k; };
  let clients = null, seen = new Set(), old = new Set(), out = Promise.resolve(), onState = () => {};
  const online = () => !!clients && clients.some(c => c.connected);
  const fresh = i => { if (seen.has(i) || old.has(i)) return false; seen.add(i); if (seen.size > 3000) { old = seen; seen = new Set(); } return true; };
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  // Free brokers refuse packets over about 4 KB, so longer messages travel as "id|part|parts|text".
  const PART = 3000, parts = new Map();
  function join(raw) {
    const m = /^([0-9a-f]{12})\|(\d{1,2})\|(\d{1,2})\|/.exec(raw); if (!m || !fresh(m[1] + m[2])) return '';
    const text = raw.slice(m[0].length), k = +m[2], n = +m[3]; if (n < 1 || n > 45 || k >= n) return '';
    if (n === 1) return text;
    const p = parts.get(m[1]) || { a: [], left: n, n }; if (p.n !== n) return '';
    parts.set(m[1], p); if (parts.size > 60) parts.delete(parts.keys().next().value);
    p.a[k] = text; if (--p.left) return ''; parts.delete(m[1]); return p.a.join('');
  }
  // Against floods: each topic, and each sender in it, may send so much and no more (per = a second, most = saved up). What is over is dropped.
  const tubs = new Map(); function allow(k, per, most) { const t = Date.now(), b = tubs.get(k) || { n: most, t }; b.n = Math.min(most, b.n + (t - b.t) * per / 1000); b.t = t; tubs.delete(k); tubs.set(k, b); if (tubs.size > 3000) tubs.delete(tubs.keys().next().value); if (b.n < 1) return false; b.n--; return true; }
  async function seal(text, key) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text)));
    const all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12); return b64(all);
  }
  async function unseal(s, key) { const a = un64(s); return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.subarray(0, 12) }, key, a.subarray(12))); }
  async function makeKey(id, pw) {
    const k = await crypto.subtle.importKey('raw', enc.encode('bear:' + pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(PRE + id), iterations: 120000 }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  function start(cb) {
    if (cb) onState = cb;
    if (clients) return;
    clients = []; library().then(() => clients.push(...URLS.map(u => {
      const c = mqtt.connect(u, { clientId: 'bear_' + uid(), keepalive: 30, reconnectPeriod: 3000, connectTimeout: 10000, clean: true, queueQoSZero: false });
      c.on('connect', () => { for (const t of subs.keys()) c.subscribe(PRE + t); onState(true); setTimeout(() => { for (const s of subs.values()) for (const h of s) h.up && h.up(); }, 150); });
      c.on('close', () => onState(online())); c.on('error', () => {});
      c.on('message', (topic, buf) => {
        const s = subs.get(topic.slice(PRE.length)); if (!s || buf.length > 4000) return;
        const x = join(dec.decode(buf)); if (!x || !allow(topic, 200, 1000)) return;
        for (const h of s) h.q = h.q.then(async () => {
          let m; try { m = JSON.parse(h.key ? await unseal(x, h.key) : x); } catch { return; }
          if (m && typeof m === 'object' && s.has(h) && (typeof m.f !== 'string' || allow(topic + ' ' + m.f.slice(0, 12), 20 * s.size, 120 * s.size))) h.fn(m);
        }).catch(e => console.error(e));
      });
      return c;
    }))).catch(() => { clients = null; setTimeout(start, 3000); });
  }
  // What speaks with the brokers is large, and nobody needs it to see the first page: it comes when it is asked for, or as soon as the page stands.
  let lib = null; const library = () => window.mqtt ? Promise.resolve() : lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'mqtt.min.js?v=b088a7f904'; s.onload = ok; s.onerror = () => { lib = null; s.remove(); no(new Error('mqtt')); }; document.head.append(s); });
  // up() runs whenever a broker (re)connects: the moment to say hello again.
  function on(topic, fn, key, up) {
    if (at(topic) !== topic) { topic = at(topic); key ||= rk; } const h = { fn, key, up, q: Promise.resolve() };
    if (!subs.has(topic)) { subs.set(topic, new Set()); for (const c of clients || []) if (c.connected) c.subscribe(PRE + topic); }
    subs.get(topic).add(h);
    return () => { const s = subs.get(topic); if (!s) return; s.delete(h); if (!s.size) { subs.delete(topic); for (const c of clients || []) if (c.connected) c.unsubscribe(PRE + topic); } };
  }
  async function blast(topic, i, body, retain = false) {
    if (enc.encode(body).length > 3800) body = body.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')); // Thai letters are three bytes each
    const n = Math.max(1, Math.ceil(body.length / PART)); retain &&= n === 1;
    for (let k = 0; k < n; k++) { fresh(i + k); for (const c of clients || []) if (c.connected) c.publish(PRE + topic, `${i}|${k}|${n}|${body.slice(k * PART, (k + 1) * PART)}`, { retain }); if (n > 3) await new Promise(r => setTimeout(r, 50)); }
  }
  function pub(topic, obj, key) {
    if (at(topic) !== topic) { topic = at(topic); key ||= rk; } const i = uid(), text = JSON.stringify(obj);
    if (!key) { blast(topic, i, text); return Promise.resolve(); }
    return out = out.then(async () => { blast(topic, i, await seal(text, key)); }).catch(() => {});
  }
  // The broker keeps the last one of these for those who come later. One part only.
  function keep(topic, obj) { const s = JSON.stringify(obj); blast(topic, uid(), s, s.length <= PART); }
  // A worker's timer keeps running while the tab is in the background.
  const ticks = new Set();
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),2000)'], { type: 'text/javascript' }))); w.onmessage = () => ticks.forEach(f => f()); }
  catch { setInterval(() => ticks.forEach(f => f()), 2000); }
  const tick = f => { ticks.add(f); return () => ticks.delete(f); };
  return { library, start, realm, online, on, pub, keep, seal, unseal, makeKey, tick };
})();
