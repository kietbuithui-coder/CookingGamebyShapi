// LƯỢT 76 — DẢI THANH TRÊN CÙNG ĐÃ BỎ, BẢY NÚT NỔI TRỞ LẠI.
// Người chơi: “mình không muốn cái thanh ở trên, trả lại như cũ”. Kịch bản kiểm:
//   1) #topbar và #drawer KHÔNG còn trong DOM, #menub hiện và bảy nút nằm trong vùng bấm được;
//   2) chạm thật từng nút: Túi đồ ⇒ bảng mở và Ở LẠI; chạm Sổ tay ⇒ ĐỔI sang bảng Sổ tay (hàng nút thành thanh
//      tab, đừng lặng thinh); chạm lại đúng nút đang mở ⇒ đóng;
//   3) ảnh chụp màn hình để mắt người xem lại (màn dọc và màn ngang).
import { boot, fresh } from '../lib.mjs';
const TOA = `const tam = (sel) => { const e = document.querySelector(sel); if (!e) return null;
  const r = e.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; };
const hop = (sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect();
  return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; };`;

export default [
  boot, fresh(10 * 60),
  { eval: () => { const g0 = window.__game; if (!g0.g.phone) g0.g.phone = { id: 'napgap', battery: 80 };
      // Ảnh chụp màn dọc: tắt lớp “hãy xoay ngang” cho khỏi tối màn (người chơi đã bấm “Cứ chơi dọc” từ lâu).
      g0.set.portraitOk = true; document.getElementById('rotate')?.classList.remove('want'); return g0.mode; } },
  { wait: 500 },
  { eval: new Function(`${TOA}; return { vp: [innerWidth, innerHeight],
      topbar: !!document.getElementById('topbar'), drawer: !!document.getElementById('drawer'),
      menub: hop('#menub'), soNut: document.querySelectorAll('#menub [data-p]').length,
      nut: [...document.querySelectorAll('#menub [data-p]')].map((b) => b.dataset.p),
      coBao: document.querySelectorAll('#menub .ib').length };`) },
  { shot: 'a76-1-bay-nut' },
  { tapsEval: new Function(`${TOA}; return [tam('#menub [data-p="bag"]')].filter(Boolean);`) },
  { wait: 900 },
  { eval: () => ({ modal: window.__game.ui.modalName, mode: window.__game.mode }) },
  { shot: 'a76-2-tui-do' },
  { eval: () => { window.__game.ui.closePanel(); return 1; } },
  { wait: 300 },
  { tapsEval: new Function(`${TOA}; return [tam('#menub [data-p="book"]')].filter(Boolean);`) },
  { wait: 900 },
  { eval: () => ({ modal: window.__game.ui.modalName }) },
  // đang mở Sổ tay: chạm Túi đồ ⇒ ĐỔI sang Túi đồ
  { tapsEval: new Function(`${TOA}; return [tam('#menub [data-p="bag"]')].filter(Boolean);`) },
  { wait: 800 },
  { eval: () => ({ modalDoiBang: window.__game.ui.modalName }) },
  // chạm lại đúng nút đang mở ⇒ đóng
  { tapsEval: new Function(`${TOA}; return [tam('#menub [data-p="bag"]')].filter(Boolean);`) },
  { wait: 800 },
  { eval: () => ({ modalSauKhiBamLai: window.__game.ui.modalName, mode: window.__game.mode }) },
  { wait: 300 },
  { shot: 'a76-3-sau-khi-bam-lai' },
];
