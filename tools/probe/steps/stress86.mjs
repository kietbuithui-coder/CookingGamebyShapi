// SOÁT “chớp tắt”: dựng chuỗi bậc 7 (30 món, hàng chờ 18) rồi chạy 60 giây, đo khách, vị trí NaN, fps, lỗi.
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
      const items = [...document.querySelectorAll('#modal .item')];
      items.find((e) => /Chuỗi cửa hàng \(bậc 7\)/.test(e.textContent || ''))?.querySelector('button')?.click();
      await sleep(900);
      g0.ui.closePanel(); g0.ui.closeDialog(); g0.mode = 'play';
      await sleep(300);
      const g = g0.g;
      return { bậc: g.stall.tier, mở: g.stall.open, món: Object.values(g.rec).filter((r) => r && r.on).length };
    } },
  { eval: async () => {
      const g0 = window.__game, g = g0.g, S = g0.stall, out = [];
      const t0 = performance.now(); let frames = 0, spawns = 0, diss = 0, nan = 0, maxC = 0;
      const tick = () => { frames++; if (performance.now() - t0 < 60000) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      // đếm vòng đời khách bằng cách bọc leave()/spawnPed nếu có
      const N = g0.npcs; const oldLeave = N.leave?.bind(N);
      if (oldLeave) N.leave = (n) => { diss++; return oldLeave(n); };
      for (let i = 0; i < 30; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        const cs = S.customers;
        maxC = Math.max(maxC, cs.length);
        for (const c of cs) if (!Number.isFinite(c.x) || !Number.isFinite(c.z)) nan++;
        if (i % 5 === 0) out.push({ t: i * 2, khách: cs.length, bỏ: g.led.lost, bán: g.led.sold, tiền: g.led.revenue });
      }
      return { fps: +(frames / ((performance.now() - t0) / 1000)).toFixed(1), kháchTốiĐa: maxC, kháchRời: diss,
        toạĐộNaN: nan, mẫu: out, phút: Math.round(g.min) };
    } },
  { shot: 'stress86-a.png' },
  { wait: 800 },
  { shot: 'stress86-b.png' },
];
