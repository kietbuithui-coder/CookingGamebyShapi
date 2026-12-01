// LƯỢT 81 — lỗi "một khách bấm nhiều lần bán được nhiều đơn".
// Bày quầy, có sẵn 6 ly trà đá, gọi một khách tới, rồi gọi serve() BA LẦN thật nhanh (đúng như người chơi
// bấm liền tay vào khách). Chỉ được tính tiền MỘT lần.
const SPOT = { id: 'cv', name: 'Cổng Công Viên', x: 41, z: -37.3, yaw: 0, fee: 20000, minTier: 1 };

export default [
  { waitFor: () => !!(window.__game && document.querySelector('#menu [data-m=new]')), timeout: 60000 },
  { eval: () => { const g0 = window.__game; g0.newGame('anh'); g0.ui.closeDialog(); g0.mode = 'play'; g0.set.auto = false;
      window.__fast = (on) => { g0.city.root.visible = !on; g0.renderer.setPixelRatio(on ? 0.3 : 1); return on; };
      return g0.mode; } },
  // Vào ván mới rồi CHỜ một nhịp: newGame thay ctx.g sau khung hình kế tiếp, giữ tham chiếu cũ là sửa nhầm ván.
  { eval: async () => { await new Promise((r) => setTimeout(r, 500)); return window.__game.mode; } },
  { eval: (SPOT) => {
      const g0 = window.__game, g = g0.g, R = window.__R;
      g.cash = 500000; g.stall.tier = 3;   // sạp bậc 3 (chỗ "cv" đòi bậc 2 trở lên)
      for (const id of ['ganh', 'bepthan', 'noi', 'chao']) R.buyGear(g, id);
      for (const [id, n] of [['tra', 12], ['da', 20], ['than', 4]]) window.__give(id, n, 'store');
      const ok = g0.stall.placeAt(SPOT);
      const [x, z] = g0.stall.standPos(); g0.player.place(x, z, g.stall.yaw, -0.2);
      g.rec.tra_da.on = true;
      const now = g.day * 1440 + g.min;
      g.stall.ready.push({ rid: 'tra_da', n: 8, q: 0.9, at: now, cost: 1200 });   // có sẵn hàng mới mở bán được
      const op = g0.stall.open();
      window.__fast(true);
      return { cùngVán: g === g0.g, đặtQuầy: ok, mởBán: op, bậc: g.stall.tier, tiền: g.cash };
    }, args: [SPOT] },
  { eval: () => { window.__game.stall.send(); return { n: window.__game.stall.customers.length }; } },
  { waitFor: () => window.__game.stall.customers.some((n) => n.state === 'queue' && n.order && !n.order.done), timeout: 150000 },
  // Giao thật: thêm hàng sẵn cho đúng món khách gọi, rồi bấm BA lần liền
  { eval: async () => {
      const g0 = window.__game, g = g0.g;
      const n = g0.stall.customers.find((c) => c.state === 'queue' && c.order);
      n.patience = 1e4;
      const o = n.order;
      const now = g.day * 1440 + g.min;
      // đủ hàng cho cả ba cú bấm (trước đây chính vì thế mà bán được ba đơn)
      g.stall.ready.push({ rid: o.rid, n: o.n * 3, q: 0.9, at: now, cost: 1000 });
      const cash0 = g.cash;
      g0.stall.serve(n);
      await new Promise((r) => setTimeout(r, 60));
      g0.stall.serve(n);
      await new Promise((r) => setTimeout(r, 60));
      g0.stall.serve(n);
      await new Promise((r) => setTimeout(r, 200));
      return {
        món: o.rid, sốPhần: o.n,
        tiềnTrước: cash0, tiềnSau: g.cash, lãi: g.cash - cash0,
        đánhDấuĐãGiao: !!o.done,
        cònĐơnTrênKhách: !!n.order,
        hàngCònLại: g.stall.ready.filter((r) => r.rid === o.rid).reduce((a, r) => a + r.n, 0),
      };
    } },
  { shot: 'ban81-mot-lan.png' },
];
