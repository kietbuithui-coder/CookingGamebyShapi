// LƯỢT 75 — SỬA MENU TRÊN ĐIỆN THOẠI.
// Người chơi báo hai chuyện: *“menu mới không chơi được trên điện thoại”* và *“sửa lại thanh menu cũ đi”*.
// Bài này canh cả hai bằng chữ trên tệp nguồn (vitest không dựng DOM), và ghi lại ĐÚNG nguyên nhân để lần sau
// không ai sửa nhầm chỗ khác.
import { describe, it, expect } from 'vitest';
import ui from '../src/ui/ui.ts?raw';
// @ts-expect-error — bài kiểm thử chạy trên Node; dự án không cài @types/node cho phần game
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../src/ui/style.css', import.meta.url), 'utf8');

describe('một nút chỉ một chỗ xử lý cú chạm', () => {
  it('bộ bắt click chung KHÔNG còn nhắc tới ngăn kéo (ngăn kéo đã gỡ ở lượt 76)', () => {
    // Lượt 75 từng dính lỗi hai chỗ cùng bắt cú chạm (`#drawer` + bộ bắt chung) ⇒ bảng mở ra rồi đóng ngay.
    // Ngăn kéo đã gỡ hẳn, nên chỗ nguy hiểm ấy không còn — nhưng đừng dựng lại một bộ bắt `[data-p]` thứ hai.
    expect(ui).not.toContain("b.closest('#drawer')");
    expect(ui).toContain("const b = t.closest('[data-p]') as HTMLElement | null;");
    expect((ui.match(/closest\('\[data-p\]'\)/g) ?? []).length).toBe(1);
  });
});

describe('thanh menu cũ (bảy nút) trên màn dọc', () => {
  it('hàng nút nằm NGOÀI khối chỉ số, không lồng trong #hud-tr', () => {
    // Trước: #menub là con của #hud-tr ⇒ trên màn dọc khối đó xếp cột và hàng nút đè lên chính các thanh chỉ số.
    const hudTr = ui.slice(ui.indexOf("add('hud-tr'"), ui.indexOf("add('menub'"));
    expect(hudTr).not.toContain('id="menub"');
    expect(ui).toContain("add('menub'");
  });

  it('CSS đặt hàng nút ở góc phải, tự co theo nội dung và giữ một hàng ngang', () => {
    expect(css).toMatch(/#menub \{[^}]*position: absolute/);
    expect(css).toMatch(/#menub \{[^}]*width: max-content/);
    // Lớp `.row` bên trong phải flex: thiếu dòng này thì bảy nút xếp thành cột dọc (đã dính đúng lỗi đó khi sửa).
    expect(css).toMatch(/#menub, #menub \.row \{[^}]*display: flex/);
    expect(css).toMatch(/#menub, #menub \.row \{[^}]*flex-wrap: nowrap/);
  });

  it('màn dọc có chỗ riêng cho hàng nút: dưới khối chỉ số và trên ô mục tiêu', () => {
    // Đo bằng probe `menu75`: khối chỉ số đáy 69 px (≈4,9em), ô mục tiêu bắt đầu 12,4em ⇒ 5,2em là chỗ đúng.
    expect(css).toMatch(/@media \(orientation: portrait\)[\s\S]*?#menub \{ top: 5\.2em; \}/);
  });

  it('màn ngang hẹp: hàng nút sát mép phải để không chồng ô mục tiêu', () => {
    // Ô mục tiêu rộng gần hết bề ngang ở 844 px — đo được lệch 2 px khi hàng nút đứng ở right .6em.
    expect(css).toMatch(/@media \(max-width: 980px\)[\s\S]*?#menub \{ right: \.35em; \}/);
  });
});
