// 박치테라피 서비스 워커: 앱 파일을 기기에 저장해 오프라인에서도 열리게 한다.
// 앱을 고칠 때마다 VERSION을 올리면 새 버전 알림이 뜬다.
const VERSION = '2026-12-19-13';
const CACHE = 'bakchi-' + VERSION;
const FONTS = 'bakchi-fonts';
const SHELL = ['./', 'index.html', 'app.js', 'engine.js', 'tpl.js', 'align.js', 'stretch.js',
  'pdf.min.js', 'pdf.worker.min.js', 'icon.svg', 'apple-touch-icon.png', 'icon-192.png',
  'icon-512.png', 'icon-maskable-512.png', 'manifest.webmanifest', 'pwa.js'];

self.addEventListener('install', e => {
  // 브라우저 캐시를 거치지 않고 서버에서 새로 받아 저장 (GitHub Pages는 10분까지 예전 파일을 줄 수 있음)
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('bakchi-') && k !== CACHE && k !== FONTS).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 글꼴: 한 번 받으면 기기에 보관
  if (url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try { const res = await fetch(req); c.put(req, res.clone()); return res; }
      catch { return Response.error(); }
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // 앱 파일: 저장해 둔 것을 먼저 쓰고, 없으면 받아 온다
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(hit => hit ||
    fetch(req).catch(() => req.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
