import { defineConfig } from 'vitest/config';

// base './' để game chạy được ở mọi đường dẫn con (GitHub Pages, thư mục bất kỳ).
export default defineConfig({
  base: './',
  // LƯỢT 87 — SỬA LỖI “GAME TỰ TẢI LẠI LIÊN TỤC” KHI ĐANG LÀM VIỆC.
  // Vite theo dõi cả thư mục dự án. Mỗi lần đóng gói (`build`, `build:pages`) hoặc chạy thử ghi ra
  // `dist/`, `docs/`, `tools/probe/out/` thì nó coi là “có tệp đổi” và đá cả trang tải lại — người đang
  // mở khung xem trước thấy game khởi động lại hết lần này tới lần khác, y như game hỏng. Ba thư mục đó
  // là ĐẦU RA, không phải mã nguồn, nên cho trình theo dõi bỏ qua hẳn.
  server: {
    host: '0.0.0.0', allowedHosts: true,
    watch: { ignored: ['**/dist/**', '**/docs/**', '**/tools/probe/out/**', '**/node_modules/**', '**/.git/**'] },
  },
  preview: { host: '0.0.0.0', allowedHosts: true },
  // KHÔNG xoá thư mục ra (outDir) mỗi lần đóng gói: docs/ là bản web công khai, mà trình duyệt hay giữ
  // index.html cũ trong đệm tới 10 phút sau khi mình đẩy bản mới. Nếu tệp JS cũ đã bị xoá thì trang cũ
  // trỏ vào hư không → màn hình trắng / kẹt ở “Đang dựng thành phố…”. Giữ lại vài bản gần nhất
  // (tools/prune-docs.mjs dọn bớt) thì bản cũ vẫn mở được trong lúc chờ đệm hết hạn.
  build: { target: 'es2020', chunkSizeWarningLimit: 2000, assetsInlineLimit: 0, emptyOutDir: false },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
