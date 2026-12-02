// Lượt 88 — NHẮC NỢ QUA ĐIỆN THOẠI (việc TODO còn treo: “bảng Nợ & khách quen chưa có nhắc nợ qua
// điện thoại, chỉ nhắc khi gặp mặt”).
//
// Đo trước khi làm: `src/sim/phone.ts` đã có TIN NHẮN nhắc nợ tự sinh, nhưng danh bạ **không có số chủ nợ**
// và không có cách nào xin khất từ xa — người chơi phải chạy tới Ngân hàng Sao Vàng / Hùng Sẹo mới nói được.
// Nay: còn nợ ai là số người đó nằm trong danh bạ, gọi thì mất cước, nghe đúng số nợ + hạn, xin khất bằng
// đúng luật `R.extend` đang có (không đẻ luật nợ thứ hai). Bài này canh phần LUẬT, phần bấm nút do probe lo.
import { describe, it, expect } from 'vitest';
import { fresh } from './helpers';
import * as PH from '../src/sim/phone';
import * as R from '../src/sim/rules';
import { LENDERS } from '../src/data/gear';

describe('chủ nợ nằm trong danh bạ điện thoại', () => {
  it('chưa nợ ai thì danh bạ không có mục chủ nợ nào', () => {
    const g = fresh();
    expect(PH.contacts(g).filter((c) => c.hot === 'lender')).toEqual([]);
  });

  it('vay ngân hàng là có số “Ngân hàng Sao Vàng” kèm số nợ và ngày hạn', () => {
    const g = fresh();
    g.housing = 'tro'; g.day = 3; g.cash = 0; g.rep = 40;
    expect(R.borrow(g, 'bank', 500000)).toBe(true);
    const c = PH.contacts(g).find((x) => x.hot === 'lender');
    expect(c).toBeTruthy();
    expect(c!.name).toBe(LENDERS.bank.name);
    expect(c!.lender).toBe('bank');
    // câu mô tả phải nói đúng số nợ và hạn (ngày hiển thị = due + 1, cùng quy ước với bảng Nợ)
    expect(c!.where).toContain('500.000');
    expect(c!.where).toContain(String(g.debts[0].due + 1));
  });

  it('nợ hai chủ là danh bạ có hai mục, và đứng TRƯỚC khách quen', () => {
    const g = fresh();
    g.housing = 'tro'; g.cash = 0; g.rep = 40;
    R.borrow(g, 'bank', 500000);
    R.borrow(g, 'shark', 200000);
    const cs = PH.contacts(g);
    expect(cs.filter((c) => c.hot === 'lender').map((c) => c.lender).sort()).toEqual(['bank', 'shark']);
    const firstLender = cs.findIndex((c) => c.hot === 'lender');
    const firstRegular = cs.findIndex((c) => c.regular && c.hot !== 'xeom');
    if (firstRegular >= 0) expect(firstLender).toBeLessThan(firstRegular);
  });

  it('quá hạn thì dòng mô tả nói thẳng là QUÁ HẠN', () => {
    const g = fresh();
    g.housing = 'tro'; g.cash = 0; g.rep = 40;
    R.borrow(g, 'shark', 200000);
    g.day = g.debts[0].due + 2;
    const c = PH.contacts(g).find((x) => x.hot === 'lender')!;
    expect(c.where).toContain('QUÁ HẠN');
  });

  it('trả hết nợ thì số chủ nợ tự biến khỏi danh bạ', () => {
    const g = fresh();
    g.housing = 'tro'; g.cash = 0; g.rep = 40;
    R.borrow(g, 'bank', 500000);
    g.cash = 500000;
    R.repay(g, g.debts[0].id, 500000);
    expect(PH.contacts(g).filter((c) => c.hot === 'lender')).toEqual([]);
  });
});

describe('phí xin khất hiện trước, và khất bằng đúng luật cũ', () => {
  it('extendFee khớp đúng số tiền extend thực sự trừ', () => {
    const g = fresh();
    g.housing = 'tro'; g.cash = 0; g.rep = 40;
    R.borrow(g, 'bank', 1000000);
    const d = g.debts[0];
    const fee = R.extendFee(g, d);
    expect(fee).toBeGreaterThan(0);
    expect(fee % 1000).toBe(0);
    g.cash = fee + 50000;
    // hạt giống cố định: cho chắc chắn xin khất thành công thì so được số trừ
    const r = R.extend(g, d.id, { chance: () => true, range: () => 0, pick: (a: unknown[]) => a[0], int: () => 0 } as never);
    expect(r.fee).toBe(fee);
    expect(r.ok).toBe(true);
  });

  it('xin khất xong thì hạn lùi lại và số lần khất tăng (không phải khất vô hạn)', () => {
    const g = fresh();
    g.housing = 'tro'; g.cash = 0; g.rep = 40;
    R.borrow(g, 'bank', 500000);
    const d = g.debts[0];
    const due0 = d.due;
    g.cash = 200000;
    const r = R.extend(g, d.id, { chance: () => true, range: () => 0, pick: (a: unknown[]) => a[0], int: () => 0 } as never);
    expect(r.ok).toBe(true);
    expect(d.due).toBeGreaterThan(due0);
    expect(d.ext).toBe(1);
  });
});
