// Supabase Edge Function "line": keeps each player's game data under their LINE account.
// Switch "Verify JWT" off for it; it checks who is asking by itself. LINE_CHANNEL is the first part of the LIFF id (1234567890-abcdefgh).
const CHANNEL = Deno.env.get('LINE_CHANNEL') || '2013499011', SITE = Deno.env.get('SITE') || 'https://allriseelf1313-lab.github.io', MOST = 400000;
const DB = Deno.env.get('SUPABASE_URL') + '/rest/v1/', KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || '';
const CORS = { 'access-control-allow-origin': SITE, 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS', 'content-type': 'application/json', vary: 'origin' };
const answer = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: CORS });
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), b => b.toString(16).padStart(2, '0')).join('');
async function db(path: string, method = 'GET', body?: unknown) {
  const r = await fetch(DB + path, { method, headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json', prefer: 'return=representation,resolution=ignore-duplicates' }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) throw Error('db ' + r.status + ' ' + await r.text()); return await r.json();
}
const row = async (id: string) => (await db('bear_players?select=v,d&id=eq.' + id))[0];
// LINE itself says whether the ID token is real, meant for this site and still valid. Only a digest of the user id is kept.
async function who(token: unknown) {
  if (typeof token !== 'string' || token.length > 4000 || !CHANNEL) return ''; const r = await fetch('https://api.line.me/oauth2/v2.1/verify', { method: 'POST', body: new URLSearchParams({ id_token: token, client_id: CHANNEL }) });
  if (!r.ok) return ''; const o = await r.json(); return typeof o.sub === 'string' && o.sub && String(o.aud) === CHANNEL ? await sha('bear:' + o.sub) : '';
}
Deno.serve(async (q: Request) => {
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS }); if (q.method !== 'POST') return answer({ error: 'method' }, 405);
  try {
    const text = await q.text(); if (text.length > MOST + 20000) return answer({ error: 'size' }, 413); let m; try { m = JSON.parse(text); } catch { return answer({ error: 'json' }, 400); } if (!m || typeof m !== 'object') return answer({ error: 'json' }, 400);
    if (m.do === 'in') {
      const id = await who(m.id); if (!id) return answer({ error: 'line' }, 403); await db('bear_players', 'POST', { id });
      const tok = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join(''); await db('bear_tokens', 'POST', { h: await sha(tok), id });
      const p = await row(id); return answer({ tok, v: p.v, ...(p.d && { d: p.d }) });
    }
    if (typeof m.tok !== 'string' || !/^[0-9a-f]{64}$/.test(m.tok)) return answer({ error: 'tok' }, 401); const h = await sha(m.tok), t = (await db('bear_tokens?select=id&h=eq.' + h))[0]; if (!t) return answer({ error: 'tok' }, 401);
    if (m.do === 'out') { await db('bear_tokens?h=eq.' + h, 'DELETE'); return answer({ ok: 1 }); }
    if (m.do === 'del') { await db('bear_players?id=eq.' + t.id, 'DELETE'); return answer({ ok: 1 }); }
    if (m.do === 'get') { const p = await row(t.id); return answer({ v: p.v, ...(p.v !== m.v && p.d && { d: p.d }) }); }
    if (m.do === 'put') { // counts only when it builds on the newest version; otherwise the newest goes back to be merged
      if (!Number.isInteger(m.v) || typeof m.d !== 'string' || m.d.length > MOST) return answer({ error: 'data' }, 400); try { const o = JSON.parse(m.d); if (!o || typeof o !== 'object' || Array.isArray(o)) throw 0; } catch { return answer({ error: 'data' }, 400); }
      const old = m.over ? await row(t.id) : null, done = await db(`bear_players?select=v&id=eq.${t.id}&v=eq.${m.v}`, 'PATCH', { v: m.v + 1, d: m.d, at: new Date().toISOString(), ...(old && old.d && { prev: old.d }) }); // prev: what a player chose to replace
      if (done[0]) return answer({ v: done[0].v }); const p = await row(t.id); return answer({ v: p.v, d: p.d || '{}' });
    }
    return answer({ error: 'do' }, 400);
  } catch (e) { console.error(e); return answer({ error: 'server' }, 500); }
});
