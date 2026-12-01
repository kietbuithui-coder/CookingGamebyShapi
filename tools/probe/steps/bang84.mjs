// LƯỢT 84 — kiểm trên game thật: menu ẩn mục ① phải hiện ĐÚNG giá công mới của việc băng.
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
        nhãn: items.slice(0, 3).map((e) => (e.textContent || '').replace(/\s+/g, ' ').slice(0, 80)) };
    } },
  { eval: async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const items = [...document.querySelectorAll('#modal .item')];
      items[0]?.querySelector('button')?.click();
      await sleep(900);
      const t = [...document.querySelectorAll('#toasts .toast')].map((e) => e.textContent).join(' | ');
      return { chữBáo: t.slice(0, 300), cóGiáMới: /25\.000/.test(t) && /42\.000/.test(t) && /68\.000/.test(t) && /84\.000/.test(t), cònGiáCũ: /40\.000|70\.000|120\.000|150\.000/.test(t) };
    } },
  { shot: 'bang84-so-viec.png' },
];
