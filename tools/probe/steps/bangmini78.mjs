// LƯỢT 78 — BA MINI-GAME VIỆC LÀM CỦA BĂNG, kiểm bằng chạm thật + ảnh + số đo.
//  1) Sổ việc có ba việc mới; bấm “Làm: Canh kho” mở cảnh chơi thật (camera đổi, nút SOI ĐÈN hiện) — không phải
//     hộp thoại chữ như trước;
//  2) Canh kho: bấm đúng lúc đèn trong vùng vàng thì “bắt được”, bấm lệch thì bị nhắc — điểm đổi ra tiền thưởng;
//  3) Bốc hàng: GIỮ nút cho thanh dâng, NHẢ trong vạch vàng — thanh dâng thật (đo được), nhả sớm thì thùng rơi;
//  4) Chở hàng: chọn sai hướng thì bị nhắc đúng lý do;
//  5) Bỏ ca giữa chừng vẫn bị chốt sổ (có thưởng/phạt), và cảnh kể `cutScene` mở tiếp sau đó;
//  6) Màn dọc 390×844 vẫn chạm được (không nút nào ra ngoài màn hình).
import { boot, fresh } from '../lib.mjs';
const TOA = `const tam = (sel) => { const e = document.querySelector(sel); if (!e) return null;
  const r = e.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; };
const nut = (re) => { const b = [...document.querySelectorAll('#cook .btns button')].find((x) => re.test(x.innerText || ''));
  if (!b) return null; const r = b.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; };
const muc = (re) => { const b = [...document.querySelectorAll('#dlg button')].find((x) => re.test(x.innerText || ''));
  if (!b) return null; const r = b.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; };
const nutChu = () => [...document.querySelectorAll('#cook .btns button')].map((b) => (b.innerText || '').replace(/\s+/g, ' ').trim());`;

const dong = (re) => new Function(`${TOA}; return [nut(${re})].filter(Boolean);`);
/** Chờ đèn vào vùng vàng rồi chạm một lượt — lặp `n` lượt (canh kho có sáu lượt). */
const soLan = (n) => Array.from({ length: n }, () => ([
  { waitFor: () => { const a = window.__game.anim; return a.kind === 'gang_gac' && a.gangPos >= 0.42 && a.gangPos <= 0.55; }, timeout: 8000 },
  { tapsEval: dong(/SOI ĐÈN/) },
  { wait: 280 },
])).flat();
const mMuc = (re) => new Function(`${TOA}; return [muc(${re})].filter(Boolean);`);

export default [
  boot, fresh(12 * 60),
  { eval: () => { const g0 = window.__game; g0.set.portraitOk = true; document.getElementById('rotate')?.classList.add('hide');
      const g = g0.g; g.gang = { id: 'hem', respect: 200, tier: 2, since: 0, jobsToday: 0, jobDay: -1, stock: {}, paid: 0, turfDay: -1 };
      g.cash = 500000; g.st.energy = 100; g.wanted = 0; g.min = 4 * 60 + 30;   // 4h30: bốc hàng đang mở
      g0.player.place(...(function () { const a = g0.world.anchors.v_shark; return [a.x, a.z, a.yaw]; })());
      g0.ui.closeDialog(); g0.ui.closePanel(); g0.save();
      return { tier: g.gang.tier, tien: g.cash }; } },
  { wait: 900 },
  // ── 1. SỔ VIỆC ──
  { eval: () => { window.__gangJobs('hem'); const d = document.querySelector('#dlg');
      return { mo: !d.classList.contains('hide'), dong: [...d.querySelectorAll('button')].map((b) => (b.innerText || '').replace(/\s+/g, ' ').trim())
        .filter((t) => /^Làm:/.test(t)) }; } },
  { wait: 400 }, { shot: 'a78-1-so-viec' },
  // ── 2. CANH KHO ──
  { tapsEval: mMuc(/^Làm: Canh gác/) },
  { wait: 700 },
  { eval: () => ({ canh: window.__game.anim.kind, dangChay: window.__game.anim.active, nut: (function () {
      const n = [...document.querySelectorAll('#cook .btns button')].map((b) => (b.innerText || '').trim()); return n; })(),
      tieuDe: document.querySelector('#cook .title')?.textContent } ) },
  { shot: 'a78-2-canh-kho-mo' },
  // Chờ tới khi đèn vào vùng vàng rồi bấm bằng chạm thật
  { eval: () => { const a = window.__game.anim; const v = a.gangPos;
      return { viTriDen: Math.round(v * 100) / 100, trongVung: v >= 0.46 && v <= 0.72 }; } },
  // Chờ đèn vào giữa vùng vàng rồi mới bấm — chứng minh bấm đúng lúc thì ăn điểm
  { waitFor: () => { const a = window.__game.anim; return a.kind === 'gang_gac' && a.gangPos >= 0.42 && a.gangPos <= 0.55; }, timeout: 8000 },
  { tapsEval: dong(/SOI ĐÈN/) },
  { wait: 300 },
  { eval: () => ({ luot: window.__game.anim.gangRound, dung: window.__game.anim.gangGood,
      chuNoi: [...document.querySelectorAll('.att')].map((e) => (e.innerText || '').trim()).slice(-2) }) },
  // Năm lượt còn lại: mỗi lượt chờ đèn vào vùng rồi chạm thật ⇒ hết ca phải là 6/6 và có thưởng
  ...soLan(5),
  { wait: 900 },
  { eval: () => ({ kind: window.__game.anim.kind, tien: window.__game.g.cash, uyTin: window.__game.g.gang.respect,
      toast: [...document.querySelectorAll('#toasts .toast')].map((t) => (t.innerText || '').replace(/\s+/g, ' ').trim()).slice(-2),
      // Sau khi chơi xong phải mở tiếp cảnh kể (hộp thoại “Chuyến đi”), không ném về menu
      hoThoai: (function () { const d = document.querySelector('#dlg'); return !d.classList.contains('hide') ? (d.querySelector('.who')?.textContent || d.innerText.slice(0, 40)) : null; })() }) },
  { shot: 'a78-3-sau-canh-kho' },
  // ── 3. BỐC HÀNG ──
  { eval: () => { const g0 = window.__game; g0.ui.closeDialog(); g0.g.gang.jobDay = -1; g0.g.st.energy = 100;
      window.__gangJobs('hem'); return true; } },
  { wait: 400 },
  { tapsEval: mMuc(/^Làm: Bốc hàng/) },
  { wait: 700 },
  { eval: () => ({ kind: window.__game.anim.kind, nut: [...document.querySelectorAll('#cook .btns button')].map((b) => (b.innerText || '').trim()) }) },
  { shot: 'a78-4-boc-hang-mo' },
  // GIỮ nút: bấm xuống, đo thanh sau 1 giây, rồi NHẢ
  { eval: () => { const b = [...document.querySelectorAll('#cook .btns button')].find((x) => /BỐC/.test(x.innerText || ''));
      b?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return !!b; } },
  { wait: 900 },
  { eval: () => ({ dangGiu: window.__game.anim.gangHolding, thanh: Math.round(window.__game.anim.gangPos * 100) / 100 }) },
  { shot: 'a78-5-boc-dang-giu' },
  { tapsEval: dong(/BUÔNG THÙNG/) },
  { wait: 300 },
  { eval: () => ({ luot: window.__game.anim.gangRound, dung: window.__game.anim.gangGood, thanh: window.__game.anim.gangPos }) },
  // Bỏ ca giữa chừng ⇒ vẫn phải chốt sổ (có thưởng/phạt), không im lặng bỏ qua
  { eval: () => { const truoc = window.__game.g.cash; const a = window.__game.anim;
      a.gangGood = 7; a.gangRound = 7;              // giả lập đã bốc gọn 7/8
      const b = [...document.querySelectorAll('#cook .btns button')].find((x) => /Bỏ ca/.test(x.innerText || ''));
      b?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      window.__TRUOC = truoc; return { bamDuoc: !!b }; } },
  { wait: 700 },
  { eval: () => ({ dangChay: window.__game.anim.active, chenhTien: window.__game.g.cash - window.__TRUOC,
      toast: [...document.querySelectorAll('#toasts .toast')].map((t) => (t.innerText || '').replace(/\s+/g, ' ').trim()).slice(-2) }) },
  { shot: 'a78-6-boc-bo-ca' },
  // ── 4. CHỞ HÀNG ──
  { eval: () => { const g0 = window.__game; g0.ui.closeDialog(); g0.g.gang.jobDay = -1; window.__gangJobs('hem'); return true; } },
  { wait: 400 },
  { tapsEval: mMuc(/^Làm: Chở hàng/) },
  { wait: 700 },
  { eval: () => { const a = window.__game.anim;
      return { kind: a.kind, chuongNgai: a.gangHazard?.text || null, dapAn: a.gangHazard?.ok || null, nut: (function () {
        return [...document.querySelectorAll('#cook .btns button')].map((b) => (b.innerText || '').trim()); })() }; } },
  { shot: 'a78-7-cho-hang-mo' },
  // Chọn SAI hướng (chắc chắn sai: chọn hướng khác đáp án) rồi xem câu nhắc
  { eval: () => { const a = window.__game.anim, dap = a.gangHazard.ok;
      const sai = dap === 'left' ? 'NÉ PHẢI' : 'NÉ TRÁI';
      const b = [...document.querySelectorAll('#cook .btns button')].find((x) => (x.innerText || '').includes(sai));
      b?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      return { chonSai: sai, dapAn: dap }; } },
  { wait: 400 },
  { eval: () => ({ luot: window.__game.anim.gangRound, dung: window.__game.anim.gangGood,
      chuNoi: [...document.querySelectorAll('#atts .att, .att')].map((e) => (e.innerText || '').trim()).slice(-1) }) },
  { shot: 'a78-8-cho-hang-sai' },
  { tapsEval: dong(/Dừng xe|Hết đường/) },
  { wait: 600 },
  { eval: () => ({ dangChay: window.__game.anim.active, uyTin: window.__game.g.gang.respect }) },
  // ── 5. MÀN DỌC: kiểm nút chạm được ──
  { eval: () => { const g0 = window.__game; g0.ui.closeDialog(); g0.g.gang.jobDay = -1; window.__gangJobs('hem');
      return { rong: innerWidth, cao: innerHeight }; } },
  { wait: 400 },
  { eval: () => { const b = [...document.querySelectorAll('#dlg button')].find((x) => /^Làm: Canh gác/.test(x.innerText || ''));
      b?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return !!b; } },
  { wait: 800 },
  { eval: () => ({ kind: window.__game.anim.kind,
      // Nút nào cũng phải nằm trong khung nhìn (màn dọc 390 px rộng)
      nutNgoai: [...document.querySelectorAll('#cook .btns button')].map((b) => { const r = b.getBoundingClientRect();
        return { t: (b.innerText || '').trim().slice(0, 18), ok: r.left >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 }; }),
      mq: matchMedia('(orientation: portrait)').matches }) },
  { shot: 'a78-9-man-doc' },
  { eval: () => { const a = window.__game.anim; if (a.active) a.stop(); return { daDong: !window.__game.anim.active }; } },
];
