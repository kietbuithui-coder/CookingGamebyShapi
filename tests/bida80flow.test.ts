// LƯỢT 80 (sửa lần 2) — chạy THẬT một ván bida trong môi trường giả (không có trình duyệt):
// người chơi báo *“cả chơi bida và xem đều không hoạt động (bị trừ tiền)”*, nên ngoài việc canh mã
// nguồn, bài này bấm nút như người chơi thật để chắc chắn:
//   1. Mở ván là có khung vẽ bàn 2D gắn vào lớp phủ mini-game, và có vẽ bi/lỗ.
//   2. Ba lượt ĐÁNH thật sự chạy hết, ván kết thúc và trả (số bi vào lỗ, 3 lượt) cho lớp game.
//   3. Hết ván thì khung vẽ được dọn khỏi màn hình (không để canvas nằm lại).
//   4. Chế độ “ngồi coi”: máy tự canh cơ, không bấm gì cũng hết ván.
import { it, expect } from 'vitest';
import * as THREE from 'three';

// ── giả lập DOM tối thiểu: canvas 2D chỉ ghi lại tên lệnh vẽ để canh ──
const drawn: string[] = [];
const c2d: any = new Proxy({}, {
  get: (_t, k) => {
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
    if (k === 'measureText') return () => ({ width: 10 });
    return () => { drawn.push(String(k)); };
  },
  set: () => true,
});
const el = (tag = 'div'): any => ({
  tagName: tag, className: '', style: {}, children: [], removed: false,
  appendChild(c: any) { this.children.push(c); },
  remove() { this.removed = true; },
  getContext: () => c2d,
  getBoundingClientRect: () => ({ width: 240, height: 414 }),
  width: 0, height: 0,
  classList: { add() {}, remove() {}, toggle() {} },
});
const custom = el('div');
(globalThis as any).document = { createElement: (t: string) => el(t), querySelector: () => custom, body: el('body') };
(globalThis as any).window = { devicePixelRatio: 2 };

const { ctx } = await import('../src/game/ctx');
const { AnimSystem } = await import('../src/game/anim');

const fakePlayer = () => ({
  x: 9.5, y: 0.13, z: -21.0, yaw: 0, pitch: 0, moving: false, running: false, carry: null,
  rig: { root: new THREE.Object3D(), hold() {}, seated: false },
  view() {}, place() {}, actPose: null, actRigPos: null,
});

const setup = (scene = new THREE.Scene()) => {
  Object.assign(ctx, {
    scene, camera: new THREE.PerspectiveCamera(), player: fakePlayer(), mode: 'play',
    ui: {
      onCookBtn: null, cookShow() {}, cookHint() {}, cookProg() {}, cookHeat() {}, cookSlider() {},
      cookCard() {}, cookButtons() {}, float() {}, setHud() {}, hitFlash() {}, cookHide() {},
      focus() {}, dialog() {},
    },
    npcs: { list: [], fixed: new Map(), say() {} },
    world: { anchors: { bida_ban: { x: 9.54, y: 0.9, z: -19.1 } } },
    sound: { play() {} }, set: {},
  } as any);
};

it('ván bida chạy trọn 6 lượt trên khung vẽ 2D rồi trả kết quả cho lớp game', () => {
  setup();
  const anim = new AnimSystem();
  const outs: { p: number; s: number }[] = [];
  anim.startBida(9.54, -19.1, null, (potted, shots) => outs.push({ p: potted, s: shots }));
  expect(anim.active).toBe(true);
  expect(custom.children.length).toBe(1);        // khung vẽ đã gắn vào lớp phủ mini-game
  expect(drawn).toContain('arc');                // có vẽ bi và lỗ
  expect(drawn).toContain('fillRect');           // có vẽ mặt nỉ

  // Người chơi thật: mỗi lượt giữ nút ĐÁNH một giây rồi buông, chờ bi lăn hết.
  for (let shot = 0; shot < 6; shot++) {
    ctx.ui.onCookBtn?.('b1', true);
    for (let i = 0; i < 40; i++) anim.update(1 / 60);
    ctx.ui.onCookBtn?.('b1', false);
    for (let i = 0; i < 1800 && anim.active; i++) anim.update(1 / 60);
  }
  expect(outs.length).toBe(1);
  expect(outs[0].s).toBe(6);                                 // ván sáu lượt (lượt 80 sửa 5)
  expect(outs[0].p).toBeGreaterThanOrEqual(0);
  expect(anim.active).toBe(false);
  expect((custom.children[0] as any).removed).toBe(true);   // khung vẽ đã được dọn
  // Ván kết thúc không bao giờ kẹt ở trạng thái “bi đang lăn”.
  expect((anim as any).bidaRolling).toBe(false);
});

it('chế độ ngồi coi: máy tự canh cơ, không bấm gì cũng hết ván', () => {
  setup();
  const anim = new AnimSystem();
  const outs: number[] = [];
  anim.startBida(9.54, -19.1, null, (potted) => outs.push(potted), true);
  for (let i = 0; i < 12000 && anim.active; i++) anim.update(1 / 60);   // tối đa 200 giây thực
  expect(outs.length).toBe(1);
  expect(anim.active).toBe(false);
});

it('bỏ ván giữa chừng (nút Bỏ ra) thì dọn khung vẽ và báo −1 để lớp game TRẢ LẠI tiền bàn', () => {
  setup();
  const anim = new AnimSystem();
  const outs: { p: number; s: number }[] = [];
  anim.startBida(9.54, -19.1, null, (potted, shots) => outs.push({ p: potted, s: shots }));
  ctx.ui.onCookBtn?.('quit', true);
  expect(anim.active).toBe(false);
  expect(outs).toEqual([{ p: -1, s: 0 }]);       // −1 = bỏ ngang ⇒ hoàn tiền
  expect(custom.children.every((c: any) => c.removed)).toBe(true);
});

it('cảnh có Sprite (bảng chữ nổi) không làm hỏng ván — lượt 80 sửa lần 3', () => {
  // `Sprite.raycast` đọc `raycaster.camera.matrixWorld`; tia canh camera mà không gán camera thì nổ
  // “Cannot read properties of null (reading 'matrixWorld')” và người chơi chỉ thấy trừ tiền.
  const bare = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, 0, -1));
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial());
  sprite.position.set(9.5, 1.5, -19.5);
  expect(() => bare.intersectObjects([sprite], true)).toThrow();      // đúng cái lỗi cũ

  const scene = new THREE.Scene();
  scene.add(sprite);
  setup(scene);
  const anim = new AnimSystem();
  const outs: number[] = [];
  anim.startBida(9.54, -19.1, null, (potted) => outs.push(potted));
  expect(anim.active).toBe(true);
  expect(custom.children.length).toBeGreaterThan(0);
  ctx.ui.onCookBtn?.('quit', true);                                    // bỏ ngang ⇒ trả lại tiền
  expect(outs).toEqual([-1]);
});
