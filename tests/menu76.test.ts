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

describe('chạm hàng nút khi bảng đang mở', () => {
  it('chạm đúng nút đang mở thì đóng, chạm nút khác thì đổi sang bảng đó', () => {
    // Hàng nút có z-index 5, nằm TRÊN tấm nền #modal ⇒ người chơi vẫn chạm được lúc bảng mở. Trước đây chỗ này
    // lặng thinh vì `ctx.mode` đã là 'panel', người chơi tưởng nút hỏng.
    expect(ui).toContain("if (this.modalName === p) { this.closePanel(); return; }");
    expect(ui).toContain("ctx.sound.play('ui'); this.panel(p);");
    expect(ui).toContain("if (ctx.mode !== 'panel' || !TABS_CLOSE.includes(p)) return;");
  });
});
