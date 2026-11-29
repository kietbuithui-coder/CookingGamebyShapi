// LƯỢT 80 (sửa 8) — ăn buffet thành mini-game thật.
//
// Người chơi dặn: *“làm mini game ăn buffet dài một tí (hồi thêm điểm vui nữa nha và hồi sức lẫn tí
// nước)”*. Trước đây ăn buffet là một cú bấm ăn liền: no 80 · nước 45 · vui 14 · sức 6, không có gì
// để chơi. Nay một suất là **12 đĩa** gắp trên băng chuyền, và phần thưởng lớn hơn hẳn — nhất là điểm
// vui và năng lượng. Bài này canh luật thưởng (thuần số, không cần DOM) và canh dây nối vào lớp game.
import { describe, it, expect } from 'vitest';
// @ts-expect-error — chỉ dùng trong test
import { readFileSync } from 'node:fs';
import * as R from '../src/sim/rules';

const anim = readFileSync('src/game/anim.ts', 'utf8');
const acts = readFileSync('src/game/acts.ts', 'utf8');

describe('một suất buffet mười hai đĩa', () => {
  it('dài hơn hẳn các ca làm việc ba lượt', () => {
    expect(R.BUFFET_PLATES).toBe(12);
    expect(R.BUFFET_PLATES).toBeGreaterThanOrEqual(10);
  });

  it('gắp càng nhiều đĩa càng no, càng vui, càng lại sức, càng đỡ khát', () => {
    const none = R.buffetMeal(0), half = R.buffetMeal(6), full = R.buffetMeal(R.BUFFET_PLATES);
    for (const k of ['h', 't', 'm', 'e'] as const) {
      expect(none[k]).toBeLessThan(half[k]);
      expect(half[k]).toBeLessThan(full[k]);
    }
    expect(full).toEqual({ h: 86, t: 48, m: 44, e: 24 });
    expect(none).toEqual({ h: 50, t: 24, m: 20, e: 10 });
  });

  it('so với bản ăn liền cũ (no 80 · nước 45 · vui 14 · sức 6): vui gấp ba, sức gấp bốn', () => {
    const old = { h: 80, t: 45, m: 14, e: 6 };
    const full = R.buffetMeal(R.BUFFET_PLATES);
    expect(full.m).toBeGreaterThanOrEqual(old.m * 3);       // “hồi thêm điểm vui”
    expect(full.e).toBeGreaterThanOrEqual(old.e * 4);       // “hồi sức”
    expect(full.t).toBeGreaterThan(old.t);                  // “lẫn tí nước”
    expect(full.h).toBeGreaterThan(old.h);                  // ăn trọn suất thì no hơn
    // Ăn hụt nửa vẫn không tệ hơn bản cũ về tinh thần.
    expect(R.buffetMeal(6).m).toBeGreaterThan(old.m);
    expect(R.buffetMeal(6).e).toBeGreaterThan(old.e);
  });

  it('kẹp số đĩa trong 0…12 — gắp quá hay số âm cũng không vượt trần', () => {
    expect(R.buffetMeal(99)).toEqual(R.buffetMeal(R.BUFFET_PLATES));
    expect(R.buffetMeal(-5)).toEqual(R.buffetMeal(0));
    for (const p of [0, 1, 5, 11, 12]) {
      const e = R.buffetMeal(p);
      for (const v of [e.h, e.t, e.m, e.e]) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThanOrEqual(100); }
    }
  });
});

describe('dây nối vào lớp game', () => {
  it('vách ngăn buffet mở mini-game gắp đĩa thay vì ăn liền', () => {
    const at = acts.indexOf('private buffetOpts(');
    const fn = acts.slice(at, acts.indexOf('private buffetLearn(', at));
    expect(fn).toContain('ctx.anim.startBuffetEat(n, eat)');
    expect(fn).toContain('const eff = R.buffetMeal(plates)');
    expect(fn).toContain('R.consume(g, eff)');
    expect(fn).not.toMatch(/R\.consume\(g, \{ h: 80, t: 45, m: 14, e: 6 \}\)/);   // ăn liền cũ đã bỏ
  });

  it('tính tiền CUỐI bữa: bỏ dở hay mở lỗi thì không mất đồng nào', () => {
    const at = acts.indexOf('private buffetOpts(');
    const fn = acts.slice(at, acts.indexOf('private buffetLearn(', at));
    // `R.spend` nằm BÊN TRONG hàm `eat` (chạy khi hết suất), không phải trước khi mở mâm.
    const spendAt = fn.indexOf('R.spend(g, R.BUFFET_PRICE');
    expect(spendAt).toBeGreaterThan(fn.indexOf('const eat = (plates: number, total: number) =>'));
    expect(spendAt).toBeLessThan(fn.indexOf('ctx.anim.startBuffetEat'));
    expect(fn).toMatch(/catch \(err\)[\s\S]{0,240}chưa trừ đồng nào/);
  });

  it('mười hai đĩa, mỗi đĩa một nhịp GIỮ/NHẢ, hai giây một nhịp', () => {
    expect(anim).toContain('startBuffetEat(n: Npc, done: (plates: number, total: number) => void)');
    expect(anim).toMatch(/hrStart\('buffet_eat',[\s\S]{0,160}BUFFET_PLATES, \[0\.58, 0\.8\], 2\.0, done\)/);
    expect(anim).toContain("'BUFFET BĂNG CHUYỀN 99K — ĂN THOẢ THÍCH'");
    expect(anim).toContain("'GẮP ĐĨA'");
    expect(anim).toContain("| 'buffet_eat';");                       // có kiểu diễn hoạt riêng
    expect(anim).toContain('anchors.buffet_quay');                    // đứng đúng chỗ khách trước quầy
  });
});
