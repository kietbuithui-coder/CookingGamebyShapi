// Ảnh nhanh cảnh chở hàng (lượt 78) — chỉ để soi góc máy, chạy trước khi chạy cả bài `bangmini78`.
import { boot, fresh } from '../lib.mjs';
export default [
  boot, fresh(12 * 60),
  { eval: () => { const g0 = window.__game; g0.set.portraitOk = true; document.getElementById('rotate')?.classList.add('hide');
      const g = g0.g; g.gang = { id: 'hem', respect: 200, tier: 2, since: 0, jobsToday: 0, jobDay: -1, stock: {}, paid: 0, turfDay: -1 };
      g.cash = 500000; g.st.energy = 100; g.min = 4 * 60 + 30;
      const a = g0.world.anchors.v_shark; g0.player.place(a.x, a.z, a.yaw); g0.ui.closeDialog(); g0.ui.closePanel(); return true; } },
  { wait: 900 },
  { eval: () => { window.__gangJobs('hem'); return true; } },
  { wait: 400 },
  { tapsEval: new Function(`const b = [...document.querySelectorAll('#dlg button')].find((x) => /^Làm: Chở hàng/.test(x.innerText || ''));
      if (!b) return []; const r = b.getBoundingClientRect(); return [[Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]];`) },
  { wait: 1000 },
  { shot: 'g78-1' },
  { eval: () => { const b = [...document.querySelectorAll('#cook .btns button')].find((x) => /NÉ PHẢI/.test(x.innerText || ''));
      b?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return true; } },
  { wait: 600 }, { shot: 'g78-2' },
];
