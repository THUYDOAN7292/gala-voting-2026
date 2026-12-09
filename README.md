# Gala 2026 – Website bình chọn

Frontend React + Vite + Supabase. Đây là bộ mã nguồn khởi tạo để triển khai và kiểm thử; chưa phải website production.

## 1. Cấu hình môi trường

Tạo file `.env` từ `.env.example` và điền:

- `VITE_SUPABASE_URL`: Project URL (không thêm `/rest/v1`)
- `VITE_SUPABASE_ANON_KEY`: publishable key của Supabase (được phép dùng ở frontend; tuyệt đối không dùng service_role/secret key)

## 2. Chạy thử

```bash
npm install
npm run dev
```

## 3. Build

```bash
npm run build
```

## 4. Cấu trúc dữ liệu đang sử dụng

- `teams`: id, team_name, video_title, video_url, thumbnail_url, display_order, is_active
- `voting_settings`: id, voting_open, start_at, end_at, updated_at
- `gala_admins`: user_id
- `votes`: team_id
- RPC: `cast_vote(p_code, p_team_id)` trả JSON `{success, message}`

## 5. SQL bổ sung cho trang quản trị kết quả

Chạy trong Supabase SQL Editor bằng tài khoản owner. Chính sách này cho phép người dùng đã đăng nhập và có trong `gala_admins` xem phiếu; không cấp quyền đọc bảng votes cho anon.

```sql
grant select on public.votes to authenticated;
create policy "gala_admin_select_votes"
on public.votes
for select
to authenticated
using (public.is_gala_admin());
```

Đảm bảo đã có policy SELECT trên `gala_admins` cho chính user đăng nhập và policy UPDATE trên `voting_settings` dùng `public.is_gala_admin()`.

## Lưu ý trước khi dùng thật

- Chưa có URL video; trường video để trống cho tới khi Ban tổ chức cung cấp.
- Trang quản trị hiện có đăng nhập Supabase Auth, xem tổng phiếu theo đội và mở/đóng bình chọn. Cần kiểm thử quyền RLS thực tế.
- Nên bổ sung rate limiting / chống dò mã, kiểm thử tải, sao lưu và rà soát bảo mật trước sự kiện.
- Không đưa file CSV 100 mã bình chọn hoặc secret/service_role key lên GitHub.
- Với sự kiện của tổ chức, cần được đơn vị phê duyệt nền tảng hosting và điều khoản sử dụng trước khi public.
