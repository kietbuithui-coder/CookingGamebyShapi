import { it } from 'vitest';
import * as THREE from 'three';

// ── giả lập canvas 2D tối thiểu để dựng được thành phố trong node ──
const c2d: any = new Proxy({}, {
  get: (_t, k) => {
    if (k === 'measureText') return () => ({ width: 10 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop() {} });
    if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
    if (k === 'canvas') return { width: 16, height: 16 };
    return () => undefined;
  },
  set: () => true,
});
(globalThis as any).document = {
  createElement: () => ({ width: 0, height: 0, getContext: () => c2d, style: {}, classList: { add() {}, remove() {} } }),
};
(globalThis as any).window = globalThis;

it('camera bida nhìn thấy gì', async () => {
  const { buildCity } = await import('../src/world/city');
  const { bidaCamPlan } = await import('../src/game/bidaCam');
  const city: any = buildCity();
  const scene = new THREE.Scene();
  scene.add(city.root);
  console.log('scene children', scene.children.length, 'chunks', city.chunks.length);

  const a = city.world.anchors['bida_ban'];
  const plan = bidaCamPlan(a.x, a.z, a.x + 1.9, a.z - 2.4, 0);
  console.log('anchor', [a.x, a.z], 'cam', plan.cam, 'look', plan.look);

  const from = new THREE.Vector3(...plan.cam);
  const dir = new THREE.Vector3(...plan.look).sub(from).normalize();
  const ray = new THREE.Raycaster(from, dir, 0, 12);
  const hits = ray.intersectObjects(scene.children, true).slice(0, 6);
  for (const h of hits) console.log('hit', h.distance.toFixed(2), h.point.toArray().map((v) => +v.toFixed(2)), (h.object as any).name || h.object.type);
});
