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
  {
    v: 'Lượt 85',
    tag: 'Soát lại cả game: thực đơn nhiều món mới có giá trị, trần sức hút nới lên 300 %, nhà hàng và chuỗi rẻ hơn, không còn món nào lãi dưới 45 %, giá “hợp lý” đổi theo buổi và thời tiết',
    items: [
      'THỰC ĐƠN NHIỀU MÓN MỚI ĐÁNG TIỀN: trước đây thang đa dạng kẹp ở 6 món, nên bày 20 món (nhà hàng) hay 30 món (chuỗi) chẳng hơn gì bày 6 món. Giờ thang chạy tới 12 món rồi cộng nhẹ tới 30 — đo ở bậc 7: 3 món ~53 khách/giờ, 6 món ~64, 12 món ~74, 30 món ~88 (trước đây từ 6 món trở lên đứng yên ~50).',
      'TRẦN SỨC HÚT NÂNG TỪ 235 % LÊN 300 %: bậc 6–7 trước đây chạm trần chỉ với ba bốn món tiện nghi, nên tủ kính 1,15 triệu, quạt 1,85 triệu, máy lạnh 9,5 triệu mua về không kéo thêm một khách nào. Bảng “Độ thu hút” ở sổ quầy giờ ghi rõ “X % (trần 300 %)”, và ở tiệm Ba Tài món nào mua mà không thêm khách thì ghi thẳng “quầy đã chạm trần hấp dẫn”.',
      'NHÀ HÀNG BÌNH DÂN RẺ CÒN 85 TRIỆU (trước 145 triệu), MỞ CHUỖI CÒN 180 TRIỆU (trước 320 triệu): đo lại thì bậc 6–7 phải cày 37 và 74 ngày mới hoàn vốn, gấp ba bốn lần các bậc trước — giờ còn khoảng 20 và 39 ngày, vẫn là mốc lớn nhưng không còn là bức tường.',
      'HÀNG CHỜ DÙNG ĐÚNG SỐ CỦA BẬC: nhà hàng nhận 16 khách một lúc, chuỗi 18 (trước đây kẹp ở 10, nên hai con số 16–18 trong bảng bậc chưa bao giờ có tác dụng). Quán ăn nhỏ 9, quán có chỗ ngồi 12 — khách đứng chờ ngoài được, không cần đủ ghế.',
      'KHÔNG CÒN MÓN NÀO LÃI DƯỚI 45 %: 25 món lãi mỏng được nâng giá bán cho đúng vốn — bánh bèo 16.000 → 20.000₫, bánh bèo chiên 18.000 → 21.000₫, gỏi xoai 22.000 → 28.000₫, bánh cuốn 20.000 → 24.000₫, nước mía 3.000 → 4.000₫ (trước lãi đúng 1.050₫ một ly), xôi đậu 18.000 → 22.000₫, phở bò 40.000 → 46.000₫, bánh mì thịt 22.000 → 25.000₫. Món lãi dày nhất (cá rán 72 %) vẫn giữ nguyên, nên chọn món vẫn có ý nghĩa — chỉ là không còn chênh tới 2,3 lần.',
      'BỐN MÓN “CÂN NẶNG ẢO” ĐƯỢC CHỈNH LẠI: ốc luộc từ 70 g lên 210 g, phá lấu 92 g lên 180 g, xíu mại 108 g lên 178 g, canh chua cá 127 g lên 200 g — trước đây chúng nhẹ bất thường nên cứ bán là lãi gấp ba lần món khác trên mỗi ký hàng phải chở.',
      'GIÁ “HỢP LÝ” GIỜ ĐỔI THEO BUỔI VÀ THỜI TIẾT: món đúng buổi (cơm trưa, cháo khuya) khách chịu trả thêm tới 9 %, trái buổi bị ép 9 %; trời nóng thì ly nước mát được giá +10 % còn món nóng bị ép 6 %; trời mưa khách ngại đi xa nên chịu giá quán gần +5 %. Nhờ vậy chỉnh giá mới có đất chơi, không còn “cứ để đúng giá thị trường là xong”.',
      'MENU ẨN CÓ NHÓM “DỰNG QUÁN THẬT ĐỂ THỬ”: bấm 8 lần chữ Cài đặt rồi nhập mã, trong đó có bốn nút dựng thẳng Sạp cố định (bậc 3), Quán ăn nhỏ (bậc 4), Nhà hàng bình dân (bậc 6) và Chuỗi cửa hàng (bậc 7) — mỗi nút bày sẵn 6 khay (36 phần), nguyên liệu vài mẻ, mở bán ngay và đặt bạn đứng ngay quầy, để xem tận mắt hàng chờ 9/12/16/18, trần sức hút 300 % và thực đơn 26–30 món. Nhóm này không cộng đồng nào vào ví và không đổi giờ trong ngày.',
      'SỔ QUẦY HIỆN LÃI MỖI KÝ: dưới mỗi món trong tab Thực đơn có thêm “~X/kg” — quầy bậc 1 chỉ chở 14 kg nên món nhẹ mà lãi mới là món đáng bày. Học món cũng đắt gấp đôi (40.000–520.000₫ thay vì 20.000–260.000₫), vì trước đây học cả 61 món chưa tới một ngày bán.',
    ],
  },
  {
    v: 'Lượt 84',
    tag: 'Việc băng trả ít lại: một ngày hai ca còn khoảng 137–227 nghìn thay vì 295–508 nghìn, thưởng cảnh “làm tới” cũng hạ — băng vẫn hơn lương thiện, nhưng không còn gấp bốn',
    items: [
      'TIỀN CÔNG VIỆC BĂNG HẠ XUỐNG: canh kho 40.000 → 25.000₫ (45 phút), bốc hàng 70.000 → 42.000₫ (60 phút), chở hàng 120.000 → 68.000₫ (75 phút), giữ hàng qua đêm 90.000 → 52.000₫ (2 tiếng), thu nợ 150.000 → 84.000₫ (90 phút). Trước đây hai ca một ngày cộng thưởng ra 295.000–508.000₫, gấp ba bốn lần đi làm thuê.',
      'THƯỞNG CẢNH “LÀM TỚI” CŨNG HẠ: canh kho 45.000 → 11.000₫, bốc hàng 60.000 → 18.000₫, chở hàng 90.000 → 30.000₫, giữ hàng 70.000 → 22.000₫, thu nợ 120.000 → 36.000₫. Phần thưởng này luôn NHỎ HƠN tiền công của chính ca đó, nên cảnh chỉ là “làm thêm”, không phải máy in tiền.',
      'Thưởng tay nghề (mini-game GIỮ/NHẢ khéo) từ 25 % xuống 20 % tiền công — khéo tay vẫn đáng, mà một ca khéo không còn bằng nửa ngày lương thiện.',
      'Để so: chạy bàn 3 ca = 132.000₫/180 phút, bốc cá 2 ca = 120.000₫/220 phút, phụ hồ 3 ca = 135.000₫/270 phút. Băng một ngày giờ ~137.000₫ (bậc 1) tới ~227.000₫ (bậc 4) trong 105–165 phút — vẫn hơn, nhưng chỉ còn khoảng 1,7 lần, và mỗi ca đẩy mức bị để ý +3…16 (bị bắt là phạt gấp ba chuyến).',
      'Uy tín băng, mức bị để ý, số ca mỗi ngày và hàng cấm giữ hộ giữ nguyên — chỉ tiền công và thưởng cảnh đổi.',
      'Menu ẩn có mục mới: xem lại sổ việc với giá mới, xem bảng thưởng cảnh, và so thẳng một ca băng với một ca chạy bàn.',
    ],
  },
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
];
