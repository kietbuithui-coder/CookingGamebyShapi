import { defineConfig } from 'vitest/config';

// base './' để game chạy được ở mọi đường dẫn con (GitHub Pages, thư mục bất kỳ).
export default defineConfig({
  base: './',
  server: { host: '0.0.0.0', allowedHosts: true },
  preview: { host: '0.0.0.0', allowedHosts: true },
  // KHÔNG xoá thư mục ra (outDir) mỗi lần đóng gói: docs/ là bản web công khai, mà trình duyệt hay giữ
  // index.html cũ trong đệm tới 10 phút sau khi mình đẩy bản mới. Nếu tệp JS cũ đã bị xoá thì trang cũ
  // trỏ vào hư không → màn hình trắng / kẹt ở “Đang dựng thành phố…”. Giữ lại vài bản gần nhất
  // (tools/prune-docs.mjs dọn bớt) thì bản cũ vẫn mở được trong lúc chờ đệm hết hạn.
  build: { target: 'es2020', chunkSizeWarningLimit: 2000, assetsInlineLimit: 0, emptyOutDir: false },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
