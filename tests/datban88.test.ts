// Lượt 88 — ĐẶT BÀN: đừng nhận trùng giờ / quá chỗ, và cho chọn cỡ bàn tối đa.
//
// Việc còn treo trong `TODO.md` §6: “báo bàn đặt trước bị trùng giờ / quá chỗ và tuỳ chọn chỉ nhận bàn ≤ N người”.
// Trước lượt này: bấm “Nhận bàn” là nhận, kể cả lúc khung 12h đã giữ đủ 8/8 ghế — tới giờ khách tới thì hết chỗ,
// mất uy tín mà người chơi không hiểu vì sao. Bài này canh phần LUẬT; câu chữ trong bảng do `bookingWhy()` lo.
import { describe, it, expect } from 'vitest';
import { fresh } from './helpers';
import * as R from '../src/sim/rules';
import type { Booking } from '../src/sim/state';

/** Ván có quán bậc 6 (8 ghế) — đủ điều kiện nhận đặt bàn. */
function restaurant() {
  const g = fresh();
  g.stall.tier = 6;
  g.min = 10 * 60;
  return g;
}
function book(g: ReturnType<typeof restaurant>, size: number, hour: number, status: Booking['status'] = 'pending'): Booking {
  const b: Booking = { id: g.bookSeq++, name: 'Anh Ba', fem: false, arch: 'hangrong', size, day: g.day, hour, deposit: 24000, status };
  g.bookings.push(b);
  return b;
}

describe('cỡ bàn tối đa nhận đặt trước', () => {
  it('mặc định nhận mọi cỡ bàn (0) để không đổi cách chơi cũ', () => {
    const g = restaurant();
    expect(R.partyCap(g)).toBe(0);
    expect(R.setPartyCap(g, 4)).toBe(4);
    expect(R.partyCap(g)).toBe(4);
  });

  it('đặt số lạ thì quay về “nhận mọi cỡ”, không nhận số âm', () => {
    const g = restaurant();
    expect(R.setPartyCap(g, 99)).toBe(0);
    expect(R.setPartyCap(g, -3)).toBe(0);
  });

  it('bàn to hơn cỡ cho phép thì báo rõ và KHÔNG nhận', () => {
    const g = restaurant();
    R.setPartyCap(g, 2);
    const b = book(g, 4, 12);
    expect(R.bookingWhy(g, b)).toMatch(/quá cỡ/i);
    expect(R.bookingFits(g, b)).toBe(false);
    expect(R.acceptBooking(g, b.id)).toBeNull();
    expect(b.status).toBe('pending');
  });
});

describe('trùng giờ / quá chỗ', () => {
  it('khung giờ đã giữ đủ ghế thì báo trùng giờ kèm số ghế đã giữ', () => {
    const g = restaurant();                      // 8 ghế
    book(g, 6, 12, 'accepted');
    const b = book(g, 3, 12.25);                 // cùng khung ±45 phút
    expect(R.seatsBookedAt(g, b.day, b.hour, b.id)).toBe(6);
    expect(R.bookingWhy(g, b)).toMatch(/Trùng giờ 12:1|Trùng giờ/);
    expect(R.bookingWhy(g, b)).toContain('6/8');
    expect(R.acceptBooking(g, b.id)).toBeNull();
  });

  it('còn đủ ghế thì nhận bình thường', () => {
    const g = restaurant();
    book(g, 4, 12, 'accepted');
    const b = book(g, 4, 12);
    expect(R.bookingWhy(g, b)).toBe('');
    expect(R.acceptBooking(g, b.id)?.status).toBe('accepted');
  });

  it('khác khung giờ thì không tính là trùng', () => {
    const g = restaurant();
    book(g, 8, 12, 'accepted');
    const b = book(g, 4, 19);
    expect(R.bookingWhy(g, b)).toBe('');
    expect(R.acceptBooking(g, b.id)?.status).toBe('accepted');
  });

  it('bàn đã ngồi cũng chiếm ghế (không nhận thêm vào khung đó)', () => {
    const g = restaurant();
    book(g, 5, 19, 'seated');
    const b = book(g, 4, 19);
    expect(R.bookingWhy(g, b)).toMatch(/Trùng giờ/);
  });
});

describe('bếp trưởng tự duyệt cũng phải giữ luật', () => {
  it('bật tự duyệt: bàn vừa chỗ được nhận ngay, bàn trùng giờ thì để lại cho người chơi', () => {
    const g = restaurant();
    g.sous = { name: 'Chị Hạnh', fem: true, face: 1, hairStyle: 1, shirt: 0xffffff, pants: 0x333333, hair: 0x111111, skin: 0, wage: 95000, since: 0, paid: 0, hired: true };
    expect(R.setAutoBook(g, true)).toBe(true);
    // khung 12h đã giữ 7/8 ghế
    book(g, 7, 12, 'accepted');
    const big = book(g, 3, 12);                  // 7 + 3 > 8 ⇒ không vừa
    expect(R.acceptBooking(g, big.id)).toBeNull();
    const later = book(g, 2, 19);
    expect(R.acceptBooking(g, later.id)?.status).toBe('accepted');
  });

  it('không có bếp trưởng thì không bật được tự duyệt (giữ luật cũ)', () => {
    const g = restaurant();
    expect(R.canAutoBook(g)).toBe(false);
    expect(R.setAutoBook(g, true)).toBe(false);
  });
});
