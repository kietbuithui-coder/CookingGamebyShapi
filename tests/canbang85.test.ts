// Lượt 85 — soát cân bằng cả game: đa dạng thực đơn, trần sức hút, giá bậc 6–7, biên lợi nhuận món,
// cân nặng phần ăn, hàng chờ theo bậc, giá "hợp lý" đổi theo buổi/thời tiết và dấu của thời tiết nóng.
import { describe, it, expect } from 'vitest';
import { fresh } from './helpers';
import { Game } from '../src/sim/state';
import * as R from '../src/sim/rules';
import { GEAR, GEAR_LIST, TIERS } from '../src/data/gear';
import { RECIPE_LIST, RECIPES } from '../src/data/recipes';
import { INGS } from '../src/data/ingredients';
import { ARCH } from '../src/data/people';

const ALL_GEAR = GEAR_LIST.map((x) => x.id);

function stallOf(tier: number, ids: string[], rep = 30): Game {
  const g = fresh();
  g.stall.tier = tier; g.stall.where = 'placed'; g.stall.spot = 'matbang_tb'; g.stall.open = true;
  g.stall.cond = 100; g.stall.dirt = 0; g.rep = rep;
  for (const id of ALL_GEAR) g.gear[id] = 100;
  for (const r of Object.values(g.rec)) { r.on = false; r.known = true; }
  for (const id of ids) { g.rec[id].on = true; g.rec[id].price = RECIPES[id].ref; }
  g.stall.ready = ids.map((rid) => ({ rid, n: 400, q: 0.9, at: 0, cost: 1 }));
  return g;
}
const port = (g: Game) => { g.min = 12 * 60; g.weather.now = 'nang'; return g; };
const RATE_IDS = RECIPE_LIST.slice(0, 30).map((r) => r.id);
const rateFor = (n: number) => R.arrivalRate(port(stallOf(7, RATE_IDS.slice(0, n), 60)));

describe('Lượt 85 — đa dạng thực đơn', () => {
  it('bày nhiều món thì đông khách thật: 30 món hơn 6 món ít nhất 30 %', () => {
    const r6 = rateFor(6), r12 = rateFor(12), r30 = rateFor(30);
    expect(r12).toBeGreaterThan(r6);
    expect(r30).toBeGreaterThan(r6 * 1.3);
    // trước đây thang kẹp ở 6 món nên 12 và 30 món y hệt 6 món
    expect(r30).toBeGreaterThan(r12 * 1.05);
  });
});

describe('Lượt 85 — trần sức hút của quầy', () => {
  it('trần là 300 % và bậc 7 mua đủ tiện nghi thì vượt qua trần cũ 235 %', () => {
    expect(R.APPEAL_MAX).toBe(3);
    const g = port(stallOf(7, ['com_thit_kho'], 60));
    expect(R.stallAppeal(g)).toBeGreaterThan(2.35);
    expect(R.stallAppeal(g)).toBeLessThanOrEqual(R.APPEAL_MAX);
  });
  it('món tiện nghi mua mà không thêm khách thì có ghi chú thẳng thắn', () => {
    const g = port(stallOf(7, ['com_thit_kho'], 60));
    delete g.gear.loa;
    expect(R.gearTrafficNote(g, 'loa')).toMatch(/trần hấp dẫn/);
    // dụng cụ (không phải tiện nghi) và món đã có thì không ghi gì
    expect(R.gearTrafficNote(g, 'daothot')).toBe('');
    expect(R.gearTrafficNote(g, 'bien')).toBe('');
  });
});

describe('Lượt 85 — giá nâng cấp bậc 6–7', () => {
  it('nhà hàng 85 triệu, chuỗi 180 triệu, vẫn tăng dần theo bậc', () => {
    expect(GEAR.nhahang.price).toBe(85000000);
    expect(GEAR.chuoi.price).toBe(180000000);
    for (let i = 2; i < TIERS.length; i++) expect(GEAR[TIERS[i].id].price).toBeGreaterThan(GEAR[TIERS[i - 1].id].price);
  });
});

describe('Lượt 85 — biên lợi nhuận và cân nặng món', () => {
  const cost = (id: string) => {
    const r = RECIPES[id];
    return Object.entries(r.ings).reduce((s, [i, q]) => s + INGS[i].price * q, 0) + r.pack;
  };
  const kg = (id: string) => Object.entries(RECIPES[id].ings).reduce((s, [i, q]) => s + q * (INGS[i]?.kg ?? 0), 0);
  const margin = (id: string) => 1 - cost(id) / RECIPES[id].ref;

  it('không còn món nào lãi dưới 45 % (trước có 22 món, thấp nhất 32 %)', () => {
    const thin = RECIPE_LIST.filter((r) => margin(r.id) < 0.45).map((r) => `${r.id}=${Math.round(margin(r.id) * 100)}%`);
    expect(thin).toEqual([]);
    expect(margin('pho_bo')).toBeGreaterThan(0.45);
    expect(margin('nuoc_mia')).toBeGreaterThan(0.45);
  });
  it('bốn món “cân nặng ảo” đã nặng lên thực tế', () => {
    expect(kg('oc_luoc')).toBeGreaterThan(0.2);
    expect(kg('pha_lau')).toBeGreaterThan(0.17);
    expect(kg('xiu_mai')).toBeGreaterThan(0.17);
    expect(kg('canh_chua_ca')).toBeGreaterThan(0.19);
  });
  it('lãi trên mỗi kg không còn chênh 50 lần (giờ dưới 15 lần)', () => {
    const perKg = RECIPE_LIST.map((r) => (r.ref - cost(r.id)) / Math.max(0.03, kg(r.id))).sort((a, b) => b - a);
    const spread = perKg[0] / perKg[perKg.length - 1];
    expect(spread).toBeLessThan(15);
    expect(spread).toBeGreaterThan(5);   // vẫn có món “ăn theo kg” đáng chọn, chỉ là không còn vô lý
  });
  it('học món đắt gấp đôi: 40.000–520.000₫, cả bộ trên 10 triệu', () => {
    const costs = RECIPE_LIST.filter((r) => r.learn).map((r) => r.learn!.cost);
    expect(Math.min(...costs)).toBe(40000);
    expect(Math.max(...costs)).toBe(520000);
    expect(costs.reduce((a, b) => a + b, 0)).toBeGreaterThan(10000000);
  });
});

describe('Lượt 85 — hàng chờ dùng đúng số của bậc', () => {
  it('nhà hàng 16 và chuỗi 18 khách chờ, nhiều hơn hẳn 8 ghế + 2', () => {
    for (const tier of [6, 7]) {
      const g = stallOf(tier, ['com_thit_kho']);
      delete g.gear.hopmangve;   // kệ hộp mang về cộng thêm 2 chỗ xếp hàng
      expect(R.seatCount(g)).toBe(8);
      expect(R.stallQueueCap(g)).toBe(TIERS[tier].queue);
      expect(R.stallQueueCap(g)).toBeGreaterThan(R.seatCount(g) + 2);
    }
  });
});

describe('Lượt 85 — giá “hợp lý” đổi theo buổi và thời tiết', () => {
  const persona = () => {
    const a = ARCH.congnhan;
    return { arch: a, budget: Math.round((a.budget[0] + a.budget[1]) / 2), noise: 1 } as unknown as R.Persona;
  };
  it('món trưa bán giờ trưa được giá hơn 3 giờ sáng', () => {
    const g = stallOf(4, ['com_thit_kho'], 30);
    const p = persona();
    g.min = 12 * 60; g.weather.now = 'nang';
    const noon = R.fairPrice(g, RECIPES.com_thit_kho, p, 'vanphong');
    g.min = 3 * 60;
    const night = R.fairPrice(g, RECIPES.com_thit_kho, p, 'vanphong');
    expect(noon).toBeGreaterThan(night);
  });
  it('trời nóng thì ly nước mát được giá hơn hôm se lạnh', () => {
    const g = stallOf(2, ['tra_da'], 30);
    const p = persona();
    g.min = 13 * 60;
    g.weather.now = 'nong';
    const hot = R.fairPrice(g, RECIPES.tra_da, p, 'cho');
    g.weather.now = 'lanh';
    const cold = R.fairPrice(g, RECIPES.tra_da, p, 'cho');
    expect(hot).toBeGreaterThan(cold);
  });
});

describe('Lượt 85 — dấu của thời tiết nóng', () => {
  it('máy ép và quạt chỉ đáng tiền hôm nắng gắt (hot âm), không phải hôm se lạnh', () => {
    const g = stallOf(2, ['tra_da'], 30);
    delete g.gear.mayep;
    g.min = 13 * 60;
    g.weather.now = 'nong';
    const hotNo = R.stallAppeal(g);
    g.gear.mayep = 100;
    const hotYes = R.stallAppeal(g);
    expect(hotYes).toBeGreaterThan(hotNo);
    g.weather.now = 'lanh';
    const coldNo = R.stallAppeal({ ...g, gear: { ...g.gear, mayep: 0 } } as Game);
    const coldYes = R.stallAppeal(g);
    expect(coldYes).toBeCloseTo(coldNo, 6);
  });
});
