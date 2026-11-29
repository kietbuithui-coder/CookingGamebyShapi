// LƯỢT 78 — BA MINI-GAME VIỆC LÀM CỦA BĂNG: CANH KHO · BỐC HÀNG · CHỞ HÀNG.
// Người chơi dặn: “chưa có mi ni gme các hoạt động băng đảng” rồi chốt làm **cả ba việc**. Bài này canh đúng
// ba thứ: (1) luật tiền/uy tín nằm trong `sim/` và có cả thưởng lẫn phạt; (2) mỗi việc có bộ dữ liệu riêng,
// đúng giờ mở việc; (3) sổ việc mở mini-game **trước** cảnh kể, không phá cảnh `GANG_CUTS` cũ.
import { describe, it, expect } from 'vitest';
import * as G from '../src/data/gang';
import * as GG from '../src/sim/gang';
import {
  GANG_MINIS, GANG_MINI_JOBS, GAC_ZONE, BOC_ZONE, BOC_SECS, GAC_SECS,
  gacPos, bocPos, gangBonus, gangRespectDelta, gangVerdict, hazardsFor, GIAO_HAZARDS,
} from '../src/sim/gangMini';
import type { Game } from '../src/sim/state';
import { fresh } from './helpers';
import gangTalkSrc from '../src/game/gangTalk.ts?raw';
import animSrc from '../src/game/anim.ts?raw';
import actsSrc from '../src/game/acts.ts?raw';
import mainSrc from '../src/main.ts?raw';

const withGang = (tier = 2, respect = 200) => {
  const g = fresh();
  g.gang = { id: 'hem', respect, tier, since: 0, jobsToday: 0, jobDay: -1, paid: 0, stock: {}, turfDay: -1 };
  return g as Game;
};

describe('ba việc có mini-game — đúng ba việc, đủ dữ liệu', () => {
  it('đúng ba việc: canh kho, bốc hàng, chở hàng — và cả ba đều có trong sổ việc', () => {
    expect(GANG_MINI_JOBS).toEqual(['gac', 'boc', 'giao']);
    for (const id of GANG_MINI_JOBS) expect(G.GANG_JOBS[id], `thiếu việc ${id}`).toBeTruthy();
    // Việc `giu`/`thu` cố ý không có mini-game: chúng đã có cảnh kể với lựa chọn riêng.
    expect(GANG_MINI_JOBS).not.toContain('giu');
    expect(GANG_MINI_JOBS).not.toContain('thu');
  });

  it('mỗi mini-game có tên, ba bước, gợi ý và số lượt hợp lý', () => {
    for (const id of GANG_MINI_JOBS) {
      const s = GANG_MINIS[id];
      expect(s.id).toBe(id);
      expect(s.title.length).toBeGreaterThan(8);
      expect(s.steps.length).toBe(3);
      expect(s.hint.length).toBeGreaterThan(30);
      expect(s.action.length).toBeGreaterThan(2);
      expect(s.rounds).toBeGreaterThanOrEqual(4);
      expect(s.rounds).toBeLessThanOrEqual(12);
    }
  });

  it('ba mini-game khác nhau thật — không phải một cái đổi tên', () => {
    const titles = new Set(GANG_MINI_JOBS.map((id) => GANG_MINIS[id].title));
    const hints = new Set(GANG_MINI_JOBS.map((id) => GANG_MINIS[id].hint));
    expect(titles.size).toBe(3);
    expect(hints.size).toBe(3);
  });
});

describe('đường chạy của thanh — chơi được bằng chạm', () => {
  it('đèn canh kho quét hết một vòng trong GAC_SECS và mở cảnh ra KHÔNG nằm sẵn trong vùng vàng', () => {
    expect(gacPos(0)).toBeCloseTo(0, 5);
    expect(gacPos(GAC_SECS / 2)).toBeCloseTo(1, 5);
    expect(gacPos(GAC_SECS)).toBeCloseTo(0, 5);
    // Mở cảnh ở t=0 thì đèn ở mép trái — ngoài vùng vàng, phải chờ mới bấm được.
    expect(gacPos(0)).toBeLessThan(GAC_ZONE[0]);
    // Và phải có lúc nằm trong vùng vàng, nếu không thì không chơi được.
    const hit = Array.from({ length: 240 }, (_, i) => gacPos((i / 240) * GAC_SECS)).some((v) => v >= GAC_ZONE[0] && v <= GAC_ZONE[1]);
    expect(hit).toBe(true);
  });

  it('thanh bốc hàng dâng đơn điệu từ 0 tới 1 trong BOC_SECS rồi đứng lại', () => {
    expect(bocPos(0)).toBe(0);
    expect(bocPos(BOC_SECS / 2)).toBeCloseTo(0.5, 5);
    expect(bocPos(BOC_SECS)).toBe(1);
    expect(bocPos(BOC_SECS * 3)).toBe(1);        // quá lâu không vượt trần
    expect(bocPos(0.3)).toBeGreaterThan(bocPos(0.2));
  });

  it('vùng vàng của cả hai nằm giữa thanh (bấm được, không phải canh một điểm)', () => {
    for (const z of [GAC_ZONE, BOC_ZONE]) {
      expect(z[0]).toBeGreaterThan(0.3);
      expect(z[1]).toBeLessThan(0.95);
      expect(z[1] - z[0]).toBeGreaterThan(0.15);
    }
  });
});

describe('thưởng/phạt — có cả hai chiều, và cái giá hiện rõ', () => {
  const pay = 100000;

  it('làm gọn (≥ 2/3) thì được thưởng, càng gọn càng nhiều, trần 40% công', () => {
    expect(gangBonus(4, 6, pay)).toBe(0);          // đúng 2/3 là mốc hoà, chưa thưởng
    const a = gangBonus(5, 6, pay), b = gangBonus(6, 6, pay);
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    expect(b).toBe(40000);
    expect(gangBonus(8, 8, pay)).toBe(40000);
    expect(gangBonus(6, 6, pay)).toBeLessThanOrEqual(Math.round(pay * 0.4));
  });

  it('làm hỏng (< 1/3) thì bị trừ, trần −25% công', () => {
    expect(gangBonus(0, 6, pay)).toBe(-25000);
    expect(gangBonus(0, 8, pay)).toBe(-25000);
    expect(gangBonus(1, 6, pay)).toBeLessThan(0);
    expect(gangBonus(1, 6, pay)).toBeGreaterThan(-25000);
  });

  it('khoảng giữa thì hoà — không thưởng cũng không phạt', () => {
    for (const [good, total] of [[2, 6], [3, 6], [4, 8], [5, 8]]) expect(gangBonus(good, total, pay)).toBe(0);
  });

  it('thưởng/phạt làm tròn 1.000₫ để câu thoại khỏi ra số lẻ', () => {
    for (let good = 0; good <= 7; good++) expect(Math.abs(gangBonus(good, 7, 70000)) % 1000).toBe(0);
  });

  it('không có ca (total = 0) hay công bằng 0 thì không thưởng cũng không phạt', () => {
    expect(gangBonus(0, 0, 100000)).toBe(0);
    expect(gangBonus(5, 5, 0)).toBe(0);
  });
});

describe('uy tín trong băng cũng theo tay nghề', () => {
  it('gọn gần tuyệt đối thì +4, hỏng quá nửa thì −3, còn lại 0', () => {
    expect(gangRespectDelta(6, 6)).toBe(4);
    expect(gangRespectDelta(1, 6)).toBe(-3);
    expect(gangRespectDelta(4, 6)).toBe(0);
  });

  it('applyMiniResult cộng đúng vào uy tín của ván, không đụng tiền', () => {
    const g = withGang(2, 100);
    const cash = g.cash, respect = g.gang!.respect;
    expect(GG.applyMiniResult(g, 6, 6)).toBe(4);
    expect(g.gang!.respect).toBeGreaterThan(respect);
    expect(g.cash).toBe(cash);
    const after = g.gang!.respect;
    expect(GG.applyMiniResult(g, 0, 6)).toBe(-3);
    expect(g.gang!.respect).toBeLessThan(after);
  });

  it('chưa vào băng thì không đổi uy tín của ai', () => {
    const g = fresh() as Game;
    expect(GG.applyMiniResult(g, 6, 6)).toBe(0);
  });
});

describe('lời đại ca theo kết quả thật, không khen chung chung', () => {
  it('mỗi việc có ba câu khác nhau cho ba mức vàng/ổn/hỏng', () => {
    for (const id of GANG_MINI_JOBS) {
      const bad = gangVerdict(id, 0, 6), mid = gangVerdict(id, 3, 6), good = gangVerdict(id, 6, 6);
      expect(new Set([bad, mid, good]).size).toBe(3);
      for (const s of [bad, mid, good]) expect(s.length).toBeGreaterThan(20);
    }
  });
});

describe('chở hàng — chướng ngại theo ngày, đáp án nằm trong ba hướng', () => {
  it('có đủ ba kiểu đáp án và câu giải thích cho từng chướng ngại', () => {
    const kinds = new Set(GIAO_HAZARDS.map((h) => h.ok));
    expect(kinds).toEqual(new Set(['left', 'right', 'straight']));
    for (const h of GIAO_HAZARDS) { expect(h.text.length).toBeGreaterThan(10); expect(h.why.length).toBeGreaterThan(10); }
  });

  it('cùng một ngày ra đúng một bộ (mở lại không đổi giữa chừng), ngày khác thì đổi', () => {
    expect(hazardsFor(5)).toEqual(hazardsFor(5));
    const a = hazardsFor(5).map((h) => h.text).join('|'), b = hazardsFor(6).map((h) => h.text).join('|');
    expect(a).not.toBe(b);
    expect(hazardsFor(5).length).toBe(GANG_MINIS.giao.rounds);
  });
});

describe('nối vào game: mini-game nằm TRƯỚC cảnh kể, không phá cảnh cũ', () => {
  it('sổ việc mở mini-game cho ba việc có mini-game', () => {
    expect(gangTalkSrc).toMatch(/GANG_MINI_JOBS\.includes/);
    expect(gangTalkSrc).toMatch(/ctx\.acts\.gangMini\(/);
  });

  it('cảnh kể `cutScene` vẫn còn nguyên cho cả năm việc, và được mở sau mini-game', () => {
    for (const id of ['gac', 'boc', 'giao', 'giu', 'thu']) expect(G.GANG_CUTS[id], `thiếu cảnh kể ${id}`).toBeTruthy();
    expect(gangTalkSrc).toMatch(/pendingCut\(host, gangId, j\.id, n\)/);
    expect(gangTalkSrc).toMatch(/function pendingCut/);
  });

  it('ba cảnh chơi mới được khai báo và có nhánh update riêng', () => {
    expect(animSrc).toMatch(/'gang_gac' \| 'gang_boc' \| 'gang_giao'/);
    expect(animSrc).toMatch(/this\.kind === 'gang_gac' \|\| this\.kind === 'gang_boc' \|\| this\.kind === 'gang_giao'/);
    expect(animSrc).toMatch(/startGangMini\(/);
  });

  it('bốc hàng tự chấm khi thanh chạm trần (ôm lâu quá cũng tính là hỏng, không treo cảnh)', () => {
    expect(animSrc).toMatch(/this\.gangPos >= 1\) \{ this\.gangBocDrop\(\); return; \}/);
  });

  it('bỏ giữa ca vẫn bị chốt sổ — phần chưa chơi tính là lượt hỏng', () => {
    expect(animSrc).toMatch(/if \(gid && gcb\) gcb\(gid,/);
  });
});

describe('luật tiền nằm ở sim/, không viết trong anim', () => {
  it('anim chấm điểm rồi gọi lại lớp game, không tự cộng tiền', () => {
    expect(animSrc).toMatch(/cb\?\.\(id, good, total\)/);
    expect(animSrc).not.toMatch(/R\.earn\(g/);
  });

  it('acts trả thưởng qua `gangBonus` và phần uy tín qua sim/gang', () => {
    expect(actsSrc).toMatch(/gangBonus\(good, total, pay\)/);
    expect(actsSrc).toMatch(/GANGSIM\.applyMiniResult/);
  });

  it('gangBonus là hàm thuần — gọi hai lần cùng tham số ra cùng kết quả', () => {
    expect(gangBonus(5, 8, 120000)).toBe(gangBonus(5, 8, 120000));
  });
});

describe('cửa hậu ?debug cho probe', () => {
  it('mở thẳng sổ việc để kiểm ba mini-game mà không phải bấm qua menu đại ca', () => {
    expect(mainSrc).toMatch(/w\.__gangJobs\s*=/);
    expect(mainSrc).toMatch(/GANG_TALK\.jobMenu\(/);
  });
});
