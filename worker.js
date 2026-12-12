// version and files are injected by offline-build.js. Keep older tabs on
// their complete build until they close and this worker can activate.
const scope = self.registration.scope
const prefix = 'cts2:' + scope + ':'
const cacheName = prefix + version
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(
          files.map(
            (file) => new Request(new URL(file, scope), { cache: 'reload' }),
          ),
        ),
      ),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== cacheName)
          await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return
  const file = request.url.slice(scope.length).split('?')[0] || 'index.html'
  if (!files.includes(file)) return
  event.respondWith(
    caches
      .open(cacheName)
      .then(
        async (cache) =>
          (await cache.match(new URL(file, scope).href)) || fetch(request),
      ),
  )
})
