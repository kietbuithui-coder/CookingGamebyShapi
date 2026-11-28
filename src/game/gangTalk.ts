// HỘI THOẠI BĂNG ĐẢNG (lượt 71) — phần nối luật (`sim/gang.ts`) với màn hình.
//
// Tách khỏi `game/acts.ts` cho dễ đọc: `acts.talk()` chỉ cần một dòng `case` gọi vào đây. Mọi hàm nhận `host`
// (đối tượng có `D()` và `g`) để không phải import `Acts` (vòng import).
import { Game, STAT_MAX } from '../sim/state';
import { clamp, money } from '../core/util';
import { toast } from '../core/bus';
import { ctx } from './ctx';
import * as G from '../data/gang';
import { FIXED } from '../data/people';
import * as GG from '../sim/gang';
import * as R from '../sim/rules';
import { GANG_MINI_JOBS, type GangMiniId } from '../sim/gangMini';

/** Câu mô tả ngắn dùng ngay trong nút hội thoại (“Băng Hẻm · bậc 2/6 …”). */
export const gangLine = (g: Game) => GG.gangLine(g);
import type { Npc } from './npc';

export interface Opt { t: string; sub?: string; off?: boolean; fn?: () => void; }
export interface TalkHost {
  g: Game;
  D(who: string, npc: Npc | undefined, text: string, opts: Opt[]): void;
}

/** Giọng của hai đại ca khi mở lời — khác nhau để hai phe không đọc như một người. */
const OPEN: Record<G.GangId, { none: string; member: string; other: string }> = {
  hem: {
    none: 'Đứng đây làm gì? Muốn vay thì nói, muốn theo tao thì phải có gan. Băng Hẻm này không nuôi người ăn không ngồi rồi.',
    member: 'Vô rồi thì lo làm việc. Việc trong sổ đó, làm xong tao trả tiền, uy tín lên thì tao cho lên bậc.',
    other: 'Mày đang theo băng Chợ Cá hả? Vậy thì đừng đứng lâu ở hẻm này.',
  },
  cho: {
    none: 'Sạp cá này nuôi cả chợ đó con. Muốn theo băng thì tối ghé, mà theo rồi thì đừng có phản.',
    member: 'Hàng về sớm, việc còn nhiều. Làm đủ thì bà cho lên, mà lỡ bị bắt thì bà không ra mặt đâu nghe chưa.',
    other: 'Con theo băng hẻm rồi hả? Vậy đừng mua bán gì ở sạp này nữa.',
  },
};

/**
 * Màn hình chính của một đại ca. Nội dung thay đổi theo: chưa theo băng / đang theo băng này / đang theo băng
 * kia — đúng ba tình huống người chơi có thể gặp, không có màn hình nào nói chuyện “chung chung”.
 */
/** Cùng công thức với `crewCover`/`crewCut` trong `sim/gang` nhưng tính cho một con số bất kỳ (menu xem trước). */
const crewCoverAt = (k: number) => Math.min(0.7, k * 0.35);
const crewCutAt = (k: number) => Math.min(0.3, k * 0.12);

export function gangMenu(host: TalkHost, gangId: G.GangId, n: Npc | undefined) {
  const g = host.g, def = G.GANGS[gangId], mine = GG.gangOf(g), bye: Opt = { t: 'Thôi, con đi.' };
  const open = OPEN[gangId];
  if (mine && mine !== gangId) {
    host.D(n?.name ?? def.name, n, open.other, [
      { t: 'Con xin lỗi, con đi ngay.', fn: () => ctx.npcs.leave?.(n!) },
      bye,
    ]);
    return;
  }
  if (!mine) {
    const canPay = g.cash >= def.fee;
    host.D(n?.name ?? def.name, n, open.none, [
      {
        t: `Xin theo băng — lễ ${money(def.fee)}`,
        sub: canPay ? `${def.name} · làm việc để lên bậc, chia phần theo bậc` : `Còn thiếu ${money(def.fee - g.cash)}`,
        off: !canPay,
        fn: () => {
          const r = GG.joinGang(g, gangId);
          if (r === 'ok') { toast(`Đã theo ${def.name}. Mở sổ việc ở chỗ đại ca.`, 'good', 'skull', true); }
          else if (r === 'poor') toast('Không đủ tiền lễ.', 'warn', 'cash');
          gangMenu(host, gangId, n);
        },
      },
      {
        t: 'Băng này làm những gì?',
        fn: () => host.D(n?.name ?? def.name, n, `${def.name} giữ địa bàn ${def.turf === 'cho' ? 'Chợ Xóm Chiều' : 'Xóm Lao Động'}. Việc gồm: ${G.GANG_JOB_LIST.map((j) => j.name.toLowerCase()).join(', ')}. Hàng cấm thì có ${G.CONTRA_LIST.map((c) => c.name.toLowerCase()).join(', ')} — bị bắt là phạt nặng, ngồi buồng, mất uy tín với phố. Theo thì theo, đừng phản.`, [
          { t: 'Để con suy nghĩ.', fn: () => gangMenu(host, gangId, n) },
          bye,
        ]),
      },
      bye,
    ]);
    return;
  }
  // ── Đã ở trong băng này ──
  // Lượt 71 (sửa sau khi tự thử bằng probe): bản đầu nhồi cả 5 việc + 6 mục vào MỘT hộp thoại rồi cắt còn 7 nút,
  // nên hai mục quan trọng nhất — **hàng cấm** và **phe phái** — bị cắt mất mà không ai thấy. Nay chia nhóm:
  // hộp thoại chính chỉ còn 6 mục, việc làm nằm trong sổ việc riêng.
  const rank = GG.rankOf(g), left = G.GANG_JOB_LIST.filter((j) => GG.jobLeft(g, j.id) > 0 && GG.jobWhy(g, j.id).ok).length;
  const opts: Opt[] = [
    { t: 'Sổ việc hôm nay', sub: left > 0 ? `${left} việc làm được ngay · bậc ${rank.tier}/6, ăn chia ${Math.round(rank.cut * 100)}%` : 'Hôm nay hết ca rồi, mai quay lại', fn: () => jobMenu(host, gangId, n) },
    { t: 'Hàng cấm của băng', sub: GG.stockValue(g) > 0 ? `Kho đang giữ ${money(GG.stockValue(g))}` : `Bậc ${rank.tier} — mở được ${G.CONTRA_LIST.filter((c) => c.minTier <= rank.tier).length}/4 món`, fn: () => contrabandMenu(host, gangId, n) },
    { t: 'Xem băng đảng chi tiết', sub: `${def.name} · ${def.turf === 'cho' ? 'Chợ Xóm Chiều' : 'Xóm Lao Động'}`, fn: () => detailScreen(host, gangId, n) },
    { t: 'Phe phái: ai đang đối đầu ai', sub: `${def.name} ↔ ${G.GANGS[def.rival].name}`, fn: () => rivalScreen(host, gangId, n) },
  ];
  const pw = GG.promoteWhy(g);
  if (GG.promoteNeed(g)) opts.push({
    t: pw.ok ? `Xin lên bậc — ${pw.next.name}` : 'Xin lên bậc',
    sub: pw.ok ? `Ăn chia ${Math.round(pw.next.cut * 100)}% · ${pw.next.perk}` : pw.why,
    off: !pw.ok,
    fn: () => {
      const r = GG.promote(g);
      if (!r) return;
      toast(`Lên bậc: ${r.name}! ${r.perk}`, 'good', 'star', true);
      gangMenu(host, gangId, n);
    },
  });
  if (rank.tier >= 6) {
    const turf = GG.turfPay(g);
    opts.push({
      t: turf > 0 ? `Nhận tiền bảo kê hôm nay — ${money(turf)}` : 'Tiền bảo kê hôm nay nhận rồi',
      off: turf <= 0,
      fn: () => { const p = GG.claimTurf(g); if (p) { toast(`Nhận ${money(p)} tiền bảo kê góc chợ.`, 'good', 'skull'); gangMenu(host, gangId, n); } },
    });
  }
  // Con dao hai lưỡi (lượt 72): mục “cái giá” đứng ngay trong menu, không giấu ở đâu — người chơi phải thấy
  // mình đang mất gì để chọn tiếp hay dừng.
  opts.push({ t: 'Băng đang làm mình mất gì?', sub: GG.downsideLine(g), fn: () => costScreen(host, gangId, n) });
  // Đàn em (bậc 5+) — dắt theo thì có tiền hơn nhưng bị để ý gấp rưỡi.
  if (GG.maxCrew(g) > 0) {
    const crew = GG.crewOf(g);
    // Lượt 74: chọn từng mức dắt 0…tối đa (trước chỉ có “tối đa” hoặc “0”). Đàn em giờ ĐI THEO THẬT trên phố
    // (`Npcs.updateCrew`), nên dắt hai đứa khác hẳn dắt ba đứa — người chơi phải chọn được con số.
    const max = GG.maxCrew(g);
    for (let k = 0; k <= max; k++) {
      if (k === crew) continue;
      opts.push({
        t: k === 0 ? 'Cho đàn em về hết' : `Dắt ${k} đàn em đi theo`,
        sub: k === 0 ? 'Đi một mình thì đỡ bị để ý' : `Bị bắt thì đàn em gánh ${Math.round(crewCoverAt(k) * 100)}% tiền phạt, mà bị để ý +${Math.round(k * 25)}% · chia ${Math.round(crewCutAt(k) * 100)}% tiền công`,
        fn: () => { const c = GG.setCrew(g, k); toast(c > 0 ? `Dắt ${c} đàn em theo — họ đi sau lưng.` : 'Cho đàn em về hết.', 'info', 'skull'); gangMenu(host, gangId, n); },
      });
    }
  }
  // Bốn cách rời băng, cách nào cũng có giá (lượt 72) — thay nút “rửa tay” miễn phí của lượt 71.
  opts.push({
    t: 'Muốn rời băng',
    sub: 'Bốn cách, cách nào cũng mất thứ gì — vào xem rồi tính',
    fn: () => leaveScreen(host, gangId, n),
  });
  host.D(n?.name ?? def.name, n, `${OPEN[gangId].member}\n${GG.gangLine(g)} · kho hàng cấm: ${GG.stockValue(g) > 0 ? money(GG.stockValue(g)) : 'chưa có gì'}.`, [...opts, bye]);
}

/**
 * Chờ cảnh chơi (mini-game) đóng rồi mở cảnh kể. `ctx.anim.active` được kiểm mỗi 250 ms — không đặt hẹn giờ cứng
 * theo số giây, vì người chơi có thể bấm nhanh/chậm hơn nhịp dự tính rất nhiều.
 */
function pendingCut(host: TalkHost, gangId: G.GangId, jobId: string, n: Npc | undefined) {
  const tick = () => {
    if (ctx.anim.active) { setTimeout(tick, 250); return; }
    if (G.GANG_CUTS[jobId]) cutScene(host, gangId, jobId, 0, n);
    else jobMenu(host, gangId, n);
  };
  setTimeout(tick, 400);
}

/** Sổ việc: mỗi việc một nút, hiện tiền thực nhận, số ca còn lại và lý do khi chưa làm được. */
export function jobMenu(host: TalkHost, gangId: G.GangId, n: Npc | undefined) {
  const g = host.g, def = G.GANGS[gangId], rank = GG.rankOf(g);
  const opts: Opt[] = G.GANG_JOB_LIST.map((j) => {
    const chk = GG.jobWhy(g, j.id), left = GG.jobLeft(g, j.id);
    const pay = Math.round((j.pay * (1 - rank.cut)) / 1000) * 1000;
    return {
      t: `Làm: ${j.name}`,
      sub: chk.ok ? `${money(pay)} · ${j.mins} phút · +${j.respect} uy tín · còn ${left} ca hôm nay${GANG_MINI_JOBS.includes(j.id as GangMiniId) ? ' · Chơi tốt: thưởng tối đa 40% công, +4 uy tín; làm hỏng: trừ tối đa 25% công, −3 uy tín; bỏ ca tính lượt còn lại là hỏng' : ''}` : chk.why,
      off: !chk.ok,
      fn: () => {
        const r = GG.doJob(g, j.id);
        if (!r) { toast('Không làm được việc này lúc này.', 'warn'); return; }
        toast(`Xong việc: ${money(r.pay)}${r.got ? ` + ${r.got.n} ${contraName(r.got.id)}` : ''}.`, 'good', 'cash');
        // Lượt 78: ba việc `gac`/`boc`/`giao` nay có **mini-game riêng** mở ngay tại sào huyệt. Tiền công đã nhận ở
        // trên rồi; chơi gọn thì `gangHandPay` thưởng thêm, làm hỏng thì trừ vào công — hai lưỡi, không thưởng không.
        // Mini-game nằm **trước** cảnh kể (`cutScene`) để chuyến đi vẫn được kể lại như cũ sau khi chơi xong.
        if (GANG_MINI_JOBS.includes(j.id as GangMiniId)) {
          const pay = r.pay;
          ctx.acts.gangMini(j.id as GangMiniId, pay, n);
          // Cảnh kể mở tiếp ngay khi tắt cảnh chơi: người chơi không bị ném về menu giữa hai bước.
          pendingCut(host, gangId, j.id, n);
          return;
        }
        // Lượt 72: việc nào có cảnh thì kể lại chuyến đi, và trong cảnh có **lựa chọn** — làm tới thì ăn thêm,
        // mà mất tinh thần/sức khoẻ/uy tín. Không còn cảnh nào “bấm một cái là xong” vô nghĩa.
        if (G.GANG_CUTS[j.id]) cutScene(host, gangId, j.id, 0, n);
        else jobMenu(host, gangId, n);
      },
    };
  });
  host.D(n?.name ?? def.name, n, `Sổ việc hôm nay. Làm xong tao trả tiền, uy tín lên thì tao cho lên bậc. Bậc ${rank.tier}/6, phần băng ăn ${Math.round(rank.cut * 100)}%.`, [
    ...opts,
    { t: 'Quay lại', fn: () => gangMenu(host, gangId, n) },
  ]);
}


/**
 * “Xem băng đảng chi tiết”: một màn hình đủ sáu thứ — tên băng, đại ca, địa bàn, bậc + uy tín hiện tại, toàn bộ
 * sáu bậc kèm quyền lợi, và phe đối đầu. Người chơi không phải mò từng menu để biết mình sắp được gì.
 */
export function detailScreen(host: TalkHost, gangId: G.GangId, n: Npc | undefined) {
  const g = host.g, def = G.GANGS[gangId], rank = GG.rankOf(g), rival = G.GANGS[def.rival];
  const board = G.GANG_RANKS.map((r) => `${r.tier <= rank.tier ? '✔' : '·'} ${r.tier}. ${r.name} (${r.respect} uy tín) — ${r.perk}`).join('\n');
  const head = `${def.name}\nĐại ca: ${bossName(gangId)} · Địa bàn: ${def.turf === 'cho' ? 'Chợ Xóm Chiều, sạp cá và dãy hàng khô' : 'Xóm Lao Động, hẻm sau khu trọ'}\nĐối đầu: ${rival.name}\nBậc của mày: ${rank.tier}/6 ${rank.name} · uy tín ${Math.round(g.gang?.respect ?? 0)} · đã làm ${g.gang?.paid ?? 0} chuyến\nPhần băng ăn: ${Math.round(rank.cut * 100)}% tiền công\n\nSáu bậc:\n${board}`;
  host.D(n?.name ?? def.name, n, head, [
    { t: 'Kho hàng cấm đang giữ', sub: GG.stockValue(g) > 0 ? `${money(GG.stockValue(g))} · ${Object.entries(GG.stockOf(g)).map(([id, k]) => `${k} ${contraName(id)}`).join(', ')}` : 'Kho trống', fn: () => contrabandMenu(host, gangId, n) },
    { t: 'Bảng án phạt hàng cấm', sub: `${G.CONTRA_LIST.length} món · bị bắt là phạt tiền theo giá trị hàng, cộng giờ tù`, fn: () => host.D(n?.name ?? def.name, n, `Bị khám thấy hàng thì phạt theo giá trị hàng, cộng giờ tạm giữ, cộng mất sạch kho.\n${G.CONTRA_LIST.map((c) => `• ${c.name} (bậc ${c.minTier}+): mua ${money(c.buy)}, băng thu lại ${money(c.sell)} — bị bắt phạt chừng ${money(Math.round(c.sell * c.fineMul / 1000) * 1000)}/món và ${c.jail} giờ tù.`).join('\n')}`, [
      { t: 'Hiểu rồi.', fn: () => gangMenu(host, gangId, n) },
    ]) },
    { t: 'Quay lại sổ việc', fn: () => gangMenu(host, gangId, n) },
    { t: 'Thôi, con đi.' },
  ]);
}

/** “Phe phái”: hai băng, ai giữ đâu, và người chơi đang đứng ở đâu giữa hai bên. */
export function rivalScreen(host: TalkHost, gangId: G.GangId, n: Npc | undefined) {
  const g = host.g, def = G.GANGS[gangId], rival = G.GANGS[def.rival];
  const mine = GG.gangOf(g), tier = GG.rankOf(g).tier;
  const rel = !mine ? 'Mày chưa theo bên nào — cả hai bên đều có thể nhận mày, nhưng đứng giữa thì không ai tin.'
    : mine === gangId ? `Mày đang ở phe ${def.name}. Đi qua địa bàn ${rival.name} thì đừng lộ mặt; đàn em bên đó nhớ mặt người phe mình.`
    : `Mày đang ở phe ${rival.name} — phe này coi mày là người bên kia.`;
  const body = `${def.name} — đại ca ${bossName(gangId)}, giữ ${def.turf === 'cho' ? 'Chợ Xóm Chiều' : 'Xóm Lao Động'}.\n${rival.name} — đại ca ${bossName(def.rival)}, giữ ${rival.turf === 'cho' ? 'Chợ Xóm Chiều' : 'Xóm Lao Động'}.\n\nHai băng đối đầu nhau giành mối hàng và bến bãi. ${rel}${tier >= 5 ? '\nBậc của mày đủ cao để bên kia phải nể — nhưng cũng đủ cao để bị để ý.' : ''}`;
  host.D(n?.name ?? def.name, n, body, [
    { t: 'Quay lại', fn: () => gangMenu(host, gangId, n) },
    { t: 'Thôi, con đi.' },
  ]);
}

/** Tên đại ca theo mã nhân vật — đọc từ danh sách nhân vật cố định để không phải chép tay hai lần. */
function bossName(gangId: G.GangId) { return FIXED[G.GANGS[gangId].boss]?.name ?? G.GANGS[gangId].name; }

/** Màn hình mua/bán hàng cấm: mỗi món một nút mua, một nút bán, kèm mức phạt nếu bị bắt. */
export function contrabandMenu(host: TalkHost, gangId: G.GangId, n: Npc | undefined) {
  const g = host.g, def = G.GANGS[gangId], rank = GG.rankOf(g), bye: Opt = { t: 'Thôi, quay lại.' };
  const opts: Opt[] = [], stock = GG.stockOf(g);
  for (const c of G.CONTRA_LIST) {
    const locked = rank.tier < c.minTier, have = stock[c.id] ?? 0;
    opts.push({
      t: `Mua ${c.name} — ${money(c.buy)}`,
      sub: locked ? `Bậc ${c.minTier} trở lên mới được đụng món này` : `${c.desc} Bị bắt: phạt chừng ${money(Math.round(c.sell * c.fineMul / 1000) * 1000)}/món, +${c.jail} giờ tù.`,
      off: locked || g.cash < c.buy,
      fn: () => {
        const r = GG.buyContraband(g, c.id, 1);
        if (r === 'ok') toast(`Mua 1 ${c.name.toLowerCase()}. Băng giữ hộ trong kho.`, 'info', 'box');
        else if (r === 'poor') toast('Không đủ tiền.', 'warn', 'cash');
        else toast('Bậc của mày chưa đụng được món này.', 'warn', 'skull');
        contrabandMenu(host, gangId, n);
      },
    });
    if (have > 0) opts.push({
      t: `Bán lại 1 ${c.name} — ${money(c.sell)}`, sub: `Đang giữ ${have} · bán hết thì kho sạch`, 
      fn: () => { const r = GG.sellContraband(g, c.id, 1); if (r.ok) { toast(`Bán được ${money(r.got)}.`, 'good', 'cash'); } contrabandMenu(host, gangId, n); },
    });
  }
  host.D(n?.name ?? def.name, n, `Hàng của băng. Băng giữ hộ trong kho, mày không phải chở trong túi — mà bị khám kho là cả hai cùng mất.\nĐang giữ: ${GG.stockValue(g) > 0 ? `${money(GG.stockValue(g))} (${Object.entries(stock).map(([id, k]) => `${k} ${contraName(id)}`).join(', ')})` : 'chưa có gì'}.`, [...opts.slice(0, 8), bye]);
}

/** Tên món hàng cấm viết thường — hàm nhỏ cho câu chữ ở trên gọn. */
export const contraName = (id: string) => G.CONTRABAND[id]?.name.toLowerCase() ?? id;

// ═════════════════════ LƯỠI THỨ HAI — CÁI GIÁ ═════════════════════

/**
 * Cảnh “đi làm việc cho băng”: kể từng đoạn (mỗi đoạn một nút “Tiếp”), tới cuối thì bắt buộc chọn —
 * **rút lui** (mất 4 uy tín trong băng, băng coi là nhát) hay **làm tới cùng** (ăn thêm tiền, mất tinh thần,
 * sức khoẻ, bị để ý, có việc mất cả uy tín ngoài phố). Không có lựa chọn nào miễn phí.
 */
export function cutScene(host: TalkHost, gangId: G.GangId, jobId: string, beat: number, n: Npc | undefined) {
  const g = host.g, c = G.GANG_CUTS[jobId], def = G.GANGS[gangId];
  if (!c) { jobMenu(host, gangId, n); return; }
  // Đây là **lời kể chuyến đi**, không phải đại ca đang nói: để tên người nói là “Chuyến đi” cho khỏi hiểu lầm
  // là Hùng Sẹo kể chuyện mình đi thu nợ. (Ảnh probe lượt 72 cho thấy đúng chỗ này khó hiểu.)
  const who = 'Chuyến đi';
  if (beat < c.beats.length) {
    host.D(who, undefined, `${c.title}\n\n${c.beats[beat]}`, [
      { t: beat + 1 < c.beats.length ? 'Tiếp…' : 'Rồi sao nữa?', fn: () => cutScene(host, gangId, jobId, beat + 1, n) },
    ]);
    return;
  }
  const cost = c.cost;
  const parts: string[] = [];
  if (cost.mood) parts.push(`tinh thần ${cost.mood}`);
  if (cost.health) parts.push(`sức khoẻ ${cost.health}`);
  if (cost.heat) parts.push(`bị để ý +${cost.heat}`);
  if (cost.rep) parts.push(`uy tín ngoài phố ${cost.rep}`);
  host.D(who, undefined, `${c.beats[c.beats.length - 1]}\n\nChọn đi. Làm tới thì được thêm ${money(c.bonus)} — mà ${parts.join(', ')}. Rút thì băng coi mày nhát, mất 4 uy tín.`, [
    {
      t: `Làm tới — ăn thêm ${money(c.bonus)}`,
      sub: `Phải trả: ${parts.join(' · ')}`,
      fn: () => {
        const r = GG.resolveCut(g, jobId, true);
        if (r) toast(`Xong chuyến: thêm ${money(r.bonus)} — ${parts.join(', ')}.`, 'warn', 'skull');
        afterCut(host, gangId, n);
      },
    },
    {
      t: c.stop,
      sub: 'Không mất gì ngoài 4 uy tín trong băng',
      fn: () => {
        GG.resolveCut(g, jobId, false);
        toast('Bạn rút lui — băng ghi sổ là nhát, mất 4 uy tín.', 'info', 'skull');
        afterCut(host, gangId, n);
      },
    },
  ]);
}
/** Sau cảnh: nếu có tin xấu đang chờ thì mở luôn, không thì về sổ việc. */
function afterCut(host: TalkHost, gangId: G.GangId, n: Npc | undefined) {
  const t = G.GANG_TROUBLE.find((x) => x.id === host.g.gang?.trouble);
  if (t) troubleScreen(host, gangId, t, n);
  else jobMenu(host, gangId, n);
}

/** Màn hình “cái giá”: mọi thứ đang bị mất vì theo băng, tính bằng số thật của ván này. */
export function costScreen(host: TalkHost, gangId: G.GangId, n: Npc | undefined) {
  const g = host.g, def = G.GANGS[gangId], d = GG.downside(g), rank = GG.rankOf(g);
  const fear = Math.round(GG.fearRate(g) * 100), rent = GG.gangRentExtra(g);
  const body = `Theo băng thì có tiền, mà cũng có giá — tao nói thẳng để mày khỏi kêu sau.\n\n`
    + `• Khách bỏ đi vì sợ dính tới băng: ${fear}% (bậc ${rank.tier}/6). Người trong xóm thấy mày đi với đàn em là họ né quán.\n`
    + `• Phí chỗ đội thêm: ${rent > 0 ? `${money(rent)}/ngày` : 'chưa có (chưa đặt sạp cố định)'} — chủ mặt bằng biết mày có băng thì đòi phần.\n`
    + `• Công an để ý thêm: +${d.heat} điểm mỗi ngày, cộng với mức đang có là ${Math.round(g.wanted)}/100.\n`
    + `• Bị khám thấy hàng cấm: mất hàng, mất tiền phạt, ngồi buồng, tụt 30 uy tín trong băng và 4 uy tín ngoài phố.\n`
    + `• Làm việc lớn: mỗi chuyến làm tới cùng đều trừ tinh thần, có chuyến trừ sức khoẻ và uy tín với phố (có khi tới −8).\n`
    + `• Rời băng: không có đường sạch — bốn cách, cách nào cũng mất tiền, uy tín, hoặc cả hai.\n\n`
    + `Đổi lại: bậc ${rank.tier} cho mày ăn chia ${Math.round(rank.cut * 100)}% và mở ${G.CONTRA_LIST.filter((c) => c.minTier <= rank.tier).length}/4 món hàng. Cân đi.`;
  host.D(n?.name ?? def.name, n, body, [
    { t: 'Xem bốn cách rời băng', fn: () => leaveScreen(host, gangId, n) },
    { t: 'Quay lại', fn: () => gangMenu(host, gangId, n) },
    { t: 'Thôi, con đi.' },
  ]);
}

/** Bốn cách rời băng — mỗi cách ghi rõ mất gì TRƯỚC khi bấm. */
export function leaveScreen(host: TalkHost, gangId: G.GangId, n: Npc | undefined) {
  const g = host.g, def = G.GANGS[gangId], opts: Opt[] = [];
  for (const w of GG.leaveWays(g)) {
    const poor = g.cash < w.cost;
    const loses: string[] = [];
    if (w.cost) loses.push(`mất ${money(w.cost)}`);
    loses.push(`mất hết bậc (đang bậc ${GG.rankOf(g).tier}/6)`);
    if (w.rep) loses.push(`uy tín ngoài phố ${w.rep}`);
    if (w.mood) loses.push(`tinh thần ${w.mood}`);
    if (w.watchDays) loses.push(`bị băng để mắt ${w.watchDays} ngày`);
    opts.push({
      t: w.name,
      sub: poor ? `Cần ${money(w.cost)} — còn thiếu ${money(w.cost - g.cash)}` : loses.join(' · '),
      off: poor,
      fn: () => host.D(n?.name ?? def.name, n, `${w.line}\n\nChắc chưa? Bấm rồi là không lùi được.`, [
        {
          t: 'Chắc. Làm vậy đi.',
          fn: () => {
            const r = GG.leaveBy(g, w.id);
            if (!r) { toast('Không đủ tiền cho cách này.', 'warn', 'cash'); return; }
            // Rời băng thì hàng cấm trong kho mất hết — băng không giữ hộ người ngoài.
            g.gang = null;
            toast(`Đã rời ${def.name}. ${loses.join(', ')}.`, 'warn', 'skull', true);
          },
        },
        { t: 'Thôi, để con tính lại.', fn: () => leaveScreen(host, gangId, n) },
      ]),
    });
  }
  host.D(n?.name ?? def.name, n, `Rời băng hả?\n\nRời thì được, mà ${GG.rankOf(g).tier > 3 ? 'bậc cao thế này' : 'chỗ đứng hiện tại'} thì bỏ không dễ. Bốn cách, mày chọn:`, [
    ...opts,
    { t: 'Thôi, con ở lại.', fn: () => gangMenu(host, gangId, n) },
  ]);
}

/** Tin xấu của băng (lượt 72): đòi phần, đòi tiền chạy việc, khách sợ, công an gọi. Nộp hay chịu — đều có giá. */
export function troubleScreen(host: TalkHost, gangId: G.GangId, t: G.GangTrouble, n: Npc | undefined) {
  const g = host.g, def = G.GANGS[gangId], canPay = g.cash >= t.cash;
  const payLine = t.cash > 0 ? `Nộp ${money(t.cash)}.` : 'Làm theo ý băng.';
  const opts: Opt[] = [
    {
      t: payLine,
      sub: canPay ? 'Mất tiền nhưng không mất uy tín trong băng' : `Không đủ tiền — thiếu ${money(t.cash - g.cash)}`,
      off: t.cash > 0 && !canPay,
      fn: () => {
        if (t.cash > 0) { R.spend(g, t.cash, 'other'); }
        g.wanted = clamp(g.wanted + t.heat, 0, 100);
        if (g.gang) delete g.gang.trouble;
        toast(`Đã xử lý: ${t.title.toLowerCase()}.`, 'info', 'skull');
        afterTrouble(host, gangId, n);
      },
    },
    {
      t: 'Không. Kệ nó.',
      sub: t.refuseText,
      fn: () => {
        const r = t.refuse;
        if (g.gang) {
          GG.addRespect(g, -r.respect);
          delete g.gang.trouble;
        }
        g.wanted = clamp(g.wanted + r.heat, 0, 100);
        g.rep = clamp(g.rep + r.rep, 0, 100);
        g.st.mood = clamp(g.st.mood + r.mood, 0, STAT_MAX);
        toast(`${t.refuseText} (uy tín trong băng −${r.respect}${r.rep ? `, uy tín phố ${r.rep}` : ''})`, 'bad', 'skull', true);
        afterTrouble(host, gangId, n);
      },
    },
  ];
  if (t.cash > 0 && !canPay) opts.push({
    t: 'Xin khất tới mai',
    sub: 'Băng giữ nguyên món nợ và để mày đi kiếm tiền — nhưng không quên',
    fn: () => { g.flags.gangTroubleDay = g.day; delete g.gang?.trouble; toast('Băng cho khất tới mai. Nhớ kiếm tiền.', 'warn', 'cash'); },
  });
  // Câu mở đầu chỉ là tiêu đề tin; tên băng đã nằm ở dòng tên người nói nên đừng lặp lại (ảnh probe lượt 72).
  host.D(def.name, undefined, `${t.title}\n\n${t.text}`, [
    ...opts,
    { t: 'Để con nghĩ đã.', fn: () => gangMenu(host, gangId, n) },
  ]);
}
function afterTrouble(host: TalkHost, gangId: G.GangId, n: Npc | undefined) { gangMenu(host, gangId, n); }

// ═════════════════════ ĐỤNG ĐỘ HAI PHE (lượt 72) ═════════════════════

/**
 * Bị băng đối thủ chặn giữa đường — màn hình chỉ hiện khi người chơi **đang ở trong băng** và bước vào địa bàn
 * bên kia (`sim/gang.ts` → `clashAt`). Ba lựa chọn, lựa chọn nào cũng có giá, và câu chữ nói trước cái giá đó
 * để người chơi không bị “úp”.
 */
export function clashScreen(host: TalkHost, c: GG.Clash) {
  const g = host.g, rival = G.GANGS[c.rival], mine = g.gang ? G.GANGS[g.gang.id as G.GangId] : null;
  const opts: Opt[] = [
    {
      t: 'Nói chuyện phải phép',
      sub: `Bậc ${GG.rankOf(g).tier}/6 — bậc 4 trở lên thì bên kia nể, dưới thì bị khinh`,
      fn: () => { const r = GG.resolveClash(g, 'noi'); if (r) toast(r.line, r.respect > 0 ? 'info' : 'warn', 'skull', true); },
    },
    {
      t: 'Quay đầu, đi đường khác',
      sub: 'Không bị đụng, nhưng băng mình coi là nhát: −10 uy tín',
      fn: () => { const r = GG.resolveClash(g, 'quay'); if (r) toast(r.line, 'warn', 'skull'); },
    },
    {
      t: 'Đứng lại, không nhường',
      sub: `Mất sức khoẻ, bị để ý +12, uy tín phố −3 — đổi lại +8 uy tín trong băng`,
      fn: () => { const r = GG.resolveClash(g, 'dung'); if (r) toast(r.line, 'bad', 'skull', true); },
    },
  ];
  // Tên người nói là băng đối thủ, và **không** nhắc lại “Băng Hẻm ↔ Băng Chợ Cá” trong câu: bản đầu in cả
  // hai nên câu bị trùng tên hai lần (ảnh probe lượt 72).
  host.D(rival.name, undefined, `${c.line}\n\nMày đang là người của ${mine ? mine.name : 'một băng khác'}.`, opts);
}
