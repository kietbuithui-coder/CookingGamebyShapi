// Các địa điểm đặc biệt: cửa hàng, chỗ ở, chỗ làm thêm… Mỗi nơi là một không gian thật, người chơi tự đi bộ vào.
// Toạ độ cục bộ của lô: x ∈ [0,w] dọc mặt tiền, z ∈ [0,d] đi sâu vào trong, z < 0 là vỉa hè.
import { Builder, shade } from './build';
import { Lot, SPOTS } from './layout';
import { MB, mix, FACE } from '../gfx/mb';
import { RNG } from '../core/util';
import { SHOPS } from '../data/shops';
import { INGS } from '../data/ingredients';
import { GEAR_LIST } from '../data/gear';
import { ingModel, gearModel, potModel, plasticStool, plasticTable, fridgeModel, basketModel } from '../gfx/props';
import type { SignStyle } from '../gfx/tex';
import { buildMiaShop } from './mia';
import { buildOcShop, buildColdShop, buildOldShop, buildBidaShop } from './street79';

export interface Open { x0: number; x1: number; sill?: number; top?: number; }
interface ShellOpt { w: number; d: number; di: number; h1: number; H: number; col: number; inner: number; floor: number | 'tile'; ceil?: number; opens: Open[]; roof?: number; }
const WHITE = 0xf5f2ea, STEEL = 0xb9c0c8, WOODC = 0xa97c50;

/** Vỏ nhà có tầng trệt rỗng để đi vào: tường ngoài, tường trong, sàn, trần, ô cửa. */
export function shell(b: Builder, o: ShellOpt) {
  const L = b.lit, { w, d, di, h1, H, col } = o, t = 0.2;
  if (H > h1 + 0.2) L.box(w / 2, h1, d / 2, w - 0.04, H - h1, d, col, o.roof ?? shade(col, 0.7), 0, true);
  else L.box(w / 2, h1, d / 2, w + 0.2, 0.16, d + 0.3, o.roof ?? shade(col, 0.75), o.roof ?? shade(col, 0.7), 0, true);
  // Mặt trong của tường bao đã có lớp lót nội thất (b.interior) nằm đúng trên mặt phẳng đó, nên bỏ đi kẻo hai lớp
  // trùng nhau nhấp nháy. Tường trước/sau chỉ chạy giữa hai tường hông để không chồng lên nhau ở góc.
  const X0 = 0.22, X1 = w - 0.22;
  b.wall(0.12, 0, 0.12, di, h1, col, t, 0, L, true, FACE.PX); b.wall(w - 0.12, 0, w - 0.12, di, h1, col, t, 0, L, true, FACE.NX);
  b.wall(X0, di - 0.1, X1, di - 0.1, h1, col, t, 0, L, true, FACE.NZ);
  if (di < d - 0.3) { L.box(w / 2, 0, (di + d) / 2, w - 0.04, h1, d - di, col, col, 0.1); b.collide(0, di, w, d); }
  let x = X0, top = h1;
  const ops = o.opens.slice().sort((a, c) => a.x0 - c.x0);
  for (const op of ops) {
    const tp = op.top ?? 2.5, mid = (op.x0 + op.x1) / 2, ww = op.x1 - op.x0; top = Math.min(top, tp);
    if (op.x0 > x + 0.01) b.wall(x, 0.1, op.x0, 0.1, h1, col, t, 0, L, true, FACE.PZ);
    // Bệ CỬA SỔ — cố tình không khai báo `top`: khoảng trống phía trên cửa sổ không có vật cản nào khác,
    // nên nếu cho nhảy qua bệ thì người chơi chui thẳng vào trong nhà người ta.
    if (op.sill) { L.box(mid, 0, 0.1, ww, op.sill, t, col, WHITE, 0.1); b.collide(op.x0, 0, op.x1, 0.2); }
    if (tp < h1) L.box(mid, tp, 0.1, ww, h1 - tp, t, col, col, 0, true, FACE.PZ);
    x = op.x1;
  }
  if (x < X1 - 0.01) b.wall(x, 0.1, X1, 0.1, h1, col, t, 0, L, true, FACE.PZ);
  b.interior(0.22, 0.2, w - 0.22, di - 0.2, h1 - 0.03, o.inner, o.floor, o.ceil ?? 0xf3f0e8, ops.map((p) => [p.x0, p.x1]), top);
  b.roofed(0, 0, w, d);
}
/** Vách ngăn trong nhà (hai mặt đều thấy được). */
function partition(b: Builder, x0: number, z0: number, x1: number, z1: number, h: number, col: number) {
  const U = b.unlit, xa = Math.min(x0, x1), xb = Math.max(x0, x1), za = Math.min(z0, z1), zb = Math.max(z0, z1), sx = Math.max(0.12, xb - xa), sz = Math.max(0.12, zb - za);
  U.box((xa + xb) / 2, 0.13, (za + zb) / 2, sx, h - 0.13, sz, col, col, 0.08);
  b.collide((xa + xb) / 2 - sx / 2, (za + zb) / 2 - sz / 2, (xa + xb) / 2 + sx / 2, (za + zb) / 2 + sz / 2);
}
function lintel(b: Builder, x0: number, z0: number, x1: number, z1: number, y: number, h: number, col: number) {
  const sx = Math.max(0.12, Math.abs(x1 - x0)), sz = Math.max(0.12, Math.abs(z1 - z0));
  b.unlit.box((x0 + x1) / 2, y, (z0 + z1) / 2, sx, h - y, sz, col, col, 0, true);
}
function ceilLight(b: Builder, x: number, y: number, z: number, w = 1.2) { b.unlit.box(x, y - 0.06, z, w, 0.05, 0.22, 0xffffff, 0xffffff, 0, true); }
/** Bày một mặt hàng lên kệ + đăng ký ô để người chơi tự lấy. */
export function display(b: Builder, mb: MB, shop: string, idx: number, x: number, y: number, z: number, R: RNG, tagDir: [number, number] = [0, -1], gate?: string) {
  const id = SHOPS[shop].items[idx]; if (!id) return;
  const d = INGS[id], big = d.shape === 'bag' || d.shape === 'coal' || d.shape === 'cubes';
  mb.box(x, y, z, 0.62, 0.05, 0.52, 0x8a6a4a, 0x6a4f38, 0, true);
  const n = big ? 2 : 5;
  for (let i = 0; i < n; i++) {
    const ox = big ? (i - 0.5) * 0.26 : ((i % 3) - 1) * 0.19 + R.range(-0.02, 0.02), oz = big ? 0 : (i < 3 ? -0.1 : 0.13) + R.range(-0.02, 0.02);
    ingModel(mb, d, x + ox, y + 0.05, z + oz, big ? 0.85 : 1.15, R);
  }
  const [nx, nz] = tagDir;
  b.signAt(x + nx * 0.28, y + 0.005, z + nz * 0.28, 0.5, 0.11, d.name, { bg: '#fff7d6', fg: '#3a2a1a', border: '#c8102e' }, nx, nz, 26);
  b.slot(shop, idx, x, y + 0.1, z, gate);
}
function shelfUnit(b: Builder, x0: number, z0: number, x1: number, z1: number, h: number, col: number, R: RNG, skipY = -1) {
  const U = b.unlit, alongZ = z1 - z0 > x1 - x0;
  U.box((x0 + x1) / 2, 0.13, (z0 + z1) / 2, x1 - x0, 0.1, z1 - z0, col);
  for (const y of [0.5, 0.95, 1.45, h]) U.box((x0 + x1) / 2, y - 0.03, (z0 + z1) / 2, x1 - x0, 0.03, z1 - z0, col, shade(col, 1.1), 0, true);
  const cols = [0xe2402f, 0xf5c531, 0x2f8fd5, 0x3fae5a, 0xf08a2f, 0xe86f9a, 0xf3f0e8, 0x8a5fd0];
  for (const y of [0.23, 0.5, 0.95, 1.45]) {
    if (Math.abs(y - skipY) < 0.01) continue;
    const len = alongZ ? z1 - z0 : x1 - x0, n = Math.floor(len / 0.3);
    for (let i = 0; i < n; i++) {
      if (R.chance(0.15)) continue;
      const p = 0.15 + i * 0.3, hh = R.range(0.14, 0.3), c = R.pick(cols);
      if (alongZ) U.box((x0 + x1) / 2, y, z0 + p, (x1 - x0) * 0.7, hh, 0.22, c, shade(c, 1.1), 0.1);
      else U.box(x0 + p, y, (z0 + z1) / 2, 0.22, hh, (z1 - z0) * 0.7, c, shade(c, 1.1), 0.1);
    }
  }
  b.collide(x0, z0, x1, z1);
}
function counter(b: Builder, x0: number, z0: number, x1: number, z1: number, col: number, h = 1.0, mb: MB = b.unlit) {
  mb.box((x0 + x1) / 2, 0.13, (z0 + z1) / 2, x1 - x0, h - 0.13, z1 - z0, col, shade(col, 1.25), 0.15);
  b.collide(x0, z0, x1, z1);
}
function bed(b: Builder, x: number, z: number, alongX: boolean, col: number, name: string, phi: number) {
  const U = b.unlit, sx = alongX ? 2.0 : 1.0, sz = alongX ? 1.0 : 2.0;
  U.box(x, 0.13, z, sx, 0.3, sz, WOODC, WOODC, 0.1); U.box(x, 0.43, z, sx - 0.06, 0.16, sz - 0.06, col, shade(col, 1.12), 0.05);
  U.box(x + (alongX ? -0.72 : 0), 0.59, z + (alongX ? 0 : 0.72), alongX ? 0.4 : 0.7, 0.1, alongX ? 0.7 : 0.4, 0xffffff, 0xffffff, 0.05);
  b.collide(x - sx / 2, z - sz / 2, x + sx / 2, z + sz / 2);
  b.anchor(name, x, 0.62, z, phi);
}
/**
 * Góc tắm có vòi sen thật: tường ốp gạch men (có đường ron), khay men có gờ + nắp thoát nước, cột sen inox,
 * đầu vòi hoa sen tròn có cánh và 6 lỗ phun, tay vươn, kệ chai gội, khăn treo, gương soi + đèn, tấm chắn nước.
 * `nx/nz` = hướng TỪ mặt tường ốp RA phòng. (Trước đây chỉ có một khay phẳng + một thanh thép nên phòng tắm
 * trống trơn, nhìn không ra buồng tắm — người chơi xin “vẽ thêm chi tiết cho vòi hoa sen và phòng”.)
 */
function shower(b: Builder, x: number, z: number, nx: number, nz: number, h = 2.0) {
  const U = b.unlit, L = b.lit;
  const px = -nz, pz = nx;                         // trục chạy ngang bức tường ốp
  const d = 0.58;                                  // từ tâm khay tới mặt tường
  const wx = x - nx * d, wz = z - nz * d;          // điểm trên mặt tường ốp
  const sxz = (ax: number, az: number, alongWall: number, thick: number) =>       // kích thước hộp theo hệ trục (nx,nz)/(px,pz)
    [Math.abs(nx) * thick + Math.abs(px) * alongWall, Math.abs(nz) * thick + Math.abs(pz) * alongWall];
  // ── tường ốp gạch men + đường ron ngang ──
  { const [a, c] = sxz(0, 0, 1.15, 0.05); U.box(wx, 0.13, wz, a, h, c, 0xe3f2f9, 0xf3fbff, 0.02); }
  for (let i = 1; i < 7; i++) { const [a, c] = sxz(0, 0, 1.15, 0.052); U.box(wx, 0.13 + i * 0.27, wz, a, 0.01, c, 0xb4d5e6); }
  { const [a, c] = sxz(0, 0, 0.012, 0.052); U.box(wx, 0.13, wz, a, h, c, 0xb4d5e6); }
  // ── khay men + gờ + lỗ thoát ──
  U.box(x, 0.13, z, 1.05, 0.08, 1.05, 0xdfeff7, 0xeef8ff, 0.05);
  U.box(x, 0.21, z, 0.97, 0.015, 0.97, 0xcde6f5, 0xdff2fd);
  U.cyl(x + nx * 0.22, 0.228, z + nz * 0.22, 0.055, 0.006, 0x8f9aa3, 8);
  U.cyl(x + nx * 0.22, 0.224, z + nz * 0.22, 0.085, 0.004, 0xb9c4cc, 10);
  // ── cột sen: hộp khoá nước + tay gạt nóng/lạnh + ống đứng + tay vươn + đầu vòi hoa sen ──
  { const [a, c] = sxz(0, 0, 0.18, 0.1); U.box(wx + nx * 0.06, 0.85, wz + nz * 0.06, a, 0.2, c, STEEL, 0xd4dade, 0.03); }
  { const [a, c] = sxz(0, 0, 0.26, 0.04); U.box(wx + nx * 0.12, 0.9, wz + nz * 0.12, a, 0.035, c, 0xd9463c, 0xd9463c, 0, true); }
  U.cyl(wx + nx * 0.09, 1.05, wz + nz * 0.09, 0.02, h - 0.9, 0xb9c4cc, 6);                                  // ống đứng
  U.rod(wx + nx * 0.09 + nx * 0.19, h - 0.06, wz + nz * 0.09 + nz * 0.19, 0.017, 0.36, STEEL, Math.PI / 2 * Math.abs(nz), Math.PI / 2 * Math.abs(nx), 6, 0);
  const hx = x - nx * 0.2, hz = z - nz * 0.2, hy = h - 0.02;                                                // tâm đầu vòi hoa sen
  U.cyl(hx, hy, hz, 0.125, 0.032, 0xd4dade, 16, 0.105);                                                   // đĩa sen — tham số cuối là bán kính ĐỈNH (tuyệt đối): 0,105 m, nhỏ hơn đáy 0,125 m
  U.cyl(hx, hy + 0.032, hz, 0.058, 0.028, 0xdfe6ea, 10);                                                  // nắp trên / cổ nối
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; U.cyl(hx + Math.cos(a) * 0.082, hy - 0.011, hz + Math.sin(a) * 0.082, 0.011, 0.013, 0x7f8a93, 5); }
  // ── kệ chai gội + ba chai + khăn treo + gương + đèn trên gương ──
  { const [a, c] = sxz(0, 0, 0.46, 0.16); U.box(wx + nx * 0.06 + px * 0.34, 1.32, wz + nz * 0.06 + pz * 0.34, a, 0.03, c, 0xe9eef2, 0xf7fbff, 0.02); }
  for (let i = 0; i < 3; i++) { const o = -0.1 + i * 0.15; U.cyl(wx + nx * 0.1 + px * (0.34 + o), 1.35, wz + nz * 0.1 + pz * (0.34 + o), 0.04, 0.2, [0x2f8fd5, 0x3fae5a, 0xd9463c][i], 7); }
  { const [a, c] = sxz(0, 0, 0.3, 0.03); U.box(wx + nx * 0.04 - px * 0.28, 1.72, wz + nz * 0.04 - pz * 0.28, a, 0.022, c, STEEL, STEEL, 0, true); }
  { const [a, c] = sxz(0, 0, 0.24, 0.06); U.box(wx + nx * 0.08 - px * 0.28, 1.42, wz + nz * 0.08 - pz * 0.28, a, 0.28, c, 0xf3f0e8, 0xffffff, 0.06); }
  { const [a, c] = sxz(0, 0, 0.3, 0.02); U.box(wx + nx * 0.04 - px * 0.28, 1.98, wz + nz * 0.04 - pz * 0.28, a, 0.4, c, 0xdfeef7, 0xf2fbff, 0.02); }
  { const [a, c] = sxz(0, 0, 0.4, 0.08); L.box(wx + nx * 0.16 - px * 0.28, 2.42, wz + nz * 0.16 - pz * 0.28, a, 0.05, c, 0xfff4d6, 0xfff4d6, 0, true); }
  // ── tấm chắn nước bằng kính một bên + khung inox (không làm kín như tủ) ──
  const gx = x + px * 0.5, gz = z + pz * 0.5;
  { const [a, c] = sxz(0, 0, 0.03, 0.92); U.box(gx, 0.21, gz, a, 1.55, c, 0xd6f0fb, 0xeafaff, 0.01); }
  { const [a, c] = sxz(0, 0, 0.05, 0.92); U.box(gx, 0.21, gz, a, 0.05, c, STEEL, STEEL, 0); }
  { const [a, c] = sxz(0, 0, 0.05, 0.92); U.box(gx, 1.74, gz, a, 0.04, c, STEEL, STEEL, 0, true); }
  { const [a, c] = sxz(0, 0, 0.05, 0.04); U.box(gx + nx * 0.44, 0.21, gz + nz * 0.44, a, 1.55, c, STEEL, STEEL, 0); }
  b.collide(Math.min(gx - 0.08, gx + 0.08), Math.min(gz - 0.08, gz + 0.08), Math.max(gx - 0.08, gx + 0.08), Math.max(gz - 0.08, gz + 0.08));
}
/** Bộ ghế sofa: nệm ngồi, tựa lưng, hai tay vịn, gối tựa. back = -1 thì tựa ở phía -z (nhìn về +z). */
function sofa(b: Builder, x: number, z: number, len: number, col: number, back: -1 | 1 = -1, d = 0.86) {
  const U = b.unlit, h0 = 0.13, seat = 0.36, bz = z + back * (d / 2 - 0.09);
  U.box(x, h0, z, len, seat, d, col, shade(col, 1.12), 0.12);                                     // nệm ngồi
  U.box(x, h0 + seat - 0.06, bz, len, 0.52, 0.18, shade(col, 0.88), shade(col, 0.94), 0.14);      // tựa lưng
  for (const sx of [-1, 1]) U.box(x + sx * (len / 2 - 0.09), h0 + 0.06, z, 0.18, seat + 0.16, d, shade(col, 0.8), shade(col, 0.92), 0.1);
  const n = len > 1.6 ? 2 : 1;
  for (let i = 0; i < n; i++) U.box(x + (n === 1 ? 0 : (i - 0.5) * len * 0.42), h0 + seat, z - back * 0.1, 0.4, 0.12, 0.34, 0xe9dcc0, 0xf3e8d2, 0.18);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) U.box(x + sx * (len / 2 - 0.14), h0 - 0.01, z + sz * (d / 2 - 0.12), 0.07, 0.13, 0.07, 0x4a3a2a);
  b.collide(x - len / 2, z - d / 2, x + len / 2, z + d / 2);
}
function bigSign(b: Builder, w: number, y: number, text: string, st: SignStyle, h = 0.95, frac = 0.82, px = 96) {
  const sw = Math.min(w * frac, w - 0.4);
  b.lit.box(w / 2, y - 0.06, -0.07, sw + 0.16, h + 0.12, 0.1, 0x2a2c30, 0x2a2c30, 0, true);
  b.signAt(w / 2, y, -0.125, sw, h, text, st, 0, -1, px);
}

export function buildPlace(b: Builder, l: Lot, R: RNG) {
  b.frame(l.fr, l.at, 0);
  const w = l.w, d = l.d, U = b.unlit, L = b.lit, D = b.detail;
  switch (l.kind) {
    case 'minimart': {
      const di = 10.6, col = 0xf3f5f2;
      shell(b, { w, d, di, h1: 3.4, H: 7.2, col, inner: 0xf7f7f2, floor: 'tile', opens: [{ x0: 1, x1: 5, sill: 0.8, top: 2.7 }, { x0: 5.8, x1: 8.2, top: 2.7 }, { x0: 9, x1: 13, sill: 0.8, top: 2.7 }] });
      L.box(w / 2, 3.25, -0.5, w - 0.4, 0.14, 1.1, 0x1f9d55, 0x1f9d55, 0, true);
      b.glow.box(w / 2, 3.17, -1.02, w - 0.5, 0.06, 0.06, 0xd9ffe6, 0xd9ffe6, 0, true);
      b.glow.box(7.0, 2.73, -0.18, 2.2, 0.06, 0.16, 0xfff4d6, 0xfff4d6, 0, true);
      bigSign(b, w, 3.5, 'MiniMart 24h', { bg: '#1f9d55', fg: '#ffffff', sub: 'Tiện lợi · Tươi ngon · Mở cửa 24/7', subFg: '#d9ffe6' }, 1.15, 0.7, 120);
      for (let i = 0; i < 4; i++) b.glow.quad(11.6 - i * 3.1, 4.9, -0.02, 9.4 - i * 3.1, 4.9, -0.02, 9.4 - i * 3.1, 6.4, -0.02, 11.6 - i * 3.1, 6.4, -0.02, i % 2 ? 0xffe2a0 : 0x20262e);
      counter(b, 0.9, 2.3, 4.2, 2.9, 0x2f9d62); U.box(1.6, 1.0, 2.6, 0.4, 0.3, 0.35, 0x2a2c30); b.anchor('v_mart', 2.5, 0.13, 1.5, 0);
      // Hai kệ bên: 8 ô mỗi bên (trước là 6) để bày đủ 22 mặt hàng của MiniMart, kể cả lon Shapi mới.
      // (shelfUnit chừa một tầng chân đế thấp hơn, nên 8 ô đặt từ z 3,7→8,9 bằng nhau.)
      shelfUnit(b, 0.26, 3.6, 0.85, 9.5, 1.9, WHITE, R, 0.95); for (let i = 0; i < 8; i++) display(b, U, 'mart', 8 + i, 0.56, 0.95, 3.7 + i * 0.74, R, [1, 0]);
      shelfUnit(b, w - 0.85, 1.0, w - 0.26, 9.5, 1.9, WHITE, R, 0.95); for (let i = 0; i < 6; i++) display(b, U, 'mart', 16 + i, w - 0.56, 0.95, 1.7 + i * 1.45, R, [-1, 0]);
      // Kệ giữa tiệm chỉ để trưng bày (không đăng ký ô) — mỗi mặt hàng giờ có đúng MỘT ô trên kệ,
      // nếu không thì cùng một món hiện ở hai chỗ và ô cũ vẫn lấy được hàng trong khi kệ đã dọn.
      shelfUnit(b, 6.3, 4.4, 7.7, 8.0, 1.5, WHITE, R, 0.95);
      for (const z of [5.0, 6.4, 7.8]) { U.box(6.62, 1.12, z, 0.3, 0.22, 0.34, 0xe9c23a, undefined, 0.06); U.box(7.38, 1.12, z, 0.3, 0.22, 0.34, 0x2f8fd5, undefined, 0.06); }
      // tủ mát cuối tiệm (có dải đèn LED lạnh sáng ban đêm)
      U.box(w / 2, 0.13, di - 0.55, 11.8, 2.0, 0.62, 0xe6eef2, 0xffffff, 0.04); U.box(w / 2, 0.9, di - 0.87, 11.6, 0.9, 0.02, 0xbfe6f7); b.glow.box(w / 2, 2.02, di - 0.87, 11.6, 0.07, 0.04, 0xdff8ff, 0xdff8ff, 0, true); b.collide(1.1, di - 0.9, 12.9, di - 0.2);
      // Kệ đá cuối tiệm: 8 ô ĐẦU danh sách MiniMart (nước giải khát — có cả nước tăng lực Shapi), kèm tủ mát.
      for (let i = 0; i < 8; i++) display(b, U, 'mart', i, 1.9 + i * 1.45, 0.98, di - 1.15, R, [0, -1]);
      U.box(w / 2, 0.13, di - 1.15, 11.8, 0.85, 0.6, 0xdfe9ee, 0xcfe0e8); b.collide(1.1, di - 1.45, 12.9, di - 0.9);
      for (const z of [3, 6, 9]) {
        ceilLight(b, 3.5, 3.37, z, 2); ceilLight(b, 10.5, 3.37, z, 2);
        b.glow.box(3.5, 3.31, z, 1.9, 0.04, 0.18, 0xfff4d6, 0xfff4d6, 0, true);
        b.glow.box(10.5, 3.31, z, 1.9, 0.04, 0.18, 0xfff4d6, 0xfff4d6, 0, true);
      }
      for (const [lx, ly, lz] of [[7.0, 3.2, -1.1], [7.0, 3.4, 5.2]] as const) {
        const [wx, wz] = b.W(lx, lz);
        b.world.lamps.push([wx, ly, wz]);
      }
      b.shutter('mart', 5.8, 8.2, 0.1, 2.7);
      break;
    }
    case 'equip': {
      const di = 10.6, col = 0xe9c46a;
      shell(b, { w, d, di, h1: 3.4, H: 6.8, col, inner: 0xe9e2d0, floor: 0x9a968e, opens: [{ x0: 1, x1: 9, top: 2.9 }] });
      bigSign(b, w, 3.45, 'ĐỒ NGHỀ BA TÀI', { bg: '#0b5ea8', fg: '#ffe14d', sub: 'Xe đẩy · Bếp · Nồi niêu · Sửa chữa', subFg: '#ffffff' }, 1.1, 0.85, 110);
      counter(b, 0.8, 7.6, 3.4, 8.2, 0x8a6a4a); b.anchor('v_equip', 2.1, 0.13, 8.9, Math.PI);
      U.box(0.75, 0.13, 4.0, 0.9, 0.68, 5.8, 0x8a6a4a, 0xb99a72, 0.1); b.collide(0.3, 1.1, 1.2, 6.9);
      U.box(4.6, 0.13, 4.0, 2.0, 0.68, 2.0, 0x8a6a4a, 0xb99a72, 0.1); b.collide(3.6, 3.0, 5.6, 5.0);
      const pos: Record<string, [number, number, number]> = {
        ganh: [7.6, 0.13, 1.6], xeday: [7.7, 0.13, 4.6], sap: [7.7, 0.13, 7.9], daothot: [0.75, 0.82, 1.6], bepthan: [0.75, 0.82, 2.4], bepgas: [0.75, 0.82, 3.25], vi: [0.75, 0.82, 4.05],
        chao: [0.75, 0.82, 4.8], noi: [0.75, 0.82, 5.55], den: [0.75, 0.82, 6.2], aomua: [0.75, 0.82, 6.65], thungda: [4.05, 0.82, 3.5], gio: [5.2, 0.82, 3.5], bien: [4.6, 0.82, 4.55],
        odu: [5.3, 0.13, 6.6], ghe: [4.9, 0.13, 9.4], tulanh: [9.3, 0.13, 9.9],
        cucgach: [2.0, 0.88, 4.6], napgap: [2.6, 0.88, 4.6], camung: [3.2, 0.88, 4.6],
      };
      GEAR_LIST.forEach((g, i) => { const p = pos[g.id]; if (!p) return; gearModel(U, g.id, p[0], p[1], p[2]); b.slot('equip', i, p[0], p[1] + (p[1] > 0.5 ? 0.15 : 0.7), p[2]); });
      // tủ kính nhỏ bày ba mẫu điện thoại, kê giữa tiệm cho khách đứng xem
      U.box(2.6, 0.13, 4.6, 1.6, 0.75, 0.95, 0x8a6a4a, 0xb99a72, 0.08);
      U.box(2.6, 0.88, 4.6, 1.64, 0.05, 0.99, 0xdfeef7, 0xf2fbff, 0.03);
      b.collide(1.8, 4.1, 3.4, 5.1);
      b.signAt(2.6, 0.92, 5.02, 0.95, 0.24, 'ĐIỆN THOẠI', { bg: '#0b5ea8', fg: '#ffffff', border: '#ffd24d' }, 0, -1, 42);
      b.collide(6.6, 4.1, 8.8, 5.1); b.collide(6.9, 7.5, 8.5, 8.3);
      for (const z of [3, 7]) ceilLight(b, 5, 3.37, z, 2.4);
      b.shutter('equip', 1, 9, 0.1, 2.9);
      break;
    }
    case 'bank': {
      const di = 8.2, col = 0xe9eef2;
      shell(b, { w, d, di, h1: 3.7, H: 17, col, inner: 0xf3efe6, floor: 'tile', opens: [{ x0: 1, x1: 4, sill: 0.9, top: 2.8 }, { x0: 4.8, x1: 7.2, top: 2.8 }, { x0: 8, x1: 11, sill: 0.9, top: 2.8 }] });
      bigSign(b, w, 3.8, 'NGÂN HÀNG SAO VÀNG', { bg: '#7a0f1e', fg: '#ffd24d' }, 0.95, 0.9, 110);
      for (let f = 0; f < 4; f++) for (let i = 0; i < 6; i++) { const x1 = w - 0.7 - i * 1.85, y = 5.6 + f * 2.9; b.glow.quad(x1, y, -0.02, x1 - 1.5, y, -0.02, x1 - 1.5, y + 1.9, -0.02, x1, y + 1.9, -0.02, R.chance(0.4) ? 0xfff0c8 : 0x1c2530); }
      counter(b, 1.2, 5.0, 10.8, 5.6, 0x7a0f1e, 1.1); U.box(6, 1.1, 5.3, 9.4, 0.5, 0.03, 0xcfe6f2); b.anchor('v_bank', 6, 0.13, 6.5, Math.PI);
      for (let i = 0; i < 3; i++) U.box(1.6 + i * 0.7, 0.13, 1.4, 0.5, 0.42, 0.5, 0x2f3a52, 0x3a4868, 0.1);
      U.box(10.9, 0.13, 1.2, 0.8, 1.7, 0.6, 0x2f3a52, 0x2f3a52, 0.05); U.box(10.9, 1.05, 0.89, 0.5, 0.36, 0.02, 0x7fd6ff); b.collide(10.5, 0.9, 11.3, 1.5);
      for (const x of [3, 9]) ceilLight(b, x, 3.66, 2.8, 2.4);
      b.shutter('bank', 4.8, 7.2, 0.1, 2.8);
      break;
    }
    case 'hotel': {
      const di = 10.6, col = 0xf3e9dc;
      shell(b, { w, d, di, h1: 3.7, H: 20, col, inner: 0xf7ecd9, floor: 'tile', opens: [{ x0: 1.5, x1: 4.5, sill: 1.0, top: 2.6 }, { x0: 5.8, x1: 8.2, top: 2.8 }, { x0: 9.5, x1: 12.5, sill: 0.9, top: 2.8 }] });
      bigSign(b, w, 3.8, 'KHÁCH SẠN HOA SEN', { bg: '#1e4a3a', fg: '#ffe9a8', sub: '* * *', subFg: '#ffd24d' }, 1.1, 0.85, 110);
      L.box(7, 3.3, -0.9, 3.6, 0.14, 1.8, 0x7a0f1e, 0x7a0f1e, 0, true);
      for (let f = 0; f < 5; f++) for (let i = 0; i < 5; i++) { const x1 = w - 1 - i * 2.6, y = 5.4 + f * 2.9; L.box(x1 - 0.8, y - 0.14, -0.3, 2.0, 0.1, 0.6, WHITE, WHITE, 0, true); b.glow.quad(x1, y, -0.02, x1 - 1.6, y, -0.02, x1 - 1.6, y + 2, -0.02, x1, y + 2, -0.02, R.chance(0.5) ? 0xffdf9a : 0x1c2530); }
      counter(b, 9.2, 5.0, 12.8, 5.6, 0x5a3a26, 1.1); b.anchor('v_hotel', 11, 0.13, 6.5, Math.PI);
      U.box(7, 0.14, 2.6, 2, 0.02, 3.6, 0x9a1e2e);
      // phòng 101
      partition(b, 5.2, 4.4, 5.2, 10.4, 3.67, 0xf3e2c8); partition(b, 0.2, 4.4, 3.5, 4.4, 3.67, 0xf3e2c8); partition(b, 4.5, 4.4, 5.2, 4.4, 3.67, 0xf3e2c8); lintel(b, 3.5, 4.4, 4.5, 4.4, 2.2, 3.67, 0xf3e2c8);
      b.door('door_khachsan', 3.5, 4.4, 1.0, 0, 0x6a4a32, 'khachsan');
      bed(b, 2.2, 9.2, true, 0xf7f7ff, 'bed_khachsan', Math.PI); U.box(4.6, 0.13, 9.8, 0.9, 1.9, 0.6, 0x6a4a32, 0x7a5a42, 0.06); b.collide(4.1, 9.5, 5.1, 10.2); b.anchor('store_khachsan', 4.6, 1.0, 9.45, 0);
      U.box(0.75, 0.13, 5.2, 0.9, 0.02, 0.9, 0xbfe6f7); U.box(0.4, 1.9, 5.2, 0.06, 0.06, 0.3, STEEL, STEEL, 0, true); b.anchor('wash_khachsan', 0.8, 1.2, 5.2, 0);
      ceilLight(b, 2.6, 3.66, 7.4, 1.2); ceilLight(b, 9, 3.66, 2.6, 2.4);
      break;
    }
    case 'motel': {
      const di = 5.4, col = 0xe8b59a;
      shell(b, { w, d, di, h1: 3.2, H: 9.6, col, inner: 0xe9dcc0, floor: 0xa89a86, opens: [{ x0: 1.2, x1: 3.4, top: 2.5 }, { x0: 8.5, x1: 11, sill: 1.1, top: 2.3 }] });
      bigSign(b, w, 3.3, 'NHÀ NGHỈ BÌNH DÂN', { bg: '#c8102e', fg: '#ffe14d', sub: 'Phòng sạch · Nước nóng · 80.000₫/đêm', subFg: '#ffffff' }, 1.0, 0.8, 100);
      for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) { const x1 = w - 1 - i * 3, y = 4.9 + f * 3; b.glow.quad(x1, y, -0.02, x1 - 1.3, y, -0.02, x1 - 1.3, y + 1.4, -0.02, x1, y + 1.4, -0.02, R.chance(0.5) ? 0xffd98a : 0x1c2530); L.box(x1 - 0.65, y - 0.1, -0.06, 1.6, 0.08, 0.12, WHITE, WHITE, 0, true); }
      counter(b, 3.4, 2.2, 5.6, 2.8, 0x8a5a3a); b.anchor('v_motel', 4.5, 0.13, 3.7, Math.PI);
      partition(b, 6, 0.2, 6, 1.2, 3.17, 0xe2d2b0); partition(b, 6, 2.2, 6, 5.2, 3.17, 0xe2d2b0); lintel(b, 6, 1.2, 6, 2.2, 2.2, 3.17, 0xe2d2b0);
      b.door('door_nhanghi', 6, 1.2, 1.0, Math.PI / 2, 0x7a5a3a, 'nhanghi');
      bed(b, 11.4, 3.9, true, 0xa8c8ec, 'bed_nhanghi', Math.PI); U.box(12.3, 0.13, 0.8, 0.8, 0.9, 0.6, 0x7a5a3a, 0x8a6a4a, 0.06); b.collide(11.9, 0.4, 12.7, 1.2); b.anchor('store_nhanghi', 12.3, 1.0, 1.15, Math.PI);
      // Buồng tắm góc phòng: sen treo trên vách hậu (z = 5,4), cửa buồng quay ra phía giường.
      shower(b, 7.0, 4.6, 0, -1, 2.0); b.anchor('wash_nhanghi', 7.0, 1.2, 4.6, 0);
      // ── đồ đạc phòng nghỉ: tủ đầu giường + đèn ngủ, quạt treo tường, ti vi, rèm cửa, thảm, móc áo, ghế ──
      U.box(10.6, 0.13, 2.85, 0.5, 0.5, 0.46, WOODC, shade(WOODC, 1.3), 0.08); b.collide(10.35, 2.62, 10.85, 3.08);
      U.cyl(10.6, 0.63, 2.85, 0.05, 0.05, 0x55585e, 8); U.sph(10.6, 0.78, 2.85, 0.11, 0.1, 0.11, 0xfff0c8, 10);
      U.box(10.6, 0.56, 2.85, 0.34, 0.03, 0.3, 0xf7f3e6, 0xffffff, 0, true);                          // cuốn sách để trên tủ
      U.box(6.06, 1.95, 2.95, 0.06, 0.42, 0.09, 0xb9c0c8); U.cyl(6.12, 1.95, 2.95, 0.22, 0.05, 0xdfe6ea, 12, 0.22, false);  // quạt treo tường
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; U.box(6.14, 1.95 + Math.cos(a) * 0.16, 2.95 + Math.sin(a) * 0.16, 0.02, 0.26, 0.1, 0xdfe6ea); }
      U.box(6.06, 1.15, 3.55, 0.05, 0.5, 0.72, 0x2a2c30, 0x2a2c30, 0.04, true);
      b.glow.box(6.1, 1.16, 3.55, 0.02, 0.46, 0.66, 0x2a3a5a, 0x2a3a5a, 0, true);                    // ti vi nhỏ treo vách
      U.box(8.35, 2.36, 0.28, 3.1, 0.05, 0.1, 0xb9c0c8, 0xb9c0c8, 0, true);                          // thanh treo rèm
      for (const cx of [7.3, 10.6]) U.box(cx, 1.2, 0.3, 1.35, 1.1, 0.03, 0xe8e0cc, 0xf3ecdc, 0.06);  // hai tấm rèm
      U.box(9.7, 0.14, 3.0, 1.5, 0.012, 0.9, 0x9a6a6a);                                              // thảm chân giường
      U.box(6.06, 1.68, 4.5, 0.05, 0.1, 0.7, WOODC, shade(WOODC, 1.2), 0.04);
      for (let i = 0; i < 3; i++) U.cyl(6.1, 1.62, 4.27 + i * 0.22, 0.012, 0.12, STEEL, 5);          // móc áo trên vách
      U.box(11.9, 0.13, 2.3, 0.46, 0.45, 0.46, 0x8a6a4a, 0xb99a72, 0.1); b.collide(11.67, 2.07, 12.13, 2.53);   // ghế nhựa
      U.cyl(8.5, 0.13, 1.55, 0.22, 0.06, 0x6a4a32, 10); U.cyl(8.5, 0.19, 1.55, 0.16, 0.02, 0xc9b27a, 10);       // bàn tròn nhỏ
      ceilLight(b, 9.4, 3.16, 2.6, 1.2); ceilLight(b, 3.2, 3.16, 2.6, 1.2);
      break;
    }
    case 'tro': {
      const di = 10.6, col = 0xd9e6a8;
      shell(b, { w, d, di, h1: 3.0, H: 3.0, col, roof: 0xb5653c, inner: 0xdfe6c8, floor: 0xa89a86, opens: [{ x0: 0.6, x1: 2.6, top: 2.5 }, { x0: 5, x1: 8.5, sill: 1.0, top: 2.3 }] });
      L.quad(w + 0.1, 3.16, -0.4, -0.1, 3.16, -0.4, -0.1, 3.9, d / 2, w + 0.1, 3.9, d / 2, 0xb5653c); L.quad(-0.1, 3.16, d + 0.2, w + 0.1, 3.16, d + 0.2, w + 0.1, 3.9, d / 2, -0.1, 3.9, d / 2, 0xa85a36);
      b.signAt(1.6, 2.55, -0.06, 1.9, 0.42, 'NHÀ TRỌ BÁC NĂM', { bg: '#ffffff', fg: '#c8102e', border: '#c8102e' }, 0, -1, 48);
      b.anchor('v_tro', 3.7, 0.12, -0.7, Math.PI); plasticStool(D, 3.7, 0.12, -0.7, 0xd9463c);
      partition(b, 2.9, 0.2, 2.9, 2.0, 2.97, 0xd2dcb8); partition(b, 2.9, 3.0, 2.9, 10.4, 2.97, 0xd2dcb8); lintel(b, 2.9, 2.0, 2.9, 3.0, 2.2, 2.97, 0xd2dcb8);
      partition(b, 2.9, 6.0, 10.8, 6.0, 2.97, 0xd2dcb8);
      b.door('door_tro', 2.9, 2.0, 1.0, Math.PI / 2, 0x3f8a6a, 'tro');
      U.box(2.94, 0.13, 8.0, 0.05, 2.1, 0.9, 0x8a5a3a);                                               // cửa phòng hàng xóm (đóng)
      bed(b, 9.6, 4.9, true, 0xf2c8a8, 'bed_tro', Math.PI);
      U.box(10.35, 0.13, 1.2, 0.7, 1.7, 1.6, 0x8a6a4a, 0x9a7a5a, 0.06); for (const y of [0.6, 1.1]) U.box(10.33, y, 1.2, 0.66, 0.03, 1.5, 0xb99a72, 0xb99a72, 0, true);
      b.collide(10, 0.4, 10.7, 2.0); b.anchor('store_tro', 10.0, 1.0, 1.2, -Math.PI / 2);
      // Góc tắm của phòng trọ: sen treo trên vách ngăn cuối phòng (z = 6), cửa buồng quay ra phía bàn.
      shower(b, 3.7, 5.3, 0, -1, 2.0); b.anchor('wash_tro', 3.7, 1.2, 5.3, 0);
      // ── đồ đạc phòng trọ: kệ đầu giường + đèn, quạt cây, dây phơi đồ, bàn nhỏ có ấm nước, lịch treo tường, móc áo, chiếu ──
      U.box(10.32, 0.13, 5.95, 0.46, 0.42, 0.44, WOODC, shade(WOODC, 1.3), 0.08); b.collide(10.09, 5.73, 10.55, 6.17);
      U.cyl(10.32, 0.55, 5.95, 0.05, 0.06, 0x55585e, 8); U.sph(10.32, 0.7, 5.95, 0.1, 0.09, 0.1, 0xfff0c8, 10);
      U.box(10.32, 0.5, 5.95, 0.3, 0.03, 0.26, 0xe8c98a, 0xf3dca8, 0, true);                          // khăn gấp trên kệ đầu giường
      for (const [sx, sz] of [[3.35, 3.55], [3.35, 1.2]] as const) U.cyl(sx, 0.13, sz, 0.16, 0.04, 0x55585e, 10);   // chân quạt cây
      U.cyl(3.35, 0.17, 3.55, 0.02, 1.15, 0x8a8f96, 6); U.cyl(3.35, 1.32, 3.55, 0.28, 0.06, 0xdfe6ea, 12, 0.28, false);
      U.rod(3.35, 1.15, 3.55, 0.006, 0.55, STEEL, 0.2, Math.PI / 2, 4);                                // lồng quạt + cần
      U.rod(2.94, 2.15, 4.6, 0.008, 2.3, STEEL, 0, Math.PI / 2, 4);                                    // dây phơi đồ dọc vách
      for (let i = 0; i < 3; i++) U.box(2.98, 1.5, 3.9 + i * 0.5, 0.02, 0.55, 0.42, [0xf3f0e8, 0x9fc8e8, 0xf0c8c0][i], undefined, 0.05);
      U.cyl(6.5, 0.83, 5.5, 0.1, 0.14, 0xdfe6ea, 8); U.rod(6.5, 0.99, 5.5, 0.02, 0.14, 0x8a8f96, 0, 0, 5); U.box(6.85, 0.83, 5.5, 0.16, 0.1, 0.12, 0xf3f0e8);  // ấm nước + ly trên bàn thấp
      U.box(2.94, 1.5, 2.4, 0.02, 0.42, 0.34, 0xf7f3e6, 0xffffff, 0.02);                              // lịch treo tường cạnh cửa
      U.box(2.94, 1.72, 2.4, 0.02, 0.06, 0.34, 0xc8102e, 0xc8102e, 0, true);
      U.box(2.94, 1.2, 1.6, 0.02, 0.3, 0.24, 0x8a9096, 0xb9c0c8, 0.05);                                // công tắc + ổ điện
      U.box(7.6, 0.14, 2.4, 1.8, 0.012, 1.1, 0xc9b28a);                                                // chiếu trải giữa phòng
      ceilLight(b, 6.0, 2.96, 2.4);
      b.anchor('fridge_tro', 4.2, 0.13, 0.75, 0);
      U.box(6.5, 0.13, 5.5, 1.1, 0.7, 0.6, 0x8a6a4a, 0xa98a62, 0.1); b.collide(5.95, 5.2, 7.05, 5.8, 0.83);   // bàn thấp 0,7 m
      ceilLight(b, 6.5, 2.96, 3.2, 1.2); ceilLight(b, 1.6, 2.96, 5, 1);
      for (let i = 0; i < 3; i++) b.plant(0.6 + i * 0.5, 0.12, -0.4, R, 0.8);
      break;
    }
    // ── Căn hộ thuê: một phòng ở tầng trệt của khu cao tầng, có bếp riêng và cửa sổ nhìn phố ──
    case 'canho': {
      const di = 10.4, col = 0xefe6d8;
      shell(b, { w, d, di, h1: 3.4, H: 13.2, col, inner: 0xf6efe4, floor: 'tile', opens: [{ x0: 1.2, x1: 4.2, sill: 0.9, top: 2.6 }, { x0: 6.2, x1: 8.0, top: 2.35 }, { x0: 9.4, x1: 11.2, sill: 0.9, top: 2.6 }] });
      bigSign(b, w, 3.5, 'CĂN HỘ AN BÌNH', { bg: '#2a4a6a', fg: '#f3f7ff', sub: 'Cho thuê · 900.000₫/tuần', subFg: '#ffe14d' }, 0.95, 0.8, 100);
      for (let f = 0; f < 3; f++) for (let i = 0; i < 4; i++) { const x1 = w - 1 - i * 2.9, y = 5.4 + f * 2.8; b.glow.quad(x1, y, -0.02, x1 - 1.5, y, -0.02, x1 - 1.5, y + 1.5, -0.02, x1, y + 1.5, -0.02, R.chance(0.45) ? 0xffdf9a : 0x1c2530); }
      b.door('door_canho', 6.2, 0.14, 1.8, 0, 0x5a4a3a, 'canho');
      // hộp thư từng căn + bảng số căn + chuông cửa: chi tiết cho ra dáng chung cư
      for (let i = 0; i < 4; i++) { U.box(8.35 + i * 0.3, 1.15, -0.05, 0.24, 0.34, 0.12, 0xb9c0c8, 0xd4dade, 0.06); U.box(8.35 + i * 0.3, 1.32, -0.12, 0.16, 0.03, 0.02, 0x4a4f56); }
      b.signAt(8.8, 1.72, -0.06, 1.3, 0.26, 'HỘP THƯ', { bg: '#f3f0e8', fg: '#3a4048', border: '#8a8f96' }, 0, -1, 48);
      b.signAt(5.5, 2.05, -0.06, 1.0, 0.3, 'CĂN 102', { bg: '#2a4a6a', fg: '#ffffff' }, 0, -1, 48);
      U.box(5.05, 1.25, -0.05, 0.16, 0.3, 0.08, 0x8a9096, 0xb9c0c8, 0.05);
      U.box(5.05, 1.25, -0.095, 0.07, 0.09, 0.025, 0xf7f3e6, 0xffffff);
      b.anchor('bell_canho', 5.05, 1.25, -0.1, Math.PI);
      // phòng khách: sofa, bàn, tivi, thảm
      U.box(2.6, 0.14, 2.4, 2.6, 0.014, 1.9, 0x8a4a4a);
      sofa(b, 2.6, 2.15, 2.4, 0x5a6a7a, 1);
      U.box(2.6, 0.55, 3.5, 1.2, 0.34, 0.62, WOODC, 0xb98a5a, 0.08); b.collide(2.0, 3.2, 3.2, 3.8, 0.89);   // kệ thấp 0,34 m
      U.box(2.6, 1.15, 0.36, 1.5, 0.86, 0.06, 0x1b1c1f); b.glow.quad(2.6 + 0.7, 1.2, 0.31, 2.6 - 0.7, 1.2, 0.31, 2.6 - 0.7, 1.9, 0.31, 2.6 + 0.7, 1.9, 0.31, 0x2a3a5a);
      // bếp nhỏ bên phải
      counter(b, 9.2, 1.0, 11.7, 1.9, 0x8a6a4a, 0.95);
      U.box(9.9, 0.96, 1.45, 0.5, 0.03, 0.4, STEEL, STEEL, 0, true); U.box(10.9, 0.96, 1.45, 0.42, 0.1, 0.42, 0x2a2c30);
      fridgeModel(U, 11.2, 0.13, 3.1); b.collide(10.7, 2.6, 11.7, 3.6);
      // vách ngăn buồng ngủ + buồng tắm
      partition(b, 0.2, 6.2, 5.0, 6.2, 3.37, 0xe2d8c8); partition(b, 6.6, 6.2, 9.0, 6.2, 3.37, 0xe2d8c8); lintel(b, 5.0, 6.2, 6.6, 6.2, 2.2, 3.37, 0xe2d8c8);
      partition(b, 9.0, 6.2, 9.0, 10.2, 3.37, 0xe2d8c8); lintel(b, 9.0, 10.2, 9.0, 10.4, 2.2, 3.37, 0xe2d8c8);
      bed(b, 2.8, 8.4, true, 0xdfe8f2, 'bed_canho', Math.PI);
      U.box(7.6, 0.13, 9.4, 0.7, 1.9, 1.5, 0x8a6a4a, 0x9a7a5a, 0.06); for (const y of [0.7, 1.25]) U.box(7.58, y, 9.4, 0.66, 0.03, 1.4, 0xb99a72, 0xb99a72, 0, true); b.collide(7.25, 8.6, 7.95, 10.2);
      b.anchor('store_canho', 7.2, 1.0, 9.4, -Math.PI / 2);
      // buồng tắm: khay sen + vách kính
      U.box(10.7, 0.14, 8.6, 1.5, 0.02, 1.6, 0xbfe6f7); U.box(9.96, 1.9, 8.6, 0.04, 0.06, 0.24, STEEL, STEEL, 0, true);
      b.anchor('wash_canho', 10.7, 1.2, 8.6, -Math.PI / 2);
      b.anchor('v_canho', 9.0, 0.13, 4.6, Math.PI);
      ceilLight(b, 2.8, 3.34, 4.2); ceilLight(b, 10.4, 3.34, 1.5, 1); ceilLight(b, 6.0, 3.34, 8.4);
      break;
    }
    // ── Nhà riêng: sân trước, phòng khách có bàn thờ, hai buồng ngủ, bếp sau ──
    case 'nharieng': {
      const di = 10.4, col = 0xf2d9a8;
      shell(b, { w, d, di, h1: 3.3, H: 6.6, col, roof: 0xb5653c, inner: 0xf7f0dc, floor: 'tile', opens: [{ x0: 1.2, x1: 3.4, sill: 1.0, top: 2.55 }, { x0: 5.2, x1: 7.0, top: 2.4 }, { x0: 9.0, x1: 11.2, sill: 1.0, top: 2.55 }] });
      L.quad(w + 0.1, 3.42, -0.4, -0.1, 3.42, -0.4, -0.1, 3.95, 5.5, w + 0.1, 3.95, 5.5, 0xb5653c);
      b.signAt(6.1, 2.62, -0.06, 1.7, 0.4, 'NHÀ SỐ 12', { bg: '#ffffff', fg: '#1e4a6a', border: '#1e4a6a' }, 0, -1, 44);
      b.door('door_nharieng', 5.2, 0.14, 1.8, 0, 0x8a5a32, 'nharieng');
      U.box(4.7, 1.25, -0.05, 0.14, 0.26, 0.07, 0xeae6dc, 0xf7f5ef, 0.04);
      U.box(4.7, 1.25, -0.09, 0.06, 0.08, 0.02, 0xffffff, 0xffffff);
      b.anchor('bell_nharieng', 4.7, 1.25, -0.1, Math.PI);
      for (let i = 0; i < 3; i++) b.plant(0.9 + i * 0.45, 0.12, -0.45, R, 0.8);
      // sân gạch + xe máy + kệ giày
      U.box(7.4, 0.135, 1.1, 2.8, 0.012, 2.0, 0xd9cbb0);
      U.box(8.2, 0.13, 1.4, 0.55, 0.95, 1.9, 0x8a2a2a, 0x9a3a3a, 0.14); b.collide(7.9, 0.45, 8.5, 2.35); U.box(8.2, 0.55, 1.4, 0.6, 0.2, 1.6, 0x2a2c30);
      U.box(4.6, 0.13, 0.55, 1.2, 0.3, 0.35, WOODC, 0xb98a5a, 0.06);
      // phòng khách: bộ ghế + tivi + bàn thờ
      U.box(2.6, 0.14, 3.0, 2.8, 0.014, 2.2, 0x8a4a4a);
      for (const [x, z] of [[1.6, 2.6], [3.6, 2.6]] as const) sofa(b, x, z, 0.95, 0x6a4a2a, 1, 0.85);
      U.box(2.6, 0.5, 4.0, 1.2, 0.3, 0.6, WOODC, 0xb98a5a, 0.08);
      U.box(11.2, 1.2, 3.0, 0.06, 0.9, 1.4, 0x1b1c1f); b.glow.quad(11.14, 1.25, 3.6, 11.14, 1.25, 2.4, 11.14, 2.0, 2.4, 11.14, 2.0, 3.6, 0x2a3a5a);
      // bàn thờ nhỏ sát vách sau
      U.box(2.2, 1.05, 10.1, 1.7, 0.55, 0.45, 0x7a2a22, 0x9a3a2a, 0.06); U.box(2.2, 0.7, 10.1, 1.5, 0.35, 0.35, WOODC, WOODC, 0); U.box(2.2, 1.62, 10.1, 0.22, 0.16, 0.22, 0xd9b84a);
      // vách: buồng ngủ trái, buồng tắm phải
      partition(b, 0.2, 6.4, 4.6, 6.4, 3.27, 0xe9dcc0); partition(b, 6.0, 6.4, 8.6, 6.4, 3.27, 0xe9dcc0); lintel(b, 4.6, 6.4, 6.0, 6.4, 2.2, 3.27, 0xe9dcc0);
      partition(b, 8.6, 4.6, 8.6, 10.2, 3.27, 0xe9dcc0); lintel(b, 8.6, 4.6, 8.6, 6.0, 2.2, 3.27, 0xe9dcc0);
      bed(b, 2.4, 8.6, true, 0xf2c8a8, 'bed_nharieng', Math.PI);
      U.box(6.6, 0.13, 9.6, 0.7, 1.9, 1.5, 0x8a6a4a, 0x9a7a5a, 0.06); b.collide(6.25, 8.8, 6.95, 10.4);
      b.anchor('store_nharieng', 6.6, 1.0, 9.6, -Math.PI / 2);
      U.box(10.6, 0.14, 8.4, 1.6, 0.02, 1.8, 0xbfe6f7); U.box(9.86, 1.9, 8.4, 0.04, 0.06, 0.24, STEEL, STEEL, 0, true);
      b.anchor('wash_nharieng', 10.6, 1.2, 8.4, -Math.PI / 2);
      b.anchor('v_nharieng', 7.9, 0.13, 1.6, Math.PI);
      ceilLight(b, 2.8, 3.24, 3.4); ceilLight(b, 4.4, 3.24, 8.6); ceilLight(b, 10.2, 3.24, 7.2, 1);
      break;
    }
    // ── Cửa hàng kiêm nhà ở: mặt tiền bán hàng, phía sau là chỗ ở ──
    case 'cuahang': {
      const di = 10.4, col = 0xe8dcc8;
      shell(b, { w, d, di, h1: 3.4, H: 8.4, col, inner: 0xf3ead9, floor: 'tile', opens: [{ x0: 0.6, x1: 5.6, top: 2.85 }, { x0: 7.0, x1: 8.6, top: 2.35 }] });
      bigSign(b, w, 3.45, 'TẠP HOÁ BÌNH AN', { bg: '#1e7a4a', fg: '#fff7c2', sub: 'Bán buôn bán lẻ · Mở 6h–21h', subFg: '#ffffff' }, 0.95, 0.8, 100);
      b.awning(0.4, 5.8, 2.9, 1.2, 0x2f8fd5, 0xf7f3e6, -0.04);
      b.door('door_cuahang', 7.0, 0.14, 1.6, 0, 0x3f8a6a, 'cuahang');
      U.box(6.55, 1.25, -0.05, 0.14, 0.26, 0.07, 0xeae6dc, 0xf7f5ef, 0.04);
      U.box(6.55, 1.25, -0.09, 0.06, 0.08, 0.02, 0xffffff, 0xffffff);
      b.anchor('bell_cuahang', 6.55, 1.25, -0.1, Math.PI);
      // tầng trên: dãy cửa sổ + gờ tầng cho bớt mảng tường trống
      U.box(w / 2, 3.62, -0.03, w - 0.1, 0.14, 0.1, 0xd8cbb4, 0xe6dcc8, 0.05);
      for (let i = 0; i < 3; i++) {
        const wx = 1.6 + i * 3.6;
        U.box(wx, 4.2, -0.05, 1.5, 1.25, 0.06, 0x2a3a4a); U.box(wx, 4.14, -0.06, 1.65, 0.06, 0.1, 0xe6dcc8);
        U.box(wx, 4.2, -0.07, 0.06, 1.25, 0.05, 0xe6dcc8); U.box(wx, 4.82, -0.07, 1.5, 0.05, 0.05, 0xe6dcc8);
      }
      // quầy bán + kệ hàng hai bên
      counter(b, 1.8, 2.4, 5.4, 3.2, 0x8a6a4a, 1.05);
      U.box(3.6, 1.06, 2.8, 3.4, 0.05, 0.7, 0xd9c38a, 0xe9d8a8, 0.05);
      for (let i = 0; i < 5; i++) U.box(2.2 + i * 0.62, 1.11, 2.8, 0.42, 0.12, 0.5, [0xd9463c, 0xe9c23a, 0x3fae5a, 0x2f8fd5, 0xc98a4a][i], undefined, 0.1);
      for (const [k, y] of [[0, 0.35], [1, 0.95], [2, 1.55]] as const) { const sx = 0.4, wx = 3.6; U.box(wx, y + 0.13, 1.0, 4.6, 0.04, 0.5, 0xb9a88a, 0xc9b89a, 0, true); for (let i = 0; i < 6; i++) U.box(sx + i * 0.72, y + 0.19, 1.0, 0.34, 0.22, 0.34, [0xe9c23a, 0xd9603a, 0x3fae5a, 0x2f8fd5, 0xf3f0e8, 0xc98a4a][(i + k) % 6], undefined, 0.08); }
      b.collide(1.0, 0.7, 6.2, 1.3);
      // phía sau: vách ngăn, buồng ngủ + bếp + buồng tắm
      partition(b, 0.2, 5.6, 4.4, 5.6, 3.37, 0xe2d8c0); partition(b, 5.8, 5.6, 9.8, 5.6, 3.37, 0xe2d8c0); lintel(b, 4.4, 5.6, 5.8, 5.6, 2.2, 3.37, 0xe2d8c0);
      partition(b, 6.4, 5.6, 6.4, 10.2, 3.37, 0xe2d8c0);
      bed(b, 2.0, 8.4, true, 0xf2e0c0, 'bed_cuahang', Math.PI);
      counter(b, 7.0, 8.2, 9.8, 9.1, 0xb9c0c8, 0.95);
      U.box(7.6, 0.96, 8.65, 0.5, 0.03, 0.4, STEEL, STEEL, 0, true); U.box(8.9, 0.96, 8.65, 0.42, 0.1, 0.42, 0x2a2c30);
      U.box(5.0, 0.13, 9.6, 0.7, 1.9, 1.4, 0x8a6a4a, 0x9a7a5a, 0.06); b.collide(4.65, 8.9, 5.35, 10.3);
      b.anchor('store_cuahang', 5.0, 1.0, 9.6, -Math.PI / 2);
      U.box(8.8, 0.14, 6.6, 1.4, 0.02, 1.4, 0xbfe6f7); U.box(8.16, 1.9, 6.6, 0.04, 0.06, 0.24, STEEL, STEEL, 0, true);
      b.anchor('wash_cuahang', 8.8, 1.2, 6.6, -Math.PI / 2);
      b.anchor('v_cuahang', 8.6, 0.13, 1.4, Math.PI);
      ceilLight(b, 3.2, 3.34, 1.8, 1.6); ceilLight(b, 3.0, 3.34, 8.0); ceilLight(b, 8.4, 3.34, 8.6, 1.2);
      break;
    }
    case 'eatery': {
      const di = 10.6, col = 0xf2d98c;
      shell(b, { w, d, di, h1: 3.3, H: 6.5, col, inner: 0xf7efd0, floor: 'tile', opens: [{ x0: 0.8, x1: 11.2, top: 2.8 }] });
      bigSign(b, w, 3.35, 'QUÁN CƠM BÀ TƯ', { bg: '#c8102e', fg: '#ffe14d', sub: 'Cơm bình dân · Canh chua · Thịt kho', subFg: '#ffffff' }, 1.05, 0.85, 110);
      b.awning(0.6, 11.4, 2.95, 1.5, 0xe2402f, 0xf7f3e6, -0.05);
      for (const [x, z] of [[2.2, 1.8], [5.0, 1.8], [2.2, 4.4], [5.0, 4.4]] as const) {
        U.box(x, 0.68, z, 1.1, 0.04, 0.7, STEEL, 0xe6eaee, 0, true); for (const sx of [-1, 1]) U.box(x + sx * 0.45, 0.13, z, 0.04, 0.55, 0.5, 0x8a8f96);
        for (const [sx, sz] of [[-0.35, -0.62], [0.35, -0.62], [-0.35, 0.62], [0.35, 0.62]] as const) plasticStool(U, x + sx, 0.13, z + sz, R.pick([0xd9463c, 0x2f8fd5]), 0.42);
        b.collide(x - 0.55, z - 0.35, x + 0.55, z + 0.35);
      }
      b.anchor('seat_eatery', 2.55, 0.5, 1.18, 0);
      counter(b, 7, 5.0, 11.2, 5.7, 0xb9c0c8, 0.95); for (let i = 0; i < 5; i++) U.box(7.5 + i * 0.8, 0.95, 5.35, 0.6, 0.08, 0.5, [0x9a5a2a, 0x3f8a3a, 0xd9603a, 0xe9c23a, 0xc98a4a][i], undefined, 0.2);
      U.box(9.1, 1.03, 5.1, 4.0, 0.16, 0.02, 0xcfe6f2); b.anchor('v_eatery', 9.1, 0.13, 6.4, Math.PI);   // tấm chắn thấp để vẫn thấy mặt Bà Tư
      partition(b, 0.2, 7.3, 1.2, 7.3, 3.27, 0xe9dfb8); partition(b, 2.4, 7.3, 11.8, 7.3, 3.27, 0xe9dfb8); lintel(b, 1.2, 7.3, 2.4, 7.3, 2.3, 3.27, 0xe9dfb8);
      // bếp + bồn rửa chén
      counter(b, 3.6, 9.7, 11.6, 10.4, 0xb9c0c8, 0.9); U.box(5.6, 0.86, 10.05, 1.2, 0.05, 0.56, 0x6a7a86, 0x55626c); U.box(5.6, 1.0, 10.36, 0.04, 0.3, 0.04, STEEL); U.box(5.6, 1.28, 10.24, 0.04, 0.04, 0.26, STEEL, STEEL, 0, true);
      for (let i = 0; i < 6; i++) U.cyl(4.3, 0.9 + i * 0.02, 10.05, 0.14, 0.015, 0xf7f7f2, 10);
      potModel(U, 9.2, 0.9, 10.05, 1.3); potModel(U, 10.4, 0.9, 10.05, 1.0);
      b.anchor('sink', 5.6, 0.92, 10.05, 0);
      for (const z of [3, 8.8]) ceilLight(b, 6, 3.26, z, 2.4);
      b.shutter('eatery', 0.8, 11.2, 0.1, 2.8);
      break;
    }
    case 'kiosk': case 'pawn': case 'pharmacy': {
      const k = l.kind, di = 3.6;
      const cfg = k === 'kiosk' ? { col: 0xf4c7b8, sign: 'TẠP HOÁ CÔ BA', st: { bg: '#ffd400', fg: '#c8102e', sub: 'Gạo · Mắm muối · Than · Gas · Nước đá', subFg: '#7a0f1e' }, shop: 'kiosk' }
        : k === 'pawn' ? { col: 0xc9c2b2, sign: 'CẦM ĐỒ CHÚ LÂM', st: { bg: '#2a2a2e', fg: '#ffcf5a', sub: 'Thu mua đồ cũ · Giá cao', subFg: '#ffffff' }, shop: 'pawn' }
        : { col: 0xe9f3ee, sign: 'NHÀ THUỐC AN TÂM', st: { bg: '#1e7a3c', fg: '#ffffff', sub: 'Thuốc tây · Bông băng', subFg: '#d9ffe6' }, shop: 'pharmacy' };
      shell(b, { w, d, di, h1: 3.1, H: k === 'pawn' ? 6.3 : 6.8, col: cfg.col, inner: 0xe9e2d0, floor: 0xb0a898, opens: [{ x0: 0.4, x1: w - 0.4, top: 2.6 }] });
      bigSign(b, w, 3.05, cfg.sign, cfg.st as SignStyle, 0.9, 0.92, 96);
      if (k !== 'pharmacy') b.awning(0.3, w - 0.3, 2.75, 1.2, k === 'kiosk' ? 0x2f8fd5 : 0x6a7a8a, 0xf7f3e6, -0.05);
      for (let i = 0; i < 2; i++) b.glow.quad(w - 0.8 - i * (w / 2 - 0.2), 4.2, -0.02, w - 2.2 - i * (w / 2 - 0.2), 4.2, -0.02, w - 2.2 - i * (w / 2 - 0.2), 5.6, -0.02, w - 0.8 - i * (w / 2 - 0.2), 5.6, -0.02, i ? 0xffd98a : 0x1c2530);
      const cw = w - 0.9;
      U.box(w / 2, 0.13, 0.75, cw, 0.72, 0.6, 0x8a6a4a, 0xb99a72, 0.12); b.collide(0.4, 0.4, w - 0.4, 1.4, 0.85);   // quầy thấp 0,72 m
      shelfUnit(b, 0.3, di - 0.75, w - 0.3, di - 0.25, 2.2, 0x8a6a4a, R);
      b.anchor('v_' + cfg.shop, w / 2, 0.13, 2.1, Math.PI);
      if (k === 'kiosk') {
        U.box(w / 2, 0.85, 1.12, cw, 0.3, 0.36, 0x8a6a4a, 0xb99a72, 0.1);
        // 13 ô trên quầy dài 5,1 m: hàng trước 7 ô + hàng sau 6 ô. Bước 0,78 m để biển giá 0,5 m không chồng nhau;
        // ô cuối hàng trước là nước tăng lực Shapi, chỗ khách hay đứng chờ tính tiền.
        for (let i = 0; i < 7; i++) display(b, U, 'kiosk', i, 0.72 + i * 0.78, 0.85, 0.66, R);
        for (let i = 0; i < 6; i++) display(b, U, 'kiosk', 7 + i, 0.72 + i * 0.78, 1.15, 1.12, R, [0, -1]);
        for (let i = 0; i < 5; i++) U.box(0.7 + i * 1.1, 2.3, 0.35, 0.3, 0.26, 0.05, [0xe2402f, 0xf5c531, 0x3fae5a, 0x2f8fd5, 0xe86f9a][i], undefined, 0, true);
      } else if (k === 'pharmacy') { display(b, U, 'pharmacy', 0, w / 2 + 1.2, 0.85, 0.72, R); U.box(w / 2 - 1, 0.85, 0.75, 0.5, 0.4, 0.3, 0xffffff, 0x1e7a3c); }
      else { for (let i = 0; i < 6; i++) U.box(0.9 + i * 1.05, 0.85, 0.75, 0.3, R.range(0.1, 0.3), 0.25, R.pick([0xd9b84a, 0x4a5a6a, 0x8a5a3a, 0xdfe6ea]), undefined, 0.1); for (let i = 0; i < 9; i++) U.box(0.7 + i * 0.8, 0.98, 0.5, 0.03, 1.6, 0.03, 0x55585e); }
      ceilLight(b, w / 2, 3.06, 1.8, 1.4);
      b.shutter(cfg.shop, 0.4, w - 0.4, 0.1, 2.6);
      break;
    }
    case 'barber': {
      // Tiệm hớt tóc Bảy Kéo ở Khu Dân Cư: không gian sáng sủa, ghế cắt tóc giữa tiệm, gương lớn áp tường, kệ đồ nghề và băng ghế khách chờ.
      const di = 5.4, U = b.unlit;
      shell(b, { w, d, di, h1: 3.1, H: 6.5, col: 0xdbe9f4, inner: 0xf6f3ea, floor: 'tile', opens: [{ x0: 0.45, x1: w - 0.45, top: 2.6 }] });
      bigSign(b, w, 3.05, 'HỚT TÓC BẢY KÉO', { bg: '#20304a', fg: '#f7e9a0', border: '#c8102e', sub: 'Cắt tóc · Nhuộm · Tạo kiểu · 15.000₫', subFg: '#ffffff' }, 0.9, 0.92, 96);
      b.awning(0.3, w - 0.3, 2.75, 1.15, 0x20304a, 0xf7f3e6, -0.05);
      for (let i = 0; i < 2; i++) b.glow.quad(w - 0.8 - i * (w / 2 - 0.2), 4.2, -0.02, w - 2.2 - i * (w / 2 - 0.2), 4.2, -0.02, w - 2.2 - i * (w / 2 - 0.2), 5.6, -0.02, w - 0.8 - i * (w / 2 - 0.2), 5.6, -0.02, i ? 0xffd98a : 0x1c2530);
      // Đèn xoay xanh-đỏ-trắng đặc trưng tiệm cắt tóc gắn trụ mặt tiền
      U.cyl(0.23, 1.25, -0.16, 0.08, 0.05, 0xb9c0c8, 8);
      U.cyl(0.23, 1.302, -0.16, 0.066, 0.48, 0xf7f7f2, 8);
      U.cyl(0.23, 1.37, -0.16, 0.072, 0.1, 0xd9463c, 8);
      U.cyl(0.23, 1.57, -0.16, 0.072, 0.1, 0x2f6fb5, 8);
      U.cyl(0.23, 1.784, -0.16, 0.08, 0.05, 0xb9c0c8, 8);
      // Bàn kệ đồ nghề + gương lớn phía trong (kéo, lược, tông đơ, bình xịt, thuốc nhuộm)
      U.box(1.85, 0.13, 4.55, 1.8, 0.78, 0.46, 0x6a4a32, 0xd9d2c2, 0.08);
      for (let i = 0; i < 3; i++) U.box(1.25 + i * 0.14, 0.915, 4.48, 0.03, 0.02, 0.18, i % 2 ? 0xc9ced4 : 0xd9463c, undefined, 0, true);
      U.box(1.75, 0.915, 4.48, 0.07, 0.035, 0.18, 0x2a2e3a, undefined, 0, true);
      U.cyl(2.1, 0.915, 4.48, 0.045, 0.16, 0x2f8fd5, 7);
      U.cyl(2.26, 0.915, 4.52, 0.04, 0.14, 0xd9463c, 7);
      U.cyl(2.42, 0.915, 4.48, 0.05, 0.18, 0x3fae5a, 7);
      U.box(1.85, 1.05, 5.12, 1.68, 1.16, 0.04, 0x6a4a32, 0x8a6a4a, 0.04);
      U.box(1.85, 1.11, 5.07, 1.54, 1.04, 0.02, 0xcfe0ea, 0xe8f3fa, 0.02);
      b.collide(0.9, 4.28, 2.8, 4.85);
      // Ghế cắt tóc ở giữa tiệm: đế sắt, trụ crôm, đệm da đỏ đô, tựa lưng có gối đầu, tay vịn
      const cx = 1.85, cz = 2.65;
      U.box(cx, 0.132, cz, 0.46, 0.05, 0.46, 0x3a3c42, 0x4a4c52, 0.03, true);
      U.cyl(cx, 0.184, cz, 0.055, 0.39, 0x9aa0a6, 8);
      U.box(cx, 0.576, cz, 0.52, 0.1, 0.48, 0x7d2f34, 0x9a3d42, 0.05);
      U.box(cx, 0.678, cz - 0.02, 0.46, 0.018, 0.42, 0xf3f4f6, 0xffffff, 0.02);
      U.box(cx, 0.68, cz + 0.21, 0.48, 0.44, 0.08, 0x7d2f34, 0x9a3d42, 0.04);
      U.cyl(cx, 1.125, cz + 0.21, 0.11, 0.09, 0x5c2126, 8, 0.09);
      for (const sx of [-0.29, 0.29]) { U.cyl(cx + sx, 0.58, cz - 0.02, 0.024, 0.24, 0x9aa0a6, 6); U.box(cx + sx, 0.822, cz - 0.02, 0.055, 0.038, 0.32, 0xb9c0c6); }
      U.box(cx, 0.28, cz - 0.36, 0.34, 0.035, 0.2, 0x9aa0a6);
      b.collide(cx - 0.34, cz - 0.34, cx + 0.34, cz + 0.34);
      b.anchor('hot_toc_ghe', cx, 0.66, cz, Math.PI);
      b.anchor('v_hot_toc', cx + 0.95, 0.13, cz + 0.05, Math.PI);
      // Bảng giá treo tường + ghế nhựa khách ngồi chờ + tủ khăn bên phải
      b.signAt(w - 1.45, 1.65, 5.1, 1.85, 0.56, 'BẢNG GIÁ HỚT TÓC', { bg: '#fff7d6', fg: '#20304a', border: '#c8102e', sub: 'Cắt gọn 15.000₫ · Nhuộm 10–30K', subFg: '#7a0f1e' }, 0, -1, 48);
      for (let i = 0; i < 3; i++) plasticStool(U, w - 0.68, 0.13, 1.4 + i * 0.8, i % 2 ? 0x2f8fd5 : 0xd9463c, 0.38);
      U.box(w - 0.75, 0.13, 4.45, 0.7, 0.85, 0.42, 0x8a6a4a, 0xa98a62, 0.08);
      U.box(w - 0.75, 0.985, 4.45, 0.46, 0.14, 0.3, 0xf3f4f6, 0xffffff, 0.04);
      b.collide(w - 1.15, 4.2, w - 0.35, 4.7);
      ceilLight(b, w / 2, 3.06, 2.5, 1.6);
      b.shutter('hot_toc', 0.45, w - 0.45, 0.1, 2.6);
      break;
    }
    case 'thoitrang': {
      // Tiệm quần áo Cô Ngọc — dọn từ sạp vải trong chợ vào căn nhà mặt tiền: có cửa cuốn, biển hiệu,
      // giá treo áo dọc hai bên, bàn gấp đồ + kính + giày, và một tấm gương lớn cho khách ngắm.
      const di = 7.4, U = b.unlit, col = 0xe7c9c0;
      shell(b, { w, d, di, h1: 3.2, H: 6.9, col, inner: 0xf7efe4, floor: 'tile', opens: [{ x0: 0.5, x1: w - 0.5, top: 2.65 }] });
      bigSign(b, w, 3.15, 'QUẦN ÁO CÔ NGỌC', { bg: '#7a0f2e', fg: '#ffe9c9', border: '#f5c531', sub: 'Áo · Quần · Giày dép · Kính — 12.000₫ trở lên', subFg: '#f7d9a8' }, 0.95, 0.9, 100);
      b.awning(0.3, w - 0.3, 2.82, 1.25, 0x7a0f2e, 0xf7e9c9, -0.05);
      for (let i = 0; i < 2; i++) b.glow.quad(w - 0.9 - i * (w / 2 - 0.25), 4.3, -0.02, w - 2.3 - i * (w / 2 - 0.25), 4.3, -0.02, w - 2.3 - i * (w / 2 - 0.25), 5.5, -0.02, w - 0.9 - i * (w / 2 - 0.25), 5.5, -0.02, i ? 0xffd98a : 0x1c2530);
      const shirtCols = [0xc8442f, 0xd8b13a, 0x2f8fd5, 0x3fae5a, 0xe9e5da, 0xd8799c, 0x7a5ec4, 0x3a3f4a];
      // giá treo áo bên trái: hai cột + thanh ngang dọc theo chiều sâu
      const gx = 1.15, gz0 = 2.0, gz1 = 5.6;
      for (const z of [gz0, gz1]) { U.cyl(gx, 0.86, z, 0.03, 1.5, 0x9aa0a6, 8); U.box(gx, 0.15, z, 0.32, 0.06, 0.32, 0x6a6e74); }
      U.rod(gx, 1.6, (gz0 + gz1) / 2, 0.025, gz1 - gz0, 0xb9c0c6, Math.PI / 2, 0, 6);
      for (let i = 0; i < 8; i++) {
        const z = gz0 + 0.35 + i * 0.42, c2 = shirtCols[i];
        U.cyl(gx, 1.55, z, 0.006, 0.1, 0xc9ced4, 4, 0.06);
        U.box(gx, 1.34, z, 0.04, 0.3, 0.17, c2, c2, 0.02, true);
        U.box(gx, 1.47, z, 0.05, 0.05, 0.24, c2);
        for (const dz of [-0.095, 0.095]) U.box(gx, 1.4, z + dz, 0.032, 0.12, 0.04, shade(c2, 0.9));
        U.box(gx, 1.17, z, 0.035, 0.025, 0.15, shade(c2, 0.78));
      }
      b.collide(gx - 0.22, gz0 - 0.1, gx + 0.22, gz1 + 0.1);
      // giá thứ hai bên phải, sát tường
      const gx2 = w - 1.15;
      for (const z of [gz0, gz1]) { U.cyl(gx2, 0.86, z, 0.03, 1.5, 0x9aa0a6, 8); U.box(gx2, 0.15, z, 0.32, 0.06, 0.32, 0x6a6e74); }
      U.rod(gx2, 1.6, (gz0 + gz1) / 2, 0.025, gz1 - gz0, 0xb9c0c6, Math.PI / 2, 0, 6);
      for (let i = 0; i < 8; i++) {
        const z = gz0 + 0.35 + i * 0.42, c2 = shirtCols[(i + 4) % shirtCols.length];
        U.cyl(gx2, 1.55, z, 0.006, 0.1, 0xc9ced4, 4, 0.06);
        U.box(gx2, 1.34, z, 0.04, 0.3, 0.17, c2, c2, 0.02, true);
        U.box(gx2, 1.47, z, 0.05, 0.05, 0.24, c2);
        U.box(gx2, 1.17, z, 0.035, 0.025, 0.15, shade(c2, 0.78));
      }
      b.collide(gx2 - 0.22, gz0 - 0.1, gx2 + 0.22, gz1 + 0.1);
      // bàn gấp đồ ở giữa, chồng áo + khay kính
      const tx = w / 2, tz = 4.0;
      U.box(tx, 0.62, tz, 1.5, 0.06, 0.9, 0xd9dee3, 0xeef1f4, 0.02, true);
      for (const sx of [-0.66, 0.66]) for (const sz of [-0.38, 0.38]) U.box(tx + sx, 0.32, tz + sz, 0.05, 0.6, 0.05, 0x9aa0a6);
      for (let i = 0; i < 4; i++) U.box(tx - 0.4 + (i % 2) * 0.42, 0.68 + Math.floor(i / 2) * 0.06, tz - 0.1 + (i % 2) * 0.18, 0.34, 0.055, 0.26, shirtCols[(i + 2) % shirtCols.length]);
      U.box(tx + 0.42, 0.68, tz + 0.28, 0.42, 0.035, 0.26, 0x2a2e3a);
      for (let i = 0; i < 3; i++) for (const sx of [-0.06, 0.06]) U.box(tx + 0.28 + i * 0.14 + sx, 0.706, tz + 0.28, 0.08, 0.045, 0.02, i ? 0x1b1c1f : 0x6a4a32);
      b.collide(tx - 0.78, tz - 0.48, tx + 0.78, tz + 0.48);
      // khay giày dưới đất + tấm gương lớn áp tường cuối
      U.box(w / 2, 0.14, di - 1.0, 2.4, 0.09, 0.6, 0xd9dee3, 0xeef1f4, 0.02, true);
      const shoeCols = [0x2a2e3a, 0xe9e5da, 0xc8442f];
      for (let i = 0; i < 3; i++) for (const sx of [-0.08, 0.09]) {
        U.box(w / 2 - 0.7 + i * 0.7 + sx, 0.21, di - 1.0, 0.12, 0.06, 0.28, shoeCols[i]);
        U.box(w / 2 - 0.7 + i * 0.7 + sx, 0.27, di - 1.06, 0.11, 0.07, 0.17, shade(shoeCols[i], 0.78));
      }
      b.collide(w / 2 - 1.25, di - 1.35, w / 2 + 1.25, di - 0.65);
      U.box(w / 2 + 1.4, 1.15, di - 0.22, 1.5, 1.9, 0.06, 0x8a6a4a, 0xb99a72, 0.04);
      U.box(w / 2 + 1.4, 1.18, di - 0.28, 1.36, 1.76, 0.02, 0xcfe0ea, 0xe8f3fa, 0.02);
      b.signAt(w / 2 - 1.35, 1.6, di - 0.2, 1.6, 0.5, 'BẢNG GIÁ', { bg: '#fff7d6', fg: '#7a0f2e', border: '#c8102e', sub: 'Áo 25–30K · Quần 18–24K · Giày 12–45K', subFg: '#7a0f1e' }, 0, -1, 52);
      for (const z of [2.2, 5.4]) ceilLight(b, w / 2, 3.16, z, 2.2);
      b.anchor('v_thoi_trang', w / 2 + 0.55, 0.13, 2.5, Math.PI);   // cô đứng sau bàn, quay ra cửa
      b.anchor('thoi_trang_gia', w / 2, 0.13, 3.35, Math.PI);        // chỗ khách đứng lựa đồ
      b.shutter('thoi_trang', 0.5, w - 0.5, 0.1, 2.65);
      break;
    }
    case 'net': {
      // Quán net kiểu xóm lao động: trong tối, máy CRT sáng rực, quạt trần quay, bảng giá dán ngay cửa.
      const di = 9.4, U = b.unlit, dark = 0x2e333a;
      shell(b, { w, d, di, h1: 3.5, H: 7.0, col: 0xd8d1c0, inner: 0x3c424a, floor: 0x7d776a, ceil: 0x353b42, opens: [{ x0: 3.5, x1: 5.6, top: 2.5 }, { x0: 0.7, x1: 3.0, sill: 1.0, top: 2.3 }] });
      bigSign(b, w, 3.2, 'QUÁN NET HẢI ANH', { bg: '#16283f', fg: '#ffd24d', sub: 'Chơi game · Lướt web · 3.000₫ một giờ', subFg: '#8fe6ff', border: '#ffd24d' }, 0.95, 0.95, 104);
      b.awning(0.3, w - 0.3, 2.62, 1.1, 0x1d3a55, 0xe9e4d6, -0.05);
      // Bảng giờ mở cửa + tờ poster giải đấu dán bên hông cửa
      // Hai bảng nhỏ dán hai bên cửa: giờ mở cửa và giá giờ
      b.signAt(6.6, 1.2, -0.03, 1.7, 0.42, 'MỞ 6H — 23H', { bg: '#f7f3e6', fg: '#1d3a55', border: '#1d3a55' }, 0, -1, 50);
      b.signAt(8.3, 1.22, -0.03, 1.5, 0.78, '3.000₫/GIỜ', { bg: '#ffd400', fg: '#c8102e', sub: 'Trả trước · sạc nhờ 2.000₫', subFg: '#7a0f1e', border: '#c8102e' }, 0, -1, 54);
      // Khung cửa ra vào
      U.box(3.44, 1.32, 0.16, 0.14, 2.5, 0.16, 0xb9b2a4, 0x8f887c, 0.03);
      U.box(5.66, 1.32, 0.16, 0.14, 2.5, 0.16, 0xb9b2a4, 0x8f887c, 0.03);
      U.box(4.55, 2.52, 0.16, 2.36, 0.12, 0.16, 0xb9b2a4, 0x8f887c, 0.03);
      U.box(4.55, 0.12, 0.16, 2.36, 0.03, 0.3, 0x8f887c, 0x6f6a60);
      // Ô cửa sổ có song sắt, nhìn vô thấy dãy máy sáng đèn
      for (let i = 0; i < 5; i++) U.box(0.86 + i * 0.54, 1.62, 0.13, 0.05, 1.2, 0.05, 0x9aa0a6, 0xc2c8ce);
      U.box(1.85, 1.02, 0.13, 2.34, 0.06, 0.08, 0xc2c8ce, 0xd8dde2);
      U.box(1.85, 2.24, 0.13, 2.34, 0.06, 0.08, 0xc2c8ce, 0xd8dde2);
      // Quầy thu tiền bên trái cửa
      U.box(1.75, 0.13, 0.95, 2.5, 0.9, 0.62, 0x6a5140, 0x8a6a4a, 0.1);
      U.box(1.75, 1.06, 0.95, 2.62, 0.06, 0.74, 0xc7ac86, 0xe0cbaa, 0.08);
      U.box(0.95, 1.12, 0.95, 0.34, 0.1, 0.26, 0x3a3f46, 0x5a6068);            // két tiền
      U.box(2.45, 1.13, 0.82, 0.3, 0.08, 0.2, 0xe8e2d2, 0xc9c2b2);              // xấp thẻ máy
      for (let i = 0; i < 4; i++) U.box(2.45, 1.18 + i * 0.02, 0.82, 0.28, 0.012, 0.18, [0xffd24d, 0x8fe6ff, 0xe86f9a, 0xf5f2ea][i]);
      U.box(3.02, 1.32, 0.95, 0.3, 0.3, 0.06, 0xe9e4d6, 0xc9c2b2, 0.03);        // bảng giá dựng quầy
      b.signAt(3.02, 1.47, 0.99, 0.28, 0.26, '3K/1H', { bg: '#ffd400', fg: '#c8102e', border: '#c8102e' }, 0, 1, 40);
      b.collide(0.5, 0.62, 3.05, 1.3);
      // Tủ kem nước ngọt sát cửa bên phải
      fridgeModel(U, 8.55, 0.13, 1.15);
      b.collide(8.2, 0.82, 8.9, 1.48);
      U.box(8.55, 0.5, 0.845, 0.5, 1.0, 0.01, 0x9fe0f2, undefined, 0, true);
      // Hai dãy bàn máy: kê sát tường, người ngồi quay lưng ra giữa
      const seats = [2.9, 4.3, 5.7, 7.1, 8.5];
      const screenCols = [0xff9a1f, 0x2f8fe0, 0xd83b6a, 0x35b06a, 0xe8c22a];
      for (const side of [0, 1]) {
        const bx0 = side ? 8.15 : 0.35, bx1 = side ? 9.15 : 1.35;
        U.box((bx0 + bx1) / 2, 0.13, 6.0, bx1 - bx0, 0.72, 6.9, 0x6a5140, 0x8a6a4a, 0.1);
        U.box((bx0 + bx1) / 2, 0.87, 6.0, bx1 - bx0 + 0.08, 0.06, 6.98, 0xc7ac86, 0xe0cbaa, 0.06);
        b.collide(bx0 - 0.06, 2.5, bx1 + 0.06, 9.4);
        seats.forEach((sz, i) => {
          const mx = side ? 8.62 : 0.88, facing = side ? -1 : 1, broken = side === 1 && i === 2;
          U.box(mx, 1.2, sz, 0.5, 0.4, 0.46, 0xc6c3b4, 0x9a978c, 0.06);                        // thùng máy CRT
          U.box(mx + facing * 0.09, 1.2, sz, 0.32, 0.36, 0.4, 0xbdbab0, 0x8f8c81, 0.03);        // đuôi thùng
          U.box(mx, 0.96, sz - 0.06, 0.46, 0.05, 0.34, 0x8a877c, 0x6f6c62);                     // đế máy
          // Màn hình là quad phát sáng: thứ tự đỉnh quyết định mặt nào nhìn thấy được (một mặt), nên phải lật theo hướng bàn.
          const zA = sz - 0.17, zB = sz + 0.17, X = mx + facing * 0.265, scol = screenCols[(i + side * 2) % screenCols.length];
          if (!broken) {
            U.box(mx + facing * 0.252, 1.2, sz, 0.03, 0.34, 0.42, 0x2b2d31, 0x1c1e21, 0.02);          // viền đen quanh màn hình
            U.box(X, 1.2, sz, 0.012, 0.28, 0.36, scol, shade(scol, 0.85), 0.01);                          // mặt kính sáng
            const zc = sz - 0.155, zd = sz + 0.155, Xg = X + facing * 0.012;
            if (facing > 0) b.glow.quad(Xg, 1.08, zd, Xg, 1.08, zc, Xg, 1.32, zc, Xg, 1.32, zd, scol);
            else b.glow.quad(Xg, 1.08, zc, Xg, 1.08, zd, Xg, 1.32, zd, Xg, 1.32, zc, scol);
          } else {
            U.box(mx + facing * 0.262, 1.06, sz, 0.02, 0.32, 0.34, 0x24262a);
            b.signAt(mx + facing * 0.285, 1.2, sz, 0.34, 0.2, 'MÁY HỎNG', { bg: '#f5f2ea', fg: '#c8102e', border: '#c8102e' }, facing, 0, 34);
          }
          U.box(mx + facing * 0.5, 0.93, sz, 0.42, 0.03, 0.15, 0xe4e0d2, 0xc9c5b6);             // bàn phím
          U.box(mx + facing * 0.48, 0.95, sz + 0.22, 0.16, 0.02, 0.1, 0xdfdfda);                 // miếng lót chuột
          U.cyl(mx + facing * 0.42, 0.9, sz + 0.34, 0.035, 0.12, 0xd8452f, 6, 0.032);            // lon nước ngọt
          if (i % 2 === 0) U.box(mx + facing * 0.3, 0.9, sz - 0.36, 0.18, 0.01, 0.13, 0xfdfbf2, 0xe4dfcc); // tờ giấy ghi tài khoản
          plasticStool(U, mx + facing * 1.02, 0.13, sz, 0x2f5a8a, 0.42);
        });
      }
      // Quạt trần + đèn tuýp, dãy ổ điện sạc nhờ
      for (const fz of [3.2, 6.9]) {
        U.box(w / 2, 3.26, fz, 0.05, 0.5, 0.05, 0x8a8f96);
        U.cyl(w / 2, 2.98, fz, 0.11, 0.1, 0xdfe0d6, 8, 0.09);                                  // cục mô-tơ
        U.box(w / 2, 2.96, fz, 1.42, 0.035, 0.14, 0xb9c0c8, 0x9aa0a6);
        U.box(w / 2, 2.96, fz, 0.14, 0.035, 1.42, 0xb9c0c8, 0x9aa0a6);
      }
      ceilLight(b, w / 2, 3.44, 2.8, 1.5); ceilLight(b, w / 2, 3.44, 6.0, 1.5); ceilLight(b, w / 2, 3.44, 8.8, 1.5);
      U.box(4.72, 1.02, 0.22, 0.9, 0.14, 0.08, 0xf3f0e8, 0xd9d2c0);                 // dãy ổ điện trên tường
      for (let i = 0; i < 4; i++) U.box(4.4 + i * 0.21, 1.0, 0.27, 0.1, 0.08, 0.02, 0x4a4f56);
      b.signAt(4.72, 1.2, 0.24, 0.72, 0.15, 'SẠC NHỜ 2K', { bg: '#f7f3e6', fg: '#1d3a55', border: '#1d3a55' }, 0, -1, 34);
      // Tấm poster + bảng nội quy mặt sau quán
      U.box(w / 2, 1.9, di - 0.26, 3.2, 1.5, 0.06, 0x1a2028, 0x2e3842);
      b.signAt(w / 2, 2.42, di - 0.31, 2.9, 0.7, 'NỘI QUY QUÁN', { bg: '#1a2028', fg: '#ffd24d', sub: 'Không hút thuốc · Giữ trật tự · Trả tiền trước', subFg: '#cfd6dd' }, 0, -1, 62);
      // Chỗ ngồi + người
      // Quạt cây giữa quán + bình nước nóng lạnh góc trong
      U.cyl(6.55, 0.13, 2.45, 0.3, 0.06, 0x4a4f56, 8);
      U.box(6.55, 0.7, 2.45, 0.07, 1.2, 0.07, 0x9aa0a6);
      U.cyl(6.55, 1.28, 2.45, 0.26, 0.07, 0xd9d7cc, 10);
      U.box(6.55, 1.42, 2.45, 0.16, 0.5, 0.5, 0xdfe0d6, 0xb9c0c8, 0.04);
      U.cyl(0.9, 0.13, 9.15, 0.22, 0.92, 0xe9eaea, 8, 0.2);
      U.box(0.9, 1.05, 9.15, 0.38, 0.42, 0.34, 0xeef0f0, 0xd2d6d8, 0.04);
      U.cyl(0.78, 1.26, 9.15, 0.09, 0.3, 0x8fd6f5, 8, 0.08);
      U.cyl(1.02, 1.26, 9.15, 0.09, 0.3, 0x8fd6f5, 8, 0.08);
      b.collide(0.55, 8.8, 1.2, 9.4);
      // Đồng hồ treo tường, poster game dán vách, thùng lon
      U.cyl(0.34, 2.72, 1.9, 0.19, 0.05, 0xf7f3e6, 10);
      U.cyl(0.34, 2.7, 1.9, 0.02, 0.3, 0x2a2e34, 2);
      b.signAt(0.26, 2.02, 3.3, 0.95, 0.62, 'KIẾM HIỆP', { bg: '#101b2a', fg: '#8fe6ff', sub: 'Bang hội Thiên Long', subFg: '#ffd24d', border: '#2f6fd5' }, 1, 0, 44);
      b.signAt(0.26, 1.94, 5.1, 0.9, 0.58, 'GIẢI ĐẤU', { bg: '#1a1020', fg: '#ff8a2f', sub: 'Tháng 7 · 50.000₫', subFg: '#ffd24d', border: '#ff8a2f' }, 1, 0, 44);
      U.cyl(8.9, 0.13, 2.2, 0.26, 0.7, 0x3f6b52, 10, 0.24);                                    // thùng rác
      for (let i = 0; i < 4; i++) U.cyl(8.82 + (i % 2) * 0.14, 0.62 + Math.floor(i / 2) * 0.12, 2.14 + (i % 2) * 0.06, 0.035, 0.12, i % 2 ? 0xd8452f : 0x2f8fd5, 6, 0.032);
      b.anchor('v_net', 1.75, 0.13, 0.4, 0);
      b.anchor('v_net_bi', 2.02, 0.13, 4.3, -Math.PI / 2);
      b.anchor('v_net_nhung', 7.95, 0.13, 8.5, Math.PI / 2);
      b.anchor('may_net', 2.02, 0.13, 7.1, -Math.PI / 2);
      b.signAt(2.02, 1.72, 7.1, 0.6, 0.22, 'MÁY 04', { bg: '#0f1a26', fg: '#ffd24d', border: '#2f6fd5' }, 1, 0, 32);
      break;
    }
    case 'depot': {
      const di = 8.2, col = 0x8fa3b0;
      shell(b, { w, d, di, h1: 4.6, H: 6.6, col, inner: 0xb8c0c4, floor: 0x8a8a84, ceil: 0x9aa2a8, opens: [{ x0: 2.2, x1: 9.8, top: 4.2 }] });
      bigSign(b, w, 4.7, 'VỰA ĐẦU MỐI TÁM LÚA', { bg: '#ffd400', fg: '#0b5ea8', sub: 'Bán sỉ từ 3 giờ sáng tới 9 giờ', subFg: '#7a0f1e' }, 1.2, 0.9, 110);
      for (let i = 0; i < 6; i++) display(b, U, 'wholesale', i, 1.5 + i * 1.8, 0.45, 3.0, R);
      for (let i = 0; i < 5; i++) display(b, U, 'wholesale', 6 + i, 2.4 + i * 1.8, 0.45, 5.6, R);
      for (let i = 0; i < 6; i++) { U.box(1.5 + i * 1.8, 0.13, 3.0, 1.2, 0.32, 0.9, 0xa98a62, 0x8a6a4a, 0.1); b.collide(0.9 + i * 1.8, 2.55, 2.1 + i * 1.8, 3.45, 0.45); }   // băng ngồi thấp
      for (let i = 0; i < 5; i++) { U.box(2.4 + i * 1.8, 0.13, 5.6, 1.2, 0.32, 0.9, 0xa98a62, 0x8a6a4a, 0.1); b.collide(1.8 + i * 1.8, 5.15, 3.0 + i * 1.8, 6.05, 0.45); }   // băng ngồi thấp
      for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) U.box(0.9 + i * 1.6, 0.13 + j * 0.3, 7.4, 1.3, 0.28, 0.7, j % 2 ? 0xd9cdb0 : 0xc9b890, undefined, 0.1);
      b.collide(0.2, 7.0, 11.8, 7.9);
      b.anchor('v_wholesale', 10.9, 0.13, 1.2, Math.PI);
      // Bà Năm Lửa (băng Chợ Cá, lượt 71): đứng ở quầy sỉ cá, bên trái chỗ khách mua — vẫn là người bán cá
      // của vựa, chỉ khác là ai theo băng thì tối ghé đây nói việc riêng. Neo phải đặt tên `v_ba_nam`:
      // `game/npc.ts` chỉ dựng nhân vật cố định khi có neo `'v_' + mã nhân vật`.
      b.anchor('v_ba_nam', 4.2, 0.13, 1.0, Math.PI);
      for (const x of [3.5, 8.5]) ceilLight(b, x, 4.56, 4, 2.4);
      b.shutter('wholesale', 2.2, 9.8, 0.1, 4.2);
      break;
    }
    case 'cafe': {
      const tv = l.id === 'bongda', di = 7.5, col = tv ? 0xd6c1a8 : 0xf7f3ea;
      shell(b, { w, d, di, h1: 3.3, H: tv ? 6.3 : 9.6, col, inner: tv ? 0xe2d2b0 : 0xf3e9dc, floor: tv ? 0x9a968e : 'tile', opens: [{ x0: 0.5, x1: w - 0.5, top: 2.8 }] });
      bigSign(b, w, 3.35, tv ? 'CÀ PHÊ BÓNG ĐÁ' : 'CÀ PHÊ SÂN VƯỜN', tv ? { bg: '#1e7a3c', fg: '#fff7c2', sub: 'Màn hình lớn · Trực tiếp mỗi tối', subFg: '#ffffff' } : { bg: '#5a3a26', fg: '#ffe9c8', sub: 'Coffee & Tea', subFg: '#e9c88a' }, 1.0, 0.85, 100);
      b.awning(0.4, w - 0.4, 2.95, 1.4, tv ? 0x1e7a3c : 0x5a3a26, 0xf7f3e6, -0.05);
      if (tv) {
        U.box(w / 2, 1.3, di - 0.3, 3.2, 1.8, 0.08, 0x1b1c1f); b.cur.glow.quad(w / 2 + 1.5, 1.4, di - 0.36, w / 2 - 1.5, 1.4, di - 0.36, w / 2 - 1.5, 3.0, di - 0.36, w / 2 + 1.5, 3.0, di - 0.36, 0x6fd08a);
        for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) plasticStool(U, 1.5 + i * 1.35, 0.13, 1.6 + r * 1.5, R.pick([0xd9463c, 0x2f8fd5, 0x3fae5a]), 0.4);
        b.anchor('tv_bongda', w / 2, 0.13, 3, 0);
        counter(b, 0.6, di - 1.3, w - 0.6, di - 0.7, 0x8a6a4a, 1.05);
      } else {
        const tables = [[2, 2], [5, 2], [8, 2], [2, 5], [5, 5], [8, 5]] as const;
        tables.forEach(([x, z], ti) => {
          U.cyl(x, 0.13, z, 0.04, 0.62, 0x3a2a22, 6); U.cyl(x, 0.75, z, 0.4, 0.04, 0x8a5a3a, 10);
          for (const s of [-0.78, 0.78]) U.box(x + s, 0.13, z, 0.4, 0.4, 0.4, 0xd9b88a, 0xe9c8a0, 0.1);
          b.cafeSeat(x - 0.78, 0.13, z, Math.PI / 2, ti);
          b.cafeSeat(x + 0.78, 0.13, z, -Math.PI / 2, ti);
          if (ti % 2 === 0) {
            U.cyl(x - 0.12, 0.79, z + 0.05, 0.042, 0.08, 0xf7f4ea, 8);
            U.cyl(x + 0.11, 0.79, z - 0.06, 0.042, 0.08, 0xf7f4ea, 8);
          }
          b.circle(x, z, 0.42);
        });
        for (let i = 0; i < 4; i++) b.plant(0.7 + i * (w - 1.4) / 3, 0.12, -0.5, R, 1.1);
        // Quầy pha chế đặt lùi lên một chút để chủ quán đứng thoải mái phía sau, kèm máy pha cà phê, tủ bánh & menu
        counter(b, 0.6, di - 1.55, w - 0.6, di - 0.95, 0x5a3a26, 1.05);
        U.box(3.2, 1.05, di - 1.25, 0.65, 0.46, 0.44, 0x3a3d42, 0x8a8f96, 0.06);                  // máy pha cà phê
        U.box(3.2, 1.36, di - 1.48, 0.36, 0.06, 0.02, 0x6fd08a);
        U.box(6.8, 1.05, di - 1.25, 0.9, 0.44, 0.42, 0xcfe6f2, 0xe6f3fa, 0.05);                   // tủ kính bánh ngọt
        for (let i = 0; i < 3; i++) U.cyl(2.1 + i * 0.15, 1.05, di - 1.25, 0.05, 0.11, 0xf7f4ea, 8);
        b.signAt(w / 2, 2.2, di - 0.24, 3.0, 0.68, 'MENU CÀ PHÊ', { bg: '#3a2416', fg: '#ffe9c8', sub: 'Cà phê sữa · Trà đào · Bạc xỉu', subFg: '#e9c88a', border: '#8a5a3a' }, 0, -1, 56);
        b.anchor('v_cafe', w / 2, 0.13, di - 0.58, Math.PI);
        b.anchor('ban_cafe', 5, 0.75, 2, 0);
      }
      for (const x of [w * 0.3, w * 0.7]) ceilLight(b, x, 3.26, 3, 1.6);
      break;
    }
    case 'scrap': {
      // bãi ve chai: sân trống, hàng rào tôn hai bên, kho phía sau
      const ws = l.id === 'scrap2';                       // vựa thứ hai: lô hẹp hơn nên đồ đạc dồn về một bên
      const S = (a: number) => (ws ? a * w / 16 : a);   // toạ độ thiết kế của lô 16m → lô thật
      b.ground.dirt.floor(0, 0, w, 7.2, 0.125, 0xffffff, 3);
      for (const [x0, x1] of [[0, 5], [11, w]] as const) if (x1 - x0 > 0.4) { L.box((x0 + x1) / 2, 0, 0.1, x1 - x0, 2.0, 0.08, 0x6a8a7a, 0x55706a, 0.15); b.collide(x0, 0, x1, 0.2); }
      b.wall(0.1, 0, 0.1, 7.2, 2.2, 0x8a8a84); b.wall(w - 0.1, 0, w - 0.1, 7.2, 2.2, 0x8a8a84);
      L.box(w / 2, 0, 9.1, w - 0.04, 3.8, 3.8, 0x9a9a92, 0x7a8a96, 0.15); b.collide(0, 7.2, w, d); L.box(w / 2, 0.12, 7.19, Math.min(5, w - 0.6), 2.6, 0.04, 0x2a2c30);
      const cs = Math.min(8, w / 2);
      b.signAt(cs, 2.7, -0.02, Math.min(6.2, w - 1.2), 0.9, ws ? 'VỰA VE CHAI BÀ CHÍN' : 'VỰA VE CHAI TƯ RÁC', { bg: '#ffffff', fg: '#0b5ea8', border: '#0b5ea8', sub: 'Thu mua nhựa · lon · giấy · sắt vụn', subFg: '#c8102e' }, 0, -1, 96);
      for (const x of [S(5), S(11)]) L.box(x, 0, 0.1, 0.16, 3.7, 0.16, 0x55585e); L.box(cs, 2.62, 0.1, Math.min(6.4, w - 0.8), 0.08, 0.1, 0x55585e, 0x55585e, 0, true);
      // đống phế liệu trong sân
      const pile = S(1.2), rows = ws ? 3 : 5, span = w / rows;
      for (let i = 0; i < rows; i++) for (let j = 0; j < R.int(2, 5); j++) D.box(pile + i * span + R.range(-0.1, 0.1), 0.12 + j * 0.22, 5.4 + (i % 2) * 0.8, Math.min(0.9, span * 0.8), 0.2, 0.7, mix(0xb99a6a, 0x8a7350, R.next()), undefined, 0.1);
      b.collide(0.6, 4.9, S(4.0), 6.7);
      // bao ni lông & sắt vụn dồn về góc phải lô
      const bx0 = S(12.4), bx1 = S(14.6);
      if (bx1 > bx0 + 0.4) {
        for (let i = 0; i < 4; i++) D.sph(S(13.2) + (i % 2) * 0.6, 0.6, 5.2 + Math.floor(i / 2) * 1.2, 0.65, 0.55, 0.65, [0xbfe3f2, 0xdfe6ea, 0xa8d8ec, 0xe9ecd0][i], 7);
        b.collide(bx0, 4.6, bx1, 7.0);
        for (let i = 0; i < 12; i++) D.box(S(13.5) + R.range(-0.5, 0.5), 0.12 + R.range(0, 0.5), 1.8 + R.range(-0.6, 0.6), R.range(0.2, 0.7), R.range(0.06, 0.3), R.range(0.2, 0.5), mix(0x7a6a62, 0x4a4a52, R.next()), undefined, 0.1, true);
        b.collide(bx0, 1.1, bx1, 2.5);
      }
      // Cân bàn + neo chỗ đứng của chủ vựa (vựa nào cũng vậy, chỉ khác toạ độ trong lô)
      const cx = ws ? S(9.4) : 8.2, ax = ws ? S(11.2) : 9.7;
      D.box(cx, 0.12, 3.0, 0.9, 0.08, 0.7, 0x55585e, 0x8a8f96); D.box(cx, 0.2, 3.38, 0.08, 0.9, 0.08, 0x55585e); D.cyl(cx, 1.1, 3.38, 0.2, 0.05, 0xf7f7f2, 10);
      b.anchor('v_' + (l.id ?? 'scrap'), ax, 0.12, 3.4, Math.PI); plasticStool(D, cx, 0.12, 3.9, ws ? 0xd9463c : 0x2f8fd5);
      break;
    }
    case 'site': {
      b.ground.dirt.floor(0, 0.2, w, d, 0.125, 0xffffff, 3);
      for (let i = 0; i < 8; i++) L.box(1 + i * 2, 0, 0.1, 1.96, 2.1, 0.06, i % 2 ? 0x3f8a6a : 0x4a9a7a, undefined, 0.12);
      b.collide(0, 0, w, 0.25); b.collide(0, 0.25, 0.3, d); b.collide(w - 0.3, 0.25, w, d);
      b.signAt(8, 1.0, -0.02, 5, 0.8, 'CÔNG TRÌNH ĐANG THI CÔNG', { bg: '#ffd400', fg: '#1b1c1f', border: '#1b1c1f', sub: 'Nguy hiểm — Không phận sự miễn vào · Cần người phụ hồ', subFg: '#c8102e' }, 0, -1, 80);
      // Lượt 69: công trình nay là chỗ NHẬN VIỆC. Dựng thêm chòi công trình (bàn ghi tên + ghế chờ + bảng
      // giờ làm) ngay trong cổng để người chơi có chỗ đứng nói chuyện với người phụ trách thay vì chạm
      // vào tấm biển cấm vào rồi không ra gì.
      {
        // Chòi tuyển thợ: bàn ghi tên + sổ điểm danh + hai ghế chờ, dựng ngay trong cổng công trình để người
        // chơi có chỗ đứng nói chuyện với Anh Sáu Lực.
        // BỎ MÁI BẠT: người chơi chỉ đúng ảnh chụp và bảo "bỏ mái che bạc xanh chỗ này" ⇒ tấm bạt sọc
        // xanh–trắng (nhìn như mái hiên quán ăn mọc giữa công trường) cùng bốn cọc chống đã dỡ hết. Bảng
        // "TUYỂN PHỤ HỒ" thay vì treo lơ lửng dưới mép bạt nay dán thẳng lên vách rào xanh của công trình.
        const W = b.unlit, D2 = b.detail, cx = 5.2, cz = 1.5;
        W.box(cx, 0.13, cz, 3.0, 0.74, 0.7, 0x8a6a4a, 0xb99a72, 0.1);            // bàn ghi tên
        b.collide(cx - 1.5, cz - 0.35, cx + 1.5, cz + 0.35, 0.86);
        W.box(cx - 1.1, 0.87, cz, 0.5, 0.03, 0.36, 0xf7f4ea, 0xc9c2b2, 0.02);   // sổ điểm danh
        W.box(cx - 1.1, 0.895, cz + 0.02, 0.34, 0.004, 0.26, 0xffffff);
        for (let i = 0; i < 4; i++) D2.box(cx - 1.24 + i * 0.09, 0.899, cz + 0.02, 0.05, 0.002, 0.22, 0x55585e);
        D2.cyl(cx + 0.2, 0.87, cz - 0.12, 0.05, 0.14, 0xd9dde2, 8);              // ca nước
        for (let i = 0; i < 2; i++) plasticStool(D2, cx + 1.85 + i * 0.55, 0.13, cz + 0.15, i ? 0x2f8fd5 : 0xd9463c, 0.4);
        // Người chơi: "bỏ mái che bạc xanh chỗ này" ⇒ chòi tuyển thợ KHÔNG còn mái bạt sọc xanh–trắng nữa
        // (cả bốn cọc chống mái cũng bỏ luôn cho khỏi trơ cọc giữa trời). Chòi giờ là bàn ghi tên + sổ + hai
        // ghế chờ, đứng cạnh bảng "TUYỂN PHỤ HỒ" treo trên vách rào xanh của công trường.
        // vách rào xanh ở z = 0,1 (dày 0,06) ⇒ bảng dán sát mặt trong, quay ra phía khách, cao 1,49–1,95 m
        b.signAt(cx, 1.49, 0.15, 2.2, 0.46, 'TUYỂN PHỤ HỒ', { bg: '#ffd400', fg: '#1b1c1f', border: '#1b1c1f', sub: '7h–16h · trả theo ca', subFg: '#7a0f1e' }, 0, 1, 56);
        // Lượt 70: neo cũ (y = 0,9; cz + 0,15) nằm ĐÚNG TRÊN mặt bàn nên Anh Sáu Lực đứng chênh lên
        // bàn ghi tên (thấy rõ trong ảnh chụp mini-game). Nay neo ở SAU bàn, chân chạm đất, và `yaw = 0`
        // = hướng nhìn về phía khách (cùng quy ước với neo xe mía/quán mía) để camera mini-game tính đúng.
        b.anchor('site_phu', cx, 0.13, cz - 0.55, 0);
        b.anchor('v_site', cx + 0.35, 0.13, cz + 1.15, Math.PI);
      }
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) L.box(1.5 + i * 4.3, 0, 3 + j * 3.4, 0.4, 9.6, 0.4, 0xa9a6a0, undefined, 0.15);
      for (const y of [3.2, 6.4]) L.box(w / 2, y, 6.4, w - 2, 0.25, 7.6, 0xb9b6ae, 0xa9a6a0, 0, true);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) D.box(1.4 + i * 4.3 + k * 0.1, 9.6, 3 + j * 3.4, 0.03, 0.8, 0.03, 0x8a4a2a);
      D.sph(13.5, 0.2, 2.2, 1.4, 0.7, 1.2, 0xd9c890, 6); for (let i = 0; i < 10; i++) D.box(3 + (i % 5) * 0.5, 0.12 + Math.floor(i / 5) * 0.14, 1.6, 0.46, 0.13, 0.9, 0xb5653c, undefined, 0.1);
      for (const x of [0.6, w - 0.6]) { b.beam(D, x, 0, 0.5, x, 9.8, 0.5, 0.04, 0x8a8f96); }
      for (const y of [3.4, 6.6, 9.6]) b.beam(D, 0.6, y, 0.5, w - 0.6, y, 0.5, 0.035, 0x8a8f96);
      break;
    }
    case 'school': {
      const yel = 0xf2d27a;
      for (const [x0, x1] of [[0, 13], [17, w]] as const) { L.box((x0 + x1) / 2, 0, 0.15, x1 - x0, 0.8, 0.2, yel, WHITE, 0.1); for (let x = x0 + 0.3; x < x1; x += 0.3) D.box(x, 0.8, 0.15, 0.03, 1.2, 0.03, 0x3a5a8a); L.box((x0 + x1) / 2, 2.0, 0.15, x1 - x0, 0.06, 0.08, 0x3a5a8a, undefined, 0, true); }
      b.collide(0, 0, w, 0.3);
      for (const x of [13, 17]) L.box(x, 0, 0.15, 0.5, 3.6, 0.5, yel, WHITE, 0.1); L.box(15, 3.3, 0.15, 5, 0.9, 0.3, 0x2f6fb5, undefined, 0, true);
      b.signAt(15, 3.38, -0.02, 4.6, 0.72, 'TRƯỜNG THCS HOA PHƯỢNG', { bg: '#2f6fb5', fg: '#ffffff' }, 0, -1, 80);
      for (let x = 13.4; x < 16.9; x += 0.28) D.box(x, 0.12, 0.15, 0.04, 2.3, 0.04, 0x3a5a8a);
      L.box(w / 2, 0, 8.2, w - 0.04, 10.2, 5.6, yel, 0xb5653c, 0.08); b.collide(0, 5.4, w, d);
      L.quad(w + 0.2, 10.2, 5.0, -0.2, 10.2, 5.0, -0.2, 11.6, 8.2, w + 0.2, 11.6, 8.2, 0xb5553a);
      for (let f = 0; f < 3; f++) {
        L.box(w / 2, 3.25 + f * 3.3 - 3.3 + 3.2, 5.0, w - 0.2, 0.14, 1.0, WHITE, WHITE, 0, true);
        for (let i = 0; i < 9; i++) { const x1 = w - 1.2 - i * 3.2, y = 0.5 + f * 3.3; b.glow.quad(x1, y + 0.6, 5.38, x1 - 1.5, y + 0.6, 5.38, x1 - 1.5, y + 2.1, 5.38, x1, y + 2.1, 5.38, 0x1c2530); L.box(x1 - 2.2, y, 5.38, 0.8, 2.1, 0.05, 0x3a7a9a); }
      }
      D.cyl(15, 0.12, 2.6, 0.05, 7, 0xd9dde2, 6); D.quad(15, 6.1, 2.6, 16.3, 6.1, 2.6, 16.3, 7.0, 2.6, 15, 7.0, 2.6, 0xda251d); D.quad(16.3, 6.1, 2.6, 15, 6.1, 2.6, 15, 7.0, 2.6, 16.3, 7.0, 2.6, 0xda251d);
      for (const x of [5, 25]) b.tree(x, 2.8, R, 6.2, true);
      break;
    }
    case 'temple': {
      const red = 0xb5332a, tile = 0xa8502e, wallc = 0xf2d98c;
      for (const [x0, x1] of [[0, 7], [11, w]] as const) { L.box((x0 + x1) / 2, 0, 0.15, x1 - x0, 1.9, 0.25, wallc, tile, 0.1); b.collide(x0, 0, x1, 0.3); }
      for (const x of [7, 11]) L.box(x, 0, 0.15, 0.55, 4.2, 0.55, red, undefined, 0.1);
      L.box(9, 3.6, 0.15, 5.4, 0.6, 0.5, wallc, undefined, 0, true);
      L.quad(12.4, 4.2, -0.9, 5.6, 4.2, -0.9, 6.4, 5.3, 0.15, 11.6, 5.3, 0.15, tile); L.quad(5.6, 4.2, 1.2, 12.4, 4.2, 1.2, 11.6, 5.3, 0.15, 6.4, 5.3, 0.15, shade(tile, 0.85));
      b.signAt(9, 3.62, -0.11, 3.6, 0.56, 'CHÙA PHƯỚC AN', { bg: '#7a0f1e', fg: '#ffd24d' }, 0, -1, 80);
      b.ground.tile.floor(0.2, 0.3, w - 0.2, 5.6, 0.126, 0xffffff, 2.4);
      L.box(w / 2, 0, 8.3, w - 0.04, 5.2, 5.4, wallc, tile, 0.08); b.collide(0, 5.6, w, d);
      L.quad(w + 0.6, 5.0, 4.4, -0.6, 5.0, 4.4, 0.6, 7.4, 8.3, w - 0.6, 7.4, 8.3, tile);
      for (let i = 0; i < 5; i++) L.cyl(1.6 + i * 3.7, 0, 5.3, 0.22, 5.0, red, 8);
      for (let i = 0; i < 2; i++) L.box(6.2 + i * 5.6, 0.12, 5.58, 2.2, 3.2, 0.06, 0x6a2a1e);
      D.cyl(9, 0.12, 3.0, 0.5, 0.7, 0x8a8f86, 10, 0.62); D.cyl(9, 0.82, 3.0, 0.66, 0.1, 0x6a6f66, 10); for (let i = 0; i < 5; i++) D.cyl(9 + (i - 2) * 0.1, 0.9, 3.0, 0.008, 0.4, 0xc8442c, 4); b.circle(9, 3.0, 0.7);
      b.table(14.2, 2.6, 1.8, 0.8, 0.8, 0xf3f0e8, D); for (let i = 0; i < 4; i++) D.cyl(13.6 + i * 0.4, 0.92, 2.6, 0.11, 0.07, 0xf7f7f2, 8); potModel(D, 14.8, 0.8, 2.75, 0.9);
      b.collide(13.3, 2.2, 15.1, 3.0); b.anchor('v_temple', 14.2, 0.12, 3.6, Math.PI);
      b.signAt(14.2, 0.3, 2.18, 1.5, 0.38, 'Cơm chay từ thiện 11h', { bg: '#fff7d6', fg: '#7a0f1e', border: '#7a0f1e' }, 0, -1, 44);
      b.tree(3.4, 3.0, R, 6.5, false);
      break;
    }
    case 'police': {
      // Công an phường: sảnh tiếp dân phía trước, buồng tạm giữ phía sau vách ngăn.
      const di = 10.4, col = 0xe7e0cc;
      shell(b, { w, d, di, h1: 3.3, H: 6.4, col, inner: 0xe9e4d2, floor: 'tile', opens: [{ x0: 1.0, x1: 2.6, sill: 0.9, top: 2.6 }, { x0: 3.2, x1: 5.8, top: 2.9 }, { x0: 6.6, x1: 8.4, sill: 0.9, top: 2.6 }] });
      bigSign(b, w, 3.05, 'CÔNG AN PHƯỜNG', { bg: '#0b5ea8', fg: '#ffffff', sub: 'Trực ban 24/24 · Tiếp dân · Tạm giữ', subFg: '#ffe6a0' }, 0.9, 0.9, 92);
      // băng đỏ - xanh kiểu bảng trụ sở
      L.box(w / 2, 2.62, -0.06, w * 0.86, 0.1, 0.08, 0xd81e2a, 0xd81e2a, 0, true);
      // cột cờ + hòm thư góp ý + ghế nhựa ngoài sân
      L.box(0.5, 2.1, -1.15, 0.07, 4.2, 0.07, 0xb9c0c8, 0xd9dee2, 0, true);
      L.box(0.92, 3.86, -1.15, 0.78, 0.5, 0.03, 0xda251d, 0xda251d, 0, true);
      L.box(0.88, 3.86, -1.11, 0.22, 0.22, 0.03, 0xf5c531, 0xf5c531, 0, true);
      L.box(7.6, 1.15, -0.55, 0.42, 0.5, 0.28, 0xd81e2a, 0xe8404a, 0.08); b.collide(7.35, -0.72, 7.85, -0.38);
      U.box(7.6, 1.68, -0.55, 0.5, 0.06, 0.34, 0xd81e2a, 0xe8404a);
      for (const [x, z] of [[7.9, -1.5], [8.5, -2.1]] as const) { U.box(x, 0.41, z, 0.44, 0.06, 0.44, 0x2f8fd5, 0x4aa8f0, 0.06); U.box(x, 0.47, z - 0.2, 0.44, 0.44, 0.05, 0x2f8fd5, 0x4aa8f0); for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]] as const) U.box(x + dx, 0.13, z + dz, 0.05, 0.3, 0.05, 0x2f8fd5, 0x4aa8f0); }
      U.box(8.2, 0.13, -1.8, 0.5, 0.5, 0.5, 0xe9eef2, 0xffffff, 0.06);
      // sảnh tiếp dân: bàn trực ban, ghế chờ, bảng nội quy
      counter(b, 4.9, 4.4, w - 0.4, 5.0, 0x8a6a4a, 1.02);
      b.anchor('v_police', 6.3, 0.13, 5.7, Math.PI);
      U.box(7.6, 1.15, 4.7, 1.0, 0.34, 0.03, 0xcfe6f2);
      b.signAt(6.3, 2.4, 5.93, 2.0, 0.4, 'TIẾP DÂN', { bg: '#0b5ea8', fg: '#ffffff', border: '#ffffff' }, 0, -1, 56);
      for (let i = 0; i < 3; i++) { U.box(0.95, 0.13, 1.4 + i * 0.62, 0.5, 0.4, 0.5, 0x2f8fd5, 0x4aa8f0, 0.1); b.collide(0.68, 1.15 + i * 0.62, 1.22, 1.65 + i * 0.62); }
      b.signAt(0.24, 1.8, 3.4, 1.1, 0.66, 'NỘI QUY', { bg: '#ffffff', fg: '#0b5ea8', border: '#0b5ea8', sub: 'Giữ trật tự khu phố', subFg: '#7a0f1e' }, 1, 0, 40);
      // ốp chân tường xanh công an + bảng tin tiếp dân
      for (const x of [0.23, w - 0.23]) U.box(x, 0.14, 3.0, 0.04, 1.1, 5.4, 0x2f5f96, 0x3a72b0);
      b.signAt(0.24, 2.6, 5.2, 1.5, 0.44, 'BẢNG TIN', { bg: '#ffffff', fg: '#0b5ea8', border: '#0b5ea8', sub: 'Lịch tiếp dân · Thông báo', subFg: '#7a0f1e' }, 1, 0, 40);
      for (let i = 0; i < 4; i++) U.box(0.27, 2.05 - i * 0.26, 2.4 + (i % 2) * 0.5, 0.02, 0.22, 0.34, [0xfff6d8, 0xe9f3ff, 0xf3e6e6, 0xe9f7e9][i], 0xffffff);
      // tủ hồ sơ + bình nước nóng lạnh + quạt trần
      U.box(8.3, 0.13, 1.3, 0.92, 1.35, 0.52, 0x8f9aa2, 0xa9b4bc, 0.08);
      for (let i = 0; i < 3; i++) U.box(8.3, 0.42 + i * 0.36, 1.03, 0.8, 0.26, 0.03, 0xc7cfd5, 0xdde4e9);
      b.collide(7.8, 1.0, 8.8, 1.6);
      U.box(8.35, 0.13, 3.1, 0.44, 0.95, 0.44, 0xeef3f6, 0xffffff, 0.06);
      U.box(8.35, 1.13, 3.1, 0.3, 0.44, 0.3, 0x6fb8e8, 0x8fd0f4, 0.06);
      U.box(4.6, 2.98, 2.6, 0.18, 0.16, 0.18, 0x55585e, 0x6a7078);
      U.box(4.6, 2.86, 2.6, 1.7, 0.04, 0.16, 0x55585e, 0x6a7078);
      U.box(4.6, 2.86, 2.6, 0.16, 0.04, 1.7, 0x55585e, 0x6a7078);
      // đồng hồ treo tường + đèn bàn trên quầy
      U.box(w - 0.26, 2.55, 3.5, 0.05, 0.5, 0.5, 0xf7f9f7, 0xffffff);
      U.box(w - 0.3, 2.55, 3.55, 0.03, 0.2, 0.03, 0x1b1c1f);
      U.box(w - 0.3, 2.6, 3.5, 0.03, 0.03, 0.16, 0x1b1c1f);
      U.box(5.6, 1.02, 4.7, 0.18, 0.3, 0.18, 0x2a2c30, 0x3a3c40, 0.06);
      U.box(5.6, 1.3, 4.62, 0.26, 0.1, 0.3, 0xf5d98a, 0xffe9b0, 0.05);
      // vách ngăn + cửa buồng tạm giữ (có song sắt)
      partition(b, 0.2, 6.0, 3.5, 6.0, 3.27, 0xd8cdb4); partition(b, 4.6, 6.0, w - 0.2, 6.0, 3.27, 0xd8cdb4);
      lintel(b, 3.5, 6.0, 4.6, 6.0, 2.3, 3.27, 0xd8cdb4);
      for (let i = 0; i < 5; i++) U.box(3.62 + i * 0.24, 0.13, 6.0, 0.05, 2.2, 0.05, 0x6a7078, 0x8a9098);
      U.box(4.1, 2.33, 6.0, 1.1, 0.07, 0.07, 0x6a7078, 0x8a9098);
      b.signAt(2.2, 2.62, 5.94, 1.7, 0.34, 'BUỒNG TẠM GIỮ', { bg: '#ffffff', fg: '#7a0f1e', border: '#7a0f1e' }, 0, -1, 40);
      // Trong buồng: hai giường sắt xếp song song, kê gọn cạnh nhau; gối cùng đầu giường.
      for (const x of [1.35, 2.55]) {
        const z = 8.5;
        U.box(x, 0.13, z, 0.95, 0.28, 1.9, 0x7a8088, 0x8a9098, 0.06);
        U.box(x, 0.41, z, 0.88, 0.14, 1.82, 0xdfe6ea, 0xeef3f6, 0.05);
        U.box(x, 0.55, z - 0.6, 0.62, 0.1, 0.36, 0xf7f4ea, 0xffffff, 0.04);
        b.collide(x - 0.48, z - 0.95, x + 0.48, z + 0.95);
      }
      b.anchor('giuong_giam', 3.2, 0.13, 8.5, -Math.PI / 2);
      U.box(3.4, 0.13, 10.1, 0.4, 0.42, 0.4, 0x5a7a8a, 0x6a8a9a, 0.06);
      // cửa sổ có song sắt trên vách sau + chiếu cói + vạch đếm ngày
      U.box(2.2, 1.95, 10.16, 1.5, 0.95, 0.06, 0xbfe3f2, 0xd8f0fa);
      for (let i = 0; i < 4; i++) U.box(1.58 + i * 0.42, 1.95, 10.12, 0.06, 0.95, 0.05, 0x55585e, 0x6a7078);
      U.box(2.2, 1.95, 10.1, 1.6, 0.06, 0.05, 0x55585e, 0x6a7078);
      U.box(6.4, 0.13, 6.7, 0.95, 0.16, 1.5, 0xd8cfae, 0xe6ddbe, 0.06);
      for (let i = 0; i < 6; i++) U.box(8.3, 0.7 + i * 0.28, 7.4, 0.02, 0.18, 0.04, 0xbfb59a, 0xd4cbb0);
      // đống gạch + búa: chỗ lao động khổ sai
      for (let i = 0; i < 8; i++) U.box(6.2 + (i % 4) * 0.36, 0.13 + Math.floor(i / 4) * 0.2, 9.2, 0.34, 0.2, 0.3, 0xb5503c, 0xc9624a, 0.05);
      U.box(7.8, 0.13, 8.6, 0.36, 0.5, 0.36, 0x8a6a4a, 0x9a7a5a, 0.06);
      U.box(7.8, 0.63, 8.6, 0.2, 0.3, 0.2, 0x55585e, 0x6a7078);
      b.collide(5.9, 8.9, 7.7, 9.5); b.collide(7.55, 8.35, 8.05, 8.85);
      b.anchor('lao_dong', 7.0, 0.13, 8.5, 0);
      for (const [x, z] of [[2.0, 2.6], [6.6, 2.6]]) ceilLight(b, x, 3.26, z, 1.6);
      ceilLight(b, 4.0, 3.26, 8.6, 1.4);
      // lối ra vào (dùng khi hết hạn tạm giữ)
      b.anchor('cua_don', w / 2, 0.13, -1.8, 0);
      break;
    }
    case 'hospital': {
      // Bệnh viện Phước An: sảnh tiếp nhận, quầy thuốc, phòng hồi sức phía sau vách ngăn.
      const di = 10.2, col = 0xeef3f4;
      shell(b, { w, d, di, h1: 3.7, H: 16.5, col, inner: 0xf7f9f7, floor: 'tile', opens: [{ x0: 0.8, x1: 2.8, sill: 0.9, top: 2.8 }, { x0: 3.6, x1: 6.9, top: 3.1 }, { x0: 7.8, x1: 9.8, sill: 0.9, top: 2.8 }] });
      bigSign(b, w, 3.4, 'BỆNH VIỆN PHƯỚC AN', { bg: '#0b5ea8', fg: '#ffffff', sub: 'Cấp cứu 24/24 · Khám bệnh · Nhà thuốc', subFg: '#d9f0ff' }, 0.95, 0.9, 104);
      // dấu thập đỏ trên mặt tiền
      L.box(w / 2, 5.05, -0.07, 0.62, 1.8, 0.12, 0xd81e2a, 0xd81e2a, 0, true);
      L.box(w / 2, 5.65, -0.07, 1.8, 0.62, 0.12, 0xd81e2a, 0xd81e2a, 0, true);
      for (let f = 0; f < 4; f++) for (let i = 0; i < 3; i++) { const x1 = w - 1.2 - i * 3.2, y = 5.0 + f * 3.2; L.box(x1 - 0.7, y - 0.12, -0.3, 1.6, 0.1, 0.5, WHITE, WHITE, 0, true); b.glow.quad(x1, y, -0.02, x1 - 1.4, y, -0.02, x1 - 1.4, y + 1.6, -0.02, x1, y + 1.6, -0.02, R.chance(0.45) ? 0xdfefff : 0x1c2530); }
      // mái che lối vào + bảng cấp cứu cho dễ nhận ra từ ngoài đường
      L.box(w / 2, 3.12, -0.95, 3.9, 0.14, 1.9, 0x0b5ea8, 0x0b5ea8, 0, true);
      for (const px of [3.75, 6.75]) L.box(px, 0, -1.72, 0.12, 3.12, 0.12, 0x9aa2a8, 0xb9c0c8, 0, true);
      U.box(w / 2, 0.0, -0.7, 3.4, 0.02, 1.5, 0xd8dee2);
      b.signAt(3.0, 2.62, -0.14, 1.5, 0.4, 'CẤP CỨU', { bg: '#d81e2a', fg: '#ffffff', border: '#ffffff' }, 0, -1, 56);
      // sảnh: ốp tường xanh nhạt, ghế chờ dọc tường trái
      for (let i = 0; i < 4; i++) { U.box(1.05, 0.13, 1.3 + i * 0.62, 0.52, 0.42, 0.5, 0x2f8fd5, 0x4aa8f0, 0.1); U.box(0.72, 0.55, 1.3 + i * 0.62, 0.1, 0.5, 0.5, 0x2f8fd5, 0x4aa8f0, 0.1); b.collide(0.75, 1.05 + i * 0.62, 1.35, 1.55 + i * 0.62); }
      // quầy thuốc + tủ thuốc bên phải
      shelfUnit(b, w - 0.78, 4.6, w - 0.24, 8.4, 2.0, 0xdfeef0, R);
      for (let i = 0; i < 5; i++) U.box(w - 0.52, 0.9, 5.0 + i * 0.72, 0.34, 0.26, 0.4, [0xffffff, 0xdfe9f2, 0xf3e8d2, 0xe9f3ee, 0xf7e6e6][i], 0xffffff, 0.06);
      counter(b, w - 1.35, 8.6, w - 0.35, 9.2, 0xdfeef0, 0.95);
      b.anchor('quay_thuoc', w - 0.95, 0.13, 7.6, Math.PI / 2);
      b.signAt(w - 0.52, 2.35, 4.58, 1.5, 0.34, 'NHÀ THUỐC', { bg: '#ffffff', fg: '#1e7a3c', border: '#1e7a3c' }, 0, -1, 48);
      // vách ngăn + cửa vào phòng hồi sức
      partition(b, 0.2, 4.5, 6.2, 4.5, 3.67, 0xd8e6ea); partition(b, 7.3, 4.5, w - 0.2, 4.5, 3.67, 0xd8e6ea);
      lintel(b, 6.2, 4.5, 7.3, 4.5, 2.3, 3.67, 0xd8e6ea);
      b.signAt(3.2, 2.9, 4.44, 2.2, 0.4, 'PHÒNG HỒI SỨC', { bg: '#0b5ea8', fg: '#ffffff', border: '#0b5ea8', sub: 'Nằm nghỉ tính theo giờ', subFg: '#d9f0ff' }, 0, -1, 64);
      // ốp chân tường màu xanh bệnh viện + bảng chỉ dẫn
      for (const [x0, x1, z0, z1, dx, dz] of [[0.23, 0.23, 0.3, 4.3, 1, 0], [w - 0.23, w - 0.23, 0.3, 4.3, -1, 0]] as const) {
        U.box(x0, 0.14, (z0 + z1) / 2, 0.04, 1.05, z1 - z0, 0x2f8fd5, 0x4aa8f0);
        b.signAt(x0 + dx * 0.03, 1.85, (z0 + z1) / 2 + 0.4, 0.9, 0.62, 'RỬA TAY SẠCH', { bg: '#ffffff', fg: '#0b5ea8', border: '#2f8fd5', sub: 'Trước khi vào khám', subFg: '#7a3a8a' }, dx, dz, 40);
      }
      U.box(3.0, 0.14, 4.45, 6.0, 1.05, 0.04, 0x2f8fd5, 0x4aa8f0);
      // quầy tiếp nhận phía sau
      counter(b, 6.6, 9.0, w - 0.3, 9.6, 0x8fa3b0, 1.05);
      U.box(8.3, 1.18, 9.3, 1.1, 0.36, 0.03, 0xcfe6f2);
      b.signAt(8.3, 2.45, 8.94, 2.2, 0.44, 'TIẾP NHẬN', { bg: '#0b5ea8', fg: '#ffffff', border: '#0b5ea8', sub: 'Khám bệnh · Viện phí · Thất lạc', subFg: '#d9f0ff' }, 0, -1, 64);
      // bảng gọi số điện tử
      U.box(8.3, 2.95, 8.98, 1.5, 0.5, 0.08, 0x1b1c1f, 0x2a2c30, 0.05);
      for (let i = 0; i < 3; i++) b.cur.glow.quad(7.9 + i * 0.4, 3.0, 8.93, 7.65 + i * 0.4, 3.0, 8.93, 7.65 + i * 0.4, 3.35, 8.93, 7.9 + i * 0.4, 3.35, 8.93, 0x6fd08a);
      b.anchor('v_hospital', 8.3, 0.13, 10.0, Math.PI);
      // hai giường bệnh, rèm trắng ngăn cách
      for (const z of [6.6, 9.0]) {
        U.box(2.0, 0.13, z, 1.0, 0.3, 2.0, WOODC, WOODC, 0.1);
        U.box(2.0, 0.43, z, 0.94, 0.16, 1.94, 0xe9f4ff, 0xffffff, 0.05);
        U.box(2.0, 0.59, z - 0.62, 0.7, 0.1, 0.4, 0xffffff, 0xffffff, 0.05);
        b.collide(1.5, z - 1.0, 2.5, z + 1.0);
        for (const [sx, sz] of [[-0.55, -1.05], [0.55, -1.05], [-0.55, 1.05], [0.55, 1.05]] as const) U.box(2.0 + sx, 0.13, z + sz, 0.06, 0.9, 0.06, 0x9aa2a8);
        U.box(2.0, 1.02, z - 1.05, 1.2, 0.05, 0.05, 0x9aa2a8);
        U.box(2.0, 0.75, z - 1.02, 1.14, 0.6, 0.03, 0xf2f7ff, 0xe6eef8, 0.02);
      }
      b.anchor('giuong_benhvien', 3.35, 0.13, 6.6, -Math.PI / 2);
      U.box(3.1, 0.13, 9.6, 0.5, 0.5, 0.5, 0xdfeef0, 0xffffff, 0.1);
      for (const [x, z] of [[4.6, 6.4], [4.6, 8.0], [8.4, 2.4]]) ceilLight(b, x, 3.66, z, 1.6);
      ceilLight(b, 2.0, 3.66, 2.4, 1.4);
      break;
    }
    // ── Lượt 69: QUÁN NƯỚC MÍA 3K ở Phố Trung Tâm (biển "Nước Mía 3K" nay là chỗ thật, bán được) ──
    case 'mia': {
      buildMiaShop(b, w, d);
      break;
    }
    // ── Lượt 79: bốn quán đổi từ gầm cầu về mặt tiền phố, dựng trong khung lô của căn nhà cũ ──
    case 'quanoc': { buildOcShop(b, w, d); break; }
    case 'kholanh': { buildColdShop(b, w, d); break; }
    case 'dosacu': { buildOldShop(b, w, d); break; }
    case 'bida': { buildBidaShop(b, w, d); break; }
    case 'spot': {
      // khoảng trống lùi vào để đặt quầy hàng
      const H = 7.2, col = 0xbfb6a6;
      L.box(w / 2, 0, (3.6 + d) / 2, w - 0.04, H, d - 3.6, col, shade(col, 0.7), 0.15); b.collide(0, 3.6, w, d);
      for (let i = 0; i < 4; i++) L.box(0.8 + i * 1.4 + R.range(-0.2, 0.2), R.range(0.9, 1.6), 3.585, R.range(0.5, 0.9), R.range(0.6, 1.1), 0.02, R.pick([0xf3e2a8, 0xe9c8c8, 0xc8dce9, 0xf7f3ea, 0xe2402f]), undefined, 0, true);
      // Giá trên biển đọc thẳng từ SPOTS (trước đây ghi cứng 60.000 nên lệch giá thật trong game).
      const spFee = SPOTS.find((q) => q.id === l.id)?.fee ?? 0;
      b.signAt(w / 2, 2.9, 3.58, 3.2, 0.7, 'CHỖ BÁN HÀNG', { bg: '#ffd400', fg: '#1b1c1f', border: '#1b1c1f', sub: spFee > 0 ? `Phí chỗ ${spFee.toLocaleString('vi-VN')}₫/ngày` : 'Hẻm Công Nhân — tự do', subFg: '#c8102e' }, 0, -1, 80);
      spotMark(b, w / 2, 0.95);
      break;
    }
  }
}
/** Vạch sơn vàng đánh dấu chỗ đặt quầy. */
export function spotMark(b: Builder, x: number, z: number) {
  const M = b.marks, c = 0xf5c531, y = 0.135;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    M.quad(x + sx * 1.3 - 0.3, y, z + sz * 0.85 + 0.04, x + sx * 1.3 + 0.3, y, z + sz * 0.85 + 0.04, x + sx * 1.3 + 0.3, y, z + sz * 0.85 - 0.04, x + sx * 1.3 - 0.3, y, z + sz * 0.85 - 0.04, c);
  }
  const [wx, wz] = b.W(x, z); b.world.spotsMark.push({ x: wx, y: 0.13, z: wz, yaw: b.fr.yaw + Math.PI });
}

/** Sạp chợ ngoài trời: bàn hai tầng, mỗi ô một mặt hàng, người bán đứng phía sau. Khách đứng phía -z. */
export function marketStall(b: Builder, shop: string, R: RNG, tarp: number) {
  const D = b.detail, L = b.lit, def = SHOPS[shop];
  D.box(0, 0, -0.33, 4.5, 0.72, 0.62, 0x8a6a4a, 0xa98a62, 0.15); D.box(0, 0, 0.3, 4.5, 0.92, 0.62, 0x7a5c40, 0xa98a62, 0.15);
  b.collide(-2.25, -0.64, 2.25, 0.62);
  const wet = shop === 'm_thit' || shop === 'm_haisan';
  if (wet) { D.box(0, 0.72, -0.33, 4.4, 0.04, 0.58, 0xdfe9ee, 0xeef6fa); D.box(0, 0.92, 0.3, 4.4, 0.04, 0.58, 0xdfe9ee, 0xeef6fa); }
  // Chia hàng theo nhóm 8 ô: sạp ít hàng (5–8 món) vẫn nằm gọn giữa quầy, sạp nhiều (vd tiệm bánh 6 loại)
  // thì tự sang hàng sau — trước đây cố định 5 ô/hàng nên tiệm bánh chỉ bày được 5 trên 6 loại.
  const perRow = Math.min(8, Math.ceil(def.items.length / 2));
  const nItems = Math.min(def.items.length, 10);
  for (let i = 0; i < nItems; i++) {
    const row = i < perRow ? 0 : 1, k = row === 0 ? i : i - perRow, n = row === 0 ? Math.min(perRow, nItems) : nItems - perRow;
    const x = (k - (n - 1) / 2) * (n > 5 ? 0.56 : 0.88);
    display(b, D, shop, i, x, row ? 0.96 : 0.76, row ? 0.3 : -0.33, R);
  }
  for (const sx of [-2.3, 2.3]) for (const sz of [-1.0, 1.9]) L.cyl(sx, 0, sz, 0.035, 2.9, 0x8a8f96, 5);
  L.quad(2.5, 2.55, -1.3, -2.5, 2.55, -1.3, -2.5, 2.95, 2.1, 2.5, 2.95, 2.1, tarp); L.quad(-2.5, 2.54, -1.3, 2.5, 2.54, -1.3, 2.5, 2.94, 2.1, -2.5, 2.94, 2.1, shade(tarp, 0.7));
  b.signAt(0, 2.1, -1.28, 3.4, 0.46, def.name, { bg: '#fff7d6', fg: '#7a0f1e', border: '#c8102e', font: 'hand' }, 0, -1, 56, true);
  b.anchor('v_' + shop, 0, 0.12, 1.35, Math.PI); plasticStool(D, 0.9, 0.12, 1.6, 0xd9463c, 0.36);
  for (let i = 0; i < 3; i++) D.box(-1.7 + i * 0.7, 0.12, 1.75, 0.55, R.range(0.25, 0.5), 0.4, R.pick([0x8fbf6a, 0xd9a05a, 0x6a8ab5, 0xc9b28a]), undefined, 0.15);
  D.box(1.9, 0.92, 0.3, 0.28, 0.06, 0.24, 0x55585e); D.cyl(1.9, 0.98, 0.3, 0.13, 0.02, 0xd9dde2, 8);
  b.collide(-2.2, 1.55, -0.2, 2.0);
}
export { fridgeModel, basketModel, plasticTable };
