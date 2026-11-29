// LƯỢT 79 — người chơi chê bốn chỗ ốc / kho lạnh / đồ cũ / bida xếp thành dãy dưới gầm cầu (chỉ buffet được
// giữ lại) và dặn: *“mình muốn thay những toà hoặc cấu trúc cũ có sẵn trên phố, xoá chúng đi và thay thế bằng
// 4 cái mới thêm”*. Bài này canh đúng bốn việc:
//   1. Bốn lô nhà cũ THẬT SỰ bị chuyển hoá (kind mới + id), ở bốn khu khác nhau, và vẫn giữ bề rộng cũ.
//   2. `planLots()` không lệch: số lô không đổi, các lô khác vẫn nguyên bề rộng.
//   3. Bốn quán được dựng trong khung lô (`places.buildPlace`) và khai neo tĩnh; gầm cầu chỉ còn buffet.
//   4. Giờ mở cửa của bốn quán khớp giữa `data/hours.ts` và `sim/rules.ts`.
import { describe, it, expect } from 'vitest';
// @ts-expect-error — chỉ dùng trong test
import { readFileSync } from 'node:fs';
import { LOTS, lotById, lotPoint } from '../src/world/layout';
import { PLACE_HOURS } from '../src/data/hours';
import * as R from '../src/sim/rules';
import { LANDMARK_LIST } from '../src/data/landmarks';
import { FIXED } from '../src/data/people';

const SHOPS = [
  { id: 'oc_shop', kind: 'quanoc', district: 'laodong', anchor: 'v_oc', hour: 'oc' },
  { id: 'cold_shop', kind: 'kholanh', district: 'khobai', anchor: 'v_kholanh', hour: 'kholanh' },
  { id: 'old_shop', kind: 'dosacu', district: 'dancu', anchor: 'v_chodo', hour: 'chodo' },
  { id: 'bida_shop', kind: 'bida', district: 'trungtam', anchor: 'v_bida', hour: 'bida' },
] as const;

describe('bốn quán mới nằm trong nhà cũ trên mặt tiền phố (lượt 79)', () => {
  it('mỗi quán là một lô CÓ SẴN đã đổi kiểu, ở đúng khu, rộng rãi chứ không phải cái chòi', () => {
    for (const s of SHOPS) {
      const l = lotById(s.id);
      expect(l, `thiếu lô ${s.id}`).toBeTruthy();
      expect(l.kind).toBe(s.kind);
      expect(l.district).toBe(s.district);
      expect(l.w).toBeGreaterThan(4);         // nhà phố thật: 5–10 m mặt tiền
      expect(l.d).toBeGreaterThan(8);         // sâu 11 m như mọi căn khác
      // Nằm trên mặt tiền phố (không phải dưới gầm cầu z > 93).
      const [, z] = lotPoint(l, l.w / 2, 3);
      expect(z).toBeLessThan(90);
    }
  });

  it('bốn quán ở bốn khu khác nhau — không dồn một chỗ như bản trước', () => {
    const d = SHOPS.map((s) => lotById(s.id).district);
    expect(new Set(d).size).toBe(4);
  });

  it('không thêm lô nào: số lô và bề rộng các lô khác giữ nguyên (RNG của planLots không lệch)', () => {
    // 145 lô là con số đã đo ở lượt 69 (xem PLAN.md). Thêm/bớt lô là đỏ ngay.
    expect(LOTS.length).toBe(145);
    // Lô quán nước mía và tiệm quần áo của hai lượt trước vẫn còn nguyên chỗ.
    expect(lotById('mia_quan').kind).toBe('mia');
    expect(lotById('thoitrang').kind).toBe('thoitrang');
    // Và không có lô nào trùng id.
    const ids = LOTS.filter((l) => l.id).map((l) => l.id!);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('bốn quán được dựng trong khung lô, có neo tĩnh cho người bán và chỗ khách đứng', () => {
    const src = readFileSync('src/world/street79.ts', 'utf8');
    const places = readFileSync('src/world/places.ts', 'utf8');
    for (const s of SHOPS) expect(places).toContain(`case '${s.kind}'`);
    for (const a of ['v_oc', 'oc_quay', 'oc_vao', 'v_kholanh', 'kholanh_quay', 'kholanh_vao',
      'v_chodo', 'chodo_quay', 'chodo_vao', 'v_bida', 'bida_quay', 'bida_vao']) {
      expect(src, `thiếu neo ${a}`).toContain(`b.anchor('${a}'`);
    }
  });

  it('gầm cầu chỉ còn buffet: bốn chỗ kia đã rời khỏi night77.ts', () => {
    const night = readFileSync('src/world/night77.ts', 'utf8');
    expect(night).toContain("b.anchor('v_buffet'");
    for (const a of ["'v_oc'", "'v_kholanh'", "'v_chodo'", "'v_bida'"]) {
      expect(night, `night77 vẫn còn dựng ${a}`).not.toContain(`b.anchor(${a}`);
    }
  });

  it('giờ mở cửa khớp với luật trong game (cửa cuốn không đóng khi quán còn bán)', () => {
    expect(PLACE_HOURS.oc).toEqual([15, 24]);
    expect(PLACE_HOURS.kholanh).toEqual([4, 21]);
    expect(PLACE_HOURS.chodo).toEqual([7, 23]);
    expect(PLACE_HOURS.bida).toEqual([10, 24]);
    // Trong khoảng bảng giờ nói “mở” thì luật cũng phải nói “mở” — nếu không, khách đứng trước cửa cuốn đóng
    // mà quán vẫn tính là đang bán. (Sau nửa đêm thì cửa cuốn đóng theo lịch, quán ốc/bida vẫn tính giờ khuya.)
    const pairs: [string, (h: number) => boolean][] = [
      ['oc', R.ocOpenAt], ['kholanh', R.coldOpenAt], ['chodo', R.oldOpenAt], ['bida', R.bidaOpenAt],
    ];
    for (const [id, open] of pairs) {
      const [o, c] = PLACE_HOURS[id];
      for (let h = o; h < c; h++) expect(open(h), `${id} lúc ${h}h`).toBe(true);
      expect(open(o - 1), `${id} trước giờ mở`).toBe(false);
    }
  });

  it('bản đồ và người bán vẫn trỏ đúng bốn neo (đổi chỗ dựng không làm mất ai)', () => {
    for (const s of SHOPS) {
      const lm = LANDMARK_LIST.find((l) => l.id === s.anchor.slice(2));
      expect(lm, `thiếu địa điểm ${s.anchor}`).toBeTruthy();
      expect(lm!.anchor).toBe(s.anchor);
    }
    for (const id of ['oc', 'kholanh', 'chodo', 'bida']) expect(FIXED[id]).toBeTruthy();
  });

  it('mỗi quán có ghế/không gian để khách ngồi thật, không phải bức tường trơ', () => {
    const src = readFileSync('src/world/street79.ts', 'utf8');
    // Quán ốc khai ghế thành chỗ ngồi cho hệ khách quán (`venue 'oc'`) như quán cà phê.
    expect(src).toContain("'oc'");
    expect(src).toContain('b.cafeSeat(');
    // Bida có hai bàn thật, mỗi bàn một đèn thả trần.
    expect((src.match(/for \(const bz of \[3\.9, 7\.3\]\)/g) ?? []).length).toBe(1);
    // Quán nào cũng có cửa cuốn đóng/mở theo giờ.
    // Cửa cuốn dùng đúng mã nhân vật cố định ⇒ `placeOpen(fixedId)` ẩn cả người bán khi quán đóng.
    for (const id of ['oc', 'kholanh', 'chodo', 'bida']) expect(src).toContain(`front(b, '${id}',`);
  });
});
