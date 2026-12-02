// Lượt 88 — NHIỀU CHI NHÁNH (bậc 7). TODO từng ghi “bậc 7 mới mở được một chi nhánh”, tức mục
// “nhiều chi nhánh” chưa làm. Nay `g.branches` là mảng và bài này canh những chỗ dễ vỡ khi đổi:
// mọi chi nhánh đều bán/khoá sổ/đóng tiền thuê, app liệt kê đủ dòng, người trông không trùng nhau,
// và bản lưu cũ (chỉ có `branch`) vẫn đọc lên đúng.
import { describe, it, expect } from 'vitest';
import { fresh } from './helpers';
import type { Game } from '../src/sim/state';
import * as R from '../src/sim/rules';
import { BRANCH_SITES } from '../src/data/gear';
import { KEEPER_POOL } from '../src/data/people';
import { migrate } from '../src/sim/state';
import { RNG } from '../src/core/util';

function chain(): Game {
  const g = fresh();
  g.cash = 400000000;
  g.stall = { ...g.stall, tier: 7, where: 'placed', spot: 'matbang_tb', open: true, cond: 100 };
  g.gear.chuoi = 1;
  g.min = 9 * 60;
  return g;
}
/** Mở chi nhánh `spot` có người trông + 8 phần cơm sườn trên khay. */
function open(g: Game, spot: string, chunks = 8): void {
  R.openBranch(g, spot);
  R.hireKeeper(g, KEEPER_POOL[0], g.branches.length - 1);
  g.rec.com_suon.known = true; g.rec.com_suon.on = true; g.rec.com_suon.price = 35000;
  g.stall.ready.push({ rid: 'com_suon', n: chunks, q: 0.9, at: g.min, cost: 12000 });
  R.moveToBranch(g, 'com_suon', chunks, g.branches.length - 1);
}

describe('nhiều chi nhánh — dữ liệu & luật', () => {
  it('mở 2 chi nhánh: mỗi cái giữ khay riêng, tổng tồn kho cộng dồn', () => {
    const g = chain();
    open(g, 'cho', 6);
    open(g, 'vp', 4);
    expect(g.branches.map((b) => b.spot)).toEqual(['cho', 'vp']);
    expect(g.branches[0].ready[0].n).toBe(6);
    expect(g.branches[1].ready[0].n).toBe(4);
    expect(R.branchStock(g)).toBe(10);
    expect(R.branchSelling(g)).toBe(true);
  });

  it('bán hàng: cả hai chi nhánh đều bán và cả hai đều ghi sổ', () => {
    const g = chain();
    open(g, 'cho', 12);
    open(g, 'vp', 12);
    const rng = new RNG(9);
    let sold = 0;
    for (let i = 0; i < 12; i++) sold += R.branchTick(g, 20, rng).sold;
    expect(sold).toBeGreaterThan(0);
    // cả hai cùng bán (khu chợ và phố văn phòng đều có khách giờ trưa)
    expect(g.branches[0].led.sold).toBeGreaterThan(0);
    expect(g.branches[1].led.sold).toBeGreaterThan(0);
    expect(g.branches[0].led.revenue + g.branches[1].led.revenue).toBeGreaterThan(0);
  });

  it('khoá sổ ngày: mỗi chi nhánh đóng thuê riêng, ghi lịch sử riêng', () => {
    const g = chain();
    open(g, 'cho');
    open(g, 'vp');
    // mỗi chi nhánh tự trả thuê + lương người trông của mình
    const out = g.branches.reduce((a, b) => a + b.rent + (b.keeper ? b.keeper.wage : 0), 0);
    const cash = g.cash;
    R.branchNewDay(g);
    expect(g.cash).toBe(cash - out);
    expect(g.branches.every((b) => b.hist.length === 1)).toBe(true);
    expect(g.branches.every((b) => b.tot.days === 1)).toBe(true);
    // ngày mới: khay dọn sạch, mất món ế ghi vào từng sổ
    expect(g.branches.every((b) => b.ready.length === 0)).toBe(true);
  });

  it('app Quản lý cửa hàng liệt kê đủ dòng, bật/tắt đúng chi nhánh thứ hai', () => {
    const g = chain();
    open(g, 'cho');
    open(g, 'vp');
    const rows = R.shopRows(g);
    expect(rows.map((r) => r.id)).toEqual(['main', 'branch', 'branch2']);
    expect(rows[2].name).toContain('Chi nhánh 2');
    expect(R.setShopOpen(g, 'branch2', false)).toBe('ok');
    expect(g.branches[0].open).toBe(true);
    expect(g.branches[1].open).toBe(false);
    expect(R.branchOfRow(g, 'branch2')).toBe(g.branches[1]);
    expect(R.branchOfRow(g, 'main')).toBeNull();
    // thuê chỗ khác nữa thì có dòng thứ ba
    open(g, 'cv');
    expect(R.shopRows(g).map((r) => r.id)).toEqual(['main', 'branch', 'branch2', 'branch3']);
  });

  it('người trông coi không bị thuê trùng một người cho hai chi nhánh', () => {
    const g = chain();
    R.openBranch(g, 'cho');
    R.hireKeeper(g);
    expect(R.keeperCandidate(g).name).not.toBe(g.branches[0].keeper!.name);
    R.openBranch(g, 'vp');
    R.hireKeeper(g, R.keeperCandidate(g), 1);
    expect(g.branches[1].keeper!.name).not.toBe(g.branches[0].keeper!.name);
  });

  it('chỗ đã có chi nhánh / hết suất thì không mở được, lý do đọc được', () => {
    const g = chain();
    for (const s of BRANCH_SITES) R.openBranch(g, s.spot);
    expect(g.branches.length).toBe(Math.min(R.BRANCH_MAX, BRANCH_SITES.length));
    expect(R.branchGate(g, 'cho').ok).toBe(false);
    expect(R.branchGate(g, 'cho').why.length).toBeGreaterThan(10);
  });

  it('lưu/tải: `branches` vào bản lưu, getter `branch` thì không (không sinh hai nguồn sự thật)', () => {
    const g = chain();
    open(g, 'cho');
    open(g, 'vp');
    const raw = JSON.parse(JSON.stringify(g));
    expect(raw.branch).toBeUndefined();
    expect(raw.branches.length).toBe(2);
    expect(Object.keys(raw).includes('branch')).toBe(false);
    const back = migrate(raw)!;
    expect(back.branches.length).toBe(2);
    expect(back.branch).toBe(back.branches[0]);
    expect(back.branches[1].keeper?.name).toBe(g.branches[1].keeper?.name);
  });

  it('bản lưu CŨ chỉ có một `branch` vẫn đọc lên thành mảng một phần tử', () => {
    const g = chain();
    open(g, 'cho');
    const raw = JSON.parse(JSON.stringify(g));
    raw.branch = raw.branches[0];
    delete raw.branches;
    const back = migrate(raw)!;
    expect(back.branches.length).toBe(1);
    expect(back.branch?.spot).toBe('cho');
    expect(R.shopRows(back).some((r) => r.id === 'branch')).toBe(true);
  });
});
