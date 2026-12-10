import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Badge, Box, Group, Stack, Text, Title } from '@mantine/core';
import { Maximize } from 'lucide-react';
import { voteUrl } from '../lib/supabase.js';
import { useStatus, fmtClock } from '../lib/useStatus.js';
import { ResultBars } from '../components/ui.jsx';

/**
 * Màn chiếu sân khấu (link riêng, không cần đăng nhập).
 * Chờ mở (QR) → Đang mở (QR + đếm ngược) → Đã đóng → Kết quả (chỉ khi BTC bấm Công bố).
 */
export default function Screen() {
  const { status, isOpen, remainingMs } = useStatus(2000);
  const [qr, setQr] = useState('');
  const url = voteUrl();
  const shortUrl = url.replace(/^https?:\/\//, '').replace(/\/$/, '');

  useEffect(() => {
    QRCode.toDataURL(url, { width: 640, margin: 1, color: { dark: '#00302F', light: '#FFFFFF' }, errorCorrectionLevel: 'M' }).then(setQr);
  }, [url]);

  const published = status?.results_published && Array.isArray(status?.results);
  const ended = !isOpen && !!status?.end_at;
  const urgent = isOpen && remainingMs <= 60000;

  const QR = qr && (
    <div className="qr-card">
      <img src={qr} alt="Mã QR trang bình chọn" />
      <Text fw={700} c="bidv.7" fz="clamp(12px, 1.2vw, 20px)" mt={8}>{shortUrl}</Text>
    </div>
  );

  return (
    <div className="screen" style={{ backgroundImage: 'linear-gradient(115deg, rgba(0,48,47,.97) 0%, rgba(0,63,61,.9) 45%, rgba(0,82,79,.72) 100%), url(/anh/ha-noi-dem.jpg)' }}>
      <Group justify="space-between" align="flex-start" className="screen-head">
        <img src="/logo-bidv-trang.svg" alt="BIDV" />
        <div style={{ textAlign: 'right' }}>
          <Text c="gold.5" fw={700} fz="clamp(14px, 1.6vw, 26px)" lts={3}>GALA 2026</Text>
          <Text c="white" fz="clamp(12px, 1.2vw, 20px)" opacity={0.85}>Dấu ấn tự hào · Vươn tầm cao mới</Text>
        </div>
      </Group>

      <div className="screen-body">
        {published ? (
          <Box w="min(1400px, 92vw)">
            <Title c="white" fz="clamp(32px, 4.2vw, 72px)" mb="4vh">Kết quả bình chọn</Title>
            <ResultBars results={status.results} dark size="xl" />
            <Text c="white" fz="clamp(16px, 1.6vw, 28px)" mt="4vh">Tổng số người bình chọn: <b className="num" style={{ color: 'var(--mantine-color-gold-5)' }}>{status.voter_count}</b></Text>
          </Box>
        ) : isOpen ? (
          <Group justify="center" gap="6vw" wrap="nowrap" w="100%">
            <Stack gap={0}>
              <Badge size="xl" color="gold.5" c="bidv.9" variant="filled" leftSection={<span className="live-dot dark" />}>Đang mở bình chọn</Badge>
              <Title c="white" fz="clamp(32px, 4.4vw, 76px)" mt="3vh">Quét mã để bình chọn</Title>
              <Text c="bidv.1" fz="clamp(18px, 2vw, 34px)">Nhập mã cán bộ · Chọn 2 đội thi yêu thích</Text>
              <div className={'big-clock num' + (urgent ? ' urgent' : '')}>{fmtClock(remainingMs)}</div>
              <Text c="white" fz="clamp(16px, 1.8vw, 30px)">Đã có <b className="num" style={{ color: 'var(--mantine-color-gold-5)', fontSize: '1.5em' }}>{status?.voter_count ?? 0}</b> người bình chọn</Text>
            </Stack>
            {QR}
          </Group>
        ) : ended ? (
          <Stack align="center" gap="2vh">
            <Badge size="xl" color="gray" variant="white">Đã đóng bình chọn</Badge>
            <Title c="white" fz="clamp(36px, 5vw, 88px)" ta="center">Bình chọn đã kết thúc</Title>
            <Text c="bidv.1" fz="clamp(18px, 2vw, 34px)" ta="center">Cảm ơn quý vị đã tham gia. Kết quả sẽ được công bố ngay sau đây.</Text>
            <Text c="white" fz="clamp(16px, 1.8vw, 30px)">Tổng số người bình chọn: <b className="num" style={{ color: 'var(--mantine-color-gold-5)', fontSize: '1.5em' }}>{status?.voter_count ?? 0}</b></Text>
          </Stack>
        ) : (
          <Group justify="center" gap="6vw" wrap="nowrap" w="100%">
            <Stack gap="2vh">
              <Title c="white" fz="clamp(36px, 5vw, 88px)" lh={1.1}>Bình chọn tiết mục<br />yêu thích nhất</Title>
              <Text c="bidv.1" fz="clamp(18px, 2vw, 34px)">Cổng bình chọn sẽ mở trong ít phút nữa.<br />Hãy chuẩn bị mã cán bộ của bạn.</Text>
            </Stack>
            {QR}
          </Group>
        )}
      </div>

      <button className="fs-btn" onClick={() => document.documentElement.requestFullscreen?.()} title="Toàn màn hình"><Maximize size={16} /></button>
    </div>
  );
}
