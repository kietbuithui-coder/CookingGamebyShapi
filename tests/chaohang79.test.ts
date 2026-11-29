import { describe, it, expect } from 'vitest';
import { fresh } from './helpers';
import { joinGang, offerContraband, offerChance, offerHeat } from '../src/sim/gang';
import { CONTRABAND } from '../src/data/gang';
import gangTalk from '../src/game/gangTalk.ts?raw';
import interact from '../src/game/interact.ts?raw';

describe('đi chào hàng ngoài băng', () => {
  function setup() { const g = fresh(); g.cash = 500000; joinGang(g, 'hem'); g.gang!.stock = { thuocla: 1 }; return g; }
  it('bị từ chối vẫn tăng mức bị để ý, không nhận tiền, hàng vẫn còn', () => {
    const g = setup(), cash = g.cash, heat = g.wanted;
    expect(offerContraband(g, 'thuocla', 'street', 0.99)).toEqual({ status: 'refused', got: 0, heat: 6 });
    expect(g.cash).toBe(cash); expect(g.gang!.stock!.thuocla).toBe(1); expect(g.wanted).toBe(heat + 6);
  });
  it('bán thành công trừ đúng một món, trả đúng giá và không bán lại khi hết', () => {
    const g = setup(), cash = g.cash;
    expect(offerContraband(g, 'thuocla', 'cafe', 0).got).toBe(CONTRABAND.thuocla.sell);
    expect(g.cash).toBe(cash + CONTRABAND.thuocla.sell);
    expect(g.gang!.stock!.thuocla ?? 0).toBe(0);
    expect(offerContraband(g, 'thuocla', 'pawn', 0).status).toBe('unavailable');
    expect(g.cash).toBe(cash + CONTRABAND.thuocla.sell);
    expect(offerChance('street')).toBe(0.65); expect(offerHeat('pawn')).toBe(4);
  });
  it('không còn nút bán lại tại đại ca; có lối chào khách và hai mối', () => {
    const buyMenu = gangTalk.slice(gangTalk.indexOf('export function contrabandMenu'), gangTalk.indexOf('export const contraName'));
    expect(buyMenu).not.toContain('sellContraband');
    expect(interact).toContain("n.fixedId === 'cafe' || n.fixedId === 'pawn'");
    expect(interact).toContain("label: 'Chào hàng'");
  });
});
