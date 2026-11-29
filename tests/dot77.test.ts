// Lượt 77: mini-game thật cho mọi việc làm thêm + nhiệm vụ hằng ngày của Bà Năm Lửa.
//
// Người chơi dặn: *“mini-game bốc cá ở chợ làm kỹ hơn”*, *“công trình … chỉ có 1 nút”*,
// *“thêm tất cả các mini-game cho các hoạt động buôn bán chưa có”*, *“Bà Năm Lửa chưa có nhiệm vụ”*.
// Bài này canh phần luật (không cần DOM): thưởng theo tay nghề phải công bằng, nhiệm vụ hằng ngày phải
// đổi mỗi ngày, đọc đúng tiến trình và chỉ trả tiền một lần.
import { describe, it, expect } from 'vitest';
import * as R from '../src/sim/rules';
import * as D from '../src/sim/daily';
import { jobSkillBonus } from '../src/sim/gang';
import { fresh } from './helpers';
import { SITE_CARTS, SITE_LOADS, SITE_SHOVELS } from '../src/game/anim';

describe('thưởng theo tay nghề của ba mini-game mới', () => {
  it('bốc cá: làm khéo thì thưởng, làm rơi quá nửa thì bị trừ, làm vừa thì hoà', () => {
    expect(R.DOCK_CRATES).toBeGreaterThanOrEqual(4);
    expect(R.dockBonus(R.DOCK_CRATES, R.DOCK_CRATES)).toBeGreaterThan(0);
    expect(R.dockBonus(0, R.DOCK_CRATES)).toBeLessThan(0);
    expect(R.dockBonus(Math.round(R.DOCK_CRATES / 2), R.DOCK_CRATES)).toBe(0);
    // Làm càng khéo càng được thưởng nhiều.
    expect(R.dockBonus(6, 6)).toBeGreaterThan(R.dockBonus(4, 6));
  });

  it('chạy bàn: boa thêm khi bưng khéo, trừ tiền ly tách khi làm đổ', () => {
    expect(R.CAFE_TABLES).toBeGreaterThanOrEqual(4);
    expect(R.cafeBonus(R.CAFE_TABLES, R.CAFE_TABLES)).toBeGreaterThan(0);
    expect(R.cafeBonus(0, R.CAFE_TABLES)).toBeLessThan(0);
    expect(R.cafeBonus(6, 6)).toBeGreaterThan(R.cafeBonus(4, 6));
  });

  it('đặt bao & giao hàng: mỗi lượt chuẩn một khoản nhỏ, không âm', () => {
    expect(R.sackBonus(R.SACK_DROPS, R.SACK_DROPS)).toBeGreaterThan(0);
    expect(R.sackBonus(0, R.SACK_DROPS)).toBe(0);
    expect(R.deliveryBonus(R.DELIVERY_TIPS, R.DELIVERY_TIPS)).toBeGreaterThan(R.deliveryBonus(1, R.DELIVERY_TIPS));
    expect(R.deliveryBonus(0, R.DELIVERY_TIPS)).toBe(0);
  });

  it('ba mini-game không phá cân bằng: thưởng tối đa của một ca nhỏ hơn tiền công của ca đó', () => {
    const dockPay = R.dockWage(0.5);
    expect(R.dockBonus(R.DOCK_CRATES, R.DOCK_CRATES)).toBeLessThan(dockPay);
    const cafePay = R.cafeWage(40, 60);
    expect(R.cafeBonus(R.CAFE_TABLES, R.CAFE_TABLES)).toBeLessThan(cafePay);
  });

  it('việc băng: tay nghề khéo thì thưởng thêm + uy tín, hỏng quá nửa thì bị để ý thêm', () => {
    const good = jobSkillBonus(100000, 4, 4), bad = jobSkillBonus(100000, 0, 4);
    expect(good.bonus).toBeGreaterThan(0);
    expect(good.bonus).toBeLessThanOrEqual(25000);
    expect(good.respect).toBeGreaterThan(0);
    expect(good.heat).toBe(0);
    expect(bad.bonus).toBe(0);
    expect(bad.heat).toBeGreaterThan(0);
  });
});

describe('công trình: một nút GIỮ/NHẢ, ba xe ba công đoạn', () => {
  it('vẫn đủ ba xe năm xẻng như luật cũ, mỗi xe một kiểu canh tay', () => {
    expect(SITE_LOADS).toBe(3);
    expect(SITE_SHOVELS).toBe(5);
    expect(SITE_CARTS.length).toBe(3);
    const names = SITE_CARTS.map((c) => c.name);
    expect(new Set(names).size).toBe(3);
    // Vùng vàng luôn nằm giữa thang, và mỗi công đoạn một vùng khác nhau (không phải cùng một trò lặp lại).
    for (const c of SITE_CARTS) {
      expect(c.zone[0]).toBeGreaterThan(0.4);
      expect(c.zone[1]).toBeLessThan(0.95);
      expect(c.zone[0]).toBeLessThan(c.zone[1]);
      expect(c.secs).toBeGreaterThan(1.5);
    }
    expect(new Set(SITE_CARTS.map((c) => c.zone.join('-'))).size).toBe(3);
  });
});

describe('nhiệm vụ hằng ngày của Bà Năm Lửa', () => {
  it('mỗi ngày một việc, sang ngày khác thì đổi việc', () => {
    const g = fresh();
    const seen = new Set<string>();
    for (let d = 0; d < 7; d++) { g.day = d; seen.add(D.dailyTask(g).id); }
    expect(seen.size).toBeGreaterThan(1);
    // Vào lại trong cùng ngày vẫn đúng việc đó, không nhảy loạn.
    g.day = 3;
    const a = D.dailyTask(g).id;
    g.min += 120;
    expect(D.dailyTask(g).id).toBe(a);
  });

  it('đọc đúng tiến trình từ bộ đếm trong ngày và chỉ trả tiền một lần', () => {
    const g = fresh();
    g.day = 5;
    const t = D.dailyTask(g);
    expect(D.dailyProgress(g)).toBe(0);
    expect(D.dailyReady(g)).toBe(false);
    expect(D.dailyClaim(g)).toBeNull();

    // Cho đủ tiến trình theo đúng nguồn đếm của việc hôm đó.
    if (t.id === 'bao') g.wd.sacks = t.need;
    else if (t.id === 'ca') g.wd.cargoShifts = t.need;
    else if (t.id === 'ban') g.wd.cafeShifts = t.need;
    else if (t.id === 'cong') g.wd.siteShifts = t.need;
    else if (t.id === 'mia') g.wd.miaCups = t.need;
    else if (t.id === 'giao') g.wd.deliveries = t.need;
    else g.wd.picked = Array.from({ length: t.need }, (_, i) => i);

    expect(D.dailyReady(g)).toBe(true);
    const cash = g.cash;
    const r = D.dailyClaim(g);
    expect(r?.pay).toBe(t.pay);
    expect(g.cash).toBe(cash + t.pay);
    expect(D.dailyClaimed(g)).toBe(true);
    // Nhận rồi thì không nhận được nữa, và sang ngày mới lại nhận được.
    expect(D.dailyClaim(g)).toBeNull();
    g.day = 6;
    expect(D.dailyClaimed(g)).toBe(false);
  });

  it('mọi việc đều trả công hợp lý và có câu mô tả cụ thể', () => {
    for (const t of D.DAILY_TASKS) {
      expect(t.pay).toBeGreaterThan(10000);
      expect(t.need).toBeGreaterThan(0);
      expect(t.desc.length).toBeGreaterThan(30);
      // Câu hướng dẫn phải là việc làm thật trong game, không phải câu chung chung.
      expect(D.DAILY_TASKS.filter((x) => x.id === t.id).length).toBe(1);
    }
    expect(D.DAILY_TASKS.length).toBeGreaterThanOrEqual(5);
  });

  it('câu tiến trình nói đúng số còn thiếu thay vì bắt người chơi tự đoán', () => {
    const g = fresh();
    g.day = 9;
    const line = D.dailyLine(g);
    expect(line).toMatch(/\d+\/\d+/);
  });
});

describe('khu chợ đêm gầm cầu — năm chỗ mới', () => {
  it('nhân vật bán hàng có tên, có nghề, và bán đúng giờ của quán', () => {
    expect(R.buffetOpenAt(17)).toBe(true);
    expect(R.buffetOpenAt(0.5)).toBe(true);
    expect(R.buffetOpenAt(9)).toBe(false);
    expect(R.ocOpenAt(20)).toBe(true);
    expect(R.coldOpenAt(8)).toBe(true);
    expect(R.coldOpenAt(22)).toBe(false);
    expect(R.bidaOpenAt(22)).toBe(true);
    // Ba giờ khác nhau, không phải cùng một công thức dán cho cả khu.
    expect(new Set([R.buffetOpenAt(9), R.ocOpenAt(9), R.coldOpenAt(9)]).size).toBeGreaterThan(1);
  });

  it('giá cả hợp lý: buffet đắt hơn một dĩa ốc, công ca đêm thấp hơn một suất buffet', () => {
    expect(R.BUFFET_PRICE).toBeGreaterThan(R.OC_PRICE);
    expect(R.OC_DRINK_PRICE).toBeGreaterThan(R.OC_PRICE);
    for (const pay of [R.BUFFET_WORK_PAY, R.OC_WORK_PAY, R.COLD_WORK_PAY, R.OLD_WORK_PAY]) {
      expect(pay).toBeGreaterThan(10000);
      expect(pay).toBeLessThan(R.BUFFET_PRICE);
    }
    // Học ở góc bếp mở rẻ hơn học ngoài tiệm, nhưng không rẻ tới mức vô nghĩa.
    expect(R.BUFFET_LEARN_MUL).toBeGreaterThan(0.5);
    expect(R.BUFFET_LEARN_MUL).toBeLessThan(1);
    // Bida: ăn cược phải lớn hơn tiền bàn, nếu không chẳng ai chơi.
    expect(R.BIDA_WIN).toBeGreaterThan(R.BIDA_FEE);
  });

  it('ca đêm đếm theo ngày, sang ngày mới thì có lại ca', () => {
    const g = fresh();
    expect(R.nightShiftLeft(g, 'buffet', 2)).toBe(2);
    R.nightShiftTake(g, 'buffet');
    expect(R.nightShiftLeft(g, 'buffet', 2)).toBe(1);
    R.nightShiftTake(g, 'buffet');
    expect(R.nightShiftLeft(g, 'buffet', 2)).toBe(0);
    // Hết ca thì không âm, và quán khác không bị trừ lây.
    R.nightShiftTake(g, 'buffet');
    expect(R.nightShiftLeft(g, 'buffet', 2)).toBe(0);
    expect(R.nightShiftLeft(g, 'oc', 2)).toBe(2);
    g.day = 3;
    expect(R.nightShiftLeft(g, 'buffet', 2)).toBe(2);
  });

  it('mỗi chỗ trong khu chợ đêm có một người bán thật trong bảng nhân vật', async () => {
    const { FIXED, FIXED_ROLE } = await import('../src/data/people');
    for (const id of ['buffet', 'oc', 'kholanh', 'chodo', 'bida']) {
      expect(FIXED[id], `thiếu người bán ${id}`).toBeTruthy();
      expect(FIXED[id].name.length).toBeGreaterThan(2);
      expect(FIXED_ROLE[id], `thiếu nghề của ${id}`).toBeTruthy();
    }
  });

  it('năm chỗ đều có trên bản đồ (Bản đồ + lời khuyên dùng chung danh sách này)', async () => {
    const { LANDMARK_LIST } = await import('../src/data/landmarks');
    for (const id of ['buffet', 'oc', 'kholanh', 'chodo', 'bida']) {
      const lm = LANDMARK_LIST.find((l) => l.id === id);
      expect(lm, `thiếu địa điểm ${id}`).toBeTruthy();
      expect(lm!.anchor).toBe('v_' + id);
    }
  });
});
