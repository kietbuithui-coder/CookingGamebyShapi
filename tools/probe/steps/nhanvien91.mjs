// Lượt 91 — NHÂN VIÊN ĐI TỚI QUÁN MÀ KHÔNG VÀO ĐƯỢC.
// Người chơi báo: nhân viên đi tới quán nhưng đứng ngoài mãi hoặc biến mất. Kịch bản này dựng đúng cảnh
// đó: một người (đóng vai nhân viên/xin việc) đứng trước quầy, nhận điểm hẹn SAU quầy — đường đi thẳng
// đâm vào thân quầy. Trước lượt 91 họ bị đẩy ra liên tục rồi bị "đi lạc" sang lộ trình ngẫu nhiên.
// Chạy: cd tools/probe && OUT=/tmp/probe/nv91 node play.mjs steps/nhanvien91.mjs
import { boot, fresh } from '../lib.mjs';

export default [boot, fresh(9 * 60),
  { eval: async () => { const b = document.getElementById('rotok'); if (b) { b.click(); await new Promise((r) => setTimeout(r, 250)); } return true; } },

  { label: '① dựng sạp ở cổng công viên, mở bán', eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    G.cash = 3000000;
    for (const id of ['ganh', 'xeday', 'daothot', 'bepgas', 'vi', 'noi', 'chao']) R.buyGear(G, id);
    const placed = g0.stall.placeAt(g0.stall.spots().find((s) => s.id === 'cv'));
    G.rec.bap_nuong.known = true; G.rec.bap_nuong.on = true;
    for (const [id, n] of [['bap', 20], ['hanhla', 6], ['dauan', 3], ['muoi', 3], ['gas', 4]]) window.__give(id, n, 'store');
    G.stall.ready.push({ rid: 'bap_nuong', n: 5, q: 0.9, cost: 3000, at: G.min });
    const open = g0.stall.open();
    g0.player.x = G.stall.x + 1.6; g0.player.z = G.stall.z + 3.6;
    return { placed, open, tier: R.tier(G).tier };
  }, wait: 1200 },

  { label: '② một nhân viên đứng TRƯỚC quầy, nhận điểm hẹn SAU quầy', eval: async () => {
    const g0 = window.__game, S = g0.stall, st = g0.g.stall;
    const n = g0.npcs.list.find((q) => q.kind === 'ped');
    n.kind = 'actor'; n.actor = 'thu'; n.name = 'Thử vào ca'; n.state = 'actor'; n.pose = 'idle';
    n.path = []; n.pi = 0; n.onArrive = undefined; n.timer = 1e9;
    n.x = st.x + 1.2; n.z = st.z + 3.0;                                 // đứng ngoài, trước quầy
    const back = S.localPos(-1.1, -1.1);                               // điểm làm việc sau quầy
    window.__thu = { n, back, arrived: false, t0: performance.now() };
    g0.npcs.goto(n, back[0], back[1], () => { window.__thu.arrived = true; window.__thu.t = (performance.now() - window.__thu.t0) / 1000; });
    return { start: [+n.x.toFixed(2), +n.z.toFixed(2)], target: back.map((v) => +v.toFixed(2)), path: n.path.length };
  }, wait: 500 },

  { label: '③ chờ tối đa 22 giây: người đó có vào được sau quầy?', eval: async () => {
    const g0 = window.__game, W = window.__thu;
    const log = [];
    for (let k = 0; k < 22; k++) {
      await new Promise((r) => setTimeout(r, 1000));
      log.push({ t: k + 1, d: +Math.hypot(W.n.x - W.back[0], W.n.z - W.back[1]).toFixed(2), st: W.n.state,
        pi: W.n.pi, plen: W.n.path.length, tries: g0.npcs.stuck?.get(W.n)?.tries ?? 0, arrived: W.arrived });
      if (W.arrived) break;
    }
    return { arrived: W.arrived, seconds: W.t ?? null, d: +Math.hypot(W.n.x - W.back[0], W.n.z - W.back[1]).toFixed(2), log };
  }, wait: 23000 },

  { label: '④ nhân viên kẹt lọt trong thân quầy cũng phải ra/vào được', eval: async () => {
    const g0 = window.__game, S = g0.stall, st = g0.g.stall;
    const n = g0.npcs.list.find((q) => q.kind === 'ped' && q !== window.__thu.n);
    n.kind = 'actor'; n.actor = 'thu2'; n.name = 'Thử kẹt quầy'; n.state = 'actor'; n.pose = 'idle';
    n.path = []; n.pi = 0; n.onArrive = undefined; n.timer = 1e9;
    const inside = S.localPos(0, 0.1);                                  // đúng giữa thân quầy
    n.x = inside[0]; n.z = inside[1];
    const back = S.localPos(1.1, -1.1);
    window.__thu2 = { n, back, arrived: false, t0: performance.now() };
    g0.npcs.goto(n, back[0], back[1], () => { window.__thu2.arrived = true; window.__thu2.t = (performance.now() - window.__thu2.t0) / 1000; });
    for (let k = 0; k < 16; k++) {
      await new Promise((r) => setTimeout(r, 1000));
      if (window.__thu2.arrived) break;
    }
    return { arrived: window.__thu2.arrived, seconds: window.__thu2.t ?? null, d: +Math.hypot(n.x - back[0], n.z - back[1]).toFixed(2) };
  }, wait: 17000 },
  { label: '⑤ thực đơn: món đang bật nằm đầu danh sách', eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    for (const id of ['tra_da', 'com_suon', 'bap_nuong']) { G.rec[id].known = true; G.rec[id].on = true; }
    G.rec.bap_nuong.on = false;
    g0.ui.panel('stall'); await new Promise((r) => setTimeout(r, 400));
    const items = [...document.querySelectorAll('#modal .body .item b')].map((b) => b.textContent.trim());
    return { order: items.slice(0, 6), expectedOnFirst: [G.rec[R.menuForPanel(G)[0].id].on, G.rec[R.menuForPanel(G)[1].id].on],
      total: items.length };
  }, wait: 900 },
  { shot: 'nv91-thuc-don-ghim.png' },
  { shot: 'nv91-vao-quay.png' },
];

