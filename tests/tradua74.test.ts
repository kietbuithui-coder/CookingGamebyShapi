// LƯỢT 74 — ĐÀN EM ĐI THEO THẬT · BĂNG ĐỐI THỦ TRẢ ĐŨA.
// Hai việc người chơi đã được báo là “còn thiếu” ở cuối lượt 72–73:
//   1. “đàn em đi theo mới có số liệu” — chưa ai nhìn thấy đứa nào trên phố;
//   2. “băng đối thủ trả đũa khi chọn đứng lại nhiều lần”.
import { describe, it, expect } from 'vitest';
import * as G from '../src/data/gang';
import * as GG from '../src/sim/gang';
import { Game } from '../src/sim/state';
import { fresh } from './helpers';

const withGang = (respect = 800, tier = 6) => {
  const g = fresh();
  g.gang = { id: 'hem', respect, tier, since: 0, jobsToday: 0, jobDay: -1, paid: 0, stock: {}, turfDay: -1 };
  return g as Game;
};
/** Rút ngẫu nhiên: chạy `n` lần và trả về lần đầu tiên ra kết quả khác null. */
const firstOf = <T>(n: number, fn: () => T | null): T | null => {
  for (let i = 0; i < n; i++) { const r = fn(); if (r) return r; }
  return null;
};

describe('đàn em đi theo — con số phải khớp với cái nhìn thấy', () => {
  it('bậc 5 dắt được 2, bậc 6 dắt được 3, dưới bậc 5 thì không có đứa nào', () => {
    expect(GG.maxCrew(withGang(0, 4))).toBe(0);
    expect(GG.maxCrew(withGang(0, 5))).toBe(2);
    expect(GG.maxCrew(withGang(0, 6))).toBe(3);
    // Không theo băng thì không có đàn em nào để dắt.
    expect(GG.maxCrew(fresh())).toBe(0);
  });

  it('dắt từng mức được (0…tối đa), không vượt trần và không âm', () => {
    const g = withGang(0, 6);
    expect(GG.setCrew(g, 1)).toBe(1);
    expect(GG.setCrew(g, 9)).toBe(3);        // vượt trần bị kẹp về 3
    expect(GG.setCrew(g, -4)).toBe(0);       // âm bị kẹp về 0
    const t5 = withGang(0, 5);
    expect(GG.setCrew(t5, 3)).toBe(2);       // bậc 5 chỉ 2 đứa
    const noGang = fresh();
    expect(GG.setCrew(noGang, 3)).toBe(0);   // người ngoài băng: không có gì để dắt
  });

  it('càng dắt nhiều càng bị để ý, chia tiền nhiều hơn, nhưng bị bắt thì gánh đỡ nhiều hơn', () => {
    const a = withGang(0, 6), b = withGang(0, 6);
    GG.setCrew(b, 3);
    expect(GG.crewHeatMul(b)).toBeGreaterThan(GG.crewHeatMul(a));
    expect(GG.crewCut(b)).toBeGreaterThan(GG.crewCut(a));
    expect(GG.crewCover(b)).toBeGreaterThan(GG.crewCover(a));
    // Trần: gánh tối đa 70 % tiền phạt, chia tối đa 30 % tiền công — dắt 3 không được vượt.
    expect(GG.crewCover(b)).toBeLessThanOrEqual(0.7);
    expect(GG.crewCut(b)).toBeLessThanOrEqual(0.3);
  });

  it('đàn em giúp ván đánh dễ thắng hơn một chút (nhưng không thành bất khả chiến bại)', () => {
    const solo = withGang(0, 6), crew = withGang(0, 6);
    GG.setCrew(crew, 2);
    const k = G.FIGHTS[0];
    expect(GG.fightChance(crew, k)).toBeGreaterThan(GG.fightChance(solo, k));
    expect(GG.fightChance(crew, k)).toBeLessThanOrEqual(0.95);
  });
});

/** Lượt 83: ván trả đũa cũng chỉ mở từ 16 giờ tới nửa đêm, sau khi tỉnh ngủ 90 phút và cách ván trước 8 tiếng. */
const dusk = (g: Game) => { g.min = 19 * 60; delete g.flags.wokeAt; delete g.flags.fightLastMin; return g; };

describe('băng đối thủ trả đũa sau ba lần đứng lại', () => {
  it('chưa đứng lại lần nào thì không có chuyện trả đũa', () => {
    const g = withGang();
    expect(GG.revengePending(g)).toBe(0);
    expect(GG.repaidAt(g, 60)).toBeNull();
    for (let i = 0; i < 100; i++) { dusk(g); g.flags.gangFightDay = -1; expect(GG.repaidAt(g, 60)).toBeNull(); }
  });

  it('đứng lại ba lần thì bên kia ghi tên, và ván trả đũa mở được', () => {
    const g = withGang();
    for (let i = 0; i < 3; i++) { g.flags.gangClashDay = -1; GG.resolveClash(g, 'dung'); }
    expect(GG.revengePending(g)).toBe(1);
    dusk(g); g.flags.gangFightDay = -1;
    const k = firstOf(80, () => { dusk(g); g.flags.gangFightDay = -1; return GG.repaidAt(g, 60); });
    expect(k?.id).toBe('tra_dua');
    expect(G.FIGHT_ESCALATE.id).toBe('tra_dua');
    expect(G.FIGHT_ESCALATE.foes).toBe(3);
    // Câu chữ phải khớp số đứa trong cảnh 3D (đã một lần viết “bốn đứa” trong khi `foes: 3`).
    expect(G.FIGHT_ESCALATE.line).toContain('Ba đứa');
    // Trả đũa nặng hơn đụng độ lẻ tẻ: máu mất nhiều hơn, uy tín băng được cộng nhiều hơn.
    expect(G.FIGHT_ESCALATE.loseHp).toBeGreaterThan(20);
    expect(G.FIGHT_ESCALATE.respectWin).toBeGreaterThan(G.FIGHTS[2].respectWin);
  });

  it('hai lần đứng lại chưa đủ; ba lần một vết, sáu lần hai vết (trần 2)', () => {
    const g = withGang();
    for (let i = 0; i < 2; i++) { g.flags.gangClashDay = -1; GG.resolveClash(g, 'dung'); }
    expect(GG.revengePending(g)).toBe(0);
    g.flags.gangClashDay = -1; GG.resolveClash(g, 'dung');
    expect(GG.revengePending(g)).toBe(1);
    for (let i = 0; i < 5; i++) { g.flags.gangClashDay = -1; GG.resolveClash(g, 'dung'); }
    expect(GG.revengePending(g)).toBe(2);
  });

  it('chọn “nói chuyện” hay “quay đầu” thì không bị ghi tên', () => {
    const g = withGang();
    for (let i = 0; i < 6; i++) { g.flags.gangClashDay = -1; GG.resolveClash(g, 'noi'); }
    for (let i = 0; i < 6; i++) { g.flags.gangClashDay = -1; GG.resolveClash(g, 'quay'); }
    expect(GG.revengePending(g)).toBe(0);
  });

  it('đánh thắng một ván trả đũa thì vết vơi đi một; bỏ chạy thì còn nguyên', () => {
    const g = withGang();
    g.flags.retaliate = 1;
    g.flags.gangFightDay = -1;
    GG.resolveFight(g, G.FIGHT_ESCALATE, 'danh', true);
    expect(GG.revengePending(g)).toBe(0);
    const h = withGang();
    h.flags.retaliate = 1; h.flags.gangFightDay = -1;
    GG.resolveFight(h, G.FIGHT_ESCALATE, 'chay');
    expect(GG.revengePending(h)).toBe(1);
    const k = withGang();
    k.flags.retaliate = 1; k.flags.gangFightDay = -1;
    GG.resolveFight(k, G.FIGHT_ESCALATE, 'dan_xep');
    expect(GG.revengePending(k)).toBe(1);
  });

  it('đang bị công an để mắt gắt hoặc đang ở tù thì bên kia chưa tới', () => {
    const g = withGang();
    g.flags.retaliate = 2; g.wanted = 80; dusk(g); g.flags.gangFightDay = -1;
    for (let i = 0; i < 40; i++) expect(GG.repaidAt(g, 60)).toBeNull();
    g.wanted = 0; g.jailUntil = 1e9;
    for (let i = 0; i < 40; i++) expect(GG.repaidAt(g, 60)).toBeNull();
  });

  it('trả đũa là ván đánh thật: mỗi ngày tối đa một ván, và không mở cho người ngoài băng', () => {
    const g = withGang();
    g.flags.retaliate = 2; g.flags.gangFightDay = g.day;   // hôm nay đã đánh rồi
    for (let i = 0; i < 40; i++) expect(GG.repaidAt(g, 60)).toBeNull();
    const outsider = fresh();
    outsider.flags.retaliate = 2;
    for (let i = 0; i < 40; i++) expect(GG.repaidAt(outsider, 60)).toBeNull();
  });

  it('thắng ván trả đũa trừ uy tín phố theo đúng bảng (dân thấy đánh nhau giữa đường)', () => {
    const g = withGang();
    g.rep = 60;
    g.flags.gangFightDay = -1;
    const r = GG.resolveFight(g, G.FIGHT_ESCALATE, 'danh', true);
    expect(r.rep).toBe(-G.FIGHT_ESCALATE.repWin);
    expect(g.rep).toBe(60 - G.FIGHT_ESCALATE.repWin);
    // “Phá quán” thì dân đứng về phía mình: không bị trừ uy tín phố.
    expect(G.FIGHTS[3].repWin).toBe(0);
  });
});
