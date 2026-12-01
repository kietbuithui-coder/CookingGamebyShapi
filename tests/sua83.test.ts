// LƯỢT 83 — ba chỗ người chơi báo trong một lượt:
//   ① “sửa lỗi mua đèn cho quán nha chưa sáng” — đèn sạc chỉ là mẩu hình, không phát sáng gì;
//   ② “tinh chỉnh event đánh nhau chuẩn 1 tí và hợp lí hơn” — hộp thoại ghi “cơ hội thắng 25 %” (một con số
//      ước lượng) trong khi cảnh 3D chạy theo luật riêng, và đòn của đứa cuối cùng vẫn nặng như lúc đủ ba đứa;
//   ③ ảnh chụp tin nhắn: “T đánh có 1 lần … mà công an cứ mỗi sáng t thức dậy lại bắt t quài”.
import { describe, it, expect } from 'vitest';
import * as R from '../src/sim/rules';
import * as P from '../src/sim/police';
import * as G from '../src/data/gang';
import * as GG from '../src/sim/gang';
import stall from '../src/game/stall.ts?raw';
import acts from '../src/game/acts.ts?raw';
import anim from '../src/game/anim.ts?raw';
import rules from '../src/sim/rules.ts?raw';
import { fresh, IDLE } from './helpers';

const count = (s: string, sub: string) => s.split(sub).length - 1;

describe('① đèn sạc treo ở quầy phải SÁNG', () => {
  it('mỗi cái đèn dựng ra kèm một nguồn sáng thật + quầng sáng', () => {
    expect(stall).toContain('new THREE.PointLight');
    expect(stall).toContain('private lamp(x: number, y: number, z: number)');
    expect(stall).toContain('this.lamps.push({ light, glow })');
  });

  it('chỗ nào có hình cái đèn thì chỗ đó cũng có nguồn sáng (không bỏ sót bậc quầy nào)', () => {
    const models = count(stall, 'lanternModel(m,');
    const lamps = count(stall, 'this.lamp(');
    expect(models).toBeGreaterThanOrEqual(5);      // gánh, xe đẩy, sạp, quán nhỏ, quán có chỗ ngồi, nhà hàng
    expect(lamps).toBe(models);                     // cứ một hình đèn là một nguồn sáng
  });

  it('chỉ sáng khi trời tối, quầy đóng thì mờ đi, ban ngày tắt hẳn', () => {
    expect(stall).toContain('private lampTick()');
    expect(stall).toMatch(/isNight\(g\) \? \(g\.stall\.open \? [\d.]+ : [\d.]+\) : 0/);
    expect(stall).toContain('this.lampTick();');   // gọi mỗi khung hình
  });

  it('dọn nguồn sáng khi dựng lại quầy (không để đèn cũ sáng lơ lửng)', () => {
    expect(stall).toContain('this.clearLamps();');
    expect(stall).toContain('l.light.intensity = level');
  });
});

describe('② đánh nhau: nói đúng số liệu và đòn nhẹ dần', () => {
  it('có MỘT bảng luật dùng chung cho cảnh đánh lẫn hộp thoại', () => {
    expect(G.FIGHT_RULES.foeHp).toBeGreaterThan(0);
    expect(G.FIGHT_RULES.hitChance).toBeGreaterThan(0.5);
    expect(G.FIGHT_RULES.hitChance).toBeLessThan(1);
    expect(G.punchDmg(false)).toBe(G.FIGHT_RULES.punch);
    expect(G.punchDmg(true)).toBeGreaterThan(G.punchDmg(false));
    expect(anim).toContain('FIGHT_RULES.foeHp');
    expect(anim).toContain('punchDmg(');
  });

  it('số phát cần và tiền thắng khớp giữa hộp thoại và lúc trả thưởng', () => {
    for (const k of G.FIGHTS) {
      expect(G.foeTotalHp(k)).toBe(G.FIGHT_RULES.foeHp * k.foes);
      expect(G.punchesNeeded(k, false)).toBeGreaterThanOrEqual(2);
      expect(G.fightSpoils(k)).toBe(40000 + k.foes * 35000);
    }
    // 3 đứa thì phải lâu hơn 2 đứa — nếu không thì “ba đứa” chỉ là chuyện kể
    expect(G.punchesNeeded(G.FIGHTS[0], false)).toBeGreaterThan(G.punchesNeeded(G.FIGHTS[1], false));
  });

  it('hộp thoại KHÔNG còn con số “cơ hội thắng …%” đoán mò, mà ghi số thật', () => {
    expect(acts).not.toContain('cơ hội thắng');
    expect(acts).toContain('punchesNeeded(k, !!g.gang)');
    expect(acts).toContain('FIGHT_RULES');
  });

  it('đòn của đối thủ nhẹ dần khi hạ bớt người', () => {
    expect(anim).toContain('const alive = Math.max(1, this.fightRigs.filter((f) => !f.down).length);');
    expect(anim).toContain('const crowd = 0.55 + 0.45 * (alive / Math.max(1, this.fightFoes));');
    expect(anim).toContain('FIGHT_RULES.guardMul');
  });
});

describe('③ công an thôi “bắt quài”', () => {
  it('cứ thời gian trôi là hồ sơ nguôi — ngủ 8 tiếng là sạch', () => {
    const g = fresh();
    P.addHeat(g, 100);
    R.advance(g, 480, IDLE);
    expect(g.wanted).toBe(0);
    expect(P.shouldStop(g)).toBe(false);
  });

  it('advance là chỗ nguôi DUY NHẤT (không nguôi hai lần trong một khung hình)', () => {
    expect(rules).toContain('coolHeat(g, dm);');
    expect(acts).not.toContain('P.cool(g,');
  });

  it('nộp phạt hay cãi được thì hồ sơ xuống dưới ngưỡng bị gọi', () => {
    const g = fresh(); g.cash = 5000000;
    P.addHeat(g, 100);
    expect(P.payFine(g)).toBe(true);
    expect(g.wanted).toBeLessThan(P.WANTED_ALERT);
    R.advance(g, 120, IDLE);
    expect(P.shouldStop(g)).toBe(false);

    const h = fresh();
    P.addHeat(h, 60);
    P.letGo(h);
    expect(h.wanted).toBeLessThan(P.WANTED_ALERT);
    expect(P.shouldStop(h)).toBe(false);
  });

  it('đánh nhau MỘT lần rồi thôi thì vài ngày sau không còn bị gọi', () => {
    const g = fresh();
    const k = G.FIGHTS[0];
    GG.resolveFight(g, k, 'danh', true);          // thắng một ván duy nhất
    expect(P.shouldStop(g)).toBe(false);          // ván đánh một mình không đủ ngưỡng bị gọi
    for (let d = 0; d < 3; d++) R.advance(g, 8 * 60, IDLE);   // ba đêm ngủ
    expect(g.wanted).toBe(0);
    expect(P.shouldStop(g)).toBe(false);
  });
});
