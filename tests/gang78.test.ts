// LƯỢT 78 — bốn việc người chơi dặn, mỗi việc một nhóm bài:
//   1. “làm tb trừ tiền người chơi nếu người chơi đang ở 1 trong 2 băng … trừ 1 lần duy nhất 30% tài sản trong
//      ngân hàng … băng đối diện đã lấy tiền”
//   2. “hạ cấp băng của player xuống b1 (có tb) do đợt tr làm lỗi”
//   3. “tiến trình thăng cấp khó hơn 200%”
//   4. “từ giờ khi bị tụi băng hỏi thăm thì có npc đi tới thật”
import { describe, it, expect } from 'vitest';
// @ts-expect-error — chỉ dùng trong test
import { readFileSync } from 'node:fs';
import * as G from '../src/data/gang';
import * as GG from '../src/sim/gang';
import { fresh } from './helpers';
import { SAVE_VERSION, migrate, newGame, Game } from '../src/sim/state';

const withGang = (id: G.GangId = 'hem', respect = 0, tier = 1, day = 3) => {
  const g = fresh();
  g.gang = { id, respect, tier, since: 0, jobsToday: 0, jobDay: -1, paid: 0, stock: {}, turfDay: -1 };
  g.day = day;
  return g as Game;
};

describe('thăng cấp khó hơn 200% (lượt 78)', () => {
  it('mốc uy tín của mọi bậc trên bậc 1 đều gấp ba bản cũ', () => {
    // Bản cũ: 0 · 40 · 120 · 260 · 460 · 720. Nay nhân ba (làm tròn nghìn ở bậc cao).
    expect(G.GANG_RANKS.map((r) => r.respect)).toEqual([0, 120, 360, 780, 1380, 2160]);
    // Bản cũ: 0 · 40 · 120 · 260 · 460 · 720. Từng mốc đúng bằng ba lần mốc cũ.
    const OLD = [0, 40, 120, 260, 460, 720];
    for (let i = 1; i < G.GANG_RANKS.length; i++) {
      expect(G.GANG_RANKS[i].respect).toBeGreaterThan(G.GANG_RANKS[i - 1].respect);
      expect(G.GANG_RANKS[i].respect).toBe(OLD[i] * 3);
    }
  });

  it('uy tín vẫn cộng như cũ nên phải cày nhiều chuyến hơn hẳn mới lên bậc', () => {
    const g = withGang('hem', 0, 1);
    GG.addRespect(g, G.GANG_JOBS.gac.respect);
    expect(g.gang!.respect).toBe(G.GANG_JOBS.gac.respect);
    const need = GG.promoteNeed(g)!;
    expect(need.need).toBe(120 - G.GANG_JOBS.gac.respect);
    expect(need.need / G.GANG_JOBS.gac.respect).toBeGreaterThan(2);   // phải làm trên 2 chuyến mới đủ bậc 2
  });

  it('đủ mốc + đủ chuyến thì thăng được, và trần uy tín là mốc đại ca mới', () => {
    const g = withGang('hem', 2160, 5);
    g.gang!.paid = 9;
    expect(GG.promoteWhy(g).ok).toBe(true);
    const r = GG.promote(g);
    expect(r!.tier).toBe(6);
    GG.addRespect(g, 9999);
    expect(g.gang!.respect).toBe(2160);
  });
});

describe('băng đối diện lấy 30% tiền ngân hàng — đúng một lần (lượt 78)', () => {
  it('chỉ đòi khi đang ở trong băng và ngân hàng có tiền', () => {
    const noGang = fresh(); noGang.bank = 500000; noGang.day = 5;
    expect(GG.rivalRobDue(noGang)).toBeNull();

    const poor = withGang('cho', 0, 1); poor.bank = G.RIVAL_ROB_MIN - 1;
    expect(GG.rivalRobDue(poor)).toBeNull();

    const ok = withGang('cho', 0, 1); ok.bank = 500000;
    expect(GG.rivalRobDue(ok)!.amount).toBe(150000);
  });

  it('trừ đúng 30% NGÂN HÀNG, không đụng tiền mặt trong túi', () => {
    const g = withGang('hem', 0, 1);
    g.cash = 250000; g.bank = 400000;
    const took = GG.rivalRob(g);
    expect(took).toBe(120000);
    expect(g.bank).toBe(280000);
    expect(g.cash).toBe(250000);              // tiền mặt còn nguyên
  });

  it('lần thứ hai trở đi không bao giờ lấy nữa, dù ngân hàng đầy tiền', () => {
    const g = withGang('hem', 0, 1);
    g.bank = 1000000;
    expect(GG.rivalRob(g)).toBe(300000);
    g.bank = 5000000;
    g.day += 30;
    expect(GG.rivalRobDue(g)).toBeNull();
    expect(GG.rivalRob(g)).toBe(0);
    expect(g.bank).toBe(5000000);
  });

  it('bản lưu cũ (chưa có cờ) vẫn được ăn đúng một lần, bản lưu mới thì thôi', () => {
    const g = withGang('cho', 0, 2);
    g.bank = 900000; delete g.flags.rivalRob;
    expect(GG.rivalRobDue(g)!.amount).toBe(270000);
    g.flags.rivalRob = 1;
    expect(GG.rivalRobDue(g)).toBeNull();
  });

  it('thông báo có đúng chữ người chơi dặn: “băng đối diện đã lấy tiền”', async () => {
    const src = readFileSync('src/game/gangTalk.ts', 'utf8');
    expect(G.RIVAL_ROB_TITLE.toLowerCase()).toBe('băng đối diện đã lấy tiền');
    // Hộp thoại phải dùng chính tiêu đề đó (không viết một câu khác ở chỗ khác).
    expect(src).toContain('G.RIVAL_ROB_TITLE');
    // Và phải nói rõ đây là chuyện một lần, cùng con số 30%.
    expect(src).toMatch(/một lần/);
    expect(src).toMatch(/30%/);
  });

  it('số tiền làm tròn tới nghìn để câu thoại đọc được', () => {
    const g = withGang('hem', 0, 1); g.bank = 123457;
    const due = GG.rivalRobDue(g)!;
    expect(due.amount % 1000).toBe(0);
    expect(due.amount).toBe(37000);
  });
});

describe('hạ bậc băng về bậc 1 (lượt 78)', () => {
  it('bản lưu cũ có bậc > 1 thì bị hạ về 1 và có cờ báo cho người chơi', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(20);
    const old = newGame(1, 'anh') as any;
    old.v = 19;
    old.gang = { id: 'hem', respect: 900, tier: 5, since: 1, jobsToday: 0, jobDay: -1, paid: 4, stock: {}, turfDay: -1 };
    const m = migrate(old)!;
    expect(m.gang!.tier).toBe(1);
    expect(m.gang!.respect).toBe(900);         // uy tín giữ nguyên, chỉ mất bậc
    expect(m.flags.gangTierFix).toBe(1);
  });

  it('bản lưu mới hoặc người chưa vào băng thì không bị đụng tới', () => {
    const now = newGame(1, 'anh') as any;
    now.gang = { id: 'cho', respect: 400, tier: 3, since: 0, jobsToday: 0, jobDay: -1, paid: 2, stock: {}, turfDay: -1 };
    const m = migrate(now)!;
    expect(m.gang!.tier).toBe(3);
    expect(m.flags.gangTierFix).toBeUndefined();

    const none = newGame(1, 'anh') as any;
    none.v = 19;
    expect(migrate(none)!.gang).toBeNull();
  });

  it('hàm hạ bậc chỉ hạ khi thật sự đang ở bậc cao hơn 1', () => {
    const g = withGang('hem', 300, 2);
    expect(GG.downgradeToFirst(g)).toBe(true);
    expect(g.gang!.tier).toBe(1);
    expect(GG.downgradeToFirst(g)).toBe(false);
    const none = fresh();
    expect(GG.downgradeToFirst(none)).toBe(false);
  });

  it('bị hạ bậc thì vẫn phải cày lại đủ mốc mới lên được bậc 2', () => {
    const g = withGang('hem', 900, 6);
    g.gang!.paid = 9;
    GG.downgradeToFirst(g);
    expect(GG.rankOf(g).tier).toBe(1);
    expect(GG.promoteWhy(g).ok).toBe(true);    // uy tín dư 900 nên lên lại bậc 2 được ngay
    GG.promote(g);
    expect(GG.rankOf(g).tier).toBe(2);
    // Lên bậc 3 thì uy tín đã đủ (900 ≥ 360) nhưng vẫn phải có chuyến làm cho băng — hạ bậc không xoá nợ việc.
    g.gang!.paid = 0;
    const why = GG.promoteWhy(g);
    expect(why.ok).toBe(false);
    if (!why.ok) expect(why.why).toMatch(/chuyến/);
  });
});

describe('đàn em băng đi tới thật khi “hỏi thăm” (lượt 78)', () => {
  it('có hàm sinh đàn em đi bộ tới chỗ người chơi, và có trạng thái riêng cho nó', () => {
    const src = readFileSync('src/game/npc.ts', 'utf8');
    expect(src).toContain('sendGangGoon(');
    expect(src).toContain("'goon'");
    expect(src).toMatch(/arrived: true/);
    // Đi thẳng tới người chơi bằng `step` giống công an, không phải bốc đường ngẫu nhiên.
    const block = src.slice(src.indexOf("} else if (n.state === 'goon')"), src.indexOf("} else if (n.state === 'chase')"));
    expect(block).toContain('this.step(');
  });

  it('tin xấu của băng và vụ lấy tiền đều gọi đàn em trước khi mở hộp thoại', () => {
    const src = readFileSync('src/game/acts.ts', 'utf8');
    expect(src).toContain('goonFor(');
    expect(src).toContain('dropGoon(');
    // Tin xấu: chỉ mở khi `data.arrived` (đã đứng trước mặt), không mở từ xa.
    const trouble = src.slice(src.indexOf('if (g.gang?.trouble)'), src.indexOf('// Băng đối diện lấy tiền ngân hàng'));
    expect(trouble).toContain('goonFor(');
    expect(trouble).toContain('arrived');
    // Hộp thoại nhận chính npc đó (tham số cuối là goon, không còn `undefined`).
    expect(trouble).toMatch(/troubleScreen\([\s\S]*goon\)/);
  });

  it('vụ lấy tiền chỉ chạy khi đang rảnh, và chỉ một lần cho mỗi ván', () => {
    const src = readFileSync('src/game/acts.ts', 'utf8');
    const rob = src.slice(src.indexOf('!this.robDone'), src.indexOf('gangTierFix'));
    expect(rob).toContain('rivalRobDue');
    expect(rob).toContain('isDialogOpen');
    expect(rob).toContain('rivalRobScreen');
  });

  it('đàn em không bị bấm “nói chuyện” như người dân (đang là actor của cảnh)', () => {
    const src = readFileSync('src/game/npc.ts', 'utf8');
    expect(src).toMatch(/n\.kind = 'actor'; n\.actor = 'gang'/);
  });
});
