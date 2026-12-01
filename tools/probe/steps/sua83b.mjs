// LƯỢT 83 (phần 2) — soát trên GAME THẬT hai chỗ vừa sửa:
//   1. VÁN ĐÁNH ĐÚNG GIỜ: 6 giờ sáng (vừa ngủ dậy) thì không được mở ván nào; 19 giờ thì mở được.
//      Cách đo: gọi thẳng vòng kiểm tra của `acts` nhiều lượt rồi đếm số lần `openFight` được gọi —
//      đây đúng là đường đi thật của game, không phải gọi hàm luật bằng tay.
//   2. CÔNG AN ẬP GIỮA VÁN: bật cảnh có hẹn công an ⇒ còi hụ nổi giữa ván, cảnh dừng, và cả HAI bên bị xử
//      (người chơi mất tiền phạt, mức bị để ý hạ, không được đồng tiền rơi nào).
export default [
  { waitFor: () => !!(window.__game && document.querySelector('#menu [data-m=new]')), timeout: 60000 },
  { eval: () => {
      const g0 = window.__game; g0.newGame('anh'); g0.ui.closeDialog(); g0.mode = 'play'; g0.set.auto = false;
      return g0.mode;
    } },
  { eval: async () => { await new Promise((r) => setTimeout(r, 500)); return 1; } },

  // ── 1. ván đánh chỉ mở đúng giờ ─────────────────────────────────────────
  { eval: () => {
      const g0 = window.__game, g = g0.g, acts = g0.acts;
      // `eval` chạy trong trang nên không thấy biến ngoài — dựng thẳng ở đây.
      g.gang = { id: 'hem', respect: 500, tier: 4, since: 0, jobsToday: 0, jobDay: -1, paid: 0, stock: {}, turfDay: -1 };
      g.debts.push({ id: 1, lender: 'shark', principal: 300000, owed: 360000, due: g.day - 1, late: 3, taken: 0, ext: 0 });
      g.st.gangTrouble = undefined;
      g.wanted = 0;
      acts.robDone = true;            // đừng để cảnh “băng đối diện lấy tiền” xen vào phép đo
      if (g.gang) g.gang.trouble = null;
      // Đếm số lần ván đánh thật sự được mở, rồi trả lại hàm cũ.
      let opens = 0;
      const orig = acts.openFight;
      acts.openFight = () => { opens++; };
      // Mỗi lượt: ép giờ, dọn mốc “hôm nay đánh rồi”, cho vòng kiểm tra chạy như 4 giây thật trôi qua.
      const roll = (min, n, wokeAgo) => {
        opens = 0;
        for (let i = 0; i < n; i++) {
          g.min = min; delete g.flags.gangFightDay; delete g.flags.fightLastMin;
          if (wokeAgo === null) delete g.flags.wokeAt; else g.flags.wokeAt = g.day * 1440 + g.min - wokeAgo;
          acts.fightT = 0; acts.update(4);
        }
        return opens;
      };
      const sang = roll(6 * 60 + 10, 400, 0);         // 6:10 vừa ngủ dậy
      const sangMuon = roll(9 * 60, 400, null);       // 9 giờ, đã tỉnh nhưng còn sáng
      const vuaThuc = roll(19 * 60, 400, 20);         // 19 giờ nhưng mới tỉnh 20 phút
      const toi = roll(19 * 60, 400, null);           // 19 giờ, tỉnh cả ngày
      acts.openFight = orig;
      return { sáng_6h10: sang, sáng_9h: sangMuon, tối_mới_tỉnh_20phút: vuaThuc, tối_bình_thường: toi };
    } },

  // ── 2. công an ập vào GIỮA ván ─────────────────────────────────────────
  // Đi ĐÚNG đường của game: `acts.startFightScene` (hàm mà nút “Đánh tới” gọi) tự hỏi `policeBreak`.
  // Tỉ lệ ập vào phụ thuộc mức bị để ý, nên mở lại vài lần cho tới khi gặp ván có công an.
  // (Máy chạy WebGL phần mềm chỉ được vài khung hình/giây nên đồng hồ trong cảnh trôi chậm — phải chờ lâu.)
  { eval: async () => {
      const g0 = window.__game, g = g0.g, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const k = { id: 'up_sot', name: 'Bị úp sọt', line: 'Ba đứa bước ra từ hẻm.', foes: 3, hit: 5, respectWin: 10, repWin: 2, loseHp: 26, settle: 220000, note: 'x' };
      g.min = 21 * 60; delete g.flags.wokeAt;
      // Bỏ băng ra khỏi ván này: hộp thoại “đụng độ băng” / “băng đối diện lấy tiền” gọi `anim.stop()`, sẽ
      // dẹp cảnh đánh giữa chừng và phép đo không còn đo được còi hụ.
      g.gang = null; g0.acts.robDone = true;
      let cop = 0, tries = 0;
      // wanted 40: đủ để công an dễ ập vào (38 %), nhưng dưới ngưỡng 45 nên chưa bị gọi hỏi giấy tờ.
      while (cop <= 0 && tries < 8) {
        tries++;
        g.cash = 300000; g.wanted = 40; g.st.health = 90; g.flags.gangFightDay = 99;
        g0.ui.closePanel(); g0.ui.closeDialog(); g0.mode = 'play';
        await sleep(150);
        if (g0.anim.active) { g0.anim.fightDone = null; g0.anim.endFight('chay'); await sleep(150); }
        g0.acts.startFightScene(k);
        await sleep(150);
        cop = g0.anim.fightCopIn;
      }
      window.__before = { cash: g.cash, wanted: +g.wanted.toFixed(1), hp: +g.st.health.toFixed(1), sốLầnMở: tries };
      return { cảnhĐangChạy: g0.anim.active, hẹnCôngAn: +cop.toFixed(1), sốLầnMở: tries, trước: window.__before };
    } },
  { eval: async () => { await new Promise((r) => setTimeout(r, 5000)); const a = window.__game.anim; return { cònChạy: a.active, đếmNgược: +a.fightCopIn.toFixed(1) }; } },
  { shot: 'sua83b-dang-danh.png' },
  { eval: async () => {
      const g0 = window.__game, g = g0.g, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      // Chờ cảnh kết thúc (tối đa 150 giây thật — máy phần mềm chạy rất chậm).
      for (let i = 0; i < 300 && g0.anim.active; i++) await sleep(500);
      await sleep(600);
      const t = [...document.querySelectorAll('#toasts .toast')].map((e) => e.textContent).join(' | ');
      const mo = { cash: g.cash, wanted: +g.wanted.toFixed(1), hp: +g.st.health.toFixed(1), fees: g.led.fees };
      return { cảnhCònChạy: g0.anim.active, trước: window.__before, sau: mo,
        mấtTiền: window.__before.cash - mo.cash, bớtBịĐểÝ: +(window.__before.wanted - mo.wanted).toFixed(1), chữTrênMànHình: t.slice(0, 260) };
    } },
  { shot: 'sua83b-cong-an-ap-vao.png' },
];
