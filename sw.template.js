const CACHE = 'bijli-guard-__VERSION__'
const FILES = __FILES__
// ignoreVary: servers that send 'Vary: Origin' would otherwise make saved scripts look like a mismatch.
const saved = (request) => caches.match(request, { ignoreVary: true })

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('bijli-guard-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  // Pages: newest version when online, saved copy when not. Everything else: saved copy first.
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => saved('./')))
  else e.respondWith(saved(e.request).then((hit) => hit ?? fetch(e.request)))
})
