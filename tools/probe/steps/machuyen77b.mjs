// LƯỢT 77b — BẢN PHÁT TĨNH (giống GitHub Pages): KHÔNG có máy chủ giữ mã.
// URL=http://127.0.0.1:4180/ (python3 -m http.server phục vụ docs/) ⇒ game phải tự nhận ra và chỉ mời dùng MÃ DÀI.
import { boot, fresh } from '../lib.mjs';
const TOA = `const tam = (sel) => { const e = document.querySelector(sel); if (!e) return null;
  const r = e.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; };`;
export default [
  boot, fresh(10 * 60),
  { eval: () => { const g0 = window.__game; g0.set.portraitOk = true; document.getElementById('rotate')?.classList.add('hide');
      g0.g.cash = 432100; g0.g.day = 5; g0.save(); return g0.mode; } },
  { wait: 600 },
  { eval: () => { window.__game.ui.panel('settings'); return window.__game.ui.modalName; } },
  { wait: 900 },
  { eval: () => ({ coNutDay: !!document.querySelector('[data-a="mvPush"]'), coNutDai: !!document.querySelector('[data-a="mvLong"]'),
      loiKhuyen: (document.querySelector('.mvbox p')?.innerText || '').slice(0, 90) }) },
  { shot: 'a77b-1-che-do-ma-dai' },
];
