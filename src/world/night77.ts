// ───────── KHU CHỢ ĐÊM GẦM CẦU (lượt 77) ─────────
// Người chơi dặn: *“làm thêm tổng 5 cấu trúc/cửa hàng/kho tương tác được — trộn bán đồ + làm thêm + giải trí,
// ưu tiên buffet (buffet phải đông, rộng, có chỗ học công thức)”*.
//
// **Lượt 79:** khu này chỉ còn BUFFET BĂNG CHUYỀN 99K (x ≈ −66, mặt tiền rộng 15 m, dưới sàn bê-tông của
// cầu nên mưa không tới). Bốn chỗ còn lại — quán ốc, kho lạnh, sạp đồ cũ, CLB bida — người chơi không hài lòng
// khi thấy chúng xếp thành một dãy ngang dưới gầm cầu, nên đã **dời về bốn căn nhà có sẵn trên mặt tiền phố**
// (`world/street79.ts` + bốn lô chuyển hoá trong `layout.planLots`).
//
// Mỗi chỗ một người bán đứng sau quầy (neo `v_<id>` — `Npcs` tự dựng người đứng ở neo đó) và một neo
// `*_quay` cho khách đứng. Hình khối dùng đúng bộ mảnh có sẵn của dự án (`gfx/mb`, `gfx/props`) nên không
// thêm loại vật liệu lạ nào.
import { Builder } from './build';
import { plasticStool, plasticTable } from '../gfx/props';
import { RNG } from '../core/util';

const STEEL = 0x9aa0a6, STEEL_D = 0x6a7078, WOOD = 0x8a6a4a, WOOD_L = 0xb99a72;
const RED = 0xd9463c, BLUE = 0x2f8fd5, YELLOW = 0xf5c531, GREEN = 0x3fae5a, WHITE = 0xf3f0e8;

/** Một cái bàn nhựa + hai ghế, dùng chung cho mọi quán trong khu. */
function table2(b: Builder, x: number, z: number, col: number) {
  const D = b.detail;
  plasticTable(D, x, 0.12, z, col);
  plasticStool(D, x - 0.62, 0.12, z, RED, 0.4);
  plasticStool(D, x + 0.62, 0.12, z, BLUE, 0.4);
  b.collide(x - 0.4, z - 0.3, x + 0.4, z + 0.3, 0.5);
}

/** Dựng buffet (chỗ duy nhất còn ở gầm cầu từ lượt 79). Gọi sau `underpass()` để đè lên nền bê-tông. */
export function buildNight77(b: Builder) {
  const R = new RNG(2077);
  b.chunk('south', 0, 100).frame({ tx: 0, tz: 0, yaw: 0 });
  const L = b.lit, D = b.detail;

  // ═════════ 1. BUFFET BĂNG CHUYỀN 99K — chỗ rộng nhất, đông nhất ═════════
  {
    const x = -66, zf = 107.0, w = 15;
    // sàn gạch men cho cả quán (đè lên nền bê-tông, nhìn ra là biết trong quán)
    b.tileIn.floor(x - w / 2, zf - 4.7, x + w / 2, zf + 0.4, 0.126, 0xffffff, 2.0);
    // quầy dài phía sau + băng chuyền thức ăn chạy dọc quầy
    L.box(x, 0.12, zf, w, 0.98, 0.9, 0xe9e2d2, 0xffffff, 0.08);
    D.box(x, 1.1, zf, w + 0.2, 0.07, 1.0, 0xb9b0a0, 0xe6dfcb, 0.05, true);
    D.box(x, 1.22, zf - 0.1, w - 1.2, 0.1, 0.5, 0x3a3d42, 0x55585e, 0.04, true);          // băng chuyền
    for (let i = 0; i < 16; i++) {                                                       // đĩa thức ăn trên băng
      const dx = x - w / 2 + 1.0 + i * ((w - 2) / 15);
      D.cyl(dx, 1.32, zf - 0.1, 0.12, 0.03, 0xffffff, 8, 0.12);
      D.cyl(dx, 1.35, zf - 0.1, 0.09, 0.03, R.pick([0xd9463c, 0xe6a13a, 0x8ab84a, 0xc98a5a]), 8);
    }
    // ba nồi lẩu toả khói nghi ngút phía sau quầy
    for (const dx of [-4.6, 0, 4.6]) {
      D.cyl(x + dx, 1.2, zf + 0.05, 0.46, 0.34, 0x2a2c30, 12, 0.46);
      D.cyl(x + dx, 1.54, zf + 0.05, 0.4, 0.06, 0x6a3a1a, 12);
      D.cyl(x + dx, 1.6, zf + 0.05, 0.3, 0.05, 0xc8402f, 10);
    }
    // năm bàn bốn ghế xếp hai dãy — quán đông khách, không phải quán vắng
    // Ghế được khai thành chỗ ngồi có khách thật (`cafeSeat` venue 'buffet') nên đêm nào cũng có người ăn.
    let seatPair = 0;
    for (let i = 0; i < 5; i++) {
      const dx = x - 5.6 + i * 2.8;
      for (const dz of [-1.5, -3.3]) {
        plasticTable(D, dx, 0.12, zf + dz, 0xf3e2c3);
        for (const s of [-0.6, 0.6]) plasticStool(D, dx + s, 0.12, zf + dz + 0.42, i % 2 ? RED : BLUE, 0.42);
        b.cafeSeat(dx - 0.6, 0.13, zf + dz + 0.42, 0, seatPair, 'buffet');
        b.cafeSeat(dx + 0.6, 0.13, zf + dz + 0.42, 0, seatPair, 'buffet');
        seatPair++;
        b.collide(dx - 0.4, zf + dz - 0.35, dx + 0.4, zf + dz + 0.35, 0.5);
        // nồi lẩu nhỏ giữa bàn
        D.cyl(dx, 0.68, zf + dz, 0.16, 0.12, 0x2a2c30, 10); D.cyl(dx, 0.8, zf + dz, 0.14, 0.03, 0xc8402f, 10);
      }
    }
    // bảng hiệu to + băng rôn khai trương
    b.signAt(x, 2.75, zf - 0.48, 5.6, 0.78, 'BUFFET BĂNG CHUYỀN 99K', { bg: '#c8102e', fg: '#fff7c2', sub: 'Lẩu · nướng · hải sản · ăn no thì thôi', subFg: '#ffd24d' }, 0, -1, 96);
    L.box(x, 2.9, zf + 0.1, w, 0.9, 0.12, 0xc8102e, 0xffd24d, 0);
    b.signAt(x, 2.9, zf + 0.04, w - 0.4, 0.62, 'KHAI TRƯƠNG · ĂN THOẢ THÍCH', { bg: '#c8102e', fg: '#fff7c2' }, 0, -1, 72);
    // cột + mái bạt đỏ cho ra dáng nhà hàng, không phải cái chòi
    for (const s of [-1, 1]) for (const dz of [-4.5, -0.6]) L.cyl(x + s * (w / 2 - 1.4), 0.12, zf + dz, 0.07, 3.2, 0x8a5a3a, 6);
    L.quad(x - w / 2 + 1.2, 3.2, zf - 4.6, x + w / 2 - 1.2, 3.2, zf - 4.6, x + w / 2 - 1.2, 3.45, zf - 0.5, x - w / 2 + 1.2, 3.45, zf - 0.5, 0xc8102e);
    D.quad(x - w / 2 + 1.2, 3.19, zf - 4.6, x + w / 2 - 1.2, 3.19, zf - 4.6, x + w / 2 - 1.2, 3.44, zf - 0.5, x - w / 2 + 1.2, 3.44, zf - 0.5, 0xa50d26);
    b.collide(x - w / 2, zf - 0.45, x + w / 2, zf + 0.45, 1.05);
    b.anchor('v_buffet', x + 2.4, 0.12, zf + 0.55, Math.PI);          // anh Hai buffet đứng sau băng chuyền
    b.anchor('buffet_quay', x + 2.4, 0.9, zf - 1.3, 0);               // khách đứng trước quầy
    b.anchor('buffet_vao', x, 0.12, zf - 4.25, Math.PI);               // chỗ đứng nhìn vô quán (đích đi nhanh)
    b.world.roofs.push({ x0: x - w / 2, z0: zf - 4.6, x1: x + w / 2, z1: zf + 0.6 });
    // GÓC HỌC CÔNG THỨC: bàn dài có bếp, bảng công thức, ghế cao — người chơi vô đây học nghề
    const lx = x + w / 2 - 0.1, lz = zf - 2.2;
    L.box(lx - 1.1, 0.12, lz, 2.2, 0.92, 1.5, WOOD, WOOD_L, 0.1);
    D.box(lx - 1.1, 1.06, lz, 2.3, 0.06, 1.6, 0x9a8a72, 0xc9bca4, 0.05, true);
    for (let i = 0; i < 3; i++) { D.cyl(lx - 1.9 + i * 0.8, 1.09, lz + 0.35, 0.16, 0.1, 0x55585e, 10); D.cyl(lx - 1.9 + i * 0.8, 1.19, lz + 0.35, 0.14, 0.02, 0x2a2c30, 10); }
    b.signAt(lx - 1.1, 1.95, zf - 0.5, 2.4, 0.6, 'GÓC HỌC NGHỀ · BẾP MỞ', { bg: '#ffffff', fg: '#0b5ea8', border: '#0b5ea8' }, 0, -1, 64);
    b.collide(lx - 2.2, lz - 0.75, lx, lz + 0.75, 1.0);
    b.anchor('buffet_hoc', lx - 1.1, 0.9, lz - 1.0, 0);
    // kệ gia vị + thùng nước ngọt tự lấy
    D.box(x - w / 2 + 0.8, 0.12, zf - 2.0, 1.0, 1.7, 0.4, 0xdfe6ea, 0xffffff, 0.05, true);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) D.box(x - w / 2 + 0.4 + j * 0.28, 0.5 + i * 0.36, zf - 2.0, 0.2, 0.26, 0.24, R.pick([0xd9463c, 0xf5c531, 0x3fae5a, 0x2f8fd5]), undefined, 0.05);
    b.collide(x - w / 2 + 0.3, zf - 2.2, x - w / 2 + 1.3, zf - 1.8);
    table2(b, x - w / 2 + 1.6, zf - 3.6, 0xf3e2c3);
  }
}
