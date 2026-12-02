// Soát menu ẩn sau lượt 87: ba nhóm còn nguyên, nhóm “Vừa thay đổi” có mục sửa lỗi chớp tắt.
export default [
  { waitFor: () => !!(window.__game && document.querySelector('#menu [data-m=new]')), timeout: 60000 },
  { eval: () => { const g0 = window.__game; g0.newGame('anh'); g0.ui.closeDialog(); g0.mode = 'play'; return 1; } },
  { eval: async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const g0 = window.__game;
      g0.ui.panel('settings'); await sleep(400);
      for (let i = 0; i < 8; i++) { document.getElementById('dev-unlock')?.click(); await sleep(60); }
      await sleep(300);
      for (const k of '777123') { document.querySelector(`#modal [data-pin="${k}"]`)?.click(); await sleep(60); }
      await sleep(500);
      const heads = [...document.querySelectorAll('#modal h3, #modal h4, #modal .grouph, #modal b')].map((e) => e.textContent.trim()).filter((t) => /Vừa thay đổi|Địa điểm|Dựng quán/.test(t));
      const items = [...document.querySelectorAll('#modal .item')].map((e) => (e.textContent || '').replace(/\s+/g, ' ').trim());
      const vua = items.filter((t) => /^①|Hết cảnh|món lãi mỏng|lãi mỏng|Soát lại/.test(t));
      const dx = [...document.querySelectorAll('#modal .item')].filter((e) => /Dựng|dựng hộ/.test(e.textContent || '')).map((e) => (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 70));
      return { tiêuĐề: heads, tổngMục: items.length, nhómMới: vua.slice(0, 4), dựngQuán: dx.slice(0, 4) };
    } },
  { eval: async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const items = [...document.querySelectorAll('#modal .item')];
      const it = items.find((e) => /Hết cảnh game tự tắt/.test(e.textContent || ''));
      it?.querySelector('button')?.click();
      await sleep(700);
      const t = [...document.querySelectorAll('#toasts .toast, .toast')].map((e) => (e.textContent || '').replace(/\s+/g, ' ').trim()).slice(-2);
      return { bấmĐược: !!it, toast: t };
    } },
  { shot: 'menu87.png' },
];
