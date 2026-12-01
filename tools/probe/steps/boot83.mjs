// Soát bản web đã đóng gói (docs/) có mở được game sau khi gộp: menu hiện lên, không có lỗi tải.
export default [
  { wait: 4000 },
  { eval: () => ({
      địaChỉ: location.href,
      cóMenu: !!document.querySelector('#menu [data-m=new]'),
      mànLỗiHiện: !(document.getElementById('booterr')?.hidden ?? true),
      lờiLỗi: document.getElementById('bootmsg')?.textContent?.slice(0, 80) || '',
      dấuTựChữa: sessionStorage.getItem('boot-heal'),
      sẵnSàng: !!window.__gameReady,
      khung: !!window.__game,
    }) },
  { wait: 12000 },
  { eval: () => ({
      địaChỉ: location.href,
      cóMenu: !!document.querySelector('#menu [data-m=new]'),
      mànLỗiHiện: !(document.getElementById('booterr')?.hidden ?? true),
      lờiLỗi: document.getElementById('bootmsg')?.textContent?.slice(0, 80) || '',
      dấuTựChữa: sessionStorage.getItem('boot-heal'),
      sẵnSàng: !!window.__gameReady,
    }) },
];
