// Lượt 93 — HAI VIỆC NHỎ, đo trên game thật:
//   ① đua xe đạp dời sang **đúng 3 giờ chiều** (14h30 phải là “chưa tới giờ”, 15h mới mở đăng ký);
//   ② kiểm chuyện “out game có lưu không”: mua đồ nghề xong THOÁT NGAY (chưa kịp tự lưu 2 giây),
//      tải lại trang rồi bấm “Chơi tiếp” — tiền và ngày giờ phải y nguyên.
// Chạy: cd tools/probe && OUT=/tmp/probe/luu93 node play.mjs steps/luu93.mjs
import { boot, fresh } from '../lib.mjs';

// Mọi `eval` chạy TRONG trang, nên hàm chờ phải sống trong trang chứ không phải trong Node.
// `__sleep` + `__chuThoai` được gắn một lần ở bước đầu, các bước sau dùng lại.
const helpers = { eval: () => {
  window.__sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  window.__chuThoai = () => document.querySelector('#dialog')?.textContent ?? document.body.textContent ?? '';
  return true;
} };

export default [boot, fresh(9 * 60), helpers,
  { label: '①a đóng lời nhắc xoay ngang' },
  { eval: async () => { const b = document.getElementById('rotok'); if (b) { b.click(); await window.__sleep(250); } return true; } },

  { label: '① 14h30 chủ nhật: chưa tới giờ đăng ký đua' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g;
    G.day = 0; G.min = 14 * 60 + 30;                 // chủ nhật, 14 giờ 30
    g0.ui.closeDialog(); await window.__sleep(200);
    g0.acts.raceMenu();
    await window.__sleep(350);
    const t = window.__chuThoai();
    return { hour: G.min / 60, chuaToiGio: t.includes('Chưa tới giờ đăng ký'), dangKy: t.includes('Đăng ký đua ba vòng') };
  }, wait: 400 },
  { shot: 'luu93-01-14h30-chua-mo.png' },

  { label: '② 15h00 chủ nhật: mở đăng ký đua ba vòng' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g;
    G.min = 15 * 60;                                 // đúng 3 giờ chiều
    g0.ui.closeDialog(); await window.__sleep(200);
    g0.acts.raceMenu();
    await window.__sleep(350);
    const t = window.__chuThoai();
    return { hour: G.min / 60, dangKy: t.includes('Đăng ký đua ba vòng'), chuaToiGio: t.includes('Chưa tới giờ đăng ký') };
  }, wait: 400 },
  { shot: 'luu93-02-15h-mo-dang-ky.png' },

  { label: '③ mua găng tay rồi THOÁT NGAY (chưa kịp tự lưu 2 giây): bản lưu có kịp?' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g;
    g0.ui.closeDialog(); await window.__sleep(150);
    G.cash = 500000;
    const truoc = G.cash;
    window.__R.buyGear(G, 'ganh');                   // trừ 150.000₫, phát sự kiện 'save'
    const sau = G.cash;
    // Giả lập người chơi đóng tab / tắt trình duyệt: đúng sự kiện mà main.ts nghe.
    window.dispatchEvent(new PageTransitionEvent('pagehide'));
    await window.__sleep(120);
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem('ganhhang.save.v1') || 'null'); } catch { /* bản lưu hỏng */ }
    return { truoc, sau, coBanLuu: !!raw, tienTrongBanLuu: raw?.cash ?? null,
      khop: raw?.cash === sau, ngayTrongBanLuu: raw ? raw.day : null, gioTrongBanLuu: raw ? Math.floor(raw.min / 60) : null };
  }, wait: 500 },

  { label: '④ tải lại trang: màn hình chính phải có “Chơi tiếp — Ngày …, … giờ”' },
  { reload: true },
  { waitFor: () => !!(window.__game && document.querySelector('#menu [data-m=cont]')), timeout: 60000 },
  helpers,                                     // trang mới ⇒ gắn lại hàm chờ trong trang

  { eval: async () => {
    const menu = document.querySelector('#menu');
    const nut = document.querySelector('#menu [data-m=cont]');
    return { coNutChoiTiep: !!nut, chu: (nut?.textContent ?? '').trim(), coGhiNgayGio: /Ngày\s*\d+\s*,\s*\d+\s*giờ/.test(menu?.textContent ?? '') };
  }, wait: 300 },
  { shot: 'luu93-03-man-hinh-chinh.png' },

  { label: '⑤ bấm “Chơi tiếp”: tiền, ngày và giờ phải y như lúc thoát' },
  { eval: async () => {
    document.querySelector('#menu [data-m=cont]')?.click();
    await window.__sleep(900);
    const g0 = window.__game, G = g0.g;
    return { mode: g0.mode, cash: G.cash, day: G.day, hour: Math.floor(G.min / 60), gear: Object.keys(G.gear).length };
  }, wait: 1200 },

  { label: '⑥ “Về menu” (Cài đặt) cũng phải lưu trước khi thoát' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g;
    G.cash = 321000;
    g0.ui.closeDialog(); await window.__sleep(150);
    g0.ui.panel('settings'); await window.__sleep(400);
    const nut = document.querySelector('#modal [data-a=menu]');
    nut?.click();
    await window.__sleep(600);
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem('ganhhang.save.v1') || 'null'); } catch { /* hỏng */ }
    return { bamDuoc: !!nut, modeSauKhiVeMenu: g0.mode, tienTrongBanLuu: raw?.cash ?? null, khop: raw?.cash === 321000 };
  }, wait: 900 },
];
