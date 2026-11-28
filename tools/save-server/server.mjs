/**
 * MÁY GIỮ MÃ CHUYỂN MÁY — phần chạy trên máy chủ (chỉ dùng khi chạy thử / tự dựng máy chủ).
 *
 * Người chơi chọn kiểu “mã ngắn + máy chủ giữ hộ”: máy A đẩy ván lên, nhận mã 6 ký tự, máy B nhập mã là lấy về.
 *
 * Giao thức (rất nhỏ, cố ý):
 *   PUT  <base>/<mã hoặc rỗng>   thân là JSON bản lưu  →  { code, expires, day }
 *   GET  <base>/<mã>             →  { text, day, expires }
 *   health: GET <base>/_health   →  { ok: true, count }
 *
 * Bản phát trên GitHub Pages là trang tĩnh, KHÔNG chạy tệp này được ⇒ lúc đó game tự chuyển sang mã dài
 * (xem `src/core/machuyen.ts`). Tệp này không phụ thuộc thư viện nào để chép sang máy chủ nào cũng chạy.
 *
 * Lưu ở đâu: thư mục `MA_CHUYEN_DIR` (mặc định `tools/save-server/data`), mỗi mã một tệp JSON. Không cần
 * cơ sở dữ liệu; mã tự hết hạn sau `CODE_TTL_MS` và tệp hết hạn bị xoá khi có người dùng máy chủ.
 */
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, readdir, unlink, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const CODE_ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const LEN = 6;
const TTL = 7 * 24 * 60 * 60 * 1000;
const MAX = 2 * 1024 * 1024;
const DIR = resolve(process.env.MA_CHUYEN_DIR || 'tools/save-server/data');
const PORT = Number(process.env.PORT || 4317);

const clean = (s) => String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/[01OIL]/g, '');
const pick = () => Array.from({ length: LEN }, () => CODE_ABC[Math.floor(Math.random() * CODE_ABC.length)]).join('');

const cors = (res) => {
  res.setHeader('access-control-allow-origin', '*');
  res.setHeader('access-control-allow-methods', 'GET,PUT,OPTIONS');
  res.setHeader('access-control-allow-headers', 'content-type');
};
const json = (res, code, obj) => { cors(res); res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };

/** Dọn mã hết hạn — chạy mỗi lần có người gọi, đủ cho một máy chủ nhỏ. */
async function sweep() {
  let names = [];
  try { names = await readdir(DIR); } catch { return; }
  const now = Date.now();
  for (const n of names) {
    if (!n.endsWith('.json')) continue;
    try {
      const p = join(DIR, n), s = await stat(p);
      const j = JSON.parse(await readFile(p, 'utf8'));
      if (!j.expires || j.expires < now || s.size > MAX) await unlink(p);
    } catch { try { await unlink(join(DIR, n)); } catch { /* thôi */ } }
  }
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > MAX) throw Object.assign(new Error('too big'), { status: 413 });
    chunks.push(c);
  }
  return Buffer.concat(chunks).toString('utf8');
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://x');
  const parts = url.pathname.split('/').filter(Boolean);
  const i = parts.lastIndexOf('api');
  if (i < 0) { json(res, 404, { error: 'not found' }); return; }
  const rest = parts.slice(i + 2);           // bỏ "api" và "save"
  const raw = rest.length ? rest[rest.length - 1] : '';
  // Hỏi thăm: so trên chuỗi gốc (bộ lọc mã bỏ chữ L nên "HEALTH" sẽ thành "HEATH").
  if (req.method === 'GET' && /^_?health$/i.test(raw)) { json(res, 200, { ok: true }); return; }
  const id = clean(raw);
  if (req.method === 'OPTIONS') { cors(res); res.writeHead(204); res.end(); return; }
  await mkdir(DIR, { recursive: true });
  await sweep();

  if (req.method === 'PUT') {
    let text;
    try { text = await readBody(req); } catch (e) { json(res, e.status === 413 ? 413 : 400, { error: 'quá lớn' }); return; }
    if (!text) { json(res, 400, { error: 'thân rỗng' }); return; }
    let code = id.length === LEN ? id : pick();
    const expires = Date.now() + TTL;
    const day = (() => { try { return Number(JSON.parse(text).day) || 0; } catch { return 0; } })();
    await writeFile(join(DIR, code + '.json'), JSON.stringify({ code, expires, day, text }), 'utf8');
    json(res, 200, { code, expires, day });
    return;
  }

  if (req.method === 'GET' && id.length === LEN) {
    try {
      const j = JSON.parse(await readFile(join(DIR, id + '.json'), 'utf8'));
      if (j.expires < Date.now()) { await unlink(join(DIR, id + '.json')); json(res, 404, { error: 'hết hạn' }); return; }
      json(res, 200, { text: j.text, day: j.day || 0, expires: j.expires });
    } catch { json(res, 404, { error: 'không thấy mã' }); }
    return;
  }

  json(res, 404, { error: 'not found' });
});

server.listen(PORT, '0.0.0.0', () => console.log(`Máy giữ mã chuyển máy: http://0.0.0.0:${PORT}/api/save · dữ liệu ở ${DIR}`));
