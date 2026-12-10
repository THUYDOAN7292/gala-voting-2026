# Quy chuẩn nhận diện – Gala 2026 (theo thương hiệu BIDV)

> Phạm vi: website bình chọn Gala 2026 (trang khán giả, trang BTC, màn chiếu).
> Nguồn: màu lấy **đúng mã màu trong file logo BIDV** (bản mới, Wikimedia Commons) và đối chiếu giao diện BIDV Direct.
> **Đây không phải brand guideline chính thức của BIDV.** Nếu Khối Truyền thông có bộ nhận diện chính thức, ưu tiên bộ đó và chỉ cần sửa `src/styles/tokens.css`.

## 1. Logo

| File | Dùng khi |
|---|---|
| `public/logo-bidv.svg` | Nền trắng/sáng (header trang khán giả, trang BTC) |
| `public/logo-bidv-trang.svg` | Nền xanh/tối (màn chiếu, trang đăng nhập BTC). Chữ BIDV đổi sang trắng, biểu tượng giữ vàng |
| `public/hoa-bidv.svg` | Biểu tượng hoa 5 cánh (tách nguyên vẹn từ logo, không vẽ lại) |
| `public/favicon.svg` | Icon tab trình duyệt: hoa 5 cánh vàng trên nền xanh ngọc bo góc |

Quy tắc:
- Không kéo méo, xoay, đổi màu biểu tượng vàng, thêm bóng/viền.
- Chiều cao tối thiểu 24px (web), 36px (màn chiếu).
- Khoảng trống quanh logo ≥ ½ chiều cao logo.
- `ASSUMPTION`: bản logo chữ trắng do mình tự đổi màu chữ từ bản gốc (theo thông lệ "logo âm bản"). Nên xin bản âm bản chính thức nếu có.

## 2. Màu sắc

### Màu thương hiệu
| Token | Mã | Vai trò |
|---|---|---|
| `--bidv-teal-600` | `#006B68` | **Màu chính**: nút chính, tiêu đề nhấn, trạng thái chọn, nền màn chiếu |
| `--bidv-teal-700` | `#00524F` | Hover nút chính |
| `--bidv-teal-800` | `#003F3D` | Nhấn giữ, nền tối màn chiếu |
| `--bidv-teal-50` | `#EEF6F6` | Nền nhẹ cho vùng được chọn |
| `--bidv-gold-500` | `#FFC62F` | **Màu nhấn**: nút hành động quan trọng nhất (Gửi bình chọn, Công bố), đồng hồ đếm ngược, đường kẻ dưới header, đội dẫn đầu |

**Tỷ lệ dùng**: trắng/xám nhạt ~70% · xanh ngọc ~20% · vàng ≤10%. Vàng là điểm nhấn, không làm nền diện rộng trên trang khán giả.

### Trung tính
| Token | Mã | Vai trò |
|---|---|---|
| `--gray-900` | `#1F2A2A` | Chữ chính |
| `--gray-700` | `#4A5656` | Chữ phụ |
| `--gray-500` | `#7A8585` | Gợi ý, placeholder |
| `--gray-300` | `#D3D9D9` | Viền ô nhập, thẻ |
| `--gray-100` | `#F3F5F5` | Nền trang |

### Trạng thái (luôn đi kèm icon + chữ, không dùng màu đơn thuần)
| Loại | Chữ / nền |
|---|---|
| Thành công | `#12805C` / `#E7F6EF` |
| Cảnh báo | `#B25E00` / `#FFF4E0` |
| Lỗi | `#C62828` / `#FDECEC` |
| Thông tin | `#1565C0` / `#E8F1FC` |

### Cặp màu chữ/nền được phép
- Chữ trắng trên `teal-600` trở lên (đậm hơn).
- Chữ `teal-900` (`#00302F`) trên vàng `#FFC62F`. **Không** đặt chữ trắng trên nền vàng.
- Chữ `gray-900`/`gray-700` trên trắng, `gray-100`.

## 3. Chữ

- Font: **Roboto** (giống BIDV Direct), đóng gói sẵn trong web (`@fontsource/roboto`, có bộ ký tự tiếng Việt), **không phụ thuộc Google Fonts**. Hội trường mất Internet ra ngoài vẫn hiển thị đúng.
- Độ đậm: 400 (thường), 500 (nhãn, nút), 700 (tiêu đề, số liệu).

| Cấp | Cỡ | Dùng cho |
|---|---|---|
| Display | 40–96px (co giãn) | Màn chiếu |
| H1 | 28px | Tiêu đề trang |
| H2 | 22px | Tiêu đề khối |
| H3 | 18px | Tiêu đề thẻ, họ tên người bình chọn |
| Body | 15px | Nội dung |
| Small | 13px | Chú thích, bảng |
| XS | 12px | Nhãn trạng thái, bước |

- Ô nhập trên điện thoại: cỡ chữ ≥16px để iPhone không tự phóng to.
- Số liệu (đồng hồ, số phiếu) dùng chữ số đều độ rộng (`.num`) để không bị "nhảy".

## 4. Khoảng cách, bo góc, bóng

- Lưới 4px: `4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48`.
- Bo góc: 6 (tag) · 8 (nút, ô nhập) · 12 (thẻ) · 16 (khung lớn, hộp thoại) · tròn (nhãn trạng thái).
- Bóng: nhẹ, ánh xanh ngọc (`rgba(0,48,47,…)`), không dùng bóng đen đậm.

## 5. Ảnh

- Ảnh nền luôn có **lớp phủ gradient xanh ngọc** (`rgba(0,48,47,.55–.97)`) để chữ trắng đọc rõ và ảnh hòa vào nhận diện.
- Trang khán giả: ảnh sân khấu ở đầu trang. Màn "Hoàn tất": ảnh hoa giấy. Màn chiếu + đăng nhập BTC: Hà Nội về đêm.
- Ảnh hiện tại là ảnh CC0 (nguồn: `public/anh/NGUON_ANH.md`). **Ưu tiên thay bằng ảnh chính thức BIDV/BIDV Direct** do Truyền thông cung cấp — chép đè đúng tên file, không cần sửa code.
- Không dùng ảnh có **logo BIDV cũ** (hình thoi đỏ) hoặc logo/thương hiệu bên khác.

## 6. Thành phần

Giao diện dùng thư viện **Mantine 9** (MIT, github.com/mantinedev/mantine). Màu, font, bo góc khai báo một nơi trong `src/theme.js` (bảng màu `bidv` 10 sắc độ, sắc độ chính `bidv.6` = `#006B68`; `gold.5` = `#FFC62F`). Component Mantine dùng: Button, TextInput, Stepper, Checkbox.Card, Modal, Badge, Alert, Tabs, Table, Dropzone, Notifications.

| Thành phần | Quy tắc |
|---|---|
| Header | Nền trắng, logo màu, **đường kẻ vàng 3px** ở đáy (nhận diện giống thanh vàng BIDV). Cao 64px |
| Nút chính | Nền `teal-600`, chữ trắng, cao 48px. Mỗi màn hình chỉ 1 nút chính |
| Nút nhấn (CTA) | Nền vàng, chữ `teal-900`, đậm. Chỉ cho hành động "chốt": Gửi bình chọn, Công bố kết quả |
| Nút viền | Viền + chữ `teal-600`, nền trắng. Hành động phụ |
| Nút nguy hiểm | Viền + chữ đỏ. Đóng bình chọn, Xóa phiếu. Luôn có hộp xác nhận |
| Ô nhập | Cao 48px, viền xám, focus viền xanh + quầng `teal-100`. Ô mã cán bộ: chữ to 22px, giãn chữ, căn giữa |
| Thẻ đội thi | `Checkbox.Card`: viền xám; chọn → viền xanh, nền `bidv.0`, ô số đổi nền xanh, dấu ✓, dòng "Lựa chọn 1/2"; đủ 2 đội → các thẻ còn lại mờ đi |
| Tiến trình | `Stepper` 3 bước: Nhập mã → Chọn đội → Hoàn tất |
| Nhãn trạng thái | Viên thuốc: Đang mở (xanh lá + chấm nhấp nháy) / Chưa mở–Đã đóng (xám) |
| Thông báo | Nền nhạt + viền trái 4px + icon theo loại |
| Hộp xác nhận | Nền trắng, bo 16px, phủ nền xanh tối 55% |

## 7. Biểu đồ kết quả

- Dạng **cột ngang** (tên đội dài, đọc dễ trên màn chiếu), sắp xếp phiếu giảm dần.
- 1 chuỗi số liệu → 1 màu (xanh ngọc; trên màn chiếu là `teal-300`). Đội **hạng 1–2** tô vàng **và** có nhãn "HẠNG n" (không phân biệt chỉ bằng màu).
- Bằng phiếu → **đồng hạng** (1, 2, 2, 4…), nhãn "ĐỒNG HẠNG n".
- Số phiếu ghi ở cuối mỗi cột, chữ trắng/đen (không dùng màu cột cho chữ).

## 8. Màn chiếu

- Tỷ lệ 16:9, nền gradient xanh ngọc đậm, logo âm bản góc trái, "GALA 2026" vàng góc phải.
- Đồng hồ đếm ngược: vàng, cỡ rất lớn. Còn ≤ 60 giây: đổi sang trắng để báo sắp hết giờ.
- Mã QR: nền trắng, bo 16px, dưới QR ghi địa chỉ rút gọn.

## 9. Giọng văn

- Xưng "bạn", câu ngắn, động từ rõ: "Nhập mã cán bộ", "Chọn 2 đội thi", "Gửi bình chọn".
- Thông báo lỗi nói rõ **chuyện gì xảy ra + làm gì tiếp**: "Không tìm thấy mã cán bộ này. Vui lòng kiểm tra lại. (còn 4 lần thử)".
- Không dùng thuật ngữ kỹ thuật với khán giả (không "RPC", "session", "token"…).

## 10. Áp dụng trong code

- Mọi màu/cỡ/khoảng cách lấy từ biến trong `src/styles/tokens.css` (`var(--color-primary)`…). **Không viết mã màu trực tiếp** trong component.
- Đổi nhận diện (VD có bộ chính thức) → sửa `src/theme.js` + `tokens.css` + file logo/ảnh trong `public/`.
