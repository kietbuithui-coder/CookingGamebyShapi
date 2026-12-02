// Lượt 91 — GHIM MÓN ĐANG BÁN LÊN ĐẦU THỰC ĐƠN.
// Người chơi: *“ghim những món đang bật để nấu lên đầu để đỡ kéo xuống”*.
// Có 60 món đã học; nếu món đang bán nằm lẫn giữa danh sách thì mỗi lần chỉnh giá phải lăn chuột tìm.
import { describe, it, expect } from 'vitest';
import { fresh } from './helpers';
import * as R from '../src/sim/rules';
import { RECIPE_LIST } from '../src/data/recipes';

/** Ván mới biết 6 món, bật 2 món ở giữa danh sách. */
function shop() {
  const g = fresh();
  const ids = RECIPE_LIST.slice(0, 6).map((r) => r.id);
  for (const id of ids) g.rec[id].known = true;
  g.rec[ids[2]].on = true;
  g.rec[ids[4]].on = true;
  return { g, ids };
}

describe('menuForPanel — món đang bán đứng đầu', () => {
  it('món đang bật bán lên trước, món chưa bật theo sau', () => {
    const { g, ids } = shop();
    const list = R.menuForPanel(g).map((r) => r.id);
    expect(list.slice(0, 2)).toEqual([ids[2], ids[4]]);
    expect(list.slice(2)).toEqual([ids[0], ids[1], ids[3], ids[5]]);
  });

  it('trong mỗi nhóm giữ nguyên thứ tự cũ (không nhảy loạn mỗi lần vẽ lại)', () => {
    const { g } = shop();
    const on = R.menuForPanel(g).filter((r) => g.rec[r.id].on).map((r) => r.id);
    const off = R.menuForPanel(g).filter((r) => !g.rec[r.id].on).map((r) => r.id);
    expect(on).toEqual(RECIPE_LIST.map((r) => r.id).filter((id) => on.includes(id)));
    expect(off).toEqual(RECIPE_LIST.map((r) => r.id).filter((id) => off.includes(id)));
  });

  it('chỉ có món đã học, không lẫn món chưa biết', () => {
    const { g, ids } = shop();
    expect(R.menuForPanel(g).map((r) => r.id).sort()).toEqual([...ids].sort());
  });

  it('bật thêm một món là nó nhảy lên đầu ngay', () => {
    const { g, ids } = shop();
    g.rec[ids[5]].on = true;
    expect(R.menuForPanel(g)[2].id).toBe(ids[5]);
  });

  it('tắt hết thì danh sách vẫn đủ món, chỉ là không ai ở nhóm đầu', () => {
    const { g, ids } = shop();
    for (const id of ids) g.rec[id].on = false;
    const list = R.menuForPanel(g);
    expect(list.length).toBe(ids.length);
    expect(list.some((r) => g.rec[r.id].on)).toBe(false);
    expect(list.map((r) => r.id)).toEqual(ids);
  });
});
