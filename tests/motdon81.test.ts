// LƯỢT 81 — “1 khách có thể ấn nhiều lần để bán nhiều đơn”.
//
// Vì sao lỗi: khi giao món (`stall.handOver`) game tính tiền, cộng uy tín, cộng doanh số, trừ hàng sẵn —
// nhưng đơn của khách chỉ bị xoá lúc khách quay lưng đi, tức 1,5 giây sau (quán có chỗ ngồi thì 3,2 giây).
// Trong khoảng đó ai bấm liền mấy cái vào khách là mỗi cú bấm lại “giao” thêm một đơn nữa, miễn trong
// quầy còn đủ phần ăn. Đo bằng trình duyệt thật (tools/probe/steps/ban81.mjs): bấm 3 lần ⇒ +16.000₫ và
// mất 3 phần hàng; sau khi sửa ⇒ +6.000₫ đúng một đơn, mất 1 phần.
//
// Bài này canh ba chốt:
//   1) `canDeliver` chỉ cho giao khi đơn chưa có dấu `done`;
//   2) `handOver` đóng dấu `done` TRƯỚC khi tính tiền, và `serve` cũng chặn bằng `canDeliver`;
//   3) bảng hành động (chạm vào khách) không mời “Giao …” cho đơn đã giao.
import { describe, it, expect } from 'vitest';
import * as R from '../src/sim/rules';
import stall from '../src/game/stall.ts?raw';
import interact from '../src/game/interact.ts?raw';
import rules from '../src/sim/rules.ts?raw';

const order = (extra: Partial<R.Order> = {}): R.Order => ({ rid: 'tra_da', n: 1, price: 6000, ratio: 1, line: 'Cho ly trà đá', mood: 'ok', ...extra });

describe('một đơn chỉ giao được một lần', () => {
  it('canDeliver: đơn mới giao được, đơn đã đóng dấu thì không, không có đơn cũng không', () => {
    expect(R.canDeliver(order())).toBe(true);
    expect(R.canDeliver(order({ done: true }))).toBe(false);
    expect(R.canDeliver(undefined)).toBe(false);
    expect(R.canDeliver(null)).toBe(false);
  });

  it('giao xong là đơn mang dấu done, nên cú bấm thứ hai bị chặn', () => {
    const o = order({ n: 2 });
    expect(R.canDeliver(o)).toBe(true);
    o.done = true;                       // đúng việc handOver làm ngay khi giao
    expect(R.canDeliver(o)).toBe(false);
  });

  it('kiểu Order có trường done để trạng thái này đi cùng đơn (không phải biến rời)', () => {
    expect(rules).toMatch(/done\?: boolean;/);
  });

  it('handOver đóng dấu TRƯỚC khi tính tiền, và chặn bằng canDeliver', () => {
    const i = stall.indexOf('private handOver(');
    expect(i).toBeGreaterThan(0);
    const body = stall.slice(i, i + 900);
    expect(body).toContain('canDeliver');
    expect(body.indexOf('done = true')).toBeGreaterThan(-1);
    // dấu phải nằm trước chỗ cộng tiền (settleSale) — nếu đặt sau thì vẫn kịp bán hai lần
    expect(body.indexOf('done = true')).toBeLessThan(body.indexOf('settleSale'));
  });

  it('serve() cũng chặn đơn đã giao, và nhân viên phục vụ cũng đi qua handOver', () => {
    const i = stall.indexOf('  serve(n: Npc) {');
    const body = stall.slice(i, i + 400);
    expect(body).toContain('canDeliver');
    expect(body).toContain('if (!canDeliver(o)) return;');
    // mọi đường giao hàng (tay người chơi lẫn nhân viên) đều gọi handOver ⇒ chỉ cần một chốt
    expect(stall).toMatch(/this\.handOver\(/);
  });

  it('chạm vào khách không mời “Giao …” khi đơn đã giao', () => {
    expect(interact).toContain('!n.order.done');
    expect(interact).toContain('!n.data.leader.order.done');
  });
});
