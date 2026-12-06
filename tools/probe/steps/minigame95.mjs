// LƯỢT 95 — đo sáu lỗi mini-game trên game thật:
//   ① bida: lỗ giữa nằm trên hai băng dài, khung vẽ mở được
//   ② rửa chén: chồng đĩa bẩn dựng đủ total − 1 cái
//   ③ cờ: nút lùi ghi “Lùi một lượt (cả nước máy)”
//   ④ đua: ghi tên là khoá lượt, bỏ giữa chừng không đăng ký lại được
//   ⑤ nấu: fuelNeed/refundFuel trả đúng phần đã đốt (gọi thẳng luật)
// Chạy: cd tools/probe && node play.mjs steps/minigame95.mjs
import { boot, fresh } from '../lib.mjs';

export default [boot, fresh(9 * 60),

  { label: '① mở ván bida — lỗ giữa trên băng dài, khung vẽ có mặt' },
  { eval: () => {
    const g0 = window.__game, a = g0.world.anchors.bida_ban;
    if (!a) return { ok: false, why: 'không thấy neo bida_ban' };
    g0.anim.startBida(a.x, a.z, null, () => {});
    return { ok: true, canvas: !!document.querySelector('.bida-canvas') };
  } },
  { waitFor: () => !!document.querySelector('.bida-canvas'), timeout: 10000 },
  { wait: 700 },
  { shot: 'minigame95-bida' },
  { eval: () => { const g0 = window.__game; g0.anim.stop(); g0.mode = 'play'; return g0.mode; } },

  { label: '② rửa chén — chồng đĩa bẩn có 7 cái cho ca 8 đĩa' },
  { eval: () => {
    const g0 = window.__game;
    // Ván mới để không dính nút/camera của ván bida vừa đóng (chỉ là dọn cảnh thử, không phải luật chơi).
    g0.newGame('anh'); g0.ui.closeDialog(); g0.mode = 'play'; g0.set.auto = false;
    g0.acts.dishes();
    const wash = g0.cook.current;
    const stack = wash && wash.stack ? wash.stack : [];
    return { ok: !!wash, plates: wash && wash.total, stack: stack.length, visible: stack.filter((m) => m.visible).length };
  } },
  { waitFor: () => !!window.__game.cook.current, timeout: 10000 },
  { waitFor: () => (window.__game.player.camK ?? 1) >= 0.999, timeout: 20000 },
  { wait: 400 },
  { shot: 'minigame95-rua-chen' },
  { eval: () => { const g0 = window.__game; g0.cook.abort(); g0.mode = 'play'; return g0.mode; } },

  { label: '③ mở ván cờ — nút lùi ghi rõ “Lùi một lượt (cả nước máy)”' },
  { eval: () => {
    const g0 = window.__game, n = g0.npcs.fixed.get('danh_co');
    if (!n) return { ok: false, why: 'Ông Tư chưa có mặt' };
    g0.anim.startChess(n);
    const text = document.body.innerText;
    return { ok: /Lùi một lượt \(cả nước máy\)/.test(text), old: /Đi lại 1 nước/.test(text) };
  } },
  { wait: 700 },
  { shot: 'minigame95-co-vua' },
  { eval: () => { const g0 = window.__game; g0.anim.stop(); g0.mode = 'play'; return g0.mode; } },

  { label: '④ đua xe — ghi tên khoá ngày, bỏ giữa chừng vẫn khoá' },
  { eval: () => {
    const g0 = window.__game, g = g0.g;
    g.gang = null; g.day = 7; g.min = 15 * 60; g.flags.raceDay = -1;
    g0.acts.startRace();
    const afterStart = { racing: g0.race.active, raceDay: g.flags.raceDay, day: g.day };
    g0.race.abort();
    return { afterStart, afterAbort: { racing: g0.race.active, raceDay: g.flags.raceDay } };
  } },
  { wait: 500 },
  { shot: 'minigame95-dua-khoa' },
  { eval: () => {
    const g0 = window.__game, g = g0.g;
    g0.acts.startRace();                 // phải bị chặn vì đã khoá lượt
    const retry = { racing: g0.race.active, toast: document.body.innerText.includes('Giờ này không đua được') };
    return { retry, locked: g.flags.raceDay === g.day && !retry.racing && retry.toast };
  } },

  { label: '⑤ luật nhiên liệu: đốt 2 rồi trả 2, đổi loại thì không trả nhầm' },
  { eval: () => {
    const g0 = window.__game, g = g0.g, R = window.__R;
    g.gear.bepthan = 100; delete g.gear.bepgas; delete g.gear.bep_cn;
    window.__give('than', 2, 'store');
    g.stall.fuel = 5; g.stall.fuelKind = 'than';
    const need = R.fuelNeed(g, 2);
    const used = R.useFuel(g, 2);
    const left = g.stall.fuel;
    const back = R.refundFuel(g, { kind: 'than', amount: need });
    const after = g.stall.fuel;
    g.stall.fuelKind = 'gas';
    const wrong = R.refundFuel(g, { kind: 'than', amount: need });
    return { need, used, left, back, after, wrong, ok: used && Math.abs(left - (5 - need)) < 1e-6 && Math.abs(back - need) < 1e-6 && Math.abs(after - 5) < 1e-6 && wrong === 0 };
  } },
];
