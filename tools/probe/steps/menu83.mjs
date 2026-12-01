// LƯỢT 83 — menu ẩn phải kể đúng việc vừa làm (nhóm “Vừa thay đổi” đọc từ nhật ký bản mới nhất).
export default [
  { waitFor: () => !!(window.__game && document.querySelector('#menu [data-m=new]')), timeout: 60000 },
  { eval: () => { const g0 = window.__game; g0.newGame('anh'); g0.ui.closeDialog(); g0.mode = 'play'; return 1; } },
  { eval: async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const g0 = window.__game;
      g0.ui.panel('settings');
      await sleep(350);
      for (let i = 0; i < 8; i++) { document.getElementById('dev-unlock')?.click(); await sleep(60); }
      await sleep(300);
      for (const k of '777123') { document.querySelector(`#modal [data-pin="${k}"]`)?.click(); await sleep(60); }
      await sleep(400);
      const items = [...document.querySelectorAll('#modal .item')].map((e) => e.textContent.replace(/\s+/g, ' ').trim());
      const moi = items.filter((t) => /Đèn sạc|bắt quài|ván đánh|công an ập/i.test(t));
      // Lượt 83 (phần 2) có thêm mục ④ “Công an ập vào GIỮA ván đánh” ⇒ nhóm “Vừa thay đổi” đúng BỐN mục.
      return { tiêuĐề: document.querySelector('#modal h4')?.textContent ?? '', sốMục: items.length,
        sốMụcMới: moi.length, mụcMới: moi.map((t) => t.slice(0, 90)) };
    } },
  { shot: 'menu83.png' },
  { eval: async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const item = [...document.querySelectorAll('#modal .item')].find((e) => /ván đánh/i.test(e.textContent || ''));
      item?.querySelector('button')?.click();
      await sleep(700);
      const txt = document.querySelector('#dlg')?.textContent || '';
      return { mởĐược: !!txt, lờiMời: txt.replace(/\s+/g, ' ').slice(0, 120) };
    } },
];
