// Lượt 92 — ba điều người chơi dặn, canh đúng ba chỗ dễ hỏng:
// ① *“npc chưa biết mua gas/than”*: người đi chợ phải nhớ nhiên liệu, không chỉ nguyên liệu trong công thức;
// ② *“bếp trưởng nên ưu tiên chế biến đồ ăn”*: chi nhánh thiếu hàng thì nấu TRƯỚC, bê khay sau;
// ③ *“setting được nhà hàng mua bao nhiêu thứ một ngày”*: mức mua phải kẹp 1–24 và đổi được số lượng mua thật.
import { describe, it, expect } from 'vitest';
import { fresh, give, withStall } from './helpers';
import type { Game } from '../src/sim/state';
import * as R from '../src/sim/rules';

/** Quán bậc 3 đang mở, có phụ quầy + bếp ga, bán trà đá; kho trống tuỳ bài. */
function shop(min = 10 * 60): Game {
  const g = withStall();
  g.cash = 3000000;
  g.min = min;
  g.stall = { ...g.stall, tier: 3, spot: 'cv', open: true };
  g.gear.bepgas = 1;
  g.stall.fuel = 100; g.stall.fuelKind = 'gas';   // bình đang đốt còn đầy, để bài nấu không vướng chuyện hết lửa
  g.help = { name: 'Bé Tí', fem: false, face: 0, hairStyle: 0, shirt: 0xffffff, pants: 0x333333, hair: 0x111111, skin: 0xd8a07a, wage: 80000, since: 0, paid: 0, hired: true } as any;
  g.rec.tra_da.known = true; g.rec.tra_da.on = true; g.rec.tra_da.price = 12000;
  return g;
}

describe('Lượt 92 — nhiên liệu (gas/than)', () => {
  it('biết bếp đang đốt gas hay than, và đếm được bình/bao trong kho', () => {
    const g = shop();
    expect(R.fuelItem(g)).toBe('gas');
    g.gear.bepgas = 0; g.gear.bepthan = 1;
    expect(R.fuelItem(g)).toBe('than');
    g.gear.bepthan = 0;
    expect(R.fuelItem(g)).toBe(null);
    expect(R.fuelUnits(g)).toBe(0);
  });

  it('sắp hết = kho không còn bình nào và bình đang dùng gần cạn', () => {
    const g = shop();
    g.stall.fuel = 10;
    expect(R.fuelLow(g)).toBe(true);
    g.stall.fuel = 30;
    expect(R.fuelLow(g)).toBe(false);           // còn nửa bình thì chưa gấp
    g.stall.fuel = 5;
    give(g, 'gas', 2);
    expect(R.fuelLow(g)).toBe(false);           // có hai bình dự phòng thì thôi
    expect(R.fuelLeft(g)).toBe(5 + 2 * 14);
  });

  it('danh sách mua trong ngày có gas khi sắp hết, không có khi còn đủ', () => {
    const g = shop();
    give(g, 'da', 20); give(g, 'tra', 20);
    g.stall.fuel = 5;
    const plan = R.errandPlanDaily(g);
    expect(plan.some(([id]) => id === 'gas')).toBe(true);
    g.stall.fuel = 90;
    expect(R.errandPlanDaily(g).some(([id]) => id === 'gas')).toBe(false);
  });

  it('người đi chợ mua được gas ở tạp hoá mở cửa, và biết khi nào chợ đóng', () => {
    const g = shop();
    expect(R.fuelShopNow(g)).not.toBe(null);
    expect(R.fuelShopNow(g)!.items).toContain('gas');
    g.min = 2 * 60;                              // 2 giờ sáng: tạp hoá Cô Ba đóng cửa
    g.stall.fuel = 5;
    const q = R.errandQuote(g, [['gas', 3]]);
    expect(q.lines.length).toBe(0);
  });

  it('gas/than có mặt trong danh sách tự soạn dù không món nào cần', () => {
    const g = shop();
    expect(R.errandPickable(g)).toContain('gas');
  });

  it('tự đi chợ chạy cả khi chỉ thiếu nhiên liệu, nguyên liệu vẫn đầy', () => {
    const g = shop();
    give(g, 'da', 40); give(g, 'tra', 40);
    g.stall.preps.push({ rid: 'tra_da', n: 40, q: 0.9, at: g.min, cost: 800 });
    g.stall.fuel = 5;
    expect(R.lowStockCount(g)).toBe(0);
    expect(R.setAutoErrand(g, true)).toBe(true);
    const e = R.autoErrandTick(g);
    expect(e).not.toBe(null);
    expect(e!.lines.some((l) => l.id === 'gas')).toBe(true);
  });
});

describe('Lượt 92 — mỗi ngày mua bao nhiêu', () => {
  it('mặc định 6 phần mỗi món, kẹp trong 1–24', () => {
    const g = fresh();
    expect(R.buyFor(g)).toBe(R.DEFAULT_BUY_FOR);
    expect(R.setBuyFor(g, 0)).toBe(1);
    expect(R.setBuyFor(g, 99)).toBe(R.BUY_FOR_MAX);
    expect(R.setBuyFor(g, 10)).toBe(10);
    g.stall.buyFor = NaN;
    expect(R.buyFor(g)).toBe(R.DEFAULT_BUY_FOR);   // bản lưu hỏng thì về mặc định
  });

  it('con số đó đổi số lượng hàng mua thật, không chỉ đổi chữ trên nút', () => {
    const g = shop();
    const small = R.errandQuote(g, R.errandPlanDaily(g, 2));
    const big = R.errandQuote(g, R.errandPlanDaily(g, 12));
    const nSmall = small.lines.reduce((a, l) => a + l.n, 0);
    const nBig = big.lines.reduce((a, l) => a + l.n, 0);
    expect(nBig).toBeGreaterThan(nSmall);
  });
});

describe('Lượt 92 — bếp trưởng chi nhánh: nấu trước, bê sau', () => {
  /** Quán chính có sẵn 12 phần trà đá trên khay + nguyên liệu, chi nhánh đã mở và có bếp trưởng. */
  function branch(now = 10 * 60): Game {
    const g = shop(now);
    give(g, 'da', 40); give(g, 'tra', 40);
    g.stall.preps.push({ rid: 'tra_da', n: 40, q: 0.9, at: g.min, cost: 800 });
    g.stall.ready.push({ rid: 'tra_da', n: 12, q: 0.9, at: 0, cost: 1000 });
    g.branches = [{
      name: 'Chi nhánh Cầu Vượt', spot: 'cv', x: 41, z: -37.3, yaw: 0, open: true, ready: [], keeper: null,
      chef: { name: 'Bếp Tư', fem: false, face: 0, hairStyle: 0, shirt: 0xffffff, pants: 0x333333, hair: 0x111111, skin: 0xd8a07a, wage: 120000, since: 0, paid: 0, hired: true } as any,
    } as any];
    return g;
  }

  it('khay chi nhánh trống thì TỰ NẤU, dù quầy chính đang sẵn 12 phần', () => {
    const g = branch();
    expect(R.setAutoErrand(g, false) || true).toBe(true);
    const out = R.branchChefTick(g);
    expect(out.branches).toBe(1);
    expect(out.cooked).toBeGreaterThan(0);
    expect(g.branches[0].ready.reduce((a, r) => a + r.n, 0)).toBeGreaterThan(0);
  });

  it('không nấu được vì hết nguyên liệu thì xin chuyến đi chợ (nếu đã bật tự đi chợ)', () => {
    const g = branch();
    g.stall.store = []; g.stall.preps = []; g.bag = []; g.stall.ready = [];
    expect(R.setAutoErrand(g, true)).toBe(true);
    const out = R.branchChefTick(g);
    expect(out.cooked).toBe(0);
    expect(out.shopped).toBeGreaterThan(0);
    expect(g.errands.length).toBe(1);
  });

  it('chi nhánh đóng cửa thì bếp nghỉ, không nấu cũng không đi chợ', () => {
    const g = branch();
    g.branches[0].open = false;
    expect(R.setAutoErrand(g, true)).toBe(true);
    const out = R.branchChefTick(g);
    expect(out.branches).toBe(0);
    expect(g.errands.length).toBe(0);
  });

  it('chưa bật tự đi chợ thì bếp không tự tiêu tiền', () => {
    const g = branch();
    g.stall.store = []; g.stall.preps = []; g.bag = []; g.stall.ready = [];
    R.setAutoErrand(g, false);
    const out = R.branchChefTick(g);
    expect(out.shopped).toBe(0);
    expect(g.errands.length).toBe(0);
  });
});
