// LƯỢT 83 — soát ba chỗ vừa sửa trên game thật:
//   1. ĐÈN SẠC: mua đèn cho quầy thì ban đêm phải có nguồn sáng thật (PointLight bật, quầng sáng hiện).
//   2. CÔNG AN: ngủ một giấc 8 tiếng thì mức bị để ý phải nguôi; nộp phạt xong thì không bị gọi lại.
//   3. ĐÁNH NHAU: hộp thoại nói đúng số liệu của cảnh (số đứa, máu, số phát), và đòn của đối thủ nhẹ dần khi
//      hạ bớt người.
const SPOT = { id: 'cv', name: 'Cổng Công Viên', x: 41, z: -37.3, yaw: 0, fee: 20000, minTier: 1 };
export default [
  { waitFor: () => !!(window.__game && document.querySelector('#menu [data-m=new]')), timeout: 60000 },
  { eval: () => { const g0 = window.__game; g0.newGame('anh'); g0.ui.closeDialog(); g0.mode = 'play'; g0.set.auto = false;
      window.__fast = (on) => { g0.city.root.visible = !on; g0.renderer.setPixelRatio(on ? 0.3 : 1); return on; };
      return g0.mode; } },
  { eval: async () => { await new Promise((r) => setTimeout(r, 500)); return 1; } },

  // ── 1. đèn ───────────────────────────────────────────────────────────────
  { eval: async (SPOT) => {
      const g0 = window.__game, g = g0.g, R = window.__R;
      g.cash = 900000; g.stall.tier = 3;
      for (const id of ['ganh', 'bepthan', 'noi', 'chao', 'den']) R.buyGear(g, id);
      for (const [id, n] of [['tra', 12], ['da', 20], ['than', 4]]) window.__give(id, n, 'store');
      const ok = g0.stall.placeAt(SPOT);
      const now = g.day * 1440 + g.min;
      g.stall.ready.push({ rid: 'tra_da', n: 8, q: 0.9, at: now, cost: 1200 });
      g.rec.tra_da.on = true;
      g0.stall.open();
      await new Promise((r) => setTimeout(r, 400));
      const banNgày = { giờ: Math.floor(g.min / 60), đèn: g0.stall.lamps.map((l) => +l.light.intensity.toFixed(2)) };
      // sang 21 giờ rồi đứng trước quầy mà nhìn (đứng sau quầy thì camera quay ra đường, không thấy đèn)
      g.min = 21 * 60;
      const st = g.stall;
      g0.player.place(st.x + Math.sin(st.yaw) * 3, st.z + Math.cos(st.yaw) * 3, st.yaw + Math.PI, -0.06);
      window.__fast(false);
      await new Promise((r) => setTimeout(r, 900));
      const banĐêm = { giờ: Math.floor(g.min / 60), đèn: g0.stall.lamps.map((l) => +l.light.intensity.toFixed(2)), quầng: g0.stall.lamps.map((l) => l.glow.visible) };
      return { đặtQuầy: ok, sốĐèn: g0.stall.lamps.length, banNgày, banĐêm };
    }, args: [SPOT] },
  // Ẩn lớp giao diện + đứng đúng một chỗ để hai ảnh A/B chỉ khác nhau ở cây đèn
  { eval: async () => { const g0 = window.__game, st = g0.g.stall; document.getElementById('ui').style.visibility = 'hidden';
      g0.player.place(st.x + Math.sin(st.yaw) * 2.6, st.z + Math.cos(st.yaw) * 2.6, st.yaw + Math.PI, -0.14);
      g.min = 21 * 60 + 20; await new Promise((r) => setTimeout(r, 900)); return 1; } },
  { shot: 'sua83-den-dem.png' },
  // ảnh đối chứng: bỏ đèn ra thì quầy tối om (đúng cái người chơi kêu)
  { eval: async () => { const g0 = window.__game, g = g0.g; delete g.gear.den; g0.stall.refresh();
      g0.player.place(g.stall.x + Math.sin(g.stall.yaw) * 2.6, g.stall.z + Math.cos(g.stall.yaw) * 2.6, g.stall.yaw + Math.PI, -0.14);
      await new Promise((r) => setTimeout(r, 900)); return g0.stall.lamps.length; } },
  { shot: 'sua83-khong-den.png' },
  { eval: async () => { const g0 = window.__game, g = g0.g; g.gear.den = 100; g0.stall.refresh(); await new Promise((r) => setTimeout(r, 600)); return g0.stall.lamps.length; } },

  // ── 2. công an: ngủ một giấc thì hồ sơ phải nguôi (payFine/letGo đã có bài test đơn vị riêng) ──
  { eval: () => {
      const g0 = window.__game, g = g0.g, R = window.__R;
      g.wanted = 100;
      const act = { moving: false, running: false, sleeping: true, sheltered: true, working: false, load: 0, sleepQ: 0.4 };
      const trước = g.wanted;
      R.advance(g, 480, act);            // ngủ 8 tiếng
      const sauNgủ = g.wanted;
      g.wanted = 60;
      R.advance(g, 120, act);            // thêm 2 tiếng
      return { trước, sauNgủ, sau2GiờNữa: g.wanted };
    } },

  // ── 3. đánh nhau: lời mời + đòn nhẹ dần ──────────────────────────────────
  { eval: () => {
      const g0 = window.__game;
      const k = { id: 'up_sot', name: 'Bị úp sọt', line: 'Ba đứa bước ra.', foes: 3, hit: 5, respectWin: 10, repWin: 2, loseHp: 26, settle: 220000, note: 'x' };
      g0.acts.openFight(k);
      const txt = document.querySelector('#dlg')?.textContent || '';
      const m = txt.match(/Đánh tới[\s\S]{0,180}/);
      g0.ui.closeDialog();
      return { lờiMời: (m ? m[0] : txt).slice(0, 200), cònPhầnTrămGiả: /cơ hội thắng/i.test(txt) };
    } },
  { eval: async () => {
      const g0 = window.__game;
      // Bước trước ngủ qua ngày mới ⇒ bảng tổng kết ngày bật lên (và `UI.panel` dừng mọi cảnh đang chạy),
      // nên phải dọn bảng rồi mới mở ván đánh; mở hụt thì mở lại một lần.
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      g0.ui.closePanel(); g0.ui.closeDialog(); g0.mode = 'play';
      await sleep(350);
      let err = null;
      try { g0.anim.startFight('up_sot', () => {}); } catch (e) { err = String(e && e.message || e); }
      await sleep(300);
      if (!g0.anim.active) { g0.ui.closePanel(); g0.mode = 'play'; await sleep(250); g0.anim.startFight('up_sot', () => {}); await sleep(300); }
      const a = g0.anim;
      const p = g0.player;
      // 3 đứa còn đứng, KHÔNG đỡ (đứng thế đấm): ăn trọn một đòn
      p.actPose = 'punch'; a.fightHp = 100; a.foeAtk = 0.01;
      await new Promise((r) => setTimeout(r, 500));
      const ba = +(100 - a.fightHp).toFixed(1);
      // hạ 2 đứa rồi ăn đòn: phải nhẹ hơn hẳn (một đứa không thể đánh mạnh như ba đứa)
      a.fightRigs[0].down = true; a.fightRigs[1].down = true;
      p.actPose = 'punch'; a.fightHp = 100; a.foeAtk = 0.01;
      await new Promise((r) => setTimeout(r, 500));
      const mot = +(100 - a.fightHp).toFixed(1);
      const out = { lỗi: err, chếĐộ: g0.mode, sốĐứa: a.fightRigs.length, đònKhi3đứa: ba, đònKhi1đứa: mot };
      a.endFight('chay');
      return out;
    } },
  { shot: 'sua83-danh-nhau.png' },
];
