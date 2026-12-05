// LƯỢT 94 — đo sáu chỗ “nói một đằng làm một nẻo” trên game thật:
//   ① NPC tan ca thì nhãn ghi “(ngoài giờ)” và menu khoá nút mua
//   ② ba tin băng có đàn em thật, đúng băng (mình / đối thủ), nhớ mã sự kiện
//   ③ sự kiện băng chỉ bắn khi quầy đã đặt
//   ④ câu đua ghi 5 phút ghi tên + 25 phút đua
// Chạy: cd tools/probe && node play.mjs steps/sukien94.mjs
import { boot, fresh } from '../lib.mjs';

export default [boot, fresh(20.5 * 60),
  { label: '① 20h30: ghế cắt tóc hiện “(ngoài giờ)”, menu cắt tóc khoá' },
  { eval: () => {
    const g0 = window.__game, A = g0.world.anchors, a = A.hot_toc_ghe;
    g0.player.x = a.x + 0.7; g0.player.z = a.z + 0.1;
    g0.camera.position.set(a.x + 2, a.y + 1.6, a.z + 2);
    g0.camera.lookAt(a.x, a.y, a.z); g0.camera.updateMatrixWorld(true);
    for (let i = 0; i < 6; i++) g0.npcs.update(1 / 60);
    g0.interact.update(1 / 60);
    const f = g0.interact.focus;
    const hot = g0.acts.sideOpts(g0.npcs.fixed.get('hot_toc'), 'hot_toc');
    return { focus: f && f.label, hidden: g0.npcs.fixed.get('hot_toc').hidden, menu: hot.map((o) => ({ t: o.t, off: !!o.off })) };
  } },

  { label: '② 23h trà đá, 21h tiệm quần áo — chỉ còn dòng “Ngoài giờ”' },
  { eval: () => {
    const g0 = window.__game, n = g0.npcs.fixed.get('thoi_trang');
    g0.g.min = 23 * 60;
    const tea = g0.acts.sideOpts(g0.npcs.fixed.get('tra_da'), 'tra_da');
    g0.g.min = 21 * 60;
    const shop = g0.acts.sideOpts(n, 'thoi_trang');
    return { tea: tea.map((o) => ({ t: o.t, off: !!o.off })), shop: shop.map((o) => ({ t: o.t, off: !!o.off })) };
  } },

  { label: '③ quầy đặt thật + theo băng: ba tin đủ điều kiện; quầy trên vai thì không' },
  { eval: () => {
    const g0 = window.__game, g = g0.g;
    g.day = 5;
    g.ev.last = {}; g.ev.active = [];
    g.gang = { id: 'hem', respect: 0, tier: 1, since: 0, jobsToday: 0, jobDay: -1, paid: 0, stock: {}, turfDay: -1 };
    g.stall.where = 'placed'; g.stall.spot = 'cv'; g.stall.x = 41; g.stall.z = -37.3; g.stall.yaw = 0; g.stall.open = true;
    const hours = { bang_goi: 18, bang_doi: 12, bang_dap: 12 };
    const placed = Object.entries(hours).map(([id, h]) => { g.min = h * 60; return window.__R.eventEligible(g, id); });
    g.stall.where = 'carried';
    const carried = Object.entries(hours).map(([id, h]) => { g.min = h * 60; return window.__R.eventEligible(g, id); });
    g.stall.where = 'placed'; g.min = 18 * 60;
    return { placed, carried };
  } },

  { label: '④ ba tin băng gọi đúng người: băng mình cho gọi/đòi, băng đối thủ cho đập' },
  { eval: () => {
    const g0 = window.__game, S = g0.stall, out = [];
    for (const ev of ['bang_goi', 'bang_doi', 'bang_dap']) {
      S.actorId = 'gang'; S.actorEvent = ev; S.actorTries = 0;
      S.spawnActor();
      const n = S.customers[S.customers.length - 1];
      out.push({ ev, name: n && n.name, actorEv: n && n.actorEv });
      if (n) S.dismiss(n, false);
    }
    return out;
  } },

  { label: '⑤ câu đua đọc 5 phút ghi tên + 25 phút đua' },
  { eval: () => {
    const g0 = window.__game;
    g0.g.gang = null;
    g0.g.day = 7;
    g0.g.min = 15 * 60;
    g0.acts.raceMenu();
    const text = document.body.innerText;
    const hit = text.split('\n').filter((x) => /phút|đua/i.test(x)).slice(0, 5);
    g0.ui.closeDialog(); g0.mode = 'play';
    return { hit, ok: /5 phút ghi tên \+ 25 phút đua/.test(text) };
  } },
];
