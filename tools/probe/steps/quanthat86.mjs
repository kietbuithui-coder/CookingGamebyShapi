// LƯỢT 86 — menu ẩn phải dựng được NHÀ HÀNG THẬT và chạy quán thật (khách tới, khay có món, quán mở).
export default [
  { waitFor: () => !!(window.__game && document.querySelector('#menu [data-m=new]')), timeout: 60000 },
  { eval: () => { const g0 = window.__game; g0.newGame('anh'); g0.ui.closeDialog(); g0.mode = 'play'; return 1; } },
  { eval: async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const g0 = window.__game;
      g0.ui.panel('settings'); await sleep(350);
      for (let i = 0; i < 8; i++) { document.getElementById('dev-unlock')?.click(); await sleep(60); }
      await sleep(250);
      for (const k of '777123') { document.querySelector(`#modal [data-pin="${k}"]`)?.click(); await sleep(60); }
      await sleep(400);
      const titles = [...document.querySelectorAll('#modal h4')].map((e) => e.textContent.trim().slice(0, 70));
      const items = [...document.querySelectorAll('#modal .item')];
      const target = items.find((e) => /Nhà hàng bình dân \(bậc 6\)/.test(e.textContent || ''));
      return { sốNhóm: titles.length, nhóm: titles, cóNútNhàHàng: !!target, sốMục: items.length };
    } },
  { eval: async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const items = [...document.querySelectorAll('#modal .item')];
      const target = items.find((e) => /Nhà hàng bình dân \(bậc 6\)/.test(e.textContent || ''));
      target?.querySelector('button')?.click();
      await sleep(1200);
      // đóng bảng/modal rồi trả về chế độ chơi — có chơi thì khách mới sinh ra (bảng mở là game dừng)
      const g0 = window.__game;
      g0.ui.closePanel(); g0.ui.closeDialog(); g0.mode = 'play';
      await sleep(300);
      const g = g0.g;
      const menu = Object.values(g.rec).filter((r) => r && r.on).length;
      return {
        bậc: g.stall.tier, đangMở: g.stall.open, chỗ: g.stall.spot, tìnhTrạng: Math.round(g.stall.cond),
        khay: g.stall.ready.length, phầnBày: g.stall.ready.reduce((a, r) => a + r.n, 0),
        nguyênLiệu: g.stall.store.length, mónBật: menu,
        sứcHút: +window.__R.stallAppeal(g).toFixed(2), hàngChờTốiĐa: window.__R.stallQueueCap(g),
        tiền: g.cash,
      };
    } },
  { wait: 9000 },
  { eval: () => {
      const g0 = window.__game, g = g0.g, S = g0.stall;
      return { kháchĐangChờ: S.customers.length, kháchĐãVào: S.customers.filter((c) => c.order).length,
        doanhThu: g.led.revenue, đãBán: g.led.sold, mónBánĐược: [...new Set(g.stall.ready.map((r) => r.rid))].length };
    } },
  { shot: 'quanthat86-nha-hang.png' },
  { wait: 10000 },
  { eval: () => {
      const g0 = window.__game, g = g0.g, S = g0.stall;
      const c = S.customers.find((x) => x.order);
      return { kháchĐangChờ: S.customers.length, cóĐơn: !!c,
        đơn: c ? { món: c.order.rid, n: c.order.n, giá: c.order.price, chờBaoLâu: Math.round(c.waited || 0) } : null };
    } },
  { eval: async () => {
      // thử luôn đường dựng SẠP (bậc 3) ở Cổng Chợ — spot khác, menu 10 ô
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const g0 = window.__game;
      g0.ui.panel('settings'); await sleep(350);
      for (let i = 0; i < 8; i++) { document.getElementById('dev-unlock')?.click(); await sleep(60); }
      await sleep(250);
      for (const k of '777123') { document.querySelector(`#modal [data-pin="${k}"]`)?.click(); await sleep(60); }
      await sleep(400);
      const items = [...document.querySelectorAll('#modal .item')];
      items.find((e) => /Sạp cố định \(bậc 3\)/.test(e.textContent || ''))?.querySelector('button')?.click();
      await sleep(1000);
      g0.ui.closePanel(); g0.ui.closeDialog(); g0.mode = 'play';
      await sleep(400);
      const g = g0.g;
      return { bậc: g.stall.tier, chỗ: g.stall.spot, đangMở: g.stall.open,
        mónBật: Object.values(g.rec).filter((r) => r && r.on).length, khay: g.stall.ready.length,
        hàngChờTốiĐa: window.__R.stallQueueCap(g), sứcHút: +window.__R.stallAppeal(g).toFixed(2) };
    } },
  { shot: 'quanthat86-sap.png' },
];
