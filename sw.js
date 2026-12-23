// 道德經 的 service worker（2026-12-23 加上，「混合型」，和其他 NoUploadWeb 工具相同）
// - 開啟頁面：先連網拿最新版並更新快取，沒網路才用快取，所以改版後下次打開就是新版。
// - 本工具自己的檔案（FILES 清單）：先讀快取，沒有才上網。
// - 其他請求（同網域的 /tools.json、/shared/nuw.js，以及廣告等外部網址）一律不攔截、不存。
// - 朗讀錄音、字體都內嵌在 index.html，存這一頁就能完整離線使用；同一頁只存一份（./），不另存 ./index.html。
// 改了 manifest 或圖示後，把 VERSION 加一；只改 index.html 不必加。
const VERSION = 'v1';
const PREFIX = 'daodejing-';
const CACHE = PREFIX + VERSION;
const PAGE = new URL('./', self.location).href;
const FILES = [
  './',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];
const OWN = new Set(FILES.map(f => new URL(f, self.location).href));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 存下新版頁面；和已存的是同一版（ETag 相同）就不重寫
async function savePage(res) {
  const c = await caches.open(CACHE);
  const old = await c.match(PAGE);
  const tag = res.headers.get('etag');
  if (old && tag && old.headers.get('etag') === tag) { if (res.body) res.body.cancel(); return; }
  await c.put(PAGE, res);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // 外部網址（廣告）不經手
  const key = url.origin + url.pathname;

  if (req.mode === 'navigate') {
    if (key !== PAGE && key !== PAGE + 'index.html') return; // 不是工具頁面，照一般方式連網
    e.respondWith(
      fetch(req)
        .then(res => {
          if (res.ok && res.type === 'basic') e.waitUntil(savePage(res.clone()).catch(() => {}));
          return res;
        })
        .catch(() => caches.match(PAGE).then(r => r || Response.error()))
    );
    return;
  }

  if (!OWN.has(key)) return; // 不是本工具清單上的檔案，照一般方式連網
  e.respondWith(caches.match(key).then(hit => hit || fetch(req)));
});
