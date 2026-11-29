/**
 * LƯỢT 80 (sửa) — chỗ đặt camera cho ván bida.
 *
 * Bản đầu của lượt 80 đặt camera **3,2 m sau tâm bàn** (1,95 m cho người chơi + 1,25 m nữa ra sau).
 * Trong CLB Bida Hạng Nhất bàn số 1 nằm sát quầy tính giờ, nên chỗ ấy rơi đúng vào **quầy và tủ kết**
 * (quầy cao 1,18 m, mặt tủ 1,8 m — camera đặt ở 1,74 m) ⇒ cả khung hình chỉ còn một mảng tường, người
 * chơi không thấy bàn đâu mà ngắm.
 *
 * Nay tách hẳn phép tính ra đây để test được (không dính ba.js):
 * - **Camera nép sát bàn**: 2,35 m tính từ tâm bàn, cao 1,76 m, nhìn xuống mặt nỉ ở 1,12 m. Ở khoảng cách
 *   này, hướng nào quanh bàn cũng còn là lối đi (bàn rộng 1,56 × 2,92 m, quầy cách tâm bàn ~1,9 m).
 * - **Không gần hơn 1,75 m**: bán kính từ tâm bàn tới góc bàn là `hypot(0,78 · 1,46) ≈ 1,66 m`, nên
 *   camera có bị đồ đạc chắn thì `bidaClearDist` (bắn tia trong `AnimSystem`) cũng chỉ rút về 1,75 m —
 *   vẫn ngoài góc bàn, mà vẫn đủ sát để thấy rõ từng viên bi.
 * - **Người chơi đứng sau camera** (2,9 m): thân nhân vật không bao giờ chắn giữa camera và bàn.
 * - **FOV 66°**: ở 2,35 m, khung hình phủ ~3,1 m theo chiều dọc ⇒ thấy trọn bàn dài 2,92 m.
 */

/** Khoảng cách ngang từ tâm bàn tới camera (m). */
export const BIDA_CAM_D = 2.35;
/** Sàn an toàn: gần hơn nữa là camera chui vào góc bàn (nửa đường chéo 1,66 m). */
export const BIDA_CAM_D_MIN = 1.75;
/** Người chơi đứng sau camera — thân nhân vật không chắn tầm nhìn. */
export const BIDA_PLAYER_D = 2.9;
/** Camera cao hơn mặt nỉ 0,64 m; vẫn thấp hơn chụp đèn của quán (đèn treo ở 1,77–1,91 m). */
export const BIDA_CAM_Y = 1.76;
/** Mặt nỉ của bàn *đang vẽ trong cảnh* — cao hơn mặt bàn dựng sẵn của quán (1,055 m) để không bị nó che. */
export const BIDA_LOOK_Y = 1.12;
/** Rộng hơn 54° của các mini-game khác để thấy trọn bàn 2,92 m. */
export const BIDA_FOV = 66;

export interface BidaCamPlan {
  /** Hướng người chơi nhìn vào tâm bàn. */
  yaw: number;
  /** Chỗ đặt nhân vật (sau camera). */
  player: [number, number];
  /** Chỗ đặt camera. */
  cam: [number, number, number];
  /** Điểm camera nhìn vào (tâm bàn, mặt nỉ). */
  look: [number, number, number];
  fov: number;
  /** Khoảng cách ngang thật sự dùng được (sau khi đã nép vì vướng đồ). */
  dist: number;
}

/**
 * Tính chỗ đứng + camera cho ván bida đặt ở tâm bàn `(cx, cz)`.
 * `clearD` là khoảng cách ngang còn trống (do `bidaClearDist` bắn tia ra trước mà ra); bỏ trống thì
 * dùng mặc định 2,35 m.
 */
export function bidaCamPlan(
  cx: number,
  cz: number,
  px: number,
  pz: number,
  fallbackYaw: number,
  clearD = BIDA_CAM_D,
): BidaCamPlan {
  const dx = cx - px, dz = cz - pz;
  // Người chơi đứng ngay trên bàn (hiếm) thì lấy hướng họ đang nhìn.
  const yaw = Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : fallbackYaw;
  const s = Math.sin(yaw), c = Math.cos(yaw);
  const dist = Math.min(BIDA_CAM_D, Math.max(BIDA_CAM_D_MIN, clearD));
  return {
    yaw,
    player: [cx - s * BIDA_PLAYER_D, cz - c * BIDA_PLAYER_D],
    cam: [cx - s * dist, BIDA_CAM_Y, cz - c * dist],
    look: [cx, BIDA_LOOK_Y, cz],
    fov: BIDA_FOV,
    dist,
  };
}
