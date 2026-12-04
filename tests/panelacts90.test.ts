// Lượt 90 — SOÁT NÚT CHẾT: mỗi nút `data-a` trong một bảng phải có hàm xử lý mà bảng ĐÓ nhìn thấy.
//
// Lỗi thật đã xảy ra: các nút của SỔ CHI NHÁNH (thuê/cho nghỉ người trông coi, thuê đầu bếp, chuyển món
// sang/về, đóng–mở, trả mặt bằng) được đăng ký BÊN TRONG nhánh `if (name === 'stall')` của bảng khác,
// nên mở bảng “Chi nhánh” bấm vào thì `acts[...]` ra `undefined` và… không có gì xảy ra, không báo lỗi.
// Test này đọc thẳng mã nguồn và bắt đúng kiểu lỗi đó, không cần trình duyệt.
import { describe, it, expect } from 'vitest';
// @ts-expect-error — chỉ dùng trong test, không cần kiểu của node
import { readFileSync } from 'node:fs';

const src = readFileSync('src/ui/panels.ts', 'utf8');
const lines = src.split('\n');
const PANEL_RE = /^\s*\}?\s*(?:else )?if \(name === '([a-z]+)'\)/;

/** Các bảng: {tên, dòng bắt đầu, dòng kết thúc} theo chuỗi `if (name === '…')`. */
const panels: { name: string; from: number; to: number }[] = [];
lines.forEach((l: string, i: number) => {
  const m = l.match(PANEL_RE);
  if (m) {
    if (panels.length) panels[panels.length - 1].to = i;
    panels.push({ name: m[1], from: i, to: lines.length });
  }
});

// Vài nút được xử lý NGAY trong trình bắt sự kiện (không qua `acts`), ví dụ mã PIN của menu ẩn.
const special = new Set([...src.matchAll(/closest\('\[data-a="([A-Za-z0-9_]+)"\]'\)/g)].map((m) => m[1]));

/** Object literal `const acts: Record<…> = { … }` — các khoá khai ở đây thấy được từ MỌI bảng. */
const baseFrom = lines.findIndex((l: string) => l.includes('const acts: Record<string'));
// `trimEnd()` vì Git trên Windows (core.autocrlf) để lại `\r` cuối dòng — so khớp cứng là
// `baseTo` thành -1, mọi khoá trong object literal không được tính, test báo “nút chết” oan.
const baseTo = lines.findIndex((l: string, i: number) => i > baseFrom && l.trimEnd() === '  };');

/**
 * Chỗ đăng ký `acts.<tên> = …` (hoặc khoá trong object literal) → dòng + thụt lề.
 * Quét bằng `matchAll` vì nhiều chỗ nhét 3–4 hàm trên cùng một dòng — quét `match` là bỏ sót, test báo sai.
 */
function registration(name: string): { line: number; indent: number }[] {
  const out: { line: number; indent: number }[] = [];
  lines.forEach((l: string, i: number) => {
    const indent = l.length - l.trimStart().length;
    for (const m of l.matchAll(/\bacts\.([A-Za-z0-9_]+)\s*=/g)) if (m[1] === name) out.push({ line: i, indent });
    if (i > baseFrom && i < baseTo) {
      for (const m of l.matchAll(/(?:^|[,{;])\s*([A-Za-z0-9_]+)\s*:\s*\(/g)) if (m[1] === name) out.push({ line: i, indent: 2 });
    }
  });
  return out;
}

describe('panels.ts — không còn nút chết', () => {
  it('đọc được các bảng trong panels.ts', () => {
    expect(panels.map((p) => p.name)).toContain('branch');
    expect(panels.length).toBeGreaterThan(8);
  });

  it('mọi nút data-a trong bảng chi nhánh đều có hàm xử lý mà bảng đó thấy', () => {
    const dead: string[] = [];
    for (const p of panels) {
      const text = lines.slice(p.from, p.to).join('\n');
      const used = [...new Set([...text.matchAll(/data-a="([A-Za-z0-9_]+)"/g)].map((m) => m[1]))];
      for (const name of used) {
        const regs = registration(name);
        // Bảng chỉ "nhìn thấy" hàm đăng ký ở cấp ngoài cùng (trước `function build()`) hoặc ngay trong bảng.
        const ok = special.has(name) || regs.some((r) => r.indent <= 4 || (r.line >= p.from && r.line < p.to));
        if (!ok) dead.push(`${p.name}:${name}`);
      }
    }
    expect(dead, `nút không có hàm xử lý: ${dead.join(', ')}`).toEqual([]);
  });

  it('nút của sổ chi nhánh (Lượt 90) đăng ký ở cấp ngoài cùng, không nằm trong bảng khác', () => {
    const buildLine = lines.findIndex((l: string) => l.includes('function build()'));
    for (const name of ['hireKeeper', 'fireKeeper', 'hireChef', 'fireChef', 'toBranch', 'fromBranch', 'toggleBranch', 'closeBranch']) {
      const regs = registration(name);
      expect(regs.length, `thiếu acts.${name}`).toBeGreaterThan(0);
      expect(regs.some((r) => r.indent === 2 && r.line < buildLine), `acts.${name} phải khai báo trước function build()`).toBe(true);
    }
  });
});
