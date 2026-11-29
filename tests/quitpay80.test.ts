// LƯỢT 80 (sửa 9) — hết cảnh “bấm nút nghỉ ca là có tiền”.
//
// Người chơi báo: *“chỉ cần ấn nút nghỉ việc nghỉ ca gì đó ở chỗ thi công hồ là có tiền”*. Đúng vậy:
// `siteShift` trả tiền công NGAY khi nhận ca rồi mới mở mini-game xúc đất, nên bấm “Bỏ dở” một cái là
// tiền vào túi mà không phải xúc xẻng nào. Cùng lỗi đó có ở ca nước mía, chạy bàn, bốc cá ở cảng và
// buổi bưng trà đá — tất cả đều đã chuyển sang **trả công khi XONG CA**.
//
// Bài này canh bằng mã nguồn (không cần DOM): không hàm “nhận ca” nào được gọi `R.earn` trước khi mở
// mini-game, và mọi đường trả công đều nằm sau điểm kết thúc ca.
import { describe, it, expect } from 'vitest';
// @ts-expect-error — chỉ dùng trong test
import { readFileSync } from 'node:fs';

const acts = readFileSync('src/game/acts.ts', 'utf8');
const anim = readFileSync('src/game/anim.ts', 'utf8');

/** Cắt thân một hàm theo dòng khai báo, tới dòng `  }` đóng hàm ở cấp lớp. */
function body(src: string, start: string): string {
  const at = src.indexOf(start);
  expect(at).toBeGreaterThanOrEqual(0);
  const rest = src.slice(at + start.length);
  const end = rest.search(/\n  \}\n/);
  return rest.slice(0, end < 0 ? 1200 : end);
}

describe('ca phụ hồ ở công trường: chỉ trả công khi xúc xong', () => {
  it('nhận ca KHÔNG trả tiền, cũng không trừ sức, không tính ca', () => {
    const f = body(acts, 'private siteShift(n: Npc) {');
    expect(f).not.toContain("R.earn(g, pay, 'side')");      // trước đây trả ngay ở đây ⇒ lỗi
    expect(f).not.toContain('R.consume(g,');
    expect(f).not.toContain('g.wd.siteShifts');
    // Vẫn canh đủ ba chốt: giờ mở cửa, hết ca trong ngày, kiệt sức.
    expect(f).toContain('R.siteOpenAt(hourOf(g))');
    expect(f).toContain('R.siteShiftsLeft(g) <= 0');
    expect(f.includes('g.st.energy < 30')).toBe(true);
    // Mở ván và truyền hàm “xong ca”.
    expect(f).toContain('ctx.anim.startSiteShift(n, (good, loads) => this.siteShiftDone(n, pay, good, loads))');
  });

  it('xong ca mới trả: công ca + thưởng khéo tay + hao sức + tính một ca', () => {
    const f = body(acts, 'siteShiftDone(n: Npc, pay: number, good: number, loads: number) {');
    expect(f).toContain("R.earn(g, pay, 'side')");
    expect(f).toContain('R.consume(g, { e: -24, h: -7, t: -8, hy: -7, m: -2 })');
    expect(f).toContain('g.wd.siteShifts = (g.wd.siteShifts ?? 0) + 1');
    expect(f).toContain('this.siteBonusPay(good, loads)');
  });

  it('nút “Bỏ dở” giữa ca thì xoá hàm trả công rồi mới đóng khung', () => {
    expect(anim).toMatch(/if \(id === 'quit'\) \{ this\.siteDone = null; this\.stop\(\); return; \}/);
    // Và `siteFinish` chỉ gọi callback sau khi đã đóng khung.
    expect(anim).toMatch(/const cb = this\.siteDone;\s*\n\s*this\.siteDone = null;\s*\n\s*this\.stop\(\);\s*\n\s*cb\?\.\(good, SITE_LOADS\);/);
    // Không còn ai trả công trực tiếp từ lớp diễn hoạt.
    expect(anim).not.toMatch(/ctx\.acts\.siteBonusPay\(/);
  });

  it('dọn khung thì mọi callback trả công bị xoá — không trả hai lần', () => {
    expect(anim).toContain('this.siteDone = null; this.hrDone = null;');
  });
});

describe('ba ca khác cũng không trả trước', () => {
  it('ca nước mía: công trả trong `miaBonusPay`, không trả lúc nhận ca', () => {
    const f = body(acts, 'private miaShift(n: Npc, where: \'xe\' | \'quan\') {');
    expect(f).not.toContain("R.earn(g, pay");
    const pay = body(acts, '  miaBonusPay(good: number, cups: number) {');
    expect(pay).toContain("R.earn(g, pay, 'side')");
    expect(pay).toContain('g.wd.miaShifts = (g.wd.miaShifts ?? 0) + 1');
  });

  it('chạy bàn và bốc cá ở cảng: công trả trong hàm cuối ca', () => {
    const cafe = body(acts, 'private cafeShift(garden = false) {');
    expect(cafe).not.toContain("R.earn(g, pay");
    const cafePay = body(acts, '  cafeBonusPay(good: number, tables: number) {');
    expect(cafePay).toContain("R.earn(g, pay, 'side')");
    expect(cafePay).toContain('g.wd.cafeShifts = (g.wd.cafeShifts ?? 0) + 1');

    const dock = body(acts, '  dockShift() {');
    expect(dock).not.toContain("R.earn(g, pay");
    const dockPay = body(acts, '  dockBonusPay(good: number, crates: number) {');
    expect(dockPay).toContain("R.earn(g, pay, 'side')");
    expect(dockPay).toContain('g.wd.cargoShifts = (g.wd.cargoShifts ?? 0) + 1');
  });

  it('bưng trà đá: bưng đủ ba bàn mới có 12.000₫; “Kết thúc ca” thì không', () => {
    expect(anim).toContain('startTeaShift(n: Npc, done?: () => void)');
    expect(anim).toMatch(/\[-34\.1, 53\.4, -Math\.PI \/ 2\],\s*\n\s*\], done\);/);
    // Chỉ gọi `onDone` ở nhánh ĐỦ bước, sau khi đã đóng khung.
    expect(anim).toMatch(/if \(this\.step >= steps\.length\) \{\s*\n\s*sfx\('coin'\);\s*\n\s*this\.stop\(\);[\s\S]{0,200}onDone\?\.\(\);/);
    // Nút “Kết thúc ca” chỉ đóng khung, không trả công.
    expect(anim).toContain("{ label: 'Kết thúc ca', hot: false, fn: () => this.stop() }");
    // Và lớp game chỉ cộng tiền trong callback đó.
    const i = acts.indexOf("t: 'Phụ bưng trà đá một buổi");
    const slot = acts.slice(i, i + 1200);
    expect(slot).toContain('ctx.anim.startTeaShift(n, () => {');
    expect(slot).toContain("R.earn(g, 12000, 'side')");
    const before = slot.slice(0, slot.indexOf('startTeaShift'));
    expect(before).not.toContain("R.earn(g, 12000");
  });
});
