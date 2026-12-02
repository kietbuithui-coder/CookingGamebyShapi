// Lượt 90 — ĐẦU BẾP CHI NHÁNH + NÚT “TỰ ĐI CHỢ”, đo trên game thật:
// bấm nút Thuê đầu bếp trong sổ chi nhánh, xem đầu bếp bê hàng từ quầy chính sang và tự nấu khi khay cạn;
// bật công tắc tự đi chợ trong bảng giao việc rồi để thời gian trôi xem có chuyến nào tự sinh ra không.
// Chạy: cd tools/probe && OUT=/tmp/probe/dauchep90 node play.mjs steps/dauchep90.mjs
import { boot, fresh } from '../lib.mjs';

export default [boot, fresh(9 * 60),
  { label: '①a đóng lời nhắc xoay ngang' },
  { eval: async () => { const b = document.getElementById('rotok'); if (b) { b.click(); await new Promise((r) => setTimeout(r, 250)); } return true; } },

  { label: '① lên bậc 7, mở chi nhánh chợ + người trông coi' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    G.cash = 900000000;
    for (const id of ['ganh', 'xeday', 'sap', 'quanan', 'quanngoi', 'nhahang', 'chuoi', 'daothot', 'bepgas', 'vi', 'noi', 'chao', 'ghe', 'bien', 'den', 'ly', 'bepthan', 'vino']) R.buyGear(G, id);
    g0.stall.placeAt(g0.stall.spots().find((s) => s.id === 'matbang_tb'));
    G.cash = 5000000;
    const b = R.openBranch(G, 'cho');
    R.hireKeeper(G, R.keeperCandidate(G), 0);
    for (const rid of ['tra_da', 'com_suon']) { G.rec[rid].known = true; G.rec[rid].on = true; }
    return { branch: b && b.spot, chef: G.branches[0].chef, cash: G.cash };
  }, wait: 400 },

  { label: '② mở sổ chi nhánh: có mục “Đầu bếp chi nhánh” + nút Thuê' },
  { eval: async () => {
    const g0 = window.__game;
    g0.ui.closeDialog(); await new Promise((r) => setTimeout(r, 250));
    g0.ui.panel('branch'); await new Promise((r) => setTimeout(r, 350));
    const body = document.querySelector('#modal .body')?.textContent ?? '';
    return { hasSection: body.includes('Đầu bếp chi nhánh'),
      hireBtn: !!document.querySelector('#modal .body [data-a=hireChef][data-i="0"]'),
      sample: body.slice(body.indexOf('Đầu bếp chi nhánh'), body.indexOf('Đầu bếp chi nhánh') + 90) };
  }, wait: 300 },
  { shot: 'dc90-01-so-chi-nhanh-dau-bep.png' },

  { label: '③ bấm Thuê đầu bếp thật (nút trong sổ)' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g;
    const cash = G.cash;
    const btn = document.querySelector('#modal .body [data-a=hireChef][data-i="0"]');
    btn?.click();
    await new Promise((r) => setTimeout(r, 400));
    const body = document.querySelector('#modal .body')?.textContent ?? '';
    return { clicked: !!btn, chef: G.branches[0].chef?.name ?? null, paid: cash - G.cash,
      shown: body.includes(G.branches[0].chef?.name ?? '#'),
      fireBtn: !!document.querySelector('#modal .body [data-a=fireChef][data-i="0"]') };
  }, wait: 400 },
  { shot: 'dc90-02-da-thue-dau-bep.png' },

  { label: '④ đầu bếp bê hàng từ quầy chính sang (khay chi nhánh đang trống)' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    g0.ui.closePanel();
    G.stall.ready.length = 0;
    G.stall.ready.push({ rid: 'tra_da', n: 14, q: 0.92, cost: 3000, at: G.min });
    G.flags.chefNext0 = 0;
    const r = R.branchChefTick(G);
    await new Promise((r2) => setTimeout(r2, 350));
    return { tick: r, branchStock: R.branchStock(G), mainLeft: R.readyCount(G, 'tra_da'),
      kinds: G.branches[0].ready.map((x) => x.rid + '×' + x.n) };
  }, wait: 400 },

  { label: '⑤ quầy chính hết món sẵn: đầu bếp tự nấu mẻ mới từ nguyên liệu' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    G.stall.ready.length = 0;
    G.branches[0].ready.length = 0;
    // Bắp nướng nấu được bằng tay (không đòi bếp trưởng) ⇒ dùng nó để đo phần “tự nấu”.
    G.rec.bap_nuong.known = true; G.rec.bap_nuong.on = true; G.rec.bap_nuong.price = 15000;
    G.rec.tra_da.on = false; G.rec.com_suon.on = false;
    const give = window.__give;
    give('bap', 20); give('hanhla', 4); give('dauan', 1); give('muoi', 1); give('than', 4); give('gas', 3); // có bếp gas thì nhiên liệu là gas, không phải than
    G.flags.chefNext0 = 0;
    const r = R.branchChefTick(G);
    await new Promise((r2) => setTimeout(r2, 350));
    const dish = G.branches[0].ready.find((x) => x.rid === 'bap_nuong');
    return { tick: r, stock: R.branchStock(G), dish: dish && { n: dish.n, q: +dish.q.toFixed(2) },
      cap: R.CHEF_Q_MAX, menu: R.menuOf(G).map((x) => x.id),
      missingTools: R.missingTools(G, R.menuOf(G)[0] ?? null) };
  }, wait: 400 },
  { shot: 'dc90-03-khay-do-dau-bep-nau.png' },

  { label: '⑥ bảng giao việc: bật nút “Tự đi chợ” (cần có người làm)' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    G.help = { name: 'Bé Tí', fem: false, face: 1, hairStyle: 1, shirt: 0xffffff, pants: 0x333333, hair: 0x222222, skin: 0xd8a07a, wage: 80000, since: 0, paid: 0, hired: true };
    g0.ui.panel('errand'); await new Promise((r) => setTimeout(r, 350));
    const body0 = document.querySelector('#modal .body')?.textContent ?? '';
    const btn = document.querySelector('#modal .body [data-a=autoErrand]');
    btn?.click();
    await new Promise((r) => setTimeout(r, 400));
    const body1 = document.querySelector('#modal .body')?.textContent ?? '';
    return { hasToggle: !!btn, before: body0.includes('Bật tự đi chợ'), on: R.autoErrandOn(G),
      after: body1.includes('Đang bật'), flag: G.flags.autoErrand };
  }, wait: 400 },
  { shot: 'dc90-04-nut-tu-di-cho.png' },

  { label: '⑦ để thời gian trôi 20 phút: tự sinh chuyến đi chợ (chưa giao xong)' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    g0.ui.closePanel();
    G.stall.store.length = 0;
    G.stall.preps.length = 0;
    g0.mode = 'play';
    for (let i = 0; i < 20; i++) R.advance(G, 1, { moving: false, running: false, sleeping: false, sheltered: true, working: false, load: 0, sleepQ: 1 });
    await new Promise((r) => setTimeout(r, 300));
    const e = G.errands[0];
    return { errands: G.errands.length, who: e && e.who, lines: e && e.lines.length,
      total: e && e.total === undefined ? undefined : Math.round(e?.total ?? 0), legs: e && e.legs, gate: G.flags.autoErrandT };
  }, wait: 500 },

  { label: '⑧ chuyến tự đi chợ giao xong: hàng vào kho, ví trừ đúng' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    const cash = G.cash;
    for (let i = 0; i < 60; i++) R.advance(G, 1, { moving: false, running: false, sleeping: false, sheltered: true, working: false, load: 0, sleepQ: 1 });
    await new Promise((r) => setTimeout(r, 300));
    return { errands: G.errands.length, store: G.stall.store.length,
      kinds: G.stall.store.map((x) => x.id).sort().slice(0, 6), spent: cash - G.cash };
  }, wait: 500 },
];
