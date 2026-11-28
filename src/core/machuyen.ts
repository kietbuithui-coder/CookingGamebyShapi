/**
 * MÃ CHUYỂN MÁY — chuyển bản lưu sang máy khác bằng một mã 6 ký tự.
 *
 * Người chơi dặn: *“làm một cơ chế lưu đơn giản, đổi giữa các điện thoại”*, và chọn kiểu **mã ngắn + máy chủ
 * giữ hộ** (không phải chép–dán cả khối chữ dài).
 *
 * Cách chạy:
 *   • Máy A bấm “Mã của tôi” → đẩy bản lưu lên, nhận mã 6 ký tự (bỏ các chữ dễ lẫn: 0/O, 1/I).
 *   • Máy B bấm “Nhận ván” → nhập mã → kéo về, kiểm tra rồi cài vào máy.
 *
 * Máy chủ ở đâu:
 *   • Xem trước (preview) trên Arena: cùng một máy chủ Vite đang phục vụ game, xử lý `/api/save/<mã>`.
 *   • Bản phát trên GitHub Pages **không có** máy chủ riêng ⇒ mã 6 ký tự không dùng được. Lúc đó tự chuyển sang
 *     **mã dài**: nén bản lưu rồi mã hoá base64 — chép nguyên khối là xong, không cần mạng. Giao diện nói rõ
 *     đang ở chế độ nào để người chơi không tưởng game hỏng.
 *
 * Mã 6 ký tự KHÔNG phải mật khẩu: ai đoán trúng mã là lấy được ván. Vì vậy: mã tự hết hạn (mặc định 7 ngày),
 * mỗi mã chỉ giữ một ván, và người chơi xem được ngày hết hạn ngay trong bảng.
 */

export const CODE_LEN = 6;
/** Bảng chữ của mã: bỏ 0/O, 1/I/L (dễ đọc nhầm trên điện thoại). */
export const CODE_ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
/** Mã sống bao lâu kể từ lúc đẩy lên. */
export const CODE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** Bản lưu lớn hơn mức này thì máy chủ từ chối (điện thoại ít bộ nhớ, đừng để một mã ăn cả đĩa). */
export const MAX_BYTES = 2 * 1024 * 1024;

/** Bỏ khoảng trắng, gạch, chữ thường; đổi các chữ dễ lẫn sang dạng chuẩn. */
/** Bỏ dấu cách / gạch, đưa về chữ hoa, rồi bỏ những ký tự KHÔNG có trong bảng chữ (0 O 1 I L) — người chơi
 * chép mã từ tin nhắn hay bị lẫn mấy chữ đó. Không cắt ngắn: cắt ở đây thì một mã gõ thừa ký tự sẽ lặng lẽ
 * thành mã đúng. */
function chars(raw: string): string {
  return (raw || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/[01OIL]/g, '');
}

/** Mã đã làm sạch, cắt đúng 6 ký tự — dùng để gọi máy chủ. */
export function cleanCode(raw: string): string {
  return chars(raw).slice(0, CODE_LEN);
}

/** Mã có đúng dạng không: đúng 6 ký tự, toàn ký tự trong bảng chữ (thừa hay thiếu đều là sai). */
export function validCode(raw: string): boolean {
  const c = chars(raw);
  return c.length === CODE_LEN && [...c].every((ch) => CODE_ABC.includes(ch));
}

/** Sinh mã ngẫu nhiên từ nguồn ngẫu nhiên có thật (không dùng Math.random để hai máy không ra cùng mã). */
export function makeCode(rand: (n: number) => number = randomInt): string {
  let s = '';
  for (let i = 0; i < CODE_LEN; i++) s += CODE_ABC[rand(CODE_ABC.length) % CODE_ABC.length];
  return s;
}

/** Số ngẫu nhiên 0..n-1 — dùng crypto nếu có, không thì lùi về Math.random (máy cũ). */
function randomInt(n: number): number {
  try {
    const c = globalThis.crypto;
    if (c?.getRandomValues) { const a = new Uint32Array(1); c.getRandomValues(a); return a[0] % n; }
  } catch { /* trình duyệt không cho */ }
  return Math.floor(Math.random() * n);
}

/** Thời điểm hết hạn → câu người chơi đọc được. */
export function ttlText(leftMs: number): string {
  if (leftMs <= 0) return 'đã hết hạn';
  const d = Math.floor(leftMs / 86400000), h = Math.floor((leftMs % 86400000) / 3600000);
  if (d >= 1) return `còn ${d} ngày`;
  if (h >= 1) return `còn ${h} giờ`;
  return `còn ${Math.max(1, Math.ceil(leftMs / 60000))} phút`;
}

// ───────────────── mã dài (không cần máy chủ) ─────────────────

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function b64encode(bytes: Uint8Array): string {
  let out = '', i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + B64[n & 63];
  }
  const rest = bytes.length - i;
  if (rest === 1) { const n = bytes[i] << 16; out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + '=='; }
  else if (rest === 2) { const n = (bytes[i] << 16) | (bytes[i + 1] << 8); out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + '='; }
  return out;
}

function b64decode(s: string): Uint8Array {
  const clean = s.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0, buf = 0, bits = 0;
  for (const ch of clean) {
    const v = B64.indexOf(ch); if (v < 0) continue;
    buf = (buf << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out[o++] = (buf >> bits) & 0xff; }
  }
  return out.subarray(0, o);
}

const PREFIX = 'GHDP1:';

/** Nén chuỗi JSON thành mã dài (một dòng, không khoảng trắng) để chép tay / dán tin nhắn. */
export async function packLong(text: string): Promise<string> {
  const raw = new TextEncoder().encode(text);
  const cs = (globalThis as any).CompressionStream;
  if (!cs) return PREFIX + b64encode(raw);
  const stream = new Blob([raw]).stream().pipeThrough(new cs('deflate-raw'));
  const buf = new Uint8Array(await new Response(stream).arrayBuffer());
  return PREFIX + 'z' + b64encode(buf);
}

/** Giải mã dài; trả `null` nếu chuỗi hỏng (đừng ném lỗi ra giữa giao diện). */
export async function unpackLong(code: string): Promise<string | null> {
  const s = (code || '').replace(/\s+/g, '');
  if (!s.startsWith(PREFIX)) return null;
  const body = s.slice(PREFIX.length);
  try {
    if (body.startsWith('z')) {
      const ds = (globalThis as any).DecompressionStream;
      if (!ds) return null;
      const bytes = b64decode(body.slice(1));
      const stream = new Blob([bytes as unknown as BlobPart]).stream().pipeThrough(new ds('deflate-raw'));
      return await new Response(stream).text();
    }
    return new TextDecoder().decode(b64decode(body));
  } catch { return null; }
}

export const looksLong = (raw: string) => (raw || '').replace(/\s+/g, '').startsWith(PREFIX);

// ───────────────── máy chủ giữ mã ─────────────────

/** Địa chỉ máy chủ giữ mã — mặc định cùng máy chủ đang phục vụ game (proxy của Vite khi chạy thử). */
export function apiBase(): string {
  const w = globalThis as any;
  if (typeof w.__SAVE_API === 'string') return w.__SAVE_API;
  return './api/save';
}

/**
 * Máy chủ giữ mã có thật hay không. `null` = chưa biết (mới mở trang).
 *
 * Không thể đoán bằng giao thức: bản phát trên GitHub Pages cũng là `https:` nhưng là trang TĨNH, không có
 * `/api/save`. Vì vậy hỏi thật một lần lúc mở game (`checkServer`) rồi nhớ kết quả. Chưa biết thì vẫn cho hiện
 * nút ngắn — hỏng thì câu báo lỗi chỉ sang mã dài.
 */
let serverOk: boolean | null = null;
/** Đã hỏi máy chủ chưa (để giao diện biết đang “đang hỏi” hay đã có câu trả lời). */
export const serverKnown = () => serverOk !== null;
/** Dùng được mã ngắn không: chưa hỏi xong (`null`) thì cứ cho hiện, đã hỏi mà không có máy chủ thì thôi. */
export const canShorten = () => serverOk !== false;

/** Hỏi máy chủ xem có phần giữ mã không (gọi một lần lúc mở game). Trả về kết quả và nhớ lại. */
export async function checkServer(timeoutMs = 4000, fetchFn: typeof fetch = fetch): Promise<boolean> {
  if (typeof fetchFn !== 'function') { serverOk = false; return false; }
  try {
    const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ac ? setTimeout(() => ac.abort(), timeoutMs) : 0;
    const r = await fetchFn(`${apiBase()}/_health`, ac ? { signal: ac.signal } : undefined);
    if (t) clearTimeout(t);
    const j = r.ok ? await r.json() as { ok?: boolean } : null;
    serverOk = !!j?.ok;
  } catch { serverOk = false; }
  return serverOk === true;
}

export interface PushResult { code: string; expires: number; }
export interface PullResult { text: string; day: number; expires: number; }

/**
 * Đẩy bản lưu lên, nhận mã ngắn. `code` bỏ trống thì xin mã mới; truyền mã cũ thì cập nhật chính mã đó
 * (người chơi đang dùng dở một mã, muốn đẩy lại ván mới nhất mà không phải gửi mã mới cho máy kia).
 */
export async function pushShort(text: string, code?: string, fetchFn: typeof fetch = fetch): Promise<PushResult> {
  if (new TextEncoder().encode(text).length > MAX_BYTES) throw new Error('Bản lưu quá lớn để đẩy lên.');
  const r = await fetchFn(`${apiBase()}/${code && validCode(code) ? cleanCode(code) : ''}`, {
    method: 'PUT', headers: { 'content-type': 'text/plain; charset=utf-8' }, body: text,
  });
  if (!r.ok) throw new Error(r.status === 413 ? 'Bản lưu quá lớn.' : `Máy chủ không nhận (${r.status}).`);
  const j = await r.json() as { code?: string; expires?: number };
  if (!j.code) throw new Error('Máy chủ trả lời thiếu mã.');
  return { code: j.code, expires: j.expires ?? Date.now() + CODE_TTL_MS };
}

/** Kéo ván về theo mã. Ném lỗi có câu tiếng Việt để giao diện hiện thẳng. */
export async function pullShort(code: string, fetchFn: typeof fetch = fetch): Promise<PullResult> {
  if (!validCode(code)) throw new Error('Mã phải đúng 6 ký tự (chữ và số).');
  const r = await fetchFn(`${apiBase()}/${cleanCode(code)}`, { method: 'GET' });
  if (r.status === 404) throw new Error('Không thấy mã này — có thể đã hết hạn hoặc gõ nhầm.');
  if (!r.ok) throw new Error(`Máy chủ không trả lời (${r.status}).`);
  const j = await r.json() as { text?: string; day?: number; expires?: number };
  if (!j.text) throw new Error('Mã này không có ván nào.');
  return { text: j.text, day: j.day ?? 0, expires: j.expires ?? Date.now() + CODE_TTL_MS };
}
