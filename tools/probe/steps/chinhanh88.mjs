// Lượt 88 — NHIỀU CHI NHÁNH: mở đủ 3 chi nhánh ở bậc 7, thuê người trông riêng, chuyển món sẵn,
// để thời gian trôi cho cả ba cùng bán, rồi mở sổ xem có đủ 3 thẻ và quầy 3D của chi nhánh thứ ba.
// Chạy: cd tools/probe && OUT=/tmp/probe/chinhanh88 node play.mjs steps/chinhanh88.mjs
import { boot, fresh } from '../lib.mjs';

export default [boot, fresh(9 * 60),
  { label: '①a đóng lời nhắc xoay ngang' },
  { eval: async () => {
    const b = document.getElementById('rotok');
    if (b) { b.click(); await new Promise((r) => setTimeout(r, 300)); }
    return { dismissed: !!b, portrait: innerHeight > innerWidth };
  } },

  { label: '① lên bậc 7, mở BA chi nhánh ở chợ / phố văn phòng / công viên' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    G.cash = 900000000;
    for (const id of ['ganh', 'xeday', 'sap', 'quanan', 'quanngoi', 'nhahang', 'chuoi', 'daothot', 'bepgas', 'vi', 'noi', 'chao', 'ghe', 'bien', 'den']) R.buyGear(G, id);
    g0.stall.placeAt(g0.stall.spots().find((s) => s.id === 'matbang_tb'));
    for (const spot of ['cho', 'vp', 'cv']) {
      const b = R.openBranch(G, spot);
      if (!b) return { fail: 'không mở được ' + spot, why: R.branchGate(G, spot).why };
      R.hireKeeper(G, R.keeperCandidate(G), G.branches.length - 1);
    }
    return { tier: G.stall.tier, count: G.branches.length, spots: G.branches.map((b) => b.spot),
      keepers: G.branches.map((b) => b.keeper && b.keeper.name), branchAlias: G.branch && G.branch.spot };
  }, wait: 400 },

  { label: '② chuyển món sẵn sang cả ba, xem mỗi khay một khác' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    for (const rid of ['tra_da', 'com_suon', 'banh_mi_trung']) { G.rec[rid].known = true; G.rec[rid].on = true; }
    G.stall.ready.push({ rid: 'tra_da', n: 18, q: 0.92, cost: 3000, at: G.min });
    G.stall.ready.push({ rid: 'com_suon', n: 18, q: 0.9, cost: 12000, at: G.min });
    const moved = [];
    for (let i = 0; i < 3; i++) moved.push(R.moveToBranch(G, 'tra_da', 6, i) + R.moveToBranch(G, 'com_suon', 6, i));
    g0.stall.refresh();
    return { moved, stock: G.branches.map((b) => b.ready.reduce((a, r) => a + r.n, 0)), total: R.branchStock(G) };
  }, wait: 300 },

  { label: '③ app Quản lý cửa hàng: đủ 4 dòng, bật/tắt riêng chi nhánh 2' },
  { eval: async () => {
    const G = window.__game.g, R = window.__R;
    const rows = R.shopRows(G).map((r) => ({ id: r.id, name: r.name, staffed: r.staffed, stock: r.stock }));
    const off = R.setShopOpen(G, 'branch2', false);
    const after = G.branches.map((b) => b.open);
    R.setShopOpen(G, 'branch2', true);
    return { rows, off, after, back: G.branches.map((b) => b.open) };
  }, wait: 200 },

  { label: '④ tua 2 tiếng: cả ba cùng bán' },
  { eval: async () => {
    const G = window.__game.g, R = window.__R;
    G.stall.open = true; window.__game.mode = 'play';
    for (let i = 0; i < 120; i++) { G.min += 1; R.branchTick(G, 1); }
    return { sold: G.branches.map((b) => b.led.sold), revenue: G.branches.map((b) => b.led.revenue),
      total: R.branchStock(G), selling: R.branchSelling(G) };
  }, wait: 300 },

  { label: '⑤ sổ chi nhánh: 3 thẻ, mỗi thẻ có nút riêng' },
  { eval: async () => {
    const g0 = window.__game;
    g0.ui.closeDialog(); g0.ui.closePanel();
    await new Promise((r) => setTimeout(r, 300));
    g0.ui.panel('branch');
    await new Promise((r) => setTimeout(r, 350));
    const el = document.querySelector('#modal .panel');
    const title = el?.querySelector('h2')?.textContent ?? '';
    const body = el?.querySelector('.body')?.textContent ?? '';
    const cards = el?.querySelectorAll('.body h3').length ?? 0;
    return { title, cards, hasThird: body.includes('Chi nhánh 3'),
      fireBtns: el?.querySelectorAll('.body [data-a=fireKeeper]').length ?? 0,
      toggleBtns: el?.querySelectorAll('.body [data-a=toggleBranch]').length ?? 0 };
  }, wait: 300 },
  { shot: 'cn88-01-so-ba-chi-nhanh.png' },

  { label: '⑥ tới công viên (chi nhánh 3), chụp quầy + người trông' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g;
    g0.ui.closePanel();
    const sp = g0.stall.spots().find((s) => s.id === G.branches[2].spot);
    const sn = Math.sin(sp.yaw), c = Math.cos(sp.yaw);
    // đứng SÁT quầy (≤1,3 m — ngưỡng chạm của game), hơi lệch để không lọt vào trong quầy
    g0.player.x = sp.x + 1.15 * sn + 0.35 * c; g0.player.z = sp.z + 1.15 * c - 0.35 * sn; g0.player.yaw = sp.yaw + Math.PI;
    await new Promise((r) => setTimeout(r, 1600));
    const anchors = g0.stall.branchAnchors();
    const near = g0.stall.branchAnchor();
    return { anchors: anchors.length, nearest: near && near.i, dist: near && +Math.hypot(near.x - g0.player.x, near.z - g0.player.z).toFixed(2),
      groups: g0.stall.branchGroups ? g0.stall.branchGroups.length : -1 };
  }, wait: 1600 },
  { shot: 'cn88-02-quay-chi-nhanh-3.png' },

  { label: '⑦ chạm đúng quầy chi nhánh 3 → sổ mở, đúng tiêu đề' },
  { tapsEval: () => {
    const g0 = window.__game, a = g0.stall.branchAnchor();
    return [window.__proj({ x: a.x, y: a.y, z: a.z })];
  }, gap: 400 },
  { waitFor: () => !!document.querySelector('#modal .panel h2')?.textContent?.includes('Chi nhánh'), timeout: 8000 },
  { eval: async () => {
    const t = document.querySelector('#modal .panel h2')?.textContent ?? '';
    const body = document.querySelector('#modal .body')?.textContent ?? '';
    return { title: t, three: body.includes('Chi nhánh 3'), text: body.slice(0, 60) };
  }, wait: 300 },
  { shot: 'cn88-03-so-tu-quay.png' },

  { label: '⑧ trả mặt bằng chi nhánh giữa: còn 2, chỉ số dồn lên đúng' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    g0.ui.closePanel();
    R.closeBranch(G, 1);
    g0.stall.refresh();
    await new Promise((r) => setTimeout(r, 800));
    return { count: G.branches.length, spots: G.branches.map((b) => b.spot),
      rows: R.shopRows(G).map((r) => r.id), anchors: g0.stall.branchAnchors().length };
  }, wait: 800 },

  { label: '⑨ bảng thành tích: mở Sổ tay → tab Thành tích' },
  { eval: async () => {
    const g0 = window.__game;
    g0.ui.panel('book');
    await new Promise((r) => setTimeout(r, 300));
    const tabBtn = [...document.querySelectorAll('#modal .tabs button')].find((b) => b.textContent.includes('Thành tích'));
    if (tabBtn) tabBtn.click();
    await new Promise((r) => setTimeout(r, 300));
    const body = document.querySelector('#modal .body')?.textContent ?? '';
    return { foundTab: !!tabBtn, hasCount: /Đã đạt\s*\d+\s*\/\s*\d+/.test(body), sample: body.slice(0, 90),
      rows: document.querySelectorAll('#modal .body .item').length,
      ach: (window.__game.g.ach || []).slice(0, 6) };
  }, wait: 300 },
  { shot: 'cn88-04-bang-thanh-tich.png' },
];
