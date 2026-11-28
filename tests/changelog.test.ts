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
  it('bản mới nhất là bản vừa làm xong (lượt 78 — mini-game băng đảng)', () => {
    expect(CHANGELOG[0].v).toBe('Lượt 78');
    expect(CHANGELOG[0].items.some((t) => /mini-game/i.test(t))).toBe(true);
    expect(CHANGELOG[0].items.some((t) => /canh kho/i.test(t))).toBe(true);
    expect(CHANGELOG[0].items.some((t) => /bốc hàng/i.test(t))).toBe(true);
    expect(CHANGELOG[0].items.some((t) => /chở hàng/i.test(t))).toBe(true);
    expect(CHANGELOG[0].tag).toMatch(/mini-game/i);
    expect(CHANGELOG[1].v).toBe('Lượt 77');
    expect(CHANGELOG[1].items.some((t) => /mã 6 ký tự/i.test(t))).toBe(true);
    expect(CHANGELOG[1].items.some((t) => /điện thoại/i.test(t))).toBe(true);
    expect(CHANGELOG[2].v).toBe('Lượt 76');
    expect(CHANGELOG[2].items.some((t) => /thanh/i.test(t))).toBe(true);
    expect(CHANGELOG[3].v).toBe('Lượt 75');
    expect(CHANGELOG[3].items.some((t) => /ngăn kéo/i.test(t))).toBe(true);
    expect(CHANGELOG[4].v).toBe('Lượt 74');
    expect(CHANGELOG[4].items.some((t) => /đàn em/i.test(t))).toBe(true);
    expect(CHANGELOG[4].items.some((t) => /trả đũa/i.test(t))).toBe(true);
    expect(CHANGELOG[5].v).toBe('Lượt 73');
    expect(CHANGELOG[5].items.some((t) => /đe doạ/i.test(t))).toBe(true);
    // Người chơi đã bảo bỏ dải thanh ⇒ nhật ký không được quảng cáo lại giao diện Android nữa.
    expect(CHANGELOG.every((e) => e.items.every((t) => !/Giao diện gọn kiểu Android/i.test(t)))).toBe(true);
    expect(CHANGELOG[6].v).toBe('Lượt 72');
    expect(CHANGELOG[6].items.some((t) => /rời băng/i.test(t))).toBe(true);
    // Lượt 68: người chơi yêu cầu BỎ cơ chế tua đồng hồ ⇒ nhật ký không được nhắc lại nó nữa.
    expect(CHANGELOG[0].items.some((t) => /tua/i.test(t))).toBe(false);
    expect(CHANGELOG[0].tag).not.toMatch(/tua/i);
    expect(CHANGELOG[7].v).toBe('Lượt 71');
    expect(CHANGELOG[7].items.some((t) => /băng/i.test(t))).toBe(true);
    expect(CHANGELOG[7].items.some((t) => /hàng cấm/i.test(t))).toBe(true);
    expect(CHANGELOG[0].tag.length).toBeGreaterThan(5);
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
