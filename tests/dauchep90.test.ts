// Lượt 90 — ĐẦU BẾP CHI NHÁNH: tự bê món nấu sẵn từ quầy chính sang, thiếu nữa thì tự nấu mẻ mới.
// Người chơi xin: *“thêm một đầu bếp tự sơ chế/nấu đồ ở các chi nhánh”* — trước đây ba chi nhánh là ba
// lần chạy tay mỗi ngày. Bài này canh: tiền lương, giới hạn khay, chất lượng nấu tự động (kém hơn tay),
// chi nhánh đóng cửa thì không làm gì, và bản lưu cũ (không có `chef`) vẫn mở được.
import { describe, it, expect } from 'vitest';
import { fresh, give } from './helpers';
import type { Game } from '../src/sim/state';
import * as R from '../src/sim/rules';
import { KEEPER_POOL } from '../src/data/people';
import { migrate } from '../src/sim/state';

function chain(): Game {
  const g = fresh();
  g.cash = 400000000;
  g.stall = { ...g.stall, tier: 7, where: 'placed', spot: 'matbang_tb', open: true, cond: 100 };
  g.gear.chuoi = 1;
  // đủ đồ nghề để `canSell` cho qua (nồi, bếp, ly…) — đầu bếp chỉ nấu món người chơi bán được
  for (const id of ['ganh', 'daothot', 'bepthan', 'vi', 'noi', 'chao', 'ly']) g.gear[id] = 1;
  give(g, 'than', 6);
  g.min = 9 * 60;
  R.openBranch(g, 'cho');
  return g;
}
/** Mở chi nhánh ở chợ, có người trông coi (chưa có đầu bếp). */
function branch(): Game {
  const g = chain();
  R.hireKeeper(g, KEEPER_POOL[0], 0);
  return g;
}

describe('đầu bếp chi nhánh — thuê, nghỉ, lương', () => {
  it('chi nhánh mới mở thì chưa có đầu bếp, nhịp tự động không làm gì', () => {
    const g = branch();
    expect(g.branches[0].chef).toBeNull();
    const r = R.branchChefTick(g);
    expect(r.branches).toBe(0);
    expect(r.moved + r.cooked).toBe(0);
    expect(R.branchChefOn(g, 0)).toBe(false);
  });

  it('thuê đầu bếp: trừ đúng một ngày lương, không thuê trùng, cho nghỉ thì về tay không', () => {
    const g = branch();
    const c = R.chefCandidate(g, 0);
    const cash = g.cash;
    expect(R.hireChef(g, c, 0)).toBe(true);
    expect(g.cash).toBe(cash - c.wage);
    expect(g.branches[0].chef?.name).toBe(c.name);
    expect(R.branchChefOn(g, 0)).toBe(true);
    expect(R.hireChef(g, c, 0)).toBe(false);          // đã có người rồi
    const out = R.fireChef(g, 0);
    expect(out?.name).toBe(c.name);
    expect(g.branches[0].chef).toBeNull();
  });

  it('không đủ tiền trả ngày lương đầu thì không thuê, ví nguyên vẹn', () => {
    const g = branch();
    const c = R.chefCandidate(g, 0);
    g.cash = c.wage - 1000;
    expect(R.hireChef(g, c, 0)).toBe(false);
    expect(g.branches[0].chef).toBeNull();
  });

  it('hai chi nhánh thuê hai đầu bếp khác tên nhau', () => {
    const g = chain();
    R.openBranch(g, 'vp');
    R.hireChef(g, R.chefCandidate(g, 0), 0);
    const c2 = R.chefCandidate(g, 1);
    expect(c2.name).not.toBe(g.branches[0].chef!.name);
    expect(R.hireChef(g, c2, 1)).toBe(true);
  });

  it('qua ngày: trả lương đầu bếp, thiếu tiền thì nghỉ (chi nhánh vẫn bán hàng còn sẵn)', () => {
    const g = branch();
    const c = R.chefCandidate(g, 0);
    R.hireChef(g, c, 0);
    const before = g.cash;
    // lương thuê + thuê chỗ + lương người trông coi + lương đầu bếp
    R.branchNewDay(g);
    const b = g.branches[0];
    expect(g.cash).toBe(before - (b.rent + (b.keeper?.wage ?? 0) + c.wage));
    expect(b.chef?.name).toBe(c.name);
    // ví cạn: ngày sau không trả nổi ⇒ đầu bếp nghỉ
    g.cash = 0;
    R.branchNewDay(g);
    expect(g.branches[0].chef).toBeNull();
  });
});

describe('đầu bếp chi nhánh — tiếp hàng & tự nấu', () => {
  it('khay chi nhánh trống + quầy chính có món sẵn ⇒ tự bê sang (không tốn nguyên liệu)', () => {
    const g = branch();
    R.hireChef(g, R.chefCandidate(g, 0), 0);
    g.rec.tra_da.known = true; g.rec.tra_da.on = true; g.rec.tra_da.price = 5000;
    g.stall.ready.push({ rid: 'tra_da', n: 14, q: 0.9, at: g.min, cost: 800 });
    const r = R.branchChefTick(g);
    expect(r.moved).toBe(R.BRANCH_CHEF_FULL);
    expect(R.branchStock(g)).toBe(R.BRANCH_CHEF_FULL);
    expect(R.readyCount(g, 'tra_da')).toBe(14 - R.BRANCH_CHEF_FULL);
    expect(r.cooked).toBe(0);
  });

  it('không có món sẵn nhưng đủ nguyên liệu ⇒ tự nấu, chất lượng dưới trần tự động', () => {
    const g = branch();
    R.hireChef(g, R.chefCandidate(g, 0), 0);
    g.rec.tra_da.known = true; g.rec.tra_da.on = true; g.rec.tra_da.price = 5000;
    give(g, 'tra', 2); give(g, 'da', 6);
    const trBefore = g.stall.store.find((s) => s.id === 'tra')!.n;
    const r = R.branchChefTick(g);
    expect(r.cooked).toBeGreaterThan(0);
    const b = g.branches[0];
    const dish = b.ready.find((x) => x.rid === 'tra_da');
    expect(dish).toBeTruthy();
    expect(dish!.q).toBeLessThanOrEqual(R.CHEF_Q_MAX);
    expect(dish!.q).toBeGreaterThan(0.2);
    // nguyên liệu bị trừ đúng ở kho quầy chính
    expect(g.stall.store.find((s) => s.id === 'tra')!.n).toBeLessThan(trBefore);
    // món tự nấu KHÔNG nằm lại khay quầy chính (đã bê hết sang chi nhánh)
    expect(g.stall.ready.find((x) => x.rid === 'tra_da')).toBeFalsy();
  });

  it('thiếu nguyên liệu thì không nấu bừa, khay vẫn trống', () => {
    const g = branch();
    R.hireChef(g, R.chefCandidate(g, 0), 0);
    g.rec.tra_da.known = true; g.rec.tra_da.on = true;
    const r = R.branchChefTick(g);
    expect(r.cooked).toBe(0);
    expect(R.branchStock(g)).toBe(0);
  });

  it('khay đã đủ thì đầu bếp thôi, không nấu thêm cho chật', () => {
    const g = branch();
    R.hireChef(g, R.chefCandidate(g, 0), 0);
    g.rec.tra_da.known = true; g.rec.tra_da.on = true;
    give(g, 'tra', 4); give(g, 'da', 10);
    g.branches[0].ready.push({ rid: 'tra_da', n: R.BRANCH_CHEF_FULL, q: 0.9, at: g.min, cost: 800 });
    const r = R.branchChefTick(g);
    expect(r.moved).toBe(0);
    expect(r.cooked).toBe(0);
    expect(R.branchStock(g)).toBe(R.BRANCH_CHEF_FULL);
  });

  it('chi nhánh tạm đóng ⇒ đầu bếp nghỉ, không tiếp hàng', () => {
    const g = branch();
    R.hireChef(g, R.chefCandidate(g, 0), 0);
    g.branches[0].open = false;
    g.stall.ready.push({ rid: 'tra_da', n: 14, q: 0.9, at: g.min, cost: 800 });
    const r = R.branchChefTick(g);
    expect(r.branches).toBe(0);
    expect(R.branchStock(g)).toBe(0);
  });

  it('nhiều chi nhánh: mỗi đầu bếp chỉ lo khay của mình', () => {
    const g = branch();
    R.openBranch(g, 'vp');
    R.hireKeeper(g, KEEPER_POOL[1], 1);
    R.hireChef(g, R.chefCandidate(g, 0), 0);
    g.stall.ready.push({ rid: 'tra_da', n: 30, q: 0.9, at: g.min, cost: 800 });
    const r = R.branchChefTick(g);
    expect(r.branches).toBe(1);                       // chỉ chi nhánh có đầu bếp
    expect(g.branches[0].ready.reduce((a, x) => a + x.n, 0)).toBe(R.BRANCH_CHEF_FULL);
    expect(g.branches[1].ready.length).toBe(0);
  });
});

describe('đầu bếp chi nhánh — bản lưu', () => {
  it('lưu/tải giữ nguyên đầu bếp của từng chi nhánh', () => {
    const g = branch();
    const c = R.chefCandidate(g, 0);
    R.hireChef(g, c, 0);
    const back = migrate(JSON.parse(JSON.stringify(g)))!;
    expect(back.branches[0].chef?.name).toBe(c.name);
    expect(back.branches[0].chef?.wage).toBe(c.wage);
    expect(R.branchChefOn(back, 0)).toBe(true);
  });

  it('bản lưu cũ (chưa có trường chef) mở lên vẫn chạy: chef = null', () => {
    const g = branch();
    const raw = JSON.parse(JSON.stringify(g));
    delete raw.branches[0].chef;
    const back = migrate(raw)!;
    expect(back.branches[0].chef).toBeNull();
    expect(R.branchChefOn(back, 0)).toBe(false);
  });
});
