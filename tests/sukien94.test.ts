// LƯỢT 94 — sáu lỗi sự kiện người chơi chỉ ra:
//   1. NPC đã tan ca mà quầy vẫn mời mua (cắt tóc / trà đá / thời trang / sàn nhảy / nước mía).
//   2. `bang_dap` gọi nhầm đàn em Hùng Sẹo thay vì băng đối thủ.
//   3. `bang_goi` / `bang_doi` chỉ có thông báo, không ai tới, không hậu quả.
//   4. Ông Bảy chỉ người theo Băng Chợ Cá sang nhà Hùng Sẹo.
//   5. `need: 'rival'` trùng `'gang'`, sự kiện bắn khi chưa có quầy.
//   6. Câu thoại đua ghi “mười lăm phút” trong khi thực tế 5 + 25 = 30 phút.
import { describe, it, expect } from 'vitest';
import * as G from '../src/data/gang';
import * as GG from '../src/sim/gang';
import * as R from '../src/sim/rules';
import { advice } from '../src/sim/advice';
import { LANDMARK_BY_ID } from '../src/data/landmarks';
import { EVENTS } from '../src/data/world';
import { fresh, withStall } from './helpers';
import type { Game } from '../src/sim/state';
import actsRaw from '../src/game/acts.ts?raw';
import interactRaw from '../src/game/interact.ts?raw';
import stallRaw from '../src/game/stall.ts?raw';

/** Ván có quầy đặt thật + đang theo băng, giờ mặc định 18:00 (trong giờ của cả ba tin băng). */
function gangGame(id: G.GangId = 'hem', where: 'placed' | 'carried' = 'placed'): Game {
  const g = withStall();
  g.day = 5;                 // qua `minDay` của cả ba tin băng
  g.min = 18 * 60;           // trong giờ của cả ba
  g.gang = { id, respect: 0, tier: 1, since: 0, jobsToday: 0, jobDay: -1, paid: 0, stock: {}, turfDay: -1 };
  g.stall.where = where;
  return g;
}

describe('dữ liệu hậu quả ba tin băng (lượt 94)', () => {
  it('đủ ba tin, mỗi tin đủ lựa chọn, và tiền nộp phần dùng chung một nguồn', () => {
    expect(Object.keys(G.GANG_EVENT_FX).sort()).toEqual(['bang_dap', 'bang_doi', 'bang_goi']);
    expect(Object.keys(G.GANG_EVENT_FX.bang_goi).sort()).toEqual(['go', 'skip']);
    expect(Object.keys(G.GANG_EVENT_FX.bang_doi).sort()).toEqual(['owe', 'pay', 'refuse']);
    expect(Object.keys(G.GANG_EVENT_FX.bang_dap).sort()).toEqual(['bribe', 'hide', 'stand', 'standLose']);
    // Nộp phần phải đúng con số của tình huống `nop_phan` — hai chỗ không được lệch nhau.
    expect(G.GANG_DUES_CASH).toBe(G.GANG_TROUBLE.find((t) => t.id === 'nop_phan')!.cash);
    expect(-G.GANG_EVENT_FX.bang_doi.pay.cash).toBe(G.GANG_DUES_CASH);
    for (const tin of Object.values(G.GANG_EVENT_FX)) {
      for (const fx of Object.values(tin)) {
        expect(fx.line.length).toBeGreaterThan(20);
        expect(fx.mins).toBeGreaterThan(0);
      }
    }
  });

  it('dựng người thật cho cả ba tin, không còn tin nào chỉ có thông báo', () => {
    for (const id of ['bang_goi', 'bang_doi', 'bang_dap']) {
      expect(EVENTS[id].actor, id).toBe('gang');
    }
  });
});

describe('luật hậu quả của tin băng', () => {
  it('băng gọi chuyến gấp: đi thì có tiền, bị để ý và mất sức; ở lại thì mất uy tín', () => {
    const g = gangGame(), cash0 = g.cash, heat0 = g.wanted;
    const go = GG.gangEvent(g, 'bang_goi', 'go')!;
    expect(go.cash).toBe(150000);
    expect(g.cash).toBe(cash0 + 150000);
    expect(g.gang!.respect).toBe(8);
    expect(g.wanted).toBe(heat0 + 6);
    expect(go.mins).toBeGreaterThan(60);

    const s = gangGame(); s.gang!.respect = 20;
    const skip = GG.gangEvent(s, 'bang_goi', 'skip')!;
    expect(skip.cash).toBe(0);
    expect(s.gang!.respect).toBe(10);   // 20 − 10
  });

  it('băng đòi phần: nộp đúng tiền; thiếu tiền thì không cho chọn và không trừ gì', () => {
    const g = gangGame(), cash0 = g.cash;
    const pay = GG.gangEvent(g, 'bang_doi', 'pay')!;
    expect(pay.cash).toBe(-G.GANG_DUES_CASH);
    expect(g.cash).toBe(cash0 - G.GANG_DUES_CASH);
    expect(g.gang!.respect).toBe(6);

    const poor = gangGame(); poor.cash = 1000;
    expect(GG.gangEvent(poor, 'bang_doi', 'pay')).toBeNull();
    expect(poor.cash).toBe(1000);
    expect(poor.gang!.respect).toBe(0);
  });

  it('băng đối thủ đập sạp: đủ uy tín thì cãi thắng, thiếu thì mất đồ + hư quầy', () => {
    const win = gangGame(); win.rep = G.GANG_RAID_STAND_REP;
    win.stall.ready = [{ rid: 'tra_da', n: 3, q: 0.9, cost: 2000, at: 0 }];
    const w = GG.gangEvent(win, 'bang_dap', 'stand')!;
    expect(w.won).toBe(true);
    expect(w.choice).toBe('stand');
    expect(win.stall.ready.length).toBe(1);       // cãi thắng thì khay còn nguyên

    const lose = gangGame(); lose.rep = G.GANG_RAID_STAND_REP - 1;
    lose.stall.ready = [
      { rid: 'tra_da', n: 2, q: 0.9, cost: 2000, at: 0 },
      { rid: 'tra_da', n: 2, q: 0.9, cost: 2000, at: 0 },
    ];
    const cond0 = lose.stall.cond;
    const l = GG.gangEvent(lose, 'bang_dap', 'stand')!;
    expect(l.won).toBe(false);
    expect(l.choice).toBe('standLose');
    expect(lose.stall.ready.length).toBe(0);
    expect(l.lost).toBe(8000);
    expect(lose.led.loss).toBe(8000);
    expect(lose.stall.cond).toBe(cond0 - 35);
  });

  it('không ở trong băng thì không có hậu quả nào', () => {
    const g = fresh(); g.min = 18 * 60;
    expect(GG.gangEvent(g, 'bang_doi', 'refuse')).toBeNull();
  });
});

describe('điều kiện bắn sự kiện (lượt 94)', () => {
  it('tin băng chỉ bắn khi đã đặt quầy thật, không bắn lúc quầy còn trên vai', () => {
    const g = gangGame('hem', 'placed');
    expect(R.eventEligible(g, 'bang_goi')).toBe(true);
    expect(R.eventEligible(g, 'bang_doi')).toBe(true);
    expect(R.eventEligible(g, 'bang_dap')).toBe(true);
    g.stall.where = 'carried';
    expect(R.eventEligible(g, 'bang_goi')).toBe(false);
    expect(R.eventEligible(g, 'bang_doi')).toBe(false);
    expect(R.eventEligible(g, 'bang_dap')).toBe(false);
  });

  it('người chưa theo băng thì không thấy tin băng', () => {
    const g = withStall(); g.min = 18 * 60;
    expect(R.eventEligible(g, 'bang_goi')).toBe(false);
    expect(R.eventEligible(g, 'bang_dap')).toBe(false);
  });
});

describe('Ông Bảy chỉ đúng đại ca của băng mình (lượt 94)', () => {
  it('Băng Hẻm Công Nhân → Hùng Sẹo, Băng Chợ Cá → Bà Nam', () => {
    for (const [id, place] of [['hem', 'shark'], ['cho', 'ba_nam']] as const) {
      const g = gangGame(id);
      g.min = 12 * 60;
      R.startEvent(g, 'bang_doi');
      const a = advice(g).find((x) => x.id === 'ev_bang_doi');
      expect(a, `băng ${id}`).toBeTruthy();
      expect(a!.place).toBe(place);
    }
  });

  it('đích Bà Nam có thật trên bản đồ và đúng neo sạp cá', () => {
    expect(LANDMARK_BY_ID.ba_nam).toBeTruthy();
    expect(LANDMARK_BY_ID.ba_nam.anchor).toBe('v_ba_nam');
    expect(G.GANGS.cho.boss).toBe('ba_nam');
  });
});

describe('cổng giờ và câu chữ (soi mã nguồn)', () => {
  it('menu cắt tóc, trà đá, thời trang đều hỏi giờ mở cửa trước khi bán', () => {
    expect(actsRaw).toContain("placeOpen('hot_toc')");
    expect(actsRaw).toContain("placeOpen('tra_da')");
    expect(actsRaw).toContain("placeOpen('thoi_trang')");
  });

  it('câu đua đọc đúng 5 phút ghi tên + 25 phút đua, không còn “mười lăm phút”', () => {
    expect(actsRaw).toContain('RC.RACE_MINS');
    expect(actsRaw).toContain('ba chục phút');
    expect(actsRaw).not.toContain('mười lăm phút');
  });

  it('tương tác bỏ qua NPC đã tan ca và quầy sự kiện nhớ tin nào đã tới', () => {
    expect(interactRaw).toContain('n.hidden');
    expect(interactRaw).toContain('(ngoài giờ)');
    expect(stallRaw).toContain('actorEv');
    expect(stallRaw).toContain('rushTalk');
    expect(stallRaw).toContain('duesTalk');
    expect(stallRaw).toContain('raidTalk');
  });
});
