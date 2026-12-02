# Quy tắc báo giá và khoản vay

Trạng thái cập nhật 05/10/2026. Chính sách bán hàng theo dữ liệu người dùng đã cung cấp; không phải xác nhận độc lập từ hãng.

## Giá và ưu đãi

1. Cơ sở ưu đãi = giá phiên bản + phụ phí màu đã công bố.
2. Trừ ưu đãi cố định dòng xe, rồi ưu đãi khách hàng theo base trong JSON. programPercent dùng MSRP gồm màu; base afterModel dùng cơ sở đã trừ ưu đãi dòng xe.
3. Chỉ chọn một ưu đãi khách hàng. Vì tương lai xanh 2 không đồng thời với voucher Tri ân xe xăng.
4. Mức giảm tối đa theo dòng xe chỉ là gợi ý, không chặn nhập cao hơn. Chỉ chặn số âm hoặc giảm vượt giá xe sau ưu đãi chính sách để tránh giá xe âm.

VF 7 và VF 8 cũ: 9% cho owner và special. VF 8 Thế hệ mới: owner 5%, special 7%. Tỷ lệ các xe khác đọc từ JSON, không hardcode ở từng trang.

| Dòng xe | Gợi ý giảm thêm tối đa (không chặn nhập) |
| --- | --- |
| VF 2, VF 3, EC Van, Minio Green | 6 triệu |
| VF 5 | 25 triệu (người dùng xác nhận 18/11/2026) |
| VF 6 | 42 triệu (người dùng xác nhận 12/11/2026) |
| Limo Green | 12 triệu |
| VF 7 | 15 triệu |
| VF MPV 7 | 25 triệu (người dùng xác nhận 05/11/2026) |
| VF 8 cũ/mới | 20 triệu |
| VF 9 | 25 triệu |

Minio chưa có xe trong danh mục hiện tại. Herio Green/VF Wild chưa có giới hạn cố định: chỉ giới hạn bởi giá xe sau ưu đãi chính sách.

## Lăn bánh

Phí dịch vụ đăng ký linh hoạt: miễn phí (0đ), 3.000.000đ mặc định hoặc 5.000.000đ. Đọc lựa chọn biểu mẫu, không dùng hằng số cố định.

Tổng lăn bánh = đăng ký biển + phí dịch vụ + đăng kiểm + đường bộ + TNDS + bảo hiểm vật chất được áp dụng.

VF 2/VF 3/EC Van: bảo hiểm vật chất cố định 4.500.000đ. Xe khác: 1,2% biển trắng hoặc 1,6% biển vàng trên giá xe sau tất cả ưu đãi, làm tròn lên 1.000đ. Vay luôn gồm bảo hiểm; trả thẳng chỉ cộng khi bật lựa chọn.

Phí biển, TNDS, đường bộ ở FEES của js/pages/quote.js. VF Wild vẫn tạm tính phân loại phí theo ghi chú đăng ký, không suy ra phân loại pháp lý từ brochure.

## Trả góp và PNG

Chương trình bảo hiểm 2026.11 áp dụng theo ngày xuất hóa đơn từ 17/11 đến hết 31/12/2026. Biển trắng chọn nhận 2 năm bảo hiểm (phí vật chất được tặng là 0đ) hoặc quy đổi. Biển vàng chỉ được quy đổi. Phạm vi phiên bản đọc từ bảng quy đổi trong dữ liệu. Theo yêu cầu người dùng, báo giá trừ khoản quy đổi trên tổng trả thẳng hoặc số tiền thanh toán ban đầu khi trả góp, trước khoản giảm riêng trên tổng. Khoản quy đổi không làm thay đổi giá xe, phí bảo hiểm, tiền trả trước trên giá xe hoặc dư nợ vay. Tổng thanh toán tối thiểu là 0đ. Ảnh PNG ghi khoản quy đổi ở phần tổng thanh toán. VF 8 chỉ áp dụng cho Eco/Plus của mẫu cũ.

Giao diện 01/12/2026 dùng mẫu giấy navy–vàng, ảnh dòng xe, ba thẻ tổng quan và các nhóm giá xe/lăn bánh/tổng thanh toán; trả góp bổ sung vốn đối ứng và dư nợ theo phương thức đang chọn. Không lấy số tiền, phí, chính sách quà tặng hoặc ngân hàng từ ảnh mẫu. Ảnh xe là ảnh minh họa của dòng xe, không cam kết đúng màu đã chọn. PNG dựng theo cùng dữ liệu kết quả và tải ảnh xe nội bộ, có dự phòng khi ảnh không tải được.

### Ghi chú và giảm trên tổng thanh toán

Dropdown ghi chú có thể thêm lựa chọn mới (tối đa 80 ký tự, chỉ trong phiên trang hiện tại). Khoản giảm riêng này áp dụng sau cùng: trả thẳng trừ khỏi giá xe + lăn bánh; trả góp trừ khỏi trả trước + lăn bánh. Không thay đổi giá xe sau ưu đãi, cơ sở bảo hiểm, trả trước theo giá xe hoặc dư nợ vay. PNG lấy đúng dòng giảm, ghi chú và tổng của phương thức đang chọn. Khoản âm/sai định dạng/vượt tổng phương thức đang chọn bị báo lỗi, không áp dụng và khóa xuất ảnh; đổi phương thức tính và kiểm tra lại.

Sửa 26/11/2026: ghi chú không có khoản giảm chỉ hiện nội dung, không hiện -0đ hoặc tổng trước giảm. Số tiền giảm trên tổng nhận chữ số liền, nhóm hàng nghìn bằng dấu chấm hoặc dấu phẩy nhất quán; không nhận số lẻ hay trộn dấu. Không chèn dấu phân cách khi đang gõ; chỉ định dạng lúc rời ô. Khi quay lại ô, số hợp lệ trở về chữ số liền để sửa tiếp, tránh lỗi 1,0000 khi gõ từ 10000 trở lên. Ghi chú dài không có khoảng trắng được ngắt dòng cả trên giao diện và PNG.

Vay nhanh 75/80/85% giá xe sau ưu đãi; mặc định 85%. Trả trước = giá xe × (100 - tỷ lệ vay)/100, làm tròn đồng. Nhập thủ công được giới hạn từ 0 đến toàn bộ giá xe.

Dư nợ = giá xe - trả trước. Thanh toán ban đầu = trả trước + lăn bánh phương án vay. Lăn bánh không được cộng vào khoản vay. Dư nợ 0 không mở tính lãi.

Trả thẳng = giá xe + lăn bánh tiền mặt. PNG phải dùng phương thức đang chọn, phí và tiền đang hiển thị; tên file có xe, phương thức, khách/SĐT nếu nhập và ngày.

## Lãi dư nợ giảm dần

### Ngân hàng / đối tác (01/12/2026)

Báo giá mặc định MIRAE gói 8,9% cố định 18 tháng; vẫn vay 85% giá xe sau ưu đãi và đổi đối tác/gói được. Sáu thẻ 3–8 năm lấy từ hàm dư nợ giảm dần dùng chung, gồm tiền trả tháng đầu và kỳ đầu sau ưu đãi nếu đã nhập lãi thả nổi. Không tự đặt lãi sau ưu đãi; bỏ trống thì chỉ hiện mức kỳ đầu. Với ưu đãi 0 tháng, chưa có lãi thả nổi thì không tính cả kỳ đầu. TIMA cộng phí PDV phân bổ vào mức trả tháng, không có giai đoạn thả nổi. Mức lãi BIDV/custom chưa nhập thì không tạo số dự tính.

Thẻ tiền cần trả ban đầu = trả trước trên giá xe + chi phí lăn bánh phương án vay − giảm trên tổng. Thẻ khoản vay và thanh tỷ lệ vẫn chỉ tính theo giá xe sau ưu đãi; các phí không được cộng vào dư nợ. Chọn kỳ hạn (mặc định tô sáng 6 năm) chuyển đúng kỳ hạn, mức lãi, gói, khoản vay sang trang tính lãi. PNG báo giá có cùng sáu thẻ và ghi chú giả định như giao diện; trả thẳng không có phần này.

data/bank-loans.json lưu 8 đối tác theo ảnh người dùng cung cấp ngày 01/12/2026; ảnh không ghi ngày hiệu lực. Không coi bảng là lãi suất đã được xác nhận độc lập. LOTTE có 9,6%/12 tháng, 9,9%/24 tháng; MIRAE 8,9%/18 tháng, 9,2%/24 tháng; VPBank 11%, Shinhan 10,6%, TPBank 10,5%, Sacombank 10%, đều 12 tháng. BIDV 10–10,2%/12 tháng, không tự lấy một đầu khoảng làm mức mặc định: người dùng nhập mức được tư vấn. Chọn gói xóa lãi thả nổi cũ; cần nhập mức tham khảo nếu kỳ vay dài hơn ưu đãi. Kỳ vay ngắn hơn gói chỉ dùng ưu đãi trong số tháng thực vay.

Tỷ lệ vay theo dòng xe/loại biển là gợi ý từ bảng, không tự thay số tiền trả trước hay từ chối khoản vay. Khi vượt mức, báo nhắc và có nút áp dụng mức đó. TIMA có thể xét ngoại lệ trên 70%; công cụ không xác nhận khả năng được duyệt. Chuyển từ báo giá sang tính lãi giữ số tiền, đối tác, gói, xe và biển qua URL; PNG báo giá ghi gói tham khảo, PNG lịch vay ghi đối tác và mức lãi thực sự đang tính.

TIMA: lãi 11%/năm trên dư nợ giảm dần, cố định suốt kỳ; PDV 4,89%/năm trên khoản vay gốc ban đầu được tính riêng. Mô phỏng phân bổ PDV đều mỗi tháng = khoản vay ban đầu × 4,89% / 12. Tổng trả mỗi kỳ = gốc + lãi + PDV; tổng lãi không gộp phí. UI, lịch tháng và hai PNG cùng gồm phí này. Ảnh không mô tả lịch thu PDV; giao diện ghi rõ cần xác nhận lịch thu theo hợp đồng. Không có kỳ thả nổi với gói này.

Gốc mỗi tháng = khoản vay / số tháng. Lãi kỳ = dư nợ đầu kỳ × lãi suất năm / 100 / 12. Lãi thả nổi bắt đầu tháng sau fixedMonths. Kỳ cuối trả hết dư nợ còn lại. Không làm tròn sớm từng phép tính; định dạng khi hiển thị.

Rà soát 17/10/2026: chặn số không hữu hạn, tiền vay không nguyên/ngoài 1đ–1.000 tỷ, lãi ngoài 0–100%, kỳ hạn không nguyên hoặc ngoài 1–360 tháng và kỳ ưu đãi ngoài 0–kỳ hạn. Trang nhập kỳ hạn 1–30 năm nguyên. Không tự sửa số sai thành số hợp lệ. Ưu đãi 0 tháng nghĩa là lãi thả nổi từ kỳ đầu; ưu đãi hết kỳ hạn thì không có giai đoạn thả nổi. Mức thả nổi là giả định cố định cho giai đoạn sau ưu đãi, không mô phỏng từng lần ngân hàng điều chỉnh.

Nút In lịch trả nợ chỉ bật khi kết quả hợp lệ. Bản in có ngày lập, toàn bộ đầu vào, tổng gốc/lãi và tất cả các kỳ; A4 ngang, không giới hạn vùng cuộn, lặp tiêu đề bảng. Không phải báo giá tín dụng được ngân hàng xác nhận. Các dòng và tổng làm tròn độc lập đến đồng khi hiển thị nên cộng các số đã hiển thị có thể lệch vài đồng.

Cập nhật xuất ảnh 17/10/2026: hai nút riêng cho 1 PNG tóm tắt 1080×1040 và PNG lịch trả nợ đầy đủ (36 tháng/ảnh, 60 tháng = 2 ảnh, 360 tháng = 10 ảnh). Không hiển thị khối dư nợ hết ưu đãi trên màn hình hoặc trong ảnh; bảng hàng tháng vẫn có dư nợ đầu/cuối từng kỳ. Ảnh tóm tắt gồm khoản vay, thời hạn, lãi suất ưu đãi/thả nổi, tiền trả kỳ đầu từng giai đoạn, gốc mỗi tháng và tổng gốc/lãi. Đổi đầu vào xóa liên kết cũ; ảnh lấy từ snapshot hàm tính. CSS in giấy giữ làm phương án Ctrl+P dự phòng.
