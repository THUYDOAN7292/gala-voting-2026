import React from 'react';
import { Badge, Box, Container, Group, Progress, Text } from '@mantine/core';

export function BrandHeader({ subtitle, right, size = 'md' }) {
  return (
    <Box component="header" className="brand-header">
      <Container size={size} h="100%">
        <Group h="100%" justify="space-between" wrap="nowrap">
          <Group gap="md" wrap="nowrap">
            <img className="brand-logo" src="/logo-bidv.svg" alt="BIDV" />
            <Box className="brand-sep" />
            <div>
              <Text fw={700} size="sm" c="bidv.7" lh={1.2} lts={0.5}>GALA 2026</Text>
              {subtitle && <Text size="xs" c="dimmed" lh={1.3} visibleFrom="xs">{subtitle}</Text>}
            </div>
          </Group>
          {right}
        </Group>
      </Container>
    </Box>
  );
}

export function StatusBadge({ open, size = 'md', variant }) {
  return open
    ? <Badge size={size} color="green" variant={variant || 'light'} leftSection={<span className="live-dot" />}>Đang mở bình chọn</Badge>
    : <Badge size={size} color="gray" variant={variant || 'light'}>Chưa mở / Đã đóng</Badge>;
}

/**
 * Biểu đồ cột ngang — 1 chuỗi số liệu (số phiếu/đội), màu chính BIDV.
 * Xếp hạng kiểu thi đấu: bằng phiếu = đồng hạng (1, 2, 2, 4…).
 * Hạng ≤ topN: cột vàng + nhãn "Hạng n" (không phân biệt chỉ bằng màu).
 */
export function ResultBars({ results = [], topN = 2, dark = false, size = 'md' }) {
  const rows = [...results].sort((a, b) => b.votes - a.votes || a.display_order - b.display_order);
  const max = Math.max(1, ...rows.map(r => r.votes));
  const total = rows.reduce((s, r) => s + r.votes, 0);
  const big = size === 'xl';
  return (
    <div className={'result-bars' + (big ? ' xl' : '')} role="table" aria-label="Kết quả bình chọn">
      {rows.map(r => {
        const rank = 1 + rows.filter(x => x.votes > r.votes).length;
        const tied = rows.filter(x => x.votes === r.votes).length > 1;
        const top = r.votes > 0 && rank <= topN;
        const pct = total ? Math.round((r.votes / total) * 1000) / 10 : 0;
        return (
          <div className="rb-row" key={r.team_id} role="row" title={`${r.team_name}: ${r.votes} lượt chọn (${pct}%)`}>
            <Group gap={8} wrap="nowrap" className="rb-label" role="cell">
              {top && <Badge color="gold.5" c="bidv.9" variant="filled" size={big ? 'xl' : 'sm'} style={{ flexShrink: 0 }}>{tied ? 'Đồng hạng' : 'Hạng'} {rank}</Badge>}
              <Text fw={500} size={big ? 'clamp(16px, 2vw, 32px)' : 'sm'} c={dark ? 'white' : undefined} className="rb-name">{r.team_name}</Text>
            </Group>
            <Progress role="cell" value={(r.votes / max) * 100} color={top ? 'gold.5' : dark ? 'bidv.2' : 'bidv.6'}
              size={big ? 'clamp(20px, 4vh, 44px)' : 'lg'} radius="xs" transitionDuration={900}
              styles={dark ? { root: { background: 'rgba(255,255,255,.12)' } } : undefined} />
            <Text role="cell" ta="right" fw={700} size={big ? 'clamp(18px, 2.4vw, 40px)' : 'sm'} c={dark ? 'white' : undefined} className="num">{r.votes}</Text>
          </div>
        );
      })}
    </div>
  );
}

export function initials(name = '') {
  const p = name.trim().split(/\s+/);
  return ((p.length > 1 ? p[0][0] : '') + (p[p.length - 1]?.[0] || '')).toUpperCase();
}
