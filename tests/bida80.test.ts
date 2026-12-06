// LƯỢT 80 — hai việc người chơi dặn:
//   1. “giảm độ tụt của thanh năng lượng đi 0,2 khi chạy” → giảm 20%: 0,1 → 0,08 mỗi giây.
//   2. “mini game bida chuẩn” → ván bida thật: bàn 8 feet, sáu lỗ, ngắm hướng, giữ nút lấy lực, bi lăn
//      có ma sát, đập băng nảy, bi đụng bi truyền lực.
//   3. (sửa lần 1) người chơi gửi ảnh: *“mini game bị tường che”* — camera cũ đứng 3,2 m sau tâm bàn nên
//      rơi vào quầy/tủ kết của quán ⇒ camera nép sát bàn (`game/bidaCam`).
//   4. (sửa lần 2) người chơi báo *“cả chơi bida và xem đều không hoạt động (bị trừ tiền)”* ⇒ bàn được
//      vẽ hẳn trên **khung canvas 2D** (`game/bidaBoard`), không phụ thuộc camera/tường nữa; lượt “ngồi
//      uống nước coi người ta chơi” cũng mở một ván coi thật; mở ván lỗi thì **trả lại tiền**.
import { describe, it, expect } from 'vitest';
// @ts-expect-error — chỉ dùng trong test
import { readFileSync } from 'node:fs';
import * as R from '../src/sim/rules';
import { fresh } from './helpers';
import { bidaCamPlan, BIDA_CAM_D, BIDA_CAM_D_MIN, BIDA_FOV } from '../src/game/bidaCam';
import {
  bidaBoardLayout, firstContact, drawBidaBoard, wrapAngle,
  BIDA_HW, BIDA_HL, BIDA_R, BIDA_POCKETS, BIDA_SHOTS, BIDA_AIM_SPEED, BIDA_HIT_POWER,
} from '../src/game/bidaBoard';

const anim = readFileSync('src/game/anim.ts', 'utf8');
const board = readFileSync('src/game/bidaBoard.ts', 'utf8');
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
    expect(board).toMatch(/BIDA_HW = 0\.78/);          // 1,56 m bề ngang
    expect(board).toMatch(/BIDA_HL = 1\.46/);          // 2,92 m bề dài
    expect(board).toMatch(/BIDA_R = 0\.028/);          // bi 5,6 cm
    const block = board.slice(board.indexOf('BIDA_POCKETS'), board.indexOf('];', board.indexOf('BIDA_POCKETS')));
    // Bỏ phần khai kiểu `[number, number][]` để không đếm nhầm nó thành lỗ.
    const pairs = block.slice(block.indexOf('= [') + 3).match(/\[[^\[\]]*\]/g) ?? [];
    // Lượt 95: bàn vẽ dọc nên băng dài nằm ở hai bên (u = ±HW). Bốn góc + hai lỗ giữa băng dài = 6 lỗ.
    expect(pairs.length).toBe(6);
    expect(pairs).toContain('[-BIDA_HW, -BIDA_HL]');
    expect(pairs).toContain('[BIDA_HW, -BIDA_HL]');
    expect(pairs).toContain('[-BIDA_HW, 0]');
    expect(pairs).toContain('[BIDA_HW, 0]');
    // Băng ngắn (v = ±HL) chỉ có lỗ ở hai góc ⇒ không được khai lỗ giữa ở [0, ±HL].
    expect(block).not.toMatch(/\[0, -?BIDA_HL\]/);
  });

  it('ba lượt, ngắm hướng, giữ nút lấy lực rồi buông — đủ ba thứ của một ván bida', () => {
    expect(anim).toMatch(/bidaShots = BIDA_SHOTS/);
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

  it('luật ăn thua: vào CẢ 3 bi mới ăn cược, 2 bi là hoà, 1 bi trở xuống vẫn thua 15.000₫', () => {
    const at = acts.indexOf('const open = () =>');
    const fn = acts.slice(at, acts.indexOf('Ngồi uống nước', at));
    expect(fn).toMatch(/if \(potted >= 3\)/);                 // cả 3 bi ⇒ thắng, ăn cược
    expect(fn).toContain('R.BIDA_WIN');
    expect(fn).toMatch(/else if \(potted === 2\)/);           // 2 bi ⇒ hoà, hoàn tiền bàn
    expect(fn).toMatch(/potted === 2\)[\s\S]{0,160}cash \+= R\.BIDA_FEE/);
    // 1 bi trở xuống ⇒ THUA, không hoàn tiền bàn.
    expect(fn).toMatch(/else \{[\s\S]{0,200}thua ván, mất \$\{money\(R\.BIDA_FEE\)\}/);
    expect(fn).not.toMatch(/potted >= 2/);                     // không còn cấp bậc cũ
    expect(fn).not.toMatch(/else if \(potted === 1\)/);
    expect(fn).toMatch(/potted === 1 \? 'Một bi thì chưa tính, hai bi mới hoà/);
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

  it('bàn của ván không còn là hình khối 3D trong cảnh ⇒ không thể bị quầy/tường che nữa', () => {
    // Bản 3D cũ: dựng bàn, bi, cơ bằng `addMesh` trong cảnh — camera đứng đâu là hỏng ở đó.
    expect(anim).not.toContain('BIDA_FELT');
    expect(anim).not.toContain('bidaStick');
    expect(anim).not.toContain('bidaCueMesh');
    // Nay bàn do khung vẽ 2D lo.
    expect(anim).toContain("from './bidaBoard'");
    expect(anim).toContain('drawBidaBoard(');
    expect(anim).toContain("document.createElement('canvas')");
    expect(anim).toContain("className = 'bida-wrap'");
    // Gắn vào `#cook` (lớp `.custom` bên trong mặc định bị ẩn ⇒ bàn vẽ ra mà không thấy).
    expect(anim).toContain("document.querySelector('#cook')");
    // Dọn khung vẽ khi hết ván, không để canvas nằm lại trên màn hình.
    expect(anim).toMatch(/stop\(\)[\s\S]{0,200}bidaBoardClose\(\)/);
    expect(readFileSync('src/ui/style.css', 'utf8')).toContain('.bida-canvas');
  });

  it('khung vẽ chia đúng tỉ lệ bàn 1,56 × 2,92 m và luôn nằm gọn trong khung', () => {
    for (const [w, h] of [[240, 414], [600, 300], [320, 240]] as const) {
      const L = bidaBoardLayout(w, h);
      const [x0, y0] = L.toPx(-BIDA_HW - 0.11, -BIDA_HL - 0.11);
      const [x1, y1] = L.toPx(BIDA_HW + 0.11, BIDA_HL + 0.11);
      expect(x0).toBeGreaterThanOrEqual(0); expect(x1).toBeLessThanOrEqual(w);
      expect(y0).toBeGreaterThanOrEqual(0); expect(y1).toBeLessThanOrEqual(h);
      // Tỉ lệ mét/điểm ảnh là một số duy nhất cho cả hai trục ⇒ bàn không bị kéo méo.
      expect(x1 - x0).toBeCloseTo((BIDA_HW * 2 + 0.22) * L.scale, 6);
      expect(Math.abs(y1 - y0)).toBeCloseTo((BIDA_HL * 2 + 0.22) * L.scale, 6);
      // `v` dương là hướng LÊN trên màn hình.
      expect(L.toPx(0, 1)[1]).toBeLessThan(L.toPx(0, 0)[1]);
    }
  });

  it('đường ngắm biết chỗ chạm đầu tiên: băng hay bi khác', () => {
    // Không có bi nào trên đường: chạm băng dài phía trên, cách tâm bi cái (1,46 − 0,028 + 0,85) m.
    const cue = { u: 0, v: -0.85 };
    expect(firstContact(cue, 0, 1, []).t).toBeCloseTo(BIDA_HL - BIDA_R + 0.85, 3);
    // Có bi ngay trước mặt: dừng ở chỗ hai bi vừa chạm nhau.
    const c = firstContact(cue, 0, 1, [{ u: 0, v: 0.3, color: '#fff', num: 9, alive: true }]);
    expect(c.t).toBeCloseTo(1.15 - BIDA_R * 2, 3);
    // Bi đã vào lỗ thì không cản đường nữa.
    expect(firstContact(cue, 0, 1, [{ u: 0, v: 0.3, color: '#fff', num: 9, alive: false }]).t)
      .toBeCloseTo(BIDA_HL - BIDA_R + 0.85, 3);
  });

  it('lượt “ngồi uống nước coi người ta chơi” nay mở một ván COI thật, không im lặng trừ 5.000₫', () => {
    const watch = acts.slice(acts.indexOf('uống nước'), acts.indexOf('cách cầm cơ'));
    expect(watch).toContain('}, true);');                     // tham số watch = true
    expect(watch).toMatch(/R\.consume\(g, \{ t: 20/);         // hết ván mới tính tiền nước
    expect(watch).toMatch(/catch[\s\S]{0,200}cash \+= 5000/);  // lỗi thì trả lại tiền nước
    // Chế độ coi: máy tự canh cơ, chỉ có một nút “đang coi”.
    expect(anim).toContain('bidaWatch');
    expect(anim).toContain("'Đang coi chú Chín đánh…'");
    expect(anim).toMatch(/if \(this\.bidaWatch && !this\.bidaRolling/);
  });

  it('mở ván mà lỗi thì trả lại tiền bàn chứ không im lặng mất 15.000₫', () => {
    const at = acts.indexOf('const open = () =>');
    const fn = acts.slice(at, at + 2200);
    expect(fn).toContain('try {');
    expect(fn).toMatch(/catch[\s\S]{0,200}g\.cash \+= R\.BIDA_FEE/);
    expect(fn).toMatch(/Không mở được ván bida/);
    // Ván không bao giờ lăn quá 20 giây ⇒ không kẹt ở “bi đang lăn”.
    expect(anim).toContain('this.bidaShotT > 20');
  });

  it('canvas vẽ đủ sáu lỗ, ba bi màu, bi cái và cây cơ', () => {
    expect(typeof drawBidaBoard).toBe('function');
    expect(BIDA_POCKETS.length).toBe(6);
    expect(board).toContain('BIDA_POCKETS');
    expect(board).toContain('firstContact');
    expect(anim).toMatch(/color: '#d9463c', num: 9/);
    expect(anim).toMatch(/color: '#f5c531', num: 10/);
    expect(anim).toMatch(/color: '#2f8fd5', num: 11/);
  });
});

describe('gậy cơ và kim lực (lượt 80, sửa 4)', () => {
  it('bi lăn là CẤT CƠ — cây cơ không bám theo banh chạy vòng quanh bàn', () => {
    expect(board).toContain('if (!view.rolling && !view.watch)');
    // Đầu cơ lùi khỏi tâm bi một khoảng hẳn hoi (2,2 lần bán kính VẼ), chưa kể lùi thêm khi giữ lực.
    expect(board).toMatch(/const gap = ballR \* 2\.2 \+ view\.pow \* s \* 0\.11/);
    expect(board).toContain('ccx - ux * gap');
    expect(board).toContain('ccy - uy * gap');
  });

  it('kim lực chạy chậm một nửa và cú đánh nhẹ lại (trước bị “x2”)', () => {
    expect(anim).toMatch(/bidaCharge % 4\.4\) \/ 2\.2/);          // 2,2 s mỗi chiều (trước 1,1)
    expect(anim).not.toMatch(/bidaCharge % 2\.2\) \/ 1\.1/);
    // Tốc độ gốc 0,9 – 3,9 m/s (thay cho 1,0 – 4,6 m/s), rồi nhân hệ số lực 1,85 (xem bài dưới).
    expect(anim).toContain('const sp = (0.9 + Math.max(0.06, this.bidaPow) * 3.0) * BIDA_HIT_POWER;');
    expect(anim).not.toContain('* 3.6;');
  });
});

describe('xoay trọn vòng và sáu lượt đánh (lượt 80, sửa 5)', () => {
  it('một ván sáu lượt, hết lượt hoặc vào hết ba bi thì dừng', () => {
    expect(BIDA_SHOTS).toBe(6);
    expect(anim).toContain('this.bidaShots = BIDA_SHOTS;');
    expect(anim).toContain('done?.(potted, BIDA_SHOTS);');
    expect(anim).toContain('this.bidaBalls.every((b) => !b.alive)');
    // Không còn con số 3 cứng trong phần trả kết quả.
    expect(anim).not.toContain('done?.(potted, 3)');
  });

  it('◀ ▶ xoay được trọn 360 độ, góc tự gói về (−π, π]', () => {
    expect(BIDA_AIM_SPEED).toBeGreaterThan(1.6);              // quay nhanh hơn bản ±54° cũ (1,15)
    expect(anim).toContain('this.bidaAim = wrapAngle(this.bidaAim + this.bidaAimDir * dt * BIDA_AIM_SPEED)');
    expect(anim).not.toContain('-0.95, 0.95');                // hết chặn hai đầu ±54°
    expect(wrapAngle(0)).toBeCloseTo(0, 6);
    expect(wrapAngle(Math.PI * 2 + 0.3)).toBeCloseTo(0.3, 6);
    expect(wrapAngle(-Math.PI * 2 - 0.3)).toBeCloseTo(-0.3, 6);
    // Xoay mãi vẫn nằm trong một vòng tròn ⇒ cây cơ/đường ngắm không quay lệch hệ trục.
    let a = 0;
    for (let i = 0; i < 200; i++) a = wrapAngle(a + 0.37);
    expect(Math.abs(a)).toBeLessThanOrEqual(Math.PI + 1e-9);
  });
});

describe('bi cái mạnh hơn 85% (lượt 80, sửa 6)', () => {
  it('hệ số lực 1,85 — quãng đường cũng dài thêm đúng 85% vì ma sát hàm mũ', () => {
    expect(BIDA_HIT_POWER).toBeCloseTo(1.85, 5);
    // Ma sát `exp(-2.1·t)` ⇒ bi đi được v0/2,1 mét. Cú hết tay: 7,2 m/s ⇒ ~3,4 m, dài hơn bàn 2,92 m.
    const vMax = (0.9 + 1.0 * 3.0) * BIDA_HIT_POWER;
    expect(vMax).toBeGreaterThan(7);
    expect(vMax / 2.1).toBeGreaterThan(BIDA_HL * 2);          // vượt cả chiều dài bàn
    // So với bản trước (3,9 m/s): xa hơn 85%.
    expect(vMax / 3.9).toBeCloseTo(1.85, 5);
    expect(anim).toContain(') * BIDA_HIT_POWER;');
  });

  it('bi chạy nhanh thì chia nhỏ bước vật lý — không xuyên qua bi khác', () => {
    expect(anim).toContain('for (let i = 0; i < n; i++) this.bidaStep(dt / n);');
    expect(anim).toContain('Math.ceil((maxV * dt) / (BIDA_R * 0.8))');
    expect(anim).toContain('if (!this.bidaRolling) return;');   // bước thừa không trừ lượt lần hai
    expect(anim).toMatch(/private bidaStep\(dt: number\)/);
  });
});
