// NHIỆM VỤ HẰNG NGÀY CỦA BÀ NĂM LỬA (lượt 77) — phần thuần, test được không cần DOM.
//
// Người chơi dặn: *“Bà Năm Lửa chưa có nhiệm vụ (nv)”* → chốt làm **nhiệm vụ hằng ngày**: mỗi ngày bà giao
// một việc nhỏ, làm xong quay lại nhận công. Việc lấy từ chính những thứ người chơi vẫn làm trong ngày
// (vác bao, bốc cá, chạy bàn, phụ hồ, ép mía, giao hàng, nhặt rác) nên không phải học thêm cơ chế mới —
// chỉ là bà Năm nhìn thấy và trả thêm tiền.
//
// Tiến trình đọc thẳng từ `g.wd` (bộ đếm trong ngày, `rules.endDay()` đã reset sẵn mỗi sáng), còn việc đã
// nhận công hay chưa ghi vào `g.flags['dailyClaimDay']` để bản lưu cũ vẫn mở được.
import { Game } from './state';
import { clamp } from '../core/util';
import { addRespect } from './gang';

export interface DailyTask {
  id: string;
  /** Tên việc, hiện trên nút hội thoại. */
  name: string;
  /** Lời bà Năm dặn — đọc lên là hiểu phải làm gì, không cần nhìn số. */
  desc: string;
  /** Cần bao nhiêu lần/đơn/bao… */
  need: number;
  /** Đơn vị đếm, ghép vào câu tiến trình. */
  unit: string;
  /** Tiền công bà trả. */
  pay: number;
  /** Uy tín băng được cộng. */
  respect: number;
}

export const DAILY_TASKS: DailyTask[] = [
  { id: 'bao', name: 'Vác sáu bao gạo', desc: 'Sáng mai ra xe tải vác sáu bao gạo về sạp dì Hai. Bà trả thêm, đừng để rơi vãi.', need: 6, unit: 'bao', pay: 26000, respect: 3 },
  { id: 'ca', name: 'Bốc một ca cá', desc: 'Ra bến cá bốc một ca cho anh Sáu Lực. Bà coi tay nghề mày có vững không.', need: 1, unit: 'ca', pay: 22000, respect: 3 },
  { id: 'ban', name: 'Chạy bàn một ca', desc: 'Quán cà phê đang thiếu người bưng bàn. Làm một ca cho tử tế, đừng làm đổ.', need: 1, unit: 'ca', pay: 20000, respect: 3 },
  { id: 'cong', name: 'Phụ hồ một ca', desc: 'Công trường phố Trung Tâm cần người. Một ca thôi, bà trả thêm cho.', need: 1, unit: 'ca', pay: 24000, respect: 3 },
  { id: 'mia', name: 'Ép sáu ly mía', desc: 'Xe mía đầu chợ đang đông. Ép sáu ly ngon lành, khách chê là bà không trả đâu.', need: 6, unit: 'ly', pay: 18000, respect: 3 },
  { id: 'giao', name: 'Giao ba đơn hàng', desc: 'Bảng việc làm có đơn giao hàng. Giao ba đơn đúng hẹn cho bà coi.', need: 3, unit: 'đơn', pay: 24000, respect: 3 },
  { id: 'dep', name: 'Nhặt năm vỏ chai', desc: 'Quanh chợ rác đầy. Nhặt năm vỏ chai đem bán — bà không thích người ăn không ngồi rồi.', need: 5, unit: 'vỏ', pay: 14000, respect: 2 },
];

/** Việc của hôm nay — chọn theo ngày nên mỗi sáng mở ra đã thấy việc mới, vào lại vẫn đúng việc đó. */
export function dailyTask(g: Game): DailyTask {
  const i = Math.abs(Math.floor(g.day * 5 + (g.seed % 7) * 3)) % DAILY_TASKS.length;
  return DAILY_TASKS[i];
}

/** Đã làm được bao nhiêu trong hôm nay. */
export function dailyProgress(g: Game): number {
  const t = dailyTask(g);
  const w = g.wd;
  switch (t.id) {
    case 'bao': return w.sacks;
    case 'ca': return w.cargoShifts;
    case 'ban': return w.cafeShifts;
    case 'cong': return w.siteShifts;
    case 'mia': return w.miaCups;
    case 'giao': return w.deliveries;
    case 'dep': return w.picked.length;
    default: return 0;
  }
}

/** Đã nhận công việc hôm nay chưa. */
export const dailyClaimed = (g: Game) => g.flags.dailyClaimDay === g.day;

/** Đủ điều kiện nhận công chưa (làm đủ và chưa nhận). */
export function dailyReady(g: Game): boolean {
  return !dailyClaimed(g) && dailyProgress(g) >= dailyTask(g).need;
}

/** Câu tiến trình để in trên nút: “4/6 bao · chưa xong” hoặc “đã nhận công”. */
export function dailyLine(g: Game): string {
  const t = dailyTask(g), p = Math.min(dailyProgress(g), t.need);
  if (dailyClaimed(g)) return 'Hôm nay nhận công rồi, mai quay lại';
  if (p >= t.need) return `Xong ${t.need}/${t.need} ${t.unit} — vô nhận công`;
  return `${p}/${t.need} ${t.unit} · ${Math.max(0, t.need - p)} ${t.unit} nữa`;
}

/**
 * Nhận công. Trả `null` khi chưa đủ hoặc đã nhận rồi — lớp hội thoại dựa vào đó để nói đúng câu.
 * Thưởng thêm một chút uy tín ngoài phố: làm việc cho bà Năm thì hàng xóm cũng thấy.
 */
export function dailyClaim(g: Game): { pay: number; respect: number; rep: number } | null {
  if (!dailyReady(g)) return null;
  const t = dailyTask(g);
  g.cash += t.pay;
  g.led.side += t.pay;
  addRespect(g, t.respect);
  const rep = 1;
  g.rep = clamp(g.rep + rep, 0, 100);
  g.flags.dailyClaimDay = g.day;
  return { pay: t.pay, respect: t.respect, rep };
}

/** Số ngày đã làm xong việc của bà Năm — để bà nhớ mặt người siêng. */
export const dailyStreak = (g: Game) => Math.round(g.flags.dailyStreak ?? 0);
/** Ghi thêm một ngày xong việc (hội thoại gọi ngay sau `dailyClaim`). */
export function dailyMarkStreak(g: Game) { g.flags.dailyStreak = (dailyStreak(g) + 1); }
