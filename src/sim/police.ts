// CÔNG AN PHƯỜNG — mức "bị để ý" (wanted), phạt hành chính, tạm giữ ở phường và lao động khổ sai.
// Toàn bộ là logic thuần để kiểm thử được (xem tests/police.test.ts); phần gọi hội thoại, tua thời gian
// và đặt người chơi vào buồng giam nằm ở game/acts.ts.
import { clamp, round1k } from '../core/util';
import { Game, STAT_MAX, absMin } from './state';
import { toast } from '../core/bus';

/** Một cú đấm giữa đường làm công an để ý bao nhiêu. */
export const HEAT_PUNCH = 18;
/** Ngưỡng bị gọi lại hỏi giấy tờ. */
export const WANTED_ALERT = 45;
/** Mỗi phút ngoài đường nguôi đi bao nhiêu. */
export const HEAT_COOL = 0.25;
/** Nộp phạt xong thì bớt được chừng này. */
export const HEAT_FINE = 45;

export const addHeat = (g: Game, n: number) => { g.wanted = clamp(g.wanted + n, 0, 100); };
/** Nguôi dần theo thời gian (gọi mỗi phút trong game). */
export function cool(g: Game, minutes: number) {
  if (g.jailUntil > 0) return;
  g.wanted = clamp(g.wanted - minutes * HEAT_COOL, 0, 100);
}
/** Công an có để ý không: đủ ngưỡng và chưa bị gọi cách đây ít phút. */
export function shouldStop(g: Game): boolean {
  if (g.jailUntil > 0) return false;
  if (g.wanted < WANTED_ALERT) return false;
  return absMin(g) >= (g.flags.policeCool ?? 0);
}

/** Tiền phạt hành chính: cơ bản + theo mức bị để ý, càng vào phường nhiều lần càng nặng. */
export function fine(g: Game): number {
  const times = g.flags.jail ?? 0;
  return round1k(60000 + g.wanted * 900 + times * 40000);
}
/**
 * LƯỢT 83: nộp phạt hay cãi được thì hồ sơ phải xuống DƯỚI ngưỡng bị gọi.
 *
 * Trước đây nộp phạt chỉ trừ 45 điểm: ai đang bị để ý 90–100 thì nộp xong vẫn còn 45–55, tức là **vẫn
 * đủ ngưỡng**, và đúng 60 phút sau chú công an lại gọi — người chơi gọi đó là “bắt quài”. Cãi được thì
 * trừ 15 nên từ 60 xuống đúng 45, cũng vẫn đủ ngưỡng. Nay cả hai đường đều kéo hồ sơ xuống dưới ngưỡng
 * (chừa 10 điểm) — đã nộp phạt / đã được bỏ qua thì thôi, không quay lại đòi nữa.
 */
const clearRecord = (g: Game, drop: number) => {
  g.wanted = clamp(Math.min(g.wanted - drop, WANTED_ALERT - 10), 0, 100);
};
/** Nộp phạt: trừ tiền, sạch hồ sơ, nghỉ một lúc mới có thể bị để ý lại. false nếu không đủ tiền. */
export function payFine(g: Game): boolean {
  const f = fine(g);
  if (g.cash < f) return false;
  g.cash -= f; g.led.other += f;
  clearRecord(g, HEAT_FINE);
  g.flags.policeCool = absMin(g) + 60;
  return true;
}
/** Cãi được thì chỉ bị nhắc, không bị giữ. */
export function letGo(g: Game) {
  clearRecord(g, 15);
  g.flags.policeCool = absMin(g) + 45;
}

/**
 * Có bị khám vì hàng cấm không (lượt 71): chỉ khi đang giữ hàng và mức bị để ý đã cao, hoặc bị gọi lại hỏi
 * giấy tờ đúng lúc. Tỷ lệ nhỏ để không thành “cứ giữ hàng là bị bắt”, nhưng **không bao giờ bằng 0** — giữ
 * hàng cấm là luôn có rủi ro, đúng như câu thoại của đại ca.
 */
export function contrabandRisk(g: Game): number {
  const kinds = g.gang ? Object.keys(g.gang.stock).length : 0;
  if (!g.gang || kinds === 0) return 0;
  return clamp(0.04 + g.wanted / 400, 0.04, 0.3);
}

/**
 * Mỗi 60 phút trong game: nếu đang giữ hàng cấm thì có một lần “khám bất ngờ”. Trả `true` khi vừa bị khám —
 * nơi gọi (`game/update`) sẽ cho công an gọi lại (`acts.caught`), ở đó có màn hình phạt nặng đầy đủ.
 * Xác suất nhỏ nhưng **người chơi luôn nhìn thấy rủi ro** khi mua hàng: câu thoại ghi rõ mức phạt, và mức
 * bị để ý càng cao thì càng dễ bị khám (`contrabandRisk`).
 */
export function contrabandSweep(g: Game): boolean {
  const p = contrabandRisk(g);
  if (p <= 0 || inJail(g)) return false;
  if (g.flags.sweepDay === g.day && (g.flags.sweepMin ?? -99) > absMin(g) - 120) return false; // đừng dồn dập
  if (Math.random() > p / 12) return false;   // mỗi giờ ~4 số ⇒ 4 giờ giữ hàng có ~15–30% bị khám
  g.flags.sweepDay = g.day; g.flags.sweepMin = absMin(g);
  return true;
}

/** Số giờ tạm giữ: theo mức bị để ý, tái phạm thì lâu hơn. */
export function sentenceHours(g: Game): number {
  const times = g.flags.jail ?? 0;
  return clamp(2 + Math.floor(g.wanted / 18) + times * 2, 2, 12);
}
/** Bị giữ ở phường: hết hạn mới thả, trong buồng giam thì không bị để ý nữa. */
export function jail(g: Game, hours = sentenceHours(g)) {
  g.jailUntil = absMin(g) + Math.max(1, Math.round(hours)) * 60;
  g.wanted = 0;
  g.flags.jail = (g.flags.jail ?? 0) + 1;
  g.flags.jailDay = g.day;
}
export const jailLeft = (g: Game) => Math.max(0, g.jailUntil - absMin(g));
export const inJail = (g: Game) => g.jailUntil > absMin(g);

/** Một giờ đập đá / quét sân: bớt thêm một giờ tạm giữ, nhưng mất sức. Phải gọi sau khi đã tua 60 phút. */
export function labour(g: Game): boolean {
  if (!inJail(g)) return false;
  const minLeft = absMin(g) + 30;
  g.jailUntil = Math.max(minLeft, g.jailUntil - 60);
  g.st.health = clamp(g.st.health - 5, 0, STAT_MAX);
  g.st.energy = clamp(g.st.energy - 12, 0, STAT_MAX);
  g.st.hygiene = clamp(g.st.hygiene - 8, 0, STAT_MAX);
  g.st.mood = clamp(g.st.mood - 6, 0, STAT_MAX);
  g.st.hunger = clamp(g.st.hunger - 8, 0, STAT_MAX);
  return true;
}

/** Hết hạn tạm giữ: ra khỏi buồng, mất uy tín và tinh thần, người thì lem luốc. */
export function release(g: Game) {
  g.jailUntil = 0;
  g.rep = clamp(g.rep - 8, 0, 100);
  g.st.mood = clamp(g.st.mood - 10, 0, STAT_MAX);
  g.st.hygiene = clamp(g.st.hygiene - 18, 0, STAT_MAX);
  toast('Hết hạn tạm giữ, chú công an mở cửa: “Về đi, lần sau đừng để tôi gặp lại.”', 'warn', 'badge', true);
}
