// LƯỢT 83 (phần 2) — VÁN ĐÁNH NHAU ĐÚNG CHỖ, ĐÚNG GIỜ; CÔNG AN CAN THIỆP GIỮA VÁN.
//
// Người chơi gửi ảnh chat: “Z á mà công an ở đâu cứ mỗi sáng t thức dậy t ch đánh lộn nx mà lại bắt t quài”.
// Hai lỗi phải sửa, và bài này canh đúng hai lỗi đó bằng số:
//   • ván đánh mở **mỗi sáng ngay khi vừa ngủ dậy** — vì `fightAt()` bốc 10–30 % mỗi 4 giây và không xét giờ;
//   • công an **không can thiệp lúc đánh nhau** nhưng lại bắt người chơi lúc khác.
import { describe, it, expect } from 'vitest';
import * as G from '../src/data/gang';
import * as GG from '../src/sim/gang';
import { Game, absMin, hourOf } from '../src/sim/state';
import { fresh } from './helpers';
// @ts-expect-error — bài kiểm thử chạy trên Node; dự án không cài @types/node cho phần game
import { readFileSync } from 'node:fs';

const withGang = (tier = 4, respect = 500) => {
  const g = fresh();
  g.gang = { id: 'hem', respect, tier, since: 0, jobsToday: 0, jobDay: -1, paid: 0, stock: {}, turfDay: -1 };
  return g as Game;
};
/** Buổi tối, đã tỉnh ngủ từ lâu, chưa đánh ván nào — trạng thái “bình thường” để so. */
const dusk = (g: Game) => { g.min = 19 * 60; delete g.flags.wokeAt; delete g.flags.fightLastMin; return g; };
/** Có nợ quá hạn ⇒ kiểu `doi_no` là điều kiện dễ dựng nhất để thử “có mở ván hay không”. */
const inDebt = (g: Game) => {
  g.debts.push({ id: 1, lender: 'shark', principal: 300000, owed: 360000, due: g.day - 1, late: 3, taken: 0, ext: 0 });
  return g;
};
/** Bốc `n` lần, trả về số lần ra ván. */
const tries = (g: Game, n: number, dm = 60, reset = true) => {
  let hit = 0;
  for (let i = 0; i < n; i++) { if (reset) g.flags.gangFightDay = -1; if (GG.fightAt(g, dm)) hit++; }
  return hit;
};

describe('ván đánh chỉ mở đúng giờ, đúng lúc', () => {
  it('ban sáng và ban trưa thì KHÔNG có ván nào, dù điều kiện nợ nần đã đủ', () => {
    const g = inDebt(dusk(withGang()));
    for (const min of [6 * 60 + 10, 8 * 60, 10 * 60, 12 * 60, 15 * 60 + 30]) {
      g.min = min;
      expect(GG.fightHourOk(g)).toBe(false);
      expect(tries(g, 200)).toBe(0);
    }
    // Chiều muộn mới bắt đầu cửa sổ ẩu đả — và có ván thật.
    g.min = GG.FIGHT_FROM_MIN;
    expect(GG.fightHourOk(g)).toBe(true);
    expect(tries(g, 200)).toBeGreaterThan(0);
  });

  it('vừa ngủ dậy thì chưa ai rủ: phải tỉnh người 90 phút', () => {
    const g = inDebt(dusk(withGang()));
    g.flags.wokeAt = absMin(g);
    expect(GG.fightAwakeOk(g)).toBe(false);
    expect(tries(g, 300)).toBe(0);
    // Mới tỉnh 89 phút: vẫn chưa.
    g.flags.wokeAt = absMin(g) - 89;
    expect(tries(g, 300)).toBe(0);
    // Đủ 90 phút: hết “vừa ngủ dậy”.
    g.flags.wokeAt = absMin(g) - GG.FIGHT_AFTER_WAKE;
    expect(GG.fightAwakeOk(g)).toBe(true);
    expect(tries(g, 300)).toBeGreaterThan(0);
  });

  it('sáng hôm sau thức dậy ở 6 giờ thì phải chờ tới chiều, không phải mở mắt là bị úp sọt', () => {
    // Đúng cảnh trong ảnh chụp: đêm trước đánh nhau xong, sáng hôm sau ngủ dậy.
    const g = inDebt(withGang());
    g.flags.wokeAt = absMin(g);
    g.min = 6 * 60 + 10;
    expect(tries(g, 400)).toBe(0);
    // Thức dậy 6 giờ, ngồi tới 16 giờ ⇒ mới có cửa.
    g.min = 16 * 60;
    expect(GG.fightHourOk(g)).toBe(true);
    expect(tries(g, 200)).toBeGreaterThan(0);
  });

  it('hai ván ngẫu nhiên phải cách nhau 2 ngày; hôm qua vừa đánh thì hôm nay im', () => {
    const g = inDebt(dusk(withGang()));
    g.day = 20; g.flags.gangFightDay = 20;              // hôm nay đánh rồi
    expect(tries(g, 200, 60, false)).toBe(0);
    g.day = 21;                                          // hôm sau: vẫn chưa
    expect(tries(g, 200, 60, false)).toBe(0);
    g.day = 22;                                          // đủ 2 ngày: mới có thể
    expect(GG.FIGHT_GAP_DAYS).toBe(2);
    expect(tries(g, 200, 60, false)).toBeGreaterThan(0);
  });

  it('tỉ lệ tính theo SỐ PHÚT trong game: hỏi 60 phút một lần dễ ra hơn hỏi 3 phút một lần', () => {
    // Cùng một tình huống, cùng số lượt bốc — hỏi theo giờ thì mỗi lượt đã “gộp” 20 lần hỏi dày.
    const day = () => { const g = inDebt(dusk(withGang())); g.wanted = 0; return g; };
    const dense = tries(day(), 120, 3), sparse = tries(day(), 120, 60);
    expect(sparse).toBeGreaterThan(dense);
    // Và tỉ lệ phải khớp số giờ: 120 lượt × 1 giờ ở 5 %/giờ ⇒ trung bình 6 ván (chặn rộng 1…20).
    expect(sparse).toBeGreaterThan(0);
    expect(sparse).toBeLessThan(20);
  });
});

describe('công an can thiệp GIỮA ván đánh, xử cả hai bên', () => {
  it('càng bị để ý, càng đông người, càng về khuya thì công an càng dễ ập vào', () => {
    const base = dusk(withGang()); base.wanted = 0; base.min = 17 * 60;
    // Cùng một kiểu ván, chỉ đổi số người: một đứa vs ba đứa.
    const k1 = { ...G.FIGHTS[0], foes: 1 }, k3 = { ...G.FIGHTS[0], foes: 3 };
    const p0 = GG.policeBreakChance(base, k1);
    base.wanted = 90;
    expect(GG.policeBreakChance(base, k1)).toBeGreaterThan(p0);
    base.wanted = 0;
    expect(GG.policeBreakChance(base, k3)).toBeGreaterThan(p0);
    const night = dusk(withGang()); night.wanted = 0; night.min = 21 * 60;
    expect(GG.policeBreakChance(night, k1)).toBeGreaterThan(p0);
    // Có trần và có sàn: không bao giờ chắc chắn 100 % cũng không bao giờ bằng 0.
    const worst = dusk(withGang()); worst.wanted = 100; worst.min = 22 * 60;
    expect(GG.policeBreakChance(worst, k3)).toBeLessThanOrEqual(0.5);
    expect(GG.policeBreakChance(worst, k3)).toBeGreaterThan(0.4);
    expect(p0).toBeGreaterThanOrEqual(0.05);
  });

  it('công an ập vào: không ai thắng, tiền rơi bị tịch thu, người chơi bị phạt tại chỗ', () => {
    const g = dusk(withGang());
    g.cash = 200000; g.wanted = 60; g.st.health = 90; g.st.mood = 60;
    const k = G.FIGHTS[0];
    const r = GG.resolveFight(g, k, 'danh', true, true);
    const fine = GG.breakFine(g);                        // wanted đã bị trừ trong hàm ⇒ tính lại theo mức cũ
    expect(r.police).toBeGreaterThan(0);
    expect(r.cash).toBe(-r.police);                      // không được đồng tiền rơi nào
    expect(g.cash).toBe(200000 - r.police);
    expect(g.led.fees).toBe(r.police);
    expect(fine).toBeGreaterThan(0);
    // Máu mất nửa đòn nặng nhất — công an can đúng lúc nên không bị đánh tới gục.
    expect(r.hp).toBe(-Math.round(k.hit * 0.5));
    expect(g.st.health).toBe(90 - Math.round(k.hit * 0.5));
    expect(g.st.health).toBeGreaterThan(0);
    // Hồ sơ được xử lý luôn: bớt bị để ý, và câu chữ nói rõ CẢ HAI BÊN cùng bị xử.
    expect(r.heat).toBeLessThan(0);
    expect(g.wanted).toBe(35);
    expect(r.line).toContain('Cả hai bên');
    expect(r.line).toContain(String(Math.round(r.police / 1000)));
  });

  it('không có tiền thì phạt tới mức có thể, không âm tiền', () => {
    const g = dusk(withGang());
    g.cash = 6000; g.wanted = 80;
    const r = GG.resolveFight(g, G.FIGHTS[1], 'danh', true, true);
    expect(r.police).toBe(6000);
    expect(g.cash).toBe(0);
    expect(g.st.health).toBeGreaterThan(0);
  });

  it('bị công an ập thì bên kia cũng bị giữ: vết trả đũa vơi đi một', () => {
    const g = dusk(withGang());
    g.flags.retaliate = 2;
    GG.resolveFight(g, G.FIGHT_ESCALATE, 'danh', false, true);
    expect(g.flags.retaliate).toBe(1);
  });

  it('ván bình thường (không bị ập) vẫn trả đủ tiền thắng và không có tiền phạt', () => {
    const g = dusk(withGang());
    g.cash = 0; g.wanted = 0;
    const r = GG.resolveFight(g, G.FIGHTS[0], 'danh', true, false);
    expect(r.police).toBe(0);
    expect(r.cash).toBe(G.fightSpoils(G.FIGHTS[0]));
    expect(g.led.fees).toBe(0);
  });
});

describe('nối dây vào lớp game — còi hụ phải nổi GIỮA ván', () => {
  const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

  it('cảnh 3D hẹn giờ công an và kết thúc ván với cờ `broke`', () => {
    const anim = read('../src/game/anim.ts');
    expect(anim).toContain('copsComing');
    expect(anim).toContain('this.fightCopIn');
    expect(anim).toContain("this.endFight('danh', false, true)");
    // Có chú công an thật đi tới, không phải chỉ hiện chữ.
    expect(anim).toContain('sendPolice()');
  });

  it('lớp game hỏi trước khi mở cảnh, và truyền kết quả vào `resolveFight`', () => {
    const acts = read('../src/game/acts.ts');
    expect(acts).toContain('GANGSIM.policeBreak(this.g, k)');
    expect(acts).toContain('GANGSIM.resolveFight(g, k, how, win, broke)');
    // Vừa tỉnh giấc (ngủ ở nhà, ngất, phòng hồi sức) đều ghi mốc `wokeAt`.
    expect(acts.match(/g\.flags\.wokeAt = absMin\(g\)/g)?.length).toBeGreaterThanOrEqual(3);
    // Lớp game hỏi ván đánh theo số phút trong game, không phải “mỗi 4 giây bốc 30 %”.
    expect(acts).toContain('GANGSIM.fightAt(g, gap)');
  });

  it('tự chữa lỗi tải chỉ đụng bộ đệm của game này, không xoá của dự án khác cùng tên miền', () => {
    // Góp ý của trình soát mã trên PR: GitHub Pages dùng chung tên miền cho cả tài khoản, xoá sạch
    // Cache Storage là đạp vào bộ nhớ offline của các dự án khác.
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('function hardReset(full)');
    expect(html).toContain("k.indexOf('ganhhang') === 0");
    // Nút “Sửa lỗi tải” và `?reset` (người chơi chủ động) thì vẫn dọn sạch.
    expect(html).toContain('hardReset(true)');
    const sw = readFileSync('public/sw.js', 'utf8');
    expect(sw).toContain("n.indexOf('ganhhang') === 0");
    expect(sw).not.toContain('names.filter((n) => n !== VERSION).map');
  });

  it('giờ trong game vẫn là thứ quyết định: 19 giờ thì trong cửa sổ, 7 giờ thì ngoài', () => {
    const g = dusk(withGang());
    expect(hourOf(g)).toBe(19);
    expect(GG.fightHourOk(g)).toBe(true);
    g.min = 7 * 60;
    expect(GG.fightHourOk(g)).toBe(false);
  });
});
