// BĂNG ĐẢNG — dữ liệu thuần: phe phái, thứ bậc (thăng chức), hàng cấm, việc làm, án phạt.
//
// Lượt 71: người chơi xin *“làm băng đảng đi… hàng cấm vài loại / hình phạt nặng / xem băng đảng chi tiết /
// phe phái / nv băng đảng event / thăng chức”*. Tệp này chỉ có **số và chữ** (không Three.js, không DOM) để
// `tests/gang.test.ts` kiểm được; luật nằm ở `sim/gang.ts`, giao diện ở `game/acts.ts` + `game/stall.ts`.
//
// Nguyên tắc nội dung: đây là băng nhóm **đòi nợ / bảo kê / hàng lậu** của một khu chợ trong game — không có
// ma tuý, không có vũ khí, không có chữ nào cổ vũ bạo lực ngoài đời. Người chơi được ăn chia, và cái giá phải
// trả là **tiền phạt, ngồi buồng, mất uy tín với phố** — luôn nặng hơn tiền kiếm được.
//
// ── CON DAO HAI LƯỠI (lượt 72) ──
// Người chơi dặn: *“đảm bảo băng đảng là con dao hai lưỡi”*. Lưỡi thứ nhất là `GANGS`/`GANG_JOBS`/`GANG_RANKS`
// ở trên: tiền, uy tín, bậc. Lưỡi thứ hai nằm ở ĐÂY —
//   • `GANG_DOWNSIDE`: mỗi bậc cao thêm thì **khách sợ không dám ăn**, **phí chỗ tăng**, **công an để ý** —
//     ba con số này trừ thẳng vào doanh thu quán, để tiền băng kiếm được không phải tiền chùa.
//   • `GANG_CUTSCENE`: bốn cảnh “làm việc cho băng” — mỗi cảnh có một cái giá về **tinh thần / sức khoẻ /
//     uy tín với phố**, không cảnh nào cho không.
//   • Bốn cách **thoát băng**, và cách nào cũng có giá (xem `sim/gang.ts` → `leaveWays`).
// Tinh thần: chơi băng phải **được nhiều mà mất cũng nhiều**; ai chỉ muốn kiếm tiền nhanh sẽ thấy quán mình
// tàn dần, còn ai chịu được thì băng là con đường thật.

/** Mã phe. `hem` = băng Hẻm Công Nhân (Hùng Sẹo), `cho` = băng Chợ Cá (Bà Năm Lửa). */
export type GangId = 'hem' | 'cho';

export interface GangRank {
  /** Bậc 1…6, dùng để so sánh và hiện “bậc 3/6”. */
  tier: number;
  name: string;
  /** Điểm uy tín tối thiểu trong băng để lên bậc này. */
  respect: number;
  /** Phần trăm ăn chia mỗi chuyến hàng (0…0,3). */
  cut: number;
  /** Quyền mở thêm khi lên bậc — chỉ là câu mô tả, mở khoá thật nằm trong `sim/gang.ts`. */
  perk: string;
}

/**
 * Sáu bậc. Người chơi vào băng là **đàn em mới**, lên tới **đại ca** phải làm đủ việc và đủ uy tín —
 * không mua được bằng tiền, để “thăng chức” có nghĩa.
 *
 * **Lượt 78 — khó hơn 200%:** người chơi dặn “tiến trình thăng cấp khó hơn 200%”. Ba bậc giữa và hai bậc
 * cuối nhân ba mốc uy tín (40 → 120, 120 → 360, 260 → 780, 460 → 1380, 720 → 2160), nên đường từ đàn em lên
 * đại ca dài gấp ba. Công việc vẫn trả uy tín y như cũ — nghĩa là phải cày nhiều chuyến hơn hẳn mới lên bậc.
 */
export const GANG_RANKS: GangRank[] = [
  { tier: 1, name: 'Đàn em mới', respect: 0, cut: 0, perk: 'Được nhận việc lặt vặt: canh gác, bốc hàng.' },
  { tier: 2, name: 'Thằng lính', respect: 120, cut: 0.05, perk: 'Được mua hàng cấm của băng với giá gốc.' },
  { tier: 3, name: 'Giữ hàng', respect: 360, cut: 0.08, perk: 'Giữ hàng qua đêm mà không bị băng đòi lại; lãi mỗi chuyến tăng.' },
  { tier: 4, name: 'Thu nợ', respect: 780, cut: 0.12, perk: 'Được đi thu nợ thuê — người ta trả cho băng, mình ăn phần trăm.' },
  { tier: 5, name: 'Cánh tay phải', respect: 1380, cut: 0.2, perk: 'Dắt được hai đàn em đi giao hàng: chuyến lớn hơn, bị bắt thì có đứa gánh.' },
  { tier: 6, name: 'Đại ca', respect: 2160, cut: 0.3, perk: 'Đứng tên một góc chợ: mỗi ngày có tiền bảo kê chảy về, nhưng công an để ý gấp đôi.' },
];

export interface GangDef {
  id: GangId;
  name: string;
  /** Đại ca của băng — mã nhân vật cố định trong `data/people.ts`. */
  boss: string;
  /** Chỗ đứng của đại ca (neo trong `world`), cũng là chỗ nhận việc. */
  anchor: string;
  /** Phe đối đầu — quan hệ giữa hai băng quyết định mức rủi ro hai bên. */
  rival: GangId;
  /** Giọng của đại ca khi nói chuyện với người chơi. */
  line: string;
  /** Khu băng này coi là địa bàn (mã quận trong `world/layout.ts`). */
  turf: string;
  /** Tiền “vào băng” (đồ lễ) — băng chợ cá rẻ hơn vì ít tiếng. */
  fee: number;
}

export const GANGS: Record<GangId, GangDef> = {
  hem: {
    id: 'hem', name: 'Băng Hẻm Công Nhân', boss: 'shark', anchor: 'v_shark', rival: 'cho',
    line: 'Vô đây thì phải biết ai là anh. Làm được việc thì có ăn, lươn lẹo là ra đường.',
    turf: 'laodong', fee: 200000,
  },
  cho: {
    // Bà Năm Lửa đứng ngay sạp cá số 3 trong Chợ Xóm Chiều (neo `v_ba_nam`, xem `world/places.ts`).
    id: 'cho', name: 'Băng Chợ Cá', boss: 'ba_nam', anchor: 'v_ba_nam', rival: 'hem',
    line: 'Băng chợ cá tụi tao không đánh người, chỉ đánh vào mối làm ăn. Muốn theo thì theo, đừng phản.',
    turf: 'cho', fee: 120000,
  },
};

export const GANG_LIST: GangDef[] = Object.values(GANGS);

/** Một loại hàng cấm: giá gốc của băng, giá bán ra, mức “nặng” khi bị công an bắt. */
export interface Contraband {
  id: string;
  name: string;
  /** Giá băng bán cho người chơi (mua vào). */
  buy: number;
  /** Giá băng thu lại (bán ra) — thấp hơn giá bán lẻ ngoài phố, vì băng ăn phần. */
  sell: number;
  /** Một đơn vị nặng bao nhiêu kg (tính vào khối lượng mang theo). */
  kg: number;
  /** Hệ số phạt khi bị bắt: tiền phạt = giá trị hàng × `fineMul`, cộng thêm giờ tạm giữ. */
  fineMul: number;
  /** Giờ tạm giữ cộng thêm nếu bị bắt với món này. */
  jail: number;
  /** Bậc thấp nhất được mua (bậc 2 trở lên mới được đụng hàng cấm). */
  minTier: number;
  desc: string;
}

export const CONTRABAND: Record<string, Contraband> = {
  thuocla: { id: 'thuocla', name: 'Thuốc lá lậu', buy: 40000, sell: 52000, kg: 0.4, fineMul: 1.4, jail: 2, minTier: 2, desc: 'Một cây thuốc ngoại, bao bì không tem. Bán cho quán cà phê, quán nhậu là hết.' },
  ruou: { id: 'ruou', name: 'Rượu ngoại lậu', buy: 90000, sell: 118000, kg: 1.2, fineMul: 1.6, jail: 3, minTier: 2, desc: 'Chai rượu không nhãn phụ, chở trong thùng xốp. Lãi đậm, mà công an thấy là giữ xe.' },
  phao: { id: 'phao', name: 'Pháo lậu', buy: 60000, sell: 84000, kg: 2.0, fineMul: 2.2, jail: 6, minTier: 3, desc: 'Bó pháo đỏ bọc giấy báo. Cấm bán, cấm chở, cấm giữ — bị bắt là nặng nhất trong mấy món này.' },
  hangdien: { id: 'hangdien', name: 'Hàng điện tử trôi nổi', buy: 150000, sell: 186000, kg: 1.6, fineMul: 1.2, jail: 2, minTier: 4, desc: 'Điện thoại, tai nghe không hoá đơn. Băng lấy từ xe hàng về trễ, bán lại cho tiệm nhỏ.' },
};
export const CONTRA_LIST: Contraband[] = Object.values(CONTRABAND);

/** Loại việc băng giao. `mins` là phút trong game; `pay` là tiền công chưa chia. */
export interface GangJob {
  id: string;
  name: string;
  mins: number;
  pay: number;
  /** Mức bị công an để ý thêm khi làm xong (0–100). */
  heat: number;
  /** Điểm uy tín trong băng được cộng. */
  respect: number;
  /** Bậc tối thiểu. */
  minTier: number;
  /** Số ca tối đa mỗi ngày. */
  perDay: number;
  /** Trả bằng hàng cấm thay vì tiền (mã hàng, số lượng). */
  reward?: { id: string; n: number };
  desc: string;
}

/**
 * LƯỢT 84 — HẠ TIỀN CÔNG VIỆC BĂNG.
 *
 * Người chơi xem bảng thu nhập rồi nói thẳng: *“các việc làm băng nhóm đang cho tổng bao nhiêu tiền (tôi nghĩ
 * là quá nhiều)”*. Đo lại thì đúng: một ngày hai việc băng (bộ đếm ca dùng chung, trần 2 ca) cộng thưởng cảnh
 * “làm tới” và 25 % tay nghề ra **295.000₫ (bậc 1) … 508.000₫ (bậc 4)** trong 2,5–3 tiếng, trong khi nghề
 * lương thiện tốt nhất (chạy bàn 3 ca) chỉ **132.000₫/ngày (180 phút)** và bốc cá **120.000₫ (220 phút)** —
 * tức băng trả **1,6–2,3 lần mỗi phút**, mà tiền thưởng cảnh thì gần như cho không.
 *
 * Nay cắt **tiền công 38–44 %**, cắt **thưởng cảnh 55–60 %**, và thưởng tay nghề 25 % → 20 % (`jobSkillBonus`
 * trong `sim/gang.ts`). Một ngày hai việc bậc 4 còn khoảng **226.000₫** (≈ 1,7 lần/ngày lương thiện, đổi lại
 * heat +12…16, bị bắt là phạt gấp ba chuyến). Bậc 1 còn khoảng **150.000₫** — vẫn hơn đi làm thuê, đúng chất
 * “băng trả cao hơn nhưng có giá của nó”.
 */
export const GANG_JOBS: Record<string, GangJob> = {
  gac: { id: 'gac', name: 'Canh gác kho hàng', mins: 45, pay: 25000, heat: 3, respect: 8, minTier: 1, perDay: 2, desc: 'Ngồi trước cửa kho, thấy lạ thì huýt sáo. Việc nhẹ nhất, tiền ít nhất.' },
  boc: { id: 'boc', name: 'Bốc hàng từ xe tải', mins: 60, pay: 42000, heat: 6, respect: 14, minTier: 1, perDay: 2, desc: 'Hàng không khai báo, bốc lúc trời còn tối. Nặng, mà nhanh có tiền.' },
  giao: { id: 'giao', name: 'Chở hàng đi giao', mins: 75, pay: 68000, heat: 12, respect: 24, minTier: 2, perDay: 2, desc: 'Chở thùng hàng tới mối ở phố khác. Đi đường lớn là dễ bị hỏi thăm nhất.' },
  giu: { id: 'giu', name: 'Giữ hàng qua đêm', mins: 120, pay: 52000, heat: 4, respect: 18, minTier: 3, perDay: 1, reward: { id: 'thuocla', n: 1 }, desc: 'Để hàng trong nhà mình một đêm. Không mất sức, mà bị khám nhà là dính.' },
  thu: { id: 'thu', name: 'Đi thu nợ thuê', mins: 90, pay: 84000, heat: 16, respect: 40, minTier: 4, perDay: 1, desc: 'Cầm sổ đi đòi người ta. Đòi được thì ăn phần trăm, không thì bị chửi.' },
};

export const GANG_JOB_LIST: GangJob[] = Object.values(GANG_JOBS);

/** Bậc hiện tại của người chơi trong băng (mặc định 1 khi đã vào băng). */
export function rankAt(respect: number): GangRank {
  let out = GANG_RANKS[0];
  for (const r of GANG_RANKS) if (respect >= r.respect) out = r;
  return out;
}
/** Bậc kế tiếp (null = đã đại ca). */
export function nextRank(respect: number): GangRank | null {
  return GANG_RANKS.find((r) => r.respect > respect) ?? null;
}

/** Tiền phạt khi bị công an bắt với hàng cấm: theo giá trị hàng, nhân hệ số của món. */
export function contrabandFine(stock: Record<string, number>): number {
  let v = 0;
  for (const [id, n] of Object.entries(stock)) { const c = CONTRABAND[id]; if (c) v += c.sell * Math.max(0, n); }
  if (v <= 0) return 0;
  let mul = 1;
  for (const [id, n] of Object.entries(stock)) { const c = CONTRABAND[id]; if (c && n > 0) mul = Math.max(mul, c.fineMul); }
  return Math.round((v * mul) / 1000) * 1000;
}
/** Số giờ tạm giữ cộng thêm vì hàng cấm (lấy món nặng nhất đang giữ). */
export function contrabandJail(stock: Record<string, number>): number {
  let h = 0;
  for (const [id, n] of Object.entries(stock)) { const c = CONTRABAND[id]; if (c && n > 0) h = Math.max(h, c.jail); }
  return h;
}
/** Tổng khối lượng hàng cấm đang giữ. */
export function contrabandKg(stock: Record<string, number>): number {
  let kg = 0;
  for (const [id, n] of Object.entries(stock)) { const c = CONTRABAND[id]; if (c) kg += c.kg * Math.max(0, n); }
  return Math.round(kg * 10) / 10;
}

// ───────────────────────── CON DAO HAI LƯỠI ─────────────────────────

/**
 * Mặt trái của việc theo băng, tính theo **bậc**. Ba con số, trừ thẳng vào quán của người chơi:
 * - `fear`: phần khách bỏ đi vì sợ dính tới băng (0…0,35). Bậc càng cao thì người trong xóm càng né.
 * - `rent`: phí chỗ đội thêm (0…0,6) — “băng đỡ đầu” thì chủ mặt bằng cũng đòi phần.
 * - `heat`: mức bị để ý cộng mỗi ngày (0…6). Bậc cao = công an nhớ mặt.
 */
export interface GangDownside { tier: number; fear: number; rent: number; heat: number; note: string }
export const GANG_DOWNSIDE: GangDownside[] = [
  { tier: 1, fear: 0.06, rent: 0, heat: 1, note: 'Mới vào băng: trong xóm bắt đầu để ý mặt mình.' },
  { tier: 2, fear: 0.12, rent: 0.15, heat: 2, note: 'Có tên trong băng: chủ mặt bằng bắt đầu hỏi chuyện.' },
  { tier: 3, fear: 0.18, rent: 0.3, heat: 3, note: 'Giữ hàng cho băng: khách quen bớt ghé, sợ dính chuyện.' },
  { tier: 4, fear: 0.24, rent: 0.4, heat: 4, note: 'Đi thu nợ: cả xóm biết mình là người của băng.' },
  { tier: 5, fear: 0.3, rent: 0.5, heat: 5, note: 'Cánh tay phải: công an gọi mình lên phường “hỏi thăm” đều hơn.' },
  { tier: 6, fear: 0.36, rent: 0.6, heat: 6, note: 'Đại ca: quán thì vắng dần, mà phí chỗ với công an thì dày thêm.' },
];
/** Mặt trái theo bậc đang đứng (chưa theo băng ⇒ toàn số 0). */
export const downsideAt = (tier: number): GangDownside =>
  GANG_DOWNSIDE[Math.max(0, Math.min(GANG_DOWNSIDE.length - 1, (tier || 1) - 1))];

/** Một cách rời băng — cách nào cũng có giá, không có nút “thoát sạch”. */
export interface GangLeave {
  id: string;
  name: string;
  /** Câu người chơi đọc khi chọn cách này. */
  line: string;
  /** Tiền phải trả (0 = không mất tiền, nhưng mất thứ khác). */
  cost: number;
  /** Số bậc bị tụt khi rời băng (tính từ bậc hiện tại). */
  tierLoss: number;
  /** Mất bao nhiêu uy tín NGOÀI PHỐ (dân có còn tin mình bán hàng không). */
  rep: number;
  /** Mất bao nhiêu tinh thần. */
  mood: number;
  /** Bao nhiêu ngày bị băng “để mắt” sau khi rời (0 = không). */
  watchDays: number;
  /** Bậc tối thiểu mới dùng được cách này (vd. “trả nợ máu” chỉ có nghĩa khi đã là đại ca). */
  minTier: number;
}
export const GANG_LEAVES: GangLeave[] = [
  {
    id: 'tra_no', name: 'Trả nợ máu rồi đi',
    line: 'Đưa đủ phần băng đã ứng cho mình, rồi xin ra. Băng nhận tiền và không nhắc tên mình nữa.',
    cost: 400000, tierLoss: 3, rep: 0, mood: -8, watchDays: 0, minTier: 1,
  },
  {
    id: 'pha_dao', name: 'Phản băng, đi khai với công an',
    line: 'Khai hết những gì mình biết cho chú công an khu vực. Băng sụp, mà cả xóm biết mình là kẻ chỉ điểm.',
    cost: 0, tierLoss: 6, rep: -25, mood: -14, watchDays: 10, minTier: 2,
  },
  {
    id: 'bo_di', name: 'Bỏ đi, đổi khu khác bán',
    line: 'Dọn quầy, đổi sang khu khác ở. Không ai biết mình từng theo băng — mà cũng không còn ai quen mình.',
    cost: 800000, tierLoss: 6, rep: -6, mood: -10, watchDays: 0, minTier: 1,
  },
  {
    id: 'bi_duoi', name: 'Làm ăn thua lỗ để băng tự đuổi',
    line: 'Để băng thấy mình vô dụng rồi đuổi. Không mất tiền, nhưng mất mặt cả xóm.',
    cost: 0, tierLoss: 6, rep: -12, mood: -18, watchDays: 3, minTier: 1,
  },
];

/** Một cảnh “đi làm việc cho băng” — chơi bằng chữ, nhưng có giá thật. */
export interface GangCut {
  id: string;
  /** Việc nào (mã trong `GANG_JOBS`) thì có cảnh này. */
  job: string;
  title: string;
  /** Lời kể, từng đoạn một — mỗi đoạn là một nút bấm “Tiếp”. */
  beats: string[];
  /** Lựa chọn cuối: rút lui (mất uy tín nhẹ) hay làm tới (ăn thêm, mà thêm heat + tinh thần). */
  stop: string;
  go: string;
  /** Phần thưởng thêm khi làm tới cùng. */
  bonus: number;
  /** Giá phải trả khi làm tới cùng. */
  cost: { mood: number; health: number; heat: number; rep: number };
}
export const GANG_CUTS: Record<string, GangCut> = {
  gac: {
    id: 'gac', job: 'gac', title: 'Canh kho tới sáng',
    beats: [
      'Kho là cái nhà kho sau hẻm, cửa sắt, đèn vàng. Mày ngồi trên cái ghế nhựa, muỗi đốt hai chân.',
      'Ba giờ sáng có hai thằng lạ đi ngang, nhìn vào trong rồi đi tiếp. Tim mày đập một nhịp.',
      'Bốn giờ, một thằng quay lại, đứng cách cửa ba mét, không nói gì.',
    ],
    stop: 'Ngồi im, coi như không thấy. Xong ca.',
    go: 'Đứng dậy, cầm cây gậy sắt bước ra hỏi nó muốn gì.',
    bonus: 11000, cost: { mood: -7, health: -4, heat: 6, rep: 0 },
  },
  boc: {
    id: 'boc', job: 'boc', title: 'Bốc hàng lúc trời còn tối',
    beats: [
      'Xe tải đậu sau chợ, thùng nào cũng nặng như đá. Bốc hai mươi thùng lên xe ba gác.',
      'Thùng thứ mười bảy bị bung, bên trong là mấy hộp không nhãn. Mày giả vờ không thấy.',
      'Chủ xe dúi thêm một xấp tiền: “Bốc thêm hai chuyến nữa, đừng nói ai.”',
    ],
    stop: 'Cầm tiền công, về. Đủ rồi.',
    go: 'Bốc thêm hai chuyến. Trời sáng là công an đi tuần.',
    bonus: 18000, cost: { mood: -6, health: -12, heat: 10, rep: 0 },
  },
  giao: {
    id: 'giao', job: 'giao', title: 'Chở hàng qua phố khác',
    beats: [
      'Thùng hàng buộc sau xe, chạy qua ba con đường mới tới chỗ hẹn — một quán nhậu không tên.',
      'Giữa đường, một chú công an đứng ở ngã tư, mắt nhìn theo cái thùng.',
      'Tới quán, người nhận mở thùng, đếm hàng, rồi nói: “Thiếu một món.”',
    ],
    stop: 'Xin lỗi, nhận tiền công rồi đi.',
    go: 'Cãi: “Tao giao đủ, mày tự lấy bớt.”',
    bonus: 30000, cost: { mood: -10, health: -3, heat: 14, rep: -2 },
  },
  giu: {
    id: 'giu', job: 'giu', title: 'Giữ hàng trong nhà một đêm',
    beats: [
      'Mày kê thùng hàng vào góc nhà, lấy chiếu đậy lên, rồi nằm xuống cạnh nó.',
      'Mười một giờ, có tiếng gõ cửa. Không phải hàng xóm — hàng xóm ngủ hết rồi.',
      'Tiếng gõ lần thứ hai, mạnh hơn.',
    ],
    stop: 'Nằm im, thở khẽ, chờ tiếng bước chân đi xa.',
    go: 'Mở cửa, ra xem ai.',
    bonus: 22000, cost: { mood: -12, health: -6, heat: 8, rep: 0 },
  },
  thu: {
    id: 'thu', job: 'thu', title: 'Cầm sổ đi thu nợ',
    beats: [
      'Người nợ là bà bán tạp hoá đầu hẻm. Bà biết mày từ hồi mày còn đi bán vé số.',
      'Bà nói: “Tháng này ế, cho bà khất tới cuối tháng.” Tay bà run khi cầm cái sổ.',
      'Đàn em đi cùng đứng sau lưng mày, chờ mày nói một câu.',
    ],
    stop: 'Ghi sổ: khất tới cuối tháng. Về chịu phạt với băng.',
    go: 'Nói: “Băng không nghe khất. Bà lấy đồ ra đây.”',
    bonus: 36000, cost: { mood: -18, health: -2, heat: 8, rep: -8 },
  },
};

/**
 * Tin xấu tới sau khi người chơi đã ở trong băng một thời gian. Chọn ngẫu nhiên theo ngày để đời sống băng
 * không êm — nhưng **không bao giờ hai ngày liền**, và không cướp tiền của người chơi ngoài mức họ thấy trước.
 */
export interface GangTrouble {
  id: string;
  title: string;
  text: string;
  /** Tiền bị đòi (0 = không đòi tiền). */
  cash: number;
  /** Uy tín trong băng bị trừ (thường là 0 — mất tiền đã đủ đau). */
  respect: number;
  /** Có bị công an để ý thêm không. */
  heat: number;
  /** Người chơi được chọn: nộp hay chịu. Chịu thì nặng hơn nhưng không mất tiền. */
  refuseText: string;
  refuse: { respect: number; heat: number; rep: number; mood: number };
  minTier: number;
}
export const GANG_TROUBLE: GangTrouble[] = [
  {
    id: 'nop_phan', title: 'Băng đòi phần tháng này',
    text: 'Đàn em cầm sổ tới: tháng này mày nợ băng phần ăn chia. Nộp thì xong, không nộp thì băng tự trừ vào uy tín.',
    cash: 180000, respect: 0, heat: 0,
    refuseText: 'Không nộp. Mất uy tín, bị băng để mắt, và cả xóm nghe chuyện.',
    refuse: { respect: 40, heat: 4, rep: -6, mood: -8 }, minTier: 1,
  },
  {
    id: 'siet_no', title: 'Băng “ứng” tiền chữa cháy',
    text: 'Băng nói có chuyến hàng bị bắt, cần tiền “chạy việc”. Ai trong băng cũng phải góp.',
    cash: 320000, respect: 0, heat: 0,
    refuseText: 'Không góp. Băng ghi tên mày vào sổ nợ, và đàn em bắt đầu đi ngang quán mày.',
    refuse: { respect: 60, heat: 6, rep: -8, mood: -10 }, minTier: 2,
  },
  {
    id: 'khach_so', title: 'Khách quen sợ, không dám ghé',
    text: 'Mấy người khách cũ đứng ngoài nhìn vào quán rồi đi. Một người nói với hàng xóm: “Quán đó dính băng.”',
    cash: 0, respect: 0, heat: 0,
    refuseText: 'Ra đứng nói chuyện với họ, mời ăn một bữa. Mất uy tín với băng nhưng cứu được khách.',
    refuse: { respect: 15, heat: 0, rep: 0, mood: -6 }, minTier: 1,
  },
  {
    id: 'cong_an_hoi', title: 'Công an gọi lên phường hỏi thăm',
    text: 'Chú công an khu vực gọi mày lên phường uống nước, hỏi chuyện “cho biết”. Không bắt, chỉ hỏi.',
    cash: 0, respect: 0, heat: 5,
    refuseText: 'Không lên. Chú ghi tên, và từ nay đi ngang là nhìn.',
    refuse: { respect: 0, heat: 14, rep: -4, mood: -6 }, minTier: 2,
  },
];

// ─────────────────── HẬU QUẢ BA TIN BĂNG (lượt 94) ───────────────────
/**
 * Ba tin `bang_goi` / `bang_doi` / `bang_dap` trước đây chỉ có một dòng thông báo rồi thôi: đàn em “chạy tới”
 * mà không ai tới, băng “đòi phần” mà không ai đòi, “đập sạp” mà sạp chẳng suy suyển. Lượt 94 nối chúng vào
 * hậu quả thật.
 *
 * Bảng này chỉ giữ **con số và câu chữ**; luật áp dụng nằm ở `sim/gang.ts` (`gangEvent`) để test đọc được,
 * còn lớp game (`game/stall.ts`) chỉ mở hộp thoại rồi gọi hàm đó.
 */
export interface GangEventFx {
  /** Tiền mặt thay đổi: dương = được nhận, âm = phải trả. */
  cash: number;
  /** Uy tín trong băng. */
  respect: number;
  /** Mức bị công an để ý. */
  heat: number;
  /** Uy tín ngoài phố. */
  rep: number;
  /** Tinh thần. */
  mood: number;
  /** Máu: âm = mất. */
  health: number;
  /** Độ bền quầy: âm = hư hại. */
  cond: number;
  /** Dọn sạch đồ làm sẵn trên khay (mất hàng, ghi vào sổ lỗ). */
  wipe?: boolean;
  /** Thời gian trôi trong game (phút) — lớp game gọi `R.advance` với con số này. */
  mins: number;
  /** Câu kể lại chuyện vừa xảy ra, hiện sau khi chọn. */
  line: string;
}

/** Phần “nộp phần tháng” lấy đúng con số của tình huống `nop_phan` để hai chỗ không lệch nhau. */
const PHAN_THANG = GANG_TROUBLE.find((t) => t.id === 'nop_phan')!.cash;
/** Tiền mặt phải nộp cho tin “băng đòi phần” — dùng chung cho hộp thoại và luật. */
export const GANG_DUES_CASH = PHAN_THANG;
/** Uy tín ngoài phố từ mức này trở lên thì đứng ra cãi băng đối thủ mới thắng. */
export const GANG_RAID_STAND_REP = 35;

export const GANG_EVENT_FX: Record<string, Record<string, GangEventFx>> = {
  // Băng gọi đi chuyến gấp: đi thì có tiền, đổi lại bị để ý và mệt; không đi thì băng coi là nhát.
  bang_goi: {
    go: { cash: 150000, respect: 8, heat: 6, rep: 0, mood: -6, health: -5, cond: 0, mins: 180,
      line: 'Chuyến hàng chạy tới khuya. Tiền công gấp đôi, mà công an để ý thêm, người mệt rã.' },
    skip: { cash: 0, respect: -10, heat: 0, rep: 0, mood: 0, health: 0, cond: 0, mins: 10,
      line: 'Mày lắc đầu. Đàn em không nói gì, chỉ ghi một gạch vào sổ — băng nhớ mặt.' },
  },
  // Băng đòi phần tháng: nộp thì xong, khất thì nợ thêm, cãi thì mất uy tín nặng.
  bang_doi: {
    pay: { cash: -PHAN_THANG, respect: 6, heat: 0, rep: 0, mood: 0, health: 0, cond: 0, mins: 15,
      line: `Nộp đủ ${Math.round(PHAN_THANG / 1000)}.000₫. Người cầm sổ gạch một nét, băng ghi công.` },
    owe: { cash: 0, respect: -20, heat: 0, rep: -2, mood: -4, health: 0, cond: 0, mins: 15,
      line: 'Xin khất tới cuối tháng. Băng gật đầu, mà uy tín tụt một khúc — lần sau tới sẽ khó nói hơn.' },
    refuse: { cash: 0, respect: -40, heat: 4, rep: -6, mood: -8, health: 0, cond: 0, mins: 15,
      line: 'Mày đuổi người cầm sổ về. Cả xóm nghe chuyện, băng ghi tên, và công an cũng để ý.' },
  },
  // Băng đối thủ dằn mặt quầy: đưa tiền, đứng ra cãi (theo uy tín ngoài phố), hoặc dẹp quầy trốn.
  bang_dap: {
    bribe: { cash: -120000, respect: 0, heat: 0, rep: 0, mood: -4, health: 0, cond: 0, mins: 10,
      line: 'Đưa 120.000₫ cho chúng rồi chúng bỏ đi. Quầy còn nguyên, mà trong bụng biết mình vừa chịu nhục.' },
    stand: { cash: 0, respect: 10, heat: 6, rep: 2, mood: -4, health: -8, cond: 0, mins: 20,
      line: 'Mày đứng ra cãi. Bên kia thấy dân quanh đây nhìn nên rút, băng mình ghi công — mà mày ăn một cái vào vai.' },
    standLose: { cash: 0, respect: -6, heat: 4, rep: -3, mood: -12, health: -14, cond: -35, wipe: true, mins: 20,
      line: 'Một mình không lại ba đứa. Chúng hất đổ khay, đập quầy rồi bỏ đi — đồ làm sẵn mất sạch.' },
    hide: { cash: 0, respect: -8, heat: 0, rep: -2, mood: -4, health: 0, cond: 0, mins: 10,
      line: 'Mày dẹp quầy, tắt đèn, đứng trong bóng tối nhìn chúng đi ngang. Quầy còn, mà băng mình coi là nhát.' },
  },
};

// ─────────────────── BĂNG ĐỐI DIỆN LẤY TIỀN NGÂN HÀNG (lượt 78) ───────────────────
/**
 * Người chơi dặn: *“làm tb trừ tiền người chơi nếu người chơi đang ở 1 trong 2 băng — trừ 1 lần duy nhất 30%
 * tài sản trong ngân hàng của player với nội dung là băng đối diện đã lấy tiền”*.
 *
 * Khác `GANG_TROUBLE` ở hai điểm, cả hai đều là ý của người chơi:
 *   • **Chỉ một lần trong đời chơi** (`g.flags.rivalRob`) — không lặp lại mỗi ngày, không phụ thuộc bậc.
 *   • **Lấy thẳng trong ngân hàng**, không đụng tiền mặt trong túi: đây là cái giá của việc gửi tiền ở nơi
 *     băng đối diện biết. Tiền mặt trong túi thì băng không mó tới (đúng “tài sản trong ngân hàng”).
 */
export const RIVAL_ROB_RATE = 0.3;
/** Ngân hàng phải có ít nhất chừng này thì mới đáng cho băng đối diện đi một chuyến. */
export const RIVAL_ROB_MIN = 20000;
export const RIVAL_ROB_TITLE = 'Băng đối diện đã lấy tiền';

// ───────────────────────── ĐE DOẠ NGƯỜI LẠ (bậc 4+) ─────────────────────────
/**
 * Người chơi dặn: *“thêm nút đe doạ người lạ (tiền/đồ quý giá) khi trở thành thành viên cấp 4+”*.
 *
 * Đây là bản lề của con dao hai lưỡi: đe doạ **ra tiền nhanh** (không mất sức, không cần chợ), nhưng mỗi lần
 * đe là **+mức bị để ý rất nặng**, uy tín ngoài phố tụt, và **có xác suất người bị đe doạ đi báo công an** —
 * lúc đó phạt theo mức bị để ý, nặng hơn cả một chuyến hàng cấm. Ai đe nhiều thì quán vắng, công an nhớ mặt.
 */
export interface ThreatKind {
  id: string;
  name: string;
  /** Câu người chơi nói ra (hiện trong hộp thoại). */
  say: string;
  /** Tiền lấy được: ngẫu nhiên trong khoảng này (đồng). */
  cash: [number, number];
  /** Món quý lấy được (mã trong `GEAR`), không có thì chỉ lấy tiền. */
  loot?: string;
  /** Mức bị để ý cộng thêm. */
  heat: number;
  /** Uy tín ngoài phố bị trừ. */
  rep: number;
  /** Xác suất người ta đi báo công an (0…1). */
  report: number;
  /** Bậc tối thiểu. */
  minTier: number;
  /** Mô tả ngắn cho nút bấm. */
  desc: string;
}
export const THREAT_KINDS: ThreatKind[] = [
  {
    id: 'xin_de', name: 'Xin để yên chỗ bán',
    say: '“Chỗ này băng tao giữ. Đưa ít gọi là lễ, tao để mày bán yên.”',
    cash: [30000, 70000], heat: 8, rep: -3, report: 0.12, minTier: 4,
    desc: 'Nhẹ nhất: lấy ít tiền lẻ, hầu như không ai dám cãi — mà cũng chẳng được bao nhiêu.',
  },
  {
    id: 'lay_do', name: 'Lấy đồ quý của người ta',
    say: '“Cái đồng hồ/cái dây đó đẹp. Đưa đây, tao coi rồi trả.”',
    cash: [55000, 95000], loot: 'dongho', heat: 14, rep: -6, report: 0.3, minTier: 5,
    desc: 'Lấy được món đồ quý bán lại ở tiệm cầm đồ, nhưng người mất đồ nhớ mặt rất kỹ.',
  },
  {
    id: 'siet_quy', name: 'Siết nợ người quen',
    say: '“Mày nợ băng tao. Không có tiền thì dọn đồ ra đây.”',
    cash: [120000, 260000], heat: 22, rep: -12, report: 0.42, minTier: 6,
    desc: 'Được nhiều tiền nhất — và cũng dễ bị báo công an nhất. Chỉ đại ca mới dám làm.',
  },
];
export const THREAT_LIST = THREAT_KINDS;

/**
 * Tiền phạt khi bị báo công an vì đe doạ: **nặng hơn hàng cấm**, vì đây là đe doạ người, không phải hàng hoá.
 * Tính theo mức bị để ý (càng để ý càng bị xử nặng) + số lần đã đe.
 */
export function threatFine(heat: number, times: number): number {
  return Math.round((400000 + heat * 22000 + Math.max(0, times) * 60000) / 1000) * 1000;
}
/** Số giờ tạm giữ khi bị báo vì đe doạ: ít nhất 6 giờ, càng đe nhiều càng lâu (tối đa 12). */
export const threatJail = (times: number) => Math.min(12, 6 + Math.floor(Math.max(0, times) / 2));

// ───────────────────────── SỰ KIỆN ĐÁNH NHAU (lượt 73) ─────────────────────────
/**
 * Người chơi dặn: *“thêm event đánh nhau”* — và dặn luôn *“animation phải chuẩn”*, nên ván đánh **có cảnh 3D
 * thật** (`AnimSystem.startFight`): đối thủ được dựng bằng rig người thật, có đấm–đỡ–loạng choạng–ngã.
 *
 * Bốn kiểu ẩu đả, **mỗi kiểu là một cái giá của việc có phe** (không có vụ đánh nhau vô cớ):
 *   `up_sot`    — đi vào địa bàn băng đối thủ khi quan hệ đã xấu;
 *   `doi_no`    — giang hồ tới đòi nợ quá hạn;
 *   `chap_nhan` — người nhà của người từng bị mình đe doạ kéo tới;
 *   `bao_ke`    — băng khác tới phá quán đang bán tốt mà mình không có băng đỡ lưng.
 *
 * Ba lựa chọn, không có cửa miễn phí: **đánh tới** (thắng được tiền + uy tín trong băng, thua mất máu + uy tín
 * phố), **bỏ chạy** (giữ máu, mất uy tín trong băng), **dàn xếp** (mất tiền, băng coi là hèn — chỉ vài kiểu
 * dàn xếp được).
 */
export interface FightKind {
  /** `tra_dua` = băng đối thủ kéo tới trả đũa sau ba lần mình đứng lại (lượt 74) — không nằm trong `FIGHTS`,
   *  chỉ mở từ `repaidAt()` nên nó không lẫn vào lượt bốc ngẫu nhiên 4 kiểu thường. */
  id: 'up_sot' | 'doi_no' | 'chap_nhan' | 'bao_ke' | 'tra_dua';
  name: string;
  /** Câu của kẻ gây sự. */
  line: string;
  /** Số đứa xông vào (1–3) — quyết định độ khó. */
  foes: number;
  /** Máu mất mỗi đòn của đối thủ. */
  hit: number;
  /** Uy tín trong băng được cộng nếu thắng. */
  respectWin: number;
  /** Máu mất khi thua (đã tính cả `hit`). */
  loseHp: number;
  /** Uy tín PHỐ bị trừ nếu thắng (dân chúng thấy mày đánh người giữa đường). */
  repWin: number;
  /** Tiền dàn xếp (0 = không dàn xếp được). */
  settle: number;
  /** Một dòng gợi ý cho hộp thoại. */
  note: string;
}
export const FIGHTS: FightKind[] = [
  {
    id: 'up_sot', name: 'Bị úp sọt ở địa bàn lạ',
    line: 'Ba đứa từ trong hẻm bước ra, một đứa cầm cây gậy: “Đi một mình qua đây hả? Bữa nay mày ở lại đây chơi.”',
    foes: 3, hit: 5, respectWin: 10, repWin: 2, loseHp: 26, settle: 220000,
    note: 'Bậc càng cao thì bên kia càng nể — nhưng cũng càng muốn thử mày.',
  },
  {
    id: 'doi_no', name: 'Giang hồ tới đòi nợ',
    line: 'Hai đứa đứng chắn cửa, một đứa gõ gậy xuống đất: “Nợ tới hạn rồi. Tiền đâu?”',
    foes: 2, hit: 6, respectWin: 6, repWin: 2, loseHp: 22, settle: 0,
    note: 'Không dàn xếp được với chủ nợ — chỉ có trả, đánh, hoặc chạy.',
  },
  {
    id: 'chap_nhan', name: 'Người nhà kéo tới hỏi chuyện',
    line: 'Một người đàn ông chỉ thẳng mặt: “Mày đe doạ em tao hôm trước hả? Ra đây nói chuyện.”',
    foes: 2, hit: 5, respectWin: 5, repWin: 4, loseHp: 20, settle: 150000,
    note: 'Đe doạ nhiều thì người ta nhớ mặt — và có người nhà.',
  },
  {
    id: 'bao_ke', name: 'Băng khác tới phá quán',
    line: 'Ba đứa dựng xe trước quầy: “Quán này bán tốt ghê. Chưa nộp phí cho ai hết hả?”',
    foes: 3, hit: 4, respectWin: 8, repWin: 0, loseHp: 24, settle: 300000,
    note: 'Đang bán tốt mà không có băng đỡ lưng thì ai cũng muốn ăn phần.',
  },
];

/**
 * TRẢ ĐŨA CỦA BĂNG ĐỐI THỦ (lượt 74).
 *
 * Ba lần chọn “đứng lại, không nhường” (`resolveClash` với `how: 'dung'`) thì băng bên kia thôi chặn lẻ tẻ —
 * chúng kéo tới đông hơn, và đó là ván đánh chứ không phải một hộp thoại “mất máu, hết chuyện” như trước.
 * Đây là câu trả lời cho chỗ hụt đã ghi trong `TODO.md`: “băng đối thủ trả đũa khi đứng lại nhiều lần”.
 */
/**
 * LƯỢT 83 — LUẬT CỦA CẢNH ĐÁNH NHAU, để lời mời trong hộp thoại nói ĐÚNG thứ sẽ xảy ra.
 *
 * Trước đây hộp thoại ghi “cơ hội thắng 25 %” (lấy từ `fightChance`, một con số ước lượng) trong khi cảnh
 * 3D chạy theo luật riêng: đấm trúng 78 %, mỗi đứa 60 máu, mỗi lượt ăn một đòn. Hai bên không liên quan gì
 * tới nhau nên con số trên màn hình chỉ là đoán mò. Nay cảnh và hộp thoại dùng CHUNG bảng số dưới đây.
 */
export const FIGHT_RULES = {
  /** Máu mỗi đứa đối thủ. */
  foeHp: 60,
  /** Tỉ lệ đấm trúng của người chơi. */
  hitChance: 0.78,
  /** Sát thương mỗi cú đấm trúng. */
  punch: 26,
  /** Có theo băng thì tay đấm chắc hơn chừng này. */
  gangBonus: 6,
  /** Đỡ đòn: chỉ ăn 45 % đòn của lượt đó. */
  guardMul: 0.45,
  /** Đấm hụt thì vẫn ăn 60 % đòn (đang lỡ đà). */
  missMul: 0.6,
};
/** Sát thương một cú đấm của người chơi (theo băng thì nặng hơn). */
export const punchDmg = (inGang: boolean) => FIGHT_RULES.punch + (inGang ? FIGHT_RULES.gangBonus : 0);
/** Máu tổng của cả nhóm đối thủ. */
export const foeTotalHp = (k: FightKind) => FIGHT_RULES.foeHp * k.foes;
/** Tiền nhặt được khi thắng — hộp thoại và lúc trả thưởng dùng chung một công thức. */
export const fightSpoils = (k: FightKind) => 40000 + k.foes * 35000;
/** Số cú đấm ước tính để hạ hết (dùng cho lời mời trong hộp thoại). */
export const punchesNeeded = (k: FightKind, inGang: boolean) => Math.ceil(foeTotalHp(k) / (punchDmg(inGang) * FIGHT_RULES.hitChance));

export const FIGHT_ESCALATE: FightKind = {
  id: 'tra_dua', name: 'Băng đối thủ kéo tới trả đũa',
  // Câu chữ phải khớp `foes: 3` — cảnh 3D dựng đúng ba đứa; viết “bốn đứa” là hứa hão (tự bắt lúc soi ảnh probe).
  line: 'Ba đứa, hai đứa cầm gậy, một đứa đá cái ghế nhựa ra giữa đường: “Lần trước mày đứng lại. Bữa nay tính sao?”',
  foes: 3, hit: 7, respectWin: 12, repWin: 1, loseHp: 28, settle: 260000,
  note: 'Ba lần đứng lại là bên kia nhớ mặt. Lần thứ tư thì họ tới đông hơn, và băng mình đứng ngoài xem.',
};
