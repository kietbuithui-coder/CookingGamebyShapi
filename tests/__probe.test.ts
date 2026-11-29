import { it } from 'vitest';
import { lotById } from '../src/world/layout';
it('probe', () => {
  const l: any = lotById('bida_shop');
  const fr = l.fr, at = l.at;
  const c = Math.cos(fr.yaw), s = Math.sin(fr.yaw);
  const W = (lx: number, lz: number) => [fr.tx + (lx + at) * c + lz * s, fr.tz - (lx + at) * s + lz * c];
  const Lc = (wx: number, wz: number): [number, number] => [(wx - fr.tx) * c - (wz - fr.tz) * s - at, (wx - fr.tx) * s + (wz - fr.tz) * c];
  console.log('fr', fr, 'at', at, 'w', l.w, 'd', l.d);
  for (const [name, p] of [['bida_ban', W(l.w / 2, 3.9)], ['quay', W(l.w - 1.5, 0.88)], ['v_bida', W(l.w - 1.5, 1.95)]] as const) {
    console.log(name, p, 'local', Lc(p[0], p[1]).map((v) => +v.toFixed(2)));
  }
  // camera tính như code hiện tại, xuất phát từ chỗ khách hay đứng ở quầy
  for (const start of [[l.w - 1.5, 0.88], [l.w - 1.5, 1.95], [l.w / 2, 0.6]] as const) {
    const p = W(start[0], start[1]);
    const [cx, cz] = W(l.w / 2, 3.9);
    const yaw = Math.atan2(cx - p[0], cz - p[1]);
    const sy = Math.sin(yaw), cy = Math.cos(yaw);
    const sx = cx - sy * 1.95, sz = cz - cy * 1.95;
    const cam: [number, number] = [sx - sy * 1.25, sz - cy * 1.25];
    console.log('from', start, 'player local', Lc(sx, sz).map((v) => +v.toFixed(2)), 'cam local', Lc(cam[0], cam[1]).map((v) => +v.toFixed(2)));
  }
});
