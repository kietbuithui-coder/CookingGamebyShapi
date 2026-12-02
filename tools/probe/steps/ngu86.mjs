// Ngủ sau khi dựng nhà hàng: có tỉnh dậy được không (chế độ chơi + tốc độ giờ trở lại bình thường)?
export default [
  { waitFor: () => !!(window.__game && document.querySelector('#menu [data-m=new]')), timeout: 60000 },
  { eval: () => { const g0 = window.__game; g0.newGame('anh'); g0.ui.closeDialog(); g0.mode = 'play'; return 1; } },
  { eval: () => { const g0 = window.__game; return { nhà: g0.g.housing, mode: g0.mode, speed: g0.speed, phút: Math.round(g0.g.min) }; } },
  { eval: () => { const g0 = window.__game; g0.g.st.energy = 20; g0.acts.sleep(g0.g.housing, 8); return { mode: g0.mode, speed: g0.speed }; } },
  { wait: 4000 },
  { eval: () => { const g0 = window.__game; return { giữaGiấc: { mode: g0.mode, speed: g0.speed, phút: Math.round(g0.g.min), sức: Math.round(g0.g.st.energy) } }; } },
  { wait: 9000 },
  { eval: () => { const g0 = window.__game; const f = document.querySelector('#fade');
      return { sauGiấc: { mode: g0.mode, speed: g0.speed, phút: Math.round(g0.g.min), ngày: g0.g.day, sức: Math.round(g0.g.st.energy),
        fadeOn: f?.classList.contains('on'), ngủLớp: document.body.classList.contains('sleeping') } }; } },
  { wait: 3000 },
  { eval: () => { const g0 = window.__game; return { sauNữa: { mode: g0.mode, speed: g0.speed, phút: Math.round(g0.g.min), ngày: g0.g.day } }; } },
  { shot: 'ngu86-sau-giac.png' },
];
