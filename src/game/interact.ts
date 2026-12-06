// TƯƠNG TÁC: tìm vật/người mà người chơi đang nhìn vào (hoặc chạm vào trên màn hình) và gọi hành động tương ứng.
// Cũng quản lý cửa phòng và cửa cuốn của các tiệm (đóng mở theo giờ).
import * as THREE from 'three';
import { ctx } from './ctx';
import type { Npc } from './npc';
import { placeOpen, PLACE_HOURS } from './npc';
import { who, whoIn, known } from './who';
import { SHOPS } from '../data/shops';
import { INGS } from '../data/ingredients';
import { GEAR_LIST, HOUSING, JUNK } from '../data/gear';
import { RECIPES } from '../data/recipes';
import { SPOTS, groundY } from '../world/layout';
import * as R from '../sim/rules';
import { STAT_MAX, hourOf } from '../sim/state';
import { money, dist2, qty, damp, hhmm } from '../core/util';
import { toast, sfx } from '../core/bus';
import { MB, MAT, shade } from '../gfx/mb';

type Kind = 'slot' | 'npc' | 'stall' | 'spot' | 'door' | 'bed' | 'store' | 'wash' | 'tap' | 'bin' | 'litter' | 'anchor' | 'homeStall' | 'bench' | 'branch';
interface Cand { kind: Kind; ref: any; x: number; y: number; z: number; r: number; prio: number; }
export interface Focus { label: string; sub?: string; act: () => void; alt?: { label: string; act: () => void }; x: number; y: number; z: number; }
const _v = new THREE.Vector3(), _f = new THREE.Vector3();
export class Interact {
  /** Chạm-để-tương-tác chỉ ăn khi vật ở trong tầm này (mét) — xa hơn thì cú chạm là để xoay camera. */
  TAP_REACH = 1.3;
  /** Bán kính nhận chạm trên màn hình: rộng rãi ở màn cao, siết lại ở màn thấp để không bấm nhầm. */
  tapRadius() { return Math.max(44, window.innerHeight * 0.075); }
  focus: Focus | null = null; private cands: Cand[] = []; private doors: { d: any; m: THREE.Mesh; open: number; want: number; bellUntil?: number }[] = []; private shut: { s: any; m: THREE.Mesh; k: number }[] = []; private T = 0;
  constructor() {
    const W = ctx.world;
    for (const d of W.doors) {
      const mb = new MB(); mb.box(d.w / 2, 0, 0, d.w, d.h, 0.05, d.col, shade(d.col, 1.1), 0.08, true); mb.box(d.w - 0.1, 1.0, 0.04, 0.03, 0.12, 0.04, 0xd9b84a); mb.box(d.w - 0.1, 1.0, -0.04, 0.03, 0.12, 0.04, 0xd9b84a);
      const m = new THREE.Mesh(mb.build(), MAT.litDouble); m.position.set(d.x, 0.13, d.z); m.rotation.y = -d.yaw; ctx.scene.add(m); this.doors.push({ d, m, open: 0, want: 0 });
    }
    for (const s of W.shutters) {
      const mb = new MB(); mb.box(0, 0, 0, s.w, s.h, 0.06, 0x9aa4ad, 0x9aa4ad, 0.12, true); for (let y = 0.15; y < s.h; y += 0.22) mb.box(0, y, -0.035, s.w, 0.03, 0.012, 0x7d8790);
      const m = new THREE.Mesh(mb.build(), MAT.lit); m.position.set(s.x, 0.12, s.z); m.rotation.y = s.yaw; ctx.scene.add(m); this.shut.push({ s, m, k: 0 });
    }
  }
  private add(kind: Kind, ref: any, x: number, y: number, z: number, r = 2.3, prio = 0) { this.cands.push({ kind, ref, x, y, z, r, prio }); }
  private collect() {
    const C = this.cands, p = ctx.player, W = ctx.world, g = ctx.g, A = W.anchors, px = p.x, pz = p.z; C.length = 0;
    const near = (x: number, z: number, r: number) => dist2(x, z, px, pz) < r * r;
    for (const s of W.slots) if (near(s.x, s.z, 2.6)) this.add('slot', s, s.x, s.y, s.z, s.shop === 'equip' ? 2.6 : 2.3);
    for (const n of ctx.npcs.list) { if (n.hidden || n.kind === 'kid' || !near(n.x, n.z, n.state === 'fixed' ? 3.6 : 3)) continue; this.add('npc', n, n.x, n.y + n.rig.headY - 0.35, n.z, n.state === 'fixed' ? 3.6 : n.state === 'queue' ? 3.4 : 2.6, n.state === 'queue' && n.order && !n.order.done ? 0.25 : n.state === 'fixed' ? 0.1 : 0); }
    const s = g.stall;
    if ((s.where === 'placed' || s.where === 'home') && near(s.x, s.z, 3.2)) this.add(s.where === 'home' ? 'homeStall' : 'stall', null, s.x, groundY(s.x, s.z) + (s.tier <= 1 ? 0.35 : 0.95), s.z, 3, 0.05);
    if (s.where === 'placed' && R.isRestaurant(g) && R.has(g, 'wc_lavabo')) {
      const c = Math.cos(s.yaw), sn = Math.sin(s.yaw), wx = s.x + -3.12 * c + 2.15 * sn, wz = s.z - -3.12 * sn + 2.15 * c;
      if (near(wx, wz, 2.2)) this.add('wash', 'sink', wx, groundY(wx, wz) + 0.85, wz, 2.1, 0.15);
    }
    if (s.where === 'carried') for (const sp of SPOTS) if (near(sp.x, sp.z, 4.2)) this.add('spot', sp, sp.x, 0.4, sp.z, 4.2, 0.3);
    // Quầy chi nhánh (bậc 7): chạm vào để mở sổ chi nhánh. Lượt 88 — mỗi chi nhánh một chỗ chạm.
    for (const ba of ctx.stall.branchAnchors()) if (near(ba.x, ba.z, 4.0)) this.add('branch', ba, ba.x, ba.y, ba.z, 3.9, 0.15);
    for (const d of this.doors) if (near(d.d.x, d.d.z, 2.6)) this.add('door', d, d.d.x + Math.cos(d.d.yaw) * d.d.w * 0.5, 1.1, d.d.z + Math.sin(d.d.yaw) * d.d.w * 0.5, 2.4);
    for (const k of Object.keys(HOUSING)) {
      const b = A['bed_' + k]; if (b && near(b.x, b.z, 2.6)) this.add('bed', k, b.x, b.y, b.z, 2.5);
      const st = A['store_' + k]; if (st && near(st.x, st.z, 2.4) && g.housing === k) this.add('store', k, st.x, st.y, st.z, 2.3);
      const w = A['wash_' + k]; if (w && near(w.x, w.z, 2.2) && g.housing === k) this.add('wash', 'room', w.x, w.y, w.z, 2.1);
    }
    if (s.where === 'carried' && s.tier < 3) { const a = A['store_' + g.housing] ?? A['bed_' + g.housing]; if (a && near(a.x, a.z, 4) && this.atHome()) this.add('anchor', 'dropHome', a.x, 0.6, a.z, 4, 0.2); }
    const wp = A.wash_park; if (wp && near(wp.x, wp.z, 2.4)) this.add('wash', 'park', wp.x, wp.y, wp.z, 2.3);
    // ghế đá: chỗ ngồi nghỉ, lên tinh thần (miễn phí, chỉ tốn thời gian).
    // Ghế nào đã là chỗ ngủ (ghế đá công viên) thì để nguyên lời mời ngủ, không tranh chỗ.
    ctx.world.benches.forEach((b, i) => {
      const bed = C.some((c) => (c.kind === 'bed' || c.kind === 'spot') && dist2(c.x, c.z, b.x, b.z) < 2.6 * 2.6);
      if (!bed && near(b.x, b.z, 2.2)) this.add('bench', i, b.x, b.y ?? 0.32, b.z, 2.1, 0.05);
    });
    for (const t of W.taps) if (near(t.x, t.z, 2.2)) this.add('tap', t, t.x, t.y, t.z, 2.1);
    W.bins.forEach((b, i) => { if (near(b.x, b.z, 2.1)) this.add('bin', i, b.x, b.y, b.z, 2); });
    for (const l of ctx.acts.litter) if (near(l.x, l.z, 2.2)) this.add('litter', l, l.x, groundY(l.x, l.z) + 0.08, l.z, 2.2, 0.15);
    // Lượt 69: hai quầy nước mía, chòi công trình, và bốn neo "dựng rồi mà chưa chạm được" (tủ lạnh nhà trọ,
    // bàn trà đá Cô Thắm, sàn nhảy của Bin, chỗ lựa đồ tiệm Cô Ngọc) — chạm vào là ra hành động.
    for (const k of ['dock', 'board', 'sink', 'v_temple', 'tv_bongda', 'ban_cafe', 'fire_gamcau', 'seat_eatery', 'hot_toc_ghe', 'giuong_benhvien', 'quay_thuoc', 'giuong_giam', 'lao_dong', 'may_net', 'xich_du', 'bell_canho', 'bell_nharieng', 'bell_cuahang', 'mia_xe', 'mia_quan', 'site_phu', 'fridge_tro', 'tra_ban', 'rap_floor', 'thoi_trang_gia']) { const a = A[k]; if (a && near(a.x, a.z, 2.8)) this.add('anchor', k, a.x, a.y, a.z, 2.7, k === 'dock' ? 0.2 : k.startsWith('bell_') ? 0.45 : k === 'giuong_benhvien' || k === 'quay_thuoc' ? 0.05 : 0); }
    const j = ctx.acts.job; if (j?.kind === 'dock' && j.carrying) { const a = A.v_m_kho; if (a && near(a.x, a.z, 4.2)) this.add('anchor', 'dockDrop', a.x, 0.9, a.z, 4.2, 0.4); }
  }
  private atHome() { const g = ctx.g, a = ctx.world.anchors['bed_' + g.housing]; return !!a && dist2(a.x, a.z, ctx.player.x, ctx.player.z) < 36; }
  /** Diễn giải một ứng viên thành nhãn + hành động. */
  private resolve(c: Cand): Focus | null {
    const g = ctx.g, A = ctx.acts, mk = (label: string, act: () => void, sub?: string, alt?: Focus['alt']): Focus => ({ label, sub, act, alt, x: c.x, y: c.y, z: c.z });
    switch (c.kind) {
      case 'slot': {
        const sl = c.ref;
        if (sl.shop === 'equip') { const d = GEAR_LIST[sl.idx]; return mk(`${d.name} — ${R.has(g, d.id) ? 'đã có' : money(d.price)}`, () => A.buyGear(d.id), d.desc + R.gearTrafficNote(g, d.id)); }
        const shop = SHOPS[sl.shop], id = shop.items[sl.idx], d = INGS[id]; if (!d) return null;
        if (!R.shopOpen(g, shop)) return mk(`${shop.name} — đã đóng cửa`, () => toast(`Mở cửa ${hhmm(shop.open[0] * 60)}–${hhmm(shop.open[1] * 60)}.`, 'info'));
        if (!R.shopHas(g, shop, id)) return mk(`${d.name} — hết hàng`, () => A.take(sl));
        const n = shop.bulk ?? 1, pr = R.shopPrice(g, shop, id);
        return mk(`Lấy ${n > 1 ? n + ' ' : ''}${d.unit} ${d.name.toLowerCase()} — ${money(pr * n)}`, () => A.take(sl), d.shelf < 9000 ? `Tươi ${Math.round(R.shopFresh(g, shop, id, undefined))}% · để được ~${d.shelf < 24 ? Math.round(d.shelf) + ' giờ' : Math.round(d.shelf / 24) + ' ngày'}${d.cold ? ' · cần giữ lạnh' : ''}` : undefined, { label: `×${n * 5}`, act: () => A.take(sl, true) });
      }
      case 'npc': {
        const n: Npc = c.ref;
        if (n.actor === 'helper' || n.actor === 'helper2') return mk(`Nói chuyện với ${n.name} — phục vụ`, () => { ctx.player.face(n.x, n.z); ctx.stall.talkHelper(n.actor === 'helper2' ? 2 : 1); }, 'Hỏi chuyện bán buôn · dặn dò · cho nghỉ việc');
        if (n.actor === 'sous' || n.actor === 'sous2') return mk(`Nói chuyện với ${n.name} — phụ bếp`, () => { ctx.player.face(n.x, n.z); ctx.stall.talkSous(n.actor === 'sous2' ? 2 : 1); }, 'Kiểm tra bếp · thúc nấu thêm món · cho nghỉ việc');
        if (n.state === 'fixed') { const cart = A.cart && A.cart.shop === n.fixedId; return mk(cart ? `Tính tiền — ${money(A.cartTotal())}` : `Nói chuyện với ${whoIn(n)}`, () => { ctx.player.face(n.x, n.z); A.talk(n); }); }
        // LƯỢT 81: đơn đã giao (order.done) thì không mời "Giao …" nữa, kẻo bấm lại tưởng còn đơn.
        const ordNpc: Npc | undefined = n.state === 'queue' && n.order && !n.order.done ? n : (n.state === 'queue' && n.data?.leader?.order && !n.data.leader.order.done ? n.data.leader : undefined);
        if (ordNpc && ordNpc.order) { const r = RECIPES[ordNpc.order.rid], have = R.readyCount(g, r.id) >= ordNpc.order.n; return mk(have ? `Giao ${ordNpc.order.n} ${r.short}` : `Làm ${r.short} cho ${ordNpc.order.group ? `đoàn ${ordNpc.order.group} người` : 'khách'}`, () => ctx.stall.serve(ordNpc), who(ordNpc) + (ordNpc.regular && known(ordNpc) ? ' · khách quen' : '')); }
        // Khách đang lựa hàng trong tiệm nhỏ: vẫn bấm nói chuyện được (họ nhờ lấy giùm món trên kệ cao).
        if (n.actor === 'browse') return mk(`Nói chuyện với ${n.name}`, () => { ctx.player.face(n.x, n.z); A.talk(n); }, 'Đang lựa hàng trong tiệm');
        if (n.state === 'toStall' || n.state === 'actor' || n.state === 'queue' || n.kind === 'actor') return null;
        if (g.stall.open) return null;
        return mk(`Xin tiền ${whoIn(n)}`, () => { ctx.player.face(n.x, n.z); A.beg(n); });
      }
      case 'stall': return mk(g.stall.open ? (R.isRestaurant(g) ? 'Nhà hàng (đang mở)' : 'Quầy hàng (đang mở bán)') : (R.isRestaurant(g) ? 'Nhà hàng bình dân' : 'Quầy hàng'), () => ctx.ui.panel('stall'), R.isRestaurant(g) ? 'Thực đơn · Sơ chế · Nhân sự & Đặt bàn · Kho' : 'Thực đơn · Sơ chế · Kho quầy');
      case 'homeStall': return mk('Mang quầy đi', () => { ctx.stall.pickUp(); }, 'Chạm để gánh lên vai', { label: 'Kho', act: () => ctx.ui.panel('stall') });
      case 'branch': {
        const idx = (c.ref as { i?: number } | null)?.i ?? 0;
        const b = g.branches[idx] ?? g.branch;
        if (!b) return null;
        const state = !b.keeper ? 'chưa có người trông' : b.open ? 'đang bán' : 'tạm đóng';
        const st = b.ready.reduce((a, r) => a + r.n, 0);
        return mk(`Chi nhánh ${idx + 1} · ${state}`, () => ctx.ui.panel('branch'), `${st} phần sẵn · ${b.keeper ? b.keeper.name : 'cần thuê người trông coi'}`);
      }
      case 'spot': {
        const sp = c.ref, sap = g.stall.tier >= 3, quan = g.stall.tier >= 4, nh = g.stall.tier >= 6;
        return mk(`${nh ? 'Mở nhà hàng' : quan ? 'Dựng quán' : sap ? 'Dựng sạp' : 'Đặt quầy'} tại ${sp.name}`, () => ctx.stall.placeAt(sp),
          (sp.fee ? `Phí ${quan ? 'mặt bằng' : 'chỗ'} ${money(sp.fee)}/ngày` : 'Miễn phí') + ' · ' + sp.note + (sap ? ' · đặt rồi không dời được' : ''));
      }
      case 'door': {
        const d = c.ref, lock = d.d.lock as string | undefined, ok = !lock || (g.housing === lock && (HOUSING[lock].per !== 'đêm' || g.day < g.paidUntil));
        return mk(d.want ? 'Đóng cửa' : ok ? 'Mở cửa' : 'Cửa khoá', () => { if (!ok) { toast(`Phòng này phải thuê mới vào được (${HOUSING[lock!].name}: ${money(HOUSING[lock!].rent)}/${HOUSING[lock!].per}).`, 'warn', 'home'); sfx('nope'); return; } d.want = d.want ? 0 : 1; sfx('door'); });
      }
      case 'bed': { const k = c.ref as string, err = A.canSleep(k); return mk(err ? HOUSING[k].name : `Ngủ — ${HOUSING[k].name}`, () => A.sleepMenu(k), err ?? `Giấc ngủ ${Math.round(HOUSING[k].sleep * 100)}% · an toàn ${Math.round(HOUSING[k].safety * 100)}%`); }
      case 'store': return mk('Mở chỗ cất đồ', () => ctx.ui.panel('home'), `Cất được ${HOUSING[c.ref].storage} kg` + (R.homeChilled(g) ? ' · có giữ lạnh' : ''));
      case 'wash': return mk(c.ref === 'park' ? 'Tắm — 3.000₫' : c.ref === 'sink' ? 'Rửa tay & rửa mặt (nhà hàng)' : 'Tắm vòi sen', () => A.wash(c.ref === 'sink' ? 'tap' : c.ref), `Vệ sinh hiện tại ${Math.round(g.st.hygiene)}/${STAT_MAX}`);
      case 'bench': { const b = ctx.world.benches[c.ref]; return mk('Ngồi nghỉ trên ghế đá', () => { ctx.player.face(b.x, b.z); A.rest(); }, '20 phút · tinh thần +9, năng lượng +6'); }
      case 'tap': return mk('Dùng vòi nước', () => A.wash('tap'));
      case 'bin': return mk(g.wd.bins[c.ref] === g.day ? 'Thùng rác (đã bới)' : 'Bới thùng rác', () => A.rummage(c.ref));
      case 'litter': return mk(`Nhặt ${JUNK[c.ref.id].name.toLowerCase()}`, () => A.pickLitter(c.ref), `Bán được ${money(JUNK[c.ref.id].price)}`);
      case 'anchor': {
        const k = c.ref as string, j = A.job;
        if (k === 'dock') {
          const left = R.sacksLeft(g);
          return j?.kind === 'dock' ? (j.carrying || left <= 0 ? null : mk('Vác một bao hàng', () => A.dockTake(), `Đã vác ${g.wd.sacks}/${R.DOCK_SACKS_DAY} bao · còn ${left}`)) : null;
        }
        if (k === 'dockDrop') return mk('Đặt bao hàng xuống', () => A.dockDrop(), `+${money(R.DOCK_SACK_PAY)}`);
        if (k === 'board') return mk('Xem bảng việc làm', () => A.board());
        if (k === 'may_net') return mk('Ngồi vào máy 04', () => A.netMenu(), `3.000₫/giờ · ${Math.round(g.st.energy)}/${STAT_MAX} sức`);
        if (k === 'xich_du') return mk('Ngồi xích đu', () => A.funMenu('xich_du'), 'Đu cho nhẹ người · tinh thần lên');
        if (k === 'giuong_benhvien') return mk('Nằm phòng hồi sức', () => A.hospitalRest(), `${money(R.RECOVER_FEE)}/giờ · hồi sức khoẻ`);
        if (k === 'quay_thuoc') return mk('Quầy thuốc bệnh viện', () => A.medMenu(), 'Thuốc cảm · bông băng · thuốc bổ');
        if (k === 'giuong_giam') return mk('Nằm giường buồng tạm giữ', () => A.prisonRest(), 'Chờ hết hạn · hồi sức một chút');
        if (k === 'lao_dong') return mk('Đập đá một giờ', () => A.prisonLabour(), 'Bớt thêm một giờ tạm giữ · mất sức');
        if (k === 'hot_toc_ghe') {
          // Lượt 94: `fixed.get()` lúc nào cũng trả NPC kể cả sau giờ đóng cửa — phải hỏi `hidden` mới biết tan ca.
          const b = this.fixedNpc('hot_toc');
          return b ? mk('Ngồi vào ghế cắt tóc', () => { ctx.player.face(b.x, b.z); A.barberChair(b); }, `Chú Bảy Kéo · từ ${money(12000)}`) : mk('Ghế cắt tóc (ngoài giờ)', () => toast('Chú Bảy mở tiệm 7–19h, quay lại nghen.', 'info', 'clock'));
        }
        if (k === 'sink') return j?.kind === 'dishes' ? mk('Rửa chồng đĩa', () => A.dishes()) : null;
        if (k === 'v_temple') return mk('Cổng chùa Phước An', () => A.funMenu('v_temple'), 'Cơm chay 11h–13h · thắp nhang cầu an');
        if (k === 'dropHome') return mk('Cất quầy ở đây', () => ctx.stall.storeHome(), 'Để quầy cạnh chỗ ngủ');
        if (k === 'tv_bongda') return mk('Quán cà phê Bóng Đá', () => A.funMenu('tv_bongda'), 'Uống cà phê · hát karaoke · xin chạy bàn' + (R.eventOn(g, 'bong_da') ? ' · có trận bóng' : ''));
        if (k === 'ban_cafe') return mk('Cà phê Sân Vườn', () => A.gardenCafeMenu(), 'Ngồi bàn uống cà phê · trà đào · xin phụ quán');
        if (k === 'fire_gamcau') return R.isNight(g) ? mk('Sưởi bên thùng lửa', () => { g.weather.wet = Math.max(0, g.weather.wet - 40); g.st.mood = Math.min(STAT_MAX, g.st.mood + 3); R.advance(g, 10, A.act()); toast('Hơ tay bên đống lửa, ấm người hẳn.', 'info'); }) : null;
        // ── Bốn chỗ dựng sẵn mà trước đây chạm vào không ra gì (lượt 69) ──
        // Tủ lạnh trong nhà trọ: mua/đặt tủ, hoặc mở ra xem đồ đang giữ lạnh.
        if (k === 'fridge_tro') {
          if (g.housing !== 'tro') return mk('Tủ lạnh của phòng trọ', () => toast('Tủ lạnh này của phòng trọ — phải thuê phòng mới dùng được.', 'info', 'home'));
          const cold = g.home.filter((s) => INGS[s.id]?.cold).length;
          return R.has(g, 'tulanh')
            ? mk('Mở tủ lạnh (đồ đang giữ lạnh)', () => ctx.ui.panel('home'), `${cold} loại đồ cần lạnh đang cất · ${R.homeChilled(g) ? 'tủ đang chạy' : 'tủ đang tắt'}`)
            : mk(`Đặt tủ lạnh — ${money(GEAR_LIST.find((d) => d.id === 'tulanh')!.price)}`, () => A.buyGear('tulanh'), 'Giữ đồ tươi cả tuần, đỡ phải bán tháo');
        }
        // Bàn trà đá của Cô Thắm (neo `tra_ban` có sẵn nhưng chưa nối vào đâu).
        if (k === 'tra_ban') return this.spotOf('v_tra_da', 'Bàn trà đá Cô Thắm', '3.000₫/ly · ngồi nghỉ, nghe chuyện trong xóm');
        // Sàn nhảy của Bin dưới gầm cầu: đứng lên nhảy thử (chưa quen thì vẫn được, chỉ tốn sức).
        if (k === 'rap_floor') {
          const bin = this.fixedNpc('rap');
          return bin ? mk('Đứng lên sàn nhảy thử', () => { ctx.player.face(bin.x, bin.z); A.talk(bin); }, `Bin đứng ngay đó · ${Math.round(g.st.energy)}/${STAT_MAX} sức`)
            : mk('Sàn nhảy (chưa có ai)', () => toast('Chiều tối Bin mới ra đây tập, 14h30–23h.', 'info', 'clock'));
        }
        // Chỗ khách đứng lựa đồ trong tiệm quần áo Cô Ngọc.
        if (k === 'thoi_trang_gia') return this.spotOf('v_thoi_trang', 'Lựa đồ ở tiệm Cô Ngọc', 'Áo · quần · giày · kính — 12.000₫ trở lên');
        // Chòi công trình: xin một ca phụ hồ.
        if (k === 'site_phu') {
          const cai = this.fixedNpc('site');
          const open = R.siteOpenAt(hourOf(g));
          return mk(open ? 'Chòi công trình — xin việc phụ hồ' : 'Chòi công trình (ngoài giờ)', () => {
            if (!cai) { toast('Cai công trình chưa tới.', 'info', 'clock'); sfx('nope'); return; }
            ctx.player.face(cai.x, cai.z); A.talk(cai);
          }, open ? `${money(R.SITE_WAGE_MIN)}–${money(R.SITE_WAGE_MAX)}/ca · còn ${R.siteShiftsLeft(g)}/${R.SITE_SHIFTS_DAY} ca hôm nay` : 'Nhận người 7h–16h');
        }
        // ── Nước mía (lượt 69) ──
        if (k === 'mia_xe' || k === 'mia_quan') {
          const where = k === 'mia_xe' ? 'xe' : 'quan';
          const id = where === 'xe' ? 'mia_xe' : 'mia_quan';
          const seller = this.fixedNpc(id);
          const open = R.miaOpenAt(hourOf(g), where) && !!seller;
          return mk(open ? 'Xe nước mía — gọi một ly' : 'Quầy nước mía (đã đóng)', () => {
            if (!seller) { toast('Chưa tới giờ bán nước mía.', 'info', 'clock'); sfx('nope'); return; }
            ctx.player.face(seller.x, seller.z); A.talk(seller);
          }, open ? `Ly ${money(R.MIA_CUP_PRICE)} · ép tại chỗ · phụ bán một ca được ${money(R.miaWage(g.rep))}` : (where === 'xe' ? 'Xe mía mở 6h–18h30' : 'Quán mở 7h–21h'));
        }
        if (k === 'bell_canho' || k === 'bell_nharieng' || k === 'bell_cuahang') {
          const hid = k.slice(5) as 'canho' | 'nharieng' | 'cuahang';
          const hrs = PLACE_HOURS[hid];
          const closed = hrs && !placeOpen(hid);
          return mk('Bấm chuông cửa (đing đong)', () => A.ringBell(hid, ctx.world.anchors[k]),
            closed ? `Ngoài giờ (${hrs[0]}h–${hrs[1]}h) nhưng bấm chuông thì chủ nhà vẫn ra mở cửa` : 'Chủ nhà ra mở cửa, nói chuyện thuê hoặc mua');
        }
        return null;
      }
    }
    return null;
  }
  /**
   * Neo "chỗ đứng" chỉ có nghĩa là một chỗ của người bán đứng gần đó: chạm vào thì quay sang nói chuyện
   * với người ấy, thay vì chẳng ra gì. Dùng cho những neo dựng sẵn mà chưa nối (lượt 69).
   */
  private spotOf(anchor: string, label: string, sub?: string): Focus | null {
    const a = ctx.world.anchors[anchor]; if (!a) return null;
    // Lượt 94: nhãn phải đọc trạng thái THẬT. Trước đây `npcs.fixed.get()` luôn trả về người, nên nhánh “chưa có ai”
    // bên dưới là mã chết và quầy vẫn mời mua hàng lúc chủ đã tan ca.
    const now = this.fixedAt(a.x, a.z);
    return { label: now ? label : `${label} (ngoài giờ)`, sub: now ? sub : 'Người bán đã tan ca', x: a.x, y: a.y, z: a.z, act: () => {
      const best = this.fixedAt(a.x, a.z);
      if (best) { ctx.player.face(best.x, best.z); ctx.acts.talk(best); }
      else { toast('Giờ này người bán không có ở đây.', 'info', 'clock'); sfx('nope'); }
    } };
  }
  /** NPC cố định gần một điểm, **bỏ qua người đã tan ca** (`hidden`) — thêm ở lượt 94. */
  private fixedAt(x: number, z: number, maxD = 4.2): Npc | null {
    let best: Npc | null = null, bd = maxD * maxD;
    for (const n of ctx.npcs.list) {
      if (n.state !== 'fixed' || n.hidden) continue;
      const d = dist2(n.x, n.z, x, z);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  /** NPC cố định theo mã, `null` nếu người đó đang tan ca (`hidden`). */
  private fixedNpc(id: string): Npc | null {
    const n = ctx.npcs.fixed.get(id);
    return n && !n.hidden ? n : null;
  }
  /** Cửa của một căn (canho/nharieng/cuahang…) biết chủ nhà qua `lock` của DoorDef. */
  private doorHome(d: { lock?: string }) { return d.lock; }
  /** Cửa nào của căn đó đang mở to nhất (để chủ nhà bước ra đúng ô cửa, không xuyên tường). */
  bellDoor(homeId: string) {
    let best: { d: any; m: THREE.Mesh; open: number; want: number } | null = null;
    for (const d of this.doors) if (this.doorHome(d.d) === homeId && (!best || d.open > best.open)) best = d;
    return best;
  }
  openBellDoor(homeId: string, sec = 10) {
    let n = 0;
    for (const d of this.doors) if (this.doorHome(d.d) === homeId) { d.want = 1; d.bellUntil = ctx.time + sec; n++; }
    return n;
  }
  trigger() { if (ctx.anim?.active) { ctx.anim.stop(); this.update(0.05); } const f = this.focus; if (f && ctx.mode === 'play') { f.act(); ctx.acts.working = 0.3; } }
  triggerAlt() { if (ctx.anim?.active) { ctx.anim.stop(); this.update(0.05); } const f = this.focus; if (f?.alt && ctx.mode === 'play') f.alt.act(); }
  update(dt: number) {
    const g = ctx.g, cam = ctx.camera;
    // cửa phòng & cửa cuốn
    this.T -= dt; const tick = this.T <= 0; if (tick) this.T = 0.5;
    for (const d of this.doors) { if (d.bellUntil && ctx.time >= d.bellUntil) { d.bellUntil = undefined; if (g.housing !== this.doorHome(d.d)) d.want = 0; } d.open = damp(d.open, d.want, 9, dt); d.m.rotation.y = -d.d.yaw - d.open * 1.5; d.d.box.on = d.open < 0.5; }
    for (const s of this.shut) { if (tick) s.s.box.on = !placeOpen(s.s.shop) || (s.s.shop === 'mart' && R.eventOn(g, 'cup_dien')); const want = s.s.box.on ? 1 : 0; s.k = damp(s.k, want, 3, dt); s.m.visible = s.k > 0.02; s.m.position.y = 0.12 + (1 - s.k) * s.s.h; s.m.scale.y = Math.max(0.02, s.k); }
    if (ctx.mode !== 'play' || ctx.anim?.active) { this.focus = null; ctx.input.taps.length = 0; return; }
    this.collect();
    cam.getWorldDirection(_f);
    const p = ctx.player; let best: Cand | null = null, bs = -1e9;
    for (const c of this.cands) {
      const dh = Math.sqrt(dist2(c.x, c.z, p.x, p.z)); if (dh > c.r) continue;
      _v.set(c.x - cam.position.x, c.y - cam.position.y, c.z - cam.position.z); const dl = _v.length() || 1e-3, dot = _v.dot(_f) / dl;
      if (dot < 0.8 && !(dh < 1.0 && dot > 0.3)) continue;
      const sc = dot * 3 - dl * 0.22 + c.prio; if (sc > bs) { bs = sc; best = c; }
    }
    // chạm trực tiếp vào vật trên màn hình
    const taps = ctx.input.taps;
    if (taps.length) {
      const t = taps[taps.length - 1]; taps.length = 0; let tb: Cand | null = null, td = this.tapRadius();
      for (const c of this.cands) {
        const dh = Math.sqrt(dist2(c.x, c.z, p.x, p.z));
        // Phải đứng ĐỦ GẦN mới tính là "chạm vào vật": trước đây chỉ cần trong bán kính tương tác (tới 2,6 m)
        // nên đang xoay camera quanh quầy là mở bảng Quầy, đang đi ngang là mở hộp thoại người đi đường.
        if (dh > this.TAP_REACH) continue;
        _v.set(c.x, c.y, c.z).project(cam); if (_v.z > 1) continue;
        const sx = (_v.x * 0.5 + 0.5) * window.innerWidth, sy = (-_v.y * 0.5 + 0.5) * window.innerHeight, d = Math.hypot(sx - t.x, sy - t.y) - c.prio * 40;
        if (d < td) { td = d; tb = c; }
      }
      const f = tb ? this.resolve(tb) : null; if (f) { this.focus = f; f.act(); ctx.acts.working = 0.3; ctx.ui.focus(f); return; }
    }
    this.focus = best ? this.resolve(best) : null; ctx.ui.focus(this.focus);
  }
}
export { qty };
