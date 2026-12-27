/* Offline support for the 2nd year site; 1st-year/, 3rd-year/ and dist/online/ have their own sw.js. Pages come from the network first, so a new version shows up
   as soon as there is internet; the saved copy is used when offline or slow. */
const CACHE = 'pyq2-v2';
const FILES = ['./', 'art.js', 'manifest.webmanifest', 'fonts/inter.woff2', 'fonts/source-serif-4.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('pyq2-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function save(key, res) {
  if (res.ok) await (await caches.open(CACHE)).put(key, res.clone());
  return res;
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (['1st-year', '3rd-year', 'dist'].some(d => url.pathname.startsWith(new URL(d, location).pathname))) return;
  if (e.request.mode === 'navigate') {
    if (!/\/(index\.html)?$/.test(url.pathname)) return;
    const net = fetch(url.pathname, { cache: 'no-cache' }).then(r => save('./', r));
    e.waitUntil(net.catch(() => {}));
    e.respondWith((async () => {
      const old = await caches.match('./');
      if (!old) return net;
      const slow = new Promise(r => setTimeout(r, 4000, old));
      return Promise.race([net.catch(() => old), slow]);
    })());
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
