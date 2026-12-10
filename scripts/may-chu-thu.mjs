// MÁY CHỦ THỬ — giả lập Supabase để chạy web ở local KHI CHƯA CÓ DOCKER.
// Dùng PGlite (Postgres trong Node) + ĐÚNG file migration/seed thật, nên mọi luật
// (giờ mở, 1 phiếu/người, chống dò mã, quyền BTC) chạy y như Supabase.
// Chỉ hỗ trợ đúng các API mà web này dùng. KHÔNG dùng cho sự kiện thật.
//
// Chạy: npm run thu   (rồi mở thêm cửa sổ khác: npm run dev)
// Dữ liệu lưu ở thư mục .du-lieu-thu/ — xóa thư mục này để làm lại từ đầu.
import { PGlite } from '@electric-sql/pglite';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const PORT = 54321;
const DATA = new URL('../.du-lieu-thu/', import.meta.url);
const fresh = !existsSync(DATA);
const db = new PGlite(DATA.pathname.replace(/^\/([A-Za-z]:)/, '$1'));

if (fresh) {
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
  console.log('Đã tạo dữ liệu mẫu mới.');
}

const ALLOWED_RPC = new Set((await db.query(
  `select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')`)).rows.map(r => r.proname));

const sessions = new Map(); // token -> user
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');

function issue(user) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = b64({ alg: 'none', typ: 'JWT' }) + '.' + b64({ sub: user.id, email: user.email, role: 'authenticated', exp }) + '.' + randomUUID();
  sessions.set(token, user);
  return { access_token: token, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: token, user };
}

async function asRole(req, fn) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const user = sessions.get(token);
  const headers = JSON.stringify({ 'x-forwarded-for': req.socket.remoteAddress, 'user-agent': req.headers['user-agent'] || '' });
  return db.transaction(async tx => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true), set_config('request.headers', $2, true)`, [user?.id || '', headers]);
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
    return fn(tx);
  });
}

const body = req => new Promise(r => { let s = ''; req.on('data', c => s += c); req.on('end', () => { try { r(s ? JSON.parse(s) : {}); } catch { r({}); } }); });

createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(obj === undefined ? '' : JSON.stringify(obj)); };
  const url = new URL(req.url, 'http://x');

  try {
    // --- Gọi hàm RPC ---
    const m = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/);
    if (m && req.method === 'POST') {
      if (!ALLOWED_RPC.has(m[1])) return send(404, { message: 'Không có hàm ' + m[1] });
      const args = await body(req);
      const keys = Object.keys(args).filter(k => /^p_[a-z0-9_]+$/.test(k));
      const sql = `select public.${m[1]}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')}) as r`;
      const vals = keys.map(k => args[k] !== null && typeof args[k] === 'object' ? JSON.stringify(args[k]) : args[k]);
      const out = await asRole(req, tx => tx.query(sql, vals));
      return send(200, out.rows[0].r);
    }
    // --- Danh sách đội ---
    if (url.pathname === '/rest/v1/teams' && req.method === 'GET') {
      const out = await asRole(req, tx => tx.query(
        'select id, team_name, video_title, video_url, thumbnail_url, display_order from public.teams order by display_order'));
      return send(200, out.rows);
    }
    // --- Đăng nhập ---
    if (url.pathname === '/auth/v1/token' && req.method === 'POST') {
      const b = await body(req);
      if (url.searchParams.get('grant_type') === 'refresh_token') {
        const u = sessions.get(b.refresh_token);
        return u ? send(200, issue(u)) : send(400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token' });
      }
      const r = await db.query(`select id, email from auth.users where lower(email) = lower($1) and encrypted_password = md5($2)`, [b.email || '', b.password || '']);
      if (!r.rows[0]) return send(400, { error: 'invalid_grant', error_description: 'Invalid login credentials', msg: 'Invalid login credentials', code: 'invalid_credentials' });
      return send(200, issue({ ...r.rows[0], aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {} }));
    }
    if (url.pathname === '/auth/v1/user') {
      const u = sessions.get((req.headers.authorization || '').replace(/^Bearer\s+/i, ''));
      return u ? send(200, u) : send(401, { msg: 'invalid token' });
    }
    if (url.pathname === '/auth/v1/logout') {
      sessions.delete((req.headers.authorization || '').replace(/^Bearer\s+/i, ''));
      return send(204);
    }
    send(404, { message: 'Máy chủ thử không hỗ trợ ' + req.method + ' ' + url.pathname });
  } catch (e) {
    send(400, { message: e.message, code: e.code });
  }
}).listen(PORT, '0.0.0.0', () => {
  console.log(`Máy chủ thử đang chạy: http://127.0.0.1:${PORT}`);
  console.log('Tài khoản BTC: toannh3 / Bidv@102');
});
