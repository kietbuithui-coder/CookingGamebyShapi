// GIAO DIỆN: HUD, bong bóng thoại/gọi món bám theo nhân vật 3D, hội thoại lựa chọn, lớp phủ khi nấu, thông báo.
import * as THREE from 'three';
import './style.css';
import { ctx, MIN_PER_SEC, saveSettings } from '../game/ctx';
import type { Npc } from '../game/npc';
import type { Game } from '../sim/state';
import type { Focus } from '../game/interact';
import type { Opt } from '../game/acts';
import { bus, Toast } from '../core/bus';
import { money, hhmm, clamp, dist2 } from '../core/util';
import { WEATHER, EVENTS } from '../data/world';
import { RECIPES, RecipeDef } from '../data/recipes';
import { INGS } from '../data/ingredients';
import { SHOPS } from '../data/shops';
import { DISTRICT, districtAt } from '../world/layout';
import { STAT_MAX, hourOf } from '../sim/state';
import { jailLeft } from '../sim/police';
import { activeEvents, totalDebt, level, tier, hasMet, fixedLabel, lowStockCount, shortageLine, stockShortages, needsPrepCount, isStomach, stomachLeft, staminaRegenMul, staminaRegen, staminaDrain } from '../sim/rules';
/** Chú thích khi rê chuột: liệt kê từng món + nguyên liệu còn thiếu, kèm chợ nào bán. */
const lowchipTip = (g: Game) => {
  const l = stockShortages(g);
  if (!l.length) return '';
  return `data-tip="${esc(l.slice(0, 4).map((x) => `${x.name} còn ${x.left} ${x.unit}, cần ${x.need}"`).join(' · '))}"`;
};
import { stallHint } from '../game/stall';
import { openPanel } from './panels';
import * as PH from '../sim/phone';
import { applyLayout, editLayout } from './layout';
import { rankOf } from '../sim/gang';
import * as PUI from './phoneUI';

/** Các bảng người chơi mở bằng phím tắt — bấm lại đúng phím đó thì đóng (không áp cho bảng tự mở như tổng kết ngày). */
const TABS_CLOSE = ['bag', 'book', 'map', 'phone', 'settings', 'feedback'];

/**
 * NỘI DUNG NGĂN KÉO kiểu Android (lượt 73) — mỗi mục thay một nút nổi cũ.
 * `p` là mã bảng cho `UI.panel()`; riêng `threat` (đe doạ người lạ) và `stow` (cất gánh) là hành động,
 * `UI` xử lý riêng. Nút Đe doạ chỉ hiện khi bậc 4 trở lên — xem `androidGrid()`.
 */
interface DrawerItem { p: string; icon: string; label: string; tip: string; tone?: string; need?: 'threat' | 'phone' }
const ANDROID_GRID: { title: string; items: DrawerItem[] }[] = [
  { title: 'Việc thường dùng', items: [
    { p: 'bag', icon: 'bag', label: 'Túi đồ', tip: 'Nguyên liệu, món ăn, đồ nghề đang mang (Tab)' },
    { p: 'book', icon: 'book', label: 'Sổ tay', tip: 'Công thức, sổ sách, nợ, khách quen (B)' },
    { p: 'map', icon: 'map', label: 'Bản đồ', tip: 'Bản đồ thành phố — chạm một chỗ để ghim đường (M)' },
    { p: 'phone', icon: 'phone', label: 'Điện thoại', tip: 'Pin, danh bạ, tin nhắn, radio (P)', need: 'phone' },
  ] },
  { title: 'Băng đảng', items: [
    { p: 'threat', icon: 'threat', label: 'Đe doạ', tip: 'Đòi tiền / đồ của người gần nhất — bậc 4 trở lên', tone: 'red', need: 'threat' },
  ] },
  { title: 'Khác', items: [
    { p: 'stow', icon: 'box', label: 'Cất gánh', tip: 'Cất quầy/gánh vào ba lô' },
    { p: 'feedback', icon: 'note', label: 'Góp ý', tip: 'Gửi góp ý / báo lỗi cho người làm game (G)' },
    { p: 'settings', icon: 'gear', label: 'Cài đặt', tip: 'Đồ hoạ, cỡ chữ, âm thanh, sắp xếp nút' },
  ] },
];
/** Ngăn kéo đã lọc theo tình trạng ván: chỉ hiện Đe doạ khi bậc 4+, Điện thoại khi đã có máy. */
export function androidGrid(): { title: string; items: DrawerItem[] }[] {
  const g = ctx.g;
  const inGang = !!g?.gang;
  const rank = inGang && g ? rankOf(g).tier : 0;
  const hasPhone = !!g && !!g.phone;
  return ANDROID_GRID.map((sec) => ({ title: sec.title, items: sec.items.filter((it) => it.need === 'threat' ? inGang && rank >= 4 : it.need === 'phone' ? hasPhone : true) })).filter((s) => s.items.length);
}

const IC: Record<string, string> = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  hot: '<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2"/>',
  rain: '<path d="M7 15a4 4 0 010-8 5 5 0 019.6-1A4 4 0 0117 15z"/><path d="M9 18v2M15 18v2"/>', rain2: '<path d="M7 14a4 4 0 010-8 5 5 0 019.6-1A4 4 0 0117 14z"/><path d="M8 17l-1 4M12 17l-1 4M16 17l-1 4"/>',
  storm: '<path d="M7 14a4 4 0 010-8 5 5 0 019.6-1A4 4 0 0117 14"/><path d="M13 12l-3 5h3l-2 5"/>', wind: '<path d="M3 9h10a3 3 0 10-3-3M3 14h14a3 3 0 11-3 3M3 19h6"/>', cold: '<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"/>',
  moon: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>', cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>', bag: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2"/>',
  book: '<path d="M5 4h10a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h10M9 8h5"/>', map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>',
  download: '<path d="M12 4v10m0 0l-4-4m4 4l4-4M4 17v2a1 1 0 001 1h14a1 1 0 001-1v-2"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>', star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z"/>', starf: '<path fill="currentColor" d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z"/>',
  heart: '<path d="M12 20S4 15 4 9a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z"/>', home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', shop: '<path d="M4 10l1-5h14l1 5M5 10v10h14V10M10 20v-5h4v5M4 10h16"/>',
  box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>', tool: '<path d="M14 6a4 4 0 005 5l-9 9a2 2 0 01-3-3l9-9a4 4 0 00-2-2z"/>', knife: '<path d="M4 20l5-5M9 15L19 5c1 4-1 8-6 12z"/>',
  dish: '<path d="M3 12h18a9 9 0 01-18 0zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4"/>', fire: '<path d="M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>', flag: '<path d="M5 21V4M5 5h12l-2 4 2 4H5"/>',
  ball: '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/>', up: '<path d="M4 16l6-6 4 4 6-7M15 7h5v5"/>', down: '<path d="M4 8l6 6 4-4 6 7M15 17h5v-5"/>', bolt: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
  block: '<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>', rival: '<path d="M4 20V9l5-4 5 4v11M14 20v-7l3-2 3 2v7M2 20h20"/>', badge: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  pen: '<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/>', skull: '<path d="M6 16v-5a6 6 0 0112 0v5l-2 1v3H8v-3z"/><circle cx="9.5" cy="12" r="1"/><circle cx="14.5" cy="12" r="1"/>', angry: '<circle cx="12" cy="12" r="9"/><path d="M8 16c1.5-2 6.5-2 8 0M7 9l3 1.5M17 9l-3 1.5"/>',
  drop: '<path d="M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z"/>', sparkle: '<path d="M11 3l1.8 4.7L17 9.5l-4.2 1.8L11 16l-1.8-4.7L5 9.5l4.2-1.8zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14c1.5 2.5 6.5 2.5 8 0M9 9.5v.5M15 9.5v.5"/>', run: '<circle cx="15" cy="5" r="2"/><path d="M8 21l3-6-3-3 3-4 4 2 3 1M11 15l4 2 1 4M6 10l3-2"/>',
  hand: '<path d="M8 13V5a1.5 1.5 0 013 0v6V4a1.5 1.5 0 013 0v7V6a1.5 1.5 0 013 0v9c0 4-2 6-6 6s-6-3-7-7l-1-3c1-1 2-1 3 1z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pin: '<path d="M12 21s7-6 7-12a7 7 0 00-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>', arrow: '<path d="M12 3l7 9h-4v9H9v-9H5z" fill="currentColor"/>', check: '<path d="M5 12l5 5 9-10"/>',
  fist: '<path d="M5.2 12.4V9.6a1.5 1.5 0 013 0v1.6V6.8a1.5 1.5 0 013 0v4.4V7.4a1.5 1.5 0 013 0v6.4"/><path d="M14.2 8.2a1.5 1.5 0 013 0v5.2a6 6 0 01-6 6h-1.2a5.2 5.2 0 01-5.2-5.2v-1.6"/>', jump: '<path d="M12 20V6M6.5 11.5L12 5l5.5 6.5"/><path d="M5 21h14"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10.5 5.5h3M11 18.5h2"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  // Lượt 73: ba biểu tượng của giao diện Android + nút đe doạ.
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', threat: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M8.5 11h2M13.5 11h2M10 15c1.2-1.2 2.8-1.2 4 0"/>',
  drawer: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 13h10M7 16h6"/>', note: '<path d="M4 4h16v12H9l-5 4z"/><path d="M8 8h8M8 12h5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.5"/>', chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
};
export const ic = (n: string) => `<svg class="ic" viewBox="0 0 24 24">${IC[n] ?? IC.info}</svg>`;
/** k sao đặc + (5−k) sao rỗng, vẽ bằng SVG để máy nào cũng hiện đúng. */
export const starsHtml = (k: number) => ic('starf').repeat(clamp(Math.round(k), 0, 5)) + ic('star').repeat(5 - clamp(Math.round(k), 0, 5));
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = '', parent?: HTMLElement): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; parent?.appendChild(e); return e; }
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

const iconCache = new Map<string, string>();
/** Biểu tượng món ăn vẽ bằng canvas (dùng trong bong bóng gọi món và thực đơn). */
export function dishIcon(r: RecipeDef): string {
  let u = iconCache.get(r.id); if (u) return u;
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d')!, hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
  const layers = r.finish.find((s) => s.t === 'assemble' || s.t === 'tron') as any, cols: number[] = layers ? layers.layers.map((l: any) => l.col ?? INGS[l.ing]?.c ?? 0xd9a05a) : Object.keys(r.ings).slice(0, 3).map((k) => INGS[k].c);
  const main = hex(cols[0] ?? 0xd9a05a), top = hex(cols[1] ?? cols[0] ?? 0x3fae5a), acc = hex(cols[2] ?? 0x3fae5a);
  g.lineWidth = 4; g.strokeStyle = '#3b2a1e'; g.lineJoin = 'round';
  const v = r.vessel;
  if (v === 'bowl') { g.fillStyle = main; g.beginPath(); g.ellipse(48, 46, 32, 12, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = top; g.beginPath(); g.ellipse(42, 42, 14, 6, -0.3, 0, 7); g.fill(); g.fillStyle = acc; g.beginPath(); g.ellipse(58, 44, 8, 4, 0.4, 0, 7); g.fill(); g.fillStyle = '#fbfaf5'; g.beginPath(); g.moveTo(14, 48); g.quadraticCurveTo(20, 84, 48, 84); g.quadraticCurveTo(76, 84, 82, 48); g.quadraticCurveTo(48, 62, 14, 48); g.fill(); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3; for (const x of [34, 48, 62]) { g.beginPath(); g.moveTo(x, 30); g.quadraticCurveTo(x + 6, 20, x, 12); g.stroke(); } }
  else if (v === 'plate' || v === 'paper' || v === 'box') { g.fillStyle = v === 'plate' ? '#fbfaf5' : '#f3e6c8'; g.beginPath(); if (v === 'plate') g.ellipse(48, 60, 40, 18, 0, 0, 7); else g.roundRect(10, 44, 76, 34, 6); g.fill(); g.stroke(); g.fillStyle = main; g.beginPath(); g.ellipse(40, 52, 22, 14, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = top; g.beginPath(); g.ellipse(62, 54, 14, 9, 0.3, 0, 7); g.fill(); g.stroke(); g.fillStyle = acc; g.beginPath(); g.ellipse(48, 44, 9, 5, -0.4, 0, 7); g.fill(); }
  else if (v === 'bread' || v === 'bun') { g.fillStyle = '#d9a05a'; g.beginPath(); if (v === 'bread') g.ellipse(48, 56, 40, 16, -0.25, 0, 7); else g.ellipse(48, 62, 30, 12, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = top; g.beginPath(); g.ellipse(48, 48, v === 'bread' ? 32 : 30, 7, v === 'bread' ? -0.25 : 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = acc; g.beginPath(); g.ellipse(50, 44, 26, 5, v === 'bread' ? -0.25 : 0, 0, 7); g.fill(); g.fillStyle = '#e9b56a'; g.beginPath(); if (v === 'bread') g.ellipse(46, 38, 36, 12, -0.25, Math.PI, 7); else g.ellipse(48, 40, 30, 20, 0, Math.PI, 7); g.fill(); g.stroke(); }
  else if (v === 'cup' || v === 'glass') { g.fillStyle = main; g.beginPath(); g.moveTo(28, 24); g.lineTo(34, 84); g.lineTo(62, 84); g.lineTo(68, 24); g.closePath(); g.fill(); g.stroke(); g.fillStyle = top; g.fillRect(31, 26, 34, 14); g.strokeStyle = '#3b2a1e'; g.beginPath(); g.moveTo(28, 24); g.lineTo(68, 24); g.stroke(); g.strokeStyle = '#d9463c'; g.lineWidth = 5; g.beginPath(); g.moveTo(54, 30); g.lineTo(64, 6); g.stroke(); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(38, 46, 9, 9); g.fillRect(50, 58, 9, 9); }
  else { g.fillStyle = '#fbfaf0'; g.beginPath(); g.roundRect(12, 40, 72, 22, 11); g.fill(); g.stroke(); g.fillStyle = top; g.fillRect(24, 44, 48, 6); g.fillStyle = acc; g.fillRect(30, 52, 36, 5); }
  u = c.toDataURL(); iconCache.set(r.id, u); return u;
}

interface Att { e: HTMLElement; n?: Npc; p?: { x: number; y: number; z: number }; dy: number; life: number; rise: number; kind: 'bub' | 'ord' | 'flt' | 'lab'; w?: number; h?: number; sx?: number; sy?: number; }
const _v = new THREE.Vector3();
export class UI {
  root = document.getElementById('ui')!; world: HTMLElement; private atts: Att[] = []; private hudT = 0; private E: Record<string, HTMLElement> = {};
  private dlgOpen = false; private prevMode = 'play'; modalName = ''; onCookBtn: ((id: string, down: boolean) => void) | null = null; onCookSlide: ((v: number) => void) | null = null;
  private labels: Att[] = []; private gradeT = 0; private fpsN = 0; private fpsT = 0; fpsVal = 60; private lastMs = performance.now(); private worstMs = 0; /** khung hình chậm nhất (ms) trong nửa giây vừa qua */ hitch = 0; private lastCash = -1; private questMin = false; private em = 14; private sliderV = 0.4; private tipEl: HTMLElement | null = null;
  constructor() {
    const R = this.root, E = this.E, add = (id: string, html = '', cls = '') => { const e = el('div', cls, html, R); e.id = id; E[id] = e; return e; };
    this.world = add('world');
    // ba chip giờ – thời tiết – chỗ đang đứng nằm chung một hàng cho gọn (hẹp quá thì tự xuống dòng)
    add('hud-tl', `<div class="row"><span class="chip" id="clock" data-tip="Giờ trong ngày — một ngày trong game dài khoảng 24 phút thật"></span><span class="chip" id="wx" data-tip="Thời tiết hôm nay"></span><span class="chip" id="place" data-tip="Bạn đang đứng ở khu nào"></span></div><div class="row"><span class="chip danger hide" id="jailclock" data-tip="Thời gian còn lại trong buồng tạm giữ"></span></div><div id="stats"></div>`);
    add('hud-tr', `<div class="row"><span class="chip" id="rep"></span><span class="chip" id="money"></span></div><div class="row"><span class="chip hide" id="wanted" data-tip="Mức bị để ý — càng cao công an càng hay gọi lại hỏi giấy tờ"></span><span class="chip hide" id="debt" data-tip="Tổng nợ và hạn trả gần nhất"></span><span class="chip" id="fps" data-tip="Khung hình mỗi giây và số lệnh vẽ"></span></div>`);
    // Hàng bảy nút nằm RIÊNG, không lồng trong #hud-tr nữa (lượt 75): trên màn dọc khối đó xếp cột nên hàng nút
    // đè lên chính các thanh chỉ số của mình (ảnh probe `tmp87`: chỉ số bị nút che). Giờ nó là phần tử riêng,
    // CSS đặt ở góc phải dưới khối chỉ số.
    add('menub', `<div class="row"><button class="ib hide" id="stowb" title="Cất gánh vào ba lô">${ic('box')}</button><button class="ib" data-p="feedback" data-tip="Góp ý / báo lỗi — gửi cho người làm game, xem lại các góp ý đã gửi (G)">${ic('note')}<span class="dot hide" id="fbdot"></span></button><button class="ib" data-p="bag" data-tip="Túi đồ — nguyên liệu, món ăn, đồ nghề đang mang (Tab)">${ic('bag')}<span class="dot hide" id="bagdot"></span></button><button class="ib" data-p="book" data-tip="Sổ tay — công thức, sổ sách, nợ và khách quen (B)">${ic('book')}</button><button class="ib hide" id="phoneb" data-p="phone" data-tip="Điện thoại — pin, danh bạ, tin nhắn, radio (P)">${ic('phone')}<span class="dot hide" id="phonedot"></span></button><button class="ib" data-p="map" data-tip="Bản đồ thành phố — chạm một chỗ để ghim đường đi (M)">${ic('map')}</button><button class="ib" data-p="settings" data-tip="Cài đặt — đồ hoạ, cỡ chữ, âm thanh, sắp xếp nút">${ic('gear')}</button></div>`);
    add('quest', '<div class="qh"><small>MỤC TIÊU</small><button class="qmin" id="qmin" data-tip="Thu gọn / mở lại ô mục tiêu">–</button></div><span></span>'); add('way', '', 'chip hide'); add('events'); add('cross'); add('focus'); add('stam', '<b></b>', 'hide');
    add('act', `<button class="alt hide"></button><button class="main dim">${ic('hand')}</button>`); add('runb', `<button class="run" data-tip="Chạy nhanh / đi bộ — chạm để bật tắt, hoặc giữ Shift trên máy tính"><i class="rl">ĐI</i>${ic('run')}</button>`);
    add('act2', `<button class="hit" data-tip="Đấm — phím F">${ic('fist')}</button><button class="jump" data-tip="Nhảy — phím Space">${ic('jump')}</button>`);
    // ── Giao diện kiểu ANDROID (lượt 73) ─────────────────────────────────────────
    // Thanh trên cùng: giờ · tiền · ☰. Bấm ☰ trượt ra ngăn kéo có đủ mục của bảy nút nổi cũ, cộng nút
    // ĐE DOẠ (chỉ hiện khi bậc 4+). Cách này gọn hơn hẳn kiểu cũ — màn hình 390×844 của điện thoại dọc
    // trước đây bị bảy nút chiếm gần nửa bề ngang.
    add('topbar', `<button class="tb-l" id="tbmoney" data-tip="Tiền mặt đang có — chạm để mở sổ thu chi">0₫</button>
      <span class="tb-c" id="tbtime"></span>
      <button class="tb-r" id="tbburger" data-tip="Mở ngăn kéo: túi đồ, sổ tay, bản đồ, điện thoại, cài đặt">${ic('menu')}</button>`);
    add('drawer', `<div class="scrim" id="dscrim"></div><div class="sheet" id="dsheet">
      <div class="dh"><b>NGĂN KÉO</b><button class="x" id="dclose">${ic('x')}</button></div>
      <div class="dg" id="dgrid"></div></div>`, 'hide');
    add('tip', '', 'tip hide');
    add('stick', '<i></i>', 'hide'); add('cart', '', 'chip hide'); add('stallchip', '', 'chip hide'); add('toasts');
    add('cook', `<button class="btn small red quit">${ic('x')} Bỏ dở</button><div class="top"><div class="title"></div><div class="steps"></div><div class="hint"></div><div class="prog hide"><div class="meter"><div class="z"></div><div class="v"></div></div><small></small></div></div><div class="heat hide"><small>LỬA</small><div class="meter"><div class="z"></div><div class="v"></div><div class="n"></div></div></div><div class="slider hide"><i>LỬA</i></div><div class="card hide"></div><div class="custom hide"></div><div class="btns"></div>`, 'hide');
    add('grade', '', 'hide'); add('dlg', '', 'hide'); add('fade'); add('hitflash'); add('zzz', '', 'hide'); add('modal', '', 'hide'); add('menu', '', 'hide'); add('load', 'Đang dựng thành phố…<small>Gánh Hàng Đường Phố</small>'); add('rotate', 'Hãy xoay ngang điện thoại để chơi thoải mái hơn.<br><br><button class="btn" id="rotok">Cứ chơi dọc</button>', ctx.set?.portraitOk ? '' : 'want');
    for (const id of ['clock', 'wx', 'place', 'jailclock', 'stats', 'rep', 'money', 'bagdot', 'debt', 'fps', 'stowb', 'wanted', 'phoneb', 'phonedot']) E[id] = document.getElementById(id)!;
    E.stowb.onclick = () => { if (ctx.mode === 'play') ctx.stall.stow(); };
    E.stats.innerHTML = ([['dish', 'hunger', 'Độ no', 'no bụng — tụt thì đói, kiệt sức'], ['drop', 'thirst', 'Nước', 'khát — tụt thì khô cổ, dễ cảm'], ['bolt', 'energy', 'Năng lượng', 'sức lực — tụt thì đi chậm, ngất được'], ['heart', 'health', 'Sức khoẻ', 'máu — tụt vì bệnh, bị đánh, ngất'], ['sparkle', 'hygiene', 'Sạch sẽ', 'tắm rửa — bẩn thì khách chê'], ['smile', 'mood', 'Vui vẻ', 'tinh thần — thấp thì nấu kém, khách bỏ đi']] as const)
      .map(([i, k, t, note]) => `<div class="stat" data-k="${k}" data-title="${t}" data-note="${note}" data-tip="${t} (0/${STAT_MAX}): ${note}">${ic(i)}<i><b></b></i></div>`).join('');
    // Nhớ lựa chọn: bấm "Cứ chơi dọc" một lần là lần sau mở game ở màn dọc không bị chặn nữa
    // (trước đây tải lại trang là lớp phủ hiện lại và che mất nút Chơi mới / Chơi tiếp).
    document.getElementById('rotok')!.onclick = () => { E.rotate.classList.remove('want'); ctx.set.portraitOk = true; saveSettings(); };
    // Gợi ý khi rê chuột (máy tính) hoặc chạm (điện thoại): hiện số liệu và giải thích ngay dưới biểu tượng.
    const tip = E.tip;
    const hideTip = () => { this.tipEl = null; tip.classList.add('hide'); };
    const showTip = (el: HTMLElement) => {
      const t = el.dataset.tip; if (!t) return;
      this.tipEl = el;
      const r = el.getBoundingClientRect();
      tip.textContent = t; tip.classList.remove('hide');
      const half = Math.max(90, tip.offsetWidth / 2 + 8);
      tip.style.left = Math.round(Math.min(Math.max(r.left + r.width / 2, half), Math.max(half, window.innerWidth - half))) + 'px';
      const below = r.bottom + 6;
      if (below > window.innerHeight - 70) { tip.style.top = Math.round(r.top - 6) + 'px'; tip.style.transform = 'translate(-50%, -100%)'; }
      else { tip.style.top = Math.round(below) + 'px'; tip.style.transform = 'translate(-50%, 0)'; }
    };
    const tipTarget = (e: Event) => ((e.target as HTMLElement)?.closest('[data-tip]') as HTMLElement | null);
    R.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const el = tipTarget(e); if (el) showTip(el); else hideTip(); });
    R.addEventListener('pointerout', (e) => { if (e.pointerType !== 'mouse') return; const next = (e.relatedTarget as HTMLElement | null)?.closest?.('[data-tip]'); if (!next) hideTip(); });
    // Chạm vào biểu tượng: hiện gợi ý và GIỮ lại; chạm lại đúng biểu tượng đó thì tắt.
    // Trước đây gợi ý tự tắt sau 2,8 giây nên vừa đọc tới nửa câu là nó biến mất.
    R.addEventListener('pointerdown', (e) => {
      const el = tipTarget(e); if (!el) { hideTip(); return; }
      if (this.tipEl === el && !tip.classList.contains('hide')) { hideTip(); return; }
      showTip(el);
    });
    window.addEventListener('pointerdown', (e) => { if (!tipTarget(e)) hideTip(); });
    // LƯỢT 75 (lỗi người chơi báo “menu mới không chơi được trên điện thoại”): bộ bắt click chung này quét
    // `[data-p]` trên CẢ #ui, mà nút trong ngăn kéo cũng mang `data-p`. Trên điện thoại, cú chạm vào nút ngăn
    // kéo vừa mở bảng qua `dgrid.onclick`, vừa nổi bọt lên đây → `panel()` gọi lần hai với `modalName` đã bằng
    // chính nó ⇒ rơi vào nhánh “bấm lại phím tắt thì ĐÓNG bảng”. Người chơi thấy: chạm Túi đồ, bảng hiện ra rồi
    // biến mất ngay, menu như không ăn. Ngăn kéo tự xử lý cú chạm của nó ⇒ bỏ hẳn nó ra khỏi bộ bắt chung.
    R.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const b = t.closest('[data-p]') as HTMLElement | null;
      if (!b || b.closest('#drawer') || ctx.mode !== 'play') return;
      ctx.sound.play('ui'); this.panel(b.dataset.p!);
    });
    const main = E.act.querySelector('.main') as HTMLElement, alt = E.act.querySelector('.alt') as HTMLElement, run = E.runb.querySelector('.run') as HTMLElement;
    main.onclick = () => ctx.interact.trigger(); alt.onclick = () => ctx.interact.triggerAlt(); run.onclick = () => {
      const inp = ctx.input; inp.runLock = !inp.runLock; run.classList.toggle('on', inp.runLock);
      // Nút không có chữ nên trước đây người chơi không biết đây là công tắc. Giờ có nhãn ĐI/CHẠY và lần bật đầu tiên có nhắc.
      (run.querySelector('.rl') as HTMLElement).textContent = inp.runLock ? 'CHẠY' : 'ĐI';
      run.dataset.tip = inp.runLock ? 'Đang chạy nhanh — chạm để về đi bộ' : 'Đang đi bộ — chạm để chạy nhanh';
      if (inp.runLock && !ctx.set.ui.runTip) { ctx.set.ui.runTip = true; saveSettings(); this.toast({ text: 'Bật chạy: đẩy cần ảo mạnh hơn một chút là chạy. Chạm lại nút để về đi bộ.', kind: 'info' }); }
    };
    const hitB = E.act2.querySelector('.hit') as HTMLElement, jumpB = E.act2.querySelector('.jump') as HTMLElement;
    // Nhảy/đấm phải ăn ngay lúc CHẠM, và không để cú chạm rơi xuống canvas.
    // Trước đây dùng `click`: ngón thứ hai chạm nút trong lúc đang giữ cần ảo thì trình duyệt
    // huỷ cử chỉ (pointercancel) nên `click` không bao giờ phát — vừa không nhảy, vừa mất cần ảo.
    const tapBtn = (b: HTMLElement, fn: () => void) => {
      // đặt thẳng bằng JS chứ không chỉ dựa vào CSS: #ui có pointer-events:none nên thiếu dòng này
      // là ngón tay xuyên qua nút, rơi xuống canvas và cướp mất cần ảo đang giữ.
      b.style.pointerEvents = 'auto'; b.style.touchAction = 'none';
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
    };
    tapBtn(hitB, () => ctx.acts.punch());
    tapBtn(jumpB, () => ctx.acts.jump());
    // ── Giao diện Android: thanh trên cùng + ngăn kéo (lượt 73) ──────────────────
    const tbMoney = document.getElementById('tbmoney') as HTMLElement, tbTime = document.getElementById('tbtime') as HTMLElement;
    const tbb = document.getElementById('tbburger') as HTMLElement;
    tbMoney.onclick = () => { if (ctx.mode === 'play') this.panel('book'); };
    // Nút ☰ mở ngăn kéo; mỗi mục là một nút thật, to bằng ngón tay (44 px) — kiểu Android.
    const drawer = this.E.drawer, dsheet = document.getElementById('dsheet') as HTMLElement, dclose = document.getElementById('dclose') as HTMLElement;
    const dgrid = document.getElementById('dgrid') as HTMLElement;
    const dscrim = document.getElementById('dscrim') as HTMLElement;
    // Lượt 73 (lỗi tự bắt bằng probe): `closeDrawer` hẹn 190 ms sau mới thêm lớp .hide để kịp chạy hiệu ứng
    // trượt ra. Nếu người chơi bấm ☰ lại ngay trong 190 ms đó, bộ hẹn CŨ vẫn nổ và giấu ngăn kéo vừa mở
    // (ảnh `a73-3` chụp đúng lúc này: ngăn kéo mở trong DOM nhưng màn hình trống, và toạ độ nút ra [0,0]).
    // Nay giữ mã bộ hẹn và huỷ nó mỗi lần mở.
    let hideT = 0;
    const closeDrawer = () => { drawer.classList.remove('on'); clearTimeout(hideT); hideT = window.setTimeout(() => drawer.classList.add('hide'), 190); };
    this.closeDrawer = closeDrawer;
    dclose.onclick = closeDrawer; dscrim.onclick = closeDrawer;
    const openDrawer = () => {
      clearTimeout(hideT);
      dgrid.innerHTML = androidGrid().map((g) => g.items.length ? `<div class="dsec">${g.title ? `<h4>${g.title}</h4>` : ''}<div class="drow">${g.items.map((it) => `<button class="dbtn${it.tone ? ' ' + it.tone : ''}" data-p="${it.p}" data-tip="${it.tip}">${ic(it.icon)}<span>${it.label}</span></button>`).join('')}</div></div>` : '').join('');
      drawer.classList.remove('hide'); void drawer.offsetWidth; drawer.classList.add('on');
      ctx.sound.play('ui');
    };
    tbb.onclick = openDrawer;
    dgrid.onclick = (e) => {
      const b = (e.target as HTMLElement).closest('[data-p]') as HTMLElement | null;
      if (!b) return;
      e.stopPropagation();          // đừng để bộ bắt `[data-p]` chung nhận lại cú chạm này (xem ghi chú ở trên)
      const p = b.dataset.p!;
      closeDrawer();
      ctx.sound.play('ui');
      if (p === 'threat') { setTimeout(() => ctx.acts.threat(), 210); return; }
      if (p === 'stow') { ctx.stall.stow(); return; }
      // 210 ms sau mới mở bảng (để ngăn kéo trượt ra hết) — đo lại chế độ lúc đó: người chơi có thể vừa bị
      // hộp thoại khác chen ngang, và bấm vào bảng đang mở thì phải đóng chứ không mở lại.
      setTimeout(() => {
        if (ctx.mode !== 'play') return;
        if (this.modalName === p) { this.closePanel(); return; }
        this.panel(p);
      }, 210);
    };
    this.applyAndroid();
    const qmin = document.getElementById('qmin')!;
    const toggleQuest = () => { this.questMin = !this.questMin; E.quest.classList.toggle('min', this.questMin); qmin.textContent = this.questMin ? '+' : '–'; };
    qmin.onclick = (e) => { e.stopPropagation(); toggleQuest(); };
    E.quest.onclick = (e) => { if ((e.target as HTMLElement).closest('.qmin')) return; toggleQuest(); };
    E.events.onclick = (e) => { if ((e.target as HTMLElement).closest('#lowchip')) ctx.ui.panel('report'); };
    E.cart.onclick = () => { const c = ctx.acts.cart; if (c) { const v = ctx.npcs.fixed.get(c.shop); if (v) ctx.acts.way = { x: v.x, z: v.z, name: 'Tính tiền: ' + SHOPS[c.shop].name }; } };
    E.stallchip.onclick = () => { const s = ctx.g.stall; if (s.where === 'placed' || s.where === 'home') ctx.acts.way = { x: s.x, z: s.z, name: 'Quầy của bạn' }; };
    // lớp nấu ăn
    // "Bỏ dở" huỷ cả mẻ đang nấu → bấm lần đầu chỉ đổi nhãn thành "Chắc chưa?", bấm lần hai mới bỏ.
    const C = E.cook, quit = C.querySelector('.quit') as HTMLElement; let quitT = 0;
    const QUIT_HTML = `${ic('x')} Bỏ dở`, QUIT_ASK = `${ic('x')} Chắc chưa?`;
    quit.onclick = () => {
      if (!quit.dataset.arm) {
        quit.dataset.arm = '1'; quit.innerHTML = QUIT_ASK;
        quitT = window.setTimeout(() => { delete quit.dataset.arm; quit.innerHTML = QUIT_HTML; }, 3000);
        return;
      }
      clearTimeout(quitT); delete quit.dataset.arm; quit.innerHTML = QUIT_HTML; this.onCookBtn?.('quit', true);
    };
    C.querySelector('.btns')!.addEventListener('pointerdown', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) { e.preventDefault(); this.onCookBtn?.(b.dataset.id!, true); } });
    const sl = C.querySelector('.slider') as HTMLElement, setS = (e: PointerEvent) => { const r = sl.getBoundingClientRect(), v = clamp(1 - (e.clientY - r.top) / r.height); this.sliderV = v; (sl.firstElementChild as HTMLElement).style.bottom = v * 100 + '%'; this.onCookSlide?.(v); };
    sl.addEventListener('pointerdown', (e) => { sl.setPointerCapture(e.pointerId); setS(e); }); sl.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') setS(e); });
    this.applyTouchBtns();
    applyLayout(); window.addEventListener('resize', () => applyLayout()); window.addEventListener('orientationchange', () => setTimeout(applyLayout, 250));
    // Luật vừa đổi trạng thái (mở/đóng bán, khách vào, chi nhánh…) → vẽ lại bảng đang mở để nút và số liệu khớp thật.
    const live = (n: string) => { if (this.modalName === n) this.reopenPanel(n); };
    bus.on('ui', (what?: string) => { if (what === 'stall' || what === 'branch') { live('phone'); live('stall'); live('branch'); live('report'); } });
    bus.on('toast', (t) => this.toast(t)); bus.on('cash', () => { E.money.classList.remove('bump'); void E.money.offsetWidth; E.money.classList.add('bump'); });
    ctx.input.onStick = (on, ox, oy, dx, dy) => { const s = E.stick; s.classList.toggle('hide', !on); if (on) { s.style.left = ox + 'px'; s.style.top = oy + 'px'; (s.firstElementChild as HTMLElement).style.transform = `translate(${dx}px,${dy}px)`; } };
    ctx.input.onKey = (k) => {
      // Đang mở lời thoại: phím nào cũng để chọn câu trả lời.
      if (this.dlgOpen) {
        if (k === 'e' || k === 'f' || k === ' ' || k === 'enter') (E.dlg.querySelector('.btn:not(.off)') as HTMLElement)?.click();
        else if (k >= '1' && k <= '9') (E.dlg.querySelectorAll('.btn')[+k - 1] as HTMLElement)?.click();
        return;
      }
      if (ctx.anim?.active) {
        if (k === ' ' || k === 'e' || k === 'enter') this.onCookBtn?.('b0', true);
        else if (k >= '1' && k <= '9') this.onCookBtn?.('b' + (+k - 1), true);
        else if (k === 'escape') ctx.anim.stop();
        return;
      }
      // Đang mở điện thoại: phím cứng của máy dùng luôn bàn phím (▲▼ chọn, Enter mở, Esc lùi).
      if (this.modalName === 'phone' && ['arrowup', 'arrowdown', 'w', 's', 'enter', 'escape', 'e'].includes(k)) {
        const P = PUI.phoneView();
        if (k === 'escape') { if (P.app === 'home') this.closePanel(); else { PUI.phoneKey('home'); this.reopenPanel('phone'); } }
        else if (k === 'arrowup' || k === 'w') { PUI.phoneKey('up'); this.reopenPanel('phone'); }
        else if (k === 'arrowdown' || k === 's') { PUI.phoneKey('down'); this.reopenPanel('phone'); }
        else { PUI.phoneKey('ok'); this.reopenPanel('phone'); }
        return;
      }
      if (k === 'e' || k === 'enter') ctx.interact.trigger();
      else if (k === 'f') ctx.acts.punch();
      // Lượt 73: phím T đe doạ người gần nhất (chỉ ăn khi đã là bậc 4 trở lên — `acts.threat` tự báo).
      else if (k === 't') ctx.acts.threat();
      else if (k === ' ') ctx.acts.jump();
      else if (k === 'r') ctx.interact.triggerAlt();
      else if (ctx.mode === 'play' && (k === 'tab' || k === 'i')) this.panel('bag');
      else if (ctx.mode === 'play' && k === 'm') this.panel('map');
      else if (ctx.mode === 'play' && k === 'b') this.panel('book');
      // Lượt 70: G mở bảng Góp ý / báo lỗi (nút cũng nằm trên HUD, cạnh Túi đồ).
      else if (ctx.mode === 'play' && k === 'g') this.panel('feedback');
      else if (ctx.mode === 'play' && k === 'p') this.panel('phone');
      else if (ctx.mode === 'play' && k === 'v') this.switchView();
      else if (k === 'escape') { if (this.modalName) this.closePanel(); else if (ctx.mode === 'play') this.panel('settings'); }
    };
  }
  // ── Giao diện kiểu Android (lượt 73) ─────────────────────────────────────────
  /**
   * Bật/tắt giao diện Android. Bật thì: hiện thanh trên cùng (#topbar), giấu hàng bảy nút nổi (#menub) và
   * gom chúng vào ngăn kéo (#drawer); giấu luôn chip chỉ số thời tiết để thanh trên cùng không bị chồng.
   * Các nút còn lại (tương tác, chạy, đấm, nhảy, cần ảo) giữ nguyên — đó là phần chơi, không phải phần menu.
   */
  closeDrawer: () => void = () => {};
  applyAndroid() {
    const on = !!ctx.set?.android;
    this.root.classList.toggle('android', on);
    const tb = this.E.topbar, mb = this.E.menub;
    // Trong cảnh (root có lớp .cooking) thì thanh trên cùng vẫn phải ẩn, dù vừa mới bật Android.
    if (tb) tb.classList.toggle('hide', !on || this.root.classList.contains('cooking'));
    if (mb) mb.classList.toggle('hide', on);
    if (!on && this.E.drawer) { this.E.drawer.classList.add('hide'); this.E.drawer.classList.remove('on'); }
  }
  /** Vẽ lại thanh trên cùng: đồng hồ, tiền, và chip mức bị để ý (chỉ khi bị để ý). */
  private paintAndroid(g: Game) {
    const tb = this.E.topbar; if (!tb || tb.classList.contains('hide')) return;
    const t = document.getElementById('tbtime'), m = document.getElementById('tbmoney');
    if (t) t.innerHTML = `Ngày ${g.day + 1} · ${hhmm(g.min)}`;
    if (m) m.textContent = money(g.cash);
    const bur = document.getElementById('tbburger');
    if (bur) bur.classList.toggle('alert', g.wanted >= 45);
  }
  /** Đổi góc nhìn thứ nhất / thứ ba (phím V hoặc nút trong Cài đặt). */
  switchView() {
    const third = ctx.player.toggleView(); saveSettings();
    bus.emit('toast', { text: third ? 'Góc nhìn thứ ba: bạn thấy được quần áo, kiểu tóc của mình.' : 'Về góc nhìn thứ nhất.', kind: 'info', icon: 'eye' });
    bus.emit('ui', 'view');
  }
  $(id: string) { return this.E[id]; }
  /** Áp lại cỡ giao diện và vị trí nút (sau khi đổi cài đặt). */
  layout() { applyLayout(); }
  /**
   * Ô MỤC TIÊU nằm giữa hai khối HUD. Ở cửa sổ hẹp (PC 1280–1440, điện thoại ngang nhỏ) hai khối đó rộng ra
   * tới mức ô mục tiêu đè lên thanh chỉ số. Đo thật rồi đẩy nó xuống dưới HUD khi không đủ chỗ,
   * và dời các chip hướng đi / sự kiện xuống theo. Chỉ tính lại khi kích thước đổi hoặc HUD đổi chiều cao.
   */
  private fitQuest() {
    const E = this.E, W = window.innerWidth, q = E.quest;
    const tl = E['hud-tl'].getBoundingClientRect(), tr = E['hud-tr'].getBoundingClientRect();
    const hudBottom = Math.round(Math.max(tl.bottom, tr.bottom)), half = q.offsetWidth / 2, cx = W / 2;
    const clash = cx - half < tl.right + 6 || cx + half > tr.left - 6;
    // Màn dọc đã có luật riêng trong CSS (ô mục tiêu nằm dưới hàng nút) nên không áp ở đây.
    const low = clash && W > window.innerHeight;
    // Chỉ ghi style khi cần: ghi mỗi khung hình sẽ làm trình duyệt tính lại bố cục liên tục.
    const top = low ? hudBottom + 5 + 'px' : '';
    if (this.root.style.getPropertyValue('--q-top') !== top) this.root.style.setProperty('--q-top', top);
    if (this.root.classList.contains('qlow') !== low) this.root.classList.toggle('qlow', low);
  }
  /** Máy tính (chuột + bàn phím) thì ẩn bốn nút cảm ứng; người chơi bật lại được trong Cài đặt. */
  applyTouchBtns() { this.root.classList.toggle('no-touch', !ctx.set.touchBtns); }
  /** Mở màn hình cho người chơi tự xếp vị trí và độ lớn các nút. Game tạm dừng nhận điều khiển trong lúc xếp. */
  editLayout() {
    this.closePanel(); this.closeDialog(); ctx.mode = 'panel'; ctx.input.reset();
    editLayout(() => { ctx.mode = 'play'; bus.emit('toast', { text: 'Đã lưu cách xếp nút.', kind: 'good' }); });
  }
  loading(t: string | null) { this.E.load.classList.toggle('hide', t === null); if (t) this.E.load.firstChild!.textContent = t; }
  toast(t: Toast) {
    const box = this.E.toasts;
    // Gộp: trên điện thoại 4–5 thông báo cùng lúc dựng thành một mảng cao 200 px ngay giữa tầm nhìn.
    // Chỉ giữ 2 cái gần nhất — cái cũ biến ngay, không phải chờ hết 3,6 giây.
    while (box.children.length >= 2) box.firstElementChild!.remove();
    const e = el('div', 'toast ' + (t.kind ?? 'info'), (t.icon ? ic(t.icon) : '') + `<span>${esc(t.text)}</span>`, box);
    setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 320); }, t.long ? 6500 : 3600);
  }
  // ───────── phần tử bám theo thế giới 3D ─────────
  private att(kind: Att['kind'], cls: string, html: string, n: Npc | undefined, p: Att['p'], dy: number, life: number, rise = 0): Att { const a: Att = { e: el('div', cls, html, this.world), n, p, dy, life, rise, kind }; this.atts.push(a); return a; }
  say(n: Npc, text: string, secs = 3) { this.unsay(n); this.att('bub', 'bub', esc(text), n, undefined, 0.12, secs); }
  unsay(n: Npc) { for (const a of this.atts) if (a.n === n && a.kind === 'bub') a.life = 0; }
  order(n: Npc, rid: string, count: number) { this.unorder(n); const r = RECIPES[rid]; this.att('ord', 'ord', `<img src="${dishIcon(r)}" alt=""><span>${count > 1 ? count + '× ' : ''}${esc(r.short)}</span><i><b style="width:100%"></b></i>`, n, undefined, 0.1, 1e9); }
  unorder(n: Npc) { for (const a of this.atts) if (a.n === n && a.kind === 'ord') a.life = 0; }
  patience(n: Npc, f: number) { const a = this.atts.find((x) => x.n === n && x.kind === 'ord'); if (!a) return; (a.e.querySelector('b') as HTMLElement).style.width = clamp(f) * 100 + '%'; a.e.classList.toggle('hurry', f < 0.3); }
  float(text: string, at: Npc | { x: number; y: number; z: number }, kind = 'info') {
    const isN = (at as Npc).rig !== undefined;
    // Chữ nổi ở cùng một chỗ (bới thùng rác, nhặt ve chai…) thì xếp LÊN NHAU chứ không đè lên nhau:
    // đếm xem còn bao nhiêu dòng đang bay ngay tại đây rồi nâng dòng mới lên trên.
    let stack = 0;
    if (!isN) { const p = at as { x: number; y: number; z: number };
      for (const q of this.atts) if (q.kind === 'flt' && q.life > 0 && q.p && dist2(q.p.x, q.p.z, p.x, p.z) < 0.4) stack++; }
    this.att('flt', 'flt ' + kind, esc(text), isN ? (at as Npc) : undefined, isN ? undefined : (at as any), (isN ? 0.45 : 0) + stack * 0.34, 1.5, 0.6);
  }
  floatAt(text: string, p: THREE.Vector3, kind = 'info') { this.att('flt', 'flt ' + kind, esc(text), undefined, { x: p.x, y: p.y, z: p.z }, 0, 1.1, 0.25); }
  stars(n: Npc, s: number) { const k = Math.round(s); this.att('flt', 'flt stars', starsHtml(k), n, undefined, 0.75, 2, 0.4); }
  private place(a: Att, dt: number): boolean {
    a.life -= dt; if (a.life <= 0 || (a.n && a.n.state === 'gone')) { a.e.remove(); return false; }
    const cam = ctx.camera; let x: number, y: number, z: number;
    if (a.n) { x = a.n.x; y = a.n.y + a.n.rig.headY + a.dy; z = a.n.z; } else { x = a.p!.x; y = a.p!.y + a.dy; z = a.p!.z; }
    if (a.rise) a.dy += a.rise * dt;
    _v.set(x, y, z).project(cam);
    const far = dist2(x, z, cam.position.x, cam.position.z) > (a.kind === 'ord' ? 30 * 30 : 20 * 20);
    if (_v.z > 1 || far || Math.abs(_v.x) > 1.2 || Math.abs(_v.y) > 1.2) { a.e.style.visibility = 'hidden'; return true; }
    let sx = (_v.x * 0.5 + 0.5) * window.innerWidth, sy = (-_v.y * 0.5 + 0.5) * window.innerHeight;
    if (a.kind === 'bub' || a.kind === 'ord') {
      // khách đứng sát quầy thì đầu chạm mép trên màn hình: giữ bong bóng luôn nằm trọn trong khung nhìn, dưới dải HUD
      if (a.w === undefined) { a.w = a.e.offsetWidth; a.h = a.e.offsetHeight; }
      const top = 2.7 * this.em, W = window.innerWidth;
      if (a.kind === 'ord') {
        // phiếu gọi món: nằm trên lời thoại nếu còn chỗ, không thì dạt sang bên cạnh lời thoại
        const b = this.atts.find((q) => q.n === a.n && q.kind === 'bub' && q.sx !== undefined && q.life > 0);
        if (b) { const above = b.sy! - b.h! - 6; if (above - a.h! >= top) sy = above; else { const right = b.sx! + b.w! / 2 + a.w! / 2 + 6; sx = right + a.w! / 2 < W - 4 ? right : b.sx! - b.w! / 2 - a.w! / 2 - 6; sy = b.sy!; } }
      }
      sy = Math.max(sy, top + a.h!); sx = clamp(sx, a.w! / 2 + 4, W - a.w! / 2 - 4); a.sx = sx; a.sy = sy;
    }
    a.e.style.visibility = 'visible'; a.e.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,${a.kind === 'lab' ? '-50%' : '-100%'})`;
    if (a.kind === 'flt') a.e.style.opacity = String(clamp(a.life * 2));
    return true;
  }
  // ───────── hội thoại ─────────
  dialog(d: { who: string; npc?: Npc; text: string; opts: Opt[] }) {
    if (ctx.anim?.active) ctx.anim.stop();
    const E = this.E.dlg; if (!this.dlgOpen && ctx.mode !== 'panel') this.prevMode = ctx.mode; this.dlgOpen = true; if (ctx.mode === 'play') { ctx.mode = 'panel'; ctx.input.reset(); }
    E.classList.remove('hide'); E.innerHTML = `<h3>${esc(d.who)}</h3><p>${esc(d.text)}</p><div class="opts"></div>`; const box = E.lastElementChild as HTMLElement;
    if (d.npc) d.npc.talkT = 1.5;
    d.opts.forEach((o, i) => { const b = el('button', 'btn' + (o.off ? ' off' : '') + (i === 0 && d.opts.length > 1 && !o.off ? ' yellow' : ''), `<span>${esc(o.t)}</span>` + (o.sub ? `<small>${esc(o.sub)}</small>` : ''), box); b.onclick = () => { ctx.sound.play('ui'); this.closeDialog(); o.fn?.(); }; });
    this.focus(null);
  }
  /** Hộp thoại có đang mở không (dùng cho hệ thống tự nhắc việc, đừng mở chồng lên). */
  isDialogOpen() { return this.dlgOpen; }
  closeDialog() { if (!this.dlgOpen) return; this.dlgOpen = false; this.E.dlg.classList.add('hide'); if (ctx.mode === 'panel' && !this.modalName) ctx.mode = 'play'; }
  // ───────── bảng lớn ─────────
  /** Tham số phụ của bảng đang mở (ví dụ bảng 'errand' nhớ người được chọn, món đang chọn). */
  modalArg: any = null;
  panel(name: string, arg?: any) {
    if (ctx.mode !== 'play' && ctx.mode !== 'panel') return;
    // Bấm lại đúng phím tắt (M, B, Tab, P) khi bảng đang mở thì ĐÓNG bảng, không phải vẽ lại.
    // Trước đây bấm M lần hai không có gì xảy ra, người chơi tưởng phím hỏng.
    if (!arg && this.modalName === name && TABS_CLOSE.includes(name)) { this.closePanel(); return; }
    // Mở máy mới thật sự (không phải vẽ lại) thì mới đưa điện thoại về màn hình chính
    if (name === 'phone' && this.modalName !== 'phone') PUI.resetPhoneView();
    this.modalArg = arg ?? null; if (ctx.anim?.active) ctx.anim.stop(); this.closeDialog(); this.closeDrawer(); this.modalName = name; ctx.mode = 'panel'; ctx.input.reset(); this.E.modal.classList.remove('hide'); openPanel(this, name); }
  /** Vẽ lại bảng đang mở với tham số mới (giữ nguyên tên bảng). */
  reopenPanel(name: string, arg?: any) { if (this.modalName !== name) return this.panel(name, arg); this.modalArg = arg ?? null; openPanel(this, name); }
  closePanel() { if (!this.modalName) return; this.modalName = ''; this.modalArg = null; this.E.modal.classList.add('hide'); this.E.modal.innerHTML = ''; if (ctx.mode === 'panel' && !this.dlgOpen) ctx.mode = 'play'; ctx.stall.refresh(); }
  focus(f: Focus | null) {
    const E = this.E, key = f ? f.label + '|' + (f.sub ?? '') + '|' + (f.alt?.label ?? '') : '';
    if (E.focus.dataset.k === key) return; E.focus.dataset.k = key;
    E.focus.innerHTML = f ? `<b>${esc(f.label)}</b>` + (f.sub ? `<small>${esc(f.sub)}</small>` : '') : ''; E.cross.classList.toggle('on', !!f);
    (E.act.querySelector('.main') as HTMLElement).classList.toggle('dim', !f); const alt = E.act.querySelector('.alt') as HTMLElement; alt.classList.toggle('hide', !f?.alt); if (f?.alt) alt.textContent = f.alt.label;
  }
  fade(on: boolean, secs = 0.8) { const f = this.E.fade; f.style.transitionDuration = secs + 's'; f.classList.toggle('on', on); }
  private hitT = 0;
  /** Chớp viền đỏ màn hình khi bị xe đụng hoặc bị đánh trúng. */
  hitFlash(strength = 0.6) {
    const f = this.E.hitflash; if (!f) return;
    clearTimeout(this.hitT);
    f.style.transitionDuration = '0.05s';
    f.style.opacity = String(clamp(strength, 0.2, 1));
    this.hitT = window.setTimeout(() => { f.style.transitionDuration = '0.45s'; f.style.opacity = '0'; }, 70);
  }
  sleeping(on: boolean) { this.E.zzz.classList.toggle('hide', !on); }
  menu(html: string | null) { const m = this.E.menu; m.classList.toggle('hide', html === null); if (html !== null) m.innerHTML = html; return m; }
  // ───────── lớp phủ nấu ăn ─────────
  cookShow(title: string, steps: string[], idx: number) { const C = this.E.cook; C.classList.remove('hide'); C.querySelector('.title')!.textContent = title; C.querySelector('.steps')!.innerHTML = steps.length > 1 ? steps.map((s, i) => `<span class="${i < idx ? 'done' : i === idx ? 'on' : ''}">${esc(s)}</span>`).join('') : ''; this.setHud(false); }
  cookHint(t: string) { this.E.cook.querySelector('.hint')!.textContent = t; }
  cookHeat(v: number | null, lo = 0, hi = 0) { const h = this.E.cook.querySelector('.heat') as HTMLElement; h.classList.toggle('hide', v === null); if (v === null) return; const s = (h.querySelector('.z') as HTMLElement).style; s.bottom = lo * 100 + '%'; s.height = (hi - lo) * 100 + '%'; (h.querySelector('.v') as HTMLElement).style.height = clamp(v) * 100 + '%'; (h.querySelector('.n') as HTMLElement).style.bottom = clamp(v) * 100 + '%'; }
  cookProg(v: number | null, lo = 0, hi = 0, label = '') { const p = this.E.cook.querySelector('.prog') as HTMLElement; p.classList.toggle('hide', v === null); if (v === null) return; const z = (p.querySelector('.z') as HTMLElement).style; z.left = lo * 100 + '%'; z.width = (hi - lo) * 100 + '%'; (p.querySelector('.v') as HTMLElement).style.width = clamp(v) * 100 + '%'; p.querySelector('small')!.textContent = label; }
  cookButtons(list: { id: string; t: string; hot?: boolean }[]) { this.E.cook.querySelector('.btns')!.innerHTML = list.map((b) => `<button class="btn${b.hot ? ' hot' : ''}" data-id="${b.id}">${esc(b.t)}</button>`).join(''); }
  cookSlider(v: number | null) { const s = this.E.cook.querySelector('.slider') as HTMLElement; s.classList.toggle('hide', v === null); if (v !== null) { this.sliderV = v; (s.firstElementChild as HTMLElement).style.bottom = v * 100 + '%'; } }
  cookLabels(list: { t: string; p: THREE.Vector3; cur?: boolean; done?: boolean }[]) { for (const a of this.labels) a.life = 0; this.labels = list.map((l) => this.att('lab', 'lab' + (l.cur ? ' cur' : '') + (l.done ? ' done' : ''), esc(l.t), undefined, { x: l.p.x, y: l.p.y, z: l.p.z }, 0, 1e9)); }
  /** Thẻ bên góc bàn nấu. `title` để màn nào không bày theo thứ tự (vd. trộn topping) đổi được tiêu đề. */
  cookCard(items: { t: string; state: number }[] | null, title = 'Thứ tự cho vào') { const c = this.E.cook.querySelector('.card') as HTMLElement; c.classList.toggle('hide', !items); if (items) c.innerHTML = `<b>${esc(title)}</b>` + items.map((i, k) => `<div class="${i.state === 2 ? 'done' : i.state === 1 ? 'cur' : ''}">${k + 1}. ${esc(i.t)}</div>`).join(''); }
  cookCustom(html: string | null): HTMLElement { const c = this.E.cook.querySelector('.custom') as HTMLElement; c.classList.toggle('hide', html === null); c.innerHTML = html ?? ''; return c; }
  cookGrade(score: number, text: string) { const g = this.E.grade; g.classList.remove('hide'); const k = Math.max(1, Math.round(score * 5)); g.innerHTML = `${esc(text)}<small>${starsHtml(k)}</small>`; this.gradeT = 1.1; g.style.animation = 'none'; void g.offsetWidth; g.style.animation = ''; }
  cookHide() { this.cookCustom(null); this.E.cook.classList.add('hide'); this.E.grade.classList.add('hide'); for (const a of this.labels) a.life = 0; this.labels = []; this.setHud(true); }
  private setHud(on: boolean) {
    for (const k of ['hud-tl', 'hud-tr', 'quest', 'act', 'runb', 'act2', 'cross', 'focus', 'events', 'way', 'cart', 'stallchip']) this.E[k].style.display = on ? '' : 'none';
    if (!on) this.E['hud-tl'].style.display = '';
    this.root.classList.toggle('cooking', !on); if (!on) this.closeDrawer();
    // Vào cảnh (nấu ăn, mini-game, ván đánh nhau) thì thanh trên cùng cũng phải ẩn: nếu để nguyên, tiêu đề
    // cảnh và dòng gợi ý nằm ngay dưới nó và bị thanh đè lên (ảnh probe `a73-7` của lượt 73 cho thấy rõ).
    this.E.topbar?.classList.toggle('hide', !on || !ctx.set?.android);
  }
  hud(on: boolean) { for (const k of ['hud-tl', 'hud-tr', 'quest', 'act', 'runb', 'act2', 'cross', 'focus', 'events', 'way', 'cart', 'stallchip', 'toasts', 'stam']) this.E[k].style.display = on ? '' : 'none'; }

  update(dt: number) {
    // Màn hình điện thoại: đếm ngược hoạt ảnh đang chạy để vẽ lại đúng lúc nó tắt hẳn.
    if (PUI.tickPhoneAct(dt) && this.modalName === 'phone') this.reopenPanel('phone');
    this.atts = this.atts.filter((a) => this.place(a, dt));
    if (this.gradeT > 0) { this.gradeT -= dt; if (this.gradeT <= 0) this.E.grade.classList.add('hide'); }
    // FPS đo theo đồng hồ thật (dt của game bị chặn ở 50 ms nên không dùng để đo được)
    const nowMs = performance.now(); if (!this.fpsT) this.fpsT = nowMs; this.fpsN++;
    const frameMs = nowMs - this.lastMs; this.lastMs = nowMs; if (frameMs > this.worstMs && frameMs < 5000) this.worstMs = frameMs;
    if (nowMs - this.fpsT >= 500) { this.fpsVal = (this.fpsN * 1000) / (nowMs - this.fpsT); this.fpsN = 0; this.fpsT = nowMs; this.hitch = this.worstMs; this.worstMs = 0; }
    this.hudT -= dt; if (this.hudT > 0 || !ctx.g) return; this.hudT = 0.2;
    this.em = parseFloat(getComputedStyle(this.root).fontSize) || 14;
    const g = ctx.g, E = this.E, w = WEATHER[g.weather.now], p = ctx.player;
    E.clock.innerHTML = `${ic('clock')}Ngày ${g.day + 1} · <b>${hhmm(g.min)}</b>`;
    const jailMins = Math.ceil(jailLeft(g));
    E.jailclock.classList.toggle('hide', jailMins <= 0);
    if (jailMins > 0) {
      const jailHours = Math.floor(jailMins / 60), jailRemainder = jailMins % 60;
      E.jailclock.innerHTML = `${ic('clock')}Tạm giữ còn ${jailHours} giờ ${String(jailRemainder).padStart(2, '0')} phút`;
    }
    E.wx.innerHTML = `${ic(hourOf(g) > 18.6 || hourOf(g) < 5.4 ? (w.rain > 0 ? w.icon : 'moon') : w.icon)}${w.name}`;
    E.place.innerHTML = `${ic('pin')}${DISTRICT[districtAt(p.x, p.z)].name}`;
    if (g.cash !== this.lastCash) { this.lastCash = g.cash; E.money.innerHTML = `${ic('cash')}${money(g.cash)}`; }
    // Thanh trên cùng của giao diện Android vẽ lại cùng nhịp với HUD (0,2 giây một lần).
    this.paintAndroid(g);
    E.rep.innerHTML = `${ic('star')}${Math.round(g.rep)} · cấp ${level(g)}`;
    E.phoneb.classList.toggle('hide', !PH.hasPhone(g));
    if (PH.hasPhone(g)) E.phonedot.classList.toggle('hide', PH.unread(g) === 0);
    E.wanted.classList.toggle('hide', (g.wanted ?? 0) < 1);
    if (g.wanted >= 1) { E.wanted.innerHTML = `${ic('badge')}Bị để ý ${Math.round(g.wanted)}%`; E.wanted.style.background = g.wanted >= 45 ? 'rgba(160,30,24,.92)' : 'rgba(40,26,16,.72)'; }
    const td = totalDebt(g); E.debt.classList.toggle('hide', td <= 0); if (td > 0) { const due = Math.min(...g.debts.map((d) => d.due)); E.debt.innerHTML = `${ic('skull')}Nợ ${money(td)} · ${due < g.day ? 'QUÁ HẠN' : due === g.day ? 'hạn hôm nay' : 'còn ' + (due - g.day) + ' ngày'}`; E.debt.style.background = due <= g.day ? 'rgba(160,30,24,.9)' : ''; }
    E.fps.classList.toggle('hide', !ctx.set.fps); if (ctx.set.fps) E.fps.textContent = `${Math.round(this.fpsVal)} FPS · ${ctx.renderer.info.render.calls} lệnh vẽ`;
    for (const s of Array.from(E.stats.children) as HTMLElement[]) {
      const v = (g.st as any)[s.dataset.k!] as number;
      (s.querySelector('b') as HTMLElement).style.width = clamp((v / STAT_MAX) * 100, 0, 100) + '%';
      s.classList.toggle('low', v < 22); s.classList.toggle('mid', v >= 22 && v < 45);
      const t = `${s.dataset.title} (${Math.round(v)}/${STAT_MAX}): ${s.dataset.note}`;
      s.dataset.tip = t;
      if (this.tipEl === s && !E.tip.classList.contains('hide')) E.tip.textContent = t;
    }
    (E.quest.lastElementChild as HTMLElement).textContent = ctx.acts.quest(); E.quest.classList.toggle('min', this.questMin || (g.stall.open && g.stall.where === 'placed' && dist2(p.x, p.z, g.stall.x, g.stall.z) < 25));
    this.fitQuest();
    const way = ctx.acts.way, giaoHang = ctx.acts.job?.kind === 'delivery';
    E.way.classList.toggle('hide', !way); E.way.classList.toggle('giao', !!way && giaoHang);
    if (way) { const dx = way.x - p.x, dz = way.z - p.z, ang = Math.atan2(dx, dz) - p.yaw; E.way.innerHTML = `<svg class="ic" viewBox="0 0 24 24" style="transform:rotate(${(-ang * 180 / Math.PI).toFixed(0)}deg)">${IC.arrow}</svg>${giaoHang ? ic('box') : ''}${esc(way.name)} · ${Math.round(Math.hypot(dx, dz))} m`; }
    // Quầy đã dựng ở chỗ (kể cả đang tạm đóng) mà món đang bán sắp hết nguyên liệu → nhắc trên HUD.
    const onSpot = ctx.g.stall.where === 'placed' && ctx.g.stall.tier > 0;
    const lowN = onSpot ? lowStockCount(ctx.g) : 0;
    // Nói thẳng thiếu nguyên liệu gì (tên cụ thể) thay vì chỉ "sắp hết đồ N món" — người chơi không đoán được.
    const shortg = onSpot ? shortageLine(ctx.g, 2) : '';
    const needPrep = onSpot ? needsPrepCount(ctx.g) : 0;
    const chipText = shortg ? `Thiếu ${esc(shortg)}` : needPrep ? `${needPrep} món cần sơ chế trước` : `Sắp hết đồ ${lowN} món`;
    const lowchip = lowN ? `<span class="chip danger" id="lowchip" ${lowchipTip(ctx.g)}>${ic('box')}${chipText} · xem chi tiết</span>` : '';
    const evs = activeEvents(g); E.events.innerHTML = lowchip + evs.map((e) => `<span class="chip${e.danger ? ' danger' : ''}">${ic(e.icon)}${esc(e.name)}</span>`).join('') + (g.flags.sick ? `<span class="chip danger">${ic('heart')}Bị cảm</span>` : '') + (isStomach(g) ? `<span class="chip danger">${ic('heart')}Đau bụng ${Math.ceil(stomachLeft(g) / 60)}h</span>` : '') + (g.weather.wet > 55 ? `<span class="chip">${ic('drop')}Ướt sũng</span>` : '') + (g.weather.flood > 0.35 ? `<span class="chip">${ic('drop')}Ngập khu trũng</span>` : '');
    const c = ctx.acts.cart; E.cart.classList.toggle('hide', !c); if (c) E.cart.innerHTML = `${ic('bag')}Giỏ: ${c.lines.map((l) => `${l.n} ${INGS[l.id].name.toLowerCase()}`).join(', ')} — <b>${money(ctx.acts.cartTotal())}</b> · đưa ${hasMet(g, c.shop) ? SHOPS[c.shop].vendor : fixedLabel(g, c.shop).toLowerCase()} tính tiền`;
    const s = g.stall; E.stallchip.classList.toggle('hide', s.tier === 0); if (s.tier) E.stallchip.innerHTML = `${ic('shop')}${tier(g).name}: ${stallHint(g, ctx.stall.stowed)}` + (s.open ? ` · ${ctx.stall.customers.length} khách · hôm nay ${money(g.led.revenue + g.led.tips)}` : '');
    // Thanh sức bền chỉ hiện khi đang hụt so với trần hiện tại (đang chạy hoặc đang hồi), không hiện suốt chỉ vì đói/khát làm trần tụt xuống.
    const st = E.stam; st.classList.toggle('hide', p.stamina > p.staminaCap - 0.02 || ctx.mode !== 'play'); (st.firstElementChild as HTMLElement).style.width = p.stamina * 100 + '%'; st.style.setProperty('--cap', p.staminaCap * 100 + '%');
    // Thanh thể lực hồi nhanh/chậm theo máu và pin — nói rõ ngay trên thanh để người chơi hiểu vì sao lâu đầy.
    const regenMul = staminaRegenMul(g), staminaRunSecsTotal = 1 / staminaDrain(g);
    st.dataset.tip = regenMul >= 0.97 ? 'Thể lực · hồi đầy đủ (máu và pin đều tốt)'
      : `Thể lực · hồi ${Math.round(regenMul * 100)}% tốc độ vì ${g.st.health < 45 ? 'đang mất máu' : 'thiếu ngủ'} — chạy được ${staminaRunSecsTotal.toFixed(0)} giây liền, cạn rồi đứng chờ ${(1 / staminaRegen(g, false)).toFixed(0)} giây mới đầy`;
    const n = g.bag.reduce((a, x) => a + (x.fresh < 35 && INGS[x.id].shelf < 9000 ? 1 : 0), 0); E.bagdot.classList.toggle('hide', n === 0); E.bagdot.textContent = String(n);
    // nút cất gánh: đang gánh trên vai thì cất vào ba lô; đang dựng quầy thì dọn cả quầy vào ba lô
    const carried = s.tier > 0 && s.where === 'carried';
    const placed = s.tier > 0 && s.tier < 3 && (s.where === 'placed' || s.where === 'home') && Math.hypot(s.x - ctx.player.x, s.z - ctx.player.z) < 6;
    E.stowb.classList.toggle('hide', !(carried || placed));
    E.stowb.classList.toggle('on', carried && ctx.stall.stowed);
    E.stowb.title = placed ? 'Dọn quầy, gói vào ba lô' : ctx.stall.stowed ? 'Lấy gánh ra khỏi ba lô' : 'Cất gánh vào ba lô';
    void EVENTS; void MIN_PER_SEC;
  }
}
