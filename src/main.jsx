
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { Trophy, ShieldCheck, Vote, LogOut, RefreshCw } from 'lucide-react';
import './style.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;

const fallbackTeams = [
  'AS',
  'Cimback/Utilities/Martech',
  'ERP Directlink/FX',
  'HST/eKYC/CNR',
  'Liquidity/Card',
  'Loan',
  'Payment'
];

const VOTING_DURATION = 15 * 60 * 1000;

function App() {
  const [teams, setTeams] = useState([]);
  const [settings, setSettings] = useState(null);
  const [code, setCode] = useState('');
  const [selected, setSelected] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState('vote');
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [counts, setCounts] = useState([]);
  const [adminError, setAdminError] = useState('');
  const [now, setNow] = useState(Date.now());

  const configured = !!supabase;

  const refresh = async () => {
    if (!supabase) return;

    const [{ data: t, error: te }, { data: s, error: se }] =
      await Promise.all([
        supabase.from('teams')
          .select('id,team_name,video_title,video_url,thumbnail_url,display_order,is_active')
          .eq('is_active', true)
          .order('display_order'),
        supabase.from('voting_settings')
          .select('voting_open,start_at,end_at')
          .eq('id', 1)
          .maybeSingle()
      ]);

    if (!te) setTeams(t || []);
    if (!se) setSettings(s || null);
  };

  useEffect(() => {
    refresh();

    if (supabase) {
      supabase.auth.getSession().then(({ data }) => {
        setSession(data.session);
      });

      const {
        data: { subscription }
      } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));

      return () => subscription.unsubscribe();
    }
  }, []);

  // Cập nhật đồng hồ mỗi giây
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const endTime = settings?.end_at
    ? new Date(settings.end_at).getTime()
    : null;

  const startTime = settings?.start_at
    ? new Date(settings.start_at).getTime()
    : null;

  const isOpen =
    !!settings?.voting_open &&
    (!startTime || now >= startTime) &&
    (!endTime || now < endTime);

  const remaining = endTime
    ? Math.max(0, endTime - now)
    : 0;

  const minutes = String(Math.floor(remaining / 60000)).padStart(2, '0');
  const seconds = String(Math.floor((remaining % 60000) / 1000)).padStart(2, '0');

  // Tự đóng khi hết giờ
  useEffect(() => {
    if (!supabase || !settings?.voting_open || !settings?.end_at) return;

    const expectedEnd = settings.end_at;
    const delay = new Date(expectedEnd).getTime() - Date.now();

    const autoClose = async () => {
      if (Date.now() < new Date(expectedEnd).getTime()) return;

      const { error } = await supabase
        .from('voting_settings')
        .update({
          voting_open: false,
          updated_at: new Date().toISOString()
        })
        .eq('id', 1)
        .eq('voting_open', true)
        .eq('end_at', expectedEnd);

      if (!error) await refresh();
    };

    if (delay <= 0) {
      autoClose();
      return;
    }

    const timer = setTimeout(autoClose, delay);
    return () => clearTimeout(timer);
  }, [settings?.voting_open, settings?.end_at]);

  // Tự kiểm tra trạng thái từ Supabase
  useEffect(() => {
    const timer = setInterval(refresh, 5000);
    return () => clearInterval(timer);
  }, []);

  // Chọn hoặc bỏ chọn đội
  const toggleTeam = (teamId) => {
    setMessage('');

    setSelected(current => {
      if (current.includes(teamId)) {
        return current.filter(id => id !== teamId);
      }

      if (current.length >= 2) {
        setMessage('Bạn chỉ được chọn tối đa 2 đội.');
        return current;
      }

      return [...current, teamId];
    });
  };

  // Gửi bình chọn cho 2 đội
  const submitVote = async (e) => {
    e.preventDefault();
    setMessage('');

    if (!code.trim()) {
      return setMessage('Vui lòng nhập mã bình chọn.');
    }

    if (selected.length !== 2) {
      return setMessage('Vui lòng chọn đúng 2 đội thi.');
    }

    if (!isOpen) {
      return setMessage('Bình chọn đã đóng hoặc chưa được mở.');
    }

    setBusy(true);

    try {
      const { data, error } = await supabase.rpc('cast_vote', {
        p_code: code.trim(),
        p_team_id_1: selected[0],
        p_team_id_2: selected[1]
      });

      if (error) throw error;

      setMessage(
        data?.message ||
        (data?.success ? 'Bình chọn thành công!' : 'Không thể ghi nhận bình chọn.')
      );

      if (data?.success) {
        setCode('');
        setSelected([]);
      }
    } catch (err) {
      setMessage(err.message || 'Có lỗi xảy ra.');
    } finally {
      setBusy(false);
    }
  };

  const signIn = async (e) => {
    e.preventDefault();
    setAdminError('');

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) setAdminError(error.message);
  };

  const loadResults = async () => {
    if (!supabase || !session) return;

    const { data: admin } = await supabase
      .from('gala_admins')
      .select('user_id')
      .eq('user_id', session.user.id)
      .maybeSingle();

    if (!admin) {
      setAdminError('Tài khoản chưa được cấp quyền quản trị.');
      return;
    }

    const { data, error } = await supabase
      .from('votes')
      .select('team_id');

    if (error) {
      setAdminError('Không tải được kết quả: ' + error.message);
      return;
    }

    const map = {};
    (data || []).forEach(v => {
      map[v.team_id] = (map[v.team_id] || 0) + 1;
    });

    setCounts(
      teams.map(t => ({
        ...t,
        count: map[t.id] || 0
      }))
    );
  };

  useEffect(() => {
    if (mode === 'admin' && session && teams.length) loadResults();
  }, [mode, session, teams.length]);

  const total = counts.reduce((a, b) => a + b.count, 0);

  // Mở mới hoặc mở lại: thiết lập thời hạn 15 phút
  const updateSetting = async (open) => {
    setAdminError('');

    const current = new Date();
    const payload = open
      ? {
          voting_open: true,
          start_at: current.toISOString(),
          end_at: new Date(current.getTime() + VOTING_DURATION).toISOString(),
          updated_at: current.toISOString()
        }
      : {
          voting_open: false,
          updated_at: current.toISOString()
        };

    const { error } = await supabase
      .from('voting_settings')
      .update(payload)
      .eq('id', 1);

    if (error) {
      setAdminError(error.message);
    } else {
      setAdminError(
        open
          ? 'Đã mở bình chọn trong 15 phút.'
          : 'Đã đóng bình chọn.'
      );
      await refresh();
    }
  };

  if (!configured) {
    return (
      <main className="setup">
        <section className="panel">
          <Trophy size={38} />
          <h1>Gala 2026</h1>
          <p>Website đang chờ cấu hình kết nối Supabase.</p>
          <p>
            Hãy khai báo <b>VITE_SUPABASE_URL</b> và
            <b> VITE_SUPABASE_ANON_KEY</b> trong file môi trường.
          </p>
        </section>
      </main>
    );
  }

  return (
    <div className="app">
      <header>
        <div className="brand">
          <div className="brandicon"><Trophy /></div>
          <div>
            <div className="eyebrow">GALA 2026 · NINH BÌNH</div>
            <h1>Dấu ấn tự hào, Vươn tầm cao mới</h1>
          </div>
        </div>

        <nav>
          <button
            className={mode === 'vote' ? 'active' : ''}
            onClick={() => setMode('vote')}
          >
            <Vote size={17} /> Bình chọn
          </button>
          <button
            className={mode === 'admin' ? 'active' : ''}
            onClick={() => setMode('admin')}
          >
            <ShieldCheck size={17} /> Quản trị
          </button>
        </nav>
      </header>

      <main>
        {mode === 'vote' ? (
          <>
            <section className="hero">
              <span className="pill">
                <span className={'dot ' + (isOpen ? 'live' : '')}></span>
                {isOpen ? 'ĐANG MỞ BÌNH CHỌN' : 'ĐÃ ĐÓNG / CHƯA MỞ BÌNH CHỌN'}
              </span>

              <h2>Mỗi lá phiếu – Một dấu ấn</h2>
              <p>Nhập mã bình chọn cá nhân và lựa chọn 2 đội thi bạn yêu thích.</p>

              {isOpen && (
                <p className="hint">
                  Thời gian còn lại: <b>{minutes}:{seconds}</b>
                </p>
              )}
            </section>

            <form className="voteform" onSubmit={submitVote}>
              <label>Mã bình chọn</label>
              <input
                value={code}
                onChange={e => setCode(e.target.value)}
                placeholder="Nhập mã được Ban tổ chức cấp"
                autoComplete="off"
              />

              <label>Chọn 2 đội thi ({selected.length}/2)</label>

              <div className="teams">
                {(teams.length
                  ? teams
                  : fallbackTeams.map((team_name, i) => ({
                      id: String(i),
                      team_name
                    }))
                ).map((t, i) => (
                  <button
                    type="button"
                    key={t.id}
                    className={'team ' + (selected.includes(t.id) ? 'chosen' : '')}
                    onClick={() => toggleTeam(t.id)}
                  >
                    <span className="teamno">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span>{t.team_name}</span>
                    <span className="radio">
                      {selected.includes(t.id) ? '✓' : ''}
                    </span>
                  </button>
                ))}
              </div>

              <button
                className="submit"
                disabled={busy || !isOpen || !teams.length}
              >
                {busy ? 'Đang ghi nhận…' : 'GỬI BÌNH CHỌN'}
              </button>

              {!isOpen && (
                <p className="hint">
                  Ban tổ chức chưa mở hoặc đã kết thúc thời gian bình chọn.
                </p>
              )}

              {message && <p className="notice">{message}</p>}
            </form>
          </>
        ) : (
          <section className="admin panel">
            <div className="adminhead">
              <div>
                <div className="eyebrow">BAN TỔ CHỨC</div>
                <h2>Bảng điều khiển</h2>
              </div>

              {session && (
                <button
                  className="outline"
                  onClick={() => supabase.auth.signOut()}
                >
                  <LogOut size={16} /> Đăng xuất
                </button>
              )}
            </div>

            {!session ? (
              <form onSubmit={signIn} className="login">
                <label>Email quản trị</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />

                <label>Mật khẩu</label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                />

                <button className="submit">ĐĂNG NHẬP</button>
              </form>
            ) : (
              <>
                <div className="controls">
                  <button
                    className="submit"
                    onClick={() => updateSetting(true)}
                  >
                    MỞ BÌNH CHỌN
                  </button>

                  <button
                    className="outline"
                    onClick={() => updateSetting(false)}
                  >
                    ĐÓNG BÌNH CHỌN
                  </button>

                  <button className="outline" onClick={loadResults}>
                    <RefreshCw size={16} /> Làm mới
                  </button>
                </div>

                <p className="total">
                  Trạng thái:{' '}
                  <b>{isOpen ? 'ĐANG MỞ' : 'ĐÃ ĐÓNG'}</b>
                </p>

                {isOpen && (
                  <p className="total">
                    Thời gian còn lại: <b>{minutes}:{seconds}</b>
                  </p>
                )}

                <p className="total">
                  Tổng số lượt chọn đội: <b>{total}</b>
                </p>

                <div className="results">
                  {counts.map(t => (
                    <div className="result" key={t.id}>
                      <div className="resultline">
                        <b>{t.team_name}</b>
                        <b>{t.count}</b>
                      </div>
                      <div className="bar">
                        <span
                          style={{
                            width: (total ? t.count / total * 100 : 0) + '%'
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {adminError && <p className="notice">{adminError}</p>}
          </section>
        )}
      </main>

      <footer>
        GALA 2026 <span>•</span> Hệ thống bình chọn điện tử
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
