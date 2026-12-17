// 새 동화를 추가하면 VERSION 숫자를 올려주세요.
const VERSION = 'shelf-v7';
const CORE = ['./', 'index.html', 'topics.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'family/', 'family/lock.js', 'family/read.html', 'mybooks.js', 'mine.html'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// 네트워크 우선(새 책 바로 반영), 안 되면 저장된 것으로 (오프라인)
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
