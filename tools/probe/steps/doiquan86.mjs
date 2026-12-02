// Dựng quán hai lần liên tiếp (③ rồi ④) xem có sót mesh/khách cũ gây “chớp” không.
export default [
  { waitFor: () => !!(window.__game && document.querySelector('#menu [data-m=new]')), timeout: 60000 },
  { eval: () => { const g0 = window.__game; g0.newGame('anh'); g0.ui.closeDialog(); g0.mode = 'play'; return 1; } },
  { eval: async () => {
      const g0 = window.__game; await new Promise((r) => setTimeout(r, 800));
      const sc = g0.scene;
      return { cảnh: sc.children.length, quầy: g0.stall.group.children.length, khách: g0.stall.customers.length };
    } },
  { eval: async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const g0 = window.__game;
      const pick = async (re) => {
        g0.ui.panel('settings'); await sleep(350);
        for (let i = 0; i < 8; i++) { document.getElementById('dev-unlock')?.click(); await sleep(60); }
        await sleep(250);
        for (const k of '777123') { document.querySelector(`#modal [data-pin="${k}"]`)?.click(); await sleep(60); }
        await sleep(400);
        const items = [...document.querySelectorAll('#modal .item')];
        items.find((e) => re.test(e.textContent || ''))?.querySelector('button')?.click();
        await sleep(900); g0.ui.closePanel(); g0.ui.closeDialog(); g0.mode = 'play'; await sleep(1200);
      };
      await pick(/Nhà hàng bình dân \(bậc 6\)/);
      const a = { cảnh: g0.scene.children.length, quầy: g0.stall.group.children.length, khách: g0.stall.customers.length, bậc: g0.g.stall.tier };
      await pick(/Chuỗi cửa hàng \(bậc 7\)/);
      const b = { cảnh: g0.scene.children.length, quầy: g0.stall.group.children.length, khách: g0.stall.customers.length, bậc: g0.g.stall.tier };
      await pick(/Sạp cố định \(bậc 3\)/);
      const c = { cảnh: g0.scene.children.length, quầy: g0.stall.group.children.length, khách: g0.stall.customers.length, bậc: g0.g.stall.tier };
      return { sauNhaHang: a, sauChuoi: b, sauSap: c, chỗ: g0.g.stall.spot };
    } },
  { shot: 'doiquan86-a.png' },
  { wait: 1000 },
  { shot: 'doiquan86-b.png' },
];
