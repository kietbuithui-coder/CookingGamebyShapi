# BẢN ĐỒ NHANH — đọc tệp này trước, đỡ phải mò

> Tệp này là **một trang** để người (hoặc agent) mới vào biết ngay: chạy lệnh gì, sửa cái gì ở đâu, luật nào không được phá,
> và những cái bẫy đã từng sập. Nó **không** thay các tài liệu sâu:
> `README.md` (người chơi) · `DESIGN.md` (thiết kế & con số) · `PLAYBOOK.md` (cẩm nang đầy đủ) ·
> `SUA_NHANH.md` (bảng tra “muốn đổi X thì mở Y”) · `TODO.md` (việc còn lại) · `PLAN.md` (nhật ký từng lượt) ·
> `src/data/changelog.ts` (nhật ký người chơi đọc được **trong game**).
> Số liệu trong tài liệu dễ cũ — **mã là sự thật cuối cùng**, đếm lại bằng lệnh ở §1.

---

## 1. Ba lệnh là làm được

| Việc | Lệnh |
|---|---|
| Chơi thử (dev, tự nạp lại khi sửa mã) | `npm run dev` → http://localhost:5173 |
| Chơi thử **bản đóng gói** (không tự nạp lại) | `npm run build` rồi `npx vite preview --host 0.0.0.0 --port 4173` |
| Kiểm tối thiểu trước khi báo xong | `npm test` → `npm run typecheck` → `npm run build` |
| Kiểm đầy đủ + sinh bản phát hành | `npm run build:pages` → `touch docs/.nojekyll` |
| Thử giao diện thật bằng Chrome headless | `cd tools/probe && node play.mjs steps/<kịch bản>.mjs` |
| Đếm lại số liệu thật | `find src -name '*.ts' \| wc -l` · `npm test` (in ra “N/N (M tệp)”) |

Gỡ lỗi trong trình duyệt: mở URL kèm `?debug` → có `window.__game` (ngữ cảnh), `__R` (luật), `__S` (trạng thái), `__rec`, `__give`…

---

## 2. Muốn sửa cái này → mở tệp này

| Muốn đổi | Tệp |
|---|---|
| Vòng lặp khung hình, khởi động, `?debug`, màn hình chờ | `src/main.ts` |
| Ngữ cảnh dùng chung (`ctx.game`, `ctx.mode`, `ctx.speed`, `ctx.ui`…) | `src/game/ctx.ts` |
| **Luật chơi**: giá bán, `fairPrice`, sức hút (`APPEAL_MAX`), hàng chờ, món bán được, tiền, XP, ngất | `src/sim/rules.ts` |
| Trạng thái ván (`Game`), `newGame`, thêm/bớt hàng trong kho | `src/sim/state.ts` |
| Qua ngày mới, tiền công, sự kiện ngày, thời tiết theo ngày | `src/sim/daily.ts` |
| Chỉ số sống (no, khát, sức, bệnh, vệ sinh) | `src/sim/life.ts` |
| Hành động & hộp thoại của người chơi (nấu, ngủ, nói chuyện, đánh nhau) | `src/game/acts.ts` |
| Chạm vào vật/NPC ngoài phố (tia chạm, gợi ý, mở bảng) | `src/game/interact.ts` |
| Quầy hàng: đặt chỗ, mở/đóng, khách, khay bày, hết đồ | `src/game/stall.ts` |
| NPC ngoài phố (đi lại, xếp hàng, bàn ghế, đàn em) | `src/game/npc.ts` |
| Người chơi: đi, chạy, góc nhìn 1/3, mang gánh | `src/game/player.ts` |
| Phím, cảm ứng, joystick | `src/game/input.ts` |
| Băng đảng: lãnh địa, đụng độ, sổ việc, đe doạ | `src/sim/gang.ts` · `src/data/gang.ts` · `src/game/gangTalk.ts` |
| Công an / đua xe / cờ / bida | `src/sim/police.ts` · `src/sim/race.ts` · `src/game/chess.ts` · `src/game/bidaBoard.ts` |
| Điện thoại: màn hình, app, danh bạ, pin | `src/ui/phoneUI.ts` · `src/sim/phone.ts` · `src/data/phone.ts` |
| HUD, toast, lớp mờ, bảng chung | `src/ui/ui.ts` |
| Nội dung từng bảng (sổ quầy, túi, bản đồ, cài đặt, nhật ký) | `src/ui/panels.ts` |
| Nút trong bảng & hàm xử lý (`acts`) | `src/ui/panels.ts` — **mọi `data-a` phải có `acts` mà bảng đó NHÌN THẤY**: khai cấp ngoài cùng hoặc trong chính bảng đó. Khai trong bảng khác là nút chết, bấm không báo lỗi gì (từng xảy ra ở sổ chi nhánh, lượt 90) |
| Màu sắc, cỡ chữ, bố cục | `src/ui/style.css` · `src/ui/fonts.css` |
| Nấu ăn & mini-game nấu / bánh tráng trộn | `src/cook/cook.ts` · `src/cook/games.ts` · `src/cook/tron.ts` |
| **Dữ liệu**: món (`recipes`), nguyên liệu (`ingredients`), đồ nghề + 7 bậc (`gear`), người (`people`), chỗ & giờ (`landmarks`, `hours`), xe (`cars`), ngoại hình (`looks`), tiện ích (`fun`), cửa hàng (`shops`) | `src/data/*.ts` |
| Bản đồ, toạ độ, mặt bằng đặt quầy (`SPOTS`) | `src/world/layout.ts` |
| Dựng thành phố, nhà, phố | `src/world/city.ts` · `src/world/build.ts` · `src/world/places.ts` |
| Trời, sương, mưa, đèn đêm, mất điện | `src/world/env.ts` |
| Hình khối 3D dùng lại (hộp, mái, biển, đồ đạc) | `src/gfx/mb.ts` · `src/gfx/props.ts` · `src/gfx/people.ts` · `src/gfx/tex.ts` |
| Âm thanh & nhạc | `src/audio/audio.ts` · `src/audio/songs.ts` |
| **Nhật ký người chơi đọc trong game** | `src/data/changelog.ts` (mới nhất ở đầu, **tối đa 8 bản**) |
| **Menu ẩn** (bấm 8 lần chữ “Cài đặt”, PIN `777123`) | `src/game/devPoints.ts` |
| Màn hình chờ + tự chữa khi tải hỏng | `index.html` |
| Bản phát hành GitHub Pages | `docs/` — **sinh ra bởi `npm run build:pages`, không sửa tay** |

Kiểm thử: `tests/*.test.ts` (đặt tên theo lượt: `canbang85`, `boot47`, `tailai82`, `panelacts90`…). Chạy một tệp: `npx vitest run tests/<tên>.test.ts`.
Thử giao diện: `tools/probe/play.mjs` + kịch bản trong `tools/probe/steps/` (xem `tools/probe/README.md`).

---

## 3. Luật không được phá

1. **Đọc trước khi sửa.** `git status` trước tiên; `rg` định nghĩa + **mọi call site** trước khi đổi chữ ký.
2. **Mã là sự thật.** Tài liệu lệch mã thì sửa **tài liệu**, đừng bẻ mã theo câu chữ cũ.
3. **Không đoán** id nguyên liệu, công thức, giá, toạ độ, tên người — tra trong `src/data/*` và `src/world/layout.ts`.
4. **Luật vào `sim`, dữ liệu vào `data`, hiệu ứng vào `game|ui|world|gfx`**. Không nhét luật kinh tế vào UI.
5. **Đụng tiền / giờ / uy tín / máu / hàng hoá / bản lưu ⇒ bắt buộc** có phản hồi cho người chơi (toast, sfx, thoại) **và** có test.
6. **Thay đổi nhỏ, đảo ngược được.** Không thêm dependency (`three` + `@fontsource/*`; dev: `vite`, `vitest`, `typescript`).
7. **Mỗi lượt có thay đổi phải cập nhật 4 chỗ**: `src/data/changelog.ts` (bản mới ở đầu, ≤ 8 bản) · mục menu ẩn trong `latestSteps()` với `since: 'Lượt NN'` · `PLAN.md` (mục “Sửa lần N”) · `TODO.md` nếu mục nào xong.
8. **Giao diện và chú thích tiếng Việt**, giọng kể chuyện, không viết kiểu commit.
9. **Chỉ báo xong khi**: `npm test` xanh · `npm run typecheck` sạch · `npm run build` sạch · đổi UI/hình học thì thêm `npm run build:pages` · probe phải in `errors: none`.
10. **Đi qua PR trên nhánh `arena/<id>-cookinggamebyshapi`**, không đẩy thẳng `main`. Chỉ commit/push khi được yêu cầu.
11. **Báo cáo trung thực**: tệp đã sửa, hành vi đổi, lệnh đã chạy + kết quả, và **cái chưa kiểm được**.

---

## 4. Quy trình một lượt (chép ra là chạy)

```bash
git status --short                     # 1. không đè thay đổi có sẵn
rg "<tên hàm/trường>" src tests        # 2. đọc định nghĩa + call site
#  3. viết test trước hoặc cùng lúc với mã (tests/<việc><số lượt>.test.ts)
npm test                               # 4. xanh
npm run typecheck                      # 5. sạch
npm run build                          # 6. sạch
npm run build:pages && touch docs/.nojekyll   # 7. nếu đổi UI/hình học
cd tools/probe && node play.mjs steps/<kịch bản>.mjs   # 8. phải in "errors: none"
#  9. changelog + menu ẩn + PLAN.md (+ TODO.md) rồi commit, push, mở/cập nhật PR
```

Kịch bản biên **bắt buộc** nghĩ tới trước khi sửa: tiền vừa đủ/thiếu/âm · kho đầy, balo nặng, đồ hỏng · ngoài giờ mở cửa · sự kiện bật/tắt ·
bấm lặp, giữ nút, mở lại bảng · đi xa, ngất giữa chừng · F5 giữa thao tác, bản lưu cũ/hỏng · màn ngang 844×390 **và** dọc 390×844.

---

## 5. Bẫy đã sập rồi (đừng tái phạm)

- `tests/data.test.ts` bắt **mọi giá `ref` chia hết cho 1.000** ⇒ giá mới phải làm tròn nghìn.
- `stallQueueCap` bị đồ `hopmangve` cộng 2 ⇒ test so với `TIERS[tier].queue` phải `delete g.gear.hopmangve`.
- Thời tiết dùng **`hot` ÂM cho trời nóng** (`hot > 0` là ngược).
- Bảng/modal đang mở ⇒ `ctx.mode === 'panel'`, **game dừng**: probe muốn đo khách phải `closePanel()` + `closeDialog()` rồi `mode = 'play'`.
- Khách vào theo nhịp **giờ trong game** (6 h sáng rất thưa) ⇒ đừng kết luận “không có khách” sau 2 giây; hoặc đổi giờ trong probe.
- Kg/phần = `q * INGS[id].kg` — **không** cộng `Object.values(ings)`.
- `vite preview` phục vụ `dist/` ⇒ phải `npm run build` **trước**; chỉ `build:pages` là probe đọc bản cũ.
- Dev server (Vite) tự đá trang khi `dist/`, `docs/`, `tools/probe/out/` đổi ⇒ ba thư mục đó đã nằm trong `server.watch.ignored`;
  muốn khung xem trước **không bao giờ** tự nạp lại thì dùng `vite preview` (bản tĩnh) và bind `0.0.0.0`.
- `pkill -f "vite ..."` làm lệnh `bash` trả mã lỗi ⇒ kill theo PID, và chạy build ở lệnh riêng.
- `node play.mjs` cắt output ở `MAXOUT` (1500 ký tự) ⇒ log dài đặt `MAXOUT=6000`.
- Từ lượt 89, `Game.branches: Branch[]` là **nguồn sự thật** về chi nhánh; `g.branch` chỉ là **getter** trả
  `branches[0]` (không `enumerable` nên không vào bản lưu). Đừng gán `g.branch = …` — sẽ ném lỗi ở chế độ
  nghiêm ngặt; dùng `openBranch`/`closeBranch(g, i)`.
- Mọi nút trong sổ chi nhánh phải mang `data-i` (chỉ số chi nhánh) — thiếu là bấm nút của chi nhánh 2 lại
  sửa chi nhánh 1.
- Chạm để mở bảng chỉ ăn khi đứng cách vật **≤ 1,3 m** (`Interact.TAP_REACH`); probe đặt người chơi xa hơn
  thì cú chạm bị bỏ qua và bảng không mở (tưởng là hỏng tương tác).
- Ảnh chụp **không thay** test luật; `fetch_page` trang Pages **không** đủ để kết luận game hỏng.
- `docs/` là đầu ra: sửa tay sẽ bị lần `build:pages` sau ghi đè.

---

## 6. Không đo được trong môi trường này (đừng hứa)

Nghe âm thanh bằng tai thật · đo FPS trên GPU thật · chạm bằng ngón tay thật · mạng 4G thật.
Thay bằng: probe Chrome headless (bố cục, vùng chạm ≥ 44 px, `errors: none`), `fps*.mjs` (so sánh tương đối), ảnh từng khổ màn hình.

---

## 7. Nơi tra số liệu đã đo

- `PLAN.md` — mỗi lượt một mục “Sửa lần N (Lượt NN)”: nguyên nhân, bảng đo trước/sau, lệnh đã chạy.
- `tests/*.test.ts` — con số kinh tế/cân bằng được khoá bằng test (ví dụ `tests/canbang85.test.ts`).
- `src/data/changelog.ts` — bản người chơi đọc, ngắn, không có số liệu nội bộ.
- `tools/probe/out/*.png` — ảnh chụp từng kịch bản (không commit ảnh rác).
