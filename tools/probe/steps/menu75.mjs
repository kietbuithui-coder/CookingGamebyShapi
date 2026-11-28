// LƯỢT 75 — SOI LẠI MENU TRÊN ĐIỆN THOẠI (chạy cả hai chiều: W=390 H=844 và W=844 H=390).
// 1) ngăn kéo ☰: chạm ☰ rồi chạm Túi đồ ⇒ bảng phải MỞ VÀ Ở LẠI;
// 2) bảng đang mở thì bấm lại đúng mục đó phải ĐÓNG;
// 3) hàng bảy nút cũ: không đè lên khối chỉ số / ô mục tiêu ở màn dọc;
// 4) bật/tắt giao diện hai chiều vẫn đúng.
import { boot, fresh } from '../lib.mjs';
const TOẠ = `const tam = (sel) => { const e = document.querySelector(sel); if (!e) return null;
  const r = e.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; };
const hop = (sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect();
  return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; };
const cham = (p) => { const b = document.querySelector('#dgrid [data-p="' + p + '"]'); if (!b) return [];
  const r = b.getBoundingClientRect(); return [[Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]]; };`;

export default [
  boot, fresh(10 * 60),
  { eval: () => { const g0 = window.__game, g = g0.g;
      g.gang = { id: 'hem', respect: 900, tier: 6, since: 0, jobsToday: 0, jobDay: -1, stock: {}, paid: 10, turfDay: -1, crew: 0, threats: 0 };
      g.phone = { id: 'napgap', battery: 80 };
      g0.set.android = true; g0.ui.applyAndroid();
      return { vp: [innerWidth, innerHeight], android: g0.set.android }; } },
  { wait: 400 }, { shot: 'a75-1-android' },
  { tapsEval: new Function(`${TOẠ}; return [tam('#tbburger')].filter(Boolean);`) },
  { wait: 600 },
  { eval: new Function(`${TOẠ}; return { mo: document.querySelector('#drawer').classList.contains('on'),
      soMuc: document.querySelectorAll('#dgrid .dbtn').length, muc: [...document.querySelectorAll('#dgrid .dbtn')].map((b) => b.innerText.trim()) };`) },
  { shot: 'a75-2-ngan-keo' },
  // Chạm Túi đồ — bảng phải Ở LẠI (đây là lỗi người chơi báo)
  { tapsEval: new Function(`${TOẠ}; return cham('bag');`) },
  { wait: 1300 },
  { eval: () => ({ modal: window.__game.ui.modalName, mode: window.__game.mode,
      dau: (document.querySelector('#modal h3, #modal .dh, #modal b')?.innerText || '').trim().slice(0, 40) }) },
  { shot: 'a75-3-tui-do-mo' },
  // Mở lại ngăn kéo → bấm ĐÚNG bảng đang mở (Túi đồ) ⇒ phải đóng
  { eval: () => { window.__game.ui.closePanel(); return 1; } },
  { tapsEval: new Function(`${TOẠ}; return [tam('#tbburger')].filter(Boolean);`) },
  { wait: 500 },
  { tapsEval: new Function(`${TOẠ}; return cham('bag');`) },
  { wait: 1200 },
  { eval: () => ({ modal: window.__game.ui.modalName }) },
  { eval: () => { window.__game.ui.closePanel(); window.__game.ui.closeDrawer(); return 1; } },
  // Hàng bảy nút cũ ở màn dọc: không đè khối chỉ số, không đè ô mục tiêu
  { eval: new Function(`${TOẠ}; const g0 = window.__game; g0.set.android = false; g0.ui.applyAndroid();
      const m = hop('#menub'), st = hop('#stats'), q = hop('#quest');
      const de = (a, b) => !!(a && b && a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]);
      return { vp: [innerWidth, innerHeight], menub: m, stats: st, quest: q, deChiSo: de(m, st), deMucTieu: de(m, q) };`) },
  { shot: 'a75-4-nut-cu' },
  // Bật lại Android cho ảnh cuối
  { eval: () => { window.__game.set.android = true; window.__game.ui.applyAndroid(); return window.__game.ui.root.className; } },
  { wait: 400 }, { shot: 'a75-5-android-lai' },
];
