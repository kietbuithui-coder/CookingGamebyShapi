import { defineConfig, type Plugin } from 'vitest/config';

/**
 * MÁY GIỮ MÃ CHUYỂN MÁY ngay trong máy chủ chạy thử (`npm run dev` / `vite preview`).
 *
 * Người chơi chọn kiểu “mã ngắn 6 ký tự + máy chủ giữ hộ” để chuyển ván giữa hai điện thoại. Bản phát trên
 * GitHub Pages là trang tĩnh nên không có phần này — lúc đó game tự chuyển sang mã dài (xem
 * `src/core/machuyen.ts`). Ở đây để bản xem trước trên Arena dùng được đúng cơ chế người chơi đã chọn.
 *
 * Giao thức: PUT /api/save[/<mã>] (thân là JSON bản lưu) → { code, expires } · GET /api/save/<mã> → { text }.
 * Dữ liệu nằm trong bộ nhớ tiến trình của máy chủ — khởi động lại là mất, đúng ý “mã tạm để chuyển máy”.
 */
export function saveStash(): Plugin {
  const CODE_ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', LEN = 6, TTL = 7 * 24 * 60 * 60 * 1000, MAX = 2 * 1024 * 1024;
  const store = new Map<string, { text: string; expires: number; day: number }>();
  const clean = (s: string) => (s || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/[01OIL]/g, '');
  const pick = () => Array.from({ length: LEN }, () => CODE_ABC[Math.floor(Math.random() * CODE_ABC.length)]).join('');
  const sweep = () => { const now = Date.now(); for (const [k, v] of store) if (v.expires < now) store.delete(k); };
  const send = (res: any, code: number, obj: unknown) => {
    res.statusCode = code;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    res.end(JSON.stringify(obj));
  };
  return {
    name: 'ganh-hang-ma-chuyen-may',
    configureServer(server) { server.middlewares.use(handle); },
    configurePreviewServer(server) { server.middlewares.use(handle); },
  };
  function handle(req: any, res: any, next: () => void) {
    const url = new URL(req.url || '/', 'http://x');
    const m = /.*\/api\/save(?:\/([^/]*))?\/?$/.exec(url.pathname);
    if (!m) { next(); return; }
    sweep();
    const raw = m[1] || '';
    // Hỏi thăm máy chủ: kiểm trên chuỗi GỐC — bộ lọc mã bỏ luôn chữ L nên "HEALTH" biến thành "HEATH".
    if (req.method === 'GET' && /^_?health$/i.test(raw)) { send(res, 200, { ok: true, count: store.size }); return; }
    const id = clean(raw);
    if (req.method === 'GET' && id.length === LEN) {
      const v = store.get(id);
      if (!v) { send(res, 404, { error: 'không thấy mã' }); return; }
      send(res, 200, { text: v.text, day: v.day, expires: v.expires });
      return;
    }
    if (req.method === 'PUT') {
      let body = '';
      req.on('data', (c: { toString: (e: string) => string }) => {
        body += c.toString('utf8');
        if (body.length > MAX) { send(res, 413, { error: 'quá lớn' }); req.destroy(); }
      });
      req.on('end', () => {
        if (!body) { send(res, 400, { error: 'thân rỗng' }); return; }
        const code = id.length === LEN ? id : pick();
        const expires = Date.now() + TTL;
        let day = 0; try { day = Number(JSON.parse(body).day) || 0; } catch { /* không phải JSON thì vẫn giữ */ }
        store.set(code, { text: body, expires, day });
        send(res, 200, { code, expires, day });
      });
      return;
    }
    send(res, 404, { error: 'not found' });
  }
}

// base './' để game chạy được ở mọi đường dẫn con (GitHub Pages, thư mục bất kỳ).
export default defineConfig({
  base: './',
  plugins: [saveStash()],
  server: { host: '0.0.0.0', allowedHosts: true },
  preview: { host: '0.0.0.0', allowedHosts: true },
  build: { target: 'es2020', chunkSizeWarningLimit: 2000, assetsInlineLimit: 0 },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
