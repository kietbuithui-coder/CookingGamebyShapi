// MENU ẨN (mở bằng cách bấm DEV_TAPS = 8 lần vào chữ "Cài đặt", rồi nhập mã PIN của dev).
// Lưu ý bảo trì (lượt 63): người chơi yêu cầu XOÁ HẾT mục test, menu chỉ còn nhóm "Địa điểm — tele nhanh".
// Đừng thêm mục thử tính năng vào đây nữa — muốn thử thì viết probe trong tools/probe/steps/.
import { ctx, QUALITY, saveSettings } from './ctx';
import * as R from '../sim/rules';
import { SPOTS, CORR } from '../world/layout';
import { HOUSING, TIERS } from '../data/gear';
import { toast } from '../core/bus';
import { downloadForOffline } from '../core/offline';
import * as PUI from '../ui/phoneUI';
import * as PH from '../sim/phone';
import { REGULARS } from '../data/people';
import * as GANGSIM from '../sim/gang';
import { advice, destOpen, nowText } from '../sim/advice';
import { LANDMARK_BY_ID } from '../data/landmarks';
import { CHANGELOG } from '../data/changelog';
import { FIGHTS, FIGHT_ESCALATE, GANG_JOBS, GANG_JOB_LIST, GANG_CUTS, GANG_EVENT_FX, GANG_DUES_CASH } from '../data/gang';
import { DAYS_PER_MONTH } from '../data/gear';
import { RECIPES, RECIPE_LIST } from '../data/recipes';
import { INGS } from '../data/ingredients';
import { addStack } from '../sim/state';
import { money } from '../core/util';
import * as THREE from 'three';
const PUIphone = () => PUI;

/**
 * Dòng “Phiên bản mới nhất” trong menu ẩn.
 * Lượt 66 người chơi báo *“chưa cập nhật menu ẩn”*: câu này là một chuỗi viết tay nên nó đứng
 * nguyên ở bản lượt 62 (đá viên tan chậm) suốt bốn lượt, trong khi menu đã thêm Chú Ba xe ôm.
 * Nay lấy thẳng `CHANGELOG[0].tag` — thêm bản mới vào nhật ký là menu ẩn tự đúng, không có gì để quên.
 * `tests/devpoints.test.ts` canh đúng điều đó.
 */
export const DEV_BUILD_TAG = CHANGELOG[0]?.tag ?? '';

/**
 * MÃ PIN CỦA MENU ẨN. Bấm 8 lần chữ "Cài đặt" (`DEV_TAPS`) chỉ mở bàn phím số; nhập đúng mã này mới thấy menu.
 * Đây KHÔNG phải bảo mật (mã nằm trong gói JavaScript, ai mở DevTools cũng thấy) — chỉ để người chơi
 * không vô tình mở trúng bảng dành cho người làm game rồi tưởng là tính năng của game.
 *
 * Lượt 64 — người chơi báo “chỉ nhập được số 7, chưa có nút xoá, mã quá dễ đoán”:
 * - Mã cũ `7777`: gõ tới đâu so tới đó nên chữ số ĐẦU TIÊN khác 7 là bị xoá ngay ⇒ tưởng bàn phím hỏng.
 * - Nay mã 6 số, và chỉ so khi đã gõ đủ 6 số, nên gõ số nào cũng được.
 * - Số SAI thì KHÔNG nói sai ở số nào (không dò ra mã bằng cách thử từng số), xoá sạch và bắt gõ lại.
 *
 * Lượt 77 — người chơi dặn đổi mã thành `777123` (mã dễ nhớ cho người làm game). Vẫn 6 số và vẫn chỉ so
 * khi gõ đủ, nên lỗi “chỉ nhập được số 7” của mã `7777` cũ không quay lại.
 */
export const DEV_PIN = '777123';
/** Độ dài mã PIN — dùng chung cho bàn phím số và test. */
export const DEV_PIN_LEN = DEV_PIN.length;

/**
 * Xử lý một lần bấm trên bàn phím số của menu ẩn.
 * - `'ok'`   — đúng mã, mở menu.
 * - `'wrong'`— đủ số mà sai: xoá sạch, báo sai (không nói sai ở đâu).
 * - `'more'` — còn nhập tiếp.
 * - `'del'`  — vừa xoá một số.
 *
 * Nút XOÁ gửi `digit = ''` (hoặc `'del'`), nút C xoá sạch gửi `'clear'`.
 * Trước đây hàm này so tiền tố từng số nên chữ số đầu khác `7` là bị đá ra ngay — người chơi tưởng
 * “chỉ nhập được số 7”. Nay hệ số đúng/sai chỉ lộ ra khi đã gõ đủ cả mã.
 */
export function devKey(entered: string, digit: string): { next: string; result: 'ok' | 'wrong' | 'more' | 'del' } {
  if (digit === 'del' || digit === '') return { next: entered.slice(0, -1), result: 'del' };
  if (digit === 'clear') return { next: '', result: 'del' };
  if (!/^[0-9]$/.test(digit)) return { next: entered, result: 'more' };
  const next = (entered + digit).slice(0, DEV_PIN_LEN);
  if (next.length < DEV_PIN_LEN) return { next, result: 'more' };
  return next === DEV_PIN ? { next, result: 'ok' } : { next: '', result: 'wrong' };
}
/** Tên cũ của `devKey` (giữ để mã cũ và test cũ không gãy). */
export const devPinInput = devKey;

/** Số lần bấm vào chữ “Cài đặt” để hiện bàn phím số (đủ khó để không bấm nhầm). */
export const DEV_TAPS = 8;
/** Số lần gõ sai liên tiếp thì khoá bàn phím 30 giây (chống dò mã bằng cách bấm liên tục). */
export const DEV_PIN_TRIES = 5;
export const DEV_PIN_LOCK_MS = 30000;

export interface DevAction {
  id: string;
  label: string;
  sub: string;
  /**
   * Neo trong `world.anchors` mà mục này đưa người chơi tới (chỉ mục đi nhanh mới có).
   * `tests/devpoints.test.ts` canh trường này: mọi mục `tp_…` phải khai một cái neo có thật trong `src/world`,
   * để lần sau ai dời/xoá nhân vật ngoài phố là test đỏ ngay chứ không đợi người chơi bấm hụt.
   */
  anchor?: string;
  tone?: 'green' | 'yellow' | 'red';
  /** Đóng bảng Cài đặt sau khi bấm (mặc định true cho dịch chuyển / test trực tiếp ngoài phố). */
  closePanel?: boolean;
  run: () => void;
}

export interface DevSection {
  title: string;
  items: DevAction[];
}

function tpTo(x: number, z: number, yaw = 0, msg?: string) {
  ctx.player.place(x, z, yaw);
  ctx.acts.way = null;
  if (msg) toast(msg, 'info', 'pin');
}

/**
 * Đứng CẠNH một cái neo rồi quay mặt vào đó (mặc định cách 1,7 m).
 * Toạ độ cứng rất dễ rơi vào cột cầu, quầy, kệ hay vách kính — đã gặp ở Chú Ba và ở sạp chợ — nên thử năm
 * khoảng cách × mười hướng, chỗ nào đi được thì đứng. Neo lấy từ `world.anchors` thật, nên dời nhân vật ngoài
 * phố là menu đi theo.
 *
 * **Không đụng tới đồng hồ.** Bản lượt 67 có tua giờ tới giờ mở cửa của chỗ sắp tới; người chơi yêu cầu bỏ
 * hẳn (lượt 68) — đi nhanh mà nhảy cả giờ trong ngày là sửa cả luật chơi. Nơi đóng cửa thì tới đúng lúc nó
 * đóng, đúng như khi tự đi bộ ra đó.
 */
function tpNear(anchor: string, label: string, opt: { d?: number; msg?: string } = {}) {
  const a = ctx.world.anchors[anchor];
  if (!a) { toast(`Không thấy chỗ ${label} ngoài phố.`, 'warn'); return; }
  const base = opt.d ?? 1.7, msg = opt.msg ?? `Đã tới ${label}.`;
  for (const d of [base, base + 0.4, base - 0.3, base + 0.9, base + 1.5]) {
    for (const ang of [0, 0.5, -0.5, 1.0, -1.0, Math.PI, Math.PI / 2, -Math.PI / 2, 2.2, -2.2]) {
      const x = a.x + Math.sin(ang) * d, z = a.z + Math.cos(ang) * d;
      if (ctx.world.blocked(x, z, 0.34)) continue;
      tpTo(x, z, Math.atan2(a.x - x, a.z - z), msg);
      return;
    }
  }
  toast(`Chỗ ${label} chật quá, không tìm được chỗ đứng cạnh.`, 'warn');
}

/** Đi tới điểm đặt quầy/mặt bằng theo id trong SPOTS (đứng lùi ra một chút, quay vào quầy). */
function tpSpot(id: string, label: string) {
  const sp = SPOTS.find((s) => s.id === id);
  if (!sp) { toast('Không tìm thấy điểm đặt này.', 'warn'); return; }
  const sn = Math.sin(sp.yaw), c = Math.cos(sp.yaw);
  tpTo(sp.x + 4.6 * sn, sp.z + 4.6 * c, sp.yaw + Math.PI, `Đã tới ${label}.`);
}

/**
 * Đứng trước mặt một sạp trong chợ. Mỏ neo `v_<shop>` nằm đúng chỗ NGƯỜI BÁN đứng (quay vào quầy), nên chỗ của
 * khách là lùi về phía sau lưng người bán — cộng thẳng vào trục z như trước là ra sau lưng sạp, chẳng bấm được gì.
 */
function tpFront(a: { x: number; z: number; yaw: number } | undefined, msg: string) {
  if (!a) { toast('Không tìm thấy sạp này ngoài phố.', 'warn'); return; }
  // Mỏ neo quay mặt VÀO quầy, nên chỗ khách là đi tiếp qua quầy theo đúng hướng đó ~3 m.
  const dx = Math.sin(a.yaw), dz = Math.cos(a.yaw);
  for (const d of [2.95, 2.7, 3.2, 2.4]) {
    const x = a.x + dx * d, z = a.z + dz * d;
    if (ctx.world.blocked(x, z, 0.34)) continue;
    tpTo(x, z, Math.atan2(a.x - x, a.z - z), msg);
    return;
  }
  toast('Chỗ này chật quá, không tìm được chỗ đứng trước sạp.', 'warn');
}

/**
 * Đứng ở chỗ TRỐNG gần một món đồ rồi quay mặt vào nó. Buồng tắm nằm sát vách nên toạ độ cứng rất dễ rơi
 * vào khung kính / thành khay — quét vài khoảng cách quanh món đồ, chỗ nào đi được thì đứng.
 */
function standNear(ax: number, az: number, msg: string): boolean {
  for (const d of [1.7, 1.5, 1.9, 2.1, 1.3]) for (const a of [0, 0.4, -0.4, 0.8, -0.8, Math.PI / 2, -Math.PI / 2, 2.2, -2.2]) {
    const x = ax + Math.sin(a) * d, z = az + Math.cos(a) * d;
    if (ctx.world.blocked(x, z, 0.34)) continue;
    tpTo(x, z, Math.atan2(ax - x, az - z), msg);
    return true;
  }
  toast('Chỗ này chật quá, không tìm được chỗ đứng — đi bộ lại gần xem.', 'warn');
  return false;
}

/** Dựng sẵn Chuỗi cửa hàng (bậc 7) + một chi nhánh có người trông coi và món sẵn để thử. */
function setupChain(site: 'cho' | 'vp' | 'cv' = 'cho') {
  const g = ctx.g, S = ctx.stall;
  g.cash = Math.max(g.cash, 800000000);
  for (const id of ['ganh', 'xeday', 'sap', 'quanan', 'quanngoi', 'nhahang', 'chuoi',
    'daothot', 'bepthan', 'vi', 'noi', 'chao', 'ghe', 'bepgas', 'bien', 'den']) {
    if (!R.has(g, id)) R.buyGear(g, id);
  }
  const sp = SPOTS.find((s) => s.id === 'matbang_tb') ?? SPOTS[0];
  if (g.stall.where !== 'placed' || g.stall.spot !== sp.id) S.placeAt(sp);
  g.stall.cond = 100; g.stall.dirt = 0; g.min = 10 * 60;
  for (const rid of ['com_suon', 'banh_mi_trung', 'tra_da', 'pho_bo']) if (g.rec[rid]) { g.rec[rid].known = true; g.rec[rid].on = true; }
  if (!g.stall.ready.length) g.stall.ready.push({ rid: 'tra_da', n: 10, q: 0.92, cost: 3000, at: g.min });
  if (!g.stall.ready.some((r) => r.rid === 'com_suon')) g.stall.ready.push({ rid: 'com_suon', n: 8, q: 0.9, cost: 12000, at: g.min });
  if (g.branch && g.branch.spot !== site) R.closeBranch(g);
  if (!g.branch) R.openBranch(g, site);
  if (!g.branch?.keeper) R.hireKeeper(g);
  for (const r of g.stall.ready.slice()) R.moveToBranch(g, r.rid, Math.min(r.n, 8));
  if (g.branch?.ready.length === 0) { g.stall.ready.push({ rid: 'tra_da', n: 6, q: 0.9, cost: 3000, at: g.min }); R.moveToBranch(g, 'tra_da', 4); }
  if (!g.stall.open) S.open();
  S.refresh();
  const siteName = SPOTS.find((x) => x.id === site)?.name ?? site;
  toast(`Đã dựng Chuỗi cửa hàng + chi nhánh ${siteName} có người trông coi. Chạm quầy chi nhánh để xem sổ.`, 'good', 'shop', true);
}

/**
 * MỐC “VỪA THAY ĐỔI” — BẢN MỚI NHẤT Ở ĐẦU MENU (người chơi yêu cầu, lượt 69).
 *
 * Người chơi nói: *“menu ẩn nên có 1 mục vừa thay đổi để khi ấn ng dev sẽ test được”*. Đúng vấn đề: sau mỗi lượt,
 * menu chỉ có 34 chỗ đi nhanh, nên người làm game muốn thử cái vừa sửa thì phải tự nhớ nó nằm ở đâu, tự đi tới,
 * tự mở đúng bảng. Nay nhóm này **tự dựng từ nội dung của lượt đang làm**:
 *
 * - Khai một `DevStep` cho mỗi việc vừa làm, gắn `since` = nhãn bản (`CHANGELOG[0].v`) lúc làm nó.
 * - `since` khác bản mới nhất ⇒ mục tự ẩn khỏi menu (không ai phải nhớ dọn; xem `latestSteps`).
 *   Riêng mục `log` (đọc lại nhật ký) thì luôn còn, vì nó là mục “kiểm tra bản này đã lên chưa”.
 * - NHÓM NÀY **KHÔNG** đụng tới đồng hồ, không cho tiền, không mở khoá gì: bấm là **đứng đúng chỗ** và **mở sẵn
 *   bảng tương tác** y như người chơi tự bấm, để người làm game thấy đúng cái người chơi sẽ thấy.
 *   Chỉ hai việc nó làm hộ: dựng quán/nhà hàng nếu chưa có (mục có ghi rõ “dựng hộ”), và **đổi CHỖ ĐỨNG**.
 *
 * `tests/devpoints.test.ts` canh: mọi mục ở nhóm đầu phải `since === CHANGELOG[0].v` (không có mục mốc cũ nằm lại),
 * `run` phải là hàm, và mục nào đi tới neo thì `anchor` phải có thật trong `src/world`.
 */
export interface DevStep extends DevAction {
  /** Nhãn bản mà mục này thuộc về (`CHANGELOG[0].v` tại lúc viết). Khác bản mới nhất thì tự ẩn. */
  since: string;
}

/**
 * Đứng đúng `d` mét từ neo rồi QUAY MẶT vào nó — dùng cho mục “vừa thay đổi” (không cần đứng chéo như `tpNear`).
 * `dirs` là thứ tự hướng thử (radian, 0 = phía +z của neo). Quán mía là ví dụ cần đổi: hướng 0 rơi vào phía
 * đường, người chơi quay lưng vào quán nên ảnh “vừa thay đổi” chụp ra toàn đường phố — muốn ngó bàn ghế và
 * bảng giá thì phải đứng phía trong (π), nhìn ra quầy.
 */
function standAt(anchor: string, d = 1.6, msg?: string, dirs?: number[]) {
  const a = ctx.world.anchors[anchor];
  if (!a) return false;
  for (const dd of [d, d + 0.4, d - 0.3, d + 0.9]) {
    for (const ang of dirs ?? [0, 0.5, -0.5, 1.0, -1.0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
      const x = a.x + Math.sin(ang) * dd, z = a.z + Math.cos(ang) * dd;
      if (ctx.world.blocked(x, z, 0.34)) continue;
      ctx.player.place(x, z, Math.atan2(a.x - x, a.z - z));
      ctx.acts.way = null;
      if (msg) toast(msg, 'info', 'pin');
      return true;
    }
  }
  return false;
}

/**
 * Dựng lại các mục “vừa thay đổi” của **bản mới nhất**. Gọi từ `getDevSections()` mỗi lần mở menu nên danh sách
 * luôn khớp `CHANGELOG[0]`: sang lượt sau, các mục dưới đây tự rơi ra, chỉ cần khai mục mới cho lượt đó.
 */
function latestSteps(): DevStep[] {
  const v = CHANGELOG[0]?.v ?? '';
  const g = () => ctx.g;
  const all: DevStep[] = [
    {
      since: 'Lượt 95', id: 'mx_bida_lo', anchor: 'bida_ban', tone: 'green',
      label: '① Bida: lỗ giữa đã nằm trên hai băng dài',
      sub: 'Mở thẳng một ván bida ở CLB Hạng Nhất — nhìn hai lỗ giữa: trước đây chúng nằm trên băng ngắn (giữa mặt bàn), nay nằm trên hai băng dài trái/phải đúng như bàn thật',
      run: () => {
        const a = ctx.world.anchors.bida_ban;
        if (!a) { toast('Không thấy bàn bida số 1 trong CLB.', 'warn'); return; }
        ctx.anim.startBida(a.x, a.z, null, () => {});
        toast('Sáu lỗ: bốn góc + hai lỗ giữa trên băng dài. Bi rơi đúng lỗ vẽ là ăn bi — hình vẽ và vật lý dùng chung danh sách lỗ.', 'info', 'star', true);
      },
    },
    {
      since: 'Lượt 95', id: 'mx_nau_tra_lua', tone: 'yellow',
      label: '② Nấu ăn: bỏ dở được trả lửa, rót xong dọn chén',
      sub: 'Đứng ở quầy, mở Thực đơn nấu một món có bước đốt lửa rồi bấm “Bỏ dở”: than/gas chưa đốt được trả lại, có câu báo. Món có rót nước (phở, bún riêu, chè, cà phê sữa…) thì rót xong chén được dọn khỏi bàn',
      run: () => {
        tpSpot('cv', 'Cổng Công Viên');
        toast('Bỏ dở giữa chừng: phần than/gas chưa đốt được trả lại (trước đây mất luôn). Rót nước xong: chén nước được dọn, không nằm lại trên bàn.', 'info', 'fire', true);
      },
    },
    {
      since: 'Lượt 95', id: 'mx_co_lui_luot', anchor: 'v_danh_co', tone: 'green',
      label: '③ Cờ: nhãn lùi giờ ghi rõ “Lùi một lượt”',
      sub: 'Mở ván cờ với Ông Tư, đánh vài nước rồi mở Lịch sử nước đi — nút lùi ghi “Lùi một lượt (cả nước máy)”, vì một mục là một lượt đã gồm nước máy đáp chứ không phải một ply',
      run: () => {
        tpNear('v_danh_co', 'Bàn cờ Ông Tư');
        const n = ctx.npcs.fixed.get('danh_co');
        if (!n) { toast('Ông Tư chưa ngồi ở bàn cờ — thử lại sau vài giây.', 'warn'); return; }
        ctx.anim.startChess(n);
        toast('Đánh vài nước rồi mở Lịch sử: nút lùi giờ ghi “Lùi một lượt (cả nước máy)”, không còn “Đi lại 1 nước”.', 'info', 'book', true);
      },
    },
    {
      since: 'Lượt 95', id: 'mx_chong_dia', anchor: 'sink', tone: 'green',
      label: '④ Rửa chén: chồng đĩa bẩn vơi dần theo từng cái',
      sub: 'Mở thẳng ca rửa 8 cái đĩa ở quán cơm Bà Tư — chồng đĩa bên cạnh bồn vơi một cái mỗi lần rửa sạch một cái (trước đây đứng yên cả ca)',
      run: () => {
        tpNear('sink', 'Bồn rửa chén Bà Tư');
        ctx.acts.dishes();
        toast('Rửa sạch một đĩa là chồng đĩa bẩn bên cạnh vơi đi một cái.', 'info', 'dish', true);
      },
    },
    {
      since: 'Lượt 95', id: 'mx_dua_khoa_luot', anchor: 'v_dua', tone: 'yellow',
      label: '⑤ Đua xe: ghi tên là khoá lượt trong ngày',
      sub: 'Tới bàn đăng ký ở cổng công viên, nói chuyện với nhóm con Lan (chủ nhật 15h–17h30). Đăng ký xong mà bỏ giữa chừng thì hết lượt đua hôm nay — trước đây bỏ ngang vẫn đua lại vô hạn và học thuộc vùng xanh',
      run: () => {
        tpNear('v_dua', 'Chỗ đua xe đạp');
        toast('Ghi tên xong là tính một lượt của ngày, bỏ giữa chừng cũng không đua lại được. Trước đây bỏ ngang vẫn đăng ký lại vô hạn.', 'info', 'clock', true);
      },
    },
    {
      since: 'Lượt 94', id: 'mx_npc_tan_ca', anchor: 'v_hot_toc', tone: 'green',
      label: '① Người đã tan ca không bán nữa: ghế cắt tóc, bàn trà đá, tiệm quần áo',
      sub: 'Chú Bảy Kéo 7h–19h · Cô Thắm 5h30–22h · Cô Ngọc 7h30–20h. Ngoài giờ, chạm vào chỉ thấy nhãn “(ngoài giờ)” và một câu nhắc, không mở thoại với người vô hình, không trừ tiền',
      run: () => {
        if (!standAt('v_hot_toc', 1.9, 'Ghế cắt tóc Chú Bảy Kéo — thử lúc sau 19h, nhãn sẽ ghi “(ngoài giờ)”.')) return toast('Không thấy tiệm cắt tóc Chú Bảy Kéo.', 'warn');
        toast('Cắt tóc 7h–19h · trà đá 5h30–22h · quần áo 7h30–20h. Ngoài giờ quầy chỉ nhắc, không bán — trước đây 20h30 vẫn cắt được tóc.', 'info', 'clock', true);
      },
    },
    {
      since: 'Lượt 94', id: 'mx_bang_that', anchor: 'v_shark', tone: 'red',
      label: '② Ba tin băng có hậu quả thật — đàn em tới quầy, không còn báo suông',
      sub: `Băng gọi chuyến gấp: đi nhận ${money(GANG_EVENT_FX.bang_goi.go.cash)}, đổi lại bị để ý +${GANG_EVENT_FX.bang_goi.go.heat} và mệt · Băng đòi phần: nộp ${money(GANG_DUES_CASH)}, khất −${Math.abs(GANG_EVENT_FX.bang_doi.owe.respect)} uy tín · Băng đối thủ đập sạp: cãi thắng nhờ uy tín phố, thua mất đồ làm sẵn + quầy hư ${Math.abs(GANG_EVENT_FX.bang_dap.standLose.cond)}%`,
      run: () => {
        if (!standAt('v_shark', 1.9, 'Đại ca Hùng Sẹo — ba tin băng giờ có người thật tới quầy và có hậu quả.')) return toast('Không thấy đại ca băng Hẻm Công Nhân.', 'warn');
        toast('Đặt quầy rồi chờ tin: đàn em băng mình tới cho bang_goi/bang_doi, đàn em băng đối thủ tới cho bang_dap. Mỗi lựa chọn đổi tiền, uy tín, máu hoặc độ bền quầy.', 'info', 'skull', true);
      },
    },
    {
      since: 'Lượt 93', id: 'mx_dua_15h', tone: 'green',
      label: '① Chỗ đua xe đạp — chủ nhật 15 giờ',
      sub: 'Đưa tới bàn đăng ký ở cổng công viên rồi nói chuyện với nhóm con Lan: chủ nhật 15h–17h30 mới nhận tên, tới lúc 14h30 bảng sẽ báo “Chưa tới giờ đăng ký”',
      // Cố ý KHÔNG chỉnh đồng hồ (luật từ lượt 68: menu chỉ để đi nhanh, không sửa luật chơi).
      run: () => {
        tpNear('v_dua', 'Chỗ đua xe đạp');
        toast('Chỗ đua: chủ nhật 15h–17h30. Nói chuyện với con Lan để đăng ký.', 'info', 'clock', true);
      },
    },
    {
      since: 'Lượt 92', id: 'mx_mua_gas_than', tone: 'green',
      label: '① Người đi chợ biết mua gas/than + đặt mức mua mỗi ngày',
      sub: 'Rút cạn bình gas rồi mở bảng Giao đi chợ: danh sách mua tự có gas, có dòng cảnh báo và nút “Giao mua 3 bình”; mục “Đủ cho … phần mỗi món đang bán” chỉnh bằng − / +',
      run: () => {
        const g = ctx.g;
        const it = R.fuelItem(g);
        if (!it) { toast('Quán chưa có bếp ga hay bếp than — mua bếp trước đã.', 'warn', 'fire', true); return; }
        g.stall.fuel = 5; g.stall.fuelKind = it;      // sắp cạn: đúng cảnh mà trước đây người đi chợ làm ngơ
        ctx.ui.panel('errand');
        toast(`Bình ${it === 'gas' ? 'gas' : 'than'} sắp cạn — bảng đi chợ đã nhắc mua, và mức mua đang là ${R.buyFor(g)} phần mỗi món.`, 'info', 'bag', true);
      },
    },
    {
      since: 'Lượt 92', id: 'mx_bep_truong_nau_truoc', tone: 'yellow',
      label: '② Bếp trưởng chi nhánh: nấu trước, bê hàng sau',
      sub: 'Dựng sẵn chuỗi + chi nhánh có đầu bếp, dọn trống khay chi nhánh rồi bấm: bếp tự nấu mẻ mới (không đứng chờ hàng từ quầy chính như trước)',
      run: () => {
        setupChain();
        const g = ctx.g;
        if (!g.branches.length) R.openBranch(g, 'cho');
        const i = 0;
        if (!g.branches[i]) { toast('Chưa mở được chi nhánh để thử.', 'warn'); return; }
        if (!g.branches[i].chef) R.hireChef(g, R.chefCandidate(g, i), i);
        g.branches[i].open = true;
        g.branches[i].ready = [];
        g.flags[`chefNext${i}`] = 0;
        const r = R.branchChefTick(g);
        ctx.stall.refresh();
        ctx.ui.panel('branch');
        toast(`Bếp trưởng tự nấu ${r.cooked} phần, bê thêm ${r.moved} phần cho đủ khay.`, 'good', 'heart', true);
      },
    },
    {
      since: 'Lượt 91', id: 'mx_thucdon_ghim', tone: 'green',
      label: '① Món đang bán đã ghim lên đầu thực đơn',
      sub: 'Học + bật sẵn ba món rồi mở Quầy › Thực đơn: ba món đó nằm ngay đầu danh sách, khỏi lăn chuột tìm',
      run: () => {
        const g = ctx.g;
        const pick = ['tra_da', 'bap_nuong', 'com_suon'];
        for (const id of pick) { if (!g.rec[id]) continue; g.rec[id].known = true; g.rec[id].on = true; }
        ctx.ui.panel('stall'); ctx.ui.reopenPanel?.('stall');
        toast('Ba món đang bật đã nằm đầu danh sách — món chưa bật nằm bên dưới.', 'info', 'book');
      },
    },
    {
      since: 'Lượt 91', id: 'mx_nhanvien_vao_quan', tone: 'yellow',
      label: '② Thử nhân viên đi vào quán (lỗi kẹt ở cửa)',
      sub: 'Dựng một người đứng ngoài đường rồi cho đi vào chỗ làm sau quầy — họ tự vòng qua đầu quầy, kẹt quá lâu thì được dẫn vào',
      run: () => {
        const g = ctx.g;
        if (g.stall.where !== 'placed') { toast('Phải đặt quầy ở chỗ bán trước đã.', 'warn', 'shop'); return; }
        const n = ctx.stall.testWalkIn();
        if (!n) { toast('Chưa có chỗ trống để dựng người thử — thử lại sau vài giây.', 'warn'); return; }
        toast('Đang thử: một người đi từ vỉa hè vòng vào chỗ làm sau quầy.', 'info', 'heart', true);
      },
    },
    {
      since: 'Lượt 90', id: 'mx_tu_di_cho', tone: 'green',
      label: '① Bật/tắt “tự đi chợ” trong bảng giao việc',
      sub: 'Kho sắp hết + có người rảnh là tự giao chuyến (một chuyến ≤ 400.000₫, chỉ khi ví còn gấp ba lần tiền chuyến). Bấm để bật rồi mở bảng Giao đi chợ xem công tắc.',
      run: () => {
        const g = ctx.g;
        if (!R.canAutoErrand(g)) { ctx.ui.panel('errand'); toast('Chưa có ai rảnh để đi chợ — thuê phụ quầy hoặc bếp trước đã.', 'warn', 'bag', true); return; }
        const on = !R.autoErrandOn(g);
        R.setAutoErrand(g, on);
        ctx.ui.panel('errand');
        toast(on ? 'Đã bật tự đi chợ — kho sắp hết là người rảnh tự đi mua.' : 'Đã tắt tự đi chợ.', 'info', 'bag', true);
      },
    },
    {
      since: 'Lượt 90', id: 'mx_dau_bep_cn', tone: 'yellow',
      label: '② Đầu bếp chi nhánh: tự tiếp hàng + tự nấu mẻ mới',
      sub: 'Dựng sẵn chuỗi + chi nhánh có người trông coi + đầu bếp, bày 12 phần sẵn ở quầy chính rồi bấm để xem đầu bếp bê hàng sang và nấu thêm khi khay cạn',
      run: () => {
        setupChain();
        const g = ctx.g;
        if (!g.branches.length) R.openBranch(g, 'cho');
        const i = 0;
        if (!g.branches[i]?.keeper) R.hireKeeper(g, R.keeperCandidate(g), i);
        if (!g.branches[i]?.chef) R.hireChef(g, R.chefCandidate(g, i), i);
        g.flags[`chefNext${i}`] = 0;
        const b = g.branches[i];
        if (b && b.ready.reduce((a, r) => a + r.n, 0) < R.BRANCH_CHEF_FULL) {
          g.stall.ready.push({ rid: 'tra_da', n: 12, q: 0.92, cost: 3000, at: g.min });
        }
        const r = R.branchChefTick(g);
        ctx.stall.refresh();
        ctx.ui.panel('branch');
        toast(`Đầu bếp ${b?.chef?.name ?? '?'} vừa bê ${r.moved} phần sang chi nhánh, tự nấu thêm ${r.cooked} phần.`, 'good', 'heart', true);
      },
    },
    {
      since: 'Lượt 89', id: 'mx_ba_chi_nhanh', tone: 'green',
      label: '① Bậc 7 mở được ba chi nhánh — dựng sẵn cả ba để thử',
      sub: 'Lên chuỗi cửa hàng, thuê chợ + phố văn phòng + công viên, mỗi chỗ một người trông, rồi mở Sổ chi nhánh xem ba thẻ và app Quản lý cửa hàng trên điện thoại',
      run: () => {
        setupChain();
        const g = ctx.g;
        for (const spot of ['cho', 'vp', 'cv']) {
          if (g.branches.some((b) => b.spot === spot)) continue;
          if (!R.openBranch(g, spot)) { toast(`Không mở được chi nhánh ở ${spot}: ${R.branchGate(g, g.stall.spot ?? '', false).why}`, 'warn'); continue; }
          R.hireKeeper(g, R.keeperCandidate(g), g.branches.length - 1);
          g.stall.ready.push({ rid: 'tra_da', n: 6, q: 0.9, cost: 3000, at: g.min });
          R.moveToBranch(g, 'tra_da', 6, g.branches.length - 1);
        }
        ctx.stall.refresh();
        toast(`Đang có ${g.branches.length}/${R.BRANCH_MAX} chi nhánh: ${g.branches.map((b) => b.spot).join(', ')}. Mở Sổ chi nhánh để xem từng thẻ.`, 'good', 'shop', true);
      },
    },
    {
      since: 'Lượt 89', id: 'mx_thanh_tich', tone: 'yellow',
      label: '② Sổ tay có tab Thành tích — mở ra xem còn cách mốc nào bao xa',
      sub: '15 mốc của cả chặng đường; mốc vừa đạt chỉ báo một lần, và bản lưu cũ mở lên tự mở lại phần đã đạt',
      run: () => { ctx.ui.panel('book'); toast('Bấm tab “Thành tích” — mỗi mốc ghi rõ tiến độ, vd “4 món / 30 món”.', 'info', 'book', true); },
    },
    {
      since: 'Lượt 89', id: 'mx_di_cho_mua', tone: 'green',
      label: '③ Đi chợ: mưa/kẹt xe làm chuyến lâu, có tự soạn danh sách và mặc cả hộ',
      sub: 'Đứng ở quầy mở Giao đi chợ — bảng nói trước “đường mưa, lâu hơn 25 %”; mục “Tự soạn danh sách” cho bấm từng món; về tới nơi có khi bớt được vài chục nghìn',
      run: () => {
        const d = R.errandDelay(ctx.g);
        toast(d.mul > 1 ? `Đường đi: ${d.why} — chuyến lâu hơn ${Math.round((d.mul - 1) * 100)} %.` : 'Đường thông, chuyến đi chợ bình thường.', 'info', 'bag', true);
      },
    },
    {
      since: 'Lượt 87', id: 'mx_het_chop_tat', tone: 'green',
      label: '① Hết cảnh game tự tắt rồi bật lại liên tục',
      sub: 'Sửa đúng lỗi người chơi gặp ở màn hình chính: lần tải hỏng giờ chỉ tự mở lại MỘT lần trong 60 giây rồi đứng yên ở bảng “Chưa mở được game” (nút Thử lại / Sửa lỗi tải) — không còn nhấp nháy. Bấm để nghe lại cách kiểm tra.',
      run: () => {
        toast('Lỗi “game chớp tắt liên tục” đã sửa ở phần TẢI TRANG: tự mở lại tối đa một lần trong 60 giây, '
          + 'sau đó đứng yên ở bảng báo lỗi; lúc mở lại có dòng “Đang mở lại game…”. Muốn tự thử: bật chế độ offline '
          + 'của trình duyệt rồi tải lại — chỉ được đúng một lần tự mở lại, sau đó là bảng lỗi đứng yên. '
          + 'Chi tiết ở Cài đặt › Nhật ký phát triển.', 'good', 'book', true);
      },
    },
    {
      since: 'Lượt 84', id: 'mx_viec_bang_gia', anchor: 'v_shark', tone: 'yellow',
      label: '① Sổ việc băng: giá công đã hạ',
      sub: 'Tới đại ca xem lại sổ việc — canh kho 25.000₫/45 phút, bốc hàng 42.000₫/60 phút, chở hàng 68.000₫/75 phút, giữ hàng 52.000₫/2 tiếng, thu nợ 84.000₫/90 phút; một ngày hai ca cộng thưởng cảnh còn ~137–227 nghìn thay vì 295–508 nghìn',
      run: () => {
        if (!standAt('v_shark', 1.9, 'Đại ca Hùng Sẹo — mở sổ việc để xem giá công mới.')) return toast('Không thấy đại ca băng Hẻm Công Nhân.', 'warn');
        const rows = GANG_JOB_LIST.map((j) => `${j.name}: ${money(j.pay)}/${j.mins}p`).join(' · ');
        toast(`Giá công mới — ${rows}. Một ngày tối đa 2 ca (bộ đếm dùng chung).`, 'info', 'cash', true);
      },
    },
    {
      since: 'Lượt 84', id: 'mx_canh_lam_toi', anchor: 'v_shark', tone: 'red',
      label: '② Cảnh “làm tới” thưởng ít lại, nhưng vẫn đáng liều',
      sub: 'Thưởng khi làm tới cùng: canh kho 11.000₫ · bốc hàng 18.000₫ · chở hàng 30.000₫ · giữ hàng 22.000₫ · thu nợ 36.000₫ — luôn nhỏ hơn tiền công của chính ca đó, và vẫn kèm cái giá (tinh thần, sức khoẻ, bị để ý)',
      run: () => {
        const rows = GANG_JOB_LIST.map((j) => `${j.name}: +${money(GANG_CUTS[j.id]?.bonus ?? 0)}`).join(' · ');
        toast(`Thưởng làm tới — ${rows}. Đổi lại: tinh thần/sức khoẻ tụt, bị để ý thêm.`, 'info', 'skull', true);
      },
    },
    {
      since: 'Lượt 84', id: 'mx_so_sanh_luong', anchor: 'v_cafe', tone: 'green',
      label: '③ So với nghề lương thiện: băng vẫn hơn, nhưng không còn gấp bốn',
      sub: 'Chạy bàn 3 ca = 132.000₫/180 phút · bốc cá 2 ca = 120.000₫/220 phút · phụ hồ 3 ca = 135.000₫/270 phút — băng một ngày ~137–227 nghìn trong 105–165 phút, đổi lại heat +3…16 mỗi ca',
      run: () => {
        const giao = GANG_JOBS.giao;
        toast(`Băng: ${money(giao.pay)}/${giao.mins} phút · lương thiện: 44.000₫/60 phút (chạy bàn). Băng vẫn hơn ~1,7 lần, mà bị bắt là phạt gấp ba chuyến.`, 'info', 'cash', true);
      },
    },
    {
      since: 'Lượt 85', id: 'mx_tran_suc_hut', anchor: 'v_equip', tone: 'yellow',
      label: '① Trần sức hút lên 300 % — món nào mua mà không thêm khách thì tiệm nói thẳng',
      sub: 'Bậc 6–7 trước đây chạm trần ở 235 % chỉ với ba bốn món, nên tủ kính 1,15 triệu / quạt 1,85 triệu / máy lạnh 9,5 triệu mua về không kéo thêm khách. Giờ trần 300 %, và mỗi món tiện nghi ghi kèm “quầy đã chạm trần hấp dẫn” khi mua cũng bằng không',
      run: () => {
        if (!standAt('v_equip', 1.9, 'Tiệm Đồ Nghề Ba Tài — ngó mấy món tiện nghi, chú Ba Tài đã ghi rõ món nào không thêm khách.')) return toast('Không thấy tiệm Đồ Nghề Ba Tài.', 'warn');
        toast(`Sổ quầy giờ ghi “Độ thu hút X % (trần 300 %)”. Trần cũ 235 % làm đồ tiện nghi đời cao vô dụng.`, 'info', 'star', true);
      },
    },
    {
      since: 'Lượt 85', id: 'mx_thuc_don_da_dang', anchor: 'v_equip', tone: 'green',
      label: '② Bày nhiều món mới đông khách: 6 món ~64 khách/giờ, 30 món ~88',
      sub: 'Trước đây thang đa dạng kẹp ở 6 món nên 20 ô menu của nhà hàng và 30 ô của chuỗi chẳng đáng đồng nào — đo ở bậc 7: 3 món 53 khách/giờ, 6 món 64, 12 món 74, 30 món 88',
      run: () => {
        toast(`Bày 3 món ~53 khách/giờ · 6 món ~64 · 12 món ~74 · 30 món ~88 (bậc 7, uy tín 60, giờ trưa). Trước đây từ 6 món trở lên đứng yên ~50.`, 'info', 'shop', true);
      },
    },
    {
      since: 'Lượt 85', id: 'mx_gia_ban_moi', anchor: 'v_equip', tone: 'red',
      label: '③ 25 món lãi mỏng đã lên giá — không còn món nào lãi dưới 45 %',
      sub: 'Bánh bèo 20.000₫ · bánh bèo chiên 21.000₫ · gỏi xoai 28.000₫ · bánh cuốn 24.000₫ · nước mía 4.000₫ · xôi đậu 22.000₫ · phở bò 46.000₫ · bánh mì thịt 25.000₫ — và tab Thực đơn giờ ghi thêm “~X/kg” (quầy bậc 1 chỉ chở 14 kg)',
      run: () => {
        const ids = ['banh_beo', 'goi_xoai', 'nuoc_mia', 'xoi_dau', 'pho_bo', 'banh_mi_thit'];
        const rows = ids.map((id) => `${RECIPES[id].short} ${money(RECIPES[id].ref)}`).join(' · ');
        toast(`Giá bán mới — ${rows}. Học món cũng đắt gấp đôi: 40.000–520.000₫.`, 'info', 'cash', true);
      },
    },
  ];
  return all.filter((x) => x.since === v);
}


/**
 * DỰNG QUÁN THẬT ĐỂ THỬ — người chơi (lượt 86) yêu cầu: *“muốn các nút menu ẩn mở được nhà hàng thật và
 * chạy quán thật để biết mà test”*. Nên nhóm này **dựng hộ** đúng một quán ở bậc chỉ định, bày sẵn món +
 * nguyên liệu rồi mở bán, để bấm một cái là thấy khách tới, hàng chờ đầy, bảng giá chạy — không phải cày.
 *
 * Luật cũ vẫn giữ: **không cộng đồng nào vào ví**, **không đụng đồng hồ** (`g.min`). Thứ duy nhất được
 * “cho” là đồ nghề/tiện nghi của quán và nguyên liệu bày sẵn — đúng như một buổi dựng quán mẫu.
 */
const DEMO_GEAR = ['daothot', 'vi', 'chao', 'noi', 'bepthan', 'bepgas', 'mayep', 'thungda', 'bien', 'odu',
  'ghe', 'loa', 'tu_kinh', 'den', 'hopmangve', 'binh_tra', 'may_quat', 'wifi_nhac', 'may_tinh_tien',
  'dieu_hoa', 'wc_lavabo', 'hut_mui'];

function demoShop(tier: number, spotId: string, label: string) {
  const g = ctx.g, S = ctx.stall;
  const sp = SPOTS.find((s2) => s2.id === spotId);
  if (!sp) { toast('Không tìm thấy mặt bằng này ngoài phố.', 'warn'); return; }
  // 1) bậc quán + đồ nghề + tiện nghi (gắn thẳng, không trừ tiền)
  g.stall.tier = tier; g.gear[TIERS[tier].id] = 100;
  for (const id of DEMO_GEAR) g.gear[id] = 100;
  g.stall.cond = 100; g.stall.dirt = 0; g.st.hygiene = Math.max(g.st.hygiene, 90);
  // 2) thực đơn: mở mọi món đã đủ đồ nghề, bật đúng số ô của bậc, giá để đúng giá tham chiếu
  for (const r of RECIPE_LIST) if (R.missingTools(g, r).length === 0) g.rec[r.id].known = true;
  const pool = RECIPE_LIST.filter((r) => R.canSell(g, r)).sort((a, b) => a.ref - b.ref);
  const on = pool.slice(0, TIERS[tier].menu);
  for (const r of RECIPE_LIST) g.rec[r.id].on = false;
  for (const r of on) { const rs = g.rec[r.id]; rs.on = true; rs.price = r.ref; }
  // 3) đặt quầy ở chỗ bán (miễn phí chỗ hôm nay), bày sẵn khay + nguyên liệu đủ nấu thêm vài mẻ
  const s = g.stall;
  s.where = 'placed'; s.spot = sp.id; s.x = sp.x; s.z = sp.z; s.yaw = sp.yaw; s.open = false; s.paidDay = g.day;
  delete g.flags.sapNo;
  const at = g.day * 1440 + g.min;
  s.ready = on.slice(0, Math.min(6, on.length)).map((r) => ({ rid: r.id, n: 6, q: 0.9, at, cost: R.recipeCost(g, r).total }));
  s.store = [];
  for (const r of on) for (const [id, q] of Object.entries(r.ings)) {
    const ing = INGS[id];
    addStack(s.store, { id, n: Math.max(1, Math.ceil(q * 4)), fresh: 88, q: 0.9, cost: ing ? ing.price : 0 });
  }
  S.rebuild(); S.refresh();
  const opened = S.open();
  tpSpot(sp.id, sp.name);
  // Nói rõ mấy thứ người thử cần biết: đang mấy giờ (khách thưa hay đông), phí chỗ ngày mai, và quán đã mở chưa.
  const hh = Math.floor(g.min / 60), mm = Math.floor(g.min % 60);
  toast(`Dựng hộ ${label} — ${sp.name}: ${on.length} món trên thực đơn, ${s.ready.length} khay bày sẵn (`
    + `${s.ready.reduce((a, r) => a + r.n, 0)} phần), nguyên liệu vài mẻ. `
    + (opened ? `Quán ĐANG MỞ BÁN và bạn đang đứng ngay quầy. Bây giờ ${String(hh).padStart(2, '0')}:${String(Math.floor(mm / 5) * 5).padStart(2, '0')}`
      + ` — đông nhất 11–12h trưa và 18h.` : 'Chưa mở bán được, xem lại thực đơn.')
    + (sp.fee ? ` Ngày mai nhớ đóng ${money(sp.fee)} phí chỗ, không thì quán đóng cửa.` : ''),
    'good', 'shop', true);
}

export function getDevSections(): DevSection[] {
  // Mọi mục đi nhanh đều đứng CẠNH một cái neo thật (`tpNear`) và khai `anchor` để test canh neo còn tồn tại.
  // Năm chỗ chợ đêm (lượt 77) trỏ vào neo `*_quay` — chỗ KHÁCH đứng trước quầy, không phải chỗ người bán đứng sau quầy.
  // Không mục nào được đụng tới `g.min` — đi nhanh chỉ đổi chỗ đứng, không đổi giờ trong ngày.
  // Thêm nhân vật ngoài phố chỉ cần thêm một dòng ở đây.
  const di = (id: string, anchor: string, label: string, sub: string, opt: { d?: number } = {}) =>
    ({ id, anchor, label, sub, run: () => tpNear(anchor, label, opt) });
  const moi = latestSteps();
  return [
    // Nhóm đầu tiên: đúng những gì VỪA ĐỔI ở bản đang chơi (`CHANGELOG[0]`). Sang lượt sau các mục này tự rơi ra.
    ...(moi.length ? [{ title: `Vừa thay đổi — ${CHANGELOG[0]?.v ?? ''} (bấm là tới đúng chỗ, mở sẵn bảng)`, items: moi as DevAction[] }] : []),
    {
      title: 'Địa điểm — tele nhanh',
      items: [
        // ── mua bán, đồ nghề ──
        di('tp_equip', 'v_equip', 'Tiệm Đồ Nghề Ba Tài', 'Quầy mua đồ nghề & nâng cấp — mở 7h–20h'),
        di('tp_mart', 'v_mart', 'MiniMart 24h', 'Chỗ mua đồ ăn/nguyên liệu lúc khuya mà quán khác đóng'),
        di('tp_wholesale', 'v_wholesale', 'Vựa đầu mối Tám Lúa', 'Mua sỉ — giá rẻ hơn chợ, mở từ 3 giờ sáng'),
        di('tp_kiosk', 'v_kiosk', 'Tạp hoá Cô Ba', 'Gạo, mắm muối, than, gas, nước đá — ngay Xóm Lao Động'),
        di('tp_eatery', 'v_eatery', 'Quán cơm Bà Tư', 'Ăn cho no, nghe chuyện trong xóm'),
        di('tp_pharmacy', 'v_pharmacy', 'Nhà thuốc An Tâm', 'Thuốc đau bụng, bông băng'),
        di('tp_bank', 'v_bank', 'Ngân hàng', 'Vay vốn, trả nợ, gửi tiền'),
        di('tp_pawn', 'v_pawn', 'Cầm đồ Chú Lâm', 'Cắm đồ lúc túng, chuộc lại sau'),
        di('tp_hot_toc', 'v_hot_toc', 'Tiệm hớt tóc', 'Cắt tóc, đổi kiểu đầu'),
        di('tp_thoi_trang', 'v_thoi_trang', 'Tiệm quần áo Cô Ngọc', 'Mua đồ mặc cho góc nhìn thứ ba'),
        // ── chỗ đặt quầy / mặt bằng ──
        { id: 'tp_matbang_tb', label: 'Mặt bằng Phố Văn Phòng', sub: 'Chỗ dựng quán ăn nhỏ / quán có chỗ ngồi / nhà hàng', run: () => tpSpot('matbang_tb', 'Mặt bằng Phố Văn Phòng') },
        { id: 'tp_matbang_dc', label: 'Mặt bằng Khu Căn Hộ', sub: 'Chỗ dựng quán ăn nhỏ / quán có chỗ ngồi / nhà hàng', run: () => tpSpot('matbang_dc', 'Mặt bằng Khu Căn Hộ') },
        { id: 'tp_cho', label: 'Cổng Chợ', sub: 'Chỗ đặt sạp / quán ăn nhỏ, và là một chỗ mở chi nhánh', run: () => tpSpot('cho', 'Cổng Chợ') },
        { id: 'tp_cv', label: 'Cổng Công Viên', sub: 'Chỗ đặt quầy thường ngày, cũng mở được chi nhánh', run: () => tpSpot('cv', 'Cổng Công Viên') },
        { id: 'tp_road', label: 'Giữa đường lớn', sub: 'Làn xe chạy ở ngã tư Phố Văn Phòng — coi chừng xe tông', run: () => tpTo(CORR[1], CORR[0] + 12, 0, 'Đang đứng giữa lòng đường — coi chừng xe tông!') },
        // ── chỗ ở, giấy tờ ──
        di('tp_canho', 'bell_canho', 'Cửa căn hộ An Bình', 'Bấm chuông gọi Cô Hạnh ra nói chuyện thuê / mua căn hộ'),
        di('tp_tro', 'v_tro', 'Nhà trọ', 'Phòng trọ rẻ, có tủ lạnh'),
        di('tp_hotel', 'v_hotel', 'Khách sạn', 'Ngủ một đêm cho lại sức, có buồng tắm'),
        di('tp_motel', 'v_motel', 'Nhà nghỉ', 'Nghỉ vài tiếng cho đỡ mệt'),
        di('tp_hospital', 'v_hospital', 'Bệnh viện', 'Khám bệnh, mua thuốc, nằm giường'),
        di('tp_police', 'v_police', 'Công an khu vực', 'Bị để ý thì tới đây'),
        // ── người quen ngoài phố ──
        di('tp_hobo', 'v_hobo', 'Gầm cầu — Ông Bảy', 'Chỗ hỏi lời khuyên; ban đêm có thùng lửa sưởi', { d: 2.2 }),
        di('tp_chu_ba', 'v_chu_ba', 'Chú Ba xe ôm', 'Gầm cầu — nhờ chở đi, hoặc nói chuyện để lấy số trong danh bạ'),
        di('tp_tra_da', 'v_tra_da', 'Quán trà đá Cô Thắm', 'Ngồi nghỉ, nghe chuyện trong xóm'),
        di('tp_sua_xe', 'v_sua_xe', 'Chú Hậu vá xe', 'Vá xe, bơm hơi ngoài lề đường'),
        di('tp_hat_rong', 'v_hat_rong', 'Cô Hồng hát rong', 'Nghe hát, bỏ tiền vào thùng ủng hộ'),
        di('tp_danh_co', 'v_danh_co', 'Bàn cờ Ông Tư', 'Ghế đánh cờ cạnh hồ công viên'),
        di('tp_danh_giay', 'v_danh_giay', 'Bé Bo đánh giày', 'Đánh giày 5.000₫ ở vỉa hè phố bến xe'),
        di('tp_rap', 'v_rap', 'Góc nhảy của Bin', 'Sàn các-tông dưới gầm cầu, cạnh tường vẽ'),
        di('tp_dua', 'v_dua', 'Chỗ đua xe đạp', 'Ba tay đua tập ở công viên, 15h–17h30'),
        di('tp_net', 'v_net', 'Quán net', 'Chơi game, lướt web, sạc nhờ'),
        di('tp_cafe', 'v_cafe', 'Quán cà phê', 'Uống cà phê, nghe tin trong xóm'),
        di('tp_scrap2', 'v_scrap2', 'Vựa ve chai Bà Chín', 'Khu Dân Cư — bán ve chai cho tiện, khỏi chạy về Xóm Lao Động'),
        // ── lượt 77: khu chợ đêm gầm cầu, ngay cạnh lều người chơi ──
        di('tp_buffet', 'buffet_vao', 'Buffet Băng Chuyền 99K', 'Ăn buffet gắp 12 đĩa trên băng chuyền (vui +44, lại sức +24) · góc học công thức · ca phụ bếp (gầm cầu · mở 16h–1h)'),
        di('tp_oc', 'oc_vao', 'Quán Ốc Cô Bảy', 'Nhà mặt tiền Xóm Lao Động: ăn ốc, nhậu, phụ bưng ốc (mở 15h–1h)'),
        di('tp_kholanh', 'kholanh_vao', 'Kho Lạnh Bình Minh', 'Toà kho khu Kho Bãi: hải sản & đá giá sỉ, thu mua cá, ca khuân hàng lạnh (4h–21h)'),
        di('tp_chodo', 'chodo_vao', 'Sạp Đồ Cũ Anh Tư', 'Nhà mặt tiền Khu Dân Cư: bán ve chai giá cao hơn vựa · mua đồ cũ hên xui (7h–23h)'),
        di('tp_bida', 'bida_vao', 'CLB Bida Hạng Nhất', 'Nhà rộng nhất dãy Phố Trung Tâm: một ván ăn thua nhỏ (10h–2h)'),
        // ── trong nhà hàng ──
        { id: 'tp_lavabo', label: 'Bồn rửa tay trong nhà hàng', sub: 'Lắp bồn rửa (nếu chưa có) rồi đứng cạnh để thử rửa tay', run: () => {
          const g = ctx.g;
          if (!R.isRestaurant(g) || g.stall.where !== 'placed') { toast('Cần dựng nhà hàng trước.', 'warn'); return; }
          if (!R.has(g, 'wc_lavabo')) R.buyGear(g, 'wc_lavabo');
          ctx.stall.rebuild();
          const s = g.stall, c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
          const wx = s.x - 3.12 * c + 2.15 * sn, wz = s.z + 3.12 * sn + 2.15 * c;
          tpTo(wx + 0.9 * c, wz - 0.9 * sn, s.yaw + Math.PI * 0.5, 'Đứng cạnh bồn rửa tay — bấm E hoặc nút tương tác!');
        } },
      ],
    },
    {
      title: 'Dựng quán thật để thử (dựng hộ: gắn đồ + bày món, KHÔNG cộng tiền, không đổi giờ)',
      items: [
        { id: 'dx_sap', label: '① Sạp cố định (bậc 3) — 10 món, Cổng Chợ', sub: 'Dựng sạp ở Cổng Chợ, bày 6 khay, nguyên liệu vài mẻ, mở bán ngay — để so với quán lớn', run: () => demoShop(3, 'cho', 'Sạp cố định') },
        { id: 'dx_quanan', label: '② Quán ăn nhỏ (bậc 4) — 16 món, 4 ghế ngồi', sub: 'Mặt bằng Phố Văn Phòng: khách ngồi ăn tại chỗ, hàng chờ 9 — thử món gọi thêm sau khi ăn', run: () => demoShop(4, 'matbang_tb', 'Quán ăn nhỏ') },
        { id: 'dx_nhahang', label: '③ Nhà hàng bình dân (bậc 6) — 26 món, 8 ghế, 16 khách chờ', sub: 'Mặt bằng Khu Căn Hộ + đủ tiện nghi: kiểm trần sức hút 300 %, hàng chờ 16, khách đoàn 3–4 người và đặt bàn', run: () => demoShop(6, 'matbang_dc', 'Nhà hàng bình dân') },
        { id: 'dx_chuoi', label: '④ Chuỗi cửa hàng (bậc 7) — 30 món, 18 khách chờ', sub: 'Mặt bằng Phố Văn Phòng: thực đơn 30 ô, hàng chờ 18 — chỗ để thấy đa dạng món và trần sức hút mới có tác dụng', run: () => demoShop(7, 'matbang_tb', 'Chuỗi cửa hàng') },
      ],
    },
  ];
}
