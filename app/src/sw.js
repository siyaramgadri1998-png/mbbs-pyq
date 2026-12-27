/* Keeps the whole site on the phone: the page at once, the pictures in the background right after. */
const CORE = '/*SITE*//*CORE*/', PICS = '/*SITE*/pics-/*PICS*/', FILES = /*FILES*/[], IMAGES = /*IMAGES*/[];
self.addEventListener('install', e => e.waitUntil(caches.open(CORE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('/*SITE*/') && k !== CORE && k !== PICS) await caches.delete(k);
  await self.clients.claim(); fill();
})()));
async function fill() {     // a few at a time, so that reading stays fast
  const c = await caches.open(PICS), have = new Set((await c.keys()).map(r => r.url)), left = IMAGES.filter(f => !have.has(new URL(f, self.registration.scope).href));
  const next = async () => { for (let f; (f = left.pop());) await c.add(f).catch(() => {}); }; await Promise.all([next(), next(), next(), next()]);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (e.request.mode === 'navigate') { e.waitUntil(fill()); e.respondWith(caches.match('./', { cacheName: CORE }).then(r => r || fetch(e.request))); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(async n => { if (n.ok && u.pathname.includes('/pics/')) await (await caches.open(PICS)).put(e.request, n.clone()); return n; })));
});
