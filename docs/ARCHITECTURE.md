# Kiến trúc

Website tĩnh phục vụ trên GitHub Pages, dùng HTML, CSS và ES modules. package.json quản lý Playwright và lệnh kiểm thử; không có bước build bắt buộc để chạy website.

| Khu vực | Trách nhiệm |
| --- | --- |
| data/cars.json | Danh mục xe, phiên bản, giá, màu, thông số, tóm tắt và nguồn |
| data/promotions.json | Chương trình, nhóm đối tượng, tỷ lệ và ưu đãi riêng |
| data/bank-loans.json | Lãi suất, gói và tỷ lệ vay theo bảng đối tác người dùng cung cấp; chưa có ngày hiệu lực |
| js/bank-loans.js | Đọc bảng đối tác, mô tả gói và chọn tỷ lệ theo xe/biển, dùng chung báo giá và tính lãi |
| js/core.js | Fetch JSON với no-cache, định dạng tiền, escape, tham số URL, nhóm thông số |
| js/components.js | Menu, footer, SEO, giao diện sáng/tối và thành phần chung |
| js/detail-content.js | Tóm tắt xe và nguồn tham chiếu |
| js/pages/*.js | Điều phối từng trang và tương tác biểu mẫu |
| js/quote-calculator.js | Ưu đãi, giảm thêm, bảo hiểm, khoản trả trước và tổng phí |
| js/loan-calculator.js | Lịch vay dư nợ giảm dần và giai đoạn thả nổi |
| js/loan-image.js, js/loan-schedule-image.js | PNG tóm tắt và lịch trả nợ; dùng kết quả có sẵn, cùng màu navy–vàng với báo giá |
| js/quote-presentation.js | Trang trí bản báo giá và dựng PNG navy–vàng từ kết quả, không tính lại nghiệp vụ |
| js/access.js | Passcode và quyền truy cập trong sessionStorage |
| tests/*.test.mjs | Kiểm tra dữ liệu và công thức bằng Node |

Luồng dữ liệu: HTML tải module trang -> core tải JSON -> trang chọn xe/chính sách -> hàm tính toán/thành phần chung -> DOM. Báo giá PNG được dựng từ kết quả đang hiển thị trong js/pages/quote.js.

CSS tải theo base.css -> components.css -> pages.css -> refinements.css -> premium.css -> showroom-theme.css. Bảng màu navy, vàng đồng và nền giấy dùng chung nằm trong showroom-theme.css. Các trang báo giá và tính lãi tải CSS riêng sau lớp giao diện chung.

Trang báo giá dùng quote-template.css; trang tính lãi dùng loan-template.css sau các CSS chung để đồng bộ navy–vàng. Phần kết quả trên giấy luôn sáng để khớp ảnh PNG; biểu mẫu vẫn theo giao diện sáng/tối. Hai chế độ xuất ảnh khoản vay giữ riêng: tóm tắt một ảnh và lịch chi tiết chia trang.

Đổi logic/CSS: tăng query phiên bản ở trang HTML và import phụ thuộc có thay đổi. JSON được fetch no-cache. Cổng nội bộ không giữ bí mật dữ liệu đã phát hành trên website tĩnh.
