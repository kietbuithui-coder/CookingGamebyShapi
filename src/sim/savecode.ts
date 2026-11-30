// MÃ LƯU GAME — chuyển bản lưu sang máy khác (lượt 80, sửa 12).
//
// Người chơi dặn: *“làm mã để lưu game chuyển đổi thiết bị”*. Bản lưu nằm trong `localStorage` của từng
// trình duyệt, nên mở game trên máy khác là mất tiến trình. Nay có **mã lưu**: bọc cả bản lưu thành một
// chuỗi chữ để chép sang máy khác (gửi qua tin nhắn, ghi ra giấy, hay chép vào tệp).
//
// Định dạng: `GHDP1` + `z` (có nén gzip) hoặc `r` (không nén) + `.` + thân mã base64url + `.` + 8 ký tự
// kiểm tra. Ví dụ: `GHDP1z.H4sIAAAA....a1b2c3d4`.
//
// **Mã ngắn (lượt 80 sửa 13)** — người chơi kêu *“cho mã ngắn tí”*: bản lưu thô 5.900 ký tự JSON, riêng
// bảng `rec` (61 công thức × `{known,price,on,made,best}`) đã 4.300 ký tự và phần lớn vẫn đúng như mặc
// định. Nên trước khi nén, mã chỉ chứa **phần khác mặc định**: dựng lại `newGame(seed, ac)` rồi so từng
// khoá, bỏ khoá nào giống hệt mặc định, số lẻ quá 2 chữ số thì làm tròn. Ván mới tinh ⇒ mã gần như rỗng;
// ván giữa game thường còn ~vài trăm ký tự. Khi nạp, `migrate()` ghép phần khác vào bộ mặc định của máy
// đang chạy — nên mã của bản cũ vẫn lên được, và công thức nào máy kia có mà mã không nhắc thì giữ mặc định.
//
// - **Nén**: trình duyệt nào có `CompressionStream` (Chrome 80+, Safari 16.4+, Firefox 113+) thì bản lưu
//   ~6–30 KB co lại còn vài KB — đủ ngắn để dán vào tin nhắn. Không có thì gửi thẳng (dài hơn nhưng vẫn
//   đúng).
// - **Chỉ dùng chữ, số, `-`, `_`** (base64url) nên không bị tin nhắn hay ô nhập nào cắt mất ký tự; mã
//   dán vào có xuống dòng, có khoảng trắng cũng đọc được.
// - **Kiểm tra**: 8 ký tự cuối là mã băm FNV-1a của thân mã. Chép thiếu một ký tự là báo “mã bị cắt”
//   ngay, chứ không nạp vào một bản lưu hỏng rồi làm vỡ game.
//
// Phần này thuần JavaScript (không đụng DOM, không đụng Three.js) nên test Node chạy được.

import { newGame } from './state';

/** Tiền tố nhận dạng mã lưu của game này (đổi số là đổi định dạng). */
export const SAVE_CODE_PREFIX = 'GHDP1';
/** Mẫu thân mã (dùng chung cho test và bộ đọc): `GHDP1<z|r>.<thân>.<8 ký tự kiểm tra>`. */
export const SAVE_PREFIX_RE = `${SAVE_CODE_PREFIX}[zr]\\.[A-Za-z0-9_-]+\\.[0-9a-f]{8}`;
/** Số ký tự kiểm tra ở cuối mã. */
export const SAVE_CODE_SUM_LEN = 8;

/** FNV-1a 32 bit — đủ bắt lỗi chép thiếu/thừa ký tự, không phải mã bảo mật. */
export function saveCodeSum(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(SAVE_CODE_SUM_LEN, '0');
}

function bytesToB64u(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64uToBytes(t: string): Uint8Array {
  const p = t.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(p + '='.repeat((4 - (p.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const hasCompression = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

async function gzip(b: Uint8Array): Promise<Uint8Array> {
  const s = new Blob([b as unknown as BlobPart]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

async function gunzip(b: Uint8Array): Promise<Uint8Array> {
  const s = new Blob([b as unknown as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

/** Phiên bản gói: 2 = chỉ chứa phần khác mặc định (mã ngắn); vắng mặt = bản lưu đầy đủ của mã đời đầu. */
export const SAVE_PACK_V = 2;

const isPlain = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
/** Làm tròn số lẻ về 2 chữ số (toạ độ, chất lượng món…) — sai số 1 cm không ai thấy, mà mã ngắn hơn nhiều. */
const roundNum = (v: number) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : v);
function roundDeep(v: any): any {
  if (typeof v === 'number') return roundNum(v);
  if (Array.isArray(v)) return v.map(roundDeep);
  if (isPlain(v)) { const o: any = {}; for (const k of Object.keys(v)) o[k] = roundDeep(v[k]); return o; }
  return v;
}
/** So `cur` với mặc định `base`: trả `undefined` nếu giống hệt, ngược lại trả phần cần ghi. */
function diffValue(base: any, cur: any): any {
  if (isPlain(base) && isPlain(cur)) {
    const out: any = {};
    for (const k of Object.keys(cur)) {
      const d = diffValue(base[k], cur[k]);
      if (d !== undefined) out[k] = d;
    }
    return Object.keys(out).length ? out : undefined;
  }
  if (Array.isArray(base) && Array.isArray(cur)) return JSON.stringify(base) === JSON.stringify(cur) ? undefined : cur;
  if (cur === undefined) return undefined;
  return base === cur ? undefined : cur;
}
/** Ghép phần khác (`d`) vào mặc định (`base`) — dùng khi nạp mã. */
function mergeValue(base: any, d: any): any {
  if (d === undefined) return base;
  if (isPlain(base) && isPlain(d)) {
    const out: any = { ...base };
    for (const k of Object.keys(d)) out[k] = mergeValue(base[k], d[k]);
    return out;
  }
  return d;
}

/**
 * Bản lưu → gói gọn: chỉ giữ phần khác mặc định của cùng seed + giới tính. Đây là thứ được nén thành mã.
 */
export function packSave(g: any): { p: number; s: number; a: 'anh' | 'chị'; d: any } {
  const seed = typeof g?.seed === 'number' ? g.seed : 1;
  const ac: 'anh' | 'chị' = g?.ac === 'chị' ? 'chị' : 'anh';
  const base = roundDeep(newGame(seed, ac));
  const cur = roundDeep(g ?? {});
  return { p: SAVE_PACK_V, s: seed, a: ac, d: diffValue(base, cur) ?? {} };
}

/**
 * Gói gọn → bản lưu đầy đủ (để `migrate()` xử lý tiếp). Mã đời đầu (không có `p`) là cả bản lưu, trả nguyên.
 */
export function unpackSave(pack: any): any {
  if (!isPlain(pack) || pack.p !== SAVE_PACK_V) return pack;
  const seed = typeof pack.s === 'number' ? pack.s : 1;
  const ac: 'anh' | 'chị' = pack.a === 'chị' ? 'chị' : 'anh';
  return mergeValue(newGame(seed, ac), pack.d ?? {});
}

/**
 * Bọc bản lưu (đối tượng `Game` hoặc chuỗi JSON của nó) thành mã chuyển máy.
 * Không ném lỗi: `CompressionStream` hỏng thì tự rơi về bản không nén.
 */
export async function encodeSaveCode(save: unknown): Promise<string> {
  // Chuỗi JSON (hoặc đối tượng) đều được: đọc ra đối tượng rồi gói lại cho ngắn.
  let obj: any = save;
  if (typeof save === 'string') { try { obj = JSON.parse(save); } catch { obj = null; } }
  const json = JSON.stringify(obj && typeof obj === 'object' ? packSave(obj) : save);
  const raw = new TextEncoder().encode(json);
  let kind = 'r';
  let bytes: Uint8Array<ArrayBufferLike> = raw;
  if (hasCompression()) {
    try { const z = await gzip(raw); if (z.length < raw.length) { bytes = z; kind = 'z'; } } catch { /* để nguyên bản không nén */ }
  }
  const body = bytesToB64u(bytes);
  return `${SAVE_CODE_PREFIX}${kind}.${body}.${saveCodeSum(body)}`;
}

/** Kết quả đọc mã: hoặc dữ liệu bản lưu, hoặc câu giải thích vì sao không đọc được. */
export type SaveCodeResult = { ok: true; json: string } | { ok: false; err: string };

/**
 * Đọc mã chuyển máy. Chịu được mã bị dán kèm khoảng trắng/xuống dòng; báo rõ khi thiếu ký tự,
 * sai tiền tố hoặc sai mã kiểm tra.
 */
export async function decodeSaveCode(code: string): Promise<SaveCodeResult> {
  const t = (code ?? '').replace(/\s+/g, '');
  if (!t) return { ok: false, err: 'Chưa dán mã nào.' };
  if (!t.startsWith(SAVE_CODE_PREFIX)) return { ok: false, err: `Mã không phải của game này (phải bắt đầu bằng “${SAVE_CODE_PREFIX}”).` };
  const kind = t[SAVE_CODE_PREFIX.length];
  const rest = t.slice(SAVE_CODE_PREFIX.length + 1);
  if (kind !== 'z' && kind !== 'r') return { ok: false, err: 'Mã lạc hậu (không rõ kiểu nén) — hãy xuất mã mới trên máy cũ.' };
  const m = /^\.([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/.exec(rest);
  if (!m) {
    return { ok: false, err: 'Mã bị cắt hoặc dán thiếu — mã đầy đủ có dạng “GHDP1z.<thân mã>.<8 ký tự kiểm tra>”.' };
  }
  const [, body, sum] = m;
  if (saveCodeSum(body) !== sum) return { ok: false, err: 'Mã bị sai/thiếu ký tự (kiểm tra không khớp) — chép lại đầy đủ nhé.' };
  let bytes = b64uToBytes(body);
  if (kind === 'z') {
    if (!hasCompression()) return { ok: false, err: 'Trình duyệt này không giải nén được mã — mở game trên Chrome/Safari/Firefox mới hơn.' };
    try { bytes = await gunzip(bytes); } catch { return { ok: false, err: 'Mã nén bị hỏng — chép lại đầy đủ nhé.' }; }
  }
  const json = new TextDecoder().decode(bytes);
  let packed: any;
  try { packed = JSON.parse(json); } catch { return { ok: false, err: 'Nội dung mã không phải bản lưu của game.' }; }
  const full = unpackSave(packed);
  if (!full || typeof full !== 'object' || typeof full.day !== 'number') {
    return { ok: false, err: 'Nội dung mã không phải bản lưu của game.' };
  }
  return { ok: true, json: JSON.stringify(full) };
}

/** Thông tin ngắn để hiện cạnh ô mã: dài bao nhiêu ký tự, có nén không. */
export function saveCodeInfo(code: string): { chars: number; zipped: boolean } {
  return { chars: code.length, zipped: code.startsWith(`${SAVE_CODE_PREFIX}z`) };
}
