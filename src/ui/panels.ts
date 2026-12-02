// CÁC BẢNG LỚN: túi đồ, quầy hàng (thực đơn – giá – sơ chế – kho), chỗ cất đồ, sổ tay (công thức, sổ sách, nợ), bản đồ, cài đặt.
import { ctx, QUALITY, saveSettings, canFullscreen, toggleFullscreen, UI_SCALE } from '../game/ctx';
import { DEV_BUILD_TAG, DEV_PIN, DEV_PIN_LEN, DEV_PIN_LOCK_MS, DEV_PIN_TRIES, DEV_TAPS, devKey, getDevSections } from '../game/devPoints';
import { CHANGELOG } from '../data/changelog';
import * as ACH from '../sim/achieve';
import type { UI } from './ui';
import { ic, el, esc, dishIcon } from './ui';
import { INGS } from '../data/ingredients';
import { RECIPE_LIST, RECIPES, CAT_LABEL, STEP_NAME, toolsFor, RecipeDef } from '../data/recipes';
import { GEAR, GEAR_LIST, HOUSING, LENDERS, JUNK, TIERS } from '../data/gear';
import { SHOPS } from '../data/shops';
import { REGULARS, FIXED } from '../data/people';
import { WEATHER } from '../data/world';
import { Game, Stack, LedgerDay, STAT_MAX, weightOf, moveStack, junkWeight, hourOf, purge, isSpoiled, freshLabel } from '../sim/state';
import * as R from '../sim/rules';
/** Nhãn ca làm — dùng chung cho bảng Quầy. */
const SHIFT_LABEL: Record<string, string> = { sang: 'Ca sáng 5–14h', chieu: 'Ca chiều 14–22h', full: 'Cả ngày 5–22h' };
/** Nút bấm để chuyển sang ca kế tiếp. */
const SHIFT_NEXT: Record<string, string> = { sang: 'Sang ca chiều', chieu: 'Làm cả ngày', full: 'Về ca sáng' };
import * as PH from '../sim/phone';
import * as PUI from './phoneUI';
import { FEAT_LABEL } from '../data/phone';
import { money, qty, clamp, round1k, dist2, hhmm } from '../core/util';
import { FB_KINDS, FB_MAX, FB_TEXT_MAX, type FbKind, loadFeedback, addFeedback, editFeedback, removeFeedback, clearFeedback, exportFeedback, checkText } from '../game/feedback';
import { canOffline, downloadForOffline, offlineState, offlineBytes } from '../core/offline';
import { toast, sfx, bus } from '../core/bus';
import { encodeSaveCode, decodeSaveCode, saveCodeInfo } from '../sim/savecode';
import { BX, CORR, SPOTS, LOTS, lotPoint, DISTRICT, MAP, districtAt } from '../world/layout';

let tab = '';
/**
 * LƯỢT 89 — ĐI CHỢ: danh sách tự soạn đang chọn trong bảng “Giao đi chợ”. Để ở phạm vi tệp vì `render()`
 * chỉ gọi lại `build()`, biến cục bộ trong `build()` sẽ mất sau mỗi cú bấm. Mở lại bảng là danh sách về rỗng.
 */
let erCustom: [string, number][] = [];
/** Cài đặt: nút "Xoá bản lưu" đã hỏi lại chưa (bấm hai lần mới xoá). */
let resetArmed = false;
// Nhãn trạng thái lô hàng: đá ghi “lạnh …%” / “đá tan …%” chứ không ghi “tươi/hỏng” (đá tan, không ôi).
const fresh = (s: Stack) => { const d = INGS[s.id]; if (d.shelf > 9000) return ''; const l = freshLabel(s); return `<span class="tag ${l.level}">${l.text}</span>`; };
export const profitOf = (l: LedgerDay) => l.revenue + l.tips + l.side - l.cogs - l.fees - l.rent - l.gear - l.loss - l.interest - l.food - l.other;
const stallNear = (g: Game) => R.nearStall(g, ctx.player.x, ctx.player.z);

/** Bảng sổ thu chi trong ngày — dùng chung cho sổ tay giấy và sổ trong điện thoại. */
export function ledgerBody(g: Game): string {
  const L = g.led, kv = (k: string, v: number, neg = false) => (v ? `<div class="kv"><span>${k}</span><b class="${neg ? 'neg' : 'pos'}">${neg ? '−' : '+'}${money(v)}</b></div>` : ''), pf = profitOf(L);
  return `<div class="grid2"><div><h4>Hôm nay (ngày ${g.day + 1})</h4>${kv('Doanh thu bán hàng', L.revenue)}${kv('Tiền boa', L.tips)}${kv('Việc ngoài, xin, ve chai', L.side)}${kv('Giá vốn hàng đã bán', L.cogs, true)}${kv('Phí chỗ, tiền phạt, bảo kê', L.fees, true)}${kv('Tiền nhà', L.rent, true)}${kv('Mua sắm dụng cụ', L.gear, true)}${kv('Hao hụt, đồ hỏng, mất trộm', L.loss, true)}${kv('Lãi vay và phí', L.interest, true)}${kv('Ăn uống', L.food, true)}${kv('Chi khác', L.other, true)}
          <div class="kv sum"><span>Lãi / lỗ trong ngày</span><b class="${pf < 0 ? 'neg' : 'pos'}">${money(pf)}</b></div><p class="muted">Phục vụ ${L.customers} khách (${L.sold} phần) · mất ${L.lost} khách · điểm trung bình ${L.rated ? (L.stars / L.rated).toFixed(1).replace('.', ',') : '—'} ${ic('starf')}</p></div>
          <div><h4>Những ngày qua</h4>${g.hist.length ? g.hist.slice(-8).reverse().map((d) => `<div class="kv"><span>Ngày ${d.day + 1} · ${d.sold} phần</span><b class="${profitOf(d) < 0 ? 'neg' : 'pos'}">${money(profitOf(d))}</b></div>`).join('') : '<p class="muted">Chưa có dữ liệu.</p>'}
          <h4>Tổng kết</h4><div class="kv"><span>Tổng số phần đã bán</span><b>${g.tot.served}</b></div><div class="kv"><span>Ngày bán chạy nhất</span><b>${money(g.tot.best)}</b></div><div class="kv"><span>Tiền xin được</span><b>${money(g.tot.begged)}</b></div><div class="kv"><span>Tiền bán ve chai</span><b>${money(g.tot.scrap)}</b></div></div></div>`;
}

/** Khối "bếp trưởng tự duyệt đặt bàn" + lối vào bảng Báo cáo (tab Nhân sự). */
function autoBookBlock(g: Game): string {
  const can = R.canAutoBook(g), on = R.autoBookOn(g);
  const low = R.lowStockCount(g);
  return `<h4 style="margin-top:.8em">Báo cáo & đặt bàn</h4>` +
    `<div class="item"><div class="grow"><b>Báo cáo của người làm</b><small>${low ? `${low} món sắp hết nguyên liệu — xem gợi ý đi chợ` : 'Kho còn đủ cho món đang bán'}</small></div><button class="btn small${low ? ' yellow' : ''}" data-a="reportOpen">Mở báo cáo</button></div>` +
    // Không có bếp trưởng thì giấu hẳn dòng này: quán nhỏ không có đặt bàn, bày ra chỉ là lời dặn thừa.
    // Lượt 88: chọn cỡ bàn tối đa — khách gọi bàn quá cỡ thì bếp để lại cho người chơi quyết (kèm lý do).
    (can ? `<div class="item"><div class="grow"><b>Chỉ nhận bàn tối đa</b><small>${R.partyCap(g) ? `${R.partyCap(g)} người — bàn to hơn bếp để lại cho bạn quyết` : 'Nhận mọi cỡ bàn (2–4 người)'}</small></div>${R.PARTY_CAPS.map((n) => `<button class="btn small${R.partyCap(g) === n ? ' green' : ''}" data-a="partyCap" data-k="${n}">${n ? n + ' người' : 'tất cả'}</button>`).join('')}</div>` : '') +
    (can ? `<div class="item"><div class="grow"><b>Bếp trưởng tự duyệt đặt bàn</b><small>${on ? 'Đang bật: khách đặt là bếp nhận luôn' : 'Đang tắt: bạn tự nhận / từ chối'}</small></div><button class="btn small${on ? ' green' : ''}" data-a="autoBook2">${on ? 'Đang tự duyệt' : 'Bật tự duyệt'}</button></div>` : '');
}

/** Khối "giao đi chợ" dùng trong tab Nhân sự: ai đang đi, giao cho ai, huỷ chuyến. */
function errandBlock(g: Game): string {
  const slots: (0 | 1 | 2 | 3)[] = [0, 1, 2, 3];
  const who = slots.map((sl) => ({ sl, w: R.errandWho(g, sl) })).filter((x) => x.w);
  if (!who.length) return '';
  const running = g.errands.map((e) => `<div class="item"><div class="grow"><b>${e.who}</b><small>${e.back ? 'đang trên đường về' : 'đang ở chợ'} · còn ${Math.max(0, e.legs - e.t)} phút · ${e.lines.length} loại · ${money(e.total)}</small></div></div>`).join('');
  return `<h4 style="margin-top:.8em">Đi chợ mua nguyên liệu</h4>` +
    (running ? `<div class="list">${running}</div>` : '<p class="muted">Chưa ai đi chợ. Giao người làm đi mua đúng thứ còn thiếu cho món đang bán.</p>') +
    `<div style="display:flex;gap:.4em;flex-wrap:wrap;margin-top:.4em"><button class="btn small green" data-a="errandOpen">Giao đi chợ…</button></div>`;
}

/** Menu ẩn đã mở trong phiên chơi này chưa (đóng Cài đặt rồi mở lại thì không phải nhập mã nữa). */
let DEV_UNLOCKED = false;
/** Chỉ dùng cho test: khoá lại menu ẩn như vừa tải trang. */
export function resetDevUnlock() { DEV_UNLOCKED = false; }

/** Bảng Góp ý đang mở khối chữ để sao chép hay không (bảng vẽ lại sau mỗi thao tác nên phải nhớ ở cấp tệp). */
let fbExportOpen = false;
/**
 * Mã lưu chuyển máy (lượt 80 sửa 12) — bảng “Mã lưu” vẽ lại sau mỗi thao tác nên mã và câu báo phải
 * nhớ ở cấp tệp. `saveCodeText = ''` nghĩa là cần tạo lại mã từ bản lưu hiện tại.
 */
let saveCodeText = '';
let saveCodeMsg = '';
/** Chép mã: ưu tiên Clipboard API, không có (hoặc bị chặn) thì dùng cách chọn-vùng-văn-bản cổ điển. */
function copyText(txt: string) {
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch { /* trình duyệt không cho */ }
    ta.remove();
  };
  if (navigator.clipboard?.writeText) void navigator.clipboard.writeText(txt).catch(fallback);
  else fallback();
}
/** Tạo (lại) mã từ bản lưu đang chơi; xong thì vẽ lại bảng nếu vẫn đang mở. */
function makeSaveCode(ui: UI) {
  const raw = ctx.exportSave?.() ?? '';
  saveCodeMsg = raw ? 'Đang tạo mã…' : 'Chưa vào ván nào — mở Cài đặt khi đang chơi mới xuất được mã.';
  if (!raw) { if (ui.modalName === 'savecode') ui.reopenPanel('savecode'); return; }
  void encodeSaveCode(raw)
    .then((code) => { saveCodeText = code; saveCodeMsg = ''; })
    .catch(() => { saveCodeMsg = 'Không tạo được mã lưu — thử lại.'; })
    .finally(() => { if (ui.modalName === 'savecode') ui.reopenPanel('savecode'); });
}

export function openPanel(ui: UI, name: string) {
  const M = ui.$('modal'), g = ctx.g;
  if (name === 'errand') erCustom = [];
  // Menu ẩn: bấm 8 lần chữ "Cài đặt" mở bàn phím số, nhập đúng DEV_PIN (mã 6 số) mới vào menu.
  let devTaps = 0, devOpen = false, devPin = '', devPinErr = '';
  // Lượt 64 — chống dò mã: đếm số lần gõ sai liên tiếp, sai đủ nhiều thì khoá bàn phím 30 giây.
  let devWrong = 0, devLockT = 0;   // devLockT: mốc thời gian (performance.now) còn bị khoá
  // Đã mở menu ẩn một lần trong phiên chơi này thì lần sau vào Cài đặt là thấy menu luôn (đỡ gõ lại mã).
  if (DEV_UNLOCKED) devOpen = true;
  const draw = (title: string, tabs: [string, string][], body: string, foot = '') => {
    M.innerHTML = `<div class="panel"><header><h2>${title}</h2><div class="tabs">${tabs.map(([id, t]) => `<button class="tab${id === tab ? ' on' : ''}" data-tab="${id}">${t}</button>`).join('')}</div><button class="x" data-a="close">${ic('x')}</button></header><div class="body">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ''}</div>`;
  };
  const toggleAutoBook = () => {
    const on = !R.autoBookOn(g);
    if (!R.setAutoBook(g, on)) { toast('Cần bếp trưởng trước đã.', 'warn', 'star'); return; }
    if (on) g.bookings.filter((b) => b.status === 'pending').forEach((b) => R.acceptBooking(g, b.id));  // acceptBooking tự bỏ qua bàn trùng giờ/quá cỡ (lượt 88)
    toast(on ? 'Bếp trưởng tự duyệt đặt bàn từ giờ.' : 'Bếp trưởng thôi tự duyệt — bạn tự nhận bàn.', 'info', 'star');
  };
  const acts: Record<string, (i: number, e: HTMLElement) => void> = {
    close: () => ui.closePanel(), errandOpen: () => ui.panel('errand'), reportOpen: () => ui.panel('report'),
    // Mã lưu chuyển máy (lượt 80 sửa 12).
    scOpen: () => { saveCodeText = ''; saveCodeMsg = ''; ui.panel('savecode'); },
    scBack: () => ui.panel('settings'),
    scRegen: () => { saveCodeText = ''; makeSaveCode(ui); },
    scCopy: (_i, el2) => {
      const box = M.querySelector('#sc-text') as HTMLTextAreaElement | null;
      const txt = (box?.value ?? saveCodeText).trim();
      if (!txt) { saveCodeMsg = 'Chưa có mã — chờ một nhịp rồi bấm lại.'; render(); return; }
      copyText(txt);
      saveCodeMsg = `Đã sao chép mã ${saveCodeInfo(txt).chars} ký tự — gửi sang máy kia rồi dán vào ô này.`;
      sfx('coin'); render();
    },
    scPaste: () => {
      const box = M.querySelector('#sc-text') as HTMLTextAreaElement | null;
      const txt = (box?.value ?? '').trim();
      saveCodeMsg = 'Đang đọc mã…'; render();
      void decodeSaveCode(txt).then((r) => {
        if (!r.ok) { saveCodeMsg = r.err; sfx('nope'); render(); return; }
        const err = ctx.importSave?.(JSON.parse(r.json)) ?? null;
        if (err) { saveCodeMsg = err; sfx('nope'); render(); return; }
        saveCodeText = ''; saveCodeMsg = '';
      });
    },
    autoBook2: () => toggleAutoBook(), autoBook: () => toggleAutoBook(),
  };
  const render = () => { const sc = (M.querySelector('.body') as HTMLElement | null)?.scrollTop ?? 0; build(); const b = M.querySelector('.body') as HTMLElement | null; if (b) b.scrollTop = sc; };
  M.onclick = (e) => {
    const t = e.target as HTMLElement; if (t === M) { ui.closePanel(); return; }
    if (name === 'settings' && !devOpen && t.closest('#dev-unlock')) {
      devTaps++;
      sfx('ui');
      if (devTaps >= DEV_TAPS) { devTaps = 0; devPin = ''; devPinErr = 'v'; render(); }   // mở bàn phím số
      // Lượt 80 (sửa 10) — người chơi báo “không vào được”: bấm 8 lần mà màn hình KHÔNG có phản hồi gì
      // nên không biết là đã bấm trúng hay chưa. Nay từ lần thứ tư trở đi có tiếng “tách” và báo còn mấy lần.
      else if (devTaps >= 4) toast(`Còn ${DEV_TAPS - devTaps} lần bấm nữa là hiện bàn phím mã.`, 'info', 'bolt');
      return;
    }
    // Bàn phím số của menu ẩn: bấm số thì ghép vào mã, đủ DEV_PIN_LEN số mới so; sai thì xoá sạch và báo.
    // Số lần bấm lấy từ `DEV_TAPS` (8) — nhãn nút khoá bên dưới cũng đọc chính hằng số đó, đừng viết cứng.
    if (name === 'settings' && !devOpen && devPinErr) {
      const dg = t.closest('[data-pin]') as HTMLElement | null;
      if (dg) {
        // Đang bị khoá vì gõ sai quá nhiều: không nhận phím, chỉ báo còn mấy giây.
        const cònKhoá = Math.ceil((devLockT - performance.now()) / 1000);
        if (cònKhoá > 0) { devPinErr = `Sai quá ${DEV_PIN_TRIES} lần — chờ ${cònKhoá} giây rồi gõ lại.`; sfx('nope'); render(); return; }
        const r = devKey(devPin, dg.dataset.pin!);
        devPin = r.next;
        if (r.result === 'ok') {
          devWrong = 0; devOpen = true; devPinErr = ''; DEV_UNLOCKED = true; sfx('coin');
          toast('Đúng mã — đã mở menu ẩn!', 'good', 'bolt'); render();
        } else if (r.result === 'wrong') {
          devWrong++; devPin = '';
          if (devWrong >= DEV_PIN_TRIES) { devLockT = performance.now() + DEV_PIN_LOCK_MS; devWrong = 0; devPinErr = `Sai quá ${DEV_PIN_TRIES} lần — chờ 30 giây rồi gõ lại.`; }
          else devPinErr = `Sai mã — thử lại (còn ${DEV_PIN_TRIES - devWrong} lần).`;
          sfx('nope'); render();
        } else { devPinErr = 'v'; sfx('ui'); render(); }
        return;
      }
      if (t.closest('[data-a="devPinBack"]')) { devPinErr = ''; devPin = ''; devTaps = 0; sfx('ui'); render(); return; }
      if (t.closest('[data-a="devPinHelp"]')) {
        // Chỉ bản thử mở bằng `?debug` mới hiện mã (để tự động hoá và cho người làm game); bản phát cho
        // người chơi thì nút này chỉ nhắc mã nằm trong tài liệu, không in ra màn hình.
        const dbg = /[?&]debug/.test(location.search);
        devPinErr = dbg ? `Mã của bản thử: ${DEV_PIN} (bản phát cho người chơi không hiện dòng này).` : 'Mã do người làm game đặt và không in ra trong game. Không dò được bằng cách bấm lần lượt từng số — sai đủ nhiều là bàn phím khoá.';
        sfx('ui'); render(); return;
      }
    }
    const tb = t.closest('[data-tab]') as HTMLElement | null; if (tb) { tab = tb.dataset.tab!; sfx('ui'); render(); return; }
    const a = t.closest('[data-a]') as HTMLElement | null; if (a && !a.classList.contains('off')) { const f = acts[a.dataset.a!]; if (f) { f(+(a.dataset.i ?? 0), a); if (ui.modalName === name) render(); } }
  };
  // Lượt 90 — SỬA LỖI: các nút của SỔ CHI NHÁNH (thuê/cho nghỉ người trông coi, thuê đầu bếp,
  // chuyển món sang/về, đóng–mở, trả mặt bằng) từng được đăng ký BÊN TRONG nhánh `stall` nên
  // khi mở bảng “Chi nhánh” thì bấm không có gì xảy ra (tra `acts[...]` ra undefined, im lặng).
  // Khai báo ở đây — trước mọi `if (name === …)` — để bảng nào có nút cũng bấm được.
  // Lượt 88: mỗi nút mang `data-i` = chi nhánh thứ mấy (0, 1, 2) — trước đây chỉ có một chi nhánh nên không cần.
  const bi = (e?: HTMLElement) => +(e?.dataset.i ?? 0);
  acts.hireKeeper = (_i, e) => { const i = bi(e), c = R.keeperCandidate(g); if (!R.hireKeeper(g, c, i)) { toast(`Không đủ ${money(c.wage)} trả ngày lương đầu cho ${c.name}.`, 'bad', 'cash'); return; } sfx('coin'); toast(`Đã thuê ${c.name} trông coi chi nhánh ${i + 1} (${money(c.wage)}/ngày).`, 'good', 'heart'); };
  acts.fireKeeper = (_i, e) => { const old = R.fireKeeper(g, bi(e)); if (old) toast(`Đã cho ${old.name} nghỉ — chi nhánh tạm đóng cửa.`, 'info', 'heart'); };
  // Lượt 90: thuê / cho nghỉ đầu bếp chi nhánh (tự tiếp hàng + tự nấu khi khay cạn).
  acts.hireChef = (_i, e) => { const i = bi(e), c = R.chefCandidate(g, i); if (!R.hireChef(g, c, i)) { toast(`Không đủ ${money(c.wage)} trả ngày lương đầu cho ${c.name}.`, 'bad', 'cash'); return; } sfx('coin'); toast(`Đã thuê ${c.name} làm đầu bếp chi nhánh ${i + 1} (${money(c.wage)}/ngày) — khay cạn là tự tiếp hàng.`, 'good', 'heart'); };
  acts.fireChef = (_i, e) => { const old = R.fireChef(g, bi(e)); if (old) toast(`Đã cho đầu bếp ${old.name} nghỉ — chi nhánh chỉ còn bán hàng có sẵn.`, 'info', 'heart'); };
  acts.toBranch = (_i, e) => { const rid = e.dataset.k!, n = +(e.dataset.n ?? 1); const k = R.moveToBranch(g, rid, n, bi(e)); if (!k) { toast('Chi nhánh hết khay trống hoặc chỉ để được 6 món — lấy bớt về trước.', 'warn'); return; } sfx('pick'); toast(`Chuyển ${k} phần ${RECIPES[rid].short.toLowerCase()} sang chi nhánh.`, 'info', 'shop'); };
  acts.fromBranch = (_i, e) => { const rid = e.dataset.k!, n = +(e.dataset.n ?? 1); const k = R.moveFromBranch(g, rid, n, bi(e)); if (!k) { toast('Khay quầy chính đầy rồi.', 'warn'); return; } sfx('pick'); toast(`Mang ${k} phần ${RECIPES[rid].short.toLowerCase()} về quầy.`, 'info', 'shop'); };
  acts.toggleBranch = (_i, e) => { const b = g.branches[bi(e)]; if (!b) return; b.open = !b.open; sfx('ui'); toast(b.open ? 'Chi nhánh mở bán lại.' : 'Đã tạm đóng chi nhánh (vẫn phải đóng tiền thuê).', 'info', 'shop'); };
  // Lượt 90 — SỬA LỖI: nút “Gọi chủ nợ” nằm trong bảng Nợ & khách quen (bảng riêng), nhưng hàm xử lý
  // lại được đăng ký trong bảng Quầy ⇒ trước đây bấm không có gì xảy ra. Chuyển lên cấp ngoài cùng.
  acts.callLender = (_i: number, el: HTMLElement) => { const k = el.dataset.k; if (k) ctx.acts.phoneLender(k); };
  // Lượt 90 — SỬA LỖI: nút “Nhận thêm khách đặt bàn” trong bảng Quầy chưa từng có hàm xử lý (nút chết).
  // Giờ nó nhận MỘT LẦN mọi đơn đang chờ (khác công tắc “bếp trưởng tự duyệt” là nhận suốt).
  acts.findBook = () => {
    const pend = g.bookings.filter((b) => b.status === 'pending');
    if (!pend.length) { toast('Chưa có ai xin đặt bàn — khách gọi tới mới có đơn trong sổ.', 'info', 'star'); return; }
    let n = 0;
    for (const b of pend) if (R.acceptBooking(g, b.id)) n++;
    if (n) sfx('coin');
    toast(n ? `Đã nhận ${n} bàn đặt trước.` : 'Không nhận thêm được — trùng giờ, hết ghế hoặc quá cỡ bàn.', n ? 'good' : 'warn', 'star');
  };
  acts.closeBranch = (_i, e) => { const i = bi(e), b = g.branches[i]; if (!b) return; if (b.ready.length && !confirm('Trả mặt bằng sẽ bỏ hết món sẵn ở chi nhánh. Chắc chắn?')) return; R.closeBranch(g, i); toast('Đã trả mặt bằng chi nhánh.', 'info'); };
  const stackList = (list: Stack[], btns: (s: Stack, i: number) => string, empty: string) => list.length ? `<div class="list">${list.map((s, i) => { const d = INGS[s.id]; return `<div class="item"><div class="grow"><b>${d.name} <span class="muted">× ${qty(s.n)} ${d.unit}</span></b><small>${(s.n * d.kg).toFixed(2).replace('.', ',')} kg · vốn ${money(s.cost)}/${d.unit} ${d.cold ? '· cần lạnh' : ''}</small></div>${fresh(s)}${btns(s, i)}</div>`; }).join('')}</div>` : `<p class="muted">${empty}</p>`;

  function build() {
    const s = g.stall, T = R.tier(g);
    if (name === 'bag') {
      // Kho quầy lấy đồ RA được ở mọi nơi (không cần đứng cạnh quầy, không cần đặt quầy ở chỗ bán) —
      // đúng yêu cầu người chơi. Chỉ chiều BỎ VÀO kho mới cần có quầy trong tầm tay.
      const canTake = R.canTakeFromStore(g);
      if (!['bag', 'gear', ...(canTake ? ['store'] : [])].includes(tab)) tab = 'bag';
      const near = stallNear(g), cap = R.carryCap(g), w = R.bagWeight(g);
      acts.eat = (i) => ctx.acts.eat(g.bag, i);
      // "Bỏ" là vứt cả lô — phải nói rõ vứt món gì, bao nhiêu, để không ai tưởng đồ tự dưng biến mất.
      acts.drop = (i) => {
        const st = g.bag[i]; if (!st) return;
        const d = INGS[st.id]; g.bag.splice(i, 1);
        toast(`Đã vứt ${qty(st.n)} ${d.unit} ${d.name.toLowerCase()} đi.`, 'info', 'box');
      }; acts.dropj = (_i, e) => { delete g.junk[e.dataset.k!]; };
      acts.toStall = (i) => { const k = moveStack(g.bag, s.store, i, 1e9, R.stallRoom(g)); if (!k) toast('Quầy đầy rồi.', 'warn'); else sfx('pick'); };
      acts.takeStore = (i) => { const k = moveStack(s.store, g.bag, i, 1e9, R.carryCap(g) - R.bagWeight(g)); if (!k) toast('Túi đầy rồi.', 'warn'); else sfx('pick'); };
      let body = '';
      if (tab === 'bag') {
        body = `<div class="bar"><b style="width:${clamp(w / cap) * 100}%;background:${w > cap ? 'var(--red)' : ''}"></b></div><p class="muted">Đang mang ${w.toFixed(1).replace('.', ',')} / ${cap} kg${w > cap * 0.85 ? ' — nặng quá nên đi chậm!' : ''}</p>` +
          stackList(g.bag, (st, i) => (INGS[st.id].eat ? `<button class="btn small green" data-a="eat" data-i="${i}">${INGS[st.id].eat!.t && !INGS[st.id].eat!.h ? 'Uống' : 'Ăn'}</button>` : '') + (near ? `<button class="btn small" data-a="toStall" data-i="${i}">› Quầy</button>` : '') + `<button class="btn small" data-a="drop" data-i="${i}">Vứt</button>`, 'Túi trống trơn. Ra chợ mua nguyên liệu: tự tay bốc hàng ở sạp rồi đưa người bán tính tiền.');
        const junk = Object.entries(g.junk).filter(([, n]) => n > 0);
        if (junk.length) body += `<h4>Đồ nhặt được</h4><div class="list">${junk.map(([k, n]) => `<div class="item"><div class="grow"><b>${JUNK[k].name} × ${n}</b><small>Bán ở ${JUNK[k].where === 'scrap' ? 'vựa ve chai (Tư Rác hoặc Bà Chín)' : 'tiệm cầm đồ Chú Lâm'}: ${money(JUNK[k].price * n)}</small></div><button class="btn small" data-a="dropj" data-k="${k}">Bỏ</button></div>`).join('')}</div>`;
      } else if (tab === 'store') {
        // Lấy đồ từ kho quầy ra túi — dùng được ở bất cứ đâu, kể cả khi quầy đang để ở nhà.
        const where = s.where === 'placed' ? (s.spot ? (SPOTS.find((x) => x.id === s.spot)?.name ?? 'chỗ bán') : 'chỗ bán') : s.where === 'home' ? 'chỗ ở' : 'đang mang theo';
        body = `<p class="muted">Kho quầy (${where}) · ${weightOf(s.store).toFixed(1).replace('.', ',')}/${R.stallCap(g)} kg — lấy ra được ở bất cứ đâu.</p>` +
          stackList(s.store, (_st, i) => `<button class="btn small" data-a="takeStore" data-i="${i}">› Túi</button>`, 'Kho quầy trống.');
      } else {
        const ids = Object.keys(g.gear);
        body = ids.length ? `<div class="list">${ids.map((id) => `<div class="item"><div class="grow"><b>${GEAR[id].name}</b><small>${GEAR[id].desc}</small></div>${GEAR[id].wear ? `<span class="tag ${g.gear[id] < 25 ? 'bad' : ''}">còn ${Math.round(g.gear[id])}%</span>` : ''}</div>`).join('')}</div>` : '<p class="muted">Chưa có dụng cụ nào. Ghé tiệm Đồ Nghề Ba Tài ở Phố Trung Tâm.</p>';
        // Lượt 69: hiện rõ gói đang thuê (tuần / tháng) và tiền tới hạn, để người chơi biết mình đang ở
        // gói nào trước khi ghé chủ nhà đóng tiếp.
        {
          const h = HOUSING[g.housing], owned = !!g.flags['owned_' + g.housing];
          const plan = R.rentPlanOf(g, g.housing);
          const info = !h.rent ? '' : owned ? ' Nhà đã mua, không phải đóng tiền.' :
            ` Gói ${plan} · đã trả tới hết ngày ${g.paidUntil}${g.day >= g.paidUntil ? ` · tới hạn đóng ${money(R.nextRent(g))}` : ''}.`;
          body += `<h4>Chỗ ở</h4><p>${h.name} — ${h.desc}${info}</p>`;
        }
      }
      draw(`${ic('bag')} Túi đồ`, [['bag', 'Nguyên liệu'], ...(canTake ? [['store', 'Kho quầy'] as [string, string]] : []), ['gear', 'Dụng cụ']], body, `<span class="muted">Tiền mặt ${money(g.cash)}${g.bank ? ' · ngân hàng ' + money(g.bank) : ''}</span>`);
    } else if (name === 'stall') {
      const rest = R.isRestaurant(g);
      // Nhân sự không chỉ có ở nhà hàng: từ bậc 3 đã thuê được người phụ quầy và phải giao họ đi chợ được.
      const hasStaff = rest || R.helperCount(g) > 0 || g.errands.length > 0 || !!g.branch?.keeper;
      const validTabs = hasStaff ? ['menu', 'store', 'staff', 'info'] : ['menu', 'store', 'info'];
      if (!validTabs.includes(tab)) tab = 'menu';
      const placed = s.where === 'placed';
      acts.sw = (_i, e) => { const rs = g.rec[e.dataset.k!], on = R.menuOf(g).length; if (!rs.on && on >= T.menu) { toast(`${T.name} chỉ bán được tối đa ${T.menu} món cùng lúc.`, 'warn'); return; } rs.on = !rs.on; sfx('ui'); };
      acts.pm = (_i, e) => { const rs = g.rec[e.dataset.k!]; rs.price = clamp(rs.price + +e.dataset.d!, 1000, 500000); };
      acts.sug = (_i, e) => { const r = RECIPES[e.dataset.k!]; g.rec[r.id].price = R.suggestPrice(g, r); };
      // Thiếu nguyên liệu: báo ngay trên bảng (toast trôi mất, người chơi không kịp đọc) rồi mới đóng bảng.
      acts.prep = (_i, e) => {
        const r = RECIPES[e.dataset.k!], miss = R.missingFor(g, r, 'prep');
        if (R.prepPossible(g, r) < 1 && miss.length) { toast(`Chưa sơ chế ${r.short.toLowerCase()} được — thiếu ${miss.map((x) => x.toLowerCase()).join(', ')}.`, 'warn', 'box'); render(); return; }
        ui.closePanel(); ctx.cook.prep(r);
      };
      acts.make = (_i, e) => { const r = RECIPES[e.dataset.k!]; ui.closePanel(); ctx.cook.finish(r); };
      acts.eatd = (i) => ctx.acts.eatDish(i);
      acts.toBag = (i) => { const room = R.carryCap(g) - R.bagWeight(g), k = moveStack(s.store, g.bag, i, 1e9, room); if (!k) toast('Túi đầy rồi.', 'warn'); else sfx('pick'); };
      acts.toStall = (i) => { const k = moveStack(g.bag, s.store, i, 1e9, R.stallRoom(g)); if (!k) toast('Quầy đầy rồi.', 'warn'); else sfx('pick'); };
      acts.open = () => { if (s.open) ctx.stall.close(); else if (ctx.stall.open()) ui.closePanel(); };
      acts.pack = () => { if (ctx.stall.pickUp()) ui.closePanel(); };
      acts.clean = () => { ctx.player.gesture('work', 0.9); R.advance(g, 12, ctx.acts.act()); s.dirt = 0; g.st.hygiene = clamp(g.st.hygiene - 1.5, 0, STAT_MAX); sfx('splash'); toast('Lau dọn quầy sạch bong.', 'good'); };
      acts.dump = () => { const lost = s.ready.reduce((a, x) => a + x.n * x.cost, 0) + purge(s.store).lost; s.ready = []; g.led.loss += lost; toast(`Đổ bỏ đồ ế và đồ hỏng (${money(lost)}).`, 'info'); };
      acts.hireSous = () => { const c = R.sousCandidate(g); if (!R.hireSous(g, c)) { toast(`Không đủ ${money(c.wage)} trả ngày lương đầu cho ${c.name}.`, 'bad', 'cash'); return; } sfx('coin'); toast(`Đã thuê phụ bếp ${c.name} (${money(c.wage)}/ngày).`, 'good', 'heart'); };
      acts.fireSous = (i) => { const old = R.fireSous(g, i === 2 ? 2 : 1); if (old) toast(`Đã cho phụ bếp ${old.name} nghỉ việc.`, 'info', 'heart'); };
      acts.hireHelp = () => { const c = R.helperCandidate(g); if (!R.hireHelper(g, c)) { toast(`Không đủ ${money(c.wage)} trả ngày lương đầu cho ${c.name}.`, 'bad', 'cash'); return; } sfx('coin'); toast(`Đã thuê phục vụ ${c.name} (${money(c.wage)}/ngày).`, 'good', 'heart'); };
      acts.fireHelp = (i) => { const old = R.fireHelper(g, i === 2 ? 2 : 1); if (old) toast(`Đã cho nhân viên phục vụ ${old.name} nghỉ việc.`, 'info', 'heart'); };
      // Đổi ca: sáng → chiều → cả ngày → sáng. Người ngoài ca không tới quầy.
      acts.shiftHelp = (i) => {
        const slot: 1 | 2 = i === 2 ? 2 : 1, cur = g.helpShift[slot];
        const next = cur === 'sang' ? 'chieu' : cur === 'chieu' ? 'full' : 'sang';
        g.helpShift[slot] = next;
        toast(`Ca của ${(slot === 2 ? g.help2 : g.help)?.name ?? 'nhân viên'}: ${SHIFT_LABEL[next].toLowerCase()}.`, 'info', 'clock');
      };
      acts.accBook = (_i, e) => {
        const id = +e.dataset.k!, want = g.bookings.find((x) => x.id === id);
        const why = want ? R.bookingWhy(g, want) : '';
        const b = R.acceptBooking(g, id);
        if (b) { sfx('coin'); toast(`Đã nhận đặt bàn của ${b.name} (${b.size} người).`, 'good', 'star'); }
        // Lượt 88: không nhận được thì NÓI RÕ vì sao (trùng giờ, hết ghế, quá cỡ) thay vì im lặng.
        else toast(why || 'Không nhận được bàn này.', 'warn', 'star');
      };
      acts.rejBook = (_i, e) => { R.rejectBooking(g, +e.dataset.k!); sfx('ui'); toast('Đã huỷ / từ chối đặt bàn.', 'info'); };
      // Lượt 88: chọn cỡ bàn tối đa nhận đặt trước (0 = mọi cỡ).
      acts.partyCap = (_i: number, el: HTMLElement) => {
        const v = R.setPartyCap(g, +(el.dataset.k ?? 0));
        sfx('ui');
        toast(v ? `Từ giờ chỉ nhận bàn tối đa ${v} người — bàn to hơn bếp để bạn quyết.` : 'Nhận mọi cỡ bàn đặt trước.', 'info', 'star');
      };
      let body = '';
      if (tab === 'menu') {
        // Lượt 91: món ĐANG BẬT bán được ghim lên đầu danh sách (60 món đã học thì lăn tìm rất mệt).
        const known = R.menuForPanel(g);
        // Thiếu nguyên liệu cho món đang bật: nói thẳng thiếu gì, còn bao nhiêu, chợ nào bán, hết bao nhiêu tiền.
        const shorts = R.stockShortages(g).filter((x) => x.dishes.some((d) => known.some((r) => r.short === d && g.rec[r.id].on)));
        const shortBox = shorts.length ? `<div class="shortage"><b>${ic('box')} Thiếu nguyên liệu cho món đang bán</b>${shorts.slice(0, 6).map((x) => `<div class="srow"><span>${esc(x.name)} <span class="muted">còn ${qty(x.left)} ${esc(x.unit)}</span></span><b>cần thêm ${qty(x.need)} ${esc(x.unit)}</b><small>${x.shop ? `bán ở ${esc(x.shop)} · ${money(x.cost)}` : 'không chợ nào bán'}${x.dishes.length ? ` · cho ${esc(x.dishes.slice(0, 2).join(', '))}` : ''}</small></div>`).join('')}${shorts.length > 6 ? `<div class="srow"><span class="muted">… và ${shorts.length - 6} thứ nữa (xem tab Kho quầy)</span></div>` : ''}</div>` : '';
        body = shortBox + `<p class="muted">Món <b>đang bật bán</b> được ghim lên đầu danh sách. Bật món muốn bán (tối đa ${T.menu} món), chỉnh giá theo giá vốn. Giá cao quá khách bỏ đi; chất lượng và uy tín càng cao thì khách càng chịu trả. Uy tín hiện tại ${Math.round(g.rep)}.</p><div class="list">` + known.map((r) => {
          const rs = g.rec[r.id], c = R.recipeCost(g, r), mg = R.marginOf(rs.price, c.total), miss = R.missingTools(g, r), rd = R.readyCount(g, r.id), pr = s.preps.filter((p) => p.rid === r.id).reduce((a, p) => a + p.n, 0), can = R.finishPossible(g, r), pp = R.prepPossible(g, r);
          // Lượt 85: lãi trên mỗi kg nguyên liệu — quầy nhỏ chỉ chở được 14 kg nên đây mới là con số quyết định.
          const perKg = Math.round(R.profitPerKg(r, rs.price, c.total) / 500) * 500;
          let tags = miss.length ? `<span class="tag bad">thiếu ${miss.map((t) => (t === 'bep' ? 'bếp' : GEAR[t].name.toLowerCase())).join(', ')}</span>` : `<span class="tag ${rd ? 'good' : ''}">sẵn ${rd}</span>` + (R.hasPrep(r) ? `<span class="tag ${pr ? 'good' : 'warn'}">đã sơ chế ${pr} phần</span>` : '') + `<span class="tag ${can ? '' : 'bad'}">làm được ${can > 900 ? '—' : can} phần</span>`;
          // Quán có chỗ ngồi: đánh dấu món hợp buổi để người chơi biết nên bày gì.
          if (R.dineIn(g)) tags += `<span class="tag ${R.fitsPeriod(r, hourOf(g)) ? 'good' : 'warn'}">${R.fitsPeriod(r, hourOf(g)) ? 'hợp buổi này' : 'ngoài buổi'}</span>`;
          const ri = s.ready.findIndex((x) => x.rid === r.id);
          return `<div class="item${miss.length ? ' off' : ''}" style="flex-wrap:wrap"><img src="${dishIcon(r)}" style="width:2.6em;height:2.6em" alt=""><div class="grow"><b>${r.name}</b><small>Vốn ${money(c.total)}/phần · thị trường ~${money(r.ref)} · <span class="${mg < 0.2 ? 'neg' : 'pos'}">lãi ${Math.round(mg * 100)}%</span> · ~${money(perKg)}/kg</small>${tags}</div>
            <div class="price"><button class="btn small" data-a="pm" data-k="${r.id}" data-d="-1000">−</button><b>${money(rs.price)}</b><button class="btn small" data-a="pm" data-k="${r.id}" data-d="1000">+</button></div>
            <button class="sw${rs.on ? ' on' : ''}${miss.length ? ' off' : ''}" data-a="sw" data-k="${r.id}"></button>
            <div style="flex-basis:100%;display:flex;gap:.3em;flex-wrap:wrap;justify-content:flex-end">${R.hasPrep(r) ? `<button class="btn small yellow${!placed || miss.length ? ' off' : ''}${pp < 1 ? ' need' : ''}" data-a="prep" data-k="${r.id}">${ic('knife')} ${pp < 1 ? 'Thiếu đồ — xem thiếu gì' : `Sơ chế ${pp} phần`}</button>` : ''}<button class="btn small${!placed || miss.length || can < 1 ? ' off' : ''}" data-a="make" data-k="${r.id}">${ic('fire')} Làm sẵn ${Math.min(r.serve, can)}</button>${ri >= 0 ? `<button class="btn small green" data-a="eatd" data-i="${ri}">Ăn 1 phần</button>` : ''}<button class="btn small" data-a="sug" data-k="${r.id}">Giá gợi ý</button></div></div>`;
        }).join('') + '</div>' + (placed ? '' : '<p class="muted">Quầy chưa đặt ở chỗ bán nên chưa nấu được — hãy gánh tới một vòng sáng vàng.</p>');
      } else if (tab === 'store') {
        const chilled = R.stallChilled(g);
        const chillTag = R.has(g, 'tu_dong') ? ' · tủ đông công nghiệp' : chilled ? ' · đang ướp đá' : '';
        // Kho quầy đồ nguội/khô tự hỏng: nói rõ mốc, để người chơi không tưởng "bỏ vào quầy là mất".
        const spoilHint = s.store.some((st) => INGS[st.id].shelf < 9000)
          ? `<p class="muted">Đồ trong quầy vẫn hỏng tiếp: bánh mì, bánh phở, bún tươi và đồ nguội để được <b>2 ngày</b>; thịt cá chưa nấu được <b>2 ngày</b>. Qua ngày là bỏ (${R.has(g, 'tu_dong') ? 'riêng tủ đông công nghiệp giữ được gần như cả tuần' : 'muốn giữ lâu thì mua tủ đông công nghiệp'}).</p>` : '';
        // Đồ lạnh để trong quầy mà không có tủ đá: hỏng nhanh gấp 2,6 lần — phải nói ngay ở đây,
        // vì người chơi tưởng "bỏ vào quầy là an toàn rồi" nên thấy mất thì tưởng bị lỗi.
        const cold = R.coldUnprotected(g);
        const coldLeft = cold.kinds ? Math.min(...s.store.filter((st) => INGS[st.id]?.cold && INGS[st.id].shelf < 9000).map((st) => R.hoursLeft(g, st))) : 0;
        const coldHint = cold.kinds
          ? `<p class="neg">${cold.names.join(', ')} cần lạnh mà quầy không có tủ đá — để đây khoảng ${Math.max(1, Math.round(coldLeft))} giờ nữa là ${R.has(g, 'thungda') ? 'hết đá, đồ hỏng' : 'hỏng'}. Cất ở nhà (tủ lạnh) hoặc mua thùng đá ở tiệm Ba Tài.</p>` : '';
        body = `<div class="grid2"><div><h4>Trong quầy (${weightOf(s.store).toFixed(1).replace('.', ',')}/${R.stallCap(g)} kg)${chillTag}</h4>${stackList(s.store, (_s, i) => `<button class="btn small" data-a="toBag" data-i="${i}">› Túi</button>`, 'Quầy chưa có nguyên liệu.')}${coldHint}${spoilHint}</div><div><h4>Trong túi (${R.bagWeight(g).toFixed(1).replace('.', ',')}/${R.carryCap(g)} kg)</h4>${stackList(g.bag, (_s, i) => `<button class="btn small" data-a="toStall" data-i="${i}">› Quầy</button>`, 'Túi trống.')}</div></div>` +
          (s.preps.length ? `<h4>Đã sơ chế</h4>${s.preps.map((p) => `<span class="tag ${R.holdFactor(g, RECIPES[p.rid], p.at) < 1 ? 'warn' : 'good'}">${RECIPES[p.rid].short}: ${p.n} phần · ${Math.round(p.q * 100)}đ${R.holdFactor(g, RECIPES[p.rid], p.at) < 1 ? ' · để lâu, kém ngon' : ''}</span>`).join('')}` : '') +
          (R.has(g, 'tu_dong') ? '<p class="muted">Tủ đông công nghiệp đang giữ lạnh tự động (+80 kg sức chứa, không cần mua đá viên).</p>' : R.has(g, 'thungda') && !chilled ? '<p class="muted">Có thùng đá nhưng chưa có đá viên — mua đá ở tạp hoá Cô Ba để giữ lạnh thịt cá.</p>' : !R.has(g, 'thungda') ? '<p class="muted">Chưa có thùng đá: thịt cá để ngoài trời nóng rất mau hỏng.</p>' : '');
      } else if (tab === 'staff') {
        const cand = R.sousCandidate(g), hCand = R.helperCandidate(g);
        const sousList = [g.sous, g.sous2].map((x, idx) => x ? { slot: idx + 1, h: x } : null).filter(Boolean) as { slot: number; h: NonNullable<typeof g.sous> }[];
        const helpList = [g.help, g.help2].map((x, idx) => x ? { slot: idx + 1, h: x } : null).filter(Boolean) as { slot: number; h: NonNullable<typeof g.help> }[];
        const activeBooks = g.bookings.filter((b) => b.status === 'pending' || b.status === 'accepted' || b.status === 'seated');
        const fmtHour = (h: number) => `${Math.floor(h)}h${Math.round((h - Math.floor(h)) * 60) ? String(Math.round((h - Math.floor(h)) * 60)).padStart(2, '0') : '00'}`;
        const sousCol = R.maxSous(g) ? `<h4>Nhân viên phụ bếp (${R.sousCount(g)}/${R.maxSous(g)})</h4>` +
          sousList.map(({ slot, h }) => `<div class="item"><div class="grow"><b>${h.name}</b><small>Đứng phòng bếp riêng, tự sơ chế & nấu sẵn món thiếu · lương ${money(h.wage)}/ngày</small></div><span class="tag good">bếp ${slot}</span><button class="btn small" data-a="fireSous" data-i="${slot}">Cho nghỉ</button></div>`).join('') +
          (R.sousCount(g) < R.maxSous(g)
            ? `<div class="item"><div class="grow"><b>${cand.name}</b><small>${cand.ask.replace('{ac}', g.ac)} · tốc độ ×${cand.speed.toFixed(2).replace('.', ',')}</small></div><button class="btn small green${g.cash < cand.wage ? ' off' : ''}" data-a="hireSous">Thuê — ${money(cand.wage)}/ngày</button></div>`
            : '') : '';
        const staffCol = sousCol + `<h4>Nhân viên phục vụ (${R.helperCount(g)}/${R.maxHelpers(g)})</h4>` +
          helpList.map(({ slot, h }) => {
            const sh = g.helpShift[slot === 2 ? 2 : 1], on = R.onShift(g, slot === 2 ? 2 : 1), left = R.shiftLeft(g, slot === 2 ? 2 : 1);
            // Không có dòng chú thích dài: ca + số giờ còn lại + tiền lương là đủ hiểu.
            return `<div class="item"><div class="grow"><b>${h.name}</b><small>${SHIFT_LABEL[sh]} · ${on ? `còn ${Math.floor(left / 60)}h${String(left % 60).padStart(2, '0')}` : 'chưa tới ca'}</small><small>${money(h.wage)}/ngày</small></div><span class="tag ${on ? 'good' : ''}">bàn ${slot}</span><button class="btn small" data-a="shiftHelp" data-i="${slot}">${SHIFT_NEXT[sh]}</button><button class="btn small" data-a="fireHelp" data-i="${slot}">Cho nghỉ</button></div>`;
          }).join('') +
          (R.helperCount(g) < R.maxHelpers(g)
            ? `<div class="item"><div class="grow"><b>${hCand.name}</b><small>${hCand.ask.replace('{ac}', g.ac)}</small></div><button class="btn small green${g.cash < hCand.wage ? ' off' : ''}" data-a="hireHelp">Thuê — ${money(hCand.wage)}/ngày</button></div>`
            : '');
        // Cột phải: đặt bàn trước chỉ có ở nhà hàng bình dân; chi nhánh thì chuỗi nào cũng có.
        let besideCol = '';
        if (rest) {
          besideCol +=
            `<h4>Đặt bàn trước (${activeBooks.length}/${R.BOOKING_MAX})</h4>` +
            (activeBooks.length ? `<div class="list">${activeBooks.map((b) => `<div class="item"><div class="grow"><b>${b.name} · ${b.size} người</b><small>${b.day > g.day ? 'Ngày mai ' : 'Hôm nay '}${fmtHour(b.hour)} · cọc ${money(b.deposit)}${b.dish && RECIPES[b.dish] ? ' · thích ' + RECIPES[b.dish].short.toLowerCase() : ''}</small></div>` +
              (b.status === 'pending' ? (R.bookingWhy(g, b) ? `<span class="tag warn">${R.bookingWhy(g, b)}</span><button class="btn small off" data-a="accBook" data-k="${b.id}">Nhận bàn</button><button class="btn small" data-a="rejBook" data-k="${b.id}">Từ chối</button>` : `<button class="btn small green" data-a="accBook" data-k="${b.id}">Nhận bàn</button><button class="btn small" data-a="rejBook" data-k="${b.id}">Từ chối</button>`)
                : b.status === 'accepted' ? `<span class="tag good">đã nhận</span><button class="btn small" data-a="rejBook" data-k="${b.id}">Huỷ</button>`
                : `<span class="tag warn">đang ngồi</span>`) + `</div>`).join('')}</div>`
              : '<p class="muted">Chưa có bàn đặt trước nào. Khách quen hoặc dân văn phòng sẽ gửi yêu cầu khi nhà hàng hoạt động.</p>') +
            `<div style="margin-top:.5em"><button class="btn small${activeBooks.length >= R.BOOKING_MAX ? ' off' : ''}" data-a="findBook">Nhận thêm khách đặt bàn</button></div>`
        }
        if (R.isChain(g)) {
          besideCol +=
            `<h4 style="margin-top:.8em">Chi nhánh (chuỗi cửa hàng)</h4>` + (g.branches.length
              ? g.branches.map((b, i) => `<div class="item"><div class="grow"><b>Chi nhánh ${i + 1} · ${SPOTS.find((x) => x.id === b.spot)?.name ?? ''}</b><small>${b.keeper ? b.keeper.name + ' trông coi · ' + (b.open ? 'đang bán' : 'đang đóng cửa') : 'Chưa có người trông coi'} · ${b.ready.reduce((a, r) => a + r.n, 0)} phần sẵn</small></div><button class="btn small" data-tab="branch">Mở sổ</button></div>`).join('')
              : `<p class="muted">Đã có bảng hiệu chuỗi nhưng chưa thuê chi nhánh. Ghé tiệm Ba Tài mở thêm điểm bán thứ hai.</p>`);
        }
        body = (besideCol ? `<div class="grid2"><div>${staffCol}</div><div>${besideCol}</div></div>` : staffCol) +
          errandBlock(g) + autoBookBlock(g);
      } else {
        const sp = ctx.stall.spot(), rate = R.arrivalRate(g);
        const seatLabel = R.isRestaurant(g) ? `${R.seatCount(g)} ghế trong nhà kín (4 bàn · phòng bếp riêng)` : `${R.seatCount(g)} ghế${R.dineIn(g) ? ' trong nhà' : ' nhựa ngoài sân'}`;
        const upgList = GEAR_LIST.filter((x) => (x.minTier ?? 0) >= 1 && (x.minTier ?? 0) <= T.tier);
        const ownedUpg = upgList.filter((x) => R.has(g, x.id));
        body = `<div class="grid2"><div><div class="kv"><span>Loại quầy</span><b>${T.name}</b></div><div class="kv"><span>Vị trí</span><b>${sp ? sp.name : s.where === 'home' ? 'Ở chỗ ở' : '—'}</b></div><div class="kv"><span>Phí chỗ</span><b>${sp ? (sp.fee ? money(sp.fee) + '/ngày' : 'miễn phí') : '—'}</b></div><div class="kv"><span>Tình trạng</span><b class="${s.cond < 40 ? 'neg' : ''}">${Math.round(s.cond)}%</b></div><div class="kv"><span>Độ bẩn</span><b class="${s.dirt > 40 ? 'neg' : ''}">${Math.round(s.dirt)}%</b></div><div class="kv"><span>Độ thu hút</span><b>${Math.round(R.stallAppeal(g) * 100)}%<span class="muted"> (trần ${R.APPEAL_MAX * 100}%)</span></b></div><div class="kv"><span>Ước lượng khách</span><b>${s.open ? '~' + rate.toFixed(1).replace('.', ',') + ' người/giờ' : 'chưa mở'}</b></div>${R.seatCount(g) ? `<div class="kv"><span>Chỗ ngồi</span><b>${seatLabel}</b></div>` : ''}<div class="kv"><span>Buổi bán</span><b>${R.periodName(g)}</b></div>${R.dineIn(g) ? `<div class="kv"><span>Hợp buổi</span><b>${R.periodMenu(g).length} món</b></div>` : ''}${rest ? `<div class="kv"><span>Nhân sự</span><b>${R.sousCount(g)} phụ bếp · ${R.helperCount(g)} phục vụ</b></div><div class="kv"><span>Đặt bàn</span><b>${g.bookings.filter((b) => b.status === 'accepted').length} bàn đã nhận</b></div>` : ''}</div>
          <div><p class="muted">${sp ? sp.note : 'Gánh quầy tới một chỗ bán (vòng vàng) để bày hàng.'} Mua thêm đồ tiện lợi & thiết bị ở tiệm Đồ Nghề Ba Tài (Phố Trung Tâm) để hút khách và phục vụ nhanh hơn.</p>` +
          (ownedUpg.length ? `<h4>Tiện nghi & thiết bị đã lắp (${ownedUpg.length}/${upgList.length})</h4><p>${ownedUpg.map((x) => `<span class="tag good">${x.name}</span>`).join(' ')}</p>` : `<p class="muted">Chưa lắp thêm tiện nghi nâng cấp nào (${upgList.length} món có thể mua ở tiệm Ba Tài).</p>`) +
          (T.tier >= 3 && g.flags.sapNo ? '<p class="neg">Đang nợ phí chỗ — mở bán sẽ trừ tiền trước.</p>' : '') + `<div style="display:flex;gap:.4em;flex-wrap:wrap"><button class="btn${s.dirt < 3 ? ' off' : ''}" data-a="clean">Lau dọn quầy (12 phút)</button><button class="btn${s.ready.length || s.store.some(isSpoiled) ? '' : ' off'}" data-a="dump">Đổ bỏ đồ ế, đồ hỏng</button></div></div></div>`;
      }
      const stallTabs: [string, string][] = hasStaff
        ? [['menu', 'Thực đơn'], ['store', 'Kho quầy'], ['staff', rest ? 'Nhân sự & Đặt bàn' : 'Nhân sự'], ['info', 'Quầy']]
        : [['menu', 'Thực đơn'], ['store', 'Kho quầy'], ['info', 'Quầy']];
      draw(`${ic('shop')} ${T.name}`, stallTabs, body, placed ? `<button class="btn ${s.open ? 'red' : 'green'}" data-a="open">${s.open ? 'Đóng quầy' : 'MỞ BÁN'}</button>${T.tier < 3 ? `<button class="btn" data-a="pack">Dọn hàng, mang đi</button>` : ''}<span class="muted">Hôm nay: ${g.led.sold} phần · ${money(g.led.revenue + g.led.tips)}</span>` : T.tier < 3 ? `<button class="btn" data-a="pack">Mang quầy đi</button>` : `<span class="muted">Chạm vào vòng sáng vàng ngoài phố để đặt sạp.</span>`);
    } else if (name === 'home') {
      const h = HOUSING[g.housing];
      acts.take = (i) => { const k = moveStack(g.home, g.bag, i, 1e9, R.carryCap(g) - R.bagWeight(g)); if (!k) toast('Túi đầy rồi.', 'warn'); else sfx('pick'); };
      acts.put = (i) => { const k = moveStack(g.bag, g.home, i, 1e9, R.homeRoom(g)); if (!k) toast('Chỗ cất đã đầy.', 'warn'); else sfx('pick'); };
      draw(`${ic('home')} ${h.name}`, [], `<p class="muted">${h.desc} Độ an toàn ${Math.round(h.safety * 100)}%${R.homeChilled(g) ? ' · có giữ lạnh' : ''}.</p><div class="grid2"><div><h4>Đang cất (${weightOf(g.home).toFixed(1).replace('.', ',')}/${h.storage} kg)</h4>${stackList(g.home, (_s, i) => `<button class="btn small" data-a="take" data-i="${i}">› Túi</button>`, 'Chưa cất gì.')}</div><div><h4>Trong túi</h4>${stackList(g.bag, (_s, i) => `<button class="btn small" data-a="put" data-i="${i}">→ Cất</button>`, 'Túi trống.')}</div></div>`);
    } else if (name === 'book') {
      if (!['rec', 'led', 'debt', 'ach'].includes(tab)) tab = 'rec';
      let body = '';
      if (tab === 'rec') {
        // Gọn: mỗi món một dòng — tên, loại, nguyên liệu chính; chi tiết (số lượng, dụng cụ, các bước) mở ra khi chạm.
        const row = (r: RecipeDef) => {
          const rs = g.rec[r.id], tools = toolsFor(r).map((t) => (t === 'bep' ? 'bếp' : GEAR[t].name.toLowerCase()));
          const ings = Object.keys(r.ings).map((id) => INGS[id].name.toLowerCase());
          if (!rs.known) return `<div class="item off"><img src="${dishIcon(r)}" style="width:2em;height:2em;filter:grayscale(1)" alt=""><div class="grow"><b>${r.name}</b><small>Học từ ${R.hasMet(g, r.learn!.from) ? FIXED[r.learn!.from]?.name : R.fixedLabel(g, r.learn!.from).toLowerCase()} — ${money(r.learn!.cost)} · cần cấp ${r.learn!.skill}</small></div></div>`;
          return `<details class="item rec"><summary><img src="${dishIcon(r)}" style="width:2em;height:2em" alt=""><span class="grow"><b>${r.name} <span class="tag">${CAT_LABEL[r.cat]}</span></b><small>${ings.join(' · ')} · bán ~${money(r.ref)}</small></span><span class="moreb">▾</span></summary>
            <div class="more"><small><b>Một phần:</b> ${Object.entries(r.ings).map(([id, n]) => `${INGS[id].name.toLowerCase()} ${qty(n)} ${INGS[id].unit}`).join(' · ')}</small>
            <small><b>Dụng cụ:</b> ${tools.join(', ') || 'không cần'} · <b>Sơ chế</b> (mẻ ${r.batch} phần): ${r.prep.map((s) => ('label' in s && s.label ? s.label : s.t === 'cut' ? `thái ${INGS[s.ing].name.toLowerCase()}` : STEP_NAME[s.t])).join(' › ') || 'không'} · <b>Khi khách gọi:</b> ${r.finish.map((s) => ('label' in s && s.label ? s.label : STEP_NAME[s.t])).join(' › ')}</small>
            <small>Đã bán ${rs.made} phần · ngon nhất ${Math.round(rs.best * 100)} điểm</small></div></details>`;
        };
        body = `<p class="muted">Tay nghề cấp ${R.level(g)} · ${RECIPE_LIST.filter((r) => g.rec[r.id].known).length}/${RECIPE_LIST.length} món đã biết. Chạm một món để xem số lượng, dụng cụ và các bước. Nguyên liệu: Chợ Xóm Chiều (rẻ, tươi buổi sáng), MiniMart 24h (mở 24/7 suốt ngày đêm), tạp hoá Cô Ba (than, gas, đá).</p><div class="list">${RECIPE_LIST.filter((r) => g.rec[r.id].known).map(row).join('')}</div><h4>Chưa học</h4><div class="list">${RECIPE_LIST.filter((r) => !g.rec[r.id].known).map(row).join('')}</div>`;
      } else if (tab === 'led') {
        body = ledgerBody(g);
      } else if (tab === 'ach') {
        // Lượt 88 — bảng thành tích: cả chặng đường, không chỉ tổng kết hôm nay.
        const sm = ACH.summary(g), pc = (r: ACH.AchRow) => Math.round((r.prog / r.def.goal) * 100);
        body = `<p class="muted">Đã đạt <b>${sm.done}/${sm.total}</b> thành tích. Mỗi cái chỉ mở một lần; đạt rồi thì không mất khi tải lại hay chơi tiếp.</p>`
          + `<div class="list">${sm.rows.map((r) => `<div class="item"><div class="grow"><b>${r.def.name}</b><small>${r.def.desc}</small>`
            + `<div class="bar" style="margin:.25em 0 0"><b style="width:${r.done ? 100 : pc(r)}%"></b></div>`
            + `<small class="muted">${r.done ? 'đã đạt' : `${r.prog}${r.def.unit ? ' ' + r.def.unit : ''} / ${r.def.goal}${r.def.unit ? ' ' + r.def.unit : ''}`}</small>`
            + `</div><span class="tag ${r.done ? 'good' : ''}">${r.done ? 'đạt' : pc(r) + '%'}</span></div>`).join('')}</div>`;
      } else {
        body = `<h4>Nợ nần</h4>` + (g.debts.length ? `<div class="list">${g.debts.map((d) => `<div class="item"><div class="grow"><b>${LENDERS[d.lender].name}: ${money(d.owed)}</b><small>Vay ${money(d.principal)} ngày ${d.taken + 1} · lãi ${(LENDERS[d.lender].rate * 100).toFixed(1)}%/ngày</small></div><span class="tag ${g.day > d.due ? 'bad' : g.day === d.due ? 'warn' : ''}">${g.day > d.due ? 'QUÁ HẠN ' + (g.day - d.due) + ' ngày' : 'hạn: ngày ' + (d.due + 1)}</span><button class="btn small" data-a="callLender" data-k="${d.lender}">Gọi</button></div>`).join('')}</div>` : '<p class="muted">Không nợ ai đồng nào.</p>') +
          `<p class="muted">Còn nợ ai là số người đó nằm sẵn trong danh bạ điện thoại — bấm “Gọi” để nghe đúng số nợ, ngày hạn và xin khất ngay trên máy (mất 1.000₫ cước).</p><p class="muted">Tiết kiệm ngân hàng: ${money(g.bank)}. ${g.credit > g.day ? 'Bạn đang bị ngân hàng từ chối cho vay tới ngày ' + (g.credit + 1) + '.' : ''} Trả nợ tại chỗ người cho vay: Ngân hàng Sao Vàng (Phố Văn Phòng), Hùng Sẹo (sân trong Xóm Lao Động), Cô Ba (tạp hoá).</p>
          <h4>Khách quen</h4><div class="list">${REGULARS.map((r) => { const rel = R.hasMet(g, r.id) ? g.rel[r.id] : undefined; return `<div class="item${rel?.n ? '' : ' off'}"><div class="grow"><b>${rel?.n ? r.name : '???'}</b><small>${rel?.n ? r.note + ' Thường ghé lúc ' + hhmm(r.hour * 60) + '. Thích: ' + r.likes.map((c) => CAT_LABEL[c].toLowerCase()).join(', ') + '.' : 'Chưa quen ai ở giờ này.'}</small></div><span class="tag ${(rel?.v ?? 0) > 20 ? 'good' : ''}">${rel?.n ? 'thân ' + Math.round(rel.v) : '—'}</span></div>`; }).join('')}</div>`;
      }
      draw(`${ic('book')} Sổ tay`, [['rec', 'Công thức'], ['led', 'Sổ sách'], ['debt', 'Nợ & khách quen'], ['ach', 'Thành tích']], body);
    } else if (name === 'errand') {
      const slots: (0 | 1 | 2 | 3)[] = [0, 1, 2, 3];
      const workers = slots.map((sl) => ({ sl, who: R.errandWho(g, sl), run: g.errands.find((e) => e.slot === sl) })).filter((w) => w.who);
      if (!workers.length) {
        draw(`${ic('bag')} Giao đi chợ`, [], '<p class="muted">Chưa có ai để giao việc. Thuê người phụ quầy (từ xe đẩy), phụ bếp (nhà hàng bình dân) hoặc người trông coi chi nhánh (chuỗi cửa hàng) trước đã.</p>');
        return;
      }
      let sel = +(ui.modalArg?.slot ?? workers[0].sl) as 0 | 1 | 2 | 3;
      if (!workers.some((w) => w.sl === sel)) sel = workers[0].sl;
      const target = +(ui.modalArg?.dish ? 1 : 1);
      void target;
      const pickDish = (ui.modalArg?.dish ? String(ui.modalArg.dish) : '');
      const menu = R.menuOf(g);
      // Lượt 92: dùng đúng mức mua người chơi đặt (`buyFor` phần mỗi món) và thêm gas/than khi sắp hết.
      const plan: [string, number][] = pickDish && RECIPES[pickDish]
        ? R.errandPlanFor(g, RECIPES[pickDish], Math.max(2, R.buyFor(g)))
        : R.errandPlanDaily(g);
      const quote = R.errandQuote(g, plan);
      const names = new Map<string, string>();
      for (const l of quote.lines) names.set(l.shop, SHOPS[l.shop]?.name ?? l.shop);
      acts.erPick = (i) => { ui.reopenPanel('errand', { ...(ui.modalArg ?? {}), slot: workers[i].sl }); };
      acts.erDish = (_i, e) => { ui.reopenPanel('errand', { slot: sel, dish: e.dataset.k! }); };
      acts.erSend = () => {
        const e = R.startErrand(g, sel, quote.lines, quote.total);
        if (!e) { toast(g.cash < quote.total ? `Không đủ tiền — cần ${money(quote.total)}.` : 'Không giao được chuyến này.', 'warn', 'cash'); return; }
        sfx('coin');
        toast(`${e.who} xách giỏ đi chợ: ${e.lines.length} loại, ${money(e.total)}, về sau ${e.legs} phút.`, 'good', 'bag');
        ui.closePanel();
      };
      const rows = workers.map((w, i) => `<button class="btn small${w.sl === sel ? ' yellow' : ''}" data-a="erPick" data-i="${i}">${w.who!.name} <span class="muted">· ${w.who!.role}</span>${w.run ? ' — đang đi chợ' : ''}</button>`).join(' ');
      const lines = quote.lines.length
        ? `<div class="list">${quote.lines.map((l) => `<div class="item"><div class="grow"><b>${INGS[l.id].name} <span class="muted">× ${qty(l.n)} ${INGS[l.id].unit}</span></b><small>${names.get(l.shop) ?? ''} · ${freshLabel({ id: l.id, fresh: l.fresh } as Stack).text} · ${money(l.price)}/${INGS[l.id].unit}</small></div><b>${money(l.price * l.n)}</b></div>`).join('')}</div>`
        : '<p class="muted">Không còn gì phải mua: kho quầy đã đủ nguyên liệu cho các món này.</p>';
      // Lượt 89: nói trước đường đi có mưa / kẹt xe / cấm đường, và cho tự soạn danh sách mua.
      const delay = R.errandDelay(g);
      const pickables = R.errandPickable(g);
      const cQuote = R.errandQuote(g, erCustom);
      const weatherLine = delay.mul > 1
        ? `<p class="warn">Đường đi hôm nay: ${delay.why} — chuyến lâu hơn khoảng ${Math.round((delay.mul - 1) * 100)}%.</p>` : '';
      const customBlock = `<h4>Tự soạn danh sách</h4>
        <div style="display:flex;gap:.4em;flex-wrap:wrap">${pickables.map((id) => `<button class="btn small" data-a="erAdd" data-k="${id}">+ ${INGS[id].name}</button>`).join('') || '<span class="muted">Giờ này chợ không bán gì cho công thức đã biết.</span>'}</div>
        ${erCustom.length ? `<div class="list" style="margin-top:.4em">${erCustom.map(([id, n]) => `<div class="item"><div class="grow"><b>${INGS[id].name}</b><small>${n} ${INGS[id].unit}</small></div><button class="btn small" data-a="erSub" data-k="${id}">−</button></div>`).join('')}</div>
          <div class="kv sum"><span>Tự soạn (${cQuote.lines.length} loại)</span><b class="${g.cash < cQuote.total ? 'neg' : 'pos'}">${money(cQuote.total)}</b></div>` : ''}`;
      // Lượt 90 — nút bật “tự đi chợ”: hễ kho sắp hết mà có người rảnh là tự giao chuyến.
      const autoOn = R.autoErrandOn(g), autoCan = R.canAutoErrand(g);
      const autoBlock = `<div class="item"><div class="grow"><b>Tự đi chợ khi kho sắp hết</b><small>${autoOn
        ? `Đang bật: món đang bán còn nấu được ≤ 1 phần, hoặc bình gas/than sắp cạn, là người rảnh tự xách giỏ đi (một chuyến không quá ${money(R.AUTO_ERRAND_BUDGET)}, và chỉ khi ví còn gấp ba lần tiền chuyến). Mua theo mức ${R.buyFor(g)} phần ở dưới.`
        : autoCan ? 'Đang tắt. Bật lên thì khỏi phải mở bảng này mỗi lần kho cạn.' : 'Chưa có ai rảnh để đi chợ — thuê người phụ quầy hoặc bếp trước đã.'}</small></div><button class="btn small${autoOn ? ' green' : ''}${autoCan ? '' : ' off'}" data-a="autoErrand">${autoOn ? 'Đang bật — bấm để tắt' : 'Bật tự đi chợ'}</button></div>`;
      // Lượt 92 — “mỗi ngày mua bao nhiêu” + nhắc chuyện gas/than.
      const buy = R.buyFor(g);
      const fuel = R.fuelItem(g), fuelUnits = fuel ? R.fuelUnits(g) : 0, fuelL = fuel ? R.fuelLow(g) : false;
      const fuelShop = R.fuelShopNow(g);
      const buyBlock = `<h4>Mỗi ngày mua bao nhiêu</h4>
        <div class="item"><div class="grow"><b>Đủ cho <span class="pos">${buy}</span> phần mỗi món đang bán</b><small>Máy mua theo con số này khi tự đi chợ hoặc khi bấm “Mua đủ”. Món đắt bán chậm thì hạ xuống cho khỏi ế; quán đông thì nâng lên.</small></div>
          <div class="price"><button class="btn small" data-a="erBuyFor" data-d="-2">−</button><button class="btn small" data-a="erBuyFor" data-d="2">+</button></div></div>
        ${fuel ? `<div class="item"><div class="grow"><b>${fuel === 'gas' ? 'Bình gas' : 'Bao than'} trong kho: ${fuelUnits}</b><small>${fuelL
          ? (fuelShop ? `Sắp hết — chuyến tới sẽ mua thêm 3 ${fuel === 'gas' ? 'bình' : 'bao'} ở ${SHOPS[fuelShop.id]?.name ?? 'tạp hoá'}.` : 'Sắp hết mà giờ này tạp hoá đóng cửa — chờ mở cửa rồi giao chuyến.')
          : 'Còn đủ đốt. Hết là bếp tự tắt giữa bữa nên để ý chỗ này.'}</small></div>${fuelL
          ? (fuelShop ? `<button class="btn small yellow" data-a="erFuel">Giao mua 3 ${fuel === 'gas' ? 'bình gas' : 'bao than'}</button>` : '<span class="tag bad">sắp hết</span>')
          : '<span class="tag good">đủ</span>'}</div>` : ''}`;
      const body = `<p class="muted">Người làm tự đi các sạp ở cổng chợ lúc cửa hàng đang mở, trả tiền mặt của bạn, rồi mang hàng về chất lên kho quầy. Đi và về mất khoảng nửa giờ tuỳ quãng đường. Họ trả giá giùm bạn — về tới nơi có khi bớt được vài chục nghìn (bếp trưởng quen chợ nhất).</p>
        ${autoBlock}${buyBlock}${weatherLine}${customBlock}
        <h4>Giao cho ai</h4><div style="display:flex;gap:.4em;flex-wrap:wrap">${rows}</div>
        <h4>Mua gì</h4><div style="display:flex;gap:.4em;flex-wrap:wrap"><button class="btn small${pickDish ? '' : ' yellow'}" data-a="erDish" data-k="">Mua đủ ${buy} phần × 6 món đang bán</button>${menu.map((r) => `<button class="btn small${pickDish === r.id ? ' yellow' : ''}" data-a="erDish" data-k="${r.id}">${RECIPES[r.id].short}</button>`).join('')}</div>
        <h4>Tạm tính (${quote.lines.length} loại)</h4>${lines}
        ${quote.missing.length ? `<p class="warn">Giờ này không đâu bán: ${quote.missing.join(', ')}.</p>` : ''}
        <div class="kv sum"><span>Tổng tiền trả trước</span><b class="${g.cash < quote.total ? 'neg' : 'pos'}">${money(quote.total)}</b></div>
        ${(g.errands.length ? `<h4>Đang đi chợ</h4><div class="list">${g.errands.map((e) => `<div class="item"><div class="grow"><b>${e.who}</b><small>${e.back ? 'đang về' : 'đang ở chợ'} · còn ${Math.max(0, e.legs - e.t)} phút · ${e.lines.length} loại</small></div><button class="btn small" data-a="erCancel" data-n="${e.slot}">Huỷ</button></div>`).join('')}</div>` : '')}`;
      acts.erCancel = (i, e) => { const sl = +(e.dataset.n ?? 0) as 0 | 1 | 2 | 3; R.cancelErrand(g, sl); toast('Đã huỷ chuyến, hoàn 85% tiền.', 'info', 'cash'); };
      acts.autoErrand = () => {
        const on = !R.autoErrandOn(g);
        if (!R.setAutoErrand(g, on)) { toast('Chưa có ai rảnh để đi chợ — thuê người phụ quầy hoặc bếp trước đã.', 'warn', 'heart'); return; }
        sfx('ui');
        toast(on ? 'Đã bật tự đi chợ: kho sắp hết là người rảnh tự đi mua (có chặn ví).' : 'Đã tắt tự đi chợ — từ giờ bạn tự giao chuyến như trước.', 'info', 'bag');
      };
      // Lượt 89 — tự soạn danh sách: bấm “+ món” để thêm, “−” để bớt, rồi giao đúng danh sách đó.
      // Lượt 92 — đổi mức mua trong ngày (mỗi lần ±2 phần, kẹp 1–24).
      acts.erBuyFor = (_i, e) => { const v = R.setBuyFor(g, R.buyFor(g) + (+(e.dataset.d ?? 0))); sfx('ui'); toast(`Từ giờ mỗi ngày mua đủ ${v} phần mỗi món đang bán.`, 'info', 'bag'); };
      // Lượt 92 — chuyến chỉ mua gas/than, cho lúc bếp sắp tắt mà nguyên liệu vẫn còn.
      acts.erFuel = () => {
        const f = R.fuelItem(g);
        if (!f) { toast('Quán chưa có bếp ga hay bếp than nào để đốt.', 'warn', 'fire'); return; }
        if (!R.fuelShopNow(g)) { toast('Giờ này tạp hoá đóng cửa — đợi mở cửa rồi giao chuyến mua nhiên liệu.', 'warn', 'clock'); return; }
        const q = R.errandQuote(g, [[f, 3]]);
        const er = R.startErrand(g, sel, q.lines, q.total);
        if (!er) { toast(g.cash < q.total ? `Không đủ tiền — cần ${money(q.total)}.` : 'Không giao được chuyến này.', 'warn', 'cash'); return; }
        sfx('coin');
        toast(`${er.who} đi mua ${f === 'gas' ? 'gas' : 'than'}: ${money(er.total)}, về sau ${er.legs} phút.`, 'good', 'fire');
        ui.closePanel();
      };
      acts.erAdd = (_i, e) => { const id = e.dataset.k!; const c = erCustom.find((x) => x[0] === id); if (c) c[1] += 1; else erCustom.push([id, 1]); sfx('pick'); };
      acts.erSub = (_i, e) => { const id = e.dataset.k!; const i2 = erCustom.findIndex((x) => x[0] === id); if (i2 >= 0) { erCustom[i2][1] -= 1; if (erCustom[i2][1] <= 0) erCustom.splice(i2, 1); } sfx('ui'); };
      acts.erSendCustom = () => {
        const q = R.errandQuote(g, erCustom);
        if (!q.lines.length) { toast('Danh sách trống hoặc giờ này chợ không bán món đó.', 'warn', 'bag'); return; }
        const er = R.startErrand(g, sel, q.lines, q.total);
        if (!er) { toast(g.cash < q.total ? `Không đủ tiền — cần ${money(q.total)}.` : 'Không giao được chuyến này.', 'warn', 'cash'); return; }
        sfx('coin');
        toast(`${er.who} đi chợ theo danh sách bạn soạn: ${er.lines.length} loại, ${money(er.total)}, về sau ${er.legs} phút.`, 'good', 'bag');
        erCustom = [];
        ui.closePanel();
      };
      draw(`${ic('bag')} Giao đi chợ mua nguyên liệu`, [], body,
        `<button class="btn green${quote.lines.length ? '' : ' off'}" data-a="erSend">Giao ${workers.find((w) => w.sl === sel)?.who?.name ?? ''} đi chợ — ${money(quote.total)}</button>`
        + (cQuote.lines.length ? `<button class="btn${g.cash < cQuote.total ? ' off' : ''}" data-a="erSendCustom">Giao chuyến tự soạn — ${money(cQuote.total)}</button>` : '')
        + `<button class="btn" data-a="close">Thôi</button>`);
    } else if (name === 'report') {
      const reps = R.staffReports(g);
      const dishMenu = R.menuOf(g);
      if (!reps.length) {
        draw(`${ic('book')} Báo cáo của người làm`, [], '<p class="muted">Chưa có ai để báo cáo. Thuê người phụ quầy (từ xe đẩy), phụ bếp (nhà hàng bình dân) hoặc người trông coi chi nhánh (chuỗi cửa hàng) là họ tự canh kho và báo bạn.</p>');
        return;
      }
      acts.repErrand = (_i, e) => { ui.panel('errand', { slot: +(e.dataset.k ?? 0), dish: e.dataset.rid || '' }); };
      acts.repCheck = () => { bus.emit('ui', 'staffReportCheck'); render(); };
      const low = R.lowStockCount(g);
      const cards = reps.map((r) => {
        const dishes = r.dishes.length
          ? r.dishes.map((d) => `<div class="item"><div class="grow"><b>${RECIPES[d.rid].short} <span class="muted">· còn nấu được ${d.canMake} phần</span></b><small>${d.canMake === 0 ? 'hết đồ, món này không ra được' : 'đủ cho khoảng một phần nữa'}</small></div><button class="btn small" data-a="repErrand" data-k="${r.slot}" data-rid="${d.rid}">Giao đi chợ</button></div>`).join('')
          : '<p class="muted">Kho còn đủ cho mọi món đang bán.</p>';
        const ings = r.ings.length
          ? `<div class="list">${r.ings.map((x) => `<div class="kv"><span>${INGS[x.id].name}</span><b class="${x.left <= 0 ? 'neg' : 'warn'}">còn ${qty(x.left)} ${INGS[x.id].unit} · cần ${qty(x.need)}</b></div>`).join('')}</div>`
          : '';
        return `<div style="margin-bottom:.9em">
          <div class="item"><div class="grow"><b>${r.name} <span class="muted">· ${r.role}</span></b><small>${r.text}</small></div>${r.urgent ? '<span class="tag bad">gấp</span>' : r.dishes.length ? '<span class="tag warn">sắp hết</span>' : '<span class="tag good">đủ hàng</span>'}</div>
          ${dishes}${ings}
          ${r.cost ? `<button class="btn small green" data-a="repErrand" data-k="${r.slot}">Giao ${r.name} đi chợ — ${money(r.cost)}</button>` : ''}
        </div>`;
      }).join('');
      const body = `<p class="muted">Người làm tự canh kho và báo mỗi khi nguyên liệu cho món đang bán còn đủ nấu ≤ 1 phần. Bấm "Giao đi chợ" là họ đi mua đúng thứ còn thiếu.</p>
        ${low ? `<p class="warn">${low} món đang bán sắp hết nguyên liệu${R.stockShortages(g).length ? ` — thiếu ${R.stockShortages(g).slice(0, 4).map((x) => x.name.toLowerCase()).join(', ')}` : ''}.</p>` : ''}
        ${cards}
        <h4>Đặt bàn trước</h4>
        <div class="item"><div class="grow"><b>Bếp trưởng tự duyệt đặt bàn</b><small>${R.canAutoBook(g) ? 'Khách gọi đặt bàn là bếp nhận luôn (vẫn trừ uy tín nếu lỡ hẹn). Tắt thì bạn tự nhận/từ chối trong tab Nhân sự.' : 'Cần có bếp trưởng (nhà hàng bình dân) mới giao được quyền này.'}</small></div>${R.canAutoBook(g) ? `<button class="btn small${R.autoBookOn(g) ? ' green' : ''}" data-a="autoBook">${R.autoBookOn(g) ? 'Đang tự duyệt — bấm để tắt' : 'Bật tự duyệt'}</button>` : ''}</div>
        <h4>Thực đơn đang bán (${dishMenu.length} món)</h4>
        ${dishMenu.length ? `<div class="list">${dishMenu.map((r) => { const can = R.finishPossible(g, r); return `<div class="item"><div class="grow"><b>${r.name}</b><small>nấu được thêm ${can} phần</small></div>${can <= 1 ? '<span class="tag bad">sắp hết</span>' : can <= 3 ? '<span class="tag warn">ít</span>' : '<span class="tag good">ok</span>'}</div>`; }).join('')}</div>` : '<p class="muted">Chưa bật món nào trên thực đơn.</p>'}`;
      draw(`${ic('book')} Báo cáo & gợi ý của người làm`, [], body, `<button class="btn" data-a="repCheck">Kiểm tra lại kho</button><button class="btn" data-a="close">Đóng</button>`);
    } else if (name === 'branch') {
      if (!g.branches.length) { draw(`${ic('shop')} Chi nhánh`, [], '<p class="muted">Chưa mở chi nhánh nào. Cần bậc 7 (Chuỗi cửa hàng) rồi ghé tiệm Đồ Nghề Ba Tài.</p>'); return; }
      const cand = R.keeperCandidate(g);
      const chef = R.chefCandidate(g);
      // Lượt 88: một thẻ cho MỖI chi nhánh (bậc 7 mở được tới 3). Nút nào cũng mang `data-i` để
      // sửa đúng chi nhánh — trước đây chỉ có một cái nên nút không cần chỉ số.
      const cards = g.branches.map((b, i) => {
        const sp = SPOTS.find((x) => x.id === b.spot);
        const stock = b.ready.reduce((a, r) => a + r.n, 0);
        return `<div style="margin-bottom:1.4em;padding-bottom:1em;border-bottom:1px solid var(--line)">
          <h3 style="margin:.2em 0">Chi nhánh ${i + 1} · ${sp?.name ?? b.spot}</h3>
          <p class="muted">${sp ? sp.name : b.spot} · thuê ${money(b.rent)}/ngày · mở từ ngày ${b.since + 1}. ${b.keeper ? (b.open ? 'Người trông coi đang bán.' : 'Chi nhánh đang đóng cửa.') : 'Chưa có người trông coi.'}</p>
          <div class="grid2"><div>
          <div class="kv"><span>Doanh thu hôm nay</span><b class="pos">${money(b.led.revenue + b.led.tips)}</b></div>
          <div class="kv"><span>Đã bán</span><b>${b.led.sold} phần · ${b.led.customers} khách</b></div>
          <div class="kv"><span>Mất khách (hết món)</span><b class="${b.led.lost ? 'neg' : ''}">${b.led.lost}</b></div>
          <div class="kv"><span>Chi hôm nay</span><b class="neg">thuê ${money(b.led.fees)} · lương ${money(b.led.wage)} · bỏ món ế ${money(b.led.loss)}</b></div>
          <div class="kv"><span>Tổng cộng dồn</span><b>${money(b.tot.revenue + b.tot.tips)} · ${b.tot.sold} phần / ${b.tot.days} ngày</b></div>
          <h4>Người trông coi</h4>
          ${b.keeper ? `<div class="item"><div class="grow"><b>${b.keeper.name}</b><small>Tự bán món sẵn theo giá bạn đặt · lương ${money(b.keeper.wage)}/ngày</small></div><button class="btn small" data-a="fireKeeper" data-i="${i}">Cho nghỉ</button></div>`
            : `<div class="item"><div class="grow"><b>${cand.name}</b><small>${cand.ask.replace('{ac}', g.ac)}</small></div><button class="btn small green${g.cash < cand.wage ? ' off' : ''}" data-a="hireKeeper" data-i="${i}">Thuê — ${money(cand.wage)}/ngày</button></div>`}
          <h4>Đầu bếp chi nhánh</h4>
          ${b.chef ? `<div class="item"><div class="grow"><b>${b.chef.name}</b><small>Tự bê món nấu sẵn từ quầy chính sang, khay dưới ${R.CHEF_BATCH} phần thì tự nấu mẻ mới · lương ${money(b.chef.wage)}/ngày</small></div><button class="btn small" data-a="fireChef" data-i="${i}">Cho nghỉ</button></div>`
            : `<div class="item"><div class="grow"><b>${chef.name}</b><small>${chef.ask.replace('{ac}', g.ac)} · tự tiếp hàng cho khay dưới ${R.BRANCH_CHEF_FULL} phần</small></div><button class="btn small green${g.cash < chef.wage ? ' off' : ''}" data-a="hireChef" data-i="${i}">Thuê — ${money(chef.wage)}/ngày</button></div>`}
          <div style="display:flex;gap:.4em;flex-wrap:wrap;margin-top:.5em">
            <button class="btn small" data-a="toggleBranch" data-i="${i}">${b.open ? 'Tạm đóng chi nhánh' : 'Mở lại chi nhánh'}</button>
            <button class="btn small" data-a="closeBranch" data-i="${i}">Trả mặt bằng</button>
          </div></div><div>
          <h4>Khay ở chi nhánh (${stock}/${R.BRANCH_READY_CAP} phần · tối đa ${R.BRANCH_TRAY_CAP} món)</h4>
          ${b.ready.length ? `<div class="list">${b.ready.map((r) => `<div class="item"><div class="grow"><b>${RECIPES[r.rid].name}</b><small>${r.n} phần · ${Math.round(r.q * 100)} điểm · bán ${money(g.rec[r.rid].price)}</small></div><button class="btn small" data-a="fromBranch" data-i="${i}" data-k="${r.rid}" data-n="1">‹ 1 về quầy</button></div>`).join('')}</div>`
            : '<p class="muted">Khay trống. Chuyển món đã làm sẵn từ quầy chính sang bên dưới.</p>'}
          <h4>Món sẵn ở quầy chính chuyển được</h4>
          ${g.stall.ready.length ? `<div class="list">${g.stall.ready.map((r) => `<div class="item"><div class="grow"><b>${RECIPES[r.rid].name}</b><small>${r.n} phần sẵn · ${Math.round(r.q * 100)} điểm</small></div><button class="btn small green" data-a="toBranch" data-i="${i}" data-k="${r.rid}" data-n="${r.n}">Chuyển hết ›</button></div>`).join('')}</div>`
            : '<p class="muted">Chưa có món nào làm sẵn ở quầy chính. Làm trước rồi chuyển sang.</p>'}
          ${b.hist.length ? `<h4>Sổ những ngày qua</h4>${b.hist.slice().reverse().map((h) => `<div class="kv"><span>Ngày ${h.day + 1} · ${h.sold} phần${h.lost ? ' · mất ' + h.lost + ' khách' : ''}</span><b class="pos">${money(h.revenue + h.tips)}</b></div>`).join('')}` : ''}
          </div></div></div>`;
      }).join('');
      const more = g.branches.length < R.BRANCH_MAX
        ? `<p class="muted">Còn mở được ${R.BRANCH_MAX - g.branches.length} chi nhánh nữa (ghé tiệm Đồ Nghề Ba Tài).</p>` : '';
      draw(`${ic('shop')} Chi nhánh (${g.branches.length}/${R.BRANCH_MAX})`, [], cards + more);
    } else if (name === 'phone') {
      // Giao diện riêng cho từng mẫu máy — xem src/ui/phoneUI.ts
      const m = PH.phone(g);
      if (!m) {
        draw(`${ic('info')} Chưa có điện thoại`, [], `<p class="muted">Trong túi chưa có máy nào. Tiệm Đồ Nghề Ba Tài ở Phố Trung Tâm bán ba mẫu: cục gạch (180.000₫), nắp gập (520.000₫) và cảm ứng (1.450.000₫).</p>`);
        return;
      }
      acts.phonehome = () => { if (PUI.phoneView().app === 'home') ui.closePanel(); else PUI.phoneKey('home'); };
      acts.phoneup = () => PUI.phoneKey('up');
      acts.phonedown = () => PUI.phoneKey('down');
      acts.phoneok = () => PUI.phoneKey('ok');
      acts.phonepick = (i) => PUI.phoneKey('pick', i);
      acts.phoneopen = (_i, e) => PUI.phoneKey('open', e.dataset.k!);
      acts.phonerow = (i) => PUI.phoneRow(i);
      acts.phshop = (_i, e) => PUI.phoneToggleShop((e.dataset.k ?? 'branch') as R.ShopRowId);
      // nút trên lớp hoạt ảnh của màn hình máy: đổi kênh cho màn hình chạy tiếp / tắt hẳn
      acts.phoneactnext = () => { PUI.phoneActNext(); };
      acts.phoneactoff = () => { PUI.stopPhoneAct(); };
      const sh = PUI.phoneShell(g, m);
      draw(sh.title, [], sh.html, sh.foot);
    } else if (name === 'map') {
      const places = ctx.acts.places(); acts.go = (i) => { ctx.acts.way = places[i]; ui.closePanel(); toast(`Đã ghim: ${places[i].name}. Đi theo mũi tên và cột sáng vàng.`, 'info', 'pin'); }; acts.clear = () => { ctx.acts.way = null; };
      draw(`${ic('map')} Bản đồ khu phố`, [], `<div class="grid2"><canvas id="map" width="640" height="610"></canvas><div><p class="muted">Chạm một địa điểm để ghim đường đi.</p><div class="list">${places.map((p, i) => `<button class="btn small" style="justify-content:flex-start" data-a="go" data-i="${i}">${ic('pin')} ${p.name} <span class="muted">· ${Math.round(Math.hypot(p.x - ctx.player.x, p.z - ctx.player.z))} m</span></button>`).join('')}</div></div></div>`, ctx.acts.way ? `<button class="btn" data-a="clear">Bỏ ghim “${esc(ctx.acts.way.name)}”</button>` : '');
      drawMap(document.getElementById('map') as HTMLCanvasElement, places);
    } else if (name === 'changelog') {
      // Nhật ký phát triển: mở từ Cài đặt, đọc được ngay trong game.
      // Có mục mới thì đánh dấu "chưa đọc" tới lần mở đầu tiên, để người chơi biết bản này vừa thêm gì.
      const seenVer = g.flags.logSeen ?? 0;
      const newestVer = Number((CHANGELOG[0]?.v ?? '').replace(/\D/g, '')) || 0;
      const firstUnseen = seenVer !== newestVer;
      g.flags.logSeen = newestVer;
      if (firstUnseen) bus.emit('save', 'xem nhat ky');
      const tag = (e: (typeof CHANGELOG)[number], i: number) => {
        const isNew = firstUnseen && i === 0;
        return `<h4 style="margin-top:.9em">${e.v} · ${e.tag}${isNew ? ' <span class="tag good">mới</span>' : ''}</h4>` +
          `<div class="list">${e.items.map((t) => `<div class="item"><div class="grow"><b style="font-weight:600">${t}</b></div></div>`).join('')}</div>`;
      };
      draw(`${ic('book')} Nhật ký phát triển`, [], `<p class="muted">Những bản gần đây và việc đã làm trong từng bản. Bản mới nhất ở trên cùng.</p>` + CHANGELOG.map(tag).join(''));
    } else if (name === 'savecode') {
      // Bảng MÃ LƯU: một ô chữ to để dán mã từ máy khác, hoặc chép mã của máy này.
      const info = saveCodeText ? saveCodeInfo(saveCodeText) : null;
      draw(`${ic('bin')} Mã lưu — chuyển sang máy khác`, [], `
        <p class="muted" style="margin:.15em 0 .55em">Mã rất ngắn — ván mới chỉ vài chục ký tự, ván giữa game cỡ vài trăm; chỉ gửi phần khác mặc định nên không phải chép cả bản lưu. Bản lưu nằm trong trình duyệt của <b>từng máy</b>. Muốn chơi tiếp trên máy khác: bấm <b>Sao chép mã</b> ở đây, gửi mã sang máy kia, rồi mở game ở máy kia → <b>Cài đặt → Xuất / nhập mã lưu</b>, dán mã vào ô này và bấm <b>Nạp mã</b>.</p>
        <textarea id="sc-text" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Dán mã GHDP1… vào đây rồi bấm Nạp mã" style="width:100%;height:7.5em;box-sizing:border-box;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.78em;line-height:1.35;border:2px solid var(--line);border-radius:.5em;padding:.4em;background:#fffdf5;word-break:break-all"></textarea>
        <div style="display:flex;gap:.4em;flex-wrap:wrap;margin-top:.5em">
          <button class="btn green" data-a="scCopy">Sao chép mã</button>
          <button class="btn yellow" data-a="scPaste">Nạp mã</button>
          <button class="btn" data-a="scRegen">Tạo lại mã</button>
        </div>
        <p class="muted" style="margin:.55em 0 0">${saveCodeMsg || (info ? `Mã hiện tại: ${info.chars} ký tự${info.zipped ? ' (đã nén)' : ''} · Ngày ${g.day + 1}, ${Math.floor(g.min / 60)} giờ.` : '')}</p>`,
        `<button class="btn" data-a="scBack">Về Cài đặt</button>`);
      const box = M.querySelector('#sc-text') as HTMLTextAreaElement | null;
      if (box && saveCodeText && box.value !== saveCodeText) box.value = saveCodeText;
      if (!saveCodeText && !saveCodeMsg) makeSaveCode(ui);
      return;
    } else if (name === 'settings') {
      if (devPinErr) {
        // Bàn phím số của menu ẩn: đủ 10 số + nút XOÁ một số + nút C xoá sạch. Gõ số nào cũng được — chỉ khi
        // đủ 6 số mới so, đúng thì mở, sai thì xoá sạch (lượt 64: bàn phím cũ so từng số nên gõ số khác 7 là mất ngay).
        const dots = Array.from({ length: DEV_PIN_LEN }, (_, i) => `<span style="display:inline-block;width:1.15em;height:1.15em;border-radius:50%;margin:0 .18em;background:${i < devPin.length ? 'var(--ink,#3b2a1e)' : 'transparent'};border:2px solid var(--ink,#3b2a1e)"></span>`).join('');
        // Nhãn nút dùng CHỮ (“Xoá”, “C”), không dùng ký tự hình bàn phím xoá — phông của game không có ký tự đó.
        const key = (k: string, label = k, tone = '', tip = '') => `<button class="btn small${tone}" data-pin="${k}" data-tip="${tip || (label === 'Xoá' ? 'Xoá một số' : label === 'C' ? 'Xoá hết' : 'Số ' + label)}" style="width:4.1em;min-height:2.3em;justify-content:center;font-size:1em">${label}</button>`;
        const pad = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => key(k)).join('') + key('del', 'Xoá', ' yellow') + key('0') + key('clear', 'C', ' red');
        draw(`${ic('bolt')} Mã PIN`, [], `<p class="muted" style="margin:.10em 0 .3em">Bảng dành cho người làm game. Nhập mã ${DEV_PIN_LEN} số — “Xoá” bỏ một số, “C” xoá hết.</p>
          <div style="text-align:center;margin:.25em 0 .5em">${dots}</div>
          <div style="display:grid;grid-template-columns:repeat(3,auto);gap:.3em;justify-content:center">${pad}</div>
          <p class="muted" style="text-align:center;margin:.45em 0 0">${devPinErr === 'v' ? '&nbsp;' : devPinErr}</p>`,
          `<button class="btn" data-a="devPinHelp">Xem mã</button><button class="btn" data-a="devPinBack">Quay lại Cài đặt</button>`);
        return;
      }
      if (devOpen) {
        const sections = getDevSections();
        acts.devBack = () => { devOpen = false; };
        acts.devLock = () => { devOpen = false; devTaps = 0; devPin = ''; devPinErr = ''; devWrong = 0; devLockT = 0; DEV_UNLOCKED = false; toast(`Đã ẩn lại menu — lần sau phải bấm ${DEV_TAPS} lần và nhập lại mã.`, 'info'); };
        acts.devRun = (_i, el) => {
          const id = el.dataset.k;
          for (const sec of sections) {
            const act = sec.items.find((x) => x.id === id);
            if (act) {
              if (act.closePanel !== false) ui.closePanel();
              act.run();
              return;
            }
          }
        };
        // “Chạy” một mục là bảng đóng lại; menu nhớ mã trong phiên nên mở lại Cài đặt là thấy danh sách ngay.
        // Lượt 69: nhóm ĐẦU là “Vừa thay đổi” — bấm là tới đúng chỗ và mở sẵn bảng tương tác; nhóm sau mới là đi nhanh.
        const moi = sections.find((x) => x.title.startsWith('Vừa thay đổi'));
        const di = sections.find((x) => x.title.startsWith('Địa điểm'));
        const body = `<p class="muted"><b>Bản mới nhất:</b> ${DEV_BUILD_TAG}.</p>`
          + `<p class="muted">${moi ? `Nhóm đầu là những gì <b>vừa đổi ở bản này</b> (${moi.items.length} mục): bấm là đứng đúng chỗ và mở sẵn bảng tương tác y như tự bấm. ` : ''}`
          + `Còn ${di?.items.length ?? 0} chỗ dịch chuyển nhanh; đồng hồ trong game không đổi ở cả hai nhóm.</p>` +
          sections.map((sec) => `<h4>${sec.title}</h4><div class="list">${sec.items.map((it) => `<div class="item"><div class="grow"><b>${it.label}</b><small>${it.sub}</small></div><button class="btn small${it.tone ? ' ' + it.tone : ''}" data-a="devRun" data-k="${it.id}">Chạy</button></div>`).join('')}</div>`).join('');
        draw(`${ic('bolt')} Menu ẩn — Dịch chuyển nhanh`, [], body, `<button class="btn" data-a="devBack">Quay lại Cài đặt</button><button class="btn" data-a="devLock">Ẩn & khoá lại (${DEV_TAPS} lần + mã PIN)</button>`);
        return;
      }
      const st = ctx.set;
      // Lượt 80 (sửa 11): người chơi hỏi “có chức năng lưu game chưa sao hong thấy” ⇒ in rõ mốc lưu.
      const meta = ctx.saveMeta?.() ?? null;
      const saveInfo = meta
        ? `Đã lưu ${new Date(meta.at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} · Ngày ${meta.day + 1}, ${meta.hour} giờ trong game`
        : 'Chưa lưu lần nào trong phiên này — bấm “Lưu ngay”, hoặc chờ vài giây để game tự lưu';
      // Chưa đọc bản mới nhất thì nút có nhãn "mới" — chỉ để người chơi biết vừa có gì đổi.
      const newestVer = Number(((CHANGELOG[0]?.v ?? '').replace(/\D/g, '')) || 0);
      const unreadLog = (g.flags.logSeen ?? 0) !== newestVer;
      acts.q = (i) => { st.quality = i; st.auto = false; ctx.applyQuality(); saveSettings(); };
      acts.cam3 = () => { ctx.ui.switchView(); ctx.ui.reopenPanel('settings'); }; acts.fps = () => { st.fps = !st.fps; saveSettings(); }; acts.auto = () => { st.auto = !st.auto; saveSettings(); };
      acts.log = () => ui.panel('changelog');
      acts.offline = () => { void downloadForOffline().then((m) => { toast(m, 'good', 'download'); ui.reopenPanel('settings'); }); };
      // Máy tính: bật/tắt bốn nút cảm ứng (mặc định ẩn trên PC, hiện trên điện thoại).
      acts.touch = () => { st.touchBtns = !st.touchBtns; saveSettings(); ui.applyTouchBtns(); ui.reopenPanel('settings'); };
      // Khoá con trỏ: rê chuột là xoay góc nhìn, không phải giữ nút trái. Xin khoá ngay trong cú bấm cho hợp lệ.
      acts.lock = () => {
        st.mouseLock = !st.mouseLock; saveSettings();
        if (st.mouseLock) { const c = document.getElementById('gl'); void (c as any)?.requestPointerLock?.(); }
        else if (document.pointerLockElement) void document.exitPointerLock?.();
        ui.reopenPanel('settings');
      };
      // Xoá bản lưu: bấm lần đầu chỉ hỏi lại, lần hai mới xoá thật.
      acts.resetSave = () => {
        if (!resetArmed) { resetArmed = true; ui.reopenPanel('settings'); toast('Bấm lần nữa để xoá hẳn bản lưu trên máy này.', 'warn', 'bin'); setTimeout(() => { resetArmed = false; if (ui.modalName === 'settings') ui.reopenPanel('settings'); }, 5000); return; }
        resetArmed = false; ctx.resetSave();
      };
      acts.fs = () => { void toggleFullscreen(); }; acts.layout = () => ui.editLayout(); acts.save = () => { ctx.save('thu cong'); toast('Đã lưu game.', 'good'); }; acts.menu = () => { ctx.save('ve menu'); ui.closePanel(); ctx.toMenu(); };
      draw(`${ic('gear')} Cài đặt`, [], `<h4>Đồ hoạ</h4><div style="display:flex;gap:.4em;flex-wrap:wrap">${QUALITY.map((q, i) => `<button class="btn${st.quality === i ? ' yellow' : ''}" data-a="q" data-i="${i}">${q.name}</button>`).join('')}<button class="btn${st.auto ? ' green' : ''}" data-a="auto">Tự hạ khi giật: ${st.auto ? 'bật' : 'tắt'}</button><button class="btn${st.fps ? ' green' : ''}" data-a="fps">Hiện FPS: ${st.fps ? 'bật' : 'tắt'}</button>${canFullscreen() ? '<button class="btn" data-a="fs">Toàn màn hình</button>' : ''}</div>
        <h4>Cách điều khiển</h4><div style="display:flex;gap:.6em;align-items:center;flex-wrap:wrap"><button class="btn ${st.touchBtns ? 'green' : ''}" data-a="touch">Nút cảm ứng trên màn hình: ${st.touchBtns ? 'hiện' : 'ẩn'}</button><button class="btn ${st.mouseLock ? 'green' : ''}" data-a="lock">Khoá con trỏ chuột: ${st.mouseLock ? 'bật' : 'tắt'}</button></div>
        <p class="muted">Máy tính: W A S D đi, Shift chạy, phím Q / Z xoay trái phải, giữ chuột trái kéo để nhìn (hoặc bật khoá con trỏ thì chỉ cần rê chuột), E tương tác, F đấm, Space nhảy. Điện thoại: xem mục "Cách chơi" bên dưới.</p>
        <h4>Góc nhìn</h4><div style="display:flex;gap:.6em;align-items:center;flex-wrap:wrap"><button class="btn ${st.cam3 ? 'green' : ''}" data-a="cam3">${st.cam3 ? 'Đang ở góc nhìn thứ ba' : 'Đang ở góc nhìn thứ nhất'} — bấm để đổi</button><span class="muted">Góc nhìn thứ ba cho thấy quần áo, kiểu tóc bạn mua. Phím tắt: V.</span></div>
        <h4>Nút bấm và cỡ chữ</h4><div style="display:flex;gap:.6em;align-items:center;flex-wrap:wrap"><button class="btn yellow" data-a="layout">Sắp xếp vị trí, độ lớn các nút</button><span class="muted">Kéo từng nút tới chỗ vừa tay, phóng to hay thu nhỏ tuỳ ý.</span></div>
        <h4>Cỡ chữ, nút và thanh trạng thái <span class="muted" id="uiscale-v">${Math.round(st.ui.scale * 100)}%</span></h4>
        <div class="uiscale"><span class="muted">Nhỏ</span><input type="range" min="${UI_SCALE[0] * 100}" max="${UI_SCALE[1] * 100}" step="5" value="${Math.round(st.ui.scale * 100)}" data-r="uiscale"><span class="muted">To</span></div>
        <div class="uiprev" id="uiprev"><span class="chip">${ic('dish')} Độ no</span><span class="stat" style="color:#fff7e4"><span style="display:flex;align-items:center;gap:.25em">${ic('smile')}<i style="display:block;width:3.3em;height:.5em;background:rgba(255,255,255,.22);border-radius:.3em;overflow:hidden"><b style="display:block;height:100%;width:70%;background:var(--green)"></b></i></span></span><button class="ib" style="pointer-events:none">${ic('bag')}</button></div>
        <h4>Âm thanh hiệu ứng</h4><input type="range" min="0" max="100" value="${Math.round(st.sfx * 100)}" data-r="sfx"><h4>Nhạc nền</h4><input type="range" min="0" max="100" value="${Math.round(st.music * 100)}" data-r="music"><h4>Độ nhạy xoay góc nhìn</h4><input type="range" min="30" max="250" value="${Math.round(st.sens * 100)}" data-r="sens">
        <h4>Chơi offline</h4><div style="display:flex;gap:.6em;align-items:center;flex-wrap:wrap">${canOffline() ? `<button class="btn ${offlineState() === 'san sang' ? 'green' : 'yellow'}" data-a="offline">Lưu để chơi offline</button><span class="muted">${offlineState() === 'san sang' ? 'Đã lưu' : 'Đang lưu'}${offlineBytes() ? ` · ${(offlineBytes() / 1048576).toFixed(1)} MB` : ''} — mất mạng vẫn mở được</span>` : '<span class="muted">Trình duyệt này không hỗ trợ lưu offline</span>'}</div>
        <h4>Nhật ký phát triển</h4><div style="display:flex;gap:.6em;align-items:center;flex-wrap:wrap"><button class="btn yellow" data-a="log">Xem các bản gần đây${unreadLog ? ' <span class="tag good">mới</span>' : ''}</button><span class="muted">${CHANGELOG[0]?.v ?? ''} · ${CHANGELOG[0]?.tag ?? ''}</span></div>
        <h4>Bản lưu trên máy này <span class="muted" id="saveinfo-v">${saveInfo}</span></h4><div style="display:flex;gap:.6em;align-items:center;flex-wrap:wrap"><button class="btn green" data-a="save">Lưu ngay</button><button class="btn yellow" data-a="scOpen">Xuất / nhập mã lưu (chuyển máy)</button><button class="btn ${resetArmed ? 'red' : ''}" data-a="resetSave">${resetArmed ? 'Bấm lần nữa để XOÁ bản lưu' : 'Xoá bản lưu, chơi lại từ đầu'}</button><span class="muted">Game TỰ LƯU sau mỗi việc quan trọng (chậm nhất 45 giây một lần) và lưu ngay khi bạn đóng tab. Muốn chắc thì bấm “Lưu ngay”. Bản lưu nằm trong trình duyệt này; xoá xong không lấy lại được.</span></div>
        <h4>Cách chơi</h4><p class="muted">Điện thoại: ngón trái kéo để đi, ngón phải vuốt để nhìn, chạm vào người hoặc đồ vật (hay nút tròn vàng) để tương tác. Máy tính: W A S D đi, giữ Shift chạy, phím Q và Z xoay trái/phải, kéo chuột để nhìn, E tương tác, R tương tác phụ, F đấm, Space nhảy, Tab túi đồ, B sổ tay, M bản đồ, P điện thoại, V đổi góc nhìn, Esc mở Cài đặt — bấm lại đúng phím đó để đóng bảng. Game tự lưu sau mỗi việc quan trọng.</p>`,
        `<button class="btn green" data-a="save">Lưu ngay</button><button class="btn" data-a="menu">Về màn hình chính</button>`);
      // Lượt 80 (sửa 10): bấm 8 lần vào TIÊU ĐỀ "Cài đặt" — gắn `id` cả vùng tiêu đề (không chỉ chữ) cho
      // dễ bấm trên điện thoại, và `touch-action: manipulation` để bấm nhanh 8 lần không bị trình duyệt
      // hiểu thành chạm-đúp-phóng-to rồi nuốt mất mấy cú bấm (người chơi báo “không vào được”).
      const devTitle = M.querySelector('.panel header h2') as HTMLElement | null;
      if (devTitle) {
        devTitle.id = 'dev-unlock';
        devTitle.style.cursor = 'pointer'; devTitle.style.userSelect = 'none';
        devTitle.style.touchAction = 'manipulation'; devTitle.style.padding = '.1em .35em';
      }
      M.querySelectorAll('input[type=range]').forEach((inp) => ((inp as HTMLInputElement).oninput = () => { const k = (inp as HTMLElement).dataset.r as 'sfx' | 'music' | 'sens' | 'uiscale', v = +(inp as HTMLInputElement).value / 100; if (k === 'uiscale') { st.ui.scale = v; ui.layout(); const lab = M.querySelector('#uiscale-v'); if (lab) lab.textContent = Math.round(v * 100) + '%'; } else st[k] = v; ctx.sound.setVol(st.sfx, st.music); saveSettings(); }));
    } else if (name === 'summary') {
      const L = g.hist[g.hist.length - 1]; if (!L) { ui.closePanel(); return; }
      const pf = profitOf(L), kv = (k: string, v: number, neg = false) => (v ? `<div class="kv"><span>${k}</span><b class="${neg ? 'neg' : 'pos'}">${neg ? '−' : '+'}${money(v)}</b></div>` : '');
      const due = g.debts.map((d) => `${LENDERS[d.lender].name}: ${money(d.owed)} (${g.day > d.due ? 'QUÁ HẠN' : 'hạn ngày ' + (d.due + 1)})`).join(' · ');
      draw(`${ic('book')} Tổng kết ngày ${L.day + 1}`, [], `<div class="grid2"><div>${kv('Doanh thu bán hàng', L.revenue)}${kv('Tiền boa', L.tips)}${kv('Thu nhập khác', L.side)}${kv('Giá vốn hàng bán', L.cogs, true)}${kv('Phí, phạt', L.fees, true)}${kv('Tiền nhà', L.rent, true)}${kv('Dụng cụ', L.gear, true)}${kv('Hao hụt', L.loss, true)}${kv('Lãi vay', L.interest, true)}${kv('Ăn uống', L.food, true)}${kv('Chi khác', L.other, true)}<div class="kv sum"><span>${pf >= 0 ? 'Lãi' : 'Lỗ'}</span><b class="${pf < 0 ? 'neg' : 'pos'}">${money(pf)}</b></div></div>
        <div><p>Bán ${L.sold} phần cho ${L.customers} khách, để mất ${L.lost} khách.${L.rated ? ` Điểm trung bình ${(L.stars / L.rated).toFixed(1).replace('.', ',')} ${ic('starf')}.` : ''}</p><p>Uy tín: <b>${Math.round(g.rep)}</b> · Tay nghề cấp <b>${R.level(g)}</b> · Tiền mặt <b>${money(g.cash)}</b></p>${due ? `<p class="neg">Nợ: ${due}</p>` : ''}<p class="muted">Thời tiết sáng nay: ${WEATHER[g.weather.now].name.toLowerCase()}. ${WEATHER[g.weather.now].say}</p></div></div>`, `<button class="btn green" data-a="close">Sang ngày mới</button>`);
    } else if (name === 'feedback') {
      // ── GÓP Ý & BÁO LỖI (lượt 70) ────────────────────────────────────────────────────────
      // Người chơi dặn: “thêm 1 nút góp ý/báo lỗi và 1 chỗ lưu các góp ý”. Đây là chỗ lưu đó:
      // gõ trong ô, chọn loại, bấm Gửi — góp ý nằm lại trên máy, đọc lại/sửa/xoá được, và có nút
      // “Sao chép hết” để dán gửi cho người làm game. Tự đính kèm ngày/giờ/toạ độ/khu/bản dựng để
      // người làm game dựng lại được lỗi mà không phải hỏi lại.
      const list = loadFeedback();
      let kind: FbKind = (ui.modalArg as FbKind) ?? 'loi';
      // Giữ chữ đang gõ khi bảng vẽ lại (đổi loại góp ý, sửa một mục…): đọc thẳng từ ô nhập.
      const draftEl = document.getElementById('fbdraft') as HTMLTextAreaElement | null;
      const draft = draftEl ? draftEl.value : '';
      acts.fbKind = (i) => { const d = (document.getElementById('fbdraft') as HTMLTextAreaElement | null)?.value ?? ''; ui.modalArg = FB_KINDS[i].id; ui.reopenPanel('feedback'); setTimeout(() => { const e = document.getElementById('fbdraft') as HTMLTextAreaElement | null; if (e) { e.value = d; e.focus(); e.setSelectionRange(d.length, d.length); } }, 30); };
      acts.fbSend = () => {
        const t = (document.getElementById('fbdraft') as HTMLTextAreaElement | null)?.value ?? '';
        const bad = checkText(t);
        if (bad) { toast(bad, 'warn', 'pen'); return; }
        const d = districtAt(ctx.player.x, ctx.player.z);
        const f = addFeedback(loadFeedback(), kind, t, { day: g.day + 1, min: Math.floor(g.min), x: ctx.player.x, z: ctx.player.z, district: DISTRICT[d]?.name ?? d });
        sfx('good');
        toast(f ? `Đã lưu góp ý ${f.id}. Người làm game đọc được ở bảng này — nhớ bấm “Sao chép hết” khi gửi nhé.` : 'Chưa lưu được góp ý.', f ? 'good' : 'warn', 'note', true);
        ui.modalArg = kind; ui.reopenPanel('feedback');
      };
      acts.fbCopy = () => {
        const txt = exportFeedback(loadFeedback());
        if (!txt) { toast('Chưa có góp ý nào để sao chép.', 'info'); return; }
        const done = () => toast(`Đã sao chép ${loadFeedback().length} góp ý — dán vào tin nhắn cho người làm game nhé.`, 'good', 'note', true);
        // `navigator.clipboard` cần https (GitHub Pages có) — không có thì lùi về cách chọn chữ trong ô.
        navigator.clipboard?.writeText(txt).then(done).catch(() => {
          const ta = document.getElementById('fbexport') as HTMLTextAreaElement | null;
          if (ta) { ta.classList.remove('hide'); ta.focus(); ta.select(); try { document.execCommand('copy'); done(); } catch { toast('Chọn hết chữ trong ô rồi bấm Ctrl/Cmd + C.', 'info'); } }
        });
      };
      acts.fbEdit = (i) => {
        const f = list[i]; if (!f) return;
        const next = prompt('Sửa góp ý ' + f.id + ':', f.text);
        if (next === null) return;
        if (checkText(next)) { toast(checkText(next)!, 'warn'); return; }
        ui.modalArg = kind; editFeedback(list, f.id, next); sfx('fix'); ui.reopenPanel('feedback');
      };
      acts.fbDel = (i) => { const f = list[i]; if (!f) return; ui.modalArg = kind; removeFeedback(list, f.id); sfx('nope'); ui.reopenPanel('feedback'); };
      acts.fbClear = () => { ui.modalArg = kind; clearFeedback(); ui.reopenPanel('feedback'); toast('Đã xoá hết góp ý trên máy này.', 'info'); };
      // Bảng vẽ lại sau MỖI thao tác, nên trạng thái “đang mở khối chữ” phải nhớ ngoài closure (biến tệp).
      acts.fbShow = () => { fbExportOpen = !fbExportOpen; ui.modalArg = kind; ui.reopenPanel('feedback'); };
      const kinds = FB_KINDS.map((k, i) => `<button class="btn small${k.id === kind ? ' green' : ''}" data-a="fbKind" data-i="${i}">${k.name}</button>`).join(' ');
      const rows = list.map((f, i) => {
        const k = FB_KINDS.find((x) => x.id === f.kind)?.name ?? 'Khác';
        const d = new Date(f.at);
        const when = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        return `<div class="item"><div class="grow"><b>${f.id} · ${k}${f.edited ? ' <span class="tag">đã sửa</span>' : ''}</b>`
          + `<small>${when} · ngày ${f.ctx.day}, ${Math.floor(f.ctx.min / 60)}h · ${f.ctx.district}</small>`
          + `<div style="margin-top:.25em;white-space:pre-wrap">${esc(f.text)}</div></div>`
          + `<button class="btn small" data-a="fbEdit" data-i="${i}">Sửa</button><button class="btn small red" data-a="fbDel" data-i="${i}">Xoá</button></div>`;
      }).join('');
      const hint = FB_KINDS.find((x) => x.id === kind)?.hint ?? '';
      draw(`${ic('note')} Góp ý & báo lỗi`, [], `<p class="muted">Góp ý được lưu <b>trên máy này</b> (game chạy tĩnh, không có máy chủ). Gõ xong bấm <b>Gửi</b>; khi nào rảnh thì bấm <b>Sao chép hết</b> rồi dán vào tin nhắn cho người làm game. Tự đính kèm ngày giờ, chỗ đang đứng và bản dựng để dựng lại lỗi cho nhanh.</p>`
        + `<div class="row" style="flex-wrap:wrap;gap:.3em">${kinds}</div><p class="muted">${esc(hint)}</p>`
        + `<textarea id="fbdraft" maxlength="${FB_TEXT_MAX}" rows="4" placeholder="Viết gì cũng được — lỗi gì, ở đâu, lúc nào…" style="width:100%;font:inherit;padding:.5em;border-radius:.5em">${esc(draft)}</textarea>`
        + `<div class="row" style="margin-top:.4em;gap:.4em;flex-wrap:wrap"><button class="btn green" data-a="fbSend">${ic('check')} Gửi góp ý</button><button class="btn" data-a="fbCopy">${ic('download')} Sao chép hết</button><button class="btn" data-a="fbShow">Xem khối chữ</button>${list.length ? `<button class="btn red" data-a="fbClear">Xoá hết (${list.length})</button>` : ''}</div>`
        + (fbExportOpen ? `<textarea id="fbexport" rows="6" style="width:100%;margin-top:.5em;font:inherit;padding:.5em;border-radius:.5em" readonly>${esc(exportFeedback(list))}</textarea>` : '')
        + `<h4>Đã gửi (${list.length}/${FB_MAX})</h4>` + (list.length ? `<div class="list">${rows}</div>` : '<p class="muted">Chưa có góp ý nào. Góp ý đầu tiên của bạn sẽ nằm ở đây.</p>'), '');
    } else if (name === 'bankrupt') {
      acts.again = () => { R.goBankrupt(g); ctx.stall.reset(); const a = ctx.world.anchors.bed_gamcau; ctx.player.place(a.x, a.z - 1.2, Math.PI); ui.closePanel(); toast('Trắng tay. Nhưng bạn vẫn còn đôi bàn tay và những công thức đã học.', 'info', 'heart', true); };
      draw(`${ic('skull')} Phá sản`, [], `<p style="font-family:'Patrick Hand';font-size:1.25em">Nợ chồng nợ, quầy hàng bị siết, tiền nhà không còn. Chủ nợ lấy sạch những gì bạn có rồi mới chịu buông tha.</p><p>Bạn trở lại gầm cầu với vài đồng lẻ. Uy tín sụt giảm, ngân hàng từ chối cho vay một thời gian — nhưng các công thức đã học và tay nghề thì không ai lấy được.</p>`, `<button class="btn red" data-a="again">Làm lại từ đầu ở gầm cầu</button>`);
      (M.querySelector('.x') as HTMLElement).style.display = 'none';
    }
  }
  tab = name === ui.modalName && tab ? tab : tab; build();
  void bus; void TIERS; void junkWeight; void round1k; void hourOf;
}

function drawMap(c: HTMLCanvasElement | null, places: { x: number; z: number; name: string }[]) {
  if (!c) return; const g = c.getContext('2d')!, W = c.width, H = c.height, x0 = MAP.x0 - 4, z0 = MAP.z0 - 4, sx = W / (MAP.x1 - MAP.x0 + 8), sz = H / (MAP.z1 - MAP.z0 + 8), X = (x: number) => (x - x0) * sx, Z = (z: number) => (z - z0) * sz;
  g.fillStyle = '#cfc6b2'; g.fillRect(0, 0, W, H); g.fillStyle = '#8fb6c9'; g.fillRect(0, Z(108), W, H); g.fillStyle = '#9a968c'; g.fillRect(0, Z(95), W, Z(108) - Z(95));
  g.fillStyle = '#6b6f78'; for (const k of CORR) { g.fillRect(X(k - 3.5), 0, 7 * sx, Z(92)); g.fillRect(0, Z(k - 3.5), W, 7 * sz); }
  const cols: Record<string, string> = { vanphong: '#b8c6d2', nhagiau: '#efe6d6', congvien: '#8fc77a', cho: '#f2d98c', trungtam: '#f4c7b8', dancu: '#d9e6a8', laodong: '#d6c1a8', nhanghi: '#e8b59a', khobai: '#a8b0a8' };
  const names = [['vanphong', 'nhagiau', 'congvien'], ['cho', 'trungtam', 'dancu'], ['laodong', 'nhanghi', 'khobai']];
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let bz = 0; bz < 3; bz++) for (let bx = 0; bx < 3; bx++) { const d = names[bz][bx]; g.fillStyle = cols[d]; g.fillRect(X(BX[bx][0]), Z(BX[bz][0]), 46 * sx, 46 * sz); g.strokeStyle = '#7a6252'; g.lineWidth = 1.5; g.strokeRect(X(BX[bx][0]), Z(BX[bz][0]), 46 * sx, 46 * sz);
    g.fillStyle = 'rgba(59,42,30,.55)'; g.font = '700 15px "Baloo 2", sans-serif'; g.fillText(DISTRICT[d as keyof typeof DISTRICT].name, X((BX[bx][0] + BX[bx][1]) / 2), Z((BX[bz][0] + BX[bz][1]) / 2)); }
  g.fillStyle = 'rgba(59,42,30,.6)'; g.fillText('Gầm Cầu Vượt', W / 2, Z(101.5));
  for (const l of LOTS) if (l.id && l.kind !== 'spot') { const [x, z] = lotPoint(l, l.w / 2, l.d / 2); g.fillStyle = '#7a4a32'; g.fillRect(X(x) - 5, Z(z) - 5, 10, 10); }
  for (const sp of SPOTS) { g.strokeStyle = '#d9463c'; g.lineWidth = 3; g.beginPath(); g.arc(X(sp.x), Z(sp.z), 8, 0, 7); g.stroke(); g.fillStyle = '#ffd24d'; g.fill(); }
  g.font = '600 12px "Baloo 2", sans-serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,247,228,.9)';
  for (const p of places) { g.fillStyle = '#3b2a1e'; g.beginPath(); g.arc(X(p.x), Z(p.z), 3.5, 0, 7); g.fill(); const t = p.name.replace(/ \(.*\)/, ''); g.strokeText(t, X(p.x), Z(p.z) - 11); g.fillText(t, X(p.x), Z(p.z) - 11); }
  const s = ctx.g.stall; if (s.where === 'placed' || s.where === 'home') { g.fillStyle = '#d9463c'; g.beginPath(); g.moveTo(X(s.x), Z(s.z) - 12); g.lineTo(X(s.x) + 9, Z(s.z) + 6); g.lineTo(X(s.x) - 9, Z(s.z) + 6); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
  const w = ctx.acts.way; if (w) { g.strokeStyle = '#f5c531'; g.lineWidth = 4; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(X(ctx.player.x), Z(ctx.player.z)); g.lineTo(X(w.x), Z(w.z)); g.stroke(); g.setLineDash([]); }
  const p = ctx.player; g.save(); g.translate(X(p.x), Z(p.z)); g.rotate(-p.yaw + Math.PI); g.fillStyle = '#2f8fd5'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.fill(); g.stroke(); g.restore();
}
