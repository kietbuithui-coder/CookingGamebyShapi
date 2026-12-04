// Lượt 88 — canh cho AGENTS.md (bản đồ dự án) không bị mục.
//
// Người chơi dặn: *“làm 1 tệp đường dẫn để các agent khác hoặc bạn truy cập cho nhanh, đỡ mò”*. Bản đồ chỉ có
// giá trị khi nó ĐÚNG: mỗi đường dẫn nó chỉ ra phải có thật, mã PIN và số lần bấm phải khớp hằng số trong mã,
// và các lệnh nó khuyên chạy phải có trong `package.json`. Không có bài này thì ba tháng nữa bản đồ thành
// bẫy mới — đúng kiểu lỗi PIN `438291` từng nằm trong `SUA_NHANH.md` trong khi mã là `777123`.
import { describe, it, expect } from 'vitest';
// @ts-expect-error — chỉ dùng trong test, không cần kiểu của node
import { existsSync, readFileSync } from 'node:fs';
import { DEV_PIN, DEV_TAPS } from '../src/game/devPoints';
import { CHANGELOG } from '../src/data/changelog';

const agents = readFileSync('AGENTS.md', 'utf8');
const quick = readFileSync('SUA_NHANH.md', 'utf8');
const playbook = readFileSync('PLAYBOOK.md', 'utf8');
const readme = readFileSync('README.md', 'utf8');
const todo = readFileSync('TODO.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };

describe('AGENTS.md — bản đồ dự án cho người/agent mới vào', () => {
  it('mọi đường dẫn trong bản đồ đều có thật', () => {
    // Bắt các đường dẫn trong dấu `…` như `src/sim/rules.ts`; bỏ qua mẫu có `*` (glob) và URL.
    const paths = [...agents.matchAll(/`((?:src|tests|tools|docs)\/[A-Za-z0-9_./-]+)`/g)].map((m) => m[1]);
    expect(paths.length).toBeGreaterThan(20);
    // Thư mục ĐẦU RA của probe (`out/`) nằm trong .gitignore và chỉ được tạo ở lần chạy đầu tiên,
    // nên bản sao mới (hoặc sandbox vừa dọn thư mục đầu ra) không có nó — không phải tài liệu sai.
    const OUTPUT_DIRS = ['tools/probe/out/'];
    const missing = [...new Set(paths)].filter((p) => !OUTPUT_DIRS.includes(p) && !existsSync(p));
    expect(missing, `bản đồ nhắc tệp không còn: ${missing.join(', ')}`).toEqual([]);
  });

  it('mã PIN và số lần bấm trong bản đồ khớp hằng số trong mã', () => {
    expect(agents).toContain(`\`${DEV_PIN}\``);
    expect(agents).toContain(`bấm ${DEV_TAPS} lần`);
    // Bảng tra nhanh cũng phải khớp — đây đúng là chỗ từng ghi sai PIN.
    expect(quick).toContain(`PIN \`${DEV_PIN}\``);
    expect(quick).toContain(`bấm ${DEV_TAPS} lần`);
    // Người chơi đọc README, người sửa đọc PLAYBOOK/TODO — cả ba phải cùng một mã.
    // (DESIGN và PLAN còn giữ `438291` trong các bảng “trước/sau” của lượt 64: đó là lịch sử, đừng sửa.)
    for (const [name, doc] of [['README.md', readme], ['PLAYBOOK.md', playbook], ['TODO.md', todo]] as const) {
      expect(doc, `${name} phải ghi đúng PIN hiện tại`).toContain(`\`${DEV_PIN}\``);
    }
  });

  it('nhắc đúng trần nhật ký trong game (8 bản)', () => {
    expect(agents).toContain('tối đa 8 bản');
    expect(CHANGELOG.length).toBeLessThanOrEqual(8);
  });

  it('các lệnh khuyên chạy đều có trong package.json', () => {
    for (const s of ['dev', 'build', 'build:pages', 'test', 'typecheck']) expect(pkg.scripts[s], `thiếu script ${s}`).toBeTruthy();
    for (const s of ['npm run dev', 'npm test', 'npm run typecheck', 'npm run build', 'npm run build:pages']) {
      expect(agents).toContain(s);
    }
    // Lệnh thử giao diện thật: phải trỏ đúng trình chạy probe đang có.
    expect(agents).toContain('tools/probe/play.mjs');
    expect(existsSync('tools/probe/play.mjs')).toBe(true);
  });

  it('giữ đủ 11 luật và 4 chỗ phải cập nhật mỗi lượt', () => {
    for (const k of ['Đọc trước khi sửa', 'Mã là sự thật', 'Không đoán', 'Luật vào `sim`', 'bắt buộc',
      'Thay đổi nhỏ', 'cập nhật 4 chỗ', 'tiếng Việt', 'Chỉ báo xong khi', 'Đi qua PR', 'Báo cáo trung thực']) {
      expect(agents, `luật thiếu: ${k}`).toContain(k);
    }
    for (const f of ['src/data/changelog.ts', 'src/game/devPoints.ts', 'PLAN.md', 'TODO.md']) expect(agents).toContain(f);
  });

  it('PLAYBOOK trỏ người mới về bản đồ (một chỗ vào duy nhất)', () => {
    expect(playbook).toContain('AGENTS.md');
  });
});
