// ───────── BỐN QUÁN MỚI TRÊN MẶT TIỀN PHỐ (lượt 79) ─────────
//
// Người chơi chê bốn chỗ ốc / kho lạnh / đồ cũ / bida ở lượt 77: dựng thành một dãy hàng ngang dưới gầm cầu,
// nhìn như “cái chợ tạm” chứ không phải cửa hàng. Họ dặn: *“mình muốn thay những toà hoặc cấu trúc cũ có sẵn
// trên phố, xoá chúng đi và thay thế bằng 4 cái mới”* — chỉ giữ buffet ở gầm cầu.
//
// Cách làm: **chuyển hoá bốn lô nhà có sẵn** trong `layout.planLots()` (đúng thủ thuật của quán nước mía lượt 69:
// không thêm lô, chỉ đổi `kind` của lô đã có, nên chuỗi RNG của `planLots()` không lệch) rồi dựng quán trong
// khung lô đó. Toạ độ ở đây là **toạ độ lô**: x = 0…w (mép trái → mép phải), z = 0…d (mặt tiền → vách sau),
// đúng như `buildMiaShop` trong `world/mia.ts`.
//
// Mỗi quán: vỏ nhà + cửa cuốn + biển + mái hiên, quầy sát mặt tiền (khách đứng ở z ≈ 0,9), người bán đứng sau
// quầy (neo `v_<id>`), và một neo `*_vao` **ngoài hè** để mục “đi nhanh” trong menu ẩn thả người chơi xuống
// chỗ trống chứ không thả vào giữa đống bàn ghế.
import { Builder } from './build';
import { plasticStool, plasticTable } from '../gfx/props';
import { RNG } from '../core/util';

const STEEL = 0x9aa0a6, WOOD = 0x6a4a34, WOOD_L = 0xb99a72;
const RED = 0xd9463c, BLUE = 0x2f8fd5, GREEN = 0x1e7a44, WHITE = 0xf3f0e8;

/** Vỏ nhà dùng chung: thềm, hai vách bên, vách sau, mái, sàn gạch, tường sau chặn đường đi. */
function shell(b: Builder, w: number, d: number, col: number) {
  const L = b.lit;
  L.box(w / 2, 0, 0.1, w, 0.24, 0.2, 0xd9d2c0, 0xc9c2b2, 0.06);
  for (const sx of [0.15, w - 0.15]) L.box(sx, 0, (d + 0.2) / 2, 0.3, 3.4, d, col, 0xcfc6b0, 0.1);
  L.box(w / 2, 0, d - 0.15, w, 3.4, 0.3, col, 0xcfc6b0, 0.1);
  L.box(w / 2, 3.34, d / 2, w, 0.22, d, 0xbfb6a6, 0xa9a093, 0.1);
  b.ground.tile.floor(0.3, 0.3, w - 0.3, d - 0.3, 0.126, 0xffffff, 2.4);
  b.collide(0, d - 0.3, w, d);
}

/** Quầy gỗ/inox sát mặt tiền: mặt quầy + vách trước + hai chân. Neo khai tường minh ở chỗ gọi. */
function counter(b: Builder, x: number, z: number, w: number, col = WOOD) {
  const D = b.detail, L = b.lit;
  L.box(x, 0.12, z, w, 1.0, 0.7, col, WOOD_L, 0.1);
  D.box(x, 1.12, z, w + 0.16, 0.06, 0.86, 0x9a8a72, 0xc9bca4, 0.06, true);
  for (const s of [-1, 1]) D.box(x + s * (w / 2 - 0.12), 0.12, z, 0.1, 0.95, 0.6, 0x6a5a44);
  b.collide(x - w / 2, z - 0.35, x + w / 2, z + 0.35, 1.05);
}

/** Mặt tiền chung: biển hiệu + mái hiên + cửa cuốn + neo ngoài hè. */
function front(b: Builder, id: string, w: number, name: string, sub: string, bg: string, fg: string, awn: number) {
  b.signAt(w / 2, 2.62, -0.02, Math.min(w - 0.5, 5.4), 0.72, name, { bg, fg, sub, subFg: '#ffffff' }, 0, -1, 96);
  b.awning(0.25, w - 0.25, 2.42, 1.15, awn, 0xf7f3e6);
  b.shutter(id, 0.4, w - 0.4, 0.1, 2.6);
}

/**
 * QUÁN ỐC CÔ BẢY — thay căn nhà cũ ở Xóm Lao Động (mặt tiền nam, cạnh đường ra gầm cầu).
 * Bố cục: quầy nồi ốc sát mặt tiền, hai dãy bàn nhựa đỏ phía trong, thùng bia bên hông.
 */
export function buildOcShop(b: Builder, w: number, d: number) {
  const R = new RNG(7901), D = b.detail, L = b.lit;
  shell(b, w, d, 0xe6e0cf);
  front(b, 'oc', w, 'QUÁN ỐC CÔ BẢY', 'Ốc luộc · ốc xào · sò huyết · bia lạnh', '#1e6a3c', '#fff7c2', GREEN);
  // quầy + ba nồi ốc bốc khói
  // quầy KHÔNG kê hết bề ngang: chừa lối đi bên phải để khách vô tới mấy bàn nhựa phía trong.
  const qc = w / 2 - 0.6;
  counter(b, qc, 1.3, w - 2.4, 0x7a5c40);
  for (const [dx, col] of [[-1.0, 0x6a4a2a], [0, 0x8a5a2a], [1.0, 0x5a3a1a]] as const) {
    D.cyl(qc + dx, 1.18, 1.3, 0.34, 0.28, 0x55585e, 12, 0.34);
    D.cyl(qc + dx, 1.46, 1.3, 0.3, 0.04, col, 12);
    for (let i = 0; i < 5; i++) D.sph(qc + dx + R.range(-0.18, 0.18), 1.5, 1.3 + R.range(-0.16, 0.16), 0.05, 0.04, 0.05, 0x3a2a1a, 6);
  }
  // thùng bia + chai bên hông quầy
  for (let i = 0; i < 2; i++) {
    D.box(0.62 + i * 0.5, 0.12, 2.15, 0.44, 0.5, 0.36, 0x2f6fb5, 0x3f7fc5, 0.05, true);
    for (let k = 0; k < 3; k++) D.cyl(0.5 + i * 0.5 + (k % 2) * 0.18, 0.66, 2.1 + Math.floor(k / 2) * 0.16, 0.05, 0.16, 0x2a6a2a, 6);
  }
  // hai dãy bàn nhựa, mỗi bàn hai ghế — khai thành chỗ ngồi để có khách ăn ốc thật
  let pair = 0;
  for (const z of [4.3, 6.6, 8.5]) for (const x of [1.55, w - 1.55]) {
    plasticTable(D, x, 0.13, z, RED);
    plasticStool(D, x - 0.62, 0.13, z, BLUE, 0.4);
    plasticStool(D, x + 0.62, 0.13, z, BLUE, 0.4);
    b.collide(x - 0.42, z - 0.32, x + 0.42, z + 0.32, 0.6);
    b.cafeSeat(x - 0.62, 0.13, z, Math.PI / 2, 40 + pair, 'oc');
    b.cafeSeat(x + 0.62, 0.13, z, -Math.PI / 2, 40 + pair, 'oc');
    D.cyl(x - 0.14, 0.71, z + 0.08, 0.042, 0.13, 0xd0ecf7, 8, 0.045);
    pair++;
  }
  // dù che + đèn
  for (const x of [1.55, w - 1.55]) for (const z of [4.3, 6.6]) {
    D.cyl(x, 0.13, z, 0.04, 2.3, 0x8a8f96, 5);
    L.cyl(x, 2.35, z, 0.95, 0.14, GREEN, 10, 0.7);
  }
  D.cyl(w / 2, 3.1, 3.0, 0.28, 0.06, 0xfff2cf, 12, 0.28, false);
  b.world.lamps.push([b.W(w / 2, 3.0)[0], 3.0, b.W(w / 2, 3.0)[1]]);
  b.anchor('oc_vao', w / 2, 0.12, -1.8, Math.PI);   // đứng ngoài hè nhìn vô quán
  b.anchor('v_oc', qc, 0.13, 1.95, Math.PI);          // cô Bảy đứng sau quầy, quay ra đường
  b.anchor('oc_quay', qc, 0.9, 0.88, 0);              // khách đứng trước quầy
}

/**
 * KHO LẠNH BÌNH MINH — thay toà kho cũ ở khu kho bãi (mặt tiền nam, lô rộng nhất trong bốn lô).
 * Bố cục: quầy cân cá sát mặt tiền, hai buồng lạnh inox phía sau, thùng xốp + đá cây bên hông.
 */
export function buildColdShop(b: Builder, w: number, d: number) {
  const D = b.detail, L = b.lit;
  shell(b, w, d, 0xd9e2e6);
  front(b, 'kholanh', w, 'KHO LẠNH BÌNH MINH', 'Hải sản tươi · đá cây · nhận bảo quản', '#0b5ea8', '#ffffff', BLUE);
  // quầy cân cá
  const qc = w / 2 - 1.5;
  counter(b, qc, 1.3, w - 3.2, STEEL);
  D.box(qc - 1.9, 1.14, 1.3, 0.9, 0.14, 0.6, STEEL, 0xd9dee3, 0.03, true);
  D.cyl(qc - 1.9, 1.28, 1.2, 0.16, 0.05, 0x55585e, 10);
  for (let i = 0; i < 4; i++) D.sph(qc - 2.5 + i * 0.4, 1.26, 1.12, 0.13, 0.06, 0.18, 0xcfd8dc, 8);      // đá vụn
  // khay cá trên quầy
  for (let i = 0; i < 3; i++) D.box(qc - 0.4 + i * 0.75, 1.16, 1.28, 0.66, 0.1, 0.5, 0xcfd8dc, 0xffffff, 0.03, true);
  // hai buồng lạnh inox, cửa mở hé
  for (const [dx, h] of [[-2.4, 2.6], [1.4, 2.4]] as const) {
    L.box(w / 2 + dx, 0.12, d - 2.4, 3.2, h, 3.4, 0xdfe6ea, 0xffffff, 0.05);
    D.box(w / 2 + dx, 1.05, d - 4.12, 1.0, h - 1.4, 0.08, 0xb9c6cf, 0xe6eef2, 0.04);
    D.box(w / 2 + dx - 1.3, 0.12, d - 4.08, 0.08, 1.5, 0.06, 0x8a969e);
    b.collide(w / 2 + dx - 1.6, d - 4.1, w / 2 + dx + 1.6, d - 0.7);
  }
  // thùng xốp + đá cây dọc lối đi
  for (let i = 0; i < 3; i++) {
    D.box(0.85, 0.12, 3.3 + i * 0.95, 0.8, 0.5, 0.7, WHITE, 0xdfe9f7, 0.05, true);
    D.box(0.85, 0.62, 3.3 + i * 0.95, 0.82, 0.05, 0.72, 0xb9c6cf, undefined, 0, true);
    b.collide(0.42, 3.0 + i * 0.95, 1.28, 3.66 + i * 0.95, 0.7);
  }
  // dàn lạnh + ống gió trên trần (nhìn là biết kho lạnh thật)
  D.box(w / 2, 3.0, 3.4, Math.min(w - 1.2, 5.4), 0.28, 0.5, 0x9aa0a6, 0xb9c6cf, 0.05, true);
  D.cyl(w / 2 + 1.9, 2.66, 3.9, 0.3, 0.5, 0x8a969e, 10);
  b.world.lamps.push([b.W(w / 2, 3.0)[0], 3.0, b.W(w / 2, 3.0)[1]]);
  b.anchor('kholanh_vao', w / 2, 0.12, -1.8, Math.PI);   // đứng ngoài hè nhìn vô quán
  b.anchor('v_kholanh', qc, 0.13, 1.95, Math.PI);      // chú Bình đứng sau quầy cân cá
  b.anchor('kholanh_quay', qc, 0.9, 0.88, 0);          // khách đứng trước quầy
}

/**
 * SẠP ĐỒ CŨ ANH TƯ — thay căn nhà cũ ở Khu Dân Cư (gần vựa ve chai).
 * Bố cục: quầy bày đồ cũ sát mặt tiền, hai dãy giá treo hai bên, đống đồ + xe đạp cũ phía sau.
 */
export function buildOldShop(b: Builder, w: number, d: number) {
  const R = new RNG(7902), D = b.detail, L = b.lit;
  shell(b, w, d, 0xe8e2cf);
  front(b, 'chodo', w, 'SẠP ĐỒ CŨ ANH TƯ', 'Ve chai · đồ cũ · mua bán tại chỗ', '#ffd400', '#c8102e', 0xf5c531);
  // quầy bày đồ cũ
  const qc = w / 2 - 0.7;
  counter(b, qc, 1.3, w - 2.6, 0x6a7a8a);
  const junkCols = [0x3a3d42, 0xb9b6ae, 0x8a5a3a, 0xdfe6ea, 0xc8402f, 0x6a8a5a];
  for (let i = 0; i < 8; i++) {
    const dx = 0.75 + i * ((w - 1.5) / 7), c = junkCols[i % junkCols.length];
    if (i % 3 === 0) { D.box(dx, 1.18, 1.3, 0.46, 0.32, 0.34, c, 0x55585e, 0.04, true); D.box(dx, 1.33, 1.14, 0.34, 0.15, 0.02, 0x1b1c1f, undefined, 0, true); }
    else if (i % 3 === 1) { D.cyl(dx, 1.18, 1.3, 0.2, 0.24, c, 8); D.cyl(dx, 1.42, 1.3, 0.09, 0.1, 0x55585e, 6); }
    else { D.box(dx, 1.18, 1.3, 0.32, 0.15, 0.46, c, undefined, 0.04, true); for (let k = 0; k < 3; k++) D.box(dx, 1.33 + k * 0.05, 1.3, 0.3, 0.04, 0.42, R.pick([0xf7f3ea, 0xe9c8c8, 0xc8dce9]), undefined, 0, true); }
  }
  // hai dãy giá treo hai bên
  for (const s of [0, 1]) {
    const gx = s ? w - 0.55 : 0.55;
    for (const z of [3.2, 4.6, 6.0]) {
      L.cyl(gx, 0.12, z, 0.05, 1.9, 0x8a8f96, 5);
      D.box(gx, 1.6, z, 0.6, 0.05, 0.05, 0x8a8f96);
      for (let k = 0; k < 3; k++) D.box(gx + (s ? -0.18 : 0.18) * k, 1.28, z, 0.16, 0.3, 0.02, R.pick([0xdfe6ea, 0xc8dce9, 0xe9c8c8]), undefined, 0, true);
      b.collide(gx - 0.3, z - 0.3, gx + 0.3, z + 0.3, 1.7);
    }
  }
  // đống đồ cũ + xe đạp phía sau
  for (let i = 0; i < 4; i++) {
    const zz = 7.4 + (i % 2) * 0.7, xx = 0.9 + Math.floor(i / 2) * 0.85;
    D.box(xx, 0.12, zz, 0.75, 0.45 + (i % 2) * 0.2, 0.6, R.pick(junkCols), 0x55585e, 0.05, true);
    b.collide(xx - 0.38, zz - 0.3, xx + 0.38, zz + 0.3, 0.7);
  }
  b.bike(w - 1.2, d - 1.6, 0.3, 0x6a7a8a);
  b.world.lamps.push([b.W(w / 2, 2.8)[0], 3.0, b.W(w / 2, 2.8)[1]]);
  b.anchor('chodo_vao', w / 2, 0.12, -1.8, Math.PI);   // đứng ngoài hè nhìn vô quán
  b.anchor('v_chodo', qc, 0.13, 1.95, Math.PI);        // anh Tư đứng sau sạp
  b.anchor('chodo_quay', qc, 0.9, 0.88, 0);            // khách đứng trước sạp
}

/**
 * CLB BIDA HẠNG NHẤT — thay căn nhà cũ ở Phố Trung Tâm (lô rộng nhất của dãy, mặt tiền bắc).
 * Bố cục: quầy tính giờ bên phải mặt tiền, hai bàn bida dọc theo chiều sâu, đèn thả trên mỗi bàn.
 */
export function buildBidaShop(b: Builder, w: number, d: number) {
  const R = new RNG(7903), D = b.detail, L = b.lit;
  shell(b, w, d, 0xcfd6d2);
  front(b, 'bida', w, 'CLB BIDA HẠNG NHẤT', 'Bàn giờ · cá độ nhỏ · nước ngọt', '#111820', '#7fe0a0', 0x1b1c1f);
  // quầy tính giờ (không kê hết bề ngang để còn lối vào)
  counter(b, w - 1.5, 1.3, 2.4, 0x3a5a3a);
  D.box(w - 1.2, 1.18, 1.3, 1.0, 0.62, 0.3, 0x2f3a2f, 0x1e7a44, 0.03, true);
  for (let i = 0; i < 3; i++) D.rod(w - 1.6 + i * 0.22, 1.52, 1.16, 0.012, 0.86, 0xc9aa7a, 0.06 * i, 0.1, 3);
  // hai bàn bida: khung gỗ, mặt nỉ xanh, lỗ, bi, gậy, đèn thả trần
  for (const bz of [3.9, 7.3]) {
    const bx = w / 2;
    for (const s of [-1, 1]) for (const t of [-1, 1]) D.box(bx + s * 0.66, 0.12, bz + t * 1.0, 0.12, 0.78, 0.12, 0x5a3a22);
    L.box(bx, 0.9, bz, 1.5, 0.14, 2.3, 0x5a3a22, 0x7a5c40, 0.06);
    D.box(bx, 1.04, bz, 1.34, 0.03, 2.14, GREEN, undefined, 0, true);
    for (const s of [-1, 1]) for (const t of [-1, 1]) D.cyl(bx + s * 0.6, 1.05, bz + t * 0.98, 0.08, 0.02, 0x1b1c1f, 6);
    for (let k = 0; k < 5; k++) D.sph(bx + R.range(-0.4, 0.4), 1.08, bz + R.range(-0.6, 0.6), 0.028, 0.028, 0.028, R.pick([0xf5c531, 0xf3f0e8, 0xc8102e, 0x2f8fd5]), 6);
    D.rod(bx, 1.09, bz + 0.7, 0.012, 1.3, 0xc9aa7a, Math.PI / 2, 0.3, 4);
    D.cyl(bx, 2.4, bz, 0.02, 1.5, 0x55585e, 4);
    L.cyl(bx, 1.84, bz, 0.36, 0.14, 0x2f6a3a, 8, 0.2);
    b.collide(bx - 0.78, bz - 1.18, bx + 0.78, bz + 1.18, 1.04);
    // Bàn đầu tiên là bàn chơi thật: neo `bida_ban` = tâm bàn (mini-game bida lượt 80 dựng ván quanh neo này).
    if (bz === 3.9) b.anchor('bida_ban', bx, 0.9, bz, 0);
  }
  // ghế chờ dọc vách trái + kệ gậy
  for (const z of [3.4, 7.0]) { D.box(0.65, 0.12, z, 0.5, 0.45, 0.5, 0x2f3a2f, 0x1e7a44, 0.04, true); b.collide(0.38, z - 0.28, 0.92, z + 0.28, 0.6); }
  D.box(0.55, 1.1, 5.2, 0.14, 0.6, 1.4, 0x3a2a1a, 0x7a5c40, 0.03, true);
  b.world.lamps.push([b.W(w / 2, 3.0)[0], 3.0, b.W(w / 2, 3.0)[1]]);
  b.anchor('bida_vao', w / 2, 0.12, -1.8, Math.PI);   // đứng ngoài hè nhìn vô quán
  b.anchor('v_bida', w - 1.5, 0.13, 1.95, Math.PI);    // chú Chín đứng sau quầy tính giờ
  b.anchor('bida_quay', w - 1.5, 0.9, 0.88, 0);        // khách đứng trước quầy
}

/** Dựng cả bốn quán trên bốn lô đã chuyển hoá (`layout.planLots`). */
export function buildStreet79(b: Builder) {
  // Không dựng gì thêm: bốn quán được dựng ngay trong khung lô của chúng (xem `places.buildPlace`),
  // đúng cách mọi cửa hàng khác của thành phố đang làm.
  void b;
}
