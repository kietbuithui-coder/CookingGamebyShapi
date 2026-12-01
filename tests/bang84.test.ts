// LƯỢT 84 — TIỀN CÔNG VIỆC BĂNG ĐÃ HẠ.
//
// Người chơi xem bảng thu nhập rồi nói: *“các việc làm băng nhóm đang cho tổng bao nhiêu tiền (tôi nghĩ là quá
// nhiều)”*. Đo lại đúng là quá nhiều: hai ca băng + thưởng cảnh “làm tới” + 25 % tay nghề ra **295.000₫
// (bậc 1) … 508.000₫ (bậc 4)** trong 2,5–3 tiếng, so với **132.000₫/180 phút** của nghề lương thiện tốt nhất.
//
// Bài này canh BA điều, để lần sau có ai chỉnh số thì không lỡ tay:
//   1. mỗi ca băng trả **không quá ~2 lần** nghề lương thiện tốt nhất tính theo phút;
//   2. trọn một ngày băng (2 ca + thưởng cảnh + tay nghề) **không quá 250.000₫** ở mọi bậc;
//   3. thưởng cảnh “làm tới” phải **nhỏ hơn tiền công của chính ca đó** — cảnh là thêm, không phải nguồn thu.
import { describe, it, expect } from 'vitest';
import * as G from '../src/data/gang';
import { jobSkillBonus } from '../src/sim/gang';

/** Nghề lương thiện tốt nhất tính theo phút: chạy bàn 44.000₫/60 phút. */
const LEGAL_BEST_PER_MIN = 44000 / 60;
/** Ngày lương thiện tốt nhất (3 ca chạy bàn = 180 phút): 132.000₫. */
const LEGAL_BEST_DAY = 44000 * 3;

/** Tiền công một ca sau khi băng ăn phần (`rank.cut`), làm tròn nghìn như `doJob`. */
const payOf = (j: G.GangJob, cut: number) => Math.round((j.pay * (1 - cut)) / 1000) * 1000;

/** Trọn một ngày băng: hai ca (bộ đếm ca dùng chung, trần 2) + thưởng cảnh + thưởng tay nghề hoàn hảo. */
function bestDay(rank: G.GangRank): number {
  const cut = rank.cut;
  const jobs = G.GANG_JOB_LIST.filter((j) => j.minTier <= rank.tier);
  let best = 0;
  for (const a of jobs) for (const b of jobs) {
    if (a.id !== b.id && (a.perDay < 1 || b.perDay < 1)) continue;
    if (a.id === b.id && a.perDay < 2) continue;
    const base = payOf(a, cut) + payOf(b, cut);
    const skill = jobSkillBonus(base, 4, 4).bonus;
    const bonus = (G.GANG_CUTS[a.id]?.bonus ?? 0) + (G.GANG_CUTS[b.id]?.bonus ?? 0);
    best = Math.max(best, base + skill + bonus);
  }
  return best;
}

describe('tiền công việc băng — đã hạ về mức “hơn lương thiện, không phải máy in tiền”', () => {
  it('mỗi ca băng trả không quá 2 lần nghề lương thiện tốt nhất (tính theo phút)', () => {
    for (const j of G.GANG_JOB_LIST) {
      const perMin = j.pay / j.mins;
      expect(perMin / LEGAL_BEST_PER_MIN, j.id).toBeLessThanOrEqual(2);
      expect(perMin, j.id).toBeGreaterThan(300);       // vẫn phải đáng làm
    }
  });

  it('một ngày băng (2 ca + thưởng cảnh + tay nghề) không quá 250.000₫ ở mọi bậc', () => {
    for (const r of G.GANG_RANKS) {
      const day = bestDay(r);
      expect(day, `bậc ${r.tier}`).toBeLessThanOrEqual(250000);
      // Và vẫn phải hơn một ngày chạy bàn, nếu không thì chẳng ai thèm theo băng.
      expect(day, `bậc ${r.tier}`).toBeGreaterThan(LEGAL_BEST_DAY);
    }
  });

  it('thưởng cảnh “làm tới” nhỏ hơn tiền công của chính ca đó', () => {
    for (const j of G.GANG_JOB_LIST) {
      const c = G.GANG_CUTS[j.id];
      expect(c.bonus, j.id).toBeLessThan(j.pay);
      expect(c.bonus, j.id).toBeLessThanOrEqual(j.pay * 0.45);
    }
  });

  it('càng lên bậc càng bị băng ăn phần, nên tiền về tay không phình theo bậc', () => {
    const t1 = payOf(G.GANG_JOBS.giao, G.GANG_RANKS[0].cut);
    const t6 = payOf(G.GANG_JOBS.giao, G.GANG_RANKS[5].cut);
    expect(t6).toBeLessThan(t1);
    expect(t6 / t1).toBeGreaterThan(0.6);              // cắt 30 % là cùng, không bị bào trắng
  });

  it('thưởng tay nghề hoàn hảo là 20 % tiền công, không phải một nửa', () => {
    const b = jobSkillBonus(100000, 4, 4);
    expect(b.bonus).toBe(20000);
    expect(jobSkillBonus(100000, 0, 4).bonus).toBe(0);
  });

  it('các con số cũ (quá đậm) không được quay lại', () => {
    // Giữ nguyên văn bản để lần sau ai đó “trả lại như cũ” thì bài này đỏ ngay.
    expect(G.GANG_JOBS.gac.pay).toBe(25000);
    expect(G.GANG_JOBS.boc.pay).toBe(42000);
    expect(G.GANG_JOBS.giao.pay).toBe(68000);
    expect(G.GANG_JOBS.giu.pay).toBe(52000);
    expect(G.GANG_JOBS.thu.pay).toBe(84000);
    expect(G.GANG_CUTS.thu.bonus).toBe(36000);
    expect(G.GANG_CUTS.giao.bonus).toBe(30000);
  });
});
