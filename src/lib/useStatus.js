import { useEffect, useRef, useState } from 'react';
import { rpc } from './supabase.js';

/**
 * Trạng thái bình chọn lấy từ máy chủ, tự làm mới định kỳ.
 * Đồng hồ đếm ngược dùng GIỜ MÁY CHỦ (bù lệch giờ điện thoại),
 * nên điện thoại chỉnh sai giờ cũng không ảnh hưởng.
 */
export function useStatus(intervalMs = 4000) {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  const offset = useRef(0);

  const refresh = async () => {
    try {
      const t0 = Date.now();
      const s = await rpc('public_status');
      const t1 = Date.now();
      offset.current = new Date(s.server_now).getTime() - (t0 + t1) / 2;
      setStatus(s);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    refresh();
    const a = setInterval(refresh, intervalMs);
    const b = setInterval(() => setNow(Date.now()), 250);
    const onVis = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(a); clearInterval(b); document.removeEventListener('visibilitychange', onVis); };
  }, [intervalMs]);

  const serverNow = now + offset.current;
  const end = status?.end_at ? new Date(status.end_at).getTime() : null;
  const remainingMs = end ? Math.max(0, end - serverNow) : 0;
  // Máy chủ là nguồn sự thật; chỉ tắt sớm ở giao diện khi đồng hồ đã về 0
  const isOpen = !!status?.is_open && remainingMs > 0;

  return { status, error, isOpen, remainingMs, refresh };
}

export function fmtClock(ms) {
  const s = Math.ceil(ms / 1000);
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

export function fmtTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function fmtDateTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: '2-digit' });
}
