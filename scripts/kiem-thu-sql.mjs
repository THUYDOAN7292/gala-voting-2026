// Kiểm thử toàn bộ luật SQL bằng PGlite (Postgres chạy trong Node, không cần Docker).
// Chạy: npm run test:sql
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

const db = new PGlite();
const ADMIN = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';
const DEV_A = 'device-aaaaaaaaaaaaaaaa';
const DEV_B = 'device-bbbbbbbbbbbbbbbb';
const DEV_C = 'device-cccccccccccccccc';
let pass = 0, fail = 0;

function ok(cond, name, extra = '') {
  if (cond) { pass++; console.log('  ✔', name); }
  else { fail++; console.log('  ✘', name, extra); }
}

// --- Giả lập phần nền của Supabase ---
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth; create schema extensions;
  create table auth.users (instance_id uuid, id uuid primary key, aud text, role text, email text,
    encrypted_password text, email_confirmed_at timestamptz, created_at timestamptz, updated_at timestamptz,
    raw_app_meta_data jsonb, raw_user_meta_data jsonb, confirmation_token text, recovery_token text,
    email_change_token_new text, email_change text);
  create table auth.identities (id uuid, user_id uuid, provider_id text, identity_data jsonb, provider text,
    last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create function extensions.gen_salt(text) returns text language sql as $$ select 'salt' $$;
  create function extensions.crypt(text, text) returns text language sql as $$ select md5($1) $$;
  grant usage on schema public, auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`);

await db.exec(readFileSync(new URL('../supabase/migrations/20261210000000_gala_init.sql', import.meta.url), 'utf8'));
await db.exec(readFileSync(new URL('../supabase/seed.sql', import.meta.url), 'utf8'));
await db.exec(`insert into auth.users (id, email) values ('${OTHER}', 'khach@gala.local')`);
console.log('✔ Migration + seed chạy thành công\n');

// Gọi hàm dưới vai trò anon / admin / người đăng nhập không phải admin
async function as(role, sub, sql, params = []) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${sub || ''}', false);
                 select set_config('request.headers', '{"x-forwarded-for":"10.0.0.1","user-agent":"test"}', false);
                 set role ${role};`);
  try { const r = await db.query(sql, params); return r.rows[0] ? Object.values(r.rows[0])[0] : null; }
  finally { await db.exec('reset role'); }
}
const anon = (sql, p) => as('anon', '', sql, p);
const admin = (sql, p) => as('authenticated', ADMIN, sql, p);
const other = (sql, p) => as('authenticated', OTHER, sql, p);
async function rejects(fn) { try { await fn(); return false; } catch { return true; } }

const teams = (await db.query('select id from public.teams order by display_order')).rows.map(r => r.id);
const lookup = (code, dev) => anon('select public.lookup_staff($1, $2)', [code, dev]);
const vote = (code, t1, t2, dev) => anon('select public.cast_vote($1, $2, $3, $4)', [code, t1, t2, dev]);

console.log('1. Quyền truy cập');
ok(await rejects(() => anon('select count(*) from public.staff')), 'Khán giả KHÔNG đọc được danh sách cán bộ');
ok(await rejects(() => anon('select count(*) from public.ballots')), 'Khán giả KHÔNG đọc được bảng phiếu');
ok(await rejects(() => anon("update public.voting_settings set voting_open = true")), 'Khán giả KHÔNG tự mở bình chọn được');
ok(await rejects(() => anon('select public.admin_open_voting()')), 'Khán giả KHÔNG gọi được hàm quản trị');
ok(await rejects(() => other('select public.admin_open_voting()')), 'Tài khoản đăng nhập nhưng không phải BTC → bị từ chối');
ok((await anon('select count(*)::int from public.teams')) === 7, 'Khán giả xem được 7 đội');

console.log('\n2. Chưa mở bình chọn');
ok((await lookup('183417', DEV_A)).code === 'CLOSED', 'Nhập mã khi chưa mở → CLOSED');
ok((await vote('183417', teams[0], teams[1], DEV_A)).code === 'CLOSED', 'Gửi phiếu khi chưa mở → CLOSED');

console.log('\n3. BTC mở bình chọn');
const opened = await admin('select public.admin_open_voting()');
ok(opened.is_open === true, 'Mở thành công');
const mins = (new Date(opened.end_at) - new Date(opened.start_at)) / 60000;
ok(Math.abs(mins - 15) < 0.01, 'Thời lượng đúng 15 phút', mins);

console.log('\n4. Nhập mã cán bộ');
const l1 = await lookup(' 183 417 ', DEV_A);
ok(l1.ok && l1.full_name === 'Nguyễn Văn Thử', 'Mã đúng (có dấu cách) → hiện đúng họ tên', JSON.stringify(l1));
ok(l1.already_voted === false, 'Chưa bình chọn');
ok((await lookup('999999', DEV_A)).code === 'NOT_FOUND', 'Mã sai → NOT_FOUND');
ok((await lookup('183417', 'ngan')).code === 'BAD_DEVICE', 'Mã thiết bị giả mạo → BAD_DEVICE');

console.log('\n5. Gửi phiếu');
ok((await vote('183417', teams[0], teams[0], DEV_A)).code === 'BAD_TEAMS', 'Chọn trùng 1 đội 2 lần → BAD_TEAMS');
ok((await vote('183417', teams[0], '00000000-0000-4000-8000-000000000000', DEV_A)).code === 'BAD_TEAMS', 'Đội không tồn tại → BAD_TEAMS');
const v1 = await vote('183417', teams[0], teams[1], DEV_A);
ok(v1.ok, 'Phiếu hợp lệ được ghi nhận', JSON.stringify(v1));
ok((await vote('183417', teams[2], teams[3], DEV_B)).code === 'ALREADY_VOTED', 'Cùng mã, máy khác → ALREADY_VOTED');
ok((await lookup('183417', DEV_B)).already_voted === true, 'Nhập lại mã đã bình chọn → báo đã bình chọn');
ok((await vote('100001', teams[2], teams[3], DEV_A)).ok, 'Cùng máy, mã khác → vẫn được (1 máy dùng nhiều mã)');

console.log('\n6. Kết quả không lộ trước khi công bố');
let s = await anon('select public.public_status()');
ok(s.results === null && s.voter_count === 2, 'Màn chiếu chỉ thấy số người (2), không thấy số phiếu từng đội');
ok(await rejects(() => admin('select public.admin_set_published(true)')), 'Không cho công bố khi còn đang mở');
const d = await admin('select public.admin_dashboard()');
const votesOf = id => d.results.find(r => r.team_id === id).votes;
ok(votesOf(teams[0]) === 1 && votesOf(teams[2]) === 1 && votesOf(teams[4]) === 0, 'BTC thấy kết quả trực tiếp đúng');

console.log('\n7. Chống dò mã');
for (let i = 0; i < 5; i++) await lookup('X0000' + i, DEV_C);
const rl = await lookup('100002', DEV_C);
ok(rl.code === 'RATE_LIMIT' && rl.retry_after > 0, 'Sai 5 lần → khóa thiết bị (kể cả mã đúng)', JSON.stringify(rl));
ok((await vote('100002', teams[0], teams[1], DEV_C)).code === 'RATE_LIMIT', 'Thiết bị bị khóa không gửi phiếu được');
ok((await lookup('100002', 'device-dddddddddddddddd')).ok, 'Thiết bị khác không bị ảnh hưởng');
await db.exec("update private.code_attempts set created_at = now() - interval '6 minutes' where device_id = '" + DEV_C + "'");
ok((await lookup('100002', DEV_C)).ok, 'Sau 5 phút → tự mở khóa');

console.log('\n8. Hủy phiếu (bị bình chọn hộ)');
const list = await admin("select public.admin_ballots('183417', 10)");
ok(list.length === 1 && list[0].full_name === 'Nguyễn Văn Thử', 'Tra cứu phiếu theo mã');
ok(await rejects(() => admin('select public.admin_void_ballot($1, $2)', [list[0].id, ' '])), 'Hủy phiếu bắt buộc có lý do');
await admin('select public.admin_void_ballot($1, $2)', [list[0].id, 'Bị bình chọn hộ']);
ok((await lookup('183417', DEV_B)).already_voted === false, 'Sau khi hủy, người thật được bình chọn lại');
ok((await vote('183417', teams[5], teams[6], 'device-eeeeeeeeeeeeeeee')).ok, 'Người thật gửi phiếu mới thành công');
ok((await anon('select public.public_status()')).voter_count === 2, 'Phiếu đã hủy không được tính');

console.log('\n9. Hết giờ (máy chủ tự đóng, không cần trình duyệt)');
await db.exec("update public.voting_settings set start_at = now() - interval '16 minutes', end_at = now() - interval '1 second'");
s = await anon('select public.public_status()');
ok(s.is_open === false, 'Quá 15 phút → máy chủ coi là đã đóng (dù cờ voting_open vẫn true)');
ok((await vote('100003', teams[0], teams[1], 'device-ffffffffffffffff')).code === 'CLOSED', 'Gửi phiếu sau giờ → CLOSED');

console.log('\n10. Công bố kết quả');
await admin('select public.admin_close_voting()');
await admin('select public.admin_set_published(true)');
s = await anon('select public.public_status()');
ok(Array.isArray(s.results) && s.results.length === 7, 'Sau khi công bố, màn chiếu có kết quả 7 đội');
ok(s.results.reduce((a, r) => a + r.votes, 0) === 4, 'Tổng lượt chọn = 2 người × 2 = 4');
const reopened = await admin('select public.admin_open_voting()');
ok(reopened.results_published === false && reopened.results === null, 'Mở lại → tự ẩn kết quả');
await admin('select public.admin_close_voting()');

console.log('\n11. Nạp danh sách cán bộ');
let imp = await admin('select public.admin_import_staff($1::jsonb, false)', [JSON.stringify([
  { code: '200001', name: 'Người Mới' }, { code: '100002', name: 'Lê Hoàng Nam (sửa)' },
  { code: 'sai mã!!', name: 'x' }, { code: '200002', name: '' }, { code: '200001', name: 'Người Mới 2' }])]);
ok(imp.valid_rows === 2 && imp.inserted === 1 && imp.updated === 1, 'Thêm 1, sửa tên 1, bỏ dòng lỗi, mã trùng lấy dòng cuối', JSON.stringify(imp));
imp = await admin('select public.admin_import_staff($1::jsonb, true)', [JSON.stringify([{ code: '200001', name: 'Người Mới' }])]);
ok(imp.kept_because_voted === 2, 'Chế độ thay thế: giữ lại 2 người đã bình chọn', JSON.stringify(imp));
ok(imp.staff_count === 3, 'Còn 3 cán bộ (1 trong file + 2 đã bình chọn)', JSON.stringify(imp));
ok(await rejects(() => anon('select public.admin_import_staff($1::jsonb, false)', ['[]'])), 'Khán giả không nạp được danh sách');

console.log('\n12. Xóa phiếu sau diễn tập');
ok(await rejects(() => admin("select public.admin_reset_ballots('xoa')")), 'Sai câu xác nhận → từ chối');
const rs = await admin("select public.admin_reset_ballots('XOA TOAN BO PHIEU')");
ok(rs.deleted === 3, 'Xóa hết 3 dòng phiếu (kể cả phiếu đã hủy)', JSON.stringify(rs));
s = await anon('select public.public_status()');
ok(s.voter_count === 0 && s.is_open === false && s.end_at === null, 'Về trạng thái ban đầu');

console.log(`\nKẾT QUẢ: ${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
