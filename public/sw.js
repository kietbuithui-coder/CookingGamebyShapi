/* Gánh Hàng Đường Phố — service worker cho chơi offline.
 *
 * Nguyên tắc: sau lần mở đầu tiên (khi còn mạng), toàn bộ vỏ game được lưu lại, nên những lần sau mở
 * máy bay / mất 4G vẫn vào được và chơi tiếp từ chỗ đã lưu (tiến trình nằm trong localStorage, không
 * cần mạng để đọc).
 *
 * Chiến lược:
 *  · Tài nguyên có hàm băm trong tên (assets/index-abc123.js) → "tải trước, rơi về bộ nhớ đệm": mở
 *    mạng trước cho tươi, mất mạng thì trả bản đã lưu. Không bao giờ cũ vì tên đã đổi theo nội dung.
 *  · Trang (index.html, ./) → "mạng trước, rơi về bộ nhớ đệm": luôn mở bản mới nhất khi có mạng, mất
 *    mạng mới dùng bản đã lưu. (Bản v1 làm ngược lại: ưu tiên bản lưu nên điện thoại kẹt mãi ở bản cũ.)
 *  · Mọi thứ khác (icon, font, manifest) → bộ nhớ đệm trước, thiếu thì tải rồi lưu.
 */
const VERSION = 'ganhhang-v2';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // Từng tệp một: một tệp lỗi (ví dụ thiếu icon) không được làm hỏng cả lần cài.
    await Promise.all(SHELL.map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Chỉ dọn bộ đệm CỦA GAME NÀY: cùng tên miền có thể có dự án khác (GitHub Pages dùng chung tên miền
    // cho cả tài khoản), xoá hết là xoá luôn bộ nhớ offline của họ.
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n !== VERSION && n.indexOf('ganhhang') === 0)
      .map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

/** Trang thì ưu tiên bản đã lưu (mở tức thì); tài nguyên khác ưu tiên mạng để luôn đúng bản mới. */
const isPage = (url) => url.pathname.endsWith('/') || url.pathname.endsWith('.html');

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // không đụng vào tài nguyên bên ngoài

  if (isPage(url)) {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      // Có mạng thì LUÔN lấy trang mới: bản đóng gói mới trỏ sang tệp JS mới, đúng với HTML mới.
      try {
        const res = await fetch(req, { cache: 'no-store' });
        if (res.ok) { cache.put(req, res.clone()); cache.put(new Request('./index.html'), res.clone()); }
        return res;
      } catch {
        const hit = (await cache.match(req)) || (await cache.match('./index.html'));
        return hit || new Response('Ngoại tuyến và chưa có bản lưu. Hãy mở game một lần khi có mạng.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    // Tên tệp đã có hàm băm theo nội dung: cứ lấy bản trên mạng là bản đúng, chỉ khi mất mạng mới dùng bản lưu.
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch {
      const hit = await cache.match(req);
      return hit || new Response('', { status: 504 });
    }
  })());
});

/* Trang có thể xin lưu sẵn toàn bộ tệp đang dùng (nút "Chơi offline" trong Cài đặt). */
self.addEventListener('message', (e) => {
  if (e.data?.type !== 'cache-all' || !Array.isArray(e.data.urls)) return;
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await Promise.all(e.data.urls.map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    const n = (await cache.keys()).length;
    (await self.clients.matchAll({ includeUncontrolled: true })).forEach((c) => c.postMessage({ type: 'offline-ready', n }));
  })());
});
