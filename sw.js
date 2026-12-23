// Works offline: the app shell is served from cache and refreshed in the background.
const SHELL = 'melofile-shell-v3', FONTS = 'melofile-fonts', SHARE = 'melofile-share';
const FILES = ['./', 'style.css', 'tags.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys())
    if (k.startsWith('melofile-') && ![SHELL, FONTS, SHARE].includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

// Songs shared from other apps arrive here as a POST, one or many. Keep them until the page imports them.
async function receive(req) {
  let n = 0, lost = 0;
  try {
    const files = (await req.formData()).getAll('songs').filter(f => f && f.size);
    const c = await caches.open(SHARE), t = Date.now();
    for (const f of files) {
      try {
        await c.put('shared-' + t + '-' + String(n + lost).padStart(5, '0'), new Response(f, {
          headers: { 'content-type': f.type || 'audio/mpeg', 'x-name': encodeURIComponent(f.name || 'Song') } }));
        n++;
      } catch (err) { lost++; }
    }
  } catch (err) { /* the page says that nothing arrived */ }
  return Response.redirect('./?shared=' + n + '&lost=' + lost, 303);
}

async function cached(req, name, key) {
  const c = await caches.open(name), hit = await c.match(key || req);
  const net = fetch(req).then(r => { if (r.ok) c.put(key || req, r.clone()); return r; });
  if (hit) { net.catch(() => {}); return hit; }
  return net;
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method === 'POST' && u.pathname.endsWith('/share')) return e.respondWith(receive(e.request));
  if (e.request.method !== 'GET') return;
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(cached(e.request, FONTS));
  if (u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (e.request.mode === 'navigate') {
    // Only the app itself opens from cache. Any other address opened directly goes to the network.
    if (u.pathname === new URL(self.registration.scope).pathname || u.pathname.endsWith('/index.html'))
      e.respondWith(cached(new Request('./'), SHELL));
    return;
  }
  e.respondWith(cached(e.request, SHELL));
});
