// LƯỢT 77 — MÃ CHUYỂN MÁY.
// Người chơi dặn: *“làm một cơ chế lưu đơn giản, đổi giữa các điện thoại”*, và chọn kiểu **mã ngắn + máy chủ
// giữ hộ**. Bài này canh ba thứ dễ hỏng lặng lẽ: bộ ký tự của mã, đường lui “mã dài” (nén rồi giải nén phải ra
// đúng từng byte), và cách gọi máy chủ (đúng địa chỉ, câu báo lỗi đọc được).
import { describe, it, expect, vi } from 'vitest';
import {
  CODE_LEN, CODE_ABC, MAX_BYTES, cleanCode, validCode, makeCode, ttlText,
  packLong, unpackLong, looksLong, pushShort, pullShort, apiBase, checkServer, canShorten,
} from '../src/core/machuyen';

describe('mã 6 ký tự', () => {
  it('bảng chữ bỏ những ký tự dễ đọc nhầm trên điện thoại', () => {
    for (const ch of '0O1IL') expect(CODE_ABC).not.toContain(ch);
    expect(CODE_ABC.length).toBeGreaterThan(20);
  });

  it('chép mã lẫn dấu cách / chữ thường / số 0 vẫn ra đúng mã', () => {
    expect(cleanCode('abc 234')).toBe('ABC234');
    expect(cleanCode('A-B-C-2-3-4')).toBe('ABC234');
    // 0 và O không có trong bảng chữ ⇒ người chơi gõ nhầm là bị bỏ qua, không làm mã sai.
    expect(cleanCode('AOB1C23')).toBe('ABC23');
    expect(cleanCode('ab 23 4')).toBe('AB234');
  });

  it('chỉ nhận mã đúng 6 ký tự nằm trong bảng chữ', () => {
    expect(validCode('ABC234')).toBe(true);
    expect(validCode('abc 234')).toBe(true);
    expect(validCode('ABC23')).toBe(false);     // thiếu một ký tự
    expect(validCode('ABC2345')).toBe(false);   // dài quá (cắt còn 6 nhưng ký tự thứ 7 bị bỏ)
    expect(validCode('')).toBe(false);
  });

  it('mã sinh ra luôn hợp lệ và luôn dùng bảng chữ', () => {
    for (let i = 0; i < 200; i++) {
      const c = makeCode();
      expect(c.length).toBe(CODE_LEN);
      expect(validCode(c)).toBe(true);
      for (const ch of c) expect(CODE_ABC).toContain(ch);
    }
    // Cùng một nguồn ngẫu nhiên thì ra cùng mã (để test được), khác nguồn thì khác mã.
    expect(makeCode(() => 0)).toBe(CODE_ABC[0].repeat(CODE_LEN));
    expect(makeCode(() => 5)).toBe(CODE_ABC[5].repeat(CODE_LEN));
  });

  it('hạn của mã đọc ra thành câu tiếng Việt, không ra số trần', () => {
    expect(ttlText(-1)).toBe('đã hết hạn');
    expect(ttlText(30 * 60000)).toMatch(/phút/);
    expect(ttlText(5 * 3600000)).toBe('còn 5 giờ');
    expect(ttlText(3 * 86400000)).toBe('còn 3 ngày');
  });
});

describe('mã dài (đường lui khi không có máy chủ giữ mã)', () => {
  it('nén rồi giải nén ra đúng từng ký tự, kể cả chữ có dấu', async () => {
    const text = JSON.stringify({ day: 12, cash: 345000, name: 'Chị Hai — gánh bánh tráng trộn ở Chợ Xóm Chiều' });
    const code = await packLong(text);
    expect(code.startsWith('GHDP1:')).toBe(true);
    expect(code).not.toMatch(/\s/);              // một dòng, chép được vào tin nhắn
    expect(code.length).toBeLessThan(text.length + 60);
    expect(await unpackLong(code)).toBe(text);
  });

  it('mã dài dán lại có xuống dòng hay dấu cách vẫn đọc được', async () => {
    const text = JSON.stringify({ day: 3, bag: [{ id: 'banhtrang', n: 4 }] });
    const code = await packLong(text);
    const dan = ' ' + code.slice(0, 40) + '\n' + code.slice(40) + ' ';
    expect(looksLong(dan)).toBe(true);
    expect(await unpackLong(dan)).toBe(text);
  });

  it('chuỗi hỏng thì trả null, không ném lỗi ra giữa giao diện', async () => {
    expect(await unpackLong('')).toBeNull();
    expect(await unpackLong('không phải mã')).toBeNull();
    expect(await unpackLong('GHDP1:z!!!không-phải-base64')).toBeNull();
  });
});

describe('gọi máy chủ giữ mã', () => {
  it('địa chỉ mặc định nằm cạnh trang đang chạy', () => {
    expect(apiBase()).toBe('./api/save');
  });

  it('đẩy ván: PUT kèm mã cũ thì cập nhật chính mã đó, không xin mã mới', async () => {
    const calls: { url: string; method?: string; body?: any }[] = [];
    const fake = (async (url: string, init?: any) => {
      calls.push({ url, method: init?.method, body: init?.body });
      return { ok: true, status: 200, json: async () => ({ code: 'ABC234', expires: Date.now() + 1000 }) };
    }) as unknown as typeof fetch;
    const r = await pushShort('{"day":1}', 'abc 234', fake);
    expect(r.code).toBe('ABC234');
    expect(calls[0].url).toBe('./api/save/ABC234');
    expect(calls[0].method).toBe('PUT');
    expect(calls[0].body).toBe('{"day":1}');
  });

  it('đẩy lần đầu (không có mã) thì gọi địa chỉ gốc để máy chủ tự sinh mã', async () => {
    const urls: string[] = [];
    const fake = (async (url: string) => { urls.push(url); return { ok: true, status: 200, json: async () => ({ code: 'XY3456'.slice(0, 6), expires: 0 }) }; }) as unknown as typeof fetch;
    await pushShort('{}', undefined, fake);
    expect(urls[0]).toBe('./api/save/');
  });

  it('máy chủ từ chối vì quá lớn thì báo đúng lý do', async () => {
    const fake = (async () => ({ ok: false, status: 413, json: async () => ({}) })) as unknown as typeof fetch;
    await expect(pushShort('x'.repeat(MAX_BYTES + 10), undefined, fake)).rejects.toThrow(/quá lớn/i);
  });

  it('lấy ván: mã sai dạng thì không gọi máy chủ, mã không có thì báo “không thấy mã”', async () => {
    const spy = vi.fn();
    const fake = spy as unknown as typeof fetch;
    await expect(pullShort('ABC', fake)).rejects.toThrow(/6 ký tự/);
    expect(spy).not.toHaveBeenCalled();
    const notFound = (async () => ({ ok: false, status: 404, json: async () => ({}) })) as unknown as typeof fetch;
    await expect(pullShort('ABC234', notFound)).rejects.toThrow(/Không thấy mã/);
  });

  it('lấy ván thành công thì trả bản lưu và ngày trong ván', async () => {
    const fake = (async () => ({ ok: true, status: 200, json: async () => ({ text: '{"day":9}', day: 9, expires: 1 }) })) as unknown as typeof fetch;
    const r = await pullShort('abc234', fake);
    expect(r.text).toBe('{"day":9}');
    expect(r.day).toBe(9);
  });
});

describe('biết máy chủ có thật hay không', () => {
  it('hỏi /_health một lần; trả lời ok thì dùng mã ngắn, không có thì tự chuyển mã dài', async () => {
    const urls: string[] = [];
    const yes = (async (url: string) => { urls.push(url); return { ok: true, status: 200, json: async () => ({ ok: true }) }; }) as unknown as typeof fetch;
    expect(await checkServer(1000, yes)).toBe(true);
    expect(urls[0]).toBe('./api/save/_health');
    expect(canShorten()).toBe(true);

    // Trang tĩnh: /_health trả 404 ⇒ không mời người chơi dùng mã ngắn nữa.
    const no = (async () => ({ ok: false, status: 404, json: async () => ({}) })) as unknown as typeof fetch;
    expect(await checkServer(1000, no)).toBe(false);
    expect(canShorten()).toBe(false);
  });

  it('máy chủ chết hẳn (fetch ném lỗi) cũng coi là không có', async () => {
    const dead = (async () => { throw new Error('mất mạng'); }) as unknown as typeof fetch;
    expect(await checkServer(1000, dead)).toBe(false);
  });
});
