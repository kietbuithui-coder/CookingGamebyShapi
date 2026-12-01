// LƯỢT 82 — đường bình thường: trang tải được thì menu lên, và dấu “tự chữa” phải được xoá
// để lần cập nhật sau còn tự chữa được (nếu không, mỗi máy chỉ tự chữa được đúng một lần trong đời).
export default [
  { waitFor: () => !!(window.__game && document.querySelector('#menu [data-m=new]')), timeout: 60000 },
  { eval: () => ({ menu: !!document.querySelector('#menu [data-m=new]'), dấuTựChữa: sessionStorage.getItem('boot-heal'), lỗiẨn: !!document.getElementById('booterr')?.hidden }) },
];
