const CACHE_NAME = 'tabinote-cache-v8';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=8',
  './manifest.webmanifest',
  './js/data-phrases.js?v=8',
  './js/data-vocab.js?v=8',
  './js/data-menu.js?v=8',
  './js/data-grammar.js?v=8',
  './js/data-jlpt-n5.js?v=8',
  './js/app.js?v=8',
  './js/jlpt-module.js?v=8',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  // MP3 오디오 및 Range 스트리밍 요청은 서비스워커를 거치지 않고 브라우저가 직접 처리 (iOS/Android 시크바 호환)
  if (event.request.headers.has('range') || reqUrl.pathname.endsWith('.mp3')) {
    return;
  }

  // Network-First: 온라인이면 최신본 즉시 반영 + 캐시 갱신, 오프라인이면 캐시 즉시 응답
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() =>
        caches.match(event.request, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return Response.error();
        })
      )
  );
});
