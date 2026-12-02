// THÀNH TÍCH — luật & tiến độ (dữ liệu định nghĩa nằm ở `data/achieve.ts`, UI chỉ vẽ).
//
// Vì sao làm ở đây: `TODO.md` §8 ghi “chưa có bảng thành tích / thống kê sau khi chơi xong (mới có tổng kết
// cuối ngày)”. Bảng cuối ngày chỉ nói hôm nay; người chơi không có chỗ nào thấy **cả chặng đường** đã đi.
// Bản lưu chỉ cần thêm một mảng id (`g.flags.ach`), nên bản lưu cũ mở lên vẫn chạy: thành tích đã đạt sẽ tự
// được mở ở lần kiểm đầu tiên (không mất gì, không cần đổi phiên bản bản lưu).
import type { Game } from './state';
import { ACHIEVES, AchieveDef } from '../data/achieve';
import { clamp } from '../core/util';
import { bus, toast } from '../core/bus';

/** Danh sách id đã mở (bản lưu cũ không có ⇒ rỗng). */
export const doneIds = (g: Game): Set<string> => new Set(Array.isArray(g.ach) ? g.ach : []);

/** Tiến độ hiện tại, kẹp trong [0, goal] để thanh tiến độ không tràn. */
export const progressOf = (g: Game, a: AchieveDef): number => clamp(Math.floor(a.prog(g)), 0, a.goal);

/** Đã đạt chưa — tính cả trường hợp đủ điều kiện nhưng chưa kịp mở khoá. */
export function isDone(g: Game, a: AchieveDef): boolean {
  return doneIds(g).has(a.id) || progressOf(g, a) >= a.goal;
}

/** Thành tích hiện ra trong sổ (có `show()` thì chờ điều kiện mới hiện). */
export const shown = (g: Game): AchieveDef[] => ACHIEVES.filter((a) => !a.show || a.show(g));

/**
 * Mở khoá những thành tích vừa đạt. Trả về đúng các mục VỪA mở để nơi gọi báo cho người chơi
 * (không bao giờ báo lại mục đã mở, nên mở sổ ra xem không bị dội thông báo).
 */
export function syncAchievements(g: Game): AchieveDef[] {
  const have = doneIds(g);
  const fresh: AchieveDef[] = [];
  for (const a of shown(g)) if (!have.has(a.id) && progressOf(g, a) >= a.goal) { have.add(a.id); fresh.push(a); }
  if (fresh.length) { g.ach = [...have]; bus.emit('save', 'thanh tich'); }
  return fresh;
}

export interface AchRow { def: AchieveDef; prog: number; done: boolean; }
export interface AchSummary { done: number; total: number; rows: AchRow[]; }

/** Toàn bộ bảng để UI vẽ: đã đạt / tổng, và từng dòng kèm tiến độ. */
export function summary(g: Game): AchSummary {
  const rows: AchRow[] = shown(g).map((def) => ({ def, prog: progressOf(g, def), done: isDone(g, def) }));
  // Đã đạt lên trước, còn lại theo độ gần đạt (cho người chơi thấy “sắp tới”).
  rows.sort((x, y) => Number(y.done) - Number(x.done) || y.prog / y.def.goal - x.prog / x.def.goal);
  return { done: rows.filter((r) => r.done).length, total: rows.length, rows };
}

/** Câu chúc mừng khi vừa mở khoá — dùng chung cho thông báo trong game và bảng cuối ngày. */
export const newLine = (a: AchieveDef) => `Thành tích mới: ${a.name} — ${a.desc}`;

/** Báo (toast) các thành tích vừa đạt; trả về số cái vừa mở. */
export function announce(g: Game): number {
  const fresh = syncAchievements(g);
  for (const a of fresh) toast(newLine(a), 'good', a.icon, true);
  return fresh.length;
}
