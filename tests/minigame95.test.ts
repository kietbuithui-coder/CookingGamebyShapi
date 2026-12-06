// LƯỢT 95 — sáu chỗ nhỏ trong các mini-game, gom lại một lượt:
//   1. Bàn bida vẽ DỌC mà lỗ giữa lại nằm trên băng ngắn ⇒ dời về hai băng dài (u = ±HW).
//   2. Bỏ dở giữa chừng vẫn mất than/gas đã đốt dù chưa ra được món nào ⇒ trả lại phần chưa đốt.
//   3. Rót nước xong, chén nước còn nằm lại trên bàn tới hết món ⇒ dọn sau khi rót.
//   4. Nhãn “Đi lại 1 nước” của cờ dễ hiểu thành lùi một ply ⇒ ghi rõ “Lùi một lượt”.
//   5. Chồng đĩa bẩn trong mini-game rửa chén đứng yên cả ca ⇒ vơi dần theo số đĩa đã rửa.
//   6. Bỏ giữa chừng ván đua vẫn đua lại được vô hạn trong ngày ⇒ khoá lượt ngay lúc ghi tên.
import { describe, it, expect } from 'vitest';
// @ts-expect-error — chỉ dùng trong test
import { readFileSync } from 'node:fs';
import * as R from '../src/sim/rules';
import * as RC from '../src/sim/race';
import { fresh, withStall, give } from './helpers';
import { BIDA_HW, BIDA_HL, BIDA_POCKETS } from '../src/game/bidaBoard';

const anim = readFileSync('src/game/anim.ts', 'utf8');
const cook = readFileSync('src/cook/cook.ts', 'utf8');
const games = readFileSync('src/cook/games.ts', 'utf8');
const race = readFileSync('src/game/race.ts', 'utf8');

describe('bida: lỗ giữa nằm trên băng dài (lượt 95)', () => {
  it('sáu lỗ đúng chỗ: bốn góc + hai lỗ giữa hai băng dài', () => {
    expect(BIDA_POCKETS.length).toBe(6);
    expect(BIDA_POCKETS).toContainEqual([-BIDA_HW, -BIDA_HL]);
    expect(BIDA_POCKETS).toContainEqual([BIDA_HW, -BIDA_HL]);
    expect(BIDA_POCKETS).toContainEqual([-BIDA_HW, BIDA_HL]);
    expect(BIDA_POCKETS).toContainEqual([BIDA_HW, BIDA_HL]);
    // Bàn vẽ dọc (dài theo trục v) ⇒ lỗ giữa phải nằm trên hai băng DÀI, tức u = ±HW.
    expect(BIDA_POCKETS).toContainEqual([-BIDA_HW, 0]);
    expect(BIDA_POCKETS).toContainEqual([BIDA_HW, 0]);
    // Không còn lỗ giữa trên băng ngắn [0, ±HL] — đó là lỗi cũ.
    expect(BIDA_POCKETS.some(([u, v]) => u === 0 && Math.abs(v) === BIDA_HL)).toBe(false);
  });

  it('vật lý dùng chung BIDA_POCKETS nên lỗ vẽ lại đúng là lỗ ăn bi', () => {
    expect(anim).toContain('inPocket(');
    expect(anim).toMatch(/BIDA_POCKETS[\s\S]{0,400}inPocket|inPocket[\s\S]{0,400}BIDA_POCKETS/);
  });
});

describe('bỏ dở nấu: trả lại than/gas đã đốt (lượt 95)', () => {
  it('fuelNeed biết số bước đốt và ưu đãi 65 % gas của bếp công nghiệp', () => {
    const than = withStall();                       // bếp than
    expect(R.stove(than)).toBe('bepthan');
    expect(R.fuelNeed(than, 3)).toBe(3);

    const gas = withStall();
    delete gas.gear.bepthan; gas.gear.bep_cn = 100;
    expect(R.stove(gas)).toBe('bepgas');
    expect(R.fuelNeed(gas, 2)).toBeCloseTo(1.3, 6);  // 2 × 0,65
  });

  it('đốt bao nhiêu thì trả lại đúng bấy nhiêu', () => {
    const g = withStall(); give(g, 'than', 2);
    g.stall.fuel = 5; g.stall.fuelKind = 'than';
    const need = R.fuelNeed(g, 2);
    expect(R.useFuel(g, 2)).toBe(true);
    expect(g.stall.fuel).toBeCloseTo(5 - need, 6);
    expect(R.refundFuel(g, { kind: 'than', amount: need })).toBeCloseTo(need, 6);
    expect(g.stall.fuel).toBeCloseTo(5, 6);         // về đúng như trước khi nhóm bếp
  });

  it('đổi loại nhiên liệu giữa chừng thì không trả nhầm sang bình khác', () => {
    const g = withStall();
    g.stall.fuel = 7; g.stall.fuelKind = 'gas';
    expect(R.refundFuel(g, { kind: 'than', amount: 2 })).toBe(0);
    expect(g.stall.fuel).toBe(7);
    expect(R.refundFuel(g, null)).toBe(0);
    expect(R.refundFuel(g, { kind: 'than', amount: 0 })).toBe(0);
  });

  it('lớp nấu ghi lại số đã đốt, xong món thì quên, bỏ dở thì trả', () => {
    expect(cook).toContain('private fuelSpent:');
    expect(cook).toContain('const amount = fuelNeed(g, heats);');
    expect(cook).toContain('this.fuelSpent = { kind, amount };');
    // Xong món: lửa đã thành món, không trả nữa — nhưng chỉ quên SAU khi đã qua bước cuối,
    // bỏ dở giữa chuỗi vẫn phải còn ký ức để trả lại phần chưa thành món.
    const adv = cook.slice(cook.indexOf('private advance()'), cook.indexOf('private wear('));
    expect(adv).toContain('this.fuelSpent = null;');
    const guard = adv.indexOf('if (this.idx < this.steps.length) { this.next(); return; }');
    expect(guard, 'thiếu chốt “còn bước thì đi tiếp” trong advance()').toBeGreaterThan(-1);
    expect(adv.indexOf('this.fuelSpent = null;')).toBeGreaterThan(guard);
    // Bỏ dở: trả lại phần đã đốt.
    const abort = cook.slice(cook.indexOf('  abort() {'), cook.indexOf('  private exit()'));
    expect(abort).toContain('refundFuel(ctx.g, this.fuelSpent)');
    expect(abort).toContain('than/gas chưa đốt được trả lại');
  });
});

describe('rót nước xong dọn chén (lượt 95)', () => {
  const asm = games.slice(games.indexOf('export class AssembleGame'), games.indexOf('export class WashGame'));
  it('endPour đặt lại pourBowl rồi mới sang lớp kế', () => {
    expect(asm).toContain('this.pourBowl = -1; this.nextLayer();');
  });
  it('chén đã rót không còn được giữ sáng trên bàn', () => {
    expect(asm).toContain('this.pourBowl === this.bowls.indexOf(b)');
    // Khi không rót mà còn giữ chỉ số cũ thì nhánh dưới mới trả chén về tư thế thường.
    expect(asm).toContain('else if (this.pourBowl >= 0)');
  });
});

describe('nhãn lùi lượt của bàn cờ (lượt 95)', () => {
  it('nói rõ lùi cả một lượt, gồm cả nước máy đáp', () => {
    expect(anim).toContain("label: 'Lùi một lượt (cả nước máy)'");
    expect(anim).not.toContain("label: 'Đi lại 1 nước'");
  });
});

describe('chồng đĩa bẩn vơi dần (lượt 95)', () => {
  const wash = games.slice(games.indexOf('export class WashGame'), games.indexOf('export { mix }'));
  it('dựng total − 1 đĩa trang trí bên cạnh đĩa đang rửa', () => {
    expect(wash).toContain('private stack: THREE.Mesh[] = [];');
    expect(wash).toContain('Math.max(0, this.total - 1)');
    expect(wash).toContain('private refreshStack()');
  });
  it('rửa xong một đĩa là ẩn một đĩa trong chồng', () => {
    expect(wash).toContain('i < Math.max(0, this.total - 1 - this.n)');
    expect(wash).toMatch(/this\.n\+\+; this\.refreshStack\(\)/);
  });
  it('ca rửa chén dọn nút của ván trước (bida để lại nút Xoay/ĐÁNH)', () => {
    expect(cook).toMatch(/wash\(st: Station[\s\S]{0,500}cookButtons\(\[\]\)/);
  });
});

describe('đua xe: ghi tên là khoá lượt trong ngày (lượt 95)', () => {
  it('beginRaceDay khoá đúng ngày, sang ngày khác lại đua được', () => {
    const g = fresh();
    g.day = 7; g.flags.raceDay = -1;
    expect(RC.racedToday(g)).toBe(false);
    RC.beginRaceDay(g);
    expect(g.flags.raceDay).toBe(7);
    expect(RC.racedToday(g)).toBe(true);
    g.day = 8;
    expect(RC.racedToday(g)).toBe(false);
  });

  it('RaceSystem.start gọi beginRaceDay, abort nói rõ mất lượt hôm nay', () => {
    const start = race.slice(race.indexOf('  start() {'), race.indexOf('  /** Một nhịp'));
    expect(start).toContain('RC.beginRaceDay(g)');
    const abort = race.slice(race.indexOf('  abort() {'), race.indexOf('  private stop()'));
    expect(abort).toContain('hết lượt đua hôm nay');
  });
});
