const version = "b9afda24f706ea0e"
const files = ["assets/barlow-condensed-latin-600-normal-BFJEwTuo.woff","assets/barlow-condensed-latin-600-normal-DepVgxBB.woff2","assets/barlow-condensed-latin-800-italic-B5BpsPSY.woff","assets/barlow-condensed-latin-800-italic-Cnej2eWp.woff2","assets/barlow-latin-400-normal-fsAxiSwU.woff","assets/barlow-latin-400-normal-qiz4-Cze.woff2","assets/barlow-latin-500-normal-BPAOfeC8.woff2","assets/barlow-latin-500-normal-C1h8hMer.woff","assets/barlow-latin-600-normal-CNwfPWQD.woff","assets/barlow-latin-600-normal-DILqtrty.woff2","assets/caveat-latin-600-normal-DUjB8dgm.woff","assets/caveat-latin-600-normal-zlTlWIYU.woff2","assets/index-Cw4Yot0l.js","assets/index-Dq8tSL2K.css","assets/rye-latin-400-normal-CPBiwIfN.woff","assets/rye-latin-400-normal-CnIDrDaJ.woff2","game.webmanifest","index.html","safe-192.png","safe-512.png"]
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
