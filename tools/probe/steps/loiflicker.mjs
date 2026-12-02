// SOÁT LỖI “game chớp tắt liên tục” — đo nhịp khung hình, lớp mờ (fade), chế độ và lỗi trang.
export default [
  { waitFor: () => !!(window.__game && document.querySelector('#menu [data-m=new]')), timeout: 60000 },
  { eval: () => { const g0 = window.__game; g0.newGame('anh'); g0.ui.closeDialog(); g0.mode = 'play'; return 1; } },
  { wait: 3000 },
  { eval: async () => {
      const g0 = window.__game;
      // đo nhịp khung hình thật trong 2 giây
      let n = 0; const t0 = performance.now();
      await new Promise((res) => { const tick = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(tick); else res(); }; requestAnimationFrame(tick); });
      const fade = document.querySelector('#fade');
      return { fps: +(n / ((performance.now() - t0) / 1000)).toFixed(1), mode: g0.mode, ngày: g0.g.day,
        phút: Math.round(g0.g.min), fadeOn: fade?.classList.contains('on'), fadeStyle: fade?.getAttribute('style') || '',
        lớpBody: document.body.className };
    } },
  { eval: async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const g0 = window.__game;
      g0.ui.panel('settings'); await sleep(350);
      for (let i = 0; i < 8; i++) { document.getElementById('dev-unlock')?.click(); await sleep(60); }
      await sleep(250);
      for (const k of '777123') { document.querySelector(`#modal [data-pin="${k}"]`)?.click(); await sleep(60); }
      await sleep(400);
      const items = [...document.querySelectorAll('#modal .item')];
      items.find((e) => /Nhà hàng bình dân \(bậc 6\)/.test(e.textContent || ''))?.querySelector('button')?.click();
      await sleep(900);
      g0.ui.closePanel(); g0.ui.closeDialog(); g0.mode = 'play';
      await sleep(300);
      return { bậc: g0.g.stall.tier, mở: g0.g.stall.open, mode: g0.mode };
    } },
  { eval: async () => {
      // theo dõi 12 giây: fps, fade, mode, số khách, lỗi
      const g0 = window.__game, out = [];
      const t0 = performance.now(); let frames = 0;
      const tick = () => { frames++; if (performance.now() - t0 < 12000) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      let fadeFlips = 0, lastFade = document.querySelector('#fade')?.classList.contains('on');
      let modeFlips = 0, lastMode = g0.mode;
      for (let i = 0; i < 24; i++) {
        await new Promise((r) => setTimeout(r, 500));
        const on = document.querySelector('#fade')?.classList.contains('on');
        if (on !== lastFade) { fadeFlips++; lastFade = on; }
        if (g0.mode !== lastMode) { modeFlips++; lastMode = g0.mode; }
        if (i % 6 === 0) out.push({ t: i * 0.5, khách: g0.stall.customers.length, mode: g0.mode, fadeOn: on, phút: Math.round(g0.g.min) });
      }
      return { fps: +(frames / ((performance.now() - t0) / 1000)).toFixed(1), fadeFlips, modeFlips, mẫu: out };
    } },
  { shot: 'loiflicker-a.png' },
  { wait: 1200 },
  { shot: 'loiflicker-b.png' },
  { wait: 1200 },
  { shot: 'loiflicker-c.png' },
];
