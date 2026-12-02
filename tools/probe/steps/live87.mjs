// Soát bản build phục vụ cho khung xem trước: lên hình, có service worker, và KHÔNG tự tải lại.
export default [
  { waitFor: () => !!(window.__game && document.querySelector('#menu [data-m=new]')), timeout: 60000 },
  { eval: async () => {
      const nav = performance.getEntriesByType('navigation')[0];
      let sw = 'không có';
      try { const rs = await navigator.serviceWorker.getRegistrations(); sw = rs.length ? `${rs.length} SW · scope ${rs[0].scope}` : 'chưa đăng ký'; } catch (e) { sw = 'bị chặn'; }
      return { sẵnSàng: !!window.__gameReady, sw, kiểuTải: nav?.type, tệpJs: [...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src')),
        tiêuĐềMenu: document.querySelector('#menu')?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 60) };
    } },
  { eval: async () => {
      // đứng yên 20 giây: đếm xem trang có tự tải lại không (đánh dấu bằng biến trên window)
      window.__moc = (window.__moc || 0) + 1;
      const t0 = performance.now(); let frames = 0;
      await new Promise((res) => { const tick = () => { frames++; performance.now() - t0 < 20000 ? requestAnimationFrame(tick) : res(); }; requestAnimationFrame(tick); });
      return { fps: +(frames / 20).toFixed(1), sốLầnVàoTrang: window.__moc, vẫnCùngTrang: !!window.__game };
    } },
  { shot: 'live87.png' },
];
