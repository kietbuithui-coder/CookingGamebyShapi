// Lượt 92 — BA ĐIỀU NGƯỜI CHƠI DẶN, đo trên game thật:
//   ① người đi chợ biết mua gas/than (bảng Giao đi chợ phải nhắc + có nút giao chuyến mua nhiên liệu);
//   ② đặt được “mỗi ngày mua bao nhiêu” (nút − / + đổi số thật, không chỉ đổi chữ);
//   ③ bếp trưởng chi nhánh NẤU TRƯỚC rồi mới bê hàng từ quầy chính.
// Chạy: cd tools/probe && OUT=/tmp/probe/mua92 node play.mjs steps/mua92.mjs
import { boot, fresh } from '../lib.mjs';

export default [boot, fresh(9 * 60),
  { label: '①a đóng lời nhắc xoay ngang' },
  { eval: async () => { const b = document.getElementById('rotok'); if (b) { b.click(); await new Promise((r) => setTimeout(r, 250)); } return true; } },

  { label: '① dựng quán bậc 3 mở bán, phụ quầy, bếp ga SẮP CẠN bình' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    G.cash = 400000000;
    // Bậc 6 mới mở được chi nhánh (bước ⑥⑦ cần), nên dựng mặt bằng trung bình như probe lượt 90.
    for (const id of ['ganh', 'xeday', 'sap', 'quanan', 'quanngoi', 'nhahang', 'chuoi', 'daothot', 'bepgas', 'vi', 'noi', 'chao', 'ghe', 'bien', 'ly', 'bepthan', 'vino']) R.buyGear(G, id);
    g0.stall.placeAt(g0.stall.spots().find((s) => s.id === 'matbang_tb'));
    G.cash = 5000000;
    G.rec.tra_da.known = true; G.rec.tra_da.on = true; G.rec.tra_da.price = 12000;
    G.help = { name: 'Bé Tí', fem: false, wage: 80000, paid: 0, hired: true };
    for (const [id, n] of [['da', 30], ['tra', 30]]) window.__give(id, n, 'store');
    G.stall.preps.push({ rid: 'tra_da', n: 20, q: 0.9, at: G.min, cost: 800 });
    // Bình đang đốt gần cạn + kho không còn bình nào ⇒ đúng cảnh “npc chưa biết mua gas”.
    G.stall.fuel = 5; G.stall.fuelKind = 'gas'; G.stall.store = G.stall.store.filter((s) => s.id !== 'gas');
    return { fuelItem: R.fuelItem(G), fuelLow: R.fuelLow(G), fuelUnits: R.fuelUnits(G), cash: G.cash };
  }, wait: 500 },

  { label: '② mở bảng Giao đi chợ: phải nhắc gas và có nút mua nhiên liệu' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g;
    g0.ui.closeDialog(); await new Promise((r) => setTimeout(r, 200));
    g0.ui.panel('errand'); await new Promise((r) => setTimeout(r, 400));
    const body = document.querySelector('#modal .body')?.textContent ?? '';
    return {
      buySection: body.includes('Mỗi ngày mua bao nhiêu'),
      fuelLine: body.includes('Bình gas trong kho'),
      fuelWarn: body.includes('Sắp hết'),
      fuelBtn: !!document.querySelector('#modal .body [data-a=erFuel]'),
      quoteHasGas: (window.__R.errandQuote(G, window.__R.errandPlanDaily(G)).lines.some((l) => l.id === 'gas')),
      sample: body.slice(body.indexOf('Mỗi ngày mua bao nhiêu'), body.indexOf('Mỗi ngày mua bao nhiêu') + 120),
    };
  }, wait: 400 },
  { shot: 'mua92-01-bang-di-cho.png' },

  { label: '③ bấm + hai lần: mức mua 6 → 10, chữ trên bảng đổi theo' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g;
    const before = window.__R.buyFor(G);
    for (let k = 0; k < 2; k++) {
      document.querySelector('#modal .body [data-a=erBuyFor][data-d="2"]')?.click();
      await new Promise((r) => setTimeout(r, 250));
    }
    const body = document.querySelector('#modal .body')?.textContent ?? '';
    return { before, after: window.__R.buyFor(G), persisted: G.stall.buyFor, shown: body.includes(`Đủ cho ${window.__R.buyFor(G)}`) };
  }, wait: 700 },

  { label: '④ bấm “Giao mua 3 bình gas”: chuyến đi chợ phải có dòng gas' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g;
    const cash = G.cash;
    document.querySelector('#modal .body [data-a=erFuel]')?.click();
    await new Promise((r) => setTimeout(r, 600));
    const er = G.errands[0];
    return { errands: G.errands.length, who: er?.who ?? null,
      lines: er ? er.lines.map((l) => l.id + '×' + l.n) : [], paid: cash - G.cash };
  }, wait: 700 },
  { shot: 'mua92-02-da-giao-mua-gas.png' },

  { label: '⑤ tắt chuyến rồi bật tự đi chợ: chỉ thiếu gas vẫn phải tự giao chuyến' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    for (const e of [...G.errands]) R.cancelErrand(G, e.slot);
    R.setAutoErrand(G, true);
    const low = R.lowStockCount(G);
    const e = R.autoErrandTick(G);
    return { autoOn: R.autoErrandOn(G), lowStock: low, went: !!e, gasInTrip: !!e?.lines.some((l) => l.id === 'gas') };
  }, wait: 500 },

  { label: '⑥ chi nhánh có đầu bếp: khay trống + đủ nguyên liệu ⇒ TỰ NẤU (không ngồi chờ hàng quầy chính)' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    for (const e of [...G.errands]) R.cancelErrand(G, e.slot);
    if (!G.branches.length) R.openBranch(G, 'cv');
    if (!G.branches[0]) return { error: 'không mở được chi nhánh' };
    if (!G.branches[0].chef) R.hireChef(G, R.chefCandidate(G, 0), 0);   // bếp trưởng: 120.000₫/ngày trả trước
    G.branches[0].open = true;
    G.branches[0].ready = [];
    G.stall.fuel = 90; G.stall.fuelKind = 'gas';
    G.stall.ready.push({ rid: 'tra_da', n: 12, q: 0.92, cost: 3000, at: G.min });
    G.flags.chefNext0 = 0;
    const r = R.branchChefTick(G);
    await new Promise((r2) => setTimeout(r2, 300));
    return { tick: r, branchTray: G.branches[0].ready.map((x) => x.rid + '×' + x.n), mainLeft: R.readyCount(G, 'tra_da') };
  }, wait: 600 },

  { label: '⑦ chi nhánh hết nguyên liệu + hết gas ⇒ bếp xin chuyến đi chợ (không im lặng)' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    G.stall.store = []; G.stall.preps = []; G.bag = []; G.stall.ready = [];
    G.branches[0].ready = [];
    G.stall.fuel = 0; G.stall.fuelKind = 'gas';
    R.setAutoErrand(G, true);
    G.flags.chefNext0 = 0;
    const r = R.branchChefTick(G);
    return { tick: r, errands: G.errands.length, lines: G.errands[0]?.lines.map((l) => l.id) ?? [] };
  }, wait: 500 },
];
