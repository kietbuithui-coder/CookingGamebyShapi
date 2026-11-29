import { describe, expect, it } from 'vitest';
import anim from '../src/game/anim.ts?raw';
import ui from '../src/ui/ui.ts?raw';
import acts from '../src/game/acts.ts?raw';
import { siteBonus } from '../src/sim/rules';

describe('phụ hồ một nút', () => {
  it('giữ và nhả cùng nút, có xử lý ngón tay, huỷ chạm và bàn phím', () => {
    const part = anim.slice(anim.indexOf('  private siteBtn()'), anim.indexOf('  /** Bắt đầu một xẻng:'));
    expect(part).toContain('this.siteGrip()'); expect(part).toContain('this.siteDrop()');
    expect(part).not.toContain('BUÔNG XẺNG'); expect(part).not.toContain('Nghỉ giữa ca');
    expect(ui).toContain("cookBtns.addEventListener('pointerup', releaseSite)");
    expect(ui).toContain("cookBtns.addEventListener('pointercancel', releaseSite)");
    expect(ui).toContain("ctx.anim?.kind === 'site_phu'");
  });
  it('giữ quá lâu phải tính xẻng hỏng và bỏ ca phải chốt tiền đất', () => {
    const branch = anim.slice(anim.indexOf("} else if (this.kind === 'site_phu')"), anim.indexOf("} else if (this.kind === 'gang_gac'"));
    expect(branch).toMatch(/this\.siteFill = 1;\s*this\.siteDrop\(\)/);
    expect(anim).toContain('if (siteResult !== null) ctx.acts.siteBonusPay(siteResult, SITE_LOADS)');
    expect(siteBonus(0, 5)).toBe(-2000); expect(siteBonus(5, 5)).toBe(4000);
    expect(acts).toContain('bỏ ca trừ tối đa 2.000₫');
  });
});
