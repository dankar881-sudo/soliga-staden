// Sparar hela spelet på enheten, så att det går att spela utan internet.
// Versionen ska vara samma här, i index.html och i uppdatera.html. "npm test" kontrollerar det.
const version = '14.1';
const scope = self.registration.scope;
// Adressen ingår i namnet, eftersom flera projekt på GitHub Pages delar samma lagring.
const prefix = 'soliga-staden:' + scope + ':';
const cacheName = prefix + version;
const paths = ['./', 'app.webmanifest', 'installation.js', 'ikon-192.png',
  'ikon-512.png', 'ikon-maskbar.png', 'ikon-apple.png'];
const assets = new Set(paths.map(path => new URL(path, scope).href));
const plain = url => url.split(/[?#]/)[0];
const isGame = url => [scope, scope + 'index.html'].includes(plain(url));
const isRepair = url => [scope + 'uppdatera', scope + 'uppdatera.html'].includes(plain(url));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const files = await Promise.all([...assets].map(async url => {
      const response = await fetch(new Request(url, {cache: 'reload', redirect: 'error'}));
      if (!response.ok) throw Error(url + ' svarade ' + response.status);
      return [url, response];
    }));
    // Strax efter en publicering kan ett mellanlager ännu lämna ut förra versionens sida.
    // Då avbryts installationen, och webbläsaren försöker igen nästa gång spelet öppnas.
    const html = await files.find(([url]) => url === scope)[1].clone().text();
    if (!html.slice(0, 4000).includes('<title>Soliga Staden ' + version + '</title>')) throw Error('Startsidan är inte version ' + version);
    const cache = await caches.open(cacheName);
    await Promise.all(files.map(([url, response]) => cache.put(url, response)));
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

const offlinePage = `<!doctype html><html lang="sv"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Soliga Staden</title><style>body{display:grid;place-content:center;min-height:90vh;margin:24px;background:#263631;color:#fff4dc;font:500 17px/1.5 system-ui;text-align:center}</style>
<h1>Soliga Staden</h1><p>Spelet är inte sparat på enheten och du saknar internet.<br>Anslut och ladda om sidan.</p></html>`;

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = plain(request.url), game = request.mode === 'navigate' && isGame(url);
  if (!game && !assets.has(url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName), key = game ? scope : url;
    const saved = await cache.match(key);
    // En sparad version hålls ihop. Nästa version laddas ned färdigt innan den tar över.
    if (saved) return saved;
    let response;
    try { response = await fetch(request); }
    catch {
      return game ? new Response(offlinePage, {status: 503, headers: {'Content-Type': 'text/html; charset=utf-8'}}) : Response.error();
    }
    if (response.ok && response.type === 'basic' && !response.redirected) {
      try { await cache.put(key, response.clone()); } catch { /* Kopian från nätet går att spela ändå. */ }
    }
    return response;
  })());
});

self.addEventListener('message', event => {
  const source = event.source?.url || '';
  if (event.data === 'check-start' && event.ports[0]) event.ports[0].postMessage('ready');
  else if (event.data === 'repair-start' && isRepair(source)) event.waitUntil(self.skipWaiting());
  else if (event.data === 'apply-update' && isGame(source)) {
    // Byt inte version under ett annat öppet spelfönster
    event.waitUntil((async () => {
      const open = (await self.clients.matchAll({type: 'window', includeUncontrolled: true})).filter(client => isGame(client.url));
      if (open.length > 1) event.source.postMessage('close-siblings');
      else await self.skipWaiting();
    })());
  }
});
