# Kịch bản test tay – Gala 2026

**Chuẩn bị**
- Mở 3 cửa sổ: Khán giả `http://127.0.0.1:5173` · BTC `http://127.0.0.1:5173/btc` (toannh3 / Bidv@102) · Màn chiếu `http://127.0.0.1:5173/man-chieu`.
- Làm sạch trước khi test: BTC → Điều khiển → "Xóa toàn bộ phiếu" → gõ `XOA TOAN BO PHIEU`.
- 1 trình duyệt bình chọn được cho nhiều mã (bấm "Bình chọn cho người khác" sau khi gửi). Cửa sổ ẩn danh (Ctrl+Shift+N) dùng khi muốn giả lập "máy khác" — VD test chống dò mã theo thiết bị.

**Dữ liệu**

| Mã | Họ tên | Dùng cho |
|---|---|---|
| 183417 | Nguyễn Văn Thử | Bình chọn hợp lệ |
| 100001 | Trần Thị Mai | Bình chọn từ máy thứ 2 |
| 100002 | Lê Hoàng Nam | Test "bình chọn hộ" + hủy phiếu |
| 100003 | Phạm Minh Châu | Test 1 máy nhiều mã |
| 100004–100019 | … | Dự phòng |
| 999999, ABC | (không có) | Mã sai |

## A. Trước khi mở

| # | Thao tác | Mong muốn |
|---|---|---|
| A1 | Mở trang khán giả | Nhãn "CHƯA MỞ / ĐÃ ĐÓNG", "Bình chọn chưa bắt đầu", không có ô nhập mã |
| A2 | Mở màn chiếu | "Bình chọn tiết mục yêu thích nhất" + QR |
| A3 | Vào `/btc` khi chưa đăng nhập | Form đăng nhập |
| A4 | Đăng nhập sai mật khẩu | "Tên đăng nhập hoặc mật khẩu không đúng." |

## B. Mở bình chọn

| # | Thao tác | Mong muốn |
|---|---|---|
| B1 | BTC bấm "Mở bình chọn (15 phút)" | BTC: Đang mở, đồng hồ ~15:00 |
| B2 | Nhìn trang khán giả (không tải lại) | Trong ≤4 giây tự chuyển sang "ĐANG MỞ", hiện đồng hồ + ô nhập mã |
| B3 | Nhìn màn chiếu | QR + đồng hồ lớn + "Đã có 0 người bình chọn" |

## C. Khán giả bình chọn (máy 1)

| # | Thao tác | Mong muốn |
|---|---|---|
| C1 | Bấm Tiếp tục khi ô trống | "Vui lòng nhập mã cán bộ." |
| C2 | Nhập `999999` | "Không tìm thấy mã cán bộ này… (còn 4 lần thử)" |
| C3 | Nhập ` 183 417 ` (có dấu cách) | Hiện "Nguyễn Văn Thử – Mã cán bộ 183417" |
| C4 | Bấm "Không phải tôi?" | Quay lại ô nhập mã, ô trống |
| C5 | Nhập lại 183417, chọn 1 đội | Nút xám "Chọn thêm 1 đội" |
| C6 | Chọn đội thứ 3 | Không chọn được, báo "chỉ chọn được 2 đội" |
| C7 | Bỏ 1 đội, chọn đội khác | Nhãn "Lựa chọn 1/2" đúng thứ tự |
| C8 | Bấm GỬI → "Quay lại" | Đóng hộp, lựa chọn giữ nguyên |
| C9 | Bấm GỬI → "Xác nhận gửi" | Màn "Cảm ơn Nguyễn Văn Thử!" + 2 đội đã chọn + nút "Bình chọn cho người khác" |
| C10 | Tải lại trang (F5) | Vẫn hiện màn Cảm ơn |
| C11 | Màn chiếu | "Đã có 1 người bình chọn" |

## D. Chống gian lận

| # | Thao tác | Mong muốn |
|---|---|---|
| D1 | Máy 2 (ẩn danh): nhập 183417 | Hiện tên + "đã bình chọn lúc …", không cho chọn đội |
| D2 | Máy 2: nhập 100001, bình chọn | Thành công |
| D3 | Máy 2: bấm "Bình chọn cho người khác" → nhập 100003 → bình chọn | Thành công (1 máy được dùng cho nhiều mã) |
| D4 | Máy 3: nhập sai 5 lần liên tiếp | Lần 5 trở đi: "nhập sai quá nhiều lần, thử lại sau 5 phút" |
| D5 | Máy 3: nhập mã đúng 100003 ngay sau đó | Vẫn bị khóa |
| D6 | Máy 4 (thiết bị khác) nhập 100003 | Bình thường, không bị ảnh hưởng bởi máy 3 |
| D7 | BTC → tab Cán bộ / Danh sách phiếu | Thấy đúng người, giờ, đội, thiết bị |
| D8 | Màn chiếu và trang khán giả | **Không** thấy số phiếu từng đội |

## E. Bình chọn hộ → hủy phiếu

| # | Thao tác | Mong muốn |
|---|---|---|
| E1 | Máy 5: dùng mã 100002 bình chọn (đóng vai người gian lận) | Thành công |
| E2 | Máy 6 (người thật): nhập 100002 | "đã bình chọn lúc …, nếu không phải bạn báo BTC" |
| E3 | BTC → Danh sách phiếu → tìm 100002 → Hủy phiếu, để trống lý do | Báo phải nhập lý do |
| E4 | Hủy với lý do "Bị bình chọn hộ" | Dòng gạch ngang, nhãn "Đã hủy: …"; Điều khiển: Đã bình chọn giảm 1 |
| E5 | Máy 6: nhập lại 100002 → bình chọn | Thành công |

## F. Đóng & công bố

| # | Thao tác | Mong muốn |
|---|---|---|
| F1 | Khi đang mở, xem nút "Công bố kết quả" | Bị khóa (phải đóng trước) |
| F2 | BTC "Đóng bình chọn ngay" → OK | Trạng thái Đã đóng |
| F3 | Khán giả đang ở bước chọn đội, bấm gửi sau khi đã đóng | "thời gian bình chọn đã kết thúc" |
| F4 | Màn chiếu | "Bình chọn đã kết thúc" + tổng số người |
| F5 | BTC "Công bố kết quả" | Màn chiếu ≤2 giây hiện biểu đồ, xếp giảm dần, hạng 1–2 màu vàng; bằng phiếu → "ĐỒNG HẠNG" |
| F6 | Đối chiếu số trên màn chiếu với tab Điều khiển | Khớp; tổng lượt chọn = số người × 2 |
| F7 | BTC "Ẩn kết quả" | Màn chiếu quay về "Bình chọn đã kết thúc" |

## G. Hết giờ tự động

| # | Thao tác | Mong muốn |
|---|---|---|
| G1 | BTC mở lại, chờ hết 15 phút (không bấm gì) | Đồng hồ về 00:00; trang khán giả, màn chiếu, BTC tự chuyển Đã đóng |
| G2 | Còn ≤60 giây | Đồng hồ màn chiếu chuyển từ vàng sang trắng |
| G3 | Đổi giờ máy tính sai 5 phút rồi xem đồng hồ khán giả | Vẫn đúng (theo giờ máy chủ) |

## H. Nạp danh sách cán bộ

| # | Thao tác | Mong muốn |
|---|---|---|
| H1 | Tab Cán bộ → "Tải file mẫu" | Tải file CSV mở được bằng Excel, tiếng Việt đúng |
| H2 | Thêm dòng `200001, Nguyễn Test Mới` và 1 dòng mã trống, nạp | Xem trước: 1 dòng lỗi bị bỏ qua; nạp xong "thêm mới …" |
| H3 | Khán giả nhập 200001 (khi đang mở) | Ra "Nguyễn Test Mới" |
| H4 | Nạp file .xlsx (2 cột, có dòng tiêu đề) | Dòng tiêu đề tự bỏ qua |
| H5 | Tích "Thay thế toàn bộ", nạp file chỉ 1 người | Xóa người không có trong file, **giữ** người đã bình chọn |

## I. Giao diện

| # | Kiểm tra | Mong muốn |
|---|---|---|
| I1 | Điện thoại (hoặc F12 → chế độ điện thoại 390px) | Không tràn ngang, nút GỬI dính đáy màn hình |
| I2 | Màn chiếu bấm nút ⛶ góc phải dưới | Toàn màn hình |
| I3 | Quét QR bằng điện thoại thật | Cần cấu hình IP LAN (xem README), localhost không quét được |
