// 坦克小队 PWA 离线缓存：代码网络优先（更新即刻生效），语音与素材缓存优先（0延迟离线畅玩）
const CACHE_NAME = 'toy-island-v36';

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll([
        './', './index.html', './style.css', './manifest.json',
        './rules.js', './icons.js', './poems.js', './audio.js', './battle.js',
        './draw.js', './park-animals.js', './tank-garage.js', './scenes-arcade.js', './scenes-studio.js', './scenes-academy.js',
        './base.js', './play.js',
      ]).catch(() => {})
    )
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  // 语音 MP3 与静态图片：缓存优先，首次播放后永久离线秒开！
  if (url.pathname.includes('/voices/') || url.pathname.includes('/assets/')) {
    e.respondWith(
      caches.match(e.request).then((cached) => {
        if (cached) return cached;
        return fetch(e.request).then((resp) => {
          if (resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
          }
          return resp;
        });
      })
    );
    return;
  }

  // HTML / JS / CSS：网络优先，断网自动回退本地缓存
  e.respondWith(
    fetch(e.request)
      .then((resp) => {
        if (resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
        }
        return resp;
      })
      .catch(() => caches.match(e.request))
  );
});
