// LƯỢT 82 — bộ tự chữa khi tệp game không tải được (mô phỏng: bản docs bị xoá mất tệp JS mới nhất).
// Kỳ vọng: trang tự xoá đệm + mở lại MỘT lần (địa chỉ thành ?v=…), lần hai mới hiện màn hình báo lỗi.
export default [
  { wait: 2500 },
  { eval: () => ({ lần1: { địaChỉ: location.search, dấuTựChữa: sessionStorage.getItem('boot-heal'), báoLỗi: !document.getElementById('booterr')?.hidden, lời: document.getElementById('bootmsg')?.textContent?.slice(0, 60) } }) },
  { wait: 18000 },
  { eval: () => ({ lần2: { địaChỉ: location.search, dấuTựChữa: sessionStorage.getItem('boot-heal'), báoLỗi: !document.getElementById('booterr')?.hidden, lời: document.getElementById('bootmsg')?.textContent?.slice(0, 60), nút: [...document.querySelectorAll('#booterr button')].map((b) => b.textContent.trim()) } }) },
  { shot: 'selfheal82.png' },
];
