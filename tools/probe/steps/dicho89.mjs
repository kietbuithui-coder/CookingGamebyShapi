// Lượt 89 — ĐI CHỢ: mở bảng Giao đi chợ, xem dòng cảnh báo mưa/kẹt xe, thêm món vào danh sách tự soạn,
// giao chuyến, rồi tua thời gian cho người làm về và đọc dòng “mặc cả bớt được …”.
// Chạy: cd tools/probe && OUT=/tmp/probe/dicho89 node play.mjs steps/dicho89.mjs
import { boot, fresh } from '../lib.mjs';

export default [boot, fresh(9 * 60),
  { label: '①a đóng lời nhắc xoay ngang' },
  { eval: async () => { const b = document.getElementById('rotok'); if (b) { b.click(); await new Promise((r) => setTimeout(r, 250)); } return true; } },

  { label: '① dựng quán bậc 3 có phụ quầy, cho trời mưa + giờ tan tầm' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    G.cash = 3000000;
    for (const id of ['ganh', 'xeday', 'sap', 'daothot', 'bepgas', 'vi', 'noi', 'chao']) R.buyGear(G, id);
    g0.stall.placeAt(g0.stall.spots().find((s) => s.id === 'cv'));
    G.cash = 3000000;   // mua đồ xong thì ví còn 33 nghìn ⇒ phải nạp lại trước khi đo chuyến đi chợ
    G.help = { name: 'Bé Tí', fem: false, face: 1, hairStyle: 1, shirt: 0xffffff, pants: 0x333333, hair: 0x222222, skin: 0xd8a07a, wage: 80000, since: 0, paid: 0, hired: true };
    G.min = 17 * 60; G.weather.now = 'mua'; G.weather.wet = 0.9;
    const d = R.errandDelay(G);
    return { delay: d, min: G.min, weather: G.weather.now };
  }, wait: 300 },

  { label: '② mở bảng Giao đi chợ: có cảnh báo đường đi + mục tự soạn' },
  { eval: async () => {
    const g0 = window.__game;
    g0.ui.closeDialog();
    await new Promise((r) => setTimeout(r, 300));
    g0.ui.panel('errand');
    await new Promise((r) => setTimeout(r, 350));
    const body = document.querySelector('#modal .body')?.textContent ?? '';
    return { warn: /Đường đi hôm nay/.test(body), custom: /Tự soạn danh sách/.test(body),
      addBtns: document.querySelectorAll('#modal .body [data-a=erAdd]').length,
      sample: body.slice(0, 80) };
  }, wait: 300 },
  { shot: 'dc89-01-bang-di-cho.png' },

  { label: '③ tự soạn: thêm 3 loại, giao chuyến tự soạn' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g;
    // Mỗi cú b Trenh bảng tự vẽ lại ⇒ phải tìm lại nút mới mỗi lần (nút cũ đã rời DOM, bấm vào không ăn).
    const clicked = [];
    for (let k = 0; k < 3; k++) {
      const b = document.querySelectorAll('#modal .body [data-a=erAdd]')[k];
      if (!b) break;
      clicked.push(b.textContent.trim());
      b.click();
      await new Promise((r) => setTimeout(r, 160));
    }
    const body = document.querySelector('#modal .body')?.textContent ?? '';
    const total = /Tự soạn \(3 loại\)/.test(body);
    const cash = G.cash;
    const send = document.querySelector('#modal .foot [data-a=erSendCustom]');
    send?.click();
    await new Promise((r) => setTimeout(r, 400));
    return { added: clicked, total, sent: !!send,
      errands: G.errands.length, lines: G.errands[0]?.lines.length, legs: G.errands[0]?.legs, spent: cash - G.cash };
  }, wait: 400 },

  { label: '④ tua cho người làm về: hàng vào kho, có thể có dòng mặc cả' },
  { eval: async () => {
    const g0 = window.__game, G = g0.g, R = window.__R;
    const e = G.errands[0];
    const store0 = G.stall.store.length;
    const before = G.cash;
    R.errandTick(G, e.legs + 1);
    await new Promise((r) => setTimeout(r, 300));
    const t = document.querySelector('#toast')?.textContent ?? '';
    return { done: G.errands.length === 0, store0, store1: G.stall.store.length,
      back: G.cash - before, toast: t.slice(0, 120) };
  }, wait: 500 },
  { shot: 'dc89-02-ve-toi-noi.png' },
];
