import { describe, it, expect } from 'vitest';
import ui from '../src/ui/ui.ts?raw';
import acts from '../src/game/acts.ts?raw';
import places from '../src/world/places.ts?raw';
import { LANDMARK_LIST } from '../src/data/landmarks';

describe('trấn lột và Bà Năm', () => {
  it('có nút chạm dùng chung luật bậc, không khôi phục ngăn kéo', () => {
    expect(ui).toContain('class="threat hide"');
    expect(ui).toContain("tapBtn(E.act2.querySelector('.threat') as HTMLElement, () => ctx.acts.threat())");
    expect(ui).toContain("classList.toggle('hide', !canThreat(g))");
    expect(ui).not.toContain("add('drawer'");
    expect(acts).toContain("n.kind !== 'ped' || n.arch.id === 'congan'");
  });
  it('Bà Năm ở ngoài cửa vựa và có thể tìm trên bản đồ', () => {
    expect(places).toContain("b.anchor('v_ba_nam', 4.2, 0.13, -1.2, Math.PI)");
    expect(LANDMARK_LIST.find(p => p.id === 'ba_nam')).toMatchObject({ anchor: 'v_ba_nam', always: true });
  });
});
