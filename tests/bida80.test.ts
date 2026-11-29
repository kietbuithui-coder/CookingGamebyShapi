// LƯỢT 80 — hai việc người chơi dặn:
//   1. “giảm độ tụt của thanh năng lượng đi 0,2 khi chạy” → giảm 20%: 0,1 → 0,08 mỗi giây.
//   2. “mini game bida chuẩn” → ván bida thật: bàn 8 feet, sáu lỗ, ngắm hướng, giữ nút lấy lực, bi lăn
//      có ma sát, đập băng nảy, bi đụng bi truyền lực.
import { describe, it, expect } from 'vitest';
// @ts-expect-error — chỉ dùng trong test
import { readFileSync } from 'node:fs';
import * as R from '../src/sim/rules';
import { fresh } from './helpers';

const anim = readFileSync('src/game/anim.ts', 'utf8');
const acts = readFileSync('src/game/acts.ts', 'utf8');
const street = readFileSync('src/world/street79.ts', 'utf8');

describe('thanh năng lượng tụt chậm hơn khi chạy (lượt 80)', () => {
  it('gốc 0,08 mỗi giây thay vì 0,1 — đúng “giảm 0,2” là 20%', () => {
    const g = fresh();
    g.st.health = 95; g.st.energy = 95; g.st.hunger = 80; g.st.thirst = 80;
    expect(R.STAMINA_RUN_DRAIN).toBeCloseTo(0.08, 5);
    expect(R.staminaDrain(g)).toBeCloseTo(0.08, 5);
    // Chạy liền được 12,5 giây thay vì 10 giây.
    expect(R.staminaRunSecs(g)).toBeCloseTo(12.5, 2);
  });

  it('vẫn phạt người đang thương / pin cạn, chỉ là nhẹ hơn trước', () => {
    const ok = fresh(); ok.st.health = 95; ok.st.energy = 95;
    const hurt = fresh(); hurt.st.health = 20; hurt.st.energy = 60;
    expect(R.staminaDrain(hurt)).toBeGreaterThan(R.staminaDrain(ok));
    expect(R.staminaDrain(hurt)).toBeLessThan(0.16);      // trần mới 1,6 × 0,08 = 0,128
    // Hồi thể lực không đổi — người chơi chỉ xin giảm độ tụt.
    expect(R.staminaRegen(ok, false)).toBeCloseTo(0.09, 5);
  });
});

describe('ván bida thật (lượt 80)', () => {
  it('có mini-game riêng, không còn dùng khung giữ/nhả chung của việc làm thêm', () => {
    expect(anim).toContain('startBida(');
    expect(anim).toContain("| 'bida'");
    expect(anim).toContain("this.kind === 'bida'");
    // Hộp thoại CLB bida phải gọi đúng mini-game đó, và truyền tiền theo số bi vào lỗ.
    expect(acts).toContain('ctx.anim.startBida(');
    expect(acts).toMatch(/startBida\([\s\S]{0,400}potted/);
    expect(acts).not.toMatch(/startOddJob\('CLB BIDA/);
  });

  it('bàn đúng cỡ 8 feet, có SÁU lỗ và bi cỡ thật', () => {
    expect(anim).toMatch(/BIDA_HW = 0\.78/);           // 1,56 m bề ngang
    expect(anim).toMatch(/BIDA_HL = 1\.46/);           // 2,92 m bề dài
    expect(anim).toMatch(/BIDA_R = 0\.028/);           // bi 5,6 cm
    const block = anim.slice(anim.indexOf('const BIDA_POCKETS'), anim.indexOf('];', anim.indexOf('const BIDA_POCKETS')));
    // Bỏ phần khai kiểu `[number, number][]` để không đếm nhầm nó thành lỗ.
    const pairs = block.slice(block.indexOf('= [') + 3).match(/\[[^\[\]]*\]/g) ?? [];
    // Bốn góc + hai lỗ giữa hai băng DÀI = 6 lỗ, đúng như bàn thật.
    expect(pairs.length).toBe(6);
    expect(pairs).toContain('[-BIDA_HW, BIDA_HL]');
    expect(pairs).toContain('[0, BIDA_HL]');
    expect(pairs).toContain('[BIDA_HW, -BIDA_HL]');
    // Băng ngắn không có lỗ ở giữa ⇒ không được khai [±HW, 0].
    expect(block).not.toMatch(/\[-?BIDA_HW, 0\]/);
  });

  it('ba lượt, ngắm hướng, giữ nút lấy lực rồi buông — đủ ba thứ của một ván bida', () => {
    expect(anim).toMatch(/bidaShots = 3/);
    expect(anim).toContain('bidaAim');
    expect(anim).toContain('bidaCharging');
    // Nút: xoay trái, ĐÁNH (giữ/nhả), xoay phải.
    expect(anim).toContain("'◀ Xoay trái'");
    expect(anim).toContain("'Xoay phải ▶'");
    expect(anim).toContain('bidaShoot');
    // Buông cơ mới bắn, không phải bấm một cái ăn liền.
    const btns = anim.slice(anim.indexOf('private bidaBtns()'), anim.indexOf('private bidaShoot()'));
    expect(btns).toMatch(/if \(down\)[\s\S]*bidaCharging = true/);
    expect(btns).toMatch(/else if \(this\.bidaCharging\) this\.bidaShoot\(\)/);
  });

  it('bi lăn có ma sát, đập băng nảy lại, bi đụng bi truyền lực, rơi lỗ thì tính bi', () => {
    const phys = anim.slice(anim.indexOf('private bidaPhysics('), anim.indexOf('private bidaEndShot()'));
    expect(phys).toContain('Math.exp(-2.1 * dt)');      // ma sát
    expect(phys).toMatch(/vu = -o\.vu \* 0\.75/);       // nảy băng, mất 25% lực
    expect(phys).toContain('const hit =');              // bi đụng bi
    expect(phys).toContain('this.bidaPotted++');        // rơi lỗ
    expect(phys).toContain('bidaCueInPocket');          // bi cái rơi lỗ = mất lượt
  });

  it('ván đấu quanh cái bàn thật trong CLB: neo `bida_ban` ở tâm bàn đầu tiên', () => {
    expect(street).toContain("b.anchor('bida_ban'");
    expect(acts).toContain('anchors.bida_ban');
    // Không thấy neo (bản đồ cũ) thì ván vẫn chạy được ngay trước mặt người chơi.
    expect(acts).toMatch(/Math\.sin\(ctx\.player\.yaw\) \* 2\.2/);
  });

  it('ăn cược theo số bi vào lỗ: 2 bi trở lên thắng, 1 bi hoà, 0 bi thua', () => {
    const fn = acts.slice(acts.indexOf('ctx.anim.startBida('), acts.indexOf('Ngồi uống nước'));
    expect(fn).toMatch(/potted >= 2/);
    expect(fn).toMatch(/potted === 1/);
    expect(fn).toContain('R.BIDA_WIN');
  });
});
