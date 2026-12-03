// Nhật ký phát triển: đọc được trong Cài đặt, chỉ giữ các bản gần đây, mục mới nhất ở trên.
import { describe, it, expect } from 'vitest';
import { CHANGELOG } from '../src/data/changelog';

describe('nhật ký phát triển trong Cài đặt', () => {
  it('có danh sách bản, mới nhất ở đầu, không quá 8 bản', () => {
    expect(CHANGELOG.length).toBeGreaterThan(0);
    expect(CHANGELOG.length).toBeLessThanOrEqual(8);
    const nums = CHANGELOG.map((e) => Number(e.v.replace(/\D/g, '')));
    expect(nums.every((n) => n > 0)).toBe(true);
    const sorted = [...nums].sort((a, b) => b - a);
    expect(nums).toEqual(sorted);              // bản mới nhất ở trên cùng
    expect(new Set(nums).size).toBe(nums.length);
  });
  it('bản mới nhất là bản vừa làm xong (lượt 92 — gas/than, mức mua, bếp trưởng nấu trước)', () => {
    const entry = (v: string) => {
      const e = CHANGELOG.find((x) => x.v === v);
      expect(e, `thiếu bản ${v}`).toBeTruthy();
      return e!;
    };
    const top = CHANGELOG[0];
    // Lượt 92: người chơi dặn người đi chợ phải biết mua gas/than, bếp trưởng ưu tiên nấu, và cần chỗ
    // đặt “mỗi ngày mua bao nhiêu”.
    // Lượt 93: người chơi dặn “đua vào 3h chiều”.
    expect(top.v).toBe('Lượt 93');
    expect(top.items.some((t) => /3 giờ chiều|15 giờ/i.test(t))).toBe(true);
    expect(top.items.some((t) => /14 giờ 30|14h30/i.test(t))).toBe(true);
    // Bản Lượt 92 vẫn còn nguyên nội dung.
    const l92 = entry('Lượt 92');
    expect(l92.items.some((t) => /gas\/than/i.test(t))).toBe(true);
    expect(l92.items.some((t) => /phần mỗi món đang bán/i.test(t))).toBe(true);
    expect(l92.items.some((t) => /nấu trước|nấu mẻ mới/i.test(t))).toBe(true);
    // Bản Lượt 91 vẫn còn nguyên nội dung (tra theo số bản, không theo vị trí).
    const l91 = entry('Lượt 91');
    expect(l91.items.some((t) => /vào quán|sau quầy|vòng qua đầu quầy/i.test(t))).toBe(true);
    expect(l91.items.some((t) => /ghim món đang bán/i.test(t))).toBe(true);
    expect(l91.items.some((t) => /45 giây/i.test(t))).toBe(true);
    // Bản Lượt 90 vẫn còn nguyên nội dung (tra theo số bản, không theo vị trí).
    const l90 = entry('Lượt 90');
    expect(l90.items.some((t) => /tự đi chợ/i.test(t))).toBe(true);
    expect(l90.items.some((t) => /đầu bếp chi nhánh/i.test(t))).toBe(true);
    // Bản Lượt 89 vẫn còn nguyên nội dung nhóm A (tra theo số bản, không theo vị trí).
    const l89 = entry('Lượt 89');
    expect(l89.items.some((t) => /ba chi nhánh/i.test(t))).toBe(true);
    expect(l89.items.some((t) => /thành tích/i.test(t))).toBe(true);
    // Bản Lượt 87 vẫn còn nguyên nội dung sửa “chớp tắt” (tra theo số bản, không theo vị trí).
    const l87 = entry('Lượt 87');
    expect(l87.items.some((t) => /khởi động lại|tắt rồi bật lại/i.test(t))).toBe(true);
    expect(l87.items.some((t) => /60 giây/.test(t))).toBe(true);
    const l85 = entry('Lượt 85');
    expect(l85.items.some((t) => /thực đơn/i.test(t))).toBe(true);
    expect(l85.items.some((t) => /trần sức hút/i.test(t))).toBe(true);
    expect(l85.items.some((t) => /85 triệu|180 triệu/i.test(t))).toBe(true);
    expect(l85.items.some((t) => /45 %/.test(t))).toBe(true);
    // Lượt 84 vẫn còn nguyên nội dung (tiền công băng đã hạ).
    const l84 = entry('Lượt 84');
    expect(l84.items.some((t) => /tiền công/i.test(t))).toBe(true);
    expect(l84.items.some((t) => /thưởng/i.test(t))).toBe(true);
    expect(l84.items.some((t) => /menu ẩn/i.test(t))).toBe(true);
    // Lượt 93: thêm bản mới thì Lượt 83 rơi khỏi danh sách — không tra nội dung bản đó nữa, chỉ canh
    // bản cũ nhất còn lại (dưới đây).

    // Các bản cũ vẫn còn nguyên nội dung quan trọng (tra theo số bản, không theo vị trí — thêm bản mới
    // không được làm gãy bài kiểm thử này nữa).
    // Lượt 92: thêm bản mới thì bản già nhất tự rơi ra (Lượt 80 rời danh sách), nên canh đúng bản cũ
    // nhất CÒN LẠI thay vì một số bản cố định — kẻo lượt nào cũng phải sửa bài kiểm thử này.
    const oldest = CHANGELOG[CHANGELOG.length - 1];
    expect(oldest.v).toBe('Lượt 84');
    expect(oldest.items.length).toBeGreaterThan(0);
    // Lượt 87: nhật ký chỉ giữ 8 bản gần nhất, nên bản Lượt 76 rơi ra khỏi danh sách — không tra nó nữa.
    // Điều còn phải canh là: bản đã bỏ dải thanh thì nhật ký không quảng cáo lại giao diện Android (dưới đây).
    // Người chơi đã bảo bỏ dải thanh ⇒ nhật ký không được quảng cáo lại giao diện Android nữa.
    expect(CHANGELOG.every((e) => e.items.every((t) => !/Giao diện gọn kiểu Android/i.test(t)))).toBe(true);
    // Lượt 68: người chơi yêu cầu BỎ cơ chế tua đồng hồ ⇒ nhật ký không được nhắc lại nó nữa.
    expect(top.items.some((t) => /tua/i.test(t))).toBe(false);
    expect(top.tag).not.toMatch(/tua/i);
    expect(top.tag.length).toBeGreaterThan(5);
  });
  it('mỗi bản có tóm tắt và ít nhất 2 việc đã làm, câu chữ đủ dài để đọc hiểu', () => {
    for (const e of CHANGELOG) {
      expect(e.v).toMatch(/^Lượt \d+$/);
      expect(e.tag.length).toBeGreaterThan(8);
      expect(e.items.length).toBeGreaterThanOrEqual(2);
      for (const t of e.items) expect(t.trim().length).toBeGreaterThan(20);
    }
  });
  it('không lặp câu giữa các bản', () => {
    const all = CHANGELOG.flatMap((e) => e.items);
    expect(new Set(all).size).toBe(all.length);
  });
});
