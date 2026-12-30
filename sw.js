const CACHE_NAME = 'hbm-finance-shell-v2-24';
const ASSETS = ['./', './index.html', './manifest.json'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  const isSameOrigin = reqUrl.origin === self.location.origin;
  const isHtmlNav = event.request.mode === 'navigate' ||
    (isSameOrigin && (reqUrl.pathname.endsWith('/') || reqUrl.pathname.endsWith('.html')));

  // Network-first for HTML navigation so updates appear immediately when online
  if (isHtmlNav) {
    event.respondWith(
      fetch(event.request, { cache: 'no-cache' }).then(function (resp) {
        if (resp && resp.status === 200) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put('./index.html', copy); });
        }
        return resp;
      }).catch(function () {
        return caches.match(event.request).then(function (c) {
          return c || caches.match('./index.html');
        });
      })
    );
    return;
  }

  // Cache-first for static assets like manifest.json
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      return cached || fetch(event.request).then(function (resp) {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(event.request, copy); });
        }
        return resp;
      }).catch(function () {
        return caches.match('./index.html');
      });
    })
  );
});
