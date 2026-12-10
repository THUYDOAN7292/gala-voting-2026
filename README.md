# Gala 2026 – Website bình chọn (v2)

React 19 + Vite + Supabase. Giao diện dùng thư viện **Mantine 9** (MIT, github.com/mantinedev/mantine) với theme màu BIDV. Nhận diện: [docs/QUY_CHUAN_THUONG_HIEU.md](docs/QUY_CHUAN_THUONG_HIEU.md). Kịch bản test tay: [docs/KICH_BAN_TEST.md](docs/KICH_BAN_TEST.md).

## Có gì

| Đường dẫn | Ai dùng | Nội dung |
|---|---|---|
| `/` | Khán giả | Nhập **mã cán bộ** → hiện họ tên để xác nhận → chọn **đúng 2 đội** → xác nhận → gửi |
| `/btc` (đổi bằng `VITE_ADMIN_PATH`) | Ban tổ chức | Đăng nhập. Mở bình chọn (cố định 15 phút), đóng sớm, công bố kết quả, xem/hủy phiếu, xuất CSV, nạp danh sách cán bộ từ Excel, xóa phiếu sau diễn tập |
| `/man-chieu` | Màn hình sân khấu | Chờ mở (QR) → Đang mở (QR + đồng hồ + số người đã bình chọn) → Đã đóng → Kết quả (chỉ khi BTC bấm Công bố) |

Trang khán giả **không có nút vào quản trị**.

## Chống gian lận: mọi luật chạy trên máy chủ (`supabase/migrations/…_gala_init.sql`)

- Mỗi mã cán bộ **1 phiếu**. Một thiết bị được bình chọn cho nhiều mã khác nhau (VD cầm máy giúp đồng nghiệp) — quyết định BTC 10/12.
- Mở/đóng tính theo **giờ máy chủ**. Hết 15 phút là tự đóng, không phụ thuộc trình duyệt nào. Khán giả không sửa được trạng thái.
- Nhập sai mã **5 lần / 5 phút** → khóa thiết bị 5 phút. Giới hạn theo IP để rộng (200 lần), vì cả hội trường dùng chung Wi-Fi.
- Khán giả không đọc được danh sách cán bộ hay bảng phiếu. Chỉ gọi được 3 hàm: xem trạng thái, tra mã, gửi phiếu.
- Kết quả từng đội **không lộ ra ngoài** cho tới khi BTC công bố (và phải đóng bình chọn trước).
- Bị bình chọn hộ → BTC **hủy phiếu** (bắt buộc ghi lý do), người thật bình chọn lại được.
- Tắt tự đăng ký tài khoản; chỉ tài khoản có trong `gala_admins` mới dùng được hàm quản trị.

Kiểm thử tự động: `npm run test:sql` (44 tình huống, chạy bằng PGlite, không cần Docker).

---

## Cách 1 — Chạy thử ngay, KHÔNG cần Docker

**Nhanh nhất (Windows):** cài Node.js bản LTS (nodejs.org), giải nén thư mục này, **bấm đúp `CHAY_THU.bat`**. File này tự tạo `.env`, tự cài thư viện lần đầu, mở 2 cửa sổ máy chủ rồi mở trình duyệt. Tài khoản BTC: `toannh3` / `Bidv@102`.

Hoặc chạy tay:

```bash
npm install
npm run thu      # cửa sổ 1: máy chủ thử (giả lập Supabase bằng PGlite, chạy đúng SQL thật)
npm run dev      # cửa sổ 2: web, mở http://127.0.0.1:5173
```
`.env` cho cách này:
```
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=khoa-thu-local
```
- BTC: http://127.0.0.1:5173/btc — `toannh3` / `Bidv@102`
- Màn chiếu: http://127.0.0.1:5173/man-chieu
- Mã cán bộ mẫu: `183417`, `100001` … `100019`
- Làm lại dữ liệu từ đầu: tắt `npm run thu`, xóa thư mục `.du-lieu-thu/`, chạy lại.
- Thử trên điện thoại cùng Wi-Fi: điền `VITE_PUBLIC_VOTE_URL=http://<IP-máy-tính>:5173` và đổi `VITE_SUPABASE_URL` sang `http://<IP-máy-tính>:54321`.

## Cách 2 — Supabase local (cần Docker Desktop + WSL2)

```bash
npm run db:start     # lần đầu tải image ~ vài phút; tự chạy migration + seed
npm run db:status    # lấy API URL + anon/publishable key → điền .env
npm run dev
```
Studio (xem bảng): http://127.0.0.1:54323. Làm lại dữ liệu: `npm run db:reset`.

## Cách 3 — Đưa lên Supabase thật

1. Tạo project trên Supabase. Trong Authentication: **tắt "Allow new users to sign up"**.
2. Đẩy cấu trúc dữ liệu: `npx supabase link --project-ref <ref>` rồi `npx supabase db push`.
   **Không chạy `seed.sql` trên bản thật** (có tài khoản mẫu).
3. Nhập danh sách đội trong Studio → bảng `teams` (tên, thứ tự, link video).
4. Tạo tài khoản BTC: `npm run admin`. Script hỏi URL + secret key, không lưu lại.
5. `.env`: URL + **publishable/anon key** (tuyệt đối không dùng secret key), `VITE_ADMIN_PATH` khó đoán, `VITE_PUBLIC_VOTE_URL` = tên miền thật.
6. `npm run build` → đưa thư mục `dist/` lên hosting tĩnh. **Bắt buộc** cấu hình mọi đường dẫn trả về `index.html` (SPA rewrite), nếu không `/btc`, `/man-chieu` sẽ báo 404.
7. Vào `/btc` → tab **Cán bộ** → nạp file Excel (2 cột: Mã cán bộ | Họ và tên).

## Kịch bản diễn tập (nên làm trước sự kiện)

1. Nạp danh sách thật → tra thử vài mã.
2. Mở màn chiếu trên máy chiếu thật, quét QR bằng 3–5 điện thoại khác hãng.
3. Mở bình chọn → bình chọn thử → thử mã sai 5 lần → thử 2 máy cùng 1 mã.
4. Đóng → Công bố → kiểm tra màn chiếu.
5. Tab Điều khiển → **Xóa toàn bộ phiếu** (gõ `XOA TOAN BO PHIEU`) → hệ thống sạch, sẵn sàng.

## Cấu trúc

```
supabase/migrations/…_gala_init.sql   bảng, quyền, toàn bộ luật bình chọn
supabase/seed.sql                      dữ liệu mẫu CHỈ cho local
src/styles/tokens.css                  biến nhận diện (màu, chữ, khoảng cách)
src/styles/app.css                     thành phần giao diện
src/pages/Vote.jsx | Admin.jsx | Screen.jsx
scripts/kiem-thu-sql.mjs               kiểm thử luật SQL
scripts/may-chu-thu.mjs                máy chủ thử không cần Docker
scripts/quan-ly-admin.mjs              tạo / đặt lại mật khẩu tài khoản BTC
public/logo-bidv*.svg                  logo BIDV (Wikimedia Commons – "Logo Bidv mới.svg")
public/hoa-bidv.svg, favicon.svg       hoa 5 cánh BIDV (tách từ logo) – icon tab
public/anh/                            ảnh minh họa CC0 + NGUON_ANH.md (thay bằng ảnh chính thức: chép đè cùng tên)
src/theme.js                           theme Mantine màu BIDV
```

## Đã biết / chưa làm
- Mã cán bộ không phải bí mật: ai biết mã người khác vẫn bình chọn hộ được. Đã giảm thiểu bằng hiện tên, BTC xem (kèm thiết bị/IP) & hủy phiếu. Muốn chặt hơn thì cần thêm yếu tố thứ 2 (VD 4 số cuối điện thoại).
- Bằng phiếu ở hạng 2 → web hiện "ĐỒNG HẠNG", BTC cần quy tắc phân xử.
- Sửa đội thi/video: làm trong Supabase Studio (chưa có màn hình trong BO).
