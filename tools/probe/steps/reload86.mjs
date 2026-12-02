// Dựng nhà hàng bằng menu ẩn → LƯU → tải lại trang: bản lưu có làm game lỗi/tải lại liên tục không?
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
      items.find((e) => /Nhà hàng bình dân \(bậc 6\)/.test(e.textContent || ''))?.querySelector('button')?.click();
      await sleep(900);
      g0.ui.closePanel(); g0.ui.closeDialog(); g0.mode = 'play';
      await sleep(2500);
      // lưu thật
      try { g0.saveGame?.(); } catch (e) { return { lỗiLưu: String(e).slice(0, 120) }; }
      const raw = localStorage.getItem('cooking-save-v1') || Object.keys(localStorage).join(',');
      return { bậc: g0.g.stall.tier, khoáLưu: Object.keys(localStorage).slice(0, 6), dàiLưu: raw.length };
    } },
  { reload: true },
  { wait: 9000 },
  { eval: () => {
      const err = document.querySelector('#booterr');
      const g0 = window.__game;
      return { sẵnSàng: !!(window.__gameReady), lỗiHiện: !!err && !err.hidden, chữLỗi: (err?.textContent || '').trim().slice(0, 160),
        cóGame: !!g0, bậc: g0?.g?.stall?.tier ?? null, mode: g0?.mode ?? null,
        mànHình: document.querySelector('#menu')?.classList.contains('hide') ? 'đang chơi' : 'menu' };
    } },
  { wait: 3000 },
  { eval: () => ({ lầnNữa: { sẵnSàng: !!(window.__gameReady), lỗiHiện: !!(document.querySelector('#booterr') && !document.querySelector('#booterr').hidden) } }) },
  { shot: 'reload86-sau-tai.png' },
];
