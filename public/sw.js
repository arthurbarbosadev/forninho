// Seu Forninho: deixa o app abrir mesmo sem internet. Nunca guarda nada da /api.
const CACHE = 'fornada-v3'
const BASICO = ['/app', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/favicon.svg']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASICO)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return

  // páginas: tenta a internet primeiro (pra pegar versão nova), sem internet usa a guardada
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((r) => {
        if (url.pathname === '/app' && r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put('/app', copia)) }
        return r
      }).catch(() => caches.match('/app'))
    )
    return
  }

  // arquivos do app (têm nome único a cada versão): guarda e reaproveita
  if (url.pathname.startsWith('/assets/') || BASICO.includes(url.pathname)) {
    e.respondWith(
      caches.match(req).then((achou) => achou || fetch(req).then((r) => {
        if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(req, copia)) }
        return r
      }))
    )
  }
})
