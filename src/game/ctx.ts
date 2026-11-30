// Ngữ cảnh dùng chung của game: nơi các hệ thống tìm thấy nhau mà không cần import vòng.
import type * as THREE from 'three';
import type { Game } from '../sim/state';
import type { City } from '../world/city';
import type { World } from '../world/build';
import type { Env } from '../world/env';
import type { Player } from './player';
import type { Input } from './input';
import type { Npcs } from './npc';
import type { StallSys } from './stall';
import type { ShopBrowse } from './shopbrowse';
import type { UI } from '../ui/ui';
import type { Sound } from '../audio/audio';
import type { Interact } from './interact';
import type { RaceSystem } from './race';
import type { AnimSystem } from './anim';
import type { Cook } from '../cook/cook';
import type { Acts } from './acts';
import type { Traffic } from './traffic';
import type { Birds } from '../world/birds';

/** Các nhóm nút người chơi tự xếp được: nút tương tác, nút chạy, hàng nút túi/sổ/bản đồ/cài đặt, các nút khi nấu ăn. */
export type BtnKey = 'act' | 'run' | 'menu' | 'cook' | 'hit' | 'jump' | 'threat';
export const BTN_KEYS: BtnKey[] = ['act', 'run', 'menu', 'cook', 'hit', 'jump', 'threat'];
/** x, y: độ lệch so với chỗ mặc định, tính bằng phần bề ngang / bề cao màn hình (để xoay máy, đổi máy vẫn hợp lý) · s: hệ số phóng. */
export interface BtnPlace { x: number; y: number; s: number; }
/** scale: cỡ chữ và nút của cả giao diện · L / P: cách xếp riêng cho màn ngang và màn dọc. */
export interface UiLayout {
  scale: number; L: Partial<Record<BtnKey, BtnPlace>>; P: Partial<Record<BtnKey, BtnPlace>>;
  /** Đã nhắc một lần cách dùng nút Chạy chưa (đừng nhắc lại mỗi lần mở game). */
  runTip?: boolean;
}
export const UI_SCALE: [number, number] = [0.7, 1.6], BTN_SCALE: [number, number] = [0.6, 1.8];
const num = (v: unknown, lo: number, hi: number, def: number) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def);
/** Làm sạch phần giao diện đọc từ bộ nhớ (có thể thiếu, hỏng hoặc do bản cũ ghi). */
export function cleanLayout(raw: any): UiLayout {
  const side = (o: any) => { const out: Partial<Record<BtnKey, BtnPlace>> = {}; if (o && typeof o === 'object') for (const k of BTN_KEYS) { const p = o[k]; if (p && typeof p === 'object') out[k] = { x: num(p.x, -1, 1, 0), y: num(p.y, -1, 1, 0), s: num(p.s, BTN_SCALE[0], BTN_SCALE[1], 1) }; } return out; };
  const out: UiLayout = { scale: num(raw?.scale, UI_SCALE[0], UI_SCALE[1], 1), L: side(raw?.L), P: side(raw?.P) };
  if (raw?.runTip === true) out.runTip = true;
  return out;
}
export interface Settings {
  quality: number; sfx: number; music: number; sens: number; fps: boolean; auto: boolean; ui: UiLayout;
  /** Góc nhìn thứ ba (nhìn thấy chính mình). */ cam3: boolean;
  /** Đã bấm "Cứ chơi dọc" một lần — lần sau mở game ở màn dọc thì không hỏi lại nữa. */
  portraitOk: boolean;
  /** Khoá con trỏ vào khung hình (rê chuột là xoay, không cần giữ nút) — mặc định tắt vì nhiều người quen giữ chuột. */
  mouseLock: boolean;
  /** Máy tính vẫn hiện bốn nút cảm ứng (Tương tác / Chạy / Đấm / Nhảy). Mặc định tắt trên máy tính. */
  touchBtns: boolean;
  /**
   * Bản lưu CŨ (lượt 73–75) có khoá `android` — giao diện kiểu Android với dải thanh trên cùng và ngăn kéo ☰.
   * Người chơi ngó ảnh chụp rồi dặn *“mình không muốn cái thanh ở trên, trả lại như cũ”* ⇒ bỏ hẳn giao diện đó,
   * và cờ này để lần mở đầu tiên dọn sạch tàn dư của nó (bảy nút cũ bị ẩn, dải thanh còn sót) trong bản lưu.
   */
  boGiaoDienAndroid?: boolean;
}
/**
 * pr: tỉ lệ điểm ảnh tối đa (so với điểm ảnh CSS) · blob: bóng tròn dưới chân NPC khi không có bóng đổ thật.
 * msaa: bật khử răng cưa của WebGL (tốn pin trên điện thoại) · detail: cho phép vẽ lớp chi tiết của khu phố.
 * Điện thoại tầm trung chỉ chịu nổi khoảng 0,7–1,0 điểm ảnh và 0 bóng đổ; "Vừa" nay cũng hạ xuống mức đó.
 * Riêng "Cao" giữ NGUYÊN như trước (2 điểm ảnh, bóng 2048, MSAA) — máy khoẻ chọn mức này vẫn được hình đẹp nhất,
 * kể cả trên điện thoại (người chơi: "đồ hoạ cao của đt khôi phục mức cũ đi, thấy không đẹp lắm").
 */
export const QUALITY = [
  { name: 'Rất thấp', pr: 0.6, shadow: 0, shadowSize: 0, npcs: 8, view: 90, lights: 0, blob: true, birds: 0, traffic: 1, msaa: false, detail: false },
  { name: 'Thấp', pr: 0.8, shadow: 0, shadowSize: 0, npcs: 12, view: 115, lights: 0, blob: true, birds: 1, traffic: 2, msaa: false, detail: true },
  { name: 'Vừa', pr: 1, shadow: 0, shadowSize: 0, npcs: 18, view: 145, lights: 1, blob: true, birds: 3, traffic: 3, msaa: false, detail: true },
  { name: 'Cao', pr: 2, shadow: 2048, shadowSize: 38, npcs: 32, view: 210, lights: 4, blob: false, birds: 7, traffic: 5, msaa: true, detail: true },
];
/** Mức "Vừa" giờ nhẹ như trước đây "Thấp": điện thoại mặc định vẫn chọn mức này nhưng chạy mượt hơn hẳn. */
export const Q_QUALITY_NOTE = 'Mức “Vừa” không còn bóng đổ và chạy 1 điểm ảnh — nhẹ hơn khoảng 2,5 lần so với trước. Mức “Cao” thì giữ nguyên như cũ.';
/** Mức mặc định: điện thoại "Vừa", máy tính "Cao". */
export const Q_DEFAULT_MOBILE = 2, Q_DEFAULT_DESKTOP = 3;
/** Góc nhìn khi đi bộ: màn dọc cần góc rộng hơn để không bị "ống nhòm". */
export const baseFov = (aspect: number) => (aspect < 1 ? 82 : 68);
export const MIN_PER_SEC = 0.75;      // 1 giây thật = 0,75 phút game → một ngày dài 32 phút
export type Mode = 'menu' | 'play' | 'cook' | 'panel' | 'sleep' | 'job';
export interface Ctx {
  g: Game; set: Settings; mode: Mode; time: number; mobile: boolean;
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  city: City; world: World; env: Env; player: Player; input: Input; npcs: Npcs; stall: StallSys; browse: ShopBrowse; ui: UI; sound: Sound; interact: Interact; cook: Cook; acts: Acts; race: RaceSystem; anim: AnimSystem;
  /** xe cộ chạy trên đường và chim trời — chỉ để thành phố có sự sống */ traffic: Traffic; birds: Birds;
  /** phút game trôi thêm mỗi giây thật (ngủ thì tua nhanh) */
  speed: number;
  /** Cho phép vẽ lớp chi tiết của khu phố (mức đồ hoạ thấp thì tắt hẳn). */
  detailOn?: boolean;
  save(reason?: string): void; applyQuality(): void; newGame(ac: 'anh' | 'chị'): void; toMenu(): void;
  /**
   * Mốc thời gian (Date.now) của lần lưu THÀNH CÔNG gần nhất trên máy này — 0 là chưa lưu lần nào.
   * Lượt 80 (sửa 11): người chơi hỏi *“có chức năng lưu game chưa sao hong thấy”* ⇒ game vẫn tự lưu
   * nhưng không chỗ nào NÓI cho người chơi biết, nên nay Cài đặt in ra “đã lưu lúc …” và HUD nháy
   * chữ “Đã lưu” mỗi lần lưu.
   */
  lastSaveAt: number;
  /** Đọc mốc lưu đã ghi (`SAVE_META_KEY`) — `null` nếu máy này chưa có bản lưu nào. */
  saveMeta?(): SaveMeta | null;
  /** Xuất bản lưu hiện tại thành JSON (để bọc thành mã chuyển máy), `null` khi đang ở màn hình chính. */
  exportSave?(): string;
  /**
   * Nạp một bản lưu từ mã chuyển máy: `null` là nạp xong (đã vào ván), ngược lại trả câu báo lỗi.
   */
  importSave?(data: unknown): string | null;
  /** Xoá bản lưu trên máy này rồi về màn hình chính (menu sẽ không còn nút "Chơi tiếp"). */
  resetSave(): void;
}
export const ctx = { mode: 'menu', time: 0, speed: MIN_PER_SEC } as Ctx;
export const SAVE_KEY = 'ganhhang.save.v1', SET_KEY = 'ganhhang.settings.v1';
/** Ghi kèm mốc lưu + ngày/giờ trong game để màn hình chính và Cài đặt đọc được mà không phải nạp cả bản lưu. */
export const SAVE_META_KEY = 'ganhhang.savemeta.v1';
export interface SaveMeta { at: number; day: number; hour: number; cash: number }
export function loadSettings(mobile: boolean): Settings {
  // FPS mặc định TẮT trên điện thoại: con số "60 FPS · n lệnh vẽ" chỉ dành cho người chỉnh đồ hoạ,
  // mà nó chiếm nguyên một dòng HUD ngay dưới hàng nút, chữ chỉ 10–11 px. Máy tính vẫn bật như trước.
  const def: Settings = {
    quality: mobile ? Q_DEFAULT_MOBILE : Q_DEFAULT_DESKTOP, sfx: 0.8, music: 0.5, sens: 1,
    fps: !mobile, auto: true, ui: cleanLayout(null), cam3: false,
    portraitOk: false, mouseLock: false, touchBtns: mobile,
  };
  try {
    const raw = JSON.parse(localStorage.getItem(SET_KEY) || '{}');
    delete raw.android;   // bản lưu cũ: giao diện Android đã bỏ hẳn (lượt 76)
    const s = { ...def, ...raw };
    // Không đụng tới bố cục nút người chơi tự xếp — chỉ đánh dấu là đã dọn xong giao diện Android.
    s.boGiaoDienAndroid = true;
    s.quality = Math.max(0, Math.min(QUALITY.length - 1, s.quality | 0)); s.ui = cleanLayout(s.ui); return s; } catch { return def; }
}
export function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(ctx.set)); } catch { /* bộ nhớ đầy hoặc bị chặn */ } }

/** Bật/tắt toàn màn hình và khoá xoay ngang (nếu trình duyệt cho phép). iPhone không hỗ trợ: hãy dùng "Thêm vào màn hình chính". */
export const canFullscreen = () => typeof document !== 'undefined' && !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;
export async function toggleFullscreen(): Promise<boolean> {
  try {
    if (document.fullscreenElement) { await document.exitFullscreen(); return false; }
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    try { await (screen.orientation as any)?.lock?.('landscape'); } catch { /* máy không cho khoá hướng */ }
    return true;
  } catch { return false; }
}
