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
/**
 * Sáu lỗ đúng như bàn thật: bốn góc + hai lỗ giữa hai băng DÀI.
 *
 * LƯỢT 95 — sửa lại toạ độ: bàn được VẼ DỌC trên màn hình (trục `v` là bề dài 2,92 m), nên hai
 * băng dài chạy theo hai bên trái/phải (`u = ±BIDA_HW`), còn `v = ±BIDA_HL` là hai BĂNG NGẮN ở
 * đầu/cuối bàn. Bản cũ đặt lỗ giữa ở `[0, ±BIDA_HL]` ⇒ mỗi đầu bàn có ba lỗ, còn hai băng dài
 * không có lỗ giữa nào; vật lý `inPocket` cũng dùng chính mảng này nên bi rơi cả vào “lỗ ma”.
 */
export const BIDA_POCKETS: readonly [number, number][] = [
  [-BIDA_HW, -BIDA_HL], [BIDA_HW, -BIDA_HL],
  [-BIDA_HW, 0], [BIDA_HW, 0],
  [-BIDA_HW, BIDA_HL], [BIDA_HW, BIDA_HL],
];
/** Bề dày băng gỗ vẽ ngoài mặt nỉ (mét, chỉ để vẽ). */
export const BIDA_RAIL = 0.11;
/** Số lượt đánh trong một ván. Lượt 80 (sửa 5): người chơi xin “cho tới 6 lượt đánh banh” (trước 3). */
export const BIDA_SHOTS = 6;
/**
 * Hướng ngắm xoay được TRỌN VÒNG (trước chỉ ±54°): người chơi xin “tăng góc xoay được thêm”.
 * `BIDA_AIM_SPEED` là tốc độ xoay khi giữ ◀ ▶ (rad/giây) — một vòng 2π mất ~3,3 giây.
 */
export const BIDA_AIM_SPEED = 1.9;
/**
 * Hệ số lực của cú đánh. Lượt 80 (sửa 6): người chơi đòi bi cái “đi xa hơn và mạnh hơn 85%” ⇒ nhân
 * tốc độ bi cái lên 1,85. Vì ma sát là hàm mũ (quãng đường tỉ lệ với tốc độ đầu), nhân 1,85 là bi
 * cái lăn xa thêm đúng 85% — một cú hết tay bây giờ vượt được cả chiều dài bàn (2,92 m).
 */
export const BIDA_HIT_POWER = 1.85;
/** Gói góc về khoảng (−π, π] để xoay vòng tròn mà không phải chặn hai đầu. */
export function wrapAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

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
  // Đường kính bi thật ở cỡ này chỉ ~7 điểm ảnh (bàn 1,78 m vẽ trong ~240 px) — nhỏ tới mức không thấy
  // để mà ngắm, nên bi được vẽ to hơn thực tế một chút; vị trí vẫn đúng từng mét.
  const ballR = Math.max(6, BIDA_R * s * 1.7);
  c2d.clearRect(0, 0, w, h);

  // ── khung gỗ + mặt nỉ ──
  const hw = (BIDA_HW + BIDA_RAIL) * s, hl = (BIDA_HL + BIDA_RAIL) * s;
  const [cx, cy] = px(0, 0);
  c2d.fillStyle = '#3c2413';
  roundRect(c2d, cx - hw, cy - hl, hw * 2, hl * 2, s * 0.09);
  c2d.fill();
  c2d.fillStyle = '#5a3a22';
  roundRect(c2d, cx - hw + s * 0.035, cy - hl + s * 0.035, (hw - s * 0.035) * 2, (hl - s * 0.035) * 2, s * 0.07);
  c2d.fill();
  const [fx, fy] = px(-BIDA_HW, BIDA_HL);
  const feltW = BIDA_HW * 2 * s, feltH = BIDA_HL * 2 * s;
  c2d.fillStyle = '#1e7a44';
  c2d.fillRect(fx, fy, feltW, feltH);
  // vệt sáng trên mặt nỉ cho có khối
  const g = c2d.createLinearGradient(fx, fy, fx + feltW, fy + feltH);
  g.addColorStop(0, 'rgba(255,255,255,.10)');
  g.addColorStop(0.55, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,0,.14)');
  c2d.fillStyle = g;
  c2d.fillRect(fx, fy, feltW, feltH);

  // ── sáu lỗ ──
  for (const [pu, pv] of BIDA_POCKETS) {
    const [x, y] = px(pu, pv);
    c2d.fillStyle = '#14161a';
    c2d.beginPath(); c2d.arc(x, y, ballR * 1.45, 0, Math.PI * 2); c2d.fill();
    c2d.strokeStyle = 'rgba(0,0,0,.45)'; c2d.lineWidth = Math.max(1, s * 0.005);
    c2d.beginPath(); c2d.arc(x, y, ballR * 1.45, 0, Math.PI * 2); c2d.stroke();
  }

  // ── đường ngắm + cây cơ: chỉ vẽ khi bi ĐANG ĐỨNG YÊN ──
  // Lượt 80 (sửa 4): trước đây cây cơ vẫn vẽ bám theo bi cái trong lúc bi lăn ⇒ cây cơ “dính” vào
  // banh, chạy vòng quanh bàn theo nó. Nay bi lăn là cất cơ đi (đúng như ngoài đời: đánh xong rút cơ).
  const dirU = Math.sin(view.aim), dirV = Math.cos(view.aim);
  if (!view.rolling && !view.watch) {
    const [ccx, ccy] = px(view.cue.u, view.cue.v);
    const ux = dirU, uy = -dirV;                       // hướng ngắm trên màn hình (v dương = đi lên)
    // Đầu cơ cách mặt bi một khoảng RÕ RÀNG (2,2 lần đường kính vẽ), lùi thêm khi giữ lực.
    const gap = ballR * 2.2 + view.pow * s * 0.11;
    const len = s * 0.46;
    const hit = firstContact(view.cue, dirU, dirV, view.balls);
    const [bx, by] = px(view.cue.u + dirU * hit.t, view.cue.v + dirV * hit.t);
    // đường ngắm: từ mép bi tới chỗ chạm đầu tiên
    c2d.setLineDash([s * 0.03, s * 0.025]);
    c2d.strokeStyle = 'rgba(255,255,255,.75)';
    c2d.lineWidth = Math.max(1.5, s * 0.008);
    c2d.beginPath();
    c2d.moveTo(ccx + ux * ballR, ccy + uy * ballR);
    c2d.lineTo(bx, by);
    c2d.stroke();
    c2d.setLineDash([]);
    // vòng “bi ma” đúng chỗ bi cái sẽ chạm
    c2d.strokeStyle = 'rgba(255,255,255,.9)';
    c2d.beginPath(); c2d.arc(bx, by, ballR, 0, Math.PI * 2); c2d.stroke();
    // cây cơ: cán gỗ, ngọn trắng — nằm sau bi, không chạm bi
    c2d.lineCap = 'round';
    const x0 = ccx - ux * gap, y0 = ccy - uy * gap;
    const x1 = ccx - ux * (gap + len * 0.45), y1 = ccy - uy * (gap + len * 0.45);
    const x2 = ccx - ux * (gap + len), y2 = ccy - uy * (gap + len);
    c2d.strokeStyle = '#e6d2ac'; c2d.lineWidth = Math.max(2, s * 0.016);
    c2d.beginPath(); c2d.moveTo(x0, y0); c2d.lineTo(x1, y1); c2d.stroke();
    c2d.strokeStyle = '#4a2f1c';
    c2d.beginPath(); c2d.moveTo(x1, y1); c2d.lineTo(x2, y2); c2d.stroke();
  }

  // ── bi ──
  const ball = (u: number, v: number, fill: string, num?: number) => {
    const [x, y] = px(u, v);
    c2d.beginPath(); c2d.arc(x, y + ballR * 0.18, ballR, 0, Math.PI * 2);
    c2d.fillStyle = 'rgba(0,0,0,.3)'; c2d.fill();
    c2d.beginPath(); c2d.arc(x, y, ballR, 0, Math.PI * 2);
    c2d.fillStyle = fill; c2d.fill();
    c2d.strokeStyle = 'rgba(0,0,0,.38)'; c2d.lineWidth = Math.max(1, ballR * 0.14); c2d.stroke();
    // chấm sáng nhỏ cho bi tròn trịa
    c2d.beginPath(); c2d.arc(x - ballR * 0.3, y - ballR * 0.32, ballR * 0.3, 0, Math.PI * 2);
    c2d.fillStyle = 'rgba(255,255,255,.55)'; c2d.fill();
    if (num) {
      c2d.fillStyle = '#fff';
      c2d.font = `700 ${Math.max(8, Math.round(ballR * 1.15))}px system-ui, sans-serif`;
      c2d.textAlign = 'center'; c2d.textBaseline = 'middle';
      c2d.fillText(String(num), x, y);
    }
  };
  for (const b of view.balls) if (b.alive) ball(b.u, b.v, b.color, b.num);
  ball(view.cue.u, view.cue.v, '#f6f4ec');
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
