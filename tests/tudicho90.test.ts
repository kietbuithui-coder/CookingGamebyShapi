// Lượt 90 — NÚT “TỰ ĐI CHỢ”. Người chơi xin: *“thêm nút bật tự đi chợ nếu chưa có”*.
// Canh ba thứ dễ hỏng: (1) chưa có người làm thì không bật được (và UI phải nói lý do);
// (2) chỉ tự đi khi kho THẬT SỰ sắp hết, không tiêu hoang; (3) chặn ví — không để công tắc rút sạch tiền.
import { describe, it, expect } from 'vitest';
import { fresh, IDLE } from './helpers';
import type { Game } from '../src/sim/state';
import * as R from '../src/sim/rules';
import { RNG } from '../src/core/util';

/** Quán bậc 1 đang mở, có phụ quầy, món bắp nướng bật bán, kho trống. */
function shop(min = 9 * 60): Game {
  const g = fresh();
  g.cash = 2000000;
  g.stall = { ...g.stall, tier: 3, where: 'placed', spot: 'cv', open: true, x: 41, z: -37.3 };
  g.help = { name: 'Bé Tí', fem: false, face: 0, hairStyle: 0, shirt: 0xffffff, pants: 0x333333, hair: 0x111111, skin: 0xd8a07a, wage: 80000, since: 0, paid: 0, hired: true } as any;
  g.min = min;
  for (const id of ['ganh', 'daothot', 'bepthan', 'vi', 'noi', 'chao']) g.gear[id] = 1;
  g.rec.bap_nuong.known = true; g.rec.bap_nuong.on = true; g.rec.bap_nuong.price = 15000;
  return g;
}

describe('tự đi chợ — bật/tắt', () => {
  it('chưa có người làm thì không bật được, công tắc vẫn tắt', () => {
    const g = shop();
    g.help = null;
    expect(R.canAutoErrand(g)).toBe(false);
    expect(R.setAutoErrand(g, true)).toBe(false);
    expect(R.autoErrandOn(g)).toBe(false);
  });

  it('có phụ quầy rảnh thì bật được, tắt được', () => {
    const g = shop();
    expect(R.setAutoErrand(g, true)).toBe(true);
    expect(R.autoErrandOn(g)).toBe(true);
    expect(R.setAutoErrand(g, false)).toBe(true);
    expect(R.autoErrandOn(g)).toBe(false);
  });

  it('đang có chuyến đi chợ thì coi như không còn ai rảnh', () => {
    const g = shop();
    const q = R.errandQuote(g, [['bap', 2]]);
    R.startErrand(g, 0, q.lines, q.total);
    expect(R.canAutoErrand(g)).toBe(false);
  });
});

describe('tự đi chợ — khi nào thì tự giao', () => {
  it('kho còn đủ thì không ai đi', () => {
    const g = shop();
    R.setAutoErrand(g, true);
    // kho đủ nguyên liệu VÀ đã sơ chế sẵn một mẻ ⇒ món không còn “sắp hết”
    for (const [id, n] of [['bap', 12], ['hanhla', 12], ['dauan', 12], ['muoi', 12]] as const) g.stall.store.push({ id, n, fresh: 95, q: 0.9, cost: 1000 });
    g.stall.preps.push({ rid: 'bap_nuong', n: 8, q: 0.9, at: g.min, cost: 600 });
    // Lượt 92: bếp than mà kho không có bao than nào cũng là “sắp hết” (hết lửa là bếp tắt), nên bài
    // này phải chất thêm than thì mới đúng ý “kho còn đủ”. Chuyện mua nhiên liệu có bài riêng ở chat92.
    g.stall.store.push({ id: 'than', n: 3, fresh: 100, q: 1, cost: 15000 });
    g.stall.fuel = 60; g.stall.fuelKind = 'than';
    expect(R.lowStockCount(g)).toBe(0);
    expect(R.fuelLow(g)).toBe(false);
    expect(R.autoErrandTick(g)).toBeNull();
    expect(g.errands.length).toBe(0);
  });

  it('kho sắp hết + đủ tiền ⇒ tự giao chuyến, trừ tiền đúng giá báo', () => {
    const g = shop();
    R.setAutoErrand(g, true);
    expect(R.lowStockCount(g)).toBeGreaterThan(0);
    const cash = g.cash;
    const e = R.autoErrandTick(g)!;
    expect(e).toBeTruthy();
    expect(g.errands.length).toBe(1);
    expect(e.slot).toBe(0);
    expect(e.lines.length).toBeGreaterThan(0);
    expect(g.cash).toBe(cash - e.total);
    expect(e.total).toBeLessThanOrEqual(R.AUTO_ERRAND_BUDGET);
  });

  it('công tắc tắt thì không tự giao', () => {
    const g = shop();
    expect(R.autoErrandTick(g)).toBeNull();
  });

  it('ví mỏng (không còn gấp ba tiền chuyến) thì không tiêu', () => {
    const g = shop();
    R.setAutoErrand(g, true);
    g.cash = 5000;
    expect(R.autoErrandTick(g)).toBeNull();
    expect(g.cash).toBe(5000);
  });

  it('đang có chuyến thì không giao chồng', () => {
    const g = shop();
    R.setAutoErrand(g, true);
    expect(R.autoErrandTick(g)).toBeTruthy();
    expect(R.autoErrandTick(g)).toBeNull();
    expect(g.errands.length).toBe(1);
  });

  it('không bật món nào thì không có gì để mua ⇒ thôi', () => {
    const g = shop();
    R.setAutoErrand(g, true);
    g.rec.bap_nuong.on = false;
    expect(R.autoErrandTick(g)).toBeNull();
  });
});

describe('tự đi chợ — chạy theo thời gian thật trong ván', () => {
  it('bật rồi tua 30 phút: advance tự giao chuyến và hàng về kho', () => {
    const g = shop();
    R.setAutoErrand(g, true);
    R.advance(g, 30, IDLE, new RNG(4));
    expect(g.errands.length).toBe(1);
    const e = g.errands[0];
    R.errandTick(g, e.legs + 1, new RNG(5));
    expect(g.errands.length).toBe(0);
    expect(g.stall.store.some((s) => s.n > 0)).toBe(true);
  });

  it('tắt công tắc rồi tua 30 phút: không có chuyến nào', () => {
    const g = shop();
    R.advance(g, 30, IDLE, new RNG(6));
    expect(g.errands.length).toBe(0);
  });

  it('công tắc sống qua bản lưu (lưu bằng flags)', () => {
    const g = shop();
    R.setAutoErrand(g, true);
    const raw = JSON.parse(JSON.stringify(g));
    expect(raw.flags.autoErrand).toBe(1);
  });
});
