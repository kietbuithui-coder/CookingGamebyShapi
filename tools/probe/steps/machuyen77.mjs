// LƯỢT 77 — MÃ CHUYỂN MÁY (chạy với máy chủ chạy thử CÓ phần giữ mã: `vite preview --outDir docs`).
// Kiểm bằng thao tác thật:
//   1) Máy A: Cài đặt › Chuyển ván › “Đẩy ván lên, lấy mã” ⇒ hiện mã 6 ký tự;
//   2) Máy B (ở đây: xoá bản lưu rồi dùng ô “Nhận ván từ máy khác” ở màn hình chính) ⇒ nhập mã ⇒ vào đúng ván;
//   3) Mã sai ⇒ báo “Không thấy mã”, không làm gì hỏng.
// Kèm: nút “Tạo mã dài” phải ra khối chữ GHDP1:… và chép lại được.
import { boot, fresh } from '../lib.mjs';
const TOA = `const tam = (sel) => { const e = document.querySelector(sel); if (!e) return null;
  const r = e.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; };
const goi = (ten) => { const b = [...document.querySelectorAll('[data-a="' + ten + '"]')][0]; if (!b) return null;
  const r = b.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; };`;

export default [
  boot, fresh(10 * 60),
  { eval: () => { const g0 = window.__game; g0.set.portraitOk = true; document.getElementById('rotate')?.classList.add('hide');
      g0.g.cash = 987654; g0.g.day = 12; g0.save(); return { ngay: g0.g.day, tien: g0.g.cash }; } },
  { eval: () => { window.__game.ui.panel('settings'); return window.__game.ui.modalName; } },
  { wait: 600 },
  { eval: () => { const b = [...document.querySelectorAll('[data-a="mvPush"]')][0]; if (b) b.scrollIntoView({ block: 'center' }); return !!b; } },
  { wait: 300 },
  { shot: 'a77-1-khoi-chuyen-may' },
  { tapsEval: new Function(`${TOA}; return [goi('mvPush')].filter(Boolean);`) },
  { wait: 2500 },
  { eval: () => { const t = [...document.querySelectorAll('.mvbox p')].map((p) => p.innerText.trim());
      // Mã 6 ký tự nằm trong thẻ <b> cỡ chữ lớn; câu hạn dùng cũng có <b> nên lọc theo dạng mã.
      const ma = t.map((x) => (x.match(/\b[2-9A-HJ-NP-Z]{6}\b/) || [''])[0]).filter(Boolean)[0] || '';
      return { bao: t.slice(-2), ma }; } },
  { shot: 'a77-2-da-co-ma' },
  // Lấy mã ra khỏi trang để dùng cho bước nhận
  { eval: () => { const t = [...document.querySelectorAll('.mvbox p')].map((p) => p.innerText.trim()).join(' ');
      const m = (t.match(/\b[2-9A-HJ-NP-Z]{6}\b/) || [''])[0]; window.__MA = m; return m; } },
  // Tạo mã dài để chứng minh đường lui không cần máy chủ
  { tapsEval: new Function(`${TOA}; return [goi('mvLong')].filter(Boolean);`) },
  { wait: 1500 },
  { eval: () => { const t = document.querySelector('.mvout textarea'); window.__DAI = t?.value || '';
      return { dau: window.__DAI.slice(0, 24), doDai: window.__DAI.length }; } },
  { shot: 'a77-3-ma-dai' },
  // Máy B: xoá bản lưu ⇒ về màn hình chính trắng ⇒ nhận ván bằng mã
  { eval: () => { window.__game.ui.closePanel(); window.__game.resetSave(); return window.__game.mode; } },
  { wait: 1200 },
  { eval: () => ({ mode: window.__game.mode, coNut: [...document.querySelectorAll('#menu [data-m]')].map((b) => b.dataset.m) }) },
  { shot: 'a77-4-menu-co-nut-nhan' },
  { tapsEval: new Function(`${TOA}; return [tam('#menu [data-m="pull"]')].filter(Boolean);`) },
  { wait: 700 },
  { eval: () => { const i = document.querySelector('#mpull'); if (i) i.value = 'ZZZZZZ'; return !!i; } },
  { tapsEval: new Function(`${TOA}; return [tam('#menu [data-m="pullgo"]')].filter(Boolean);`) },
  { wait: 1500 },
  { eval: () => ({ saiMa: document.querySelector('#mpullmsg')?.innerText, mode: window.__game.mode }) },
  { shot: 'a77-5-ma-sai' },
  { eval: () => { const i = document.querySelector('#mpull'); if (i) i.value = window.__MA; return window.__MA; } },
  { tapsEval: new Function(`${TOA}; return [tam('#menu [data-m="pullgo"]')].filter(Boolean);`) },
  { wait: 2500 },
  { eval: () => ({ mode: window.__game.mode, ngay: window.__game.g.day, tien: window.__game.g.cash }) },
  { shot: 'a77-6-da-nhan-van' },
  // Nhận bằng MÃ DÀI (đường lui khi không có máy chủ): xoá ván rồi dán mã dài vừa tạo.
  { eval: () => { window.__game.resetSave(); return window.__game.mode; } },
  { wait: 1200 },
  { tapsEval: new Function(`${TOA}; return [tam('#menu [data-m="pull"]')].filter(Boolean);`) },
  { wait: 700 },
  { eval: () => { const i = document.querySelector('#mpull'); if (i) i.value = window.__DAI; return (window.__DAI || '').length; } },
  { tapsEval: new Function(`${TOA}; return [tam('#menu [data-m="pullgo"]')].filter(Boolean);`) },
  { wait: 2500 },
  { eval: () => ({ mode: window.__game.mode, ngay: window.__game.g.day, tien: window.__game.g.cash }) },
  { shot: 'a77-7-nhan-bang-ma-dai' },
];
