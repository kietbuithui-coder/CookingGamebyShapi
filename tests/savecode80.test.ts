// LƯỢT 80 (sửa 12) — “làm mã để lưu game chuyển đổi thiết bị”.
//
// Bản lưu nằm trong `localStorage` của từng trình duyệt nên mở game ở máy khác là mất tiến trình. Nay có
// **mã lưu**: bọc cả bản lưu thành một chuỗi chữ (`GHDP1` + kiểu nén + thân base64url + 8 ký tự kiểm tra)
// để chép sang máy khác. Bài này canh phần luật của mã — mãi mãi phải: đọc lại được đúng bản lưu, báo rõ
// khi thiếu ký tự, chịu được dấu cách/xuống dòng khi dán, và không nhận mã của game khác.
import { describe, it, expect } from 'vitest';
// @ts-expect-error — chỉ dùng trong test
import { readFileSync } from 'node:fs';
import { newGame } from '../src/sim/state';
import { migrate } from '../src/sim/state';
import {
  SAVE_CODE_PREFIX, SAVE_CODE_SUM_LEN, SAVE_PREFIX_RE, encodeSaveCode, decodeSaveCode, saveCodeInfo, saveCodeSum,
  packSave, unpackSave, SAVE_PACK_V,
} from '../src/sim/savecode';

const g = newGame(424242, 'chị');

describe('mã lưu: bọc – đọc lại', () => {
  it('mã có tiền tố, kiểu nén và mã kiểm tra đúng định dạng', async () => {
    const code = await encodeSaveCode(g);
    expect(code.startsWith(SAVE_CODE_PREFIX)).toBe(true);
    expect(code).toMatch(new RegExp(`^${SAVE_PREFIX_RE}$`));
    expect(code.split('.').pop()).toHaveLength(SAVE_CODE_SUM_LEN);
    expect(code).not.toMatch(/[+/=]/);                       // base64url: dán vào đâu cũng không bị cắt
  });

  it('gói rồi mở ra đúng y bản lưu cũ', async () => {
    const code = await encodeSaveCode(g);
    const r = await decodeSaveCode(code);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const back = JSON.parse(r.json);
    expect(back.seed).toBe(g.seed);
    expect(back.ac).toBe(g.ac);
    expect(back.cash).toBe(g.cash);
    expect(back.day).toBe(g.day);
    expect(back.bag.length).toBe(g.bag.length);
    // Bảng công thức vẫn đủ 61 món sau khi mở gói (phần giống mặc định được ghép lại từ `newGame`).
    expect(Object.keys(back.rec).length).toBe(Object.keys(g.rec).length);
  });

  it('chép sang máy khác thì nén lại cho ngắn: mã ngắn hơn JSON thô', async () => {
    const json = JSON.stringify(g);
    const code = await encodeSaveCode(g);
    expect(code.length).toBeLessThan(json.length);
    const info = saveCodeInfo(code);
    expect(info.chars).toBe(code.length);
    expect(info.zipped).toBe(code[SAVE_CODE_PREFIX.length] === 'z');
  });

  it('dán kèm khoảng trắng, xuống dòng (tin nhắn tự chèn) vẫn đọc được', async () => {
    const code = await encodeSaveCode(g);
    const messy = `  ${code.slice(0, 40)}\n${code.slice(40, 90)} ${code.slice(90)}  `;
    const r = await decodeSaveCode(messy);
    expect(r.ok).toBe(true);
  });
});

describe('mã lưu: báo lỗi rõ ràng thay vì nạp bản hỏng', () => {
  it('thiếu một ký tự (bị cắt) thì báo mã không khớp, không nạp', async () => {
    const code = await encodeSaveCode(g);
    const cut = code.slice(0, code.length - 12);
    const r = await decodeSaveCode(cut);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.err).toMatch(/cắt|sai\/thiếu/);
  });

  it('sửa một ký tự ở thân mã thì mã kiểm tra không khớp', async () => {
    const code = await encodeSaveCode(g);
    const i = Math.floor(code.length / 2);
    const bad = code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1);
    const r = await decodeSaveCode(bad);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.err).toMatch(/kiểm tra|sai\/thiếu/);
  });

  it('mã của game khác hoặc mã rỗng thì nói thẳng', async () => {
    expect((await decodeSaveCode('')).ok).toBe(false);
    const other = await decodeSaveCode('ABCD1z.abc.12345678');
    expect(other.ok).toBe(false);
    if (other.ok) return;
    expect(other.err).toContain(SAVE_CODE_PREFIX);
  });

  it('mã kiểm tra là hàm băm FNV-1a ổn định (đổi một ký tự là đổi mã)', () => {
    expect(saveCodeSum('abc')).toBe(saveCodeSum('abc'));
    expect(saveCodeSum('abc')).not.toBe(saveCodeSum('abd'));
    expect(saveCodeSum('abc')).toHaveLength(SAVE_CODE_SUM_LEN);
  });
});

describe('dây nối vào giao diện', () => {
  const panels = readFileSync('src/ui/panels.ts', 'utf8');
  const main = readFileSync('src/main.ts', 'utf8');

  it('Cài đặt có nút mở bảng mã lưu, bảng có ô dán + nút Sao chép / Nạp mã', () => {
    expect(panels).toContain('Xuất / nhập mã lưu (chuyển máy)');
    expect(panels).toContain('data-a="scCopy"');
    expect(panels).toContain('data-a="scPaste"');
    expect(panels).toContain('id="sc-text"');
    expect(panels).toContain("scOpen: () => { saveCodeText = ''; saveCodeMsg = ''; ui.panel('savecode'); }");
  });

  it('nạp mã đi qua `migrate` rồi vào ván ngay (bản lưu cũ vẫn đọc được)', () => {
    expect(main).toContain('ctx.importSave = (data: unknown): string | null => {');
    expect(main).toContain('g2 = migrate(data as any);');
    expect(main).toContain("ctx.save('nhap ma');");
    expect(main).toContain('ctx.exportSave = () => JSON.stringify(ctx.g);');
  });
});

describe('mã ngắn (sửa 13): “cho mã ngắn tí”', () => {
  it('ván mới tinh gần như không có gì để gửi ⇒ mã chỉ vài chục ký tự', async () => {
    const fresh = newGame(777001, 'anh');
    const code = await encodeSaveCode(fresh);
    expect(code.length).toBeLessThan(140);
    const r = await decodeSaveCode(code);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const back = migrate(JSON.parse(r.json))!;
    expect(back.seed).toBe(fresh.seed);
    expect(back.cash).toBe(fresh.cash);
  });

  it('ván giữa game: mã vẫn dưới 800 ký tự (trước đây ~2.000) và nạp lại đúng tiến trình', async () => {
    const mid = newGame(424242, 'chị') as any;
    mid.day = 12; mid.cash = 486500; mid.min = 865;
    mid.st = { hunger: 41, thirst: 66, energy: 73, health: 88, hygiene: 55, mood: 61 };
    mid.bag = [{ id: 'heo', n: 6, q: 0.92, cost: 42000 }];
    mid.stall = { ...mid.stall, tier: 3, open: true, cond: 82, fuel: 44 };
    for (const id of ['banh_trang_tron', 'bap_nuong']) { mid.rec[id].on = true; mid.rec[id].made = 140; mid.rec[id].price = 18000; }
    mid.met = { ba_nam: 2, chu_ba: 3 };
    mid.hist = Array.from({ length: 6 }, (_, i) => ({ ...mid.led, day: i }));
    const code = await encodeSaveCode(mid);
    expect(code.length).toBeLessThan(800);
    const r = await decodeSaveCode(code);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const back = migrate(JSON.parse(r.json))! as any;
    expect(back.day).toBe(12);
    expect(back.cash).toBe(486500);
    expect(back.bag[0].id).toBe('heo');
    expect(back.rec['banh_trang_tron'].made).toBe(140);
    expect(back.stall.tier).toBe(3);
    expect(back.met.ba_nam).toBe(2);
    expect(back.hist.length).toBe(6);
  });

  it('gói chỉ chứa phần khác mặc định; mở gói ra thì bằng bản lưu gốc', () => {
    const g2 = newGame(123, 'anh') as any;
    g2.cash = 99999; g2.rec['tra_da'].price = 7000;
    const pack = packSave(g2);
    expect(pack.p).toBe(SAVE_PACK_V);
    expect(Object.keys(pack.d.rec)).toEqual(['tra_da']);       // chỉ gửi dòng lệch, không gửi cả 61 dòng
    expect(pack.d.rec.tra_da.price).toBe(7000);
    expect(pack.d.cash).toBe(99999);
    const back = unpackSave(pack) as any;
    expect(back.cash).toBe(99999);
    expect(back.rec['tra_da'].price).toBe(7000);
    expect(back.rec['tra_da'].known).toBe(g2.rec['tra_da'].known);   // phần mặc định vẫn còn
    expect(Object.keys(back.rec).length).toBe(61);
  });

  it('mã đời đầu (cả bản lưu, không có gói) vẫn nạp được', async () => {
    const raw = JSON.stringify(newGame(555, 'anh'));
    const b64u = btoa(String.fromCharCode(...new TextEncoder().encode(raw)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const legacy = `${SAVE_CODE_PREFIX}r.${b64u}.${saveCodeSum(b64u)}`;
    const r = await decodeSaveCode(legacy);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(JSON.parse(r.json).seed).toBe(555);
  });
});
