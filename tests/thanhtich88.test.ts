// Lượt 88 — BẢNG THÀNH TÍCH (việc còn treo: “chưa có bảng thành tích / thống kê sau khi chơi xong,
// mới có tổng kết cuối ngày”).
//
// Canh ba thứ dễ hỏng: (1) thành tích chỉ mở MỘT lần — mở sổ ra xem không được dội thông báo lại;
// (2) tiến độ không tràn quá mốc (thanh tiến độ vẽ bằng % nên tràn là vẽ sai);
// (3) thành tích “cửa sau” (Dứt nợ) chỉ hiện khi đã từng vay, và bản lưu cũ (không có `ach`) mở lên không lỗi.
import { describe, it, expect } from 'vitest';
import { fresh } from './helpers';
import * as ACH from '../src/sim/achieve';
import * as R from '../src/sim/rules';
import { ACHIEVES, ACHIEVE_BY_ID } from '../src/data/achieve';
import { migrate } from '../src/sim/state';

describe('bảng thành tích', () => {
  it('mỗi thành tích có id duy nhất, mô tả đủ dài và mốc dương', () => {
    const ids = ACHIEVES.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(12);
    for (const a of ACHIEVES) {
      expect(a.name.length).toBeGreaterThan(3);
      expect(a.desc.length).toBeGreaterThan(15);
      expect(a.goal).toBeGreaterThan(0);
      expect(typeof a.prog).toBe('function');
    }
    expect(ACHIEVE_BY_ID.get('khach_dau')?.name).toContain('Mẻ hàng');
  });

  it('ván mới thì chưa đạt gì, và không báo gì', () => {
    const g = fresh();
    expect(ACH.doneIds(g).size).toBe(0);
    expect(ACH.syncAchievements(g)).toEqual([]);
    expect(ACH.summary(g).done).toBe(0);
  });

  it('bán được khách đầu tiên là mở khoá “Mẻ hàng đầu tiên”, và chỉ báo MỘT lần', () => {
    const g = fresh();
    g.tot.served = 1;
    const freshAch = ACH.syncAchievements(g);
    expect(freshAch.map((a) => a.id)).toContain('khach_dau');
    expect(g.ach).toContain('khach_dau');
    // lần sau không báo lại (mở sổ nhiều lần không dội thông báo)
    expect(ACH.syncAchievements(g)).toEqual([]);
    expect(ACH.isDone(g, ACHIEVE_BY_ID.get('khach_dau')!)).toBe(true);
  });

  it('tiến độ kẹp trong [0, mốc] nên thanh % không tràn', () => {
    const g = fresh();
    g.tot.served = 5000; g.xp = 1e9; g.day = 500;
    for (const a of ACHIEVES) {
      const p = ACH.progressOf(g, a);
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThanOrEqual(a.goal);
    }
  });

  it('thiếu đúng 1 khách thì hiện 99/100 chứ chưa mở khoá', () => {
    const g = fresh();
    g.tot.served = 99;
    const row = ACH.summary(g).rows.find((r) => r.def.id === 'tram_khach')!;
    expect(row.done).toBe(false);
    expect(row.prog).toBe(99);
  });

  it('“Dứt nợ” chỉ hiện khi từng vay, và mở khoá khi trả sạch', () => {
    const g = fresh();
    expect(ACH.shown(g).some((a) => a.id === 'sach_no')).toBe(false);
    g.housing = 'tro'; g.cash = 0; g.rep = 40;
    expect(R.borrow(g, 'bank', 500000)).toBe(true);
    expect(ACH.shown(g).some((a) => a.id === 'sach_no')).toBe(true);
    expect(ACH.summary(g).rows.find((r) => r.def.id === 'sach_no')!.done).toBe(false);
    g.cash = 600000;
    R.repay(g, g.debts[0].id, g.debts[0].owed);
    expect(ACH.syncAchievements(g).map((a) => a.id)).toContain('sach_no');
  });

  it('đã đạt thì xếp lên trước trong sổ', () => {
    const g = fresh();
    g.tot.served = 1;
    ACH.syncAchievements(g);
    const rows = ACH.summary(g).rows;
    expect(rows[0].done).toBe(true);
  });

  it('bản lưu cũ không có trường `ach` vẫn mở được (không mất thành tích đã đạt về sau)', () => {
    const g = fresh();
    const raw = JSON.parse(JSON.stringify(g));
    delete raw.ach;
    const back = migrate(raw)!;
    expect(Array.isArray(back.ach)).toBe(true);
    expect(back.ach).toEqual([]);
    // đủ điều kiện thì lần kiểm đầu tiên vẫn mở lại được
    back.tot.served = 1;
    expect(ACH.syncAchievements(back).map((a) => a.id)).toContain('khach_dau');
  });

  it('bản lưu có `ach` rác thì bỏ, không làm hỏng ván', () => {
    const g = fresh();
    const raw = JSON.parse(JSON.stringify(g));
    raw.ach = ['khach_dau', 42, null, { x: 1 }];
    const back = migrate(raw)!;
    expect(back.ach).toEqual(['khach_dau']);
  });
});
