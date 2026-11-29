# Kế hoạch sửa và mở rộng theo yêu cầu người chơi

## Đợt 1 — luật nền (đã làm)
- [x] Mã menu ẩn 777123; vẫn chỉ kiểm tra sau khi gõ đủ 6 số.
- [x] Công vác gạo từng bao ngẫu nhiên 5.000–8.000₫, báo rõ khoảng giá; bảng việc và thực nhận cùng luật. Thêm điểm thử trong menu ẩn.
- [x] Sự kiện `bang_goi`, `bang_doi`, `bang_dap` và tin xấu hàng ngày: giữ 40% các lần lẽ ra xảy ra (giảm 60%); không tăng tần suất các sự kiện khác. Các cơ chế đụng độ / trả đũa riêng không bị loại bỏ.

## Đợt 2 — lỗi băng và giao dịch hàng
- [x] Bỏ bán lại ngay cho đại ca; đi chào người qua đường hoặc chủ cà phê Sân Vườn / Chú Lâm cầm đồ. Hàng vẫn ở kho băng và được giao khi có khách nhận (không giả vờ đưa vào túi). Nói rõ giá, xác suất, mức bị để ý và nguy cơ mất kho; kiểm bán đúng một món, từ chối giữ hàng, không bán khi hết. Có điểm thử trong menu ẩn.
- [x] Bổ sung nút TRẤN cho cảm ứng từ bậc 4, thử chạm màn ngang và dọc; chỉ chọn người đi đường, không chọn đại ca, trẻ em hoặc công an. Không phục hồi dải thanh hay ngăn kéo.
- [x] Đưa Bà Năm ra ngoài cửa cuốn vựa, thêm Bản đồ và điểm thử; kiểm nhân vật hiện thật và chạm mở hội thoại lúc vựa đóng.

## Đợt 3 — làm kỹ hai mini-game nghề
- [ ] Bốc cá ở chợ: thêm thao tác, phản hồi, hình ảnh và cái giá rõ ràng; kiểm trên màn hình cảm ứng.
- [x] Công trình: một nút giữ/nhả để xúc, cảnh có xe cút kít và đống cát, ba xe năm xẻng, đẩy xe có chuyển động; giữ quá lâu tính xẻng hỏng, bỏ ca vẫn chốt thưởng/phạt. Đã thử trọn ca bằng chạm, bỏ ca, màn ngang/dọc và điểm thử menu ẩn.

## Đợt 4 — mini-game cho các giao dịch buôn bán
- [ ] Rà toàn bộ thao tác mua, bán, giao hàng và nghề kinh doanh chưa có mini-game. Lập danh sách cụ thể, chia đợt theo luồng; thiết kế tránh bắt người chơi lặp trò dài cho từng món, vẫn nói rõ cái giá.

## Đợt 5 — năm địa điểm mới
- [ ] Thêm tổng cộng năm cấu trúc đa dạng đời sống: phối hợp cửa hàng, kho và nơi sinh hoạt. Mỗi nơi có mô hình, vị trí, tương tác thực sự, giờ/chi phí hoặc rủi ro rõ ràng, chỉ đường và kiểm va chạm.

Mỗi đợt cập nhật điểm thử menu ẩn cho những phần đã hoàn thành, TypeScript, test và probe chạm/ảnh; không ghi là xong các mục chưa triển khai.
