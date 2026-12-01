// NHẬT KÝ PHÁT TRIỂN — hiện trong game ở Cài đặt › Nhật ký phát triển.
// Chỉ giữ các bản GẦN ĐÂY (mới nhất ở trên). Mỗi lần làm xong một lượt thì thêm một mục vào đầu mảng;
// mục cũ tự rơi ra khỏi danh sách khi quá 8 bản, để người chơi đọc được nhanh chứ không phải cuộn dài.
// Câu chữ ở đây là câu người chơi đọc, nên viết như đang kể việc đã làm — không viết kiểu commit.
export interface LogEntry {
  /** Nhãn bản: "Lượt 37" — trùng với PLAN.md. */
  v: string;
  /** Một dòng tóm tắt bản này. */
  tag: string;
  /** Những việc đã làm, mỗi dòng một việc, đọc là hiểu ngay trong game có gì khác. */
  items: string[];
}

/** Mới nhất ở đầu. */
export const CHANGELOG: LogEntry[] = [
  {
    v: 'Lượt 83',
    tag: 'Đèn sạc treo ở quầy giờ sáng thật; công an thôi “bắt quài” mỗi sáng và ập vào đúng lúc đang đánh; ván đánh nhau chỉ mở buổi tối, nói đúng số liệu thay vì con số phần trăm đoán mò',
    items: [
      'ĐÈN SẠC TREO Ở QUẦY GIỜ SÁNG THẬT: mua Đèn sạc ở tiệm Đồ Nghề xong thì sau 18 giờ quầy có một vùng sáng ấm — mặt quầy, nồi niêu và khoảng sân trước quầy đều được rọi, ai đi ngang cũng thấy. Quầy đóng thì đèn mờ đi, ban ngày thì tắt hẳn cho đỡ tốn pin. Trước đây chỉ có mẩu hình cái đèn, không phát sáng gì nên mua xong vẫn tối om.',
      'HẾT CẢNH CÔNG AN “BẮT QUÀI” MỖI SÁNG: mức bị để ý giờ nguôi theo MỌI kiểu trôi thời gian — ngủ một giấc 8 tiếng, đi làm cả buổi, ngồi tù — chứ không chỉ nguôi lúc đang chơi. Đánh nhau một lần rồi thôi thì vài hôm là sạch hồ sơ, sáng nào thức dậy cũng không còn chú công an đứng chờ sẵn.',
      'NỘP PHẠT LÀ XONG CHUYỆN: nộp phạt hay cãi được thì hồ sơ xuống hẳn dưới mức bị gọi, không còn cảnh vừa nộp xong 60 phút sau đã bị gọi lại (trước đây đang bị để ý 90–100 thì nộp xong vẫn còn 45–55, tức là vẫn đủ ngưỡng).',
      'VÁN ĐÁNH NHAU NÓI ĐÚNG CHUYỆN SẼ XẢY RA: bỏ con số “cơ hội thắng 25 %” đoán mò. Hộp thoại giờ ghi thẳng: mấy đứa, mỗi đứa bao nhiêu máu, cần khoảng mấy phát, mỗi lượt ăn bao nhiêu máu (đỡ đòn còn 45 %), thắng được bao nhiêu tiền và bao nhiêu uy tín băng — tất cả đọc từ cùng một bảng số với cảnh đánh.',
      'Hạ bớt người thì đòn nhẹ đi: ba đứa vây thì mỗi lượt ăn đủ một đòn, còn một đứa thì chỉ còn khoảng 70 % — trước đây đứa cuối cùng vẫn đánh mạnh y như lúc còn đủ ba.',
      'KHÔNG CÒN “SÁNG NÀO THỨC DẬY CŨNG BỊ RỦ ĐÁNH NHAU”: ván đánh chỉ mở từ 16 giờ tới khuya (ẩu đả ngoài đường là chuyện buổi tối), và phải tỉnh ngủ ít nhất 90 phút — mở mắt ra là không ai chặn đường đòi đánh. Trước đây chỗ hỏi ván chạy 4 giây một lần và mỗi lần bốc 10–30 %, nhân lên là ngày nào cũng có ván, thường rơi đúng lúc vừa thức giấc.',
      'Ván đánh cũng thưa ra: hai ván ngẫu nhiên phải cách nhau ít nhất 2 ngày (băng đối thủ trả đũa thì 8 tiếng, vì đó là hậu quả mình vừa gây ra), và tỉ lệ tính theo GIỜ trong game chứ không theo số lần hỏi — chơi nhanh hay chậm đều gặp cùng một tần suất.',
      'CÔNG AN ẬP VÀO GIỮA VÁN, XỬ CẢ HAI BÊN: đánh nhau giữa đường thì còi hụ nổi lên ngay trong lúc đang đánh (một chú áo xanh đi tới thật), cảnh dừng lại và KHÔNG ai thắng — tiền rơi bị tịch thu, bạn bị phạt tại chỗ 25.000₫ + 500₫ mỗi điểm bị để ý, mấy đứa kia cũng bị giữ lại. Càng bị để ý, càng đông người, càng về khuya thì càng dễ bị ập (5 % → 50 %).',
      'Được xử tại chỗ thì hồ sơ cũng nguôi: mức bị để ý hạ 25 điểm sau vụ công an can thiệp — bị bắt đúng lúc đánh nhau, không phải bị bắt oan lúc đang ngủ.',
      'Menu ẩn có mục mới: thử cây đèn ban đêm, xem mức bị để ý đang bao nhiêu, và gọi ngay một ván đánh để thử ba nút ĐẤM / ĐỠ / LÙI.',
    ],
  },
  {
    v: 'Lượt 80',
    tag: 'Chạy đỡ mất sức hơn 20% và CLB bida có ván bida thật: bàn 8 feet, sáu lỗ, ngắm hướng rồi giữ nút lấy lực',
    items: [
      'Thanh năng lượng khi CHẠY tụt chậm hơn 20%: từ 0,1 xuống 0,08 mỗi giây, thanh đầy chạy liền được 12,5 giây (trước 10 giây). Người đang thương hay hết pin vẫn đuối nhanh hơn, chỉ là nhẹ hơn trước.',
      'BIDA giờ là một ván thật chứ không phải bấm nút cho có: bàn 8 feet (2,92 m × 1,56 m) có SÁU lỗ, bi cái trắng và ba bi màu đặt đúng chỗ.',
      'Cách đánh: hai nút ◀ ▶ xoay hướng cơ — XOAY ĐƯỢC TRỌN VÒNG 360° (trước chỉ ±54°) — GIỮ nút ĐÁNH cho lực dâng rồi NHẢ đúng lúc. Bi lăn có ma sát, đập băng nảy lại, bi đụng bi truyền lực theo pháp tuyến — nên đánh một bi có thể đẩy bi khác vào lỗ như bida thật.',
      'SÁU lượt một ván (trước ba) và luật ăn thua: vào CẢ 3 bi thì ăn cược, vào 2 bi là HOÀ — chú Chín trả lại tiền bàn — còn 1 bi trở xuống thì thua, mất 15.000₫ tiền bàn. Bi cái rơi lỗ là mất lượt đó và bi cái về chỗ cũ; vào hết ba bi thì ván dừng sớm.',
      'Ván đấu dựng ngay quanh bàn thật trong CLB (neo `bida_ban` ở tâm bàn đầu tiên), người chơi đứng đầu bàn cầm cơ — không còn cảnh ván bida chạy ở chỗ khác trong quán.',
      'Bàn bida nay được VẼ trên một khung 2D phủ giữa màn hình (đúng khuôn bàn cờ của Ông Tư): thấy trọn sáu lỗ, ba bi màu, bi cái, đường ngắm nét đứt và cây cơ lùi ra theo lực. Không còn dựa vào góc nhìn 3D nên không thể bị quầy hay tường che như hai bản trước.',
      'Đường ngắm có vòng “bi ma” chỉ đúng chỗ bi cái sẽ chạm (bi khác hay băng), canh lực dễ hơn hẳn.',
      'Mã lưu giờ NGẮN: mã chỉ gửi phần KHÁC mặc định (bảng 61 công thức, sổ sách… trùng mặc định thì không gửi) và làm tròn số lẻ — ván mới tinh còn ~60 ký tự, ván giữa game cỡ 600 thay vì gần 2.000 như trước. Mã đời đầu vẫn nạp được.',
      'MÃ LƯU CHUYỂN MÁY: Cài đặt → “Xuất / nhập mã lưu” tạo một chuỗi chữ (ví dụ GHDP1z.H4sIAAA…a1b2c3d4) để chép sang máy khác — bấm “Sao chép mã”, gửi sang máy kia, dán vào ô rồi “Nạp mã” là chơi tiếp đúng chỗ cũ. Mã tự nén (~5 KB JSON còn vài trăm ký tự), có 8 ký tự kiểm tra nên chép thiếu một chữ là báo ngay chứ không nạp bản hỏng.',
      'Lưu game giờ NHÌN THẤY: mỗi lần lưu có chữ “Đã lưu” nháy lên, màn hình chính ghi “Chơi tiếp — Ngày N, mấy giờ”, Cài đặt có mục “Bản lưu trên máy này” in mốc lưu + nút Lưu ngay, và Ctrl/⌘+S để lưu tức thì. Trình duyệt chặn lưu (chế độ ẩn danh) thì game nói thẳng chứ không im lặng.',
      'HẾT CẢNH “VÀO LINK MÀ KHÔNG TẢI ĐƯỢC” SAU MỖI LẦN CẬP NHẬT: máy còn giữ trang cũ trong bộ nhớ đệm thì giờ game TỰ xoá đệm và mở lại một lần (không lặp vô tận) — chỉ khi vẫn hỏng mới hiện bảng báo lỗi. Bản web cũng giữ lại vài tệp của bản trước, để lúc đang cập nhật dở thì trang trong đệm vẫn mở được thay vì trắng trang.',
      'HẾT CẢNH MỘT KHÁCH TRẢ TIỀN NHIỀU ĐƠN: trước đây giao món xong thì đơn của khách chỉ được xoá lúc khách quay lưng đi (1,5 giây sau), thành ra bấm liền mấy cái vào cùng một khách là mỗi cú bấm lại tính tiền, lại cộng uy tín, lại trừ hàng trong quầy — một khách “mua” ba đơn. Nay đơn đóng dấu đã giao ngay khi bưng ra: bấm thêm thì không tính gì nữa, lời mời “Giao …” cũng biến mất. Nhân viên phục vụ cũng đi chung chốt này nên không bán trùng.',
      'Soát lần cuối trên trình duyệt thật: mở bảng nào thì hàng nút nổi góc phải tự cất đi, không còn đè lên đầu bảng che mất nút ✕ đóng bảng; còn chưa lưu lần nào thì Cài đặt nói rõ “bấm Lưu ngay hoặc chờ vài giây” thay vì câu dễ tưởng game không lưu được.',
      'Menu ẩn dễ mở lại: bấm 8 lần vào CẢ vùng tiêu đề “Cài đặt” (bấm trúng bánh răng cũng tính, trước đây chỉ tính mấy chữ), có tiếng “tách” và báo còn mấy lần bấm; bấm nhanh trên điện thoại không còn bị chạm-đúp-phóng-to nuốt mất cú bấm.',
      'Hết cảnh “bấm nút Bỏ dở ở ca phụ hồ là có tiền”: công giờ chỉ trả khi làm XONG ca — bỏ dở thì không mất ca trong ngày, không mất sức, và không có đồng nào. Sửa luôn cho ca nước mía, ca chạy bàn, ca bốc cá ở cảng và buổi bưng trà đá (trước đây cũng trả tiền ngay lúc nhận ca).',
      'ĂN BUFFET giờ là mini-game thật: đứng trước băng chuyền GẮP 12 đĩa (giữ nút cho kim dâng, nhả đúng lúc) — dài hơn hẳn các ca làm việc ba lượt. Gắp càng nhiều đĩa càng no, điểm vui tới +44 (trước +14), lại sức tới +24 (trước +6) và có thêm chút nước. Tính tiền cuối bữa: bỏ dở giữa chừng không mất đồng nào.',
      'Bi cái mạnh hơn 85%: cú hết tay bây giờ ~7,2 m/s nên lăn xa thêm đúng 85% — vượt được cả chiều dài bàn 2,92 m rồi nảy băng. Vật lý chia nhỏ bước khi bi chạy nhanh nên không xuyên qua bi khác.',
      'Cây cơ không còn dính vào banh: bi lăn là cất cơ đi (đánh xong rút cơ), lúc ngắm thì đầu cơ lùi hẳn ra khỏi mặt bi và lùi thêm khi giữ lực.',
      'Kim lực chạy chậm một nửa (2,2 giây mỗi chiều thay vì 1,1) nên canh tay dễ hơn nhiều.',
      '“Ngồi uống nước, coi người ta chơi” giờ mở hẳn MỘT VÁN COI: chú Chín tự canh cơ sáu lượt, mình ngồi ghế xem rồi mới tính tiền nước — trước đây bấm xong chỉ thấy trừ tiền.',
      'Bấm “Bỏ ra” giữa ván thì được trả lại tiền bàn (ván coi thì trả lại tiền nước); nếu ván không mở được vì lỗi gì đó cũng hoàn tiền và báo rõ, không im lặng mất tiền.',
    ],
  },
  {
    v: 'Lượt 79',
    tag: 'Bốn quán ốc, kho lạnh, đồ cũ và bida rời khỏi dãy hàng dưới gầm cầu — mỗi quán về thay một căn nhà cũ trên mặt tiền phố',
    items: [
      'QUÁN ỐC CÔ BẢY dọn về một căn nhà mặt tiền Xóm Lao Động (cạnh đường ra gầm cầu): cửa cuốn, biển xanh, quầy ba nồi ốc sát mặt tiền và sáu bàn nhựa đỏ phía trong — khách ăn ốc ngồi thật.',
      'KHO LẠNH BÌNH MINH về toà kho cũ ở khu Kho Bãi: mặt tiền rộng gần 10 m, quầy cân cá sát cửa, hai buồng lạnh inox phía sau, thùng xốp và đá cây dọc lối đi.',
      'SẠP ĐỒ CŨ ANH TƯ về một căn nhà ở Khu Dân Cư gần vựa ve chai: quầy bày tivi, quạt, radio cũ, hai dãy giá treo đồ hai bên và chiếc xe đạp cũ dựng phía sau.',
      'CLB BIDA HẠNG NHẤT về căn nhà rộng nhất dãy mặt tiền Phố Trung Tâm: quầy tính giờ ngay cửa, hai bàn bida nỉ xanh có đèn thả trần và kệ gậy dọc vách.',
      'Bốn căn nhà cũ ở bốn chỗ đó đã bị xoá hẳn để lấy đất dựng quán — không còn dãy hàng ngang dưới gầm cầu nữa; chỉ BUFFET BĂNG CHUYỀN 99K ở lại gầm cầu như cũ.',
      'Menu ẩn có thêm bốn mục đi nhanh tới từng quán mới, cả bốn đều đứng ngoài hè nhìn vô chứ không thả bạn vào giữa đống bàn ghế.',
    ],
  },
  {
    v: 'Lượt 78',
    tag: 'Băng đảng khó lên bậc gấp ba, băng đối diện lấy 30% tiền ngân hàng đúng một lần, và tin xấu của băng giờ có đứa đàn em đi tới tận chỗ bạn',
    items: [
      'Đường thăng cấp trong băng dài gấp BA lần: Thằng lính cần 120 uy tín (trước 40), Giữ hàng 360, Thu nợ 780, Cánh tay phải 1.380, Đại ca 2.160. Công việc vẫn trả uy tín y như cũ, nên lên bậc giờ là chuyện của nhiều ngày cày thật.',
      'BĂNG ĐỐI DIỆN LẤY TIỀN: đang ở trong một băng thì có một lần băng bên kia tới lấy đúng 30% tiền bạn gửi ngân hàng. Chuyện này xảy ra MỘT LẦN trong cả ván, có thông báo rõ số tiền mất; tiền mặt trong túi thì không bị mó.',
      'Tin xấu của băng không còn là hộp thoại từ trên trời: mỗi lần bị hỏi thăm đều có một đứa đàn em ăn mặc kiểu giang hồ đi bộ từ trong hẻm tới đứng trước mặt bạn rồi mới mở chuyện.',
      'Bậc trong băng của bản lưu cũ bị tính sai ở bản trước, nên lần vào game này bạn được đưa về Đàn em mới (bậc 1) và có thông báo nói rõ lý do — uy tín giữ nguyên, chỉ mất bậc.',
    ],
  },
  {
    v: 'Lượt 77',
    tag: 'Mini-game thật cho mọi việc làm thêm, Bà Năm Lửa có việc hằng ngày, và khu chợ đêm gầm cầu với năm chỗ mới (buffet ăn thoả thích)',
    items: [
      'Bốc cá ở bến cảng giờ là ca canh tay thật: sáu khay cá, GIỮ nút cho kim dâng rồi NHẢ đúng vùng vàng mới đặt khay gọn. Đặt khéo thì anh Sáu Lực thưởng thêm, làm rơi cá thì bị trừ tiền hàng.',
      'Chạy bàn quán cà phê cũng vậy: sáu bàn, bưng khéo thì khách boa thêm, làm đổ thì chủ trừ tiền ly tách — không còn chuyện bấm một cái là ra tiền boa ngẫu nhiên.',
      'Ca phụ hồ ở công trường chỉ còn MỘT nút GIỮ/NHẢ, xe tự đẩy ra công trình, và ba xe là ba công đoạn khác nhau: xúc đất, trộn hồ, khuân gạch — mỗi công đoạn kim chạy một kiểu.',
      'Vác bao gạo ở sạp Bà Hai: đặt bao xuống nhẹ tay thì bà thưởng thêm; giao hàng tới cửa nhà: trao gói gọn gàng thì được boa. Giá một bao vẫn dao động 5.000–8.000₫ như đã chốt.',
      'Việc băng đảng (canh kho, bốc hàng, chở hàng, giữ hàng, thu nợ) không còn là câu thoại “làm xong nhận 44 nghìn”. Mỗi việc một mini-game canh tay riêng, làm khéo thì đại ca thưởng thêm tới một phần tư công, làm hỏng thì bị công an để ý.',
      'Bà Năm Lửa có NHIỆM VỤ HẰNG NGÀY: mỗi sáng bà giao một việc nhỏ (vác sáu bao, bốc một ca cá, chạy bàn, phụ hồ, ép mía, giao ba đơn, nhặt năm vỏ chai), làm đủ thì vô nhận công — bà trả thêm tiền và cộng uy tín.',
      'KHU CHỢ ĐÊM GẦM CẦU ngay cạnh lều của bạn có năm chỗ tương tác được: BUFFET BĂNG CHUYỀN 99K (rộng, đông, có góc học công thức rẻ hơn ngoài tiệm và ca phụ bếp), quán ốc cô Bảy, kho lạnh Bình Minh (hải sản và đá giá sỉ, thu mua cá), sạp đồ cũ anh Tư (bán ve chai giá cao, mua đồ cũ hên xui) và CLB bida Hạng Nhất (chơi ăn thua nhỏ).',
      'Mỗi chỗ trong khu chợ đêm đều có việc làm thêm riêng bằng mini-game canh tay, có bảng hiệu, đèn, bàn ghế và một người bán đứng sau quầy — không phải cái bảng chữ trơ trọi.',
      'Nút trong khung mini-game giờ báo cả lúc NHẢ tay: bấm giữ bằng chuột, bằng ngón tay hay bằng phím cách đều canh kim rồi buông được, chứ không chỉ có chiều bấm xuống.',
    ],
  },
  {
    v: 'Lượt 76',
    tag: 'Bỏ dải thanh trên cùng của giao diện Android — bảy nút nổi ở góc phải trở lại như cũ, ở mọi máy',
    items: [
      'Dải thanh đen chạy ngang trên cùng màn hình (tiền · ngày giờ · nút ☰) đã bỏ hẳn. Người chơi dặn “không muốn cái thanh ở trên, trả lại như cũ” — dải thanh chiếm một khoảng trời ngay trên đầu và đè lên khung cảnh.',
      'Bảy nút nổi (Góp ý, Túi đồ, Sổ tay, Điện thoại, Bản đồ, Cài đặt, Cất gánh) hiện lại ở góc phải trên đúng như trước, trên cả điện thoại lẫn máy tính — không còn chia hai kiểu giao diện nữa.',
      'Ngăn kéo trượt ra và công tắc “Giao diện” trong Cài đặt cũng bỏ theo, cho khỏi còn hai chỗ điều khiển cùng một việc.',
      'Máy nào từng bật kiểu Android thì lần mở tới bảy nút tự hiện lại; bố cục nút bạn tự kéo xếp vẫn giữ nguyên.',
    ],
  },
  {
    v: 'Lượt 75',
    tag: 'Sửa menu trên điện thoại: chạm một lần là mở bảng (trước đây bảng hiện ra rồi tự đóng), và hàng nút cũ không còn đè lên thanh chỉ số ở màn dọc',
    items: [
      'Lỗi menu mới trên điện thoại: chạm “Túi đồ” hay “Sổ tay” trong ngăn kéo ☰ thì bảng hiện ra rồi biến mất ngay, như thể nút không ăn. Nguyên nhân: cú chạm được xử lý hai lần — lần đầu mở bảng, lần sau (cùng cú chạm) lại hiểu là “bấm lại phím tắt” nên đóng bảng vừa mở. Nay ngăn kéo tự xử lý cú chạm của nó.',
      'Ngăn kéo còn kiểm lại tình trạng ván trước khi mở bảng: nếu có hộp thoại khác vừa chen ngang thì thôi, và bấm đúng bảng đang mở thì đóng lại — không mở chồng hai lần.',
      'Thanh menu cũ (bảy nút góc phải) trên màn dọc: trước đây hàng nút nằm trong cùng khối với tiền và sáu thanh chỉ số, nên ở màn 390 px nó đè lên chính các thanh đói / khát / sức bền. Nay hàng nút đứng riêng, nằm dưới khối chỉ số và trên ô mục tiêu, vẫn một hàng ngang bảy nút.',
      'Nút trong ngăn kéo cao tối thiểu 44 px (đúng chuẩn chạm ngón tay) và tấm nền phía sau mờ nhẹ để thấy rõ chữ trên nền phố.',
    ],
  },
  {
    v: 'Lượt 74',
    tag: 'Đàn em đi theo thật trên phố (bậc 5–6) và băng đối thủ kéo tới trả đũa sau ba lần mình đứng lại không nhường',
    items: [
      'Đàn em giờ ĐI THEO THẬT: dắt 1–3 đứa thì thấy họ đi hai bên sườn, đứng chờ khi mình dừng, chạy theo khi mình chạy. Bật góc nhìn thứ ba (phím V) là thấy cả nhóm. Bậc 5 dắt được 2, bậc 6 dắt được 3 — dưới bậc 5 thì chưa có ai để dắt.',
      'Menu đại ca giờ cho chọn từng mức: cho về hết, dắt 1, 2 hay 3 đứa, kèm bảng “được gì / mất gì” ngay trên nút — dắt càng đông thì bị để ý càng nhiều (+25 % mỗi đứa), chia tiền công càng nhiều (12 % mỗi đứa), nhưng bị công an bắt thì đàn em gánh 35 % tiền phạt mỗi đứa.',
      'Băng đối thủ trả đũa: “đứng lại, không nhường” ở địa bàn bên kia ba lần thì họ thôi chặn lẻ tẻ — họ ghi tên mình vào sổ rồi kéo tới ba đứa, hai đứa cầm gậy. Đây là ván đánh có cảnh 3D chứ không phải một hộp thoại trừ máu.',
      'Trả đũa có cách dứt: đánh thắng một ván thì vết vơi đi một; bỏ chạy hay dàn xếp bằng tiền thì vết còn nguyên, lần sau họ lại tới. Đang bị công an để mắt gắt hoặc đang ở tù thì họ chờ, không đánh lén.',
      'App Sổ băng trên điện thoại thêm ba dòng: đang dắt mấy đàn em, bên kia đang chờ trả đũa mấy lần, và đã đe doạ người ta bao nhiêu lần.',
      'Thắng ván trả đũa thì uy tín ngoài phố bị trừ theo đúng chuyện đang xảy ra: bị chặn ở địa bàn lạ (trừ 2) khác với đánh người nhà kẻ mình từng đe doạ (trừ 4); riêng đuổi băng tới phá quán thì dân đứng về phía mình, không trừ.',
      'Menu ẩn có hai mục mới: dắt thẳng 3 đàn em ở chợ (bật sẵn góc nhìn thứ ba để thấy), và dựng sẵn vết trả đũa rồi mở ván.',
    ],
  },
];
