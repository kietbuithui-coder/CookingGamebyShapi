# Máy giữ mã chuyển máy

Cơ chế **chuyển ván giữa hai điện thoại** (lượt 77): máy A đẩy ván lên, nhận **mã 6 ký tự**; máy B nhập mã là
chơi tiếp đúng chỗ. Không cần tài khoản, không cần đăng nhập.

```
máy A: Cài đặt › Chuyển ván sang điện thoại khác › [Đẩy ván lên]  →  mã K6XCNX
máy B: màn hình chính › [Nhận ván từ máy khác] (hoặc Cài đặt › Chuyển ván) → gõ K6XCNX → vào ván
```

## Phần nào nằm ở đâu

| Phần | Tệp | Ghi chú |
|---|---|---|
| Mã 6 ký tự, mã dài, gọi máy chủ | `src/core/machuyen.ts` | phần thuần; `tests/machuyen77.test.ts` canh |
| Bảng trong Cài đặt | `src/ui/panels.ts` → `mvBlock()` + `acts.mvPush/mvLong/mvPull/mvCopy` | trạng thái nhớ ở `mv` (cấp tệp) vì bảng vẽ lại sau mỗi thao tác |
| Nút “Nhận ván từ máy khác” ở màn hình chính | `src/main.ts` (nhánh `k === 'pull'`) | điện thoại mới **chưa có ván** thì không vào Cài đặt được — nên ô nhập phải nằm ngay màn hình chính |
| Máy chủ giữ mã (chạy thử) | `vite.config.ts` → plugin `saveStash()` | bắt `/api/save/*` ở cả `vite dev` lẫn `vite preview` |
| Máy chủ giữ mã (tự dựng) | `tools/save-server/server.mjs` | Node thuần, không thư viện: `PORT=4317 node tools/save-server/server.mjs` |

## Bản phát trên GitHub Pages thì sao?

GitHub Pages là **trang tĩnh**, không chạy được `/api/save` ⇒ mã 6 ký tự không dùng được ở đó. Lúc mở game,
`checkServer()` hỏi `/api/save/_health` một lần; không có thì bảng Chuyển máy tự đổi sang **mã dài**: nén cả bản
lưu (deflate-raw + base64) thành một khối chữ `GHDP1:…` (~1,9 000 ký tự với ván mới), chép qua tin nhắn là xong.

Muốn có mã 6 ký tự cho bản phát thật thì phải dựng `tools/save-server/server.mjs` ở đâu đó rồi gán
`window.__SAVE_API = 'https://…/api/save'` trong `index.html` — không có bước này thì mã dài là đường chính.

## Quy ước an toàn

- Bảng chữ của mã: `23456789ABCDEFGHJKMNPQRSTUVWXYZ` — **bỏ 0 O 1 I L** để không đọc nhầm trên điện thoại.
  Khi người chơi gõ, mấy ký tự đó tự bị bỏ qua (`cleanCode`), nhưng **không cắt bớt** mã dài hơn 6 ký tự
  (cắt là một mã gõ sai lặng lẽ thành mã đúng).
- Mã sống **7 ngày**, mỗi mã giữ đúng một ván, bản lưu quá **2 MB** thì máy chủ từ chối.
- Mã **không phải mật khẩu**: ai biết mã là lấy được ván. Giao diện nói thẳng câu đó ngay trên ô nhập.
- Nhận ván khi máy đang có ván ⇒ phải bấm **hai lần** mới ghi đè (nút đổi thành “Bấm lần nữa: GHI ĐÈ ván này”).

## Lỗi đã dính (đừng dính lại)

- `_health` bị bộ lọc mã ăn mất chữ **L** (vì L không có trong bảng chữ) ⇒ máy chủ trả 404, game tưởng không có
  máy chủ và lặng lẽ chuyển sang mã dài. Nay so `/_?health$/i` trên chuỗi **gốc**, trước khi lọc.
- `vite preview` mặc định phục vụ `dist/`, mà repo này build ra `docs/` ⇒ phải chạy
  `npx vite preview --outDir docs --port 4173`. Quên là probe mở ra trang trắng.
