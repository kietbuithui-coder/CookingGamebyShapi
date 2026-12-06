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

export const CHANGELOG: LogEntry[] = [
  {
    v: 'Lượt 95',
    tag: 'Sáu lỗi mini-game được dọn: lỗ bida nằm đúng băng dài, bỏ dở nấu được trả lửa, chén nước không nằm lại trên bàn, nhãn lùi lượt rõ nghĩa, chồng đĩa vơi dần và mỗi ngày chỉ một lượt đua',
    items: [
      'LỖ BIDA NẰM ĐÚNG BĂNG DÀI: bàn bida vẽ dọc trên màn hình nhưng hai lỗ giữa lại đặt trên băng ngắn, nên nhìn như lỗ nằm giữa mặt bàn và bi lăn tới đó thì rơi sai chỗ. Nay lỗ giữa nằm trên hai băng dài đúng như bàn thật, và vì hình vẽ với vật lý dùng chung một danh sách lỗ nên bi rơi đúng chỗ nào là ăn đúng chỗ đó.',
      'BỎ DỞ NẤU ĐƯỢC TRẢ LẠI THAN/GAS: trước đây vừa nhóm bếp là trừ lửa, bấm “Bỏ dở” thì mất luôn phần than/gas ấy dù chưa ra được món nào. Nay phần chưa đốt được trả lại đúng số đã trừ, kèm câu báo; nấu xong món thì lửa mới tính là đã dùng.',
      'CHÉN NƯỚC KHÔNG NẰM LẠI TRÊN BÀN: rót nước xong là chén được dọn đi ngay. Trước đây chén nước còn nằm chỏng chơ trên bàn suốt phần còn lại của phở bò, bún riêu, chè, cà phê sữa, trà sữa hay nước cam, nhìn như món chưa làm xong.',
      'NHÃN LÙI LƯỢT RÕ NGHĨA: nút lùi trong bàn cờ đổi thành “Lùi một lượt (cả nước máy)”. Một mục lịch sử vốn là một lượt của người chơi đã gồm cả nước máy đáp, nên nhãn cũ “Đi lại 1 nước” dễ hiểu thành lùi một ply.',
      'CHỒNG ĐĨA BẨN VƠI DẦN: mini-game rửa chén giờ bày một chồng đĩa bẩn bên cạnh, rửa xong cái nào thì chồng vơi đi cái đó. Trước đây chồng đĩa đứng yên cả ca, rửa bao nhiêu cũng thấy y nguyên; vào ca rửa chén còn thấy nút “Xoay trái/ĐÁNH” của ván bida cũ nằm lại, bấm chẳng làm gì — nay ca rửa chén tự dọn nút cũ.',
      'MỖI NGÀY CHỈ MỘT LƯỢT ĐUA: ghi tên xong là tính một lượt của ngày, bỏ giữa chừng cũng không đua lại được. Trước đây bỏ ngang vẫn vào đăng ký lại vô hạn, mà cùng ngày thì vùng xanh y hệt nên có thể học thuộc để ăn điểm.',
    ],
  },
  {
    v: 'Lượt 94',
    tag: 'Sáu chỗ “nói một đằng làm một nẻo” được vá: người đã tan ca không còn bán hàng, ba tin băng có hậu quả thật, Ông Bảy chỉ đúng đại ca của băng mình, câu đua đọc đúng 30 phút',
    items: [
      'QUẦY KHÔNG BÁN CHO NGƯỜI ĐÃ VỀ: sau giờ đóng cửa, ghế cắt tóc, bàn trà đá, tiệm quần áo, sàn nhảy và xe nước mía chỉ hiện “ngoài giờ” — trước đây chạm vào vẫn mở thoại với người vô hình và vẫn trừ tiền (cắt tóc lúc 20h30, mua trà đá lúc 23h, mua áo quần lúc 21h).',
      'BA TIN BĂNG CÓ HẬU QUẢ THẬT: “băng gọi đi chuyến gấp” có đàn em tới hỏi, đi thì nhận 150.000₫ đổi lại bị để ý và mệt; “băng đòi phần” đòi đúng 180.000₫, nộp thì yên, khất hay cãi đều mất uy tín; “băng đối thủ đập sạp” cho đưa tiền, đứng ra cãi (đủ uy tín thì thắng) hay tắt đèn trốn — thua thì mất đồ làm sẵn và quầy hư 35%.',
      'ĐÚNG NGƯỜI ĐÚNG BĂNG: tin “băng đối thủ đập sạp” trước đây gọi nhầm đàn em Hùng Sẹo tới đòi phí bảo kê của chính băng mình; nay là đàn em của băng bên kia. Tin băng chỉ tới khi quầy đã đặt thật, không còn cảnh báo suông khi quầy còn trên vai.',
      'ÔNG BẢY CHỈ ĐÚNG ĐẠI CA: người theo Băng Chợ Cá được chỉ về sạp cá Bà Nam (mục mới trên bản đồ) thay vì sang nhà Hùng Sẹo — băng đối thủ.',
      'CÂU ĐUA ĐỌC ĐÚNG THỜI LƯỢNG: “ba vòng, chừng ba chục phút, tính cả lúc ghi tên”, dòng đăng ký ghi rõ 5 phút ghi tên + 25 phút đua (trước đây nói mười lăm phút).',
    ],
  },
  {
    v: 'Lượt 93',
    tag: 'Đua xe đạp dời sang đúng 3 giờ chiều chủ nhật, khớp với lời nhóm con Lan và tấm bảng ở công viên',
    items: [
      'ĐUA ĐÚNG 3 GIỜ CHIỀU: khung đăng ký trước đây mở lúc 14 giờ 30, sớm nửa tiếng so với câu “chủ nhật ba giờ chiều tụi tao có mặt ở bàn đăng ký” mà nhóm con Lan vẫn nói. Nay đúng 15 giờ mới nhận tên, đóng lúc 17 giờ 30 như cũ — tới sớm thì bảng nói “Chưa tới giờ đăng ký”.',
      'BẢNG VÀ LỜI THOẠI KHỚP NHAU: tấm bảng “ĐUA XE ĐẠP · Chủ nhật 15h” ở công viên và dòng mô tả chỗ đua trong menu ẩn cũng ghi 15h–17h30, không còn chỗ nào nói 14h30.',
    ],
  },
  {
    v: 'Lượt 92',
    tag: 'Người đi chợ biết mua gas/than khi bếp sắp tắt, bếp trưởng chi nhánh nấu trước rồi mới bê hàng, và có chỗ đặt “mỗi ngày mua đủ bao nhiêu phần”',
    items: [
      'ĐI CHỢ KHÔNG QUÊN GAS/THAN NỮA: trước đây danh sách mua chỉ gồm nguyên liệu nằm trong công thức, nên bình gas cạn là bếp tắt giữa bữa mà người đi chợ vẫn thản nhiên tha về một giỏ rau. Nay loại nhiên liệu bếp đang đốt luôn nằm trong danh sách tự soạn, chuyến “mua đủ” tự thêm 3 bình/bao khi sắp hết, và công tắc tự đi chợ cũng chạy khi lý do duy nhất là sắp hết lửa. Bảng Giao đi chợ hiện thêm dòng “Bình gas trong kho: …” kèm nút giao chuyến chỉ mua nhiên liệu.',
      'MỖI NGÀY MUA BAO NHIÊU — TỰ ĐẶT: bảng Giao đi chợ có mục “Đủ cho … phần mỗi món đang bán”, bấm − / + để chọn từ 1 tới 24 phần (mặc định 6). Con số này là thứ máy dùng khi bấm “Mua đủ” và khi tự đi chợ, nên quán đông thì nâng lên, món bán chậm thì hạ xuống cho khỏi ứ. Mức đã đặt nằm trong bản lưu, mở lại máy vẫn còn.',
      'BẾP TRƯỞNG CHI NHÁNH NẤU TRƯỚC, BÊ SAU: trước đây khay chi nhánh vơi là bếp bưng món sẵn từ quầy chính sang trước, chỉ khi quầy chính cũng trống mới chịu nấu — đứng tên đầu bếp mà cả ngày đi bưng khay. Nay khay dưới một mẻ là tự nấu mẻ mới, nấu xong mới bê hàng sẵn lấp thêm, và hễ thiếu nguyên liệu (hoặc sắp hết gas/than) thì xin người đi chợ mua đúng mức bạn đặt. Việc mua bán này chỉ xảy ra ở phạm vi chi nhánh, quầy chính vẫn do bạn tự lo.',
    ],
  },
  {
    v: 'Lượt 91',
    tag: 'Sửa cảnh nhân viên đi tới quán mà đứng ngoài mãi không vào được, và ghim món đang bán lên đầu thực đơn cho khỏi phải lăn chuột tìm',
    items: [
      'NHÂN VIÊN VÀO QUÁN ĐƯỢC RỒI: người ghé xin việc, người vào ca phải đứng sau quầy, nhưng đường đi thẳng từ vỉa hè lại đâm vào thân quầy — họ bị đẩy ra liên tục, đứng ngoài mãi rồi bị “đi lạc” sang chỗ khác (nhìn như biến mất). Nay họ vòng qua đầu quầy như người thật, còn kẹt quá ba nhịp là được dẫn thẳng tới chỗ hẹn để việc hẹn chạy tiếp.',
      'KHÔNG CÒN CẢNH CHỜ VÔ VỌNG: người xin việc đứng chờ quá 45 giây mà không vào được quầy thì đi, quán hẹn người khác ghé sau — trước đây họ treo lại khiến quán không bao giờ nhận thêm người xin việc nữa.',
      'GHIM MÓN ĐANG BÁN LÊN ĐẦU THỰC ĐƠN: bảng Quầy › Thực đơn giờ xếp món đang bật bán lên trước, món chưa bật theo sau (trong mỗi nhóm vẫn giữ thứ tự cũ). Học tới 60 món rồi vẫn tìm được món đang bán trong một cái liếc mắt, chỉnh giá không phải lăn chuột.',
    ],
  },
  {
    v: 'Lượt 90',
    tag: 'Có nút bật “tự đi chợ” (khỏi phải giao tay mỗi lần kho cạn) và thuê được đầu bếp riêng cho từng chi nhánh — tự bê món nấu sẵn sang, khay cạn thì tự nấu mẻ mới',
    items: [
      'NÚT “TỰ ĐI CHỢ” TRONG BẢNG GIAO VIỆC: bật lên thì hễ món đang bán còn nấu được ≤ 1 phần mà có người rảnh là người đó tự xách giỏ đi mua đúng chuyến “đủ nguyên liệu cho 6 món đang bán”. Có chặn ví cho khỏi tiêu hoang: một chuyến không quá 400.000₫, và chỉ tự đi khi trong ví còn gấp ba lần tiền chuyến. Tắt công tắc là quay lại cách cũ, tự tay giao từng chuyến.',
      'ĐẦU BẾP CHI NHÁNH: sổ chi nhánh có thêm mục thuê đầu bếp cho từng điểm (120.000₫/ngày, trả trước một ngày như thuê người trông coi). Đầu bếp giữ khay chi nhánh ở mức 10 phần: thấy khay vơi là bê món đã nấu sẵn từ quầy chính sang; quầy chính cũng không còn món sẵn thì tự nấu một mẻ 4 phần từ nguyên liệu trong kho quầy chính rồi bê sang. Ba chi nhánh không còn là ba lần chạy tay mỗi ngày.',
      'NẤU TỰ ĐỘNG THÌ VỤNG HƠN TỰ TAY: món do đầu bếp nấu có điểm chất lượng tối đa 86 % (tự canh lửa thì được 100 %), và vẫn tốn nguyên liệu, tốn gas/than y như mình nấu — không phải món chùa. Đầu bếp cũng chỉ nấu món đã bật bán và đủ dụng cụ, không tự bày món lạ.',
      'LƯƠNG ĐẦU BẾP TÍNH VÀO SỔ CHI NHÁNH: mỗi ngày trừ đúng một ngày lương, ghi vào cột lương của sổ. Ví không đủ trả thì đầu bếp nghỉ, chi nhánh vẫn bán tiếp bằng hàng còn trên khay chứ không sập quán.',
    ],
  },
  {
    v: 'Lượt 89',
    tag: 'Bậc 7 mở được ba chi nhánh, có bảng thành tích, chủ nợ gọi được từ điện thoại, đặt bàn không còn nhận trùng giờ, và đi chợ biết trời mưa / tự soạn danh sách',
    items: [
      'MỞ ĐƯỢC BA CHI NHÁNH Ở BẬC 7 (trước chỉ một cái): chợ, phố văn phòng, cổng công viên — mỗi chỗ một quầy, một người trông coi riêng, một sổ doanh thu riêng. Sổ chi nhánh giờ xếp từng thẻ, nút Thuê / Cho nghỉ / Tạm đóng / Trả mặt bằng ăn đúng chi nhánh bạn bấm. App Quản lý cửa hàng trên điện thoại cũng liệt kê đủ từng điểm và bật/tắt riêng từng cái. Đóng cái ở giữa thì hai cái còn lại tự dồn số thứ tự, hàng trên khay vẫn nguyên chỗ.',
      'CÓ BẢNG THÀNH TÍCH: Sổ tay thêm tab “Thành tích” — 15 mốc của cả chặng đường (khách đầu tiên, 100 và 1.000 khách, doanh thu 1 triệu và 10 triệu, từng bậc quán, 30 món, 5 khách quen, dứt nợ, có điện thoại, 10 và 30 ngày, tay nghề 10). Mốc nào vừa đạt thì hiện một dòng báo, và chỉ báo MỘT lần; thanh tiến độ ghi rõ “4 món / 30 món” để biết còn bao xa. Thành tích đã đạt không mất khi tải lại, và bản lưu cũ mở lên tự mở lại phần đã đạt.',
      'CHỦ NỢ TỰ VÀO DANH BẠ ĐIỆN THOẠI: đang nợ ngân hàng hay băng đảng thì số của họ nằm trong danh bạ, bấm gọi là hỏi thẳng “còn nợ bao nhiêu, hạn ngày nào”, xin khất thêm (ngân hàng 3 % tiền nợ, băng đảng 8 %, mỗi khoản khất tối đa 3 lần, băng chỉ lùi 3 ngày). Bảng “Nợ & khách quen” trong Sổ tay cũng có nút Gọi cho từng chủ nợ. Trả hết thì số tự rời khỏi danh bạ.',
      'ĐẶT BÀN KHÔNG CÒN NHẬN BỪA: quán đông mà bấm nhận thêm bàn là hết ghế, khách tới không có chỗ rồi trừ uy tín — giờ bàn trùng giờ hoặc quá sức chứa bị chặn kèm câu giải thích (“Trùng giờ 12:15: khung đó đã giữ 6/8 ghế”). Có thêm mục “Chỉ nhận bàn tối đa 2 / 4 / 6 người” cho quán nhỏ; để “mọi cỡ” thì chơi như cũ.',
      'ĐI CHỢ THẬT HƠN: mưa, ngập, cấm đường hay giờ tan tầm đều làm chuyến lâu hơn và bảng giao việc nói trước “lâu hơn khoảng 25 %”. Người đi chợ trả giá giùm — về tới nơi có khi bớt được vài chục nghìn (bếp trưởng quen chợ nhất, phụ quầy mới gần như không bớt). Và có mục “Tự soạn danh sách”: bấm từng món cần mua thay vì chỉ chọn theo món ăn.',
    ],
  },
  {
    v: 'Lượt 87',
    tag: 'Hết cảnh game tự tắt rồi bật lại: lần tải hỏng chỉ tự mở lại một lần trong 60 giây, sau đó đứng yên ở bảng báo lỗi để bạn bấm “Thử lại”',
    items: [
      'GAME KHÔNG CÒN TỰ KHỞI ĐỘNG LẠI LIÊN TỤC: người chơi báo đang ở màn hình chính thì game tự mở lại hết lần này tới lần khác. Dò ra: cái cờ chống lặp chỉ là một ô nhớ “đã thử hay chưa”. Khi trang chạy trong khung xem trước (hoặc trình duyệt chặn ô nhớ đó), cờ mất, lần tải sau lại thấy “chưa thử” nên tự chữa tiếp — màn hình nhấp nháy như bị bật tắt. Nay game nhớ MỐC THỜI GIAN của lần tự chữa gần nhất và chỉ cho tự mở lại MỘT lần trong 60 giây; quá mức đó thì đứng yên ở bảng “Chưa mở được game”.',
      'HẾT CẢNH TRANG TỰ TẢI LẠI TRONG LÚC ĐANG SỬA GAME: trình dựng thử (Vite) theo dõi cả thư mục dự án, nên mỗi lần đóng gói ghi tệp vào `dist/`, `docs/`, `tools/probe/out/` là nó đá cả trang tải lại — người đang mở khung xem trước thấy game khởi động lại liên tục y như game hỏng. Nay ba thư mục ĐẦU RA đó được bỏ qua hẳn; khung xem trước còn được phục vụ bằng bản đóng gói tĩnh (không theo dõi tệp), nên chỉ đổi khi thật sự có bản mới.',
      'TỰ CHỮA VẪN CỨU ĐƯỢC MÁY GIỮ BẢN CŨ: gặp tệp game tải hỏng (bộ nhớ đệm còn trỏ vào tên tệp đã đổi sau lần cập nhật) thì game vẫn tự xoá đệm rồi mở lại một lần, không phải bấm gì. Chỉ khác là giờ có lời báo “Đang mở lại game…” thay vì màn hình nhấp nháy, và mở được rồi thì mốc được xoá sạch để lần hỏng sau vẫn được cứu.',
    ],
  },
];
