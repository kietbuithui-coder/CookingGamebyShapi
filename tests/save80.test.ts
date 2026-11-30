// LƯỢT 80 (sửa 11) — “có chức năng lưu game chưa sao hong thấy”.
//
// Game vẫn tự lưu từ lâu (`localStorage` + tự lưu sau mỗi việc quan trọng, chậm nhất 45 giây, và lưu khi
// đóng tab), nhưng KHÔNG chỗ nào nói cho người chơi biết: không có chữ “đã lưu”, màn hình chính chỉ có
// nút “Chơi tiếp” trơ trọi, Cài đặt thì chỉ có nút xoá bản lưu. Bài này canh bốn thứ vừa thêm:
// nháy “Đã lưu” trên HUD, mốc lưu ghi kèm bản lưu, màn hình chính ghi ngày/giờ, và cảnh báo khi trình
// duyệt chặn lưu (chế độ ẩn danh) — vì đó là trường hợp duy nhất “lưu mà không thấy”.
import { describe, it, expect } from 'vitest';
// @ts-expect-error — chỉ dùng trong test
import { readFileSync } from 'node:fs';
import { SAVE_KEY, SAVE_META_KEY } from '../src/game/ctx';

const main = readFileSync('src/main.ts', 'utf8');
const ui = readFileSync('src/ui/ui.ts', 'utf8');
const panels = readFileSync('src/ui/panels.ts', 'utf8');
const css = readFileSync('src/ui/style.css', 'utf8');
const ctxSrc = readFileSync('src/game/ctx.ts', 'utf8');

describe('lưu game phải NHÌN THẤY được', () => {
  it('bản lưu ghi kèm mốc lưu, ngày và giờ trong game', () => {
    expect(SAVE_KEY).toBe('ganhhang.save.v1');
    expect(SAVE_META_KEY).toBe('ganhhang.savemeta.v1');
    expect(ctxSrc).toContain('export interface SaveMeta { at: number; day: number; hour: number; cash: number }');
    expect(main).toContain('localStorage.setItem(SAVE_META_KEY, JSON.stringify(meta))');
    expect(main).toContain('ctx.lastSaveAt = meta.at;');
    expect(ctxSrc).toContain('saveMeta?(): SaveMeta | null;');
  });

  it('lưu xong nháy chữ “Đã lưu” trên HUD', () => {
    expect(ui).toContain("add('saved', '<b>Đã lưu</b>', 'chip hide');");
    expect(ui).toContain('saveFlash() {');
    expect(ui).toMatch(/this\.saveT = window\.setTimeout\(\(\) => el\.classList\.add\('hide'\), 1400\);/);
    expect(main).toContain('ui.saveFlash();');
    expect(css).toContain('#saved {');
  });

  it('màn hình chính ghi “Chơi tiếp — Ngày N, mấy giờ” chứ không chỉ “Chơi tiếp”', () => {
    expect(main).toContain('Chơi tiếp${meta ? ` — Ngày ${meta.day + 1}, ${meta.hour} giờ` : \'\'}');
    expect(main).toContain('const readMeta = (): SaveMeta | null =>');
    expect(main).toContain('ctx.saveMeta = readMeta;');
  });

  it('Cài đặt in mốc lưu và có nút “Lưu ngay” ngay trong mục bản lưu', () => {
    expect(panels).toContain('id="saveinfo-v"');
    expect(panels).toContain('Đã lưu ${new Date(meta.at).toLocaleTimeString');
    expect(panels).toContain('Chưa lưu lần nào trong phiên này');
    expect(panels).toMatch(/<button class="btn green" data-a="save">Lưu ngay<\/button>/);
  });

  it('trình duyệt CHẶN lưu thì nói thẳng, không im lặng mất tiến trình', () => {
    expect(main).toContain('Trình duyệt đang CHẶN lưu trên máy này');
    expect(main).toMatch(/catch \{\s*\n\s*if \(!saveBlocked\)/);
  });

  it('Ctrl/⌘ + S lưu ngay và báo, và xoá bản lưu thì xoá luôn mốc lưu', () => {
    expect(main).toContain("e.key.toLowerCase() !== 's'");
    expect(main).toContain("ctx.save('phim tat');");
    expect(main).toContain('localStorage.removeItem(SAVE_META_KEY);');
  });

  it('vẫn tự lưu như cũ: sau việc quan trọng 2 giây, chậm nhất 45 giây, và khi ẩn tab', () => {
    expect(main).toContain('if ((dirty && saveT > 2) || saveT > 45) ctx.save();');
    expect(main).toContain('document.addEventListener(\'visibilitychange\', () => { if (document.hidden) ctx.save(); });');
    expect(main).toContain("window.addEventListener('pagehide', () => ctx.save());");
  });
});
