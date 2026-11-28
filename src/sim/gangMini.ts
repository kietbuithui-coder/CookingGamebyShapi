/**
 * BA MINI-GAME VIỆC LÀM CỦA BĂNG — phần THUẦN (không Three.js, không DOM) để `tests/gangmn78.test.ts` kiểm được.
 *
 * Người chơi dặn *“chưa có mini-game các hoạt động băng đảng”* (lượt 78) và chọn làm **cả ba việc**:
 *
 * 1. **Canh kho** (`gac`) — đèn pin quét qua lại trên kho. Chỉ bấm “SOI ĐÈN” khi vòng sáng đã nằm **trong vùng
 *    vàng** (chỗ có bóng người). Nhanh quá thì chưa thấy người, chậm quá thì nó đã đi rồi ⇒ mất một lượt.
 * 2. **Bốc hàng** (`boc`) — giữ nút “BỐC” cho thùng lên; **nhả** khi thanh đã qua vạch vàng nhưng chưa tới trần,
 *    đúng như bê một thùng nặng: buông sớm thì thùng rơi, ôm lâu thì hết hơi.
 * 3. **Chở hàng** (`giao`) — xe chạy trên đường, mỗi lượt một **chướng ngại** (công an đứng ngã tư, ổ gà, thùng
 *    hàng rơi). Chọn ĐI THẲNG / NÉ TRÁI / NÉ PHẢI đúng ý thì qua, sai thì mất một lượt và bị để ý thêm.
 *
 * Điểm của từng mini-game đổi ra **tiền thưởng khéo tay** (`gangBonus`) cộng vào tiền công của ca — có thưởng có
 * phạt, đúng luật “mọi lợi ích phải kèm cái giá”: làm ẩu thì bị trừ thẳng vào công, và ván vẫn bị đánh dấu là
 * làm hỏng (uy tín trong băng tăng ít hơn).
 */

export type GangMiniId = 'gac' | 'boc' | 'giao';

/** Việc nào có mini-game. Việc `giu` (giữ hàng qua đêm) và `thu` (đi thu nợ) giữ nguyên cảnh kể + lựa chọn. */
export const GANG_MINI_JOBS: GangMiniId[] = ['gac', 'boc', 'giao'];

export interface GangMiniSpec {
  id: GangMiniId;
  /** Tên hiện trên thanh tiêu đề của cảnh. */
  title: string;
  /** Ba bước ghi ở đầu cảnh (giống các cảnh làm việc khác). */
  steps: string[];
  /** Dòng gợi ý dưới thanh tiến trình. */
  hint: string;
  /** Số lượt phải chơi cho hết ca. */
  rounds: number;
  /** Nhãn nút chính (nút to, chạm liên tục). */
  action: string;
  /** Nhãn nút phụ — chỉ mini-game bốc hàng cần (nhả tay); hai cái kia dùng để bỏ ca. */
  second: string;
}

export const GANG_MINIS: Record<GangMiniId, GangMiniSpec> = {
  gac: {
    id: 'gac', title: 'CANH KHO — HẺM SAU KHU TRỌ',
    steps: ['Ngồi trước cửa kho', 'Soi đèn khi có tiếng động', 'Đuổi người lạ đi'],
    hint: 'Đèn pin quét qua lại. Bấm “SOI ĐÈN” khi vòng sáng đã vào VÙNG VÀNG (có bóng người) — sớm quá thì chưa thấy, muộn quá thì nó đi mất.',
    rounds: 6, action: 'SOI ĐÈN', second: 'Bỏ ca (phần còn lại tính là hỏng)',
  },
  boc: {
    id: 'boc', title: 'BỐC HÀNG — SAU CHỢ, TRỜI CÒN TỐI',
    steps: ['Cúi xuống bê thùng', 'Giữ thùng lên xe', 'Xếp thùng cho thẳng'],
    hint: 'GIỮ nút “BỐC” cho thùng lên, NHẢ khi thanh đã qua VẠCH VÀNG mà chưa tới trần — buông sớm thùng rơi, ôm lâu hết hơi.',
    rounds: 8, action: 'BỐC (giữ)', second: 'BUÔNG THÙNG',
  },
  giao: {
    id: 'giao', title: 'CHỞ HÀNG — QUA BA CON ĐƯỜNG',
    steps: ['Buộc thùng sau xe', 'Chạy qua ngã tư', 'Giao đủ hàng cho mối'],
    hint: 'Nhìn chướng ngại rồi chọn NÉ TRÁI hay NÉ PHẢI. Đi thẳng vào công an là bị giữ xe; ổ gà thì hàng rơi.',
    rounds: 6, action: 'ĐI THẲNG', second: 'NÉ TRÁI',
  },
};

/** Vùng “đèn đã vào chỗ có người” của canh kho (0…1 trên thanh quét). */
export const GAC_ZONE: readonly [number, number] = [0.40, 0.80];
// Vùng rộng 0,4 trên vòng quét 3,6 giây ⇒ mỗi lượt có ~0,45 giây để chạm. Hẹp hơn thì trên điện thoại (chạm
// chậm hơn chuột) gần như không bấm kịp — đo bằng probe `bangmini78`: vùng 0,26 với vòng 2,4 giây thì bấm đúng
// lúc nhìn thấy vẫn trượt vì độ trễ chạm ~0,25 giây.
/** Vạch vàng của bốc hàng: thanh phải nằm trong khoảng này lúc nhả tay. */
export const BOC_ZONE: readonly [number, number] = [0.62, 0.88];
/** Giây để thanh của canh kho quét hết một vòng, và để thanh bốc hàng dâng từ 0 lên 1. */
export const GAC_SECS = 3.6, BOC_SECS = 1.9;

/** Một chướng ngại của chuyến chở hàng. `ok` là câu trả lời đúng. */
export interface GiaoHazard { text: string; ok: 'left' | 'right' | 'straight'; why: string; }

/**
 * Chướng ngại của chuyến chở hàng — chia theo ngày để chuyến nào cũng khác, nhưng cùng một ngày thì mở lại vẫn
 * ra đúng bộ đó (không đổi giữa chừng làm người chơi khó chịu).
 */
export const GIAO_HAZARDS: GiaoHazard[] = [
  { text: 'Chú công an đứng ngay ngã tư, mắt nhìn theo cái thùng.', ok: 'right', why: 'Vòng qua bên phải, khuất sau xe tải đang đậu.' },
  { text: 'Ổ gà to đùng giữa đường, nước đọng lấp lánh.', ok: 'left', why: 'Né trái, sát lề bên kia.' },
  { text: 'Một thùng hàng rơi giữa đường, ai đó đang chạy ra lượm.', ok: 'left', why: 'Né trái cho người ta lượm.' },
  { text: 'Xe ba gác chở rau đang lùi ra từ trong hẻm.', ok: 'right', why: 'Né phải, nhường nó ra.' },
  { text: 'Đường vắng tanh, không một bóng người.', ok: 'straight', why: 'Chạy thẳng, đừng phanh kẻo thùng sau xe xộc xệch.' },
  { text: 'Hai chú công an đứng hai bên đường, nhìn nhau.', ok: 'straight', why: 'Đi thẳng, chậm rãi — quay đầu mới là đáng ngờ.' },
  { text: 'Đám đông đang chen nhau xem gì đó bên trái.', ok: 'right', why: 'Né phải cho khỏi chen vào đám đông.' },
  { text: 'Xe ben đang đậu chắn nửa đường bên phải.', ok: 'left', why: 'Né trái, phần đường còn lại.' },
];

/** Bộ chướng ngại của một ngày (bám theo ngày trong ván nên mở lại vẫn như cũ). */
export function hazardsFor(day: number, rounds = GANG_MINIS.giao.rounds): GiaoHazard[] {
  const out: GiaoHazard[] = [];
  for (let i = 0; i < rounds; i++) out.push(GIAO_HAZARDS[Math.abs(day * 3 + i * 5) % GIAO_HAZARDS.length]);
  return out;
}

/**
 * Vị trí đèn pin của canh kho (0…1) theo thời gian thực: bắt đầu ở mép trái rồi quét sang phải và về — dùng
 * `cos` chứ không `sin` để lúc mở cảnh đèn **chưa** nằm trong vùng vàng (mở ra là ăn điểm thì vô nghĩa).
 */
export const gacPos = (t: number) => (1 - Math.cos((t * Math.PI * 2) / GAC_SECS)) / 2;
/** Điểm thanh bốc hàng (0…1) sau `t` giây giữ nút. */
export const bocPos = (t: number) => Math.min(1, Math.max(0, t / BOC_SECS));

export type MiniResult = { good: number; total: number; note: string };

/**
 * Chấm một mini-game: `good` = số lượt đúng. Đổi ra tiền thưởng/phạt (làm tròn 1.000₫).
 *
 * Ý đồ cân bằng (đúng tinh thần các mini-game nghề phụ khác):
 * - đúng **≥ 2/3** số lượt ⇒ thưởng, tối đa +40 % tiền công của việc (đúng đúng 2/3 thì chưa thưởng);
 * - đúng **< 1/3** ⇒ bị trừ, tối đa −25 % tiền công (làm ẩu thì đại ca trừ vào phần của mình);
 * - ở giữa thì hoà, không thưởng không phạt.
 */
export function gangBonus(good: number, total: number, pay: number): number {
  if (total <= 0 || pay <= 0) return 0;
  const r = Math.max(0, Math.min(1, good / total));
  // Làm tròn 1.000₫ để câu thoại khỏi ra số lẻ; `n || 0` để không bao giờ trả về −0 (hiện ra “−0₫” trong toast).
  const round = (v: number) => Math.round(v / 1000) * 1000 || 0;
  // Thang tuyến tính từ đúng 2/3 (0₫) tới 6/6 (+40 % công): không có mốc nào “gần đúng mà vẫn được thưởng đậm”.
  if (r >= 2 / 3) return round(pay * 0.4 * ((r - 2 / 3) / (1 / 3)));
  // Dưới 1/3 thì bị trừ, nặng nhất −25 % công khi hỏng sạch.
  if (r < 1 / 3) return -round(pay * 0.25 * ((1 / 3 - r) / (1 / 3))) || 0;
  return 0;
}

/** Phần uy tín được cộng thêm/ bớt đi so với mức chuẩn của việc, theo kết quả mini-game. */
export function gangRespectDelta(good: number, total: number): number {
  if (total <= 0) return 0;
  const r = Math.max(0, Math.min(1, good / total));
  if (r >= 0.85) return 4;      // làm gọn không một lượt hỏng: băng ghi công
  if (r < 1 / 3) return -3;     // hỏng quá nửa: băng coi là vụng
  return 0;
}

/** Câu đại ca nói sau ca làm — theo kết quả thật, không khen chung chung. */
export function gangVerdict(id: GangMiniId, good: number, total: number): string {
  const r = total > 0 ? good / total : 0;
  const perfect = r >= 0.85, ok = r >= 2 / 3, bad = r < 1 / 3;
  const lines: Record<GangMiniId, [string, string, string]> = {
    gac: [
      'Cả đêm không một lượt nào ra hồn. Có người đi qua cửa kho mà mày còn ngủ gật.',
      'Được, canh tạm. Lần sau thấy bóng là soi liền, đừng chờ nó tới sát cửa.',
      perfect ? 'Mắt mày sáng đó — không đứa nào tới gần kho mà mày bỏ sót.' : 'Canh vậy là ổn, kho còn nguyên hàng.',
    ],
    boc: [
      'Thùng rơi lăn lóc, ba thùng bung nắp. Chủ xe bắt đền là mày trả đó.',
      'Bốc được, mà có mấy thùng rơi. Bê lại cho quen tay.',
      perfect ? 'Bốc gọn ghê, hai mươi thùng mà không rơi cái nào.' : 'Bốc được, hàng lên xe đủ.',
    ],
    giao: [
      'Công an nó nhìn thấy cái thùng rồi. Phen này băng phải đi nói chuyện.',
      'Giao tới rồi mà đường đi ồn ào quá. Lần sau để ý hơn.',
      perfect ? 'Chạy khéo, qua ba ngã tư mà không ai để ý cái thùng.' : 'Hàng tới mối nguyên vẹn, vậy là được.',
    ],
  };
  const [x, y, z] = lines[id];
  return bad ? x : ok ? z : y;
}
