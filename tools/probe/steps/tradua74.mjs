// LƯỢT 74 — ĐÀN EM ĐI THEO THẬT · BĂNG ĐỐI THỦ TRẢ ĐŨA: kiểm bằng ảnh và bằng số đo.
// 1) bậc 6 dắt 3 đàn em thì phải THẤY ba cái rig sau lưng, đúng khoảng cách, và chúng đi theo khi mình đi;
// 2) chọn mức dắt trong menu đại ca (0/1/2/3) đổi được con số, có bảng “được gì / mất gì”;
// 3) app Sổ băng đọc đúng số đàn em và số lần bên kia chờ trả đũa;
// 4) ba lần “đứng lại” ⇒ ván trả đũa mở ra với bốn đứa, ba nút như cũ.
import { boot, fresh } from '../lib.mjs';
const TOẠ = `const tam = (sel) => { const e = document.querySelector(sel); if (!e) return null;
  const r = e.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; };`;

export default [
  boot, fresh(11 * 60),
  // ── ĐÀN EM ──
  { eval: () => { const g0 = window.__game, g = g0.g;
      g.gang = { id: 'hem', respect: 900, tier: 6, since: 0, jobsToday: 0, jobDay: -1, stock: {}, paid: 10, turfDay: -1, crew: 0, threats: 0 };
      g0.player.place(-52, 12, 0);
      // Dẹp hộp thoại đụng độ băng đối thủ (đứng ngay địa bàn bên kia) để ảnh chỉ còn đàn em.
      g.flags.gangClashDay = g.day; g0.ui.closeDialog(); g0.ui.closePanel(); g0.ui.closeDrawer();
      return { tier: g0.gangRank ? undefined : 6, crew: g.gang.crew }; } },
  // Ảnh đàn em chỉ thấy được ở GÓC NHÌN THỨ BA (góc nhìn 1 thì họ đi sau lưng mình, khuất hẳn).
  { eval: () => { const g0 = window.__game; g0.set.cam3 = true; g0.player.yaw = Math.PI;
      // Camera ở góc nhìn 3 lùi 3 m theo hướng `yaw`; chếch lên một chút cho thấy cả nhóm.
      g0.player.pitch = -0.12; return { cam3: g0.set.cam3 }; } },
  { wait: 900 }, { shot: 'a74-1-chua-dat-dan-em' },
  // Số đàn em = 0 thì phải KHÔNG có rig nào trên phố
  { eval: () => ({ trenPho: window.__game.npcs.crewOnStreet }) },
  // Dắt 3 đứa bằng đúng hàm menu gọi
  { eval: () => { const GS = window.__GS, g = window.__game.g;
      const n = GS.setCrew(g, 3);
      return { dat: n, toiDa: GS.maxCrew(g) }; } },
  { wait: 1500 },
  { eval: () => { const g0 = window.__game, p = g0.player;
      const cs = g0.npcs.crew.map((c) => { const r = c.rig.root; return { x: Math.round(r.position.x * 10) / 10, z: Math.round(r.position.z * 10) / 10,
        d: Math.round(Math.hypot(r.position.x - p.x, r.position.z - p.z) * 100) / 100, vis: r.visible, pose: c.pose }; });
      return { soDuong: g0.npcs.crewOnStreet, nguoiChoi: [Math.round(p.x), Math.round(p.z)], danEm: cs }; } },
  { shot: 'a74-2-ba-dan-em' },
  // Đi bộ 6 m rồi đo lại: đàn em phải bám theo, không đứng lại chỗ cũ
  { eval: () => { const g0 = window.__game, p = g0.player; const before = g0.npcs.crew.map((c) => [c.x, c.z]);
      p.place(p.x, p.z - 6, 0); return { truoc: before.map(([x, z]) => [Math.round(x), Math.round(z)]) }; } },
  { wait: 4000 },
  { eval: () => { const g0 = window.__game, p = g0.player;
      return { xaNhat: Math.round(Math.max(...g0.npcs.crew.map((c) => Math.hypot(c.x - p.x, c.z - p.z))) * 100) / 100,
        nguoiChoi: [Math.round(p.x), Math.round(p.z)], danEm: g0.npcs.crew.map((c) => [Math.round(c.x), Math.round(c.z)]) }; } },
  { shot: 'a74-3-di-theo' },
  // ── MENU ĐẠI CA: chọn từng mức ──
  { eval: () => { const g0 = window.__game; g0.ui.closeDialog(); g0.acts && 0;
      return { mode: g0.mode }; } },
  { eval: () => { const g0 = window.__game;
      window.__gangMenu('hem');
      const d = document.querySelector('#dlg');
      return { mo: !d.classList.contains('hide'), nut: [...d.querySelectorAll('button')].map((b) => b.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).filter((t) => /đàn em/i.test(t)) }; } },
  { wait: 500 }, { shot: 'a74-4-menu-dan-em' },
  // Bấm “Dắt 1 đàn em” bằng chạm thật
  { tapsEval: new Function(`${TOẠ}; const bs = [...document.querySelectorAll('#dlg button')];
      const b = bs.find((x) => (x.innerText || '').includes('Dắt 1 đàn em')); if (!b) return [];
      const r = b.getBoundingClientRect(); return [[Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]];`) },
  { wait: 1500 },
  { eval: () => ({ crew: window.__game.g.gang.crew, trenPho: window.__game.npcs.crewOnStreet }) },
  { shot: 'a74-5-mot-dan-em' },
  // ── APP SỔ BĂNG ──
  { eval: () => { const g0 = window.__game, P = window.__phone, g = window.__game.g, PH_ID = 'napgap';
      g0.ui.closeDialog();
      // Mở app Sổ băng TRƯỚC rồi mới mở bảng điện thoại: `phoneShell` đọc `phoneView()` lúc vẽ.
      g.phone = { id: PH_ID, battery: 1 };   // máy trong túi, nếu không bảng chỉ hiện “Chưa có điện thoại”
      // Mở bảng TRƯỚC (panel() tự đưa máy về màn hình chính), rồi mở app Sổ băng và vẽ lại — đúng thứ tự
      // người chơi bấm: mở máy → chọn app.
      g0.ui.panel('phone');
      const ok = P.phoneKey('open', 'gang');
      g0.ui.reopenPanel('phone');
      const scr = document.querySelector('#phone') ?? document.querySelector('#modal');
      const t = (scr?.innerText || '').replace(/\s+/g, ' ');
      return { modal: g0.ui.modalName, app: P.phoneView().app, ok, chu: t.slice(0, 320) }; } },
  { wait: 700 },
  { eval: () => { const t = (document.querySelector('#phone')?.innerText || document.querySelector('#modal')?.innerText || ''); return { coDong: /Đi theo|Chờ trả đũa|Đã đe/.test(t), dong: (t.match(/Đi theo[^\n]*/) || [])[0] ?? '' }; } },
  { shot: 'a74-6-so-bang' },
  // ── TRẢ ĐŨA ──
  { eval: () => { const g0 = window.__game, g = g0.g; g0.ui.closePanel();
      // Ba lần “đứng lại” (đúng hàm game gọi), rồi ép ván trả đũa mở.
      const GS = window.__GS;
      for (let i = 0; i < 3; i++) { g.flags.gangClashDay = -1; GS.resolveClash(g, 'dung'); }
      g.flags.gangFightDay = -1; g.wanted = 0;
      const k = GS.repaidAt(g) ?? window.__FIGHT_ESCALATE;
      g0.acts.openFight(k);
      const d = document.querySelector('#dlg');
      return { vet: GS.revengePending(g), tieu: (d.querySelector('h3')?.innerText || '').trim(),
        cau: (d.querySelector('p')?.innerText || '').replace(/\s+/g, ' ').slice(0, 200),
        nut: [...d.querySelectorAll('button')].map((b) => b.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean) }; } },
  { wait: 500 }, { shot: 'a74-7-tra-dua' },
  // Vào cảnh đánh thật: bốn đứa? (`foes: 3`) — đúng ba đối thủ, mỗi đứa 60 máu
  { tapsEval: new Function(`${TOẠ}; const bs = [...document.querySelectorAll('#dlg button')];
      const b = bs.find((x) => (x.innerText || '').includes('Đánh tới')); if (!b) return [];
      const r = b.getBoundingClientRect(); return [[Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]];`) },
  { wait: 1200 },
  { eval: () => { const a = window.__game.anim, n = window.__game.npcs;
      return { kind: a.kind, doiThu: a.fightRigs?.length, tongMau: a.fightTotalHp,
        danEmTrenPho: n.crewOnStreet, danEmDung: n.crew.filter((c) => c.pose === 'idle').length,
        nut: [...document.querySelectorAll('#cook .btns button')].map((b) => b.innerText.trim()) }; } },
  { shot: 'a74-8-canh-tra-dua' },
  // Thắng ván trả đũa ⇒ vết vơi đi
  { tapsEval: new Function(`${TOẠ}; const p = tam('#cook .btns button'); return p ? Array.from({ length: 8 }, () => p) : [];`), gap: 700 },
  { wait: 900 },
  { eval: () => { const GS = window.__GS;
      return { vet: GS.revengePending(window.__game.g), toc: (document.querySelector('#toasts')?.innerText || '').slice(-200) }; } },
  { shot: 'a74-9-sau-tra-dua' },
  // ── MỤC MENU ẨN MỚI: bấm thật qua giao diện (mở Cài đặt 8 lần → PIN), chỉ đo mục ① để không phá ván đang chạy.
  { eval: () => { const g0 = window.__game; g0.ui.closeDialog(); g0.ui.closePanel();
      const DS = window.__devSections ? window.__devSections() : null;
      return { coDev: !!DS, soMuc: DS ? DS[0].items.length : 0, nhan: DS ? DS[0].items.map((i) => i.label) : [] }; } },
];
