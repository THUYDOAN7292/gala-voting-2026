// Tạo tài khoản Ban tổ chức hoặc đặt lại mật khẩu — dùng cho Supabase THẬT.
// Chạy: npm run admin
// Script HỎI secret key mỗi lần chạy và KHÔNG lưu ở đâu cả.
// (Thay cho reset-admin.mjs cũ — file đó ghi cứng địa chỉ project và ID tài khoản.)
import { createInterface } from 'node:readline/promises';

const rl = createInterface({ input: process.stdin, output: process.stdout });
const ask = q => rl.question(q);

try {
  const url = (await ask('Supabase URL (VD https://xxxx.supabase.co): ')).trim().replace(/\/+$/, '');
  const key = (await ask('Secret / service_role key: ')).trim();
  const domain = process.env.VITE_ADMIN_LOGIN_DOMAIN || 'gala.local';
  const login = (await ask('Tên đăng nhập BTC (VD toannh3) hoặc email: ')).trim().toLowerCase();
  const email = login.includes('@') ? login : `${login}@${domain}`;
  const password = await ask('Mật khẩu mới (≥ 8 ký tự): ');
  if (password.length < 8) throw new Error('Mật khẩu quá ngắn.');

  const h = { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' };

  // Tìm user theo email
  let user = null;
  for (let page = 1; page < 50 && !user; page++) {
    const r = await fetch(`${url}/auth/v1/admin/users?page=${page}&per_page=200`, { headers: h });
    if (!r.ok) throw new Error('Không đọc được danh sách user: ' + (await r.text()));
    const { users = [] } = await r.json();
    user = users.find(u => u.email?.toLowerCase() === email);
    if (users.length < 200) break;
  }

  if (user) {
    const r = await fetch(`${url}/auth/v1/admin/users/${user.id}`, { method: 'PUT', headers: h, body: JSON.stringify({ password }) });
    if (!r.ok) throw new Error(await r.text());
    console.log('✔ Đã đặt lại mật khẩu cho', email);
  } else {
    const r = await fetch(`${url}/auth/v1/admin/users`, { method: 'POST', headers: h, body: JSON.stringify({ email, password, email_confirm: true }) });
    if (!r.ok) throw new Error(await r.text());
    user = await r.json();
    console.log('✔ Đã tạo tài khoản', email);
  }

  // Cấp quyền BTC (bỏ qua nếu đã có)
  const r = await fetch(`${url}/rest/v1/gala_admins`, {
    method: 'POST', headers: { ...h, Prefer: 'resolution=ignore-duplicates' },
    body: JSON.stringify({ user_id: user.id, note: 'Tạo bằng quan-ly-admin.mjs' })
  });
  if (!r.ok) throw new Error('Không cấp được quyền BTC: ' + (await r.text()));
  console.log('✔ Tài khoản có quyền Ban tổ chức.');
} catch (e) {
  console.log('LỖI:', e.message);
  process.exitCode = 1;
} finally {
  rl.close();
}
