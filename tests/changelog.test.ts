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
  it('bản mới nhất là bản vừa làm xong (lượt 95 — sáu lỗi mini-game)', () => {
    const entry = (v: string) => {
      const e = CHANGELOG.find((x) => x.v === v);
      expect(e, `thiếu bản ${v}`).toBeTruthy();
      return e!;
    };
    const top = CHANGELOG[0];
    // Lượt 95: lỗ bida, trả lửa khi bỏ dở, dọn chén nước, nhãn lùi lượt, chồng đĩa vơi, khoá lượt đua.
    expect(top.v).toBe('Lượt 95');
    expect(top.items.some((t) => /lỗ giữa|băng dài/i.test(t))).toBe(true);
    expect(top.items.some((t) => /(than|gas)[\s\S]{0,50}trả lại|trả lại[\s\S]{0,50}(than|gas)/i.test(t))).toBe(true);
    expect(top.items.some((t) => /chén nước/i.test(t))).toBe(true);
    expect(top.items.some((t) => /Lùi một lượt/i.test(t))).toBe(true);
    expect(top.items.some((t) => /chồng đĩa/i.test(t))).toBe(true);
    expect(top.items.some((t) => /không đua lại|một lượt đua/i.test(t))).toBe(true);
    // Lượt 94 vẫn còn nguyên nội dung (tra theo số bản, không theo vị trí).
    const l94 = entry('Lượt 94');
    expect(l94.items.some((t) => /ngoài giờ/i.test(t))).toBe(true);
    expect(l94.items.some((t) => /hậu quả thật/i.test(t))).toBe(true);
    expect(l94.items.some((t) => /Bà Nam/i.test(t))).toBe(true);
    expect(l94.items.some((t) => /30 phút|ba chục phút/i.test(t))).toBe(true);
    // Bản Lượt 93 vẫn còn nguyên nội dung (đua 15h) — tra theo số bản, không theo vị trí.
    const l93 = entry('Lượt 93');
    expect(l93.items.some((t) => /3 giờ chiều|15 giờ/i.test(t))).toBe(true);
    expect(l93.items.some((t) => /14 giờ 30|14h30/i.test(t))).toBe(true);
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
    // Lượt 95: thêm bản mới thì bản già nhất rơi ra — Lượt 85 rời danh sách, Lượt 87 thành bản cũ nhất.

    // Các bản cũ vẫn còn nguyên nội dung quan trọng (tra theo số bản, không theo vị trí — thêm bản mới
    // không được làm gãy bài kiểm thử này nữa).
    // Lượt 92: thêm bản mới thì bản già nhất tự rơi ra (Lượt 80 rời danh sách), nên canh đúng bản cũ
    // nhất CÒN LẠI thay vì một số bản cố định — kẻo lượt nào cũng phải sửa bài kiểm thử này.
    const oldest = CHANGELOG[CHANGELOG.length - 1];
    expect(oldest.v).toBe('Lượt 87');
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
