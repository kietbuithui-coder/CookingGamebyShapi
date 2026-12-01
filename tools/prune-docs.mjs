/**
 * Dọn bản đóng gói cũ trong docs/ (bản web công khai) — LƯỢT 82.
 *
 * Vì sao không xoá sạch: mỗi lần đẩy bản mới, `docs/index.html` đổi sang tệp JS có hàm băm mới. Nhưng
 * trình duyệt của người chơi có thể còn giữ `index.html` CŨ trong đệm (GitHub Pages để HTML sống 10 phút),
 * và trang cũ đó trỏ vào tệp JS đã bị xoá ⇒ màn hình trắng, kẹt ở “Đang dựng thành phố…”.
 * Vì vậy `vite.config.ts` đặt `emptyOutDir: false` (giữ tệp cũ lại) và tệp này chỉ dọn bớt: giữ KEEP bản
 * gần nhất, xoá phần còn lại cho kho khỏi phình.
 */
import { readdirSync, statSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const KEEP = 3; // số bản JS/CSS gần nhất được giữ (đủ cho mọi đệm cũ trong vài chục phút)
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'docs', 'assets');

const groups = { js: /^index-.+\.js$/, css: /^index-.+\.css$/ };
let removed = 0;

for (const [kind, re] of Object.entries(groups)) {
  const files = readdirSync(dir)
    .filter((f) => re.test(f))
    .map((f) => ({ f, t: statSync(join(dir, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t); // mới nhất trước
  for (const { f } of files.slice(KEEP)) {
    unlinkSync(join(dir, f));
    removed++;
    console.log(`  dọn ${kind} cũ: ${f}`);
  }
  console.log(`  ${kind}: giữ ${Math.min(files.length, KEEP)}/${files.length} bản`);
}

console.log(removed ? `Đã dọn ${removed} tệp cũ trong docs/assets.` : 'docs/assets đã gọn, không phải dọn.');
