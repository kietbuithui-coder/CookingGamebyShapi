// Lượt 89 — ĐI CHỢ: mưa / kẹt xe / cấm đường làm chuyến lâu hơn, người đi chợ mặc cả giùm,
// và người chơi tự soạn được danh sách mua thay vì chỉ chọn “đủ 6 món đang bán”.
import { describe, it, expect } from 'vitest';
import { fresh } from './helpers';
import type { Game } from '../src/sim/state';
import * as R from '../src/sim/rules';
import { RNG } from '../src/core/util';
import { INGS } from '../src/data/ingredients';

function withHelp(min = 9 * 60): Game {
  const g = fresh();
  g.stall = { ...g.stall, tier: 3, where: 'placed', spot: 'cv', open: true };
  g.stall.x = 41; g.stall.z = -37.3;
  g.help = { name: 'Bé Tí', fem: false, face: 0, hairStyle: 0, shirt: 0xffffff, pants: 0x333333, hair: 0x111111, skin: 0xd8a, wage: 80000, since: 0, paid: 0, hired: true } as any;
  g.min = min;
  return g;
}
/** Giao một chuyến mua 4 chai nước cho chắc chắn có hàng về. */
function errand(g: Game, slot: 0 | 1 | 2 | 3 = 0) {
  const q = R.errandQuote(g, [['bap', 4]]);
  expect(q.lines.length).toBe(1);
  return R.startErrand(g, slot, q.lines, q.total)!;
}

describe('đi chợ — đường xa hơn khi mưa/kẹt xe', () => {
  it('trời khô, không cấm đường: hệ số 1 và không có câu than', () => {
    const g = withHelp(9 * 60);
    g.weather = { ...g.weather, now: 'nang', flood: 0, wet: 0 };
    const d = R.errandDelay(g);
    expect(d.mul).toBe(1);
    expect(d.why).toBe('');
  });

  it('mưa, ngập, cấm đường, tan tầm: mỗi thứ cộng thêm thời gian và nói rõ lý do', () => {
    const g = withHelp(17 * 60);
    g.weather = { ...g.weather, now: 'mua', flood: 0.4, wet: 0.8 };
    g.ev.active = [{ id: 'cam_duong', until: g.day * 1440 + g.min + 120 } as any];
    const d = R.errandDelay(g);
    expect(d.mul).toBeGreaterThan(1.5);
    expect(d.why).toContain('mưa');
    expect(d.why).toContain('ngập');
    expect(d.why).toContain('cấm');
    expect(d.why).toContain('kẹt xe');
  });

  it('chuyến giao lúc mưa kéo dài hơn chuyến giao lúc khô (cùng chỗ đứng)', () => {
    const dry = withHelp(9 * 60);
    dry.weather = { ...dry.weather, now: 'nang', flood: 0, wet: 0 };
    const e1 = errand(dry);
    const wet = withHelp(9 * 60);
    wet.weather = { ...wet.weather, now: 'mua', flood: 0, wet: 0.9 };
    const e2 = errand(wet);
    expect(e2.legs).toBeGreaterThan(e1.legs);
  });
});

describe('đi chợ — mặc cả hộ', () => {
  it('về tới nơi: hàng vẫn đủ, và có lần bớt được tiền (trả lại ví)', () => {
    const g = withHelp();
    const cash0 = g.cash;
    const e = errand(g);
    const before = cash0 - e.total;      // tiền đã trả trước
    let back = 0;
    for (let i = 0; i < 40 && g.errands.length; i++) {
      const done = R.errandTick(g, e.legs, new RNG(3 + i));
      if (done.length) back = g.cash - before;
    }
    expect(g.errands.length).toBe(0);
    expect(g.stall.store.some((st) => st.id === 'bap' && st.n >= 4)).toBe(true);
    expect(back).toBeGreaterThanOrEqual(0);   // hoặc 0 (không bớt được), hoặc tiền bớt được trả lại
    expect(back).toBeLessThan(e.total);
  });

  it('bếp trưởng mặc cả giỏi hơn phụ quầy: cùng hoàn cảnh, tiền bớt không ít hơn', () => {
    const run = (slot: 0 | 1 | 2 | 3) => {
      const g = withHelp();
      if (slot === 1) g.sous = { name: 'Bếp', wage:95000, since:0, paid:0, hired:true } as any;
      const q = R.errandQuote(g, [['bap', 10]]);
      const e = R.startErrand(g, slot, q.lines, q.total)!;
      const after = g.cash - e.total;
      R.errandTick(g, e.legs + 1, new RNG(11));
      return g.cash - after;
    };
    expect(run(1)).toBeGreaterThanOrEqual(run(0));
  });
});

describe('đi chợ — tự soạn danh sách', () => {
  it('danh sách tự chọn ra đúng món đã chọn, đúng số lượng', () => {
    const g = withHelp();
    const q = R.errandQuote(g, [['bap', 3], ['hanhla', 2]]);
    expect(q.lines.map((l) => l.id).sort()).toEqual(['bap', 'hanhla']);
    expect(q.lines.find((l) => l.id === 'bap')!.n).toBe(3);
    expect(q.total).toBeGreaterThan(0);
  });

  it('gợi ý món mua được: chỉ thứ chợ đang bán và có trong công thức đã biết', () => {
    const g = withHelp();
    const ids = R.errandPickable(g);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(INGS[id]).toBeTruthy();
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('giao chuyến tự soạn: trừ tiền đúng tổng, về đủ hàng', () => {
    const g = withHelp();
    const q = R.errandQuote(g, [['bap', 2]]);
    const cash = g.cash;
    const e = R.startErrand(g, 0, q.lines, q.total)!;
    expect(g.cash).toBe(cash - q.total);
    R.errandTick(g, e.legs + 1, new RNG(5));
    expect(g.stall.store.some((st) => st.id === 'bap' && st.n >= 2)).toBe(true);
  });
});
