/**
 * LƯỢT 80 (sửa lần 2) — BÀN BIDA NHÌN TỪ TRÊN, VẼ BẰNG CANVAS 2D.
 *
 * Hai lần trước ván bida dựng bàn bằng hình khối 3D *trong* cảnh, và hai lần đều hỏng vì cảnh:
 * lần đầu camera nằm sau quầy tính giờ nên chỉ thấy một mảng tường, lần sau dựng bàn thật nhưng người
 * chơi vẫn báo “cả chơi bida và xem đều không hoạt động”. Dựa vào góc nhìn 3D trong một căn quán chật
 * là đánh cược — nên nay **bàn được vẽ hẳn trên một khung 2D phủ giữa màn hình** (đúng khuôn bàn cờ
 * với Ông Tư): luôn thấy trọn sáu lỗ, ba bi màu, bi cái, đường ngắm và cây cơ, không phụ thuộc camera.
 *
 * Vật lý vẫn tính bằng mét trên hệ trục của bàn (`u` ngang, `v` dọc, gốc ở tâm bàn), rồi `toPx` đổi
 * sang điểm ảnh — nhờ vậy phần luật (`anim.bidaPhysics`) không phải biết gì về màn hình.
 */

/** Bàn 8 feet: nửa bề ngang 0,78 m, nửa bề dài 1,46 m, bi bán kính 2,8 cm. */
export const BIDA_HW = 0.78, BIDA_HL = 1.46, BIDA_R = 0.028;
/** Sáu lỗ đúng như bàn thật: bốn góc + hai lỗ giữa hai băng DÀI (băng ngắn không có lỗ). */
export const BIDA_POCKETS: readonly [number, number][] = [
  [-BIDA_HW, BIDA_HL], [0, BIDA_HL], [BIDA_HW, BIDA_HL],
  [-BIDA_HW, -BIDA_HL], [0, -BIDA_HL], [BIDA_HW, -BIDA_HL],
];
/** Bề dày băng gỗ vẽ ngoài mặt nỉ (mét, chỉ để vẽ). */
export const BIDA_RAIL = 0.11;

export interface BidaBoardLayout {
  /** Điểm ảnh trên một mét. */
  scale: number;
  /** Tâm bàn trên khung vẽ. */
  cx: number;
  cy: number;
  /** Đổi toạ độ bàn (mét) sang điểm ảnh. `v` dương là hướng lên trên màn hình. */
  toPx: (u: number, v: number) => [number, number];
}

/** Chia khung vẽ cho vừa bàn (giữ đúng tỉ lệ thật, không méo bàn). */
export function bidaBoardLayout(w: number, h: number): BidaBoardLayout {
  const halfW = BIDA_HW + BIDA_RAIL, halfL = BIDA_HL + BIDA_RAIL;
  // Chừa 3% mỗi cạnh để bóng đổ của khung gỗ không bị cắt.
  const scale = Math.min((w * 0.94) / (2 * halfW), (h * 0.94) / (2 * halfL));
  const cx = w / 2, cy = h / 2;
  return { scale, cx, cy, toPx: (u, v) => [cx + u * scale, cy - v * scale] };
}

export interface BidaBallView {
  u: number; v: number; color: string; num: number; alive: boolean;
}

export interface BidaView {
  balls: BidaBallView[];
  cue: { u: number; v: number };
  /** Hướng ngắm (radian): 0 = đánh thẳng lên (v+), dương = xoay sang phải. */
  aim: number;
  /** Lực đang canh 0..1. */
  pow: number;
  rolling: boolean;
  potted: number;
  shots: number;
  /** Đang coi người khác chơi (không có cây cơ của mình, có nhãn “đang coi”). */
  watch?: boolean;
}

/** Vẽ cả bàn: khung gỗ, nỉ, sáu lỗ, bi, đường ngắm, cây cơ. */
export function drawBidaBoard(c2d: CanvasRenderingContext2D, w: number, h: number, view: BidaView) {
  const L = bidaBoardLayout(w, h), s = L.scale, px = L.toPx;
  c2d.clearRect(0, 0, w, h);
  c2d.save();
  c2d.translate(L.cx, L.cy);

  // ── khung gỗ + mặt nỉ ──
  const ow = (BIDA_HW + BIDA_RAIL) * s, ol = (BIDA_HL + BIDA_RAIL) * s;
  c2d.fillStyle = '#3c2413';
  roundRect(c2d, -ow, -ol, ow * 2, ol * 2, s * 0.09);
  c2d.fill();
  c2d.fillStyle = '#5a3a22';
  roundRect(c2d, -ow + s * 0.035, -ol + s * 0.035, (ow - s * 0.035) * 2, (ol - s * 0.035) * 2, s * 0.07);
  c2d.fill();
  c2d.fillStyle = '#1e7a44';
  c2d.fillRect(-BIDA_HW * s, -BIDA_HL * s, BIDA_HW * 2 * s, BIDA_HL * 2 * s);
  // vệt sáng trên mặt nỉ cho có khối
  const g = c2d.createLinearGradient(-BIDA_HW * s, -BIDA_HL * s, BIDA_HW * s, BIDA_HL * s);
  g.addColorStop(0, 'rgba(255,255,255,.10)');
  g.addColorStop(0.55, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,0,.14)');
  c2d.fillStyle = g;
  c2d.fillRect(-BIDA_HW * s, -BIDA_HL * s, BIDA_HW * 2 * s, BIDA_HL * 2 * s);

  // ── sáu lỗ ──
  for (const [pu, pv] of BIDA_POCKETS) {
    const [x, y] = px(pu, pv);
    c2d.fillStyle = '#14161a';
    c2d.beginPath(); c2d.arc(x, y, BIDA_R * s * 2.6, 0, Math.PI * 2); c2d.fill();
    c2d.strokeStyle = 'rgba(0,0,0,.5)'; c2d.lineWidth = Math.max(1, s * 0.006);
    c2d.beginPath(); c2d.arc(x, y, BIDA_R * s * 2.6, 0, Math.PI * 2); c2d.stroke();
  }

  // ── đường ngắm: từ bi cái tới chỗ chạm đầu tiên (bi hoặc băng) ──
  const dirU = Math.sin(view.aim), dirV = Math.cos(view.aim);
  if (!view.rolling) {
    const hit = firstContact(view.cue, dirU, dirV, view.balls);
    const [ax, ay] = px(view.cue.u, view.cue.v);
    const [bx, by] = px(view.cue.u + dirU * hit.t, view.cue.v + dirV * hit.t);
    c2d.setLineDash([s * 0.03, s * 0.025]);
    c2d.strokeStyle = 'rgba(255,255,255,.72)';
    c2d.lineWidth = Math.max(1.5, s * 0.008);
    c2d.beginPath(); c2d.moveTo(ax, ay); c2d.lineTo(bx, by); c2d.stroke();
    c2d.setLineDash([]);
    // vòng “bi ma” đúng chỗ bi cái sẽ chạm
    c2d.strokeStyle = 'rgba(255,255,255,.9)';
    c2d.beginPath(); c2d.arc(bx, by, BIDA_R * s, 0, Math.PI * 2); c2d.stroke();
  }

  // ── bi ──
  const ball = (u: number, v: number, r: number, fill: string, num?: number) => {
    const [x, y] = px(u, v);
    c2d.beginPath(); c2d.arc(x, y, r, 0, Math.PI * 2);
    c2d.fillStyle = 'rgba(0,0,0,.28)'; c2d.fill();
    c2d.beginPath(); c2d.arc(x, y - r * 0.12, r, 0, Math.PI * 2);
    c2d.fillStyle = fill; c2d.fill();
    c2d.strokeStyle = 'rgba(0,0,0,.35)'; c2d.lineWidth = Math.max(1, r * 0.12); c2d.stroke();
    if (num) {
      c2d.fillStyle = '#fff';
      c2d.font = `700 ${Math.max(7, Math.round(r * 0.95))}px system-ui, sans-serif`;
      c2d.textAlign = 'center'; c2d.textBaseline = 'middle';
      c2d.fillText(String(num), x, y - r * 0.12);
    }
  };
  for (const b of view.balls) if (b.alive) ball(b.u, b.v, BIDA_R * s, b.color, b.num);
  ball(view.cue.u, view.cue.v, BIDA_R * s, '#f6f4ec');

  // ── cây cơ: nằm sau bi cái, lùi ra theo lực đang canh ──
  if (!view.watch) {
    const back = 0.5 + view.pow * 0.22;
    const [x0, y0] = px(view.cue.u - dirU * back, view.cue.v - dirV * back);
    const [x1, y1] = px(view.cue.u - dirU * (back + 0.9), view.cue.v - dirV * (back + 0.9));
    c2d.strokeStyle = '#e0c8a0'; c2d.lineWidth = Math.max(2, s * 0.016); c2d.lineCap = 'round';
    c2d.beginPath(); c2d.moveTo(x0, y0); c2d.lineTo(x1, y1); c2d.stroke();
    c2d.strokeStyle = '#4a2f1c'; c2d.lineWidth = Math.max(2, s * 0.016);
    const [x2, y2] = px(view.cue.u - dirU * (back + 0.52), view.cue.v - dirV * (back + 0.52));
    c2d.beginPath(); c2d.moveTo(x1, y1); c2d.lineTo(x2, y2); c2d.stroke();
  }
  c2d.restore();
}

/**
 * Chỗ đầu tiên đường ngắm gặp vật cản: bi khác (coi như hai bi chạm nhau khi tâm cách 2 bán kính)
 * hay băng. Trả về quãng đường tính từ tâm bi cái. Chỉ để vẽ vòng “bi ma”, không ảnh hưởng luật.
 */
export function firstContact(
  cue: { u: number; v: number }, dirU: number, dirV: number, balls: readonly BidaBallView[],
): { t: number } {
  let best = Infinity;
  for (const b of balls) {
    if (!b.alive) continue;
    const fu = b.u - cue.u, fv = b.v - cue.v;
    const proj = fu * dirU + fv * dirV;
    if (proj <= 0) continue;
    const perp2 = fu * fu + fv * fv - proj * proj;
    const rr = (BIDA_R * 2) ** 2;
    if (perp2 > rr) continue;
    const t = proj - Math.sqrt(rr - perp2);
    if (t > 0 && t < best) best = t;
  }
  // băng: khoảng cách tới thành nỉ theo hướng đang ngắm
  const tx = dirU > 1e-6 ? (BIDA_HW - BIDA_R - cue.u) / dirU : dirU < -1e-6 ? (-BIDA_HW + BIDA_R - cue.u) / dirU : Infinity;
  const ty = dirV > 1e-6 ? (BIDA_HL - BIDA_R - cue.v) / dirV : dirV < -1e-6 ? (-BIDA_HL + BIDA_R - cue.v) / dirV : Infinity;
  best = Math.min(best, tx, ty);
  return { t: Number.isFinite(best) ? Math.max(0, best) : 0 };
}

function roundRect(c2d: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c2d.beginPath();
  c2d.moveTo(x + r, y);
  c2d.arcTo(x + w, y, x + w, y + h, r);
  c2d.arcTo(x + w, y + h, x, y + h, r);
  c2d.arcTo(x, y + h, x, y, r);
  c2d.arcTo(x, y, x + w, y, r);
  c2d.closePath();
}
