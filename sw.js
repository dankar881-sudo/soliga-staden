// Cache names are scoped because several GitHub Pages projects can share one origin.
const scope = self.registration.scope;
const prefix = 'soliga-staden:' + scope + ':';
const cacheName = prefix + '1';
const shell = new URL('index.html', scope).href;
const paths = ['index.html', 'app.webmanifest', 'installation.js', 'ikon-192.png',
  'ikon-512.png', 'ikon-maskbar.png', 'ikon-apple.png'];
const assets = new Set(paths.map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...assets].map(url => new Request(url, {cache: 'reload'})));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  const isGame = request.mode === 'navigate' && (url.href === scope || url.href === shell);
  if (!isGame && !assets.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const key = isGame ? shell : url.href;
    const saved = await cache.match(key);
    // Keep an installed release together. Changing the cache version downloads
    // the complete replacement before it can take over from an active session.
    if (saved) return saved;
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') {
      try { await cache.put(key, response.clone()); } catch { /* The network copy is playable. */ }
    }
    return response;
  })());
});
