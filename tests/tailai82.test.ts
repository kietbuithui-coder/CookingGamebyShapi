// LƯỢT 82 — “kh load đc” sau mỗi lần đẩy bản mới.
//
// Người chơi gặp đúng vòng lặp này hai lần: mình đẩy bản mới (tệp JS đổi tên), máy họ còn giữ
// `index.html` CŨ trong đệm (GitHub Pages cho HTML sống 10 phút) trỏ vào tệp JS vừa bị xoá ⇒ trắng trang,
// kẹt ở “Đang dựng thành phố…”, phải nhớ mở `?reset` mới vào được.
//
// Hai chốt chặn, bài này canh cả hai:
//   1) Bộ tự chữa trong index.html: lỗi tải tệp / quá 15 giây thì TỰ xoá đệm + mở lại MỘT lần
//      (sessionStorage để không lặp), lần sau mới hiện màn hình báo lỗi.
//   2) Bản web giữ lại vài tệp JS/CSS cũ (emptyOutDir: false + tools/prune-docs.mjs) để trang cũ trong đệm
//      vẫn tìm thấy tệp của nó trong lúc chờ đệm hết hạn.
import { describe, it, expect } from 'vitest';
import html from '../index.html?raw';
import vite from '../vite.config.ts?raw';
import pkg from '../package.json?raw';
import prune from '../tools/prune-docs.mjs?raw';

describe('tự chữa khi tệp game không tải được', () => {
  it('có hàm tự chữa, chỉ chạy MỘT lần trong 60 giây (lượt 87: mốc thời gian, không chỉ một ô “đã thử”)', () => {
    expect(html).toContain('function autoHeal()');
    expect(html).toContain("getItem('boot-heal-at')");
    expect(html).toContain("setItem('boot-heal-at'");
    expect(html).toMatch(/HEAL_GAP = 60000/);
    // mở lại với ?v= để né cả đệm HTML
    expect(html).toContain("'?v='");
  });

  it('tự chữa TRƯỚC khi hiện màn hình báo lỗi, ở cả hai đường (lỗi tệp và quá 15 giây)', () => {
    const scriptErr = html.slice(html.indexOf("addEventListener('error'"), html.indexOf("addEventListener('error'") + 500);
    expect(scriptErr).toContain('autoHeal()');
    expect(scriptErr.indexOf('autoHeal()')).toBeLessThan(scriptErr.indexOf('__boot.fail'));
    const timer = html.slice(html.indexOf('timer = setTimeout'), html.indexOf('timer = setTimeout') + 500);
    expect(timer).toContain('if (autoHeal()) return;');
    expect(timer.indexOf('autoHeal()')).toBeLessThan(timer.indexOf('__boot.fail'));
  });

  it('vào được game thì xoá dấu tự chữa, để lần cập nhật sau còn tự chữa được', () => {
    const ok = html.slice(html.indexOf('ok: function ()'), html.indexOf('ok: function ()') + 300);
    expect(ok).toContain("removeItem('boot-heal-at')");
  });

  it('báo lỗi rồi thì đồng hồ 15 giây thôi, không cướp lời báo bằng câu khác', () => {
    const fail = html.slice(html.indexOf('fail: function (msg)'), html.indexOf('fail: function (msg)') + 300);
    expect(fail).toContain('done = true');
    expect(fail).toContain('clearTimeout(timer)');
  });
});

describe('bản web giữ tệp cũ cho máy còn đệm', () => {
  it('không xoá sạch docs/ mỗi lần đóng gói', () => {
    expect(vite).toContain('emptyOutDir: false');
    expect(pkg).not.toContain('--emptyOutDir');
  });

  it('có bước dọn bớt, giữ vài bản gần nhất thay vì để phình mãi', () => {
    expect(pkg).toContain('node tools/prune-docs.mjs');
    expect(prune).toMatch(/const KEEP = \d+;/);
    expect(Number(/const KEEP = (\d+);/.exec(prune)![1])).toBeGreaterThanOrEqual(2);
  });
});
