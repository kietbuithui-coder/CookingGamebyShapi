// LƯỢT 73 → LƯỢT 76: GIAO DIỆN KIỂU ANDROID ĐÃ ĐƯỢC GỠ HẲN.
// Lượt 73 người chơi dặn *“cập nhật giao diện gọn kiểu Android”* ⇒ có dải thanh trên cùng + ngăn kéo ☰. Lượt 76
// người chơi xem ảnh chụp bản chạy trên điện thoại rồi dặn *“mình không muốn cái thanh ở trên, trả lại như cũ”* ⇒
// gỡ hẳn. Bài này giữ lại tên tệp cũ nhưng nay canh CHIỀU NGƯỢC LẠI: dải thanh và ngăn kéo không được mọc lại,
// và bảy nút nổi phải có mặt ở mọi máy.
import { describe, it, expect } from 'vitest';
import ui from '../src/ui/ui.ts?raw';
import types from '../src/game/ctx.ts?raw';
import panels from '../src/ui/panels.ts?raw';
// @ts-expect-error — bài kiểm thử chạy trên Node; dự án không cài @types/node cho phần game
import { readFileSync } from 'node:fs';
// `?raw` không nhận tệp .css (Vite trả chuỗi rỗng) ⇒ đọc thẳng bằng fs như các bài khác.
const css = readFileSync(new URL('../src/ui/style.css', import.meta.url), 'utf8');

describe('giao diện cũ đã trả lại (bỏ kiểu Android)', () => {
  it('cài đặt KHÔNG còn công tắc android — mọi máy dùng chung một giao diện', () => {
    expect(types).not.toContain('android: boolean');
    expect(types).not.toMatch(/android:\s*mobile/);
    // Bản lưu cũ có khoá `android` thì phải bị dọn khi đọc lên, không thì máy người chơi giữ tàn dư.
    expect(types).toContain('delete raw.android');
  });

  it('không còn dải thanh trên cùng lẫn ngăn kéo trượt', () => {
    expect(ui).not.toContain("add('topbar'");
    expect(ui).not.toContain("add('drawer'");
    expect(ui).not.toContain('tbburger');
    expect(css).not.toMatch(/#ui\.android/);
    expect(css).not.toContain('#drawer .dbtn');
    // Cài đặt không được mời người chơi đổi giao diện nữa.
    expect(panels).not.toContain('acts.android');
    expect(panels).not.toContain('<h4>Giao diện</h4>');
  });

  it('bảy nút nổi vẫn là chỗ duy nhất mở các bảng, và nó KHÔNG bị ẩn vì kiểu giao diện', () => {
    expect(ui).toContain("add('menub'");
    for (const p of ['bag', 'book', 'map', 'phone', 'feedback', 'settings']) {
      expect(ui, `hàng nút thiếu ${p}`).toContain(`data-p="${p}"`);
    }
    expect(ui).not.toContain('applyAndroid');
  });
});
