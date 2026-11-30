// LƯỢT 80 — soát lần cuối (sửa 10–13) trên game thật chạy trong Chromium không giao diện:
//   1. Menu ẩn mở được bằng 8 lần bấm vào CẢ thanh tiêu đề "Cài đặt" (bánh răng cũng tính) + PIN 777123.
//   2. Bảng "Mã lưu": tự sinh mã GHDP1…, mã ngắn (ván mới), bấm "Nạp mã" thì quay lại ván.
//   3. Cài đặt in mốc lưu; HUD có chip "Đã lưu".
//   4. Ván bida mở được: khung canvas 2D có thật, kích thước > 0, không ném lỗi.
//   5. Mini-game buffet mở được: khung có nút GẮP ĐĨA và thanh lực.
import { boot, fresh } from '../lib.mjs';

// Lưu ý: hàm `eval` được đưa vào TRANG, không thấy biến ngoài ⇒ mỗi hàm tự khai báo `pause`.

export default [boot, fresh(10 * 60),
  // ── 1. menu ẩn ────────────────────────────────────────────────────────────────
  { eval: async () => { const pause = (ms) => new Promise((r) => setTimeout(r, ms));
      const g0 = window.__game;
      g0.ui.panel('settings');
      await pause(350);
      const title = document.getElementById('dev-unlock');
      const titleTag = title ? title.tagName : null;
      // bấm vào BÁNH RĂNG (phần tử svg nằm trong tiêu đề) — trước đây bấm vào đây KHÔNG được tính
      const gear = title?.querySelector('svg') || title;
      for (let i = 0; i < 8; i++) { gear?.dispatchEvent(new MouseEvent('click', { bubbles: true })); await pause(60); }
      await pause(350);
      const pad = [...document.querySelectorAll('#modal [data-pin]')].map((b) => b.dataset.pin);
      for (const k of ['7', '7', '7', '1', '2', '3']) {
        document.querySelector(`#modal [data-pin="${k}"]`)?.click();
        await pause(50);
      }
      await pause(400);
      const txt = document.querySelector('#modal')?.textContent || '';
      return { titleTag, cóBànPhím: pad.length, mởMenuẨn: /Menu ẩn/.test(txt), mụcMenu: [...document.querySelectorAll('#modal .item b')].length };
    } },
  { shot: 'final80-menu-an.png' },
  // ── 2 + 3. mã lưu ────────────────────────────────────────────────────────────
  { eval: async () => { const pause = (ms) => new Promise((r) => setTimeout(r, ms));
      const g0 = window.__game;
      document.querySelector('#modal [data-a="devBack"]')?.click();   // về Cài đặt
      await pause(350);
      const saveLine = document.querySelector('#saveinfo-v')?.textContent || '';
      document.querySelector('#modal [data-a="scOpen"]')?.click();
      await pause(1800);
      const box = document.querySelector('#sc-text');
      const code = (box?.value || '').trim();
      const msg = document.querySelector('#modal .muted:last-of-type')?.textContent || '';
      return { mốcLưu: saveLine, mãDài: code.length, đúngTiềnTố: code.startsWith('GHDP1'), cóNút: !!document.querySelector('#modal [data-a="scPaste"]'), msg: msg.slice(0, 80) };
    } },
  { shot: 'final80-ma-luu.png' },
  // 3b. Bấm “Lưu ngay”: chip “Đã lưu” phải hiện và mốc lưu phải đổi ngay trong Cài đặt
  { eval: async () => { const pause = (ms) => new Promise((r) => setTimeout(r, ms));
      const g0 = window.__game;
      document.querySelector('#modal [data-a="scBack"]')?.click();
      await pause(400);
      document.querySelector('#modal [data-a="devBack"]')?.click();   // menu ẩn còn mở (đã mở một lần trong phiên)
      await pause(400);
      const before = document.querySelector('#saveinfo-v')?.textContent || '';
      document.querySelector('#modal [data-a="save"]')?.click();
      await pause(400);
      const after = document.querySelector('#saveinfo-v')?.textContent || '';
      const chip = document.querySelector('#saved');
      return { trước: before.slice(0, 40), sau: after.slice(0, 60), chipHiện: !!chip && !chip.classList.contains('hide'), chipChữ: chip?.textContent || '' };
    } },
  { eval: async () => { const pause = (ms) => new Promise((r) => setTimeout(r, ms));
      const g0 = window.__game;
      const before = { day: g0.g.day, cash: g0.g.cash };
      document.querySelector('#modal [data-a="scPaste"]')?.click();
      await pause(2500);
      return { trước: before, sau: { day: g0.g.day, cash: g0.g.cash }, chếĐộ: g0.mode, cònBảng: !!document.querySelector('#modal [data-a="scPaste"]') };
    } },
  // ── 4. ván bida: khung vẽ 2D có thật ─────────────────────────────────────────
  { eval: async () => { const pause = (ms) => new Promise((r) => setTimeout(r, ms));
      const g0 = window.__game;
      const a = g0.world.anchors.bida_ban;
      let err = null;
      try { g0.anim.startBida(a.x, a.z, null, () => {}); } catch (e) { err = String(e && e.message || e); }
      await pause(900);
      const cv = document.querySelector('.bida-canvas');
      const r = cv ? cv.getBoundingClientRect() : null;
      const btns = [...document.querySelectorAll('#cook .btns button')].map((b) => b.textContent.trim());
      const out = { lỗi: err, cóKhung: !!cv, rộng: r ? Math.round(r.width) : 0, cao: r ? Math.round(r.height) : 0, nút: btns.slice(0, 4) };
      return out;
    } },
  { shot: 'final80-bida.png' },
  { eval: async () => { const pause = (ms) => new Promise((r) => setTimeout(r, ms)); window.__game.anim.stop(); await new Promise((r) => setTimeout(r, 300)); return { đãĐóng: !document.querySelector('.bida-canvas') }; } },
  // ── 5. buffet: nút GẮP ĐĨA ───────────────────────────────────────────────────
  { eval: async () => { const pause = (ms) => new Promise((r) => setTimeout(r, ms));
      const g0 = window.__game;
      let err = null;
      try { g0.anim.startBuffetEat(null, () => {}); } catch (e) { err = String(e && e.message || e); }
      await pause(900);
      const btns = [...document.querySelectorAll('#cook .btns button')].map((b) => b.textContent.trim());
      const hint = document.querySelector('#cook .hint')?.textContent || '';
      const out = { lỗi: err, nút: btns, cóGắpĐĩa: btns.some((t) => /GẮP ĐĨA/.test(t)), lượt: /\/\d+/.exec(btns[0] || '')?.[0] ?? null, hint: hint.slice(0, 60) };
      g0.anim.stop();
      return out;
    } },
  { shot: 'final80-buffet.png' },
  // ── 6. lỗi console trong suốt phiên ─────────────────────────────────────────
  { eval: () => ({ lỗiTrang: (window.__errs || []).slice(0, 5), mode: window.__game.mode, ngày: window.__game.g.day }) },
];
