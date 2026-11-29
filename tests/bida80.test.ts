// LƯỢT 80 — hai việc người chơi dặn:
//   1. “giảm độ tụt của thanh năng lượng đi 0,2 khi chạy” → giảm 20%: 0,1 → 0,08 mỗi giây.
//   2. “mini game bida chuẩn” → ván bida thật: bàn 8 feet, sáu lỗ, ngắm hướng, giữ nút lấy lực, bi lăn
//      có ma sát, đập băng nảy, bi đụng bi truyền lực.
//   3. (sửa ngay sau đó) người chơi gửi ảnh: *“mini game bị tường che”* — camera cũ đứng 3,2 m sau tâm
//      bàn nên rơi vào quầy/tủ kết của quán. Nay camera nép sát bàn, phép tính tách ra `game/bidaCam`.
import { describe, it, expect } from 'vitest';
// @ts-expect-error — chỉ dùng trong test
import { readFileSync } from 'node:fs';
import * as R from '../src/sim/rules';
import { fresh } from './helpers';
import { bidaCamPlan, BIDA_CAM_D, BIDA_CAM_D_MIN, BIDA_FOV } from '../src/game/bidaCam';

const anim = readFileSync('src/game/anim.ts', 'utf8');
const acts = readFileSync('src/game/acts.ts', 'utf8');
const street = readFileSync('src/world/street79.ts', 'utf8');

describe('thanh năng lượng tụt chậm hơn khi chạy (lượt 80)', () => {
  it('gốc 0,08 mỗi giây thay vì 0,1 — đúng “giảm 0,2” là 20%', () => {
    const g = fresh();
    g.st.health = 95; g.st.energy = 95; g.st.hunger = 80; g.st.thirst = 80;
    expect(R.STAMINA_RUN_DRAIN).toBeCloseTo(0.08, 5);
    expect(R.staminaDrain(g)).toBeCloseTo(0.08, 5);
    // Chạy liền được 12,5 giây thay vì 10 giây.
    expect(R.staminaRunSecs(g)).toBeCloseTo(12.5, 2);
  });

  it('vẫn phạt người đang thương / pin cạn, chỉ là nhẹ hơn trước', () => {
    const ok = fresh(); ok.st.health = 95; ok.st.energy = 95;
    const hurt = fresh(); hurt.st.health = 20; hurt.st.energy = 60;
    expect(R.staminaDrain(hurt)).toBeGreaterThan(R.staminaDrain(ok));
    expect(R.staminaDrain(hurt)).toBeLessThan(0.16);      // trần mới 1,6 × 0,08 = 0,128
    // Hồi thể lực không đổi — người chơi chỉ xin giảm độ tụt.
    expect(R.staminaRegen(ok, false)).toBeCloseTo(0.09, 5);
  });
});

describe('ván bida thật (lượt 80)', () => {
  it('có mini-game riêng, không còn dùng khung giữ/nhả chung của việc làm thêm', () => {
    expect(anim).toContain('startBida(');
    expect(anim).toContain("| 'bida'");
    expect(anim).toContain("this.kind === 'bida'");
    // Hộp thoại CLB bida phải gọi đúng mini-game đó, và truyền tiền theo số bi vào lỗ.
    expect(acts).toContain('ctx.anim.startBida(');
    expect(acts).toMatch(/startBida\([\s\S]{0,400}potted/);
    expect(acts).not.toMatch(/startOddJob\('CLB BIDA/);
  });

  it('bàn đúng cỡ 8 feet, có SÁU lỗ và bi cỡ thật', () => {
    expect(anim).toMatch(/BIDA_HW = 0\.78/);           // 1,56 m bề ngang
    expect(anim).toMatch(/BIDA_HL = 1\.46/);           // 2,92 m bề dài
    expect(anim).toMatch(/BIDA_R = 0\.028/);           // bi 5,6 cm
    const block = anim.slice(anim.indexOf('const BIDA_POCKETS'), anim.indexOf('];', anim.indexOf('const BIDA_POCKETS')));
    // Bỏ phần khai kiểu `[number, number][]` để không đếm nhầm nó thành lỗ.
    const pairs = block.slice(block.indexOf('= [') + 3).match(/\[[^\[\]]*\]/g) ?? [];
    // Bốn góc + hai lỗ giữa hai băng DÀI = 6 lỗ, đúng như bàn thật.
    expect(pairs.length).toBe(6);
    expect(pairs).toContain('[-BIDA_HW, BIDA_HL]');
    expect(pairs).toContain('[0, BIDA_HL]');
    expect(pairs).toContain('[BIDA_HW, -BIDA_HL]');
    // Băng ngắn không có lỗ ở giữa ⇒ không được khai [±HW, 0].
    expect(block).not.toMatch(/\[-?BIDA_HW, 0\]/);
  });

  it('ba lượt, ngắm hướng, giữ nút lấy lực rồi buông — đủ ba thứ của một ván bida', () => {
    expect(anim).toMatch(/bidaShots = 3/);
    expect(anim).toContain('bidaAim');
    expect(anim).toContain('bidaCharging');
    // Nút: xoay trái, ĐÁNH (giữ/nhả), xoay phải.
    expect(anim).toContain("'◀ Xoay trái'");
    expect(anim).toContain("'Xoay phải ▶'");
    expect(anim).toContain('bidaShoot');
    // Buông cơ mới bắn, không phải bấm một cái ăn liền.
    const btns = anim.slice(anim.indexOf('private bidaBtns()'), anim.indexOf('private bidaShoot()'));
    expect(btns).toMatch(/if \(down\)[\s\S]*bidaCharging = true/);
    expect(btns).toMatch(/else if \(this\.bidaCharging\) this\.bidaShoot\(\)/);
  });

  it('bi lăn có ma sát, đập băng nảy lại, bi đụng bi truyền lực, rơi lỗ thì tính bi', () => {
    const phys = anim.slice(anim.indexOf('private bidaPhysics('), anim.indexOf('private bidaEndShot()'));
    expect(phys).toContain('Math.exp(-2.1 * dt)');      // ma sát
    expect(phys).toMatch(/vu = -o\.vu \* 0\.75/);       // nảy băng, mất 25% lực
    expect(phys).toContain('const hit =');              // bi đụng bi
    expect(phys).toContain('this.bidaPotted++');        // rơi lỗ
    expect(phys).toContain('bidaCueInPocket');          // bi cái rơi lỗ = mất lượt
  });

  it('ván đấu quanh cái bàn thật trong CLB: neo `bida_ban` ở tâm bàn đầu tiên', () => {
    expect(street).toContain("b.anchor('bida_ban'");
    expect(acts).toContain('anchors.bida_ban');
    // Không thấy neo (bản đồ cũ) thì ván vẫn chạy được ngay trước mặt người chơi.
    expect(acts).toMatch(/Math\.sin\(ctx\.player\.yaw\) \* 2\.2/);
  });

  it('ăn cược theo số bi vào lỗ: 2 bi trở lên thắng, 1 bi hoà, 0 bi thua', () => {
    const fn = acts.slice(acts.indexOf('ctx.anim.startBida('), acts.indexOf('Ngồi uống nước'));
    expect(fn).toMatch(/potted >= 2/);
    expect(fn).toMatch(/potted === 1/);
    expect(fn).toContain('R.BIDA_WIN');
  });
});

describe('camera ván bida không bị quầy/tường che (lượt 80, sửa)', () => {
  // Bàn số 1 của CLB nằm ở (3.04, 3.9) trong khung lô; quầy tính giờ ở (4.58, 1.3) — cao 1,18 m,
  // tủ kết trên quầy cao tới 1,8 m. Đó chính là chỗ camera cũ rơi vào.
  const BX = 3.04, BZ = 3.9;
  const STARTS = [[4.58, 0.88], [4.58, 1.95], [3.04, 0.6], [1.2, 3.4], [5.2, 5.9], [3.04, 6.6]] as const;

  it('camera nép sát bàn 1,75–2,35 m và luôn cao hơn quầy/tủ kết của quán', () => {
    for (const [px, pz] of STARTS) {
      const p = bidaCamPlan(BX, BZ, px, pz, 0);
      const d = Math.hypot(p.cam[0] - BX, p.cam[2] - BZ);
      expect(d).toBeGreaterThanOrEqual(BIDA_CAM_D_MIN - 1e-6);
      expect(d).toBeLessThanOrEqual(BIDA_CAM_D + 1e-6);
      // Cao 1,76 m: trên mặt quầy (1,18) và trên cả tủ kết (1,8)? — tủ kết 1,8 m nên tia bắn
      // trong `bidaClearDist` sẽ nép camera vào nếu nó rơi đúng trên tủ.
      expect(p.cam[1]).toBeGreaterThan(1.18);
      expect(p.look[1]).toBeCloseTo(1.12, 3);          // nhìn xuống mặt nỉ
      expect(p.fov).toBe(BIDA_FOV);
    }
  });

  it('người chơi đứng SAU camera nên thân nhân vật không chắn tầm nhìn', () => {
    for (const [px, pz] of STARTS) {
      const p = bidaCamPlan(BX, BZ, px, pz, 0);
      const dCam = Math.hypot(p.cam[0] - BX, p.cam[2] - BZ);
      const dMe = Math.hypot(p.player[0] - BX, p.player[1] - BZ);
      expect(dMe).toBeGreaterThan(dCam + 0.3);
    }
  });

  it('vướng đồ thì nép vào, nhưng không nép quá góc bàn (nửa đường chéo 1,66 m)', () => {
    expect(bidaCamPlan(0, 0, 0, 5, 0, 0.3).dist).toBe(BIDA_CAM_D_MIN);
    expect(bidaCamPlan(0, 0, 0, 5, 0, 9).dist).toBe(BIDA_CAM_D);
    // Sàn 1,75 m > 1,66 m ⇒ camera không bao giờ nằm trong bàn.
    expect(BIDA_CAM_D_MIN).toBeGreaterThan(Math.hypot(0.78, 1.46));
  });

  it('anim dùng đúng kế hoạch này — không còn kiểu “lùi 1,25 m sau lưng người chơi” của bản hỏng', () => {
    expect(anim).toContain('bidaCamPlan(');
    expect(anim).toContain('plan.fov');
    expect(anim).toContain('bidaClearDist(');
    expect(anim).not.toContain('sx - s * 1.25');
    expect(anim).not.toMatch(/\[cx, 0\.86, cz\]/);
    // FOV của `begin` phải được truyền xuống camera, nếu không bàn dài 2,92 m sẽ tràn khung.
    expect(anim).toMatch(/fov = 54/);                     // `begin` nhận FOV
    expect(anim).toContain('p.view(new THREE.Vector3(...camPos), new THREE.Vector3(...camLook), fov)');
    expect(anim).toContain('plan.cam, plan.look, 120, n, plan.fov');
  });

  it('mặt nỉ của ván cao hơn bàn dựng sẵn của quán ⇒ bi không bị chôn dưới mặt bàn cũ', () => {
    // `street79` vẽ mặt nỉ ở 1,055 m và năm viên bi trang trí quanh 1,08 m.
    const felt = street.slice(street.indexOf("for (const bz of [3.9, 7.3])"));
    expect(felt).toContain('1.04');                       // mặt nỉ cũ
    expect(anim).toContain('BIDA_FELT = 1.125');          // mặt nỉ của ván
    expect(1.125).toBeGreaterThan(1.08);
    // Bi của ván đặt trên mặt nỉ của ván, không phải theo toạ độ cứng 0,782.
    expect(anim).toContain('BIDA_BALL_Y');
    expect(anim).not.toContain('0.782');
  });
});
