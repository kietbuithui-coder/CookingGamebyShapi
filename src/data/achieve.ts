// THÀNH TÍCH — bảng “đã làm được gì” sau nhiều ngày chơi.
//
// Việc còn treo trong `TODO.md` §8: “chưa có bảng thành tích / thống kê sau khi chơi xong (mới có tổng kết cuối ngày)”.
// Thiết kế ở đây giữ đúng luật chung của repo:
//  · **Dữ liệu định nghĩa ở `data/`** (tệp này) — mỗi thành tích một dòng, không rải if-else khắp nơi;
//  · **Luật/kiểm tra ở `sim/`** (`sim/achieve.ts`: tính tiến độ, mở khoá, trả về cái vừa mở);
//  · **UI chỉ vẽ** (tab “Thành tích” trong Sổ tay).
// Điều kiện đọc thẳng từ ván (`Game`) nên không cần lưu gì thêm ngoài danh sách id đã mở (`g.flags.ach`).
import type { Game } from '../sim/state';

export interface AchieveDef {
  id: string;
  /** Tên ngắn hiện trong danh sách. */
  name: string;
  /** Câu giải thích: đạt được bằng cách nào, đếm cái gì. */
  desc: string;
  /** Biểu tượng trong `ui.ts` (`ic(...)`). */
  icon: string;
  /** Mốc cần đạt. */
  goal: number;
  /** Tiến độ hiện tại, kẹp trong [0, goal] khi hiện. */
  prog: (g: Game) => number;
  /** Ẩn hẳn khỏi danh sách cho tới khi điều kiện này đúng (thành tích “cửa sau”, tránh dội bom từ đầu). */
  show?: (g: Game) => boolean;
  /** Đơn vị hiện cạnh số (mặc định rỗng). */
  unit?: string;
}

const knownRecipes = (g: Game) => Object.values(g.rec).filter((r) => r.known).length;
const regulars = (g: Game) => Object.keys(g.rel).filter((id) => (g.rel[id]?.n ?? 0) > 0).length;

export const ACHIEVES: AchieveDef[] = [
  {
    id: 'khach_dau', name: 'Mẻ hàng đầu tiên', icon: 'star', goal: 1, unit: 'khách',
    desc: 'Bán được món đầu tiên cho người lạ — từ đây mới gọi là mở quán.',
    prog: (g) => g.tot.served,
  },
  {
    id: 'tram_khach', name: 'Trăm khách ghé', icon: 'people', goal: 100, unit: 'khách',
    desc: 'Một trăm lượt khách ăn ở quán bạn.',
    prog: (g) => g.tot.served,
  },
  {
    id: 'nghin_khach', name: 'Nghìn lượt khách', icon: 'people', goal: 1000, unit: 'khách',
    desc: 'Cái tên quán đã đi vào miệng cả xóm.',
    prog: (g) => g.tot.served,
  },
  {
    id: 'trieu_dau', name: 'Triệu đầu tiên', icon: 'cash', goal: 1000000, unit: '₫',
    desc: 'Tổng doanh thu cộng dồn chạm một triệu.',
    prog: (g) => g.tot.earned,
  },
  {
    id: 'muoi_trieu', name: 'Mười triệu doanh thu', icon: 'cash', goal: 10000000, unit: '₫',
    desc: 'Doanh thu cộng dồn mười triệu — đủ để tính chuyện mở điểm thứ hai.',
    prog: (g) => g.tot.earned,
  },
  {
    id: 'sap_cho', name: 'Có chỗ đứng ở chợ', icon: 'shop', goal: 3,
    desc: 'Lên tới Sạp cố định (bậc 3) — hết cảnh gánh hàng đi rong.',
    prog: (g) => g.stall.tier,
  },
  {
    id: 'nha_hang', name: 'Mở nhà hàng', icon: 'shop', goal: 6,
    desc: 'Lên Nhà hàng bình dân (bậc 6): tám ghế trong nhà, có phụ bếp, nhận đặt bàn.',
    prog: (g) => g.stall.tier,
  },
  {
    id: 'chuoi', name: 'Chủ chuỗi', icon: 'shop', goal: 7,
    desc: 'Lên Chuỗi cửa hàng (bậc 7) — có chi nhánh thứ hai và người trông coi.',
    prog: (g) => g.stall.tier,
  },
  {
    id: 'ba_muoi_mon', name: 'Ba mươi món trong tay', icon: 'book', goal: 30, unit: 'món',
    desc: 'Học được ba mươi công thức — thực đơn đủ dày để bán cả ngày.',
    prog: (g) => knownRecipes(g),
  },
  {
    id: 'nam_khach_quen', name: 'Năm khách quen', icon: 'heart', goal: 5, unit: 'người',
    desc: 'Năm người nhớ mặt quán bạn và quay lại.',
    prog: (g) => regulars(g),
  },
  {
    id: 'sach_no', name: 'Dứt nợ', icon: 'cash', goal: 1,
    desc: 'Từng vay tiền rồi trả sạch — không còn khoản nợ nào.',
    prog: (g) => (g.flags.hadDebt && g.debts.length === 0 ? 1 : 0),
    show: (g) => !!g.flags.hadDebt || g.debts.length > 0,
  },
  {
    id: 'co_dien_thoai', name: 'Có chiếc điện thoại', icon: 'phone', goal: 1,
    desc: 'Mua được điện thoại — gọi chủ nợ, gọi xe ôm, nghe dự báo thời tiết.',
    prog: (g) => (g.phone ? 1 : 0),
  },
  {
    id: 'muoi_ngay', name: 'Mười ngày bám trụ', icon: 'moon', goal: 10, unit: 'ngày',
    desc: 'Sống qua mười ngày trong thành phố này.',
    prog: (g) => g.day + 1,
  },
  {
    id: 'ba_muoi_ngay', name: 'Một tháng làm ăn', icon: 'moon', goal: 30, unit: 'ngày',
    desc: 'Ba mươi ngày — đủ để người ta gọi bạn là “chủ quán” chứ không phải “con bán rong”.',
    prog: (g) => g.day + 1,
  },
  {
    id: 'tay_nghe_10', name: 'Tay nghề cấp 10', icon: 'star', goal: 10,
    desc: 'Nấu nhiều tới mức mở được gần như mọi món trong sổ công thức.',
    prog: (g) => Math.min(10, Math.floor(Math.sqrt(g.xp / 30))),
  },
];

export const ACHIEVE_BY_ID = new Map(ACHIEVES.map((a) => [a.id, a]));
