// Keeps the files of the game on the device: whatever carries a mark (?v=) is fetched once and never again until it changes. The page itself and
// everything without a mark always comes from the web. A mark of ten figures is the start of the file's SHA-256, and only what matches it is kept.
const BOX = 'bc-files';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const right = async (r, v) => { if (!/^[0-9a-f]{10}$/.test(v)) return /^g[0-9a-f]{9}$/.test(v); const h = new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer())); return [...h.subarray(0, 5)].map(b => b.toString(16).padStart(2, '0')).join('') === v; };
async function get(e, u) {
  let box; try { box = await caches.open(BOX); const had = await box.match(u.href); if (had) return had; } catch { return fetch(e.request); }
  const r = await fetch(e.request); if (r.status === 200 && r.type === 'basic') { const keep = r.clone(), look = r.clone(); e.waitUntil((async () => { if (!await right(look, u.searchParams.get('v'))) return; await box.delete(u.href, { ignoreSearch: true }); await box.put(u.href, keep); })().catch(() => 0)); } return r;
}
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method === 'GET' && u.origin === location.origin && /^\?v=[0-9a-fg][0-9a-f]{9}$/.test(u.search) && !e.request.headers.has('range')) e.respondWith(get(e, u)); });
