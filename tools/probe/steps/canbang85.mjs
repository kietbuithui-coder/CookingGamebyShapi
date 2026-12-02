// LƯỢT 85 — kiểm trên game thật: menu ẩn mục ③ phải hiện ĐÚNG giá bán mới (25 món đã lên giá).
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
      return { tiêuĐề: document.querySelector('#modal h4')?.textContent ?? '', sốMục: items.length,
        nhãn: items.slice(0, 3).map((e) => (e.textContent || '').replace(/\s+/g, ' ').slice(0, 90)) };
    } },
  { eval: async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const items = [...document.querySelectorAll('#modal .item')];
      items[2]?.querySelector('button')?.click();
      await sleep(900);
      const t = [...document.querySelectorAll('#toasts .toast')].map((e) => e.textContent).join(' | ');
      return { chữBáo: t.slice(0, 320), cóGiáMới: /20\.000/.test(t) && /28\.000/.test(t) && /4\.000/.test(t) && /46\.000/.test(t) && /25\.000/.test(t), cònGiáCũ: /Bánh bèo 16\.000|Gỏi xoài 22\.000|Nước mía 3\.000|Phở bò 40\.000/.test(t) };
    } },
  { shot: 'canbang85-gia-moi.png' },
];
