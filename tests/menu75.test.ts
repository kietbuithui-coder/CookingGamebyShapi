// LƯỢT 75 — SỬA MENU TRÊN ĐIỆN THOẠI.
// Người chơi báo hai chuyện: *“menu mới không chơi được trên điện thoại”* và *“sửa lại thanh menu cũ đi”*.
// Bài này canh cả hai bằng chữ trên tệp nguồn (vitest không dựng DOM), và ghi lại ĐÚNG nguyên nhân để lần sau
// không ai sửa nhầm chỗ khác.
import { describe, it, expect } from 'vitest';
import ui from '../src/ui/ui.ts?raw';
// @ts-expect-error — bài kiểm thử chạy trên Node; dự án không cài @types/node cho phần game
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../src/ui/style.css', import.meta.url), 'utf8');

describe('ngăn kéo Android: chạm một lần là mở bảng, không tự đóng', () => {
  it('bộ bắt click chung KHÔNG nhận cú chạm rơi ra từ ngăn kéo', () => {
    // Nguyên nhân gốc: nút trong ngăn kéo cũng mang `data-p`, cú chạm vừa mở bảng qua `dgrid.onclick`, vừa nổi
    // bọt lên bộ bắt `[data-p]` toàn #ui — `panel()` chạy lần hai và rơi vào nhánh “bấm lại phím tắt thì đóng”.
    // Người chơi thấy bảng hiện ra rồi biến mất ngay.
    expect(ui).toContain("b.closest('#drawer')");
    expect(ui).toContain('e.stopPropagation();          // đừng để bộ bắt');
  });

  it('mở bảng từ ngăn kéo thì kiểm lại chế độ, và bấm đúng bảng đang mở thì đóng', () => {
    expect(ui).toContain('if (ctx.mode !== \'play\') return;');
    expect(ui).toContain('if (this.modalName === p) { this.closePanel(); return; }');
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

  it('nút trong ngăn kéo cao tối thiểu 44 px để chạm', () => {
    expect(css).toMatch(/#drawer \.dbtn \{[^}]*min-height: max\(3\.1em, 44px\)/);
  });
});
