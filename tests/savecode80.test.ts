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
import {
  SAVE_CODE_PREFIX, SAVE_CODE_SUM_LEN, SAVE_PREFIX_RE, encodeSaveCode, decodeSaveCode, saveCodeInfo, saveCodeSum,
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
    expect(back.cash).toBe(g.cash);
    expect(back.day).toBe(g.day);
    expect(back.bag.length).toBe(g.bag.length);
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
