// What the players' top-up window and the owner's page (owner.html) share. The owner's secret key is not in this repository: slips are locked with
// the public key below, so only the owner can read them, and a slip is kept on the player's device until the owner's signed receipt for it comes back.
const Pay = (() => {
  const X = '91n0cPbBMqEaNsoEUimi8WFRMaEvCuWR6hyacRYMo-E', Y = 'jQrCufWU-TVtT_Jvcfa9ST1M8cCCp1-3KQmyS_1Ir34', S = crypto.subtle, EC = { namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' }, enc = new TextEncoder(), dec = new TextDecoder(), RATE = 10, MOST = 5000, CHECK = window.BEAR_SLIP || 'https://pktfwwsorhzokvtnkakf.supabase.co/functions/v1/slip', IN = 'pay/in', OUT = 'pay/out';
  const b64 = b => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const jwk = d => ({ kty: 'EC', crv: 'P-256', x: X, y: Y, ...(d && { d }) }), box = (pub, priv, use) => S.deriveKey({ name: 'ECDH', public: pub }, priv, { name: 'AES-GCM', length: 256 }, false, [use]), text = (id, k, n) => enc.encode(`bear-pay|${id}|${k}|${n}`);
  const isId = s => typeof s === 'string' && /^[0-9a-f]{24}$/.test(s), whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  async function lock(o) {
    const me = await S.generateKey({ name: 'ECDH', ...EC }, false, ['deriveKey']), key = await box(await S.importKey('jwk', jwk(), { name: 'ECDH', ...EC }, false, []), me.privateKey, 'encrypt'), iv = crypto.getRandomValues(new Uint8Array(12));
    return { e: b64(await S.exportKey('raw', me.publicKey)), v: b64(iv), d: b64(await S.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(o)))) };
  }
  async function unlock(keys, m) { const key = await box(await S.importKey('raw', un64(m.e), { name: 'ECDH', ...EC }, false, []), keys.open, 'decrypt'); return JSON.parse(dec.decode(await S.decrypt({ name: 'AES-GCM', iv: un64(m.v) }, key, un64(m.d)))); }
  const verify = async (id, k, n, s) => { try { return await S.verify(SIG, await S.importKey('jwk', jwk(), { name: 'ECDSA', ...EC }, false, ['verify']), un64(s), text(id, k, n)); } catch { return false; } };
  const sign = async (keys, id, k, n) => b64(await S.sign(SIG, keys.sign, text(id, k, n)));
  // The owner's secret key, kept by the browser in a form that cannot be read out again.
  async function keys(d) {
    const k = { open: await S.importKey('jwk', jwk(d), { name: 'ECDH', ...EC }, false, ['deriveKey']), sign: await S.importKey('jwk', jwk(d), { name: 'ECDSA', ...EC }, false, ['sign']) };
    if (!await verify('t', 't', 0, await sign(k, 't', 't', 0))) throw Error('key'); return k;
  }
  // The small QR on a Thai transfer slip holds the bank's reference of the transfer. Anything else, a QR for paying included, gives ''.
  const tlv = s => { const o = {}; let i = 0; while (i + 4 <= s.length) { const l = +s.slice(i + 2, i + 4); if (!/^\d{4}$/.test(s.slice(i, i + 4)) || i + 4 + l > s.length) return null; o[s.slice(i, i + 2)] = s.slice(i + 4, i + 4 + l); i += 4 + l; } return i === s.length ? o : null; };
  function slipRef(q) { const a = tlv(q); if (!a || !a['00'] || a['29'] || a['30'] || a['53']) return ''; const b = tlv(a['00']); if (!b) return ''; const r = Object.values(b).reduce((x, y) => y.length > x.length ? y : x, ''); return /^[A-Za-z0-9_-]{10,60}$/.test(r) ? r : ''; }
  // The server (server/slip.ts) asks the bank about a slip and lets every transfer count once.
  const ask = async o => { const r = await fetch(CHECK, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o), signal: AbortSignal.timeout(30000) }); if (r.status === 429) return { error: 'slow' }; if (!r.ok) throw Error('slip ' + r.status); return await r.json(); };
  const event = async o => { const r = await fetch(window.BEAR_EVENT?.ASK || 'https://pktfwwsorhzokvtnkakf.supabase.co/functions/v1/event', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o), signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error('event ' + r.status); return await r.json(); };
  return { ask, event, slipRef, RATE, MOST, IN, OUT, lock, unlock, verify, sign, keys, isId, whole, jpg: s => typeof s === 'string' && s.length < 80000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s) };
})();
