// LƯỢT 76 — TRẢ LẠI GIAO DIỆN CŨ.
// Người chơi gửi ảnh chụp bản trên điện thoại rồi dặn: *“mình không muốn cái thanh ở trên, trả lại như cũ”*.
// Dải thanh trên cùng (tiền · giờ · ☰) và ngăn kéo của lượt 73–75 đã gỡ hẳn. Bài này canh:
//   1) không còn dấu vết dải thanh / ngăn kéo trong mã, CSS lẫn bảng Cài đặt;
//   2) hàng bảy nút nổi vẫn mở được mọi bảng;
//   3) hàng nút nằm TRÊN tấm nền của bảng, nên chạm vào nó lúc bảng đang mở phải có phản ứng — đổi bảng hoặc đóng.
import { describe, it, expect } from 'vitest';
import ui from '../src/ui/ui.ts?raw';
import types from '../src/game/ctx.ts?raw';
import panels from '../src/ui/panels.ts?raw';
// @ts-expect-error — bài kiểm thử chạy trên Node; dự án không cài @types/node cho phần game
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../src/ui/style.css', import.meta.url), 'utf8');

describe('bỏ dải thanh trên cùng', () => {
  it('không dựng lại thanh trên cùng hay ngăn kéo', () => {
    expect(ui).not.toContain("add('topbar'");
    expect(ui).not.toContain("add('drawer'");
    expect(css).not.toMatch(/#ui\.android/);
    expect(panels).not.toContain('acts.android');
  });

  it('bản lưu cũ còn khoá `android` thì bị dọn khi đọc lên', () => {
    // Máy nào từng bật kiểu Android vẫn còn `"android":true` trong localStorage — không dọn thì mã cũ đọc lại.
    expect(types).toContain('delete raw.android');
    expect(types).not.toContain('android: boolean');
  });

  it('hàng bảy nút nổi là chỗ duy nhất mở bảng', () => {
    for (const p of ['bag', 'book', 'map', 'phone', 'feedback', 'settings']) expect(ui).toContain(`data-p="${p}"`);
    expect((ui.match(/closest\('\[data-p\]'\)/g) ?? []).length).toBe(1);
  });
});

describe('bảng đang mở thì nằm TRÊN hàng nút', () => {
  it('#modal có z-index cao hơn #menub', () => {
    // Lượt 76 từng cho hàng nút nằm trên tấm nền bảng; bảng cao như Cài đặt bị hàng nút che mất mấy dòng chữ đầu
    // (ảnh probe `a77-2`). Lượt 77 đảo lại: bảng là trên cùng.
    const modalZ = Number((css.match(/#modal \{[^}]*z-index: (\d+)/) || [])[1] ?? 0);
    const menubZ = Number((css.match(/#menub \{[^}]*z-index: (\d+)/) || [])[1] ?? 0);
    expect(modalZ).toBeGreaterThan(menubZ);
  });

  it('bộ bắt [data-p] chỉ chạy khi đang chơi', () => {
    expect(ui).toContain("if (!b || ctx.mode !== 'play') return;");
    expect((ui.match(/closest\('\[data-p\]'\)/g) ?? []).length).toBe(1);
  });
});
