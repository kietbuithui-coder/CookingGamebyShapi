// ───────── KHU CHỢ ĐÊM GẦM CẦU (lượt 77) ─────────
// Người chơi dặn: *“làm thêm tổng 5 cấu trúc/cửa hàng/kho tương tác được — trộn bán đồ + làm thêm + giải trí,
// ưu tiên buffet (buffet phải đông, rộng, có chỗ học công thức)”*.
//
// Năm chỗ nằm trên dải đất sau gầm cầu vượt (z ≈ 103,4…107,6, dưới sàn bê-tông của cầu nên mưa không tới):
//
//   x ≈ −66   BUFFET BĂNG CHUYỀN 99K   — ăn buffet, góc học công thức, ca phụ bếp (rộng nhất, nhiều bàn ghế)
//   x ≈ −44   QUÁN ỐC CÔ BẢY          — ăn ốc, nhậu, ca bưng ốc
//   x ≈ −22   KHO LẠNH BÌNH MINH       — mua hải sản/đá giá sỉ, bán cá, ca khuân hàng lạnh
//   x ≈   0   SẠP ĐỒ CŨ ANH TƯ        — bán ve chai/đồ cũ, mua đồ cũ hên xui, mặc cả
//   x ≈  22   CLB BIDA HẠNG NHẤT      — chơi bida ăn thua nhỏ, giải trí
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

/** Quầy gỗ cao 1,05 m: mặt quầy + vách trước + hai chân. Neo người bán/khách khai tường minh ở chỗ gọi. */
function counter(b: Builder, x: number, z: number, w: number, col = WOOD) {
  const D = b.detail, L = b.lit;
  L.box(x, 0.12, z, w, 1.0, 0.7, col, WOOD_L, 0.1);
  D.box(x, 1.12, z, w + 0.16, 0.06, 0.86, 0x9a8a72, 0xc9bca4, 0.06, true);
  for (const s of [-1, 1]) D.box(x + s * (w / 2 - 0.12), 0.12, z, 0.1, 0.95, 0.6, 0x6a5a44);
  b.collide(x - w / 2, z - 0.35, x + w / 2, z + 0.35, 1.05);
}

/** Dựng cả năm chỗ. Gọi sau `underpass()` để đè lên nền bê-tông của gầm cầu. */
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

  // ═════════ 2. QUÁN ỐC CÔ BẢY ═════════
  {
    const x = -44, zf = 106.9, w = 9;
    b.tileIn.floor(x - w / 2, zf - 4.0, x + w / 2, zf + 0.4, 0.126, 0xffffff, 1.8);
    counter(b, x, zf, w, 0x7a5c40);
    b.anchor('v_oc', x + w / 2 - 0.9, 0.12, zf + 0.62, Math.PI);             // cô Bảy đứng sau quầy, quay ra đường
    b.anchor('oc_quay', x, 0.9, zf - 1.15, 0);                        // khách đứng trước quầy
    b.anchor('oc_vao', x, 0.12, zf - 3.7, Math.PI);                    // chỗ đứng nhìn vô quán
    // nồi ốc luộc bốc khói, chảo ốc xào, khay ốc hấp
    for (const [dx, col] of [[-2.6, 0x6a4a2a], [0, 0x8a5a2a], [2.6, 0x5a3a1a]] as const) {
      D.cyl(x + dx, 1.18, zf, 0.4, 0.3, 0x55585e, 12, 0.4);
      D.cyl(x + dx, 1.48, zf, 0.36, 0.04, col, 12);
      for (let i = 0; i < 6; i++) D.sph(x + dx + R.range(-0.22, 0.22), 1.53, zf + R.range(-0.18, 0.18), 0.055, 0.04, 0.055, 0x3a2a1a, 6);
    }
    // bàn nhựa đỏ + ghế, khăn giấy, thùng bia
    for (let i = 0; i < 3; i++) {
      table2(b, x - 2.8 + i * 2.8, zf - 2.6, RED);
      // hai ghế nhựa hai bên bàn: khai thành chỗ ngồi để có khách ăn ốc thật
      b.cafeSeat(x - 2.8 + i * 2.8 - 0.62, 0.13, zf - 2.6, 0, i, 'oc');
      b.cafeSeat(x - 2.8 + i * 2.8 + 0.62, 0.13, zf - 2.6, 0, i, 'oc');
    }
    for (let i = 0; i < 2; i++) {
      D.box(x - w / 2 + 0.5 + i * 0.5, 0.12, zf - 1.2, 0.44, 0.5, 0.36, 0x2f6fb5, 0x3f7fc5, 0.05, true);
      for (let k = 0; k < 3; k++) D.cyl(x - w / 2 + 0.35 + i * 0.5 + (k % 2) * 0.18, 0.66, zf - 1.28 + Math.floor(k / 2) * 0.16, 0.05, 0.16, 0x2a6a2a, 6);
    }
    b.signAt(x, 2.5, zf - 0.4, 3.6, 0.62, 'QUÁN ỐC CÔ BẢY', { bg: '#1e6a3c', fg: '#fff7c2', sub: 'Ốc luộc · ốc xào · sò huyết', subFg: '#ffd24d' }, 0, -1, 72);
    // dù che nắng cho khách ngồi ngoài
    for (const dx of [-3.0, 0, 3.0]) { D.cyl(x + dx, 0.12, zf - 2.6, 0.04, 2.3, 0x8a8f96, 5); L.cyl(x + dx, 2.35, zf - 2.6, 1.15, 0.16, GREEN, 10, 0.8); }
    b.world.roofs.push({ x0: x - w / 2, z0: zf - 4.0, x1: x + w / 2, z1: zf + 0.5 });
  }

  // ═════════ 3. KHO LẠNH BÌNH MINH ═════════
  {
    const x = -22, zf = 106.9, w = 10;
    // hai buồng lạnh inox, cửa mở hé, hơi lạnh toả ra
    for (const [dx, h] of [[-3.0, 2.6], [1.2, 2.4]] as const) {
      L.box(x + dx, 0.12, zf + 0.5, 3.4, h, 1.6, 0xdfe6ea, 0xffffff, 0.05);
      L.box(x + dx, 0.12, zf - 0.32, 1.1, h - 0.3, 0.08, 0xb9c6cf, 0xe6eef2, 0.04);
      D.box(x + dx - 1.45, 0.12, zf - 0.36, 0.08, 1.5, 0.06, 0x8a969e);
      b.collide(x + dx - 1.7, zf - 0.4, x + dx + 1.7, zf + 1.3);
    }
    // quầy cân cá + khay đá + thùng xốp
    counter(b, x, zf - 1.4, w, STEEL);
    b.anchor('v_kholanh', x + w / 2 - 0.9, 0.12, zf - 0.78, Math.PI);  // chú Bình đứng sau quầy cân cá
    b.anchor('kholanh_quay', x, 0.9, zf - 2.6, 0);                     // khách đứng trước quầy
    b.anchor('kholanh_vao', x, 0.12, zf - 4.15, Math.PI);               // chỗ đứng nhìn vô kho
    D.box(x - 3.0, 1.12, zf - 1.4, 0.9, 0.14, 0.6, STEEL, 0xd9dee3, 0.03, true);
    D.cyl(x - 3.0, 1.26, zf - 1.5, 0.16, 0.05, 0x55585e, 10);
    for (let i = 0; i < 4; i++) D.sph(x - 3.6 + i * 0.4, 1.24, zf - 1.6, 0.13, 0.06, 0.18, 0xcfd8dc, 8);       // đá vụn
    for (let i = 0; i < 3; i++) {
      D.box(x + 1.6 + i * 0.9, 0.12, zf - 1.2, 0.8, 0.5, 0.6, WHITE, 0xdfe9f7, 0.05, true);
      D.box(x + 1.6 + i * 0.9, 0.62, zf - 1.2, 0.82, 0.05, 0.62, 0xb9c6cf, undefined, 0, true);
    }
    b.signAt(x, 2.85, zf - 0.82, 4.4, 0.7, 'KHO LẠNH BÌNH MINH', { bg: '#0b5ea8', fg: '#ffffff', sub: 'Hải sản tươi · đá cây · nhận bảo quản', subFg: '#bfe3f2' }, 0, -1, 88);
    // ống gió + dàn lạnh trên nóc (nhìn là biết kho lạnh thật)
    D.box(x, 2.95, zf + 0.7, 6.0, 0.3, 0.5, 0x9aa0a6, 0xb9c6cf, 0.05, true);
    D.cyl(x + 2.6, 2.6, zf + 1.1, 0.3, 0.5, 0x8a969e, 10);
    b.world.roofs.push({ x0: x - 5, z0: zf - 2.2, x1: x + 5, z1: zf + 1.0 });
  }

  // ═════════ 4. SẠP ĐỒ CŨ ANH TƯ ═════════
  {
    const x = 0, zf = 106.9, w = 11;
    // bạt xanh căng trên bốn cây sào — sạp chợ đêm đúng điệu
    for (const s of [-1, 1]) for (const dz of [-3.6, -0.3]) L.cyl(x + s * (w / 2 - 0.8), 0.12, zf + dz, 0.06, 2.6, 0x8a8f96, 5);
    L.quad(x - w / 2 + 0.5, 2.6, zf - 3.8, x + w / 2 - 0.5, 2.6, zf - 3.8, x + w / 2 - 0.5, 2.9, zf - 0.1, x - w / 2 + 0.5, 2.9, zf - 0.1, 0x2f6fb5);
    D.quad(x - w / 2 + 0.5, 2.59, zf - 3.8, x + w / 2 - 0.5, 2.59, zf - 3.8, x + w / 2 - 0.5, 2.89, zf - 0.1, x - w / 2 + 0.5, 2.89, zf - 0.1, 0x275f9c);
    // hai dãy bàn bày đồ cũ: tivi, quạt, radio, nồi cơm, xe đạp cũ, chồng sách
    counter(b, x, zf, w, 0x6a7a8a);
    b.anchor('v_chodo', x + w / 2 - 0.9, 0.12, zf + 0.62, Math.PI);          // anh Tư đứng sau sạp
    b.anchor('chodo_quay', x, 0.9, zf - 1.15, 0);                     // khách đứng trước sạp
    b.anchor('chodo_vao', x, 0.12, zf - 3.9, Math.PI);                  // chỗ đứng nhìn vô sạp
    const junkCols = [0x3a3d42, 0xb9b6ae, 0x8a5a3a, 0xdfe6ea, 0xc8402f, 0x6a8a5a];
    for (let i = 0; i < 10; i++) {
      const dx = x - w / 2 + 0.9 + i * ((w - 1.8) / 9), c = junkCols[i % junkCols.length];
      if (i % 3 === 0) { D.box(dx, 1.18, zf, 0.5, 0.34, 0.36, c, 0x55585e, 0.04, true); D.box(dx, 1.34, zf - 0.19, 0.36, 0.16, 0.02, 0x1b1c1f, undefined, 0, true); }
      else if (i % 3 === 1) { D.cyl(dx, 1.18, zf, 0.22, 0.26, c, 8); D.cyl(dx, 1.44, zf, 0.1, 0.12, 0x55585e, 6); }
      else { D.box(dx, 1.18, zf, 0.34, 0.16, 0.5, c, undefined, 0.04, true); for (let k = 0; k < 3; k++) D.box(dx, 1.34 + k * 0.05, zf, 0.32, 0.04, 0.46, R.pick([0xf7f3ea, 0xe9c8c8, 0xc8dce9]), undefined, 0, true); }
    }
    // giá treo đồ + xe đạp cũ dựng bên hông
    for (const s of [-1, 1]) { L.cyl(x + s * (w / 2 - 0.2), 0.12, zf - 2.4, 0.05, 1.9, 0x8a8f96, 5); D.box(x + s * (w / 2 - 0.2), 1.55, zf - 2.4, 0.6, 0.05, 0.05, 0x8a8f96); for (let k = 0; k < 3; k++) D.box(x + s * (w / 2 - 0.4 + k * 0.2), 1.25, zf - 2.4, 0.18, 0.3, 0.02, R.pick([0xdfe6ea, 0xc8dce9, 0xe9c8c8]), undefined, 0, true); }
    b.bike(x - w / 2 + 0.6, zf - 2.9, 0.15, 0x6a7a8a);
    b.signAt(x, 2.45, zf - 0.36, 3.8, 0.6, 'SẠP ĐỒ CŨ ANH TƯ', { bg: '#ffd400', fg: '#c8102e', sub: 'Ve chai · đồ cũ · mua bán tại chỗ', subFg: '#7a0f1e' }, 0, -1, 72);
    b.world.roofs.push({ x0: x - w / 2, z0: zf - 3.9, x1: x + w / 2, z1: zf + 0.5 });
  }

  // ═════════ 5. CLB BIDA HẠNG NHẤT ═════════
  {
    const x = 22, zf = 106.9, w = 10;
    b.tileIn.floor(x - w / 2, zf - 4.4, x + w / 2, zf + 0.4, 0.126, 0xffffff, 1.8);
    // ba bàn bida: khung gỗ, mặt nỉ xanh, lỗ, đèn treo trên mỗi bàn
    for (let i = 0; i < 3; i++) {
      const bx = x - 3.2 + i * 3.2, bz = zf - 2.2;
      for (const s of [-1, 1]) for (const t of [-1, 1]) D.box(bx + s * 0.66, 0.12, bz + t * 1.0, 0.12, 0.78, 0.12, 0x5a3a22);
      L.box(bx, 0.9, bz, 1.5, 0.14, 2.3, 0x5a3a22, 0x7a5c40, 0.06);
      D.box(bx, 1.04, bz, 1.34, 0.03, 2.14, 0x1e7a44, undefined, 0, true);
      for (const s of [-1, 1]) for (const t of [-1, 1]) D.cyl(bx + s * 0.6, 1.05, bz + t * 0.98, 0.08, 0.02, 0x1b1c1f, 6);
      // bi và gậy
      for (let k = 0; k < 5; k++) D.sph(bx + R.range(-0.4, 0.4), 1.08, bz + R.range(-0.6, 0.6), 0.028, 0.028, 0.028, R.pick([0xf5c531, 0xf3f0e8, 0xc8102e, 0x2f8fd5]), 6);
      D.rod(bx, 1.09, bz + 0.7, 0.012, 1.3, 0xc9aa7a, Math.PI / 2, 0.3, 4);
      // đèn thả trần trên bàn
      D.cyl(bx, 2.3, bz, 0.02, 1.6, 0x55585e, 4); L.cyl(bx, 1.78, bz, 0.34, 0.14, 0x2f6a3a, 8, 0.2);
      b.collide(bx - 0.78, bz - 1.18, bx + 0.78, bz + 1.18, 1.04);
    }
    // quầy tính giờ + tủ gậy + ghế chờ
    counter(b, x, zf, w, 0x3a5a3a);
    b.anchor('v_bida', x + w / 2 - 0.9, 0.12, zf + 0.62, Math.PI);           // chú Chín đứng sau quầy tính giờ
    b.anchor('bida_quay', x, 0.9, zf - 1.15, 0);                      // khách đứng trước quầy
    b.anchor('bida_vao', x, 0.12, zf - 4.15, Math.PI);                  // chỗ đứng nhìn vô CLB
    D.box(x + 2.6, 1.18, zf, 1.2, 0.7, 0.3, 0x2f3a2f, 0x1e7a44, 0.03, true);
    for (let i = 0; i < 4; i++) D.rod(x + 2.2 + i * 0.25, 1.55, zf - 0.05, 0.012, 0.9, 0xc9aa7a, 0.06 * i, 0.1, 3);
    b.signAt(x, 2.5, zf - 0.42, 3.6, 0.6, 'CLB BIDA HẠNG NHẤT', { bg: '#111820', fg: '#7fe0a0', sub: 'Bàn giờ · cá độ nhỏ · nước ngọt', subFg: '#ffd24d' }, 0, -1, 72);
    for (const s of [-1, 1]) L.cyl(x + s * (w / 2 - 0.6), 0.12, zf - 0.4, 0.06, 2.4, 0x8a8f96, 5);
    L.quad(x - w / 2 + 0.4, 2.4, zf - 0.5, x + w / 2 - 0.4, 2.4, zf - 0.5, x + w / 2 - 0.4, 2.66, zf - 0.5, x - w / 2 + 0.4, 2.66, zf - 0.5, 0x111820);
    b.world.roofs.push({ x0: x - w / 2, z0: zf - 4.4, x1: x + w / 2, z1: zf + 0.5 });
  }
}
