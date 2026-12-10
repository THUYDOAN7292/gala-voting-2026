import React, { useEffect, useRef, useState } from 'react';
import {
  Alert, Anchor, Avatar, Badge, Box, Button, Card, Checkbox, Container, Group, Image, Modal,
  Paper, Progress, SimpleGrid, Stack, Stepper, Text, TextInput, ThemeIcon, Title
} from '@mantine/core';
import { AlertCircle, ArrowRight, CalendarClock, Check, CheckCircle2, PlayCircle, Send, UserRound, UsersRound } from 'lucide-react';
import { supabase, rpc } from '../lib/supabase.js';
import { clearDone, getDeviceId, loadDone, saveDone } from '../lib/device.js';
import { useStatus, fmtClock, fmtTime } from '../lib/useStatus.js';
import { BrandHeader, StatusBadge, initials } from '../components/ui.jsx';

const TOTAL_MS = 15 * 60 * 1000;

/**
 * Trang bình chọn (FO): Nhập mã cán bộ → Chọn 2 đội → Hoàn tất.
 * 1 thiết bị được bình chọn cho nhiều mã (VD 1 người cầm máy giúp đồng nghiệp).
 */
export default function Vote() {
  const { status, error: netError, isOpen, remainingMs } = useStatus(4000);
  const [teams, setTeams] = useState([]);
  const [code, setCode] = useState('');
  const [voter, setVoter] = useState(null);
  const [picked, setPicked] = useState([]);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(() => loadDone());
  const codeRef = useRef(null);

  useEffect(() => {
    supabase.from('teams').select('id,team_name,video_title,video_url,thumbnail_url,display_order')
      .order('display_order').then(({ data }) => setTeams(data || []));
  }, []);

  // Màn "Hoàn tất" chỉ giữ trong lượt mở hiện tại
  useEffect(() => {
    if (done && status && (status.start_at || null) !== (done.start_at || null)) { clearDone(); setDone(null); }
  }, [status?.start_at]);

  const restart = () => {
    clearDone(); setDone(null); setVoter(null); setPicked([]); setMsg(null); setCode('');
    setTimeout(() => codeRef.current?.focus(), 50);
  };

  const lookup = async (e) => {
    e.preventDefault(); setMsg(null);
    const c = code.replace(/\s/g, '');
    if (!c) return setMsg({ color: 'red', text: 'Vui lòng nhập mã cán bộ.' });
    setBusy(true);
    try {
      const r = await rpc('lookup_staff', { p_code: c, p_device: getDeviceId() });
      if (r.ok) return setVoter(r);
      let text = r.message;
      if (r.code === 'NOT_FOUND' && r.remaining_attempts > 0) text += ` Bạn còn ${r.remaining_attempts} lần thử.`;
      if (r.code === 'RATE_LIMIT') text = `Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau ${Math.ceil((r.retry_after || 300) / 60)} phút.`;
      setMsg({ color: r.code === 'RATE_LIMIT' ? 'orange' : 'red', text });
    } catch (err) { setMsg({ color: 'red', text: err.message }); }
    finally { setBusy(false); }
  };

  const submit = async () => {
    setBusy(true); setMsg(null);
    try {
      const r = await rpc('cast_vote', { p_code: voter.staff_code, p_team_id_1: picked[0], p_team_id_2: picked[1], p_device: getDeviceId() });
      setConfirming(false);
      if (r.ok) {
        const d = { full_name: r.full_name, voted_at: r.voted_at, teams: picked.map(id => teams.find(t => t.id === id)?.team_name), start_at: status?.start_at };
        saveDone(d); setDone(d);
      } else if (r.code === 'ALREADY_VOTED') {
        setVoter(v => ({ ...v, already_voted: true, voted_at: r.voted_at || v.voted_at }));
      } else setMsg({ color: r.code === 'CLOSED' ? 'orange' : 'red', text: r.message });
    } catch (err) { setConfirming(false); setMsg({ color: 'red', text: err.message }); }
    finally { setBusy(false); }
  };

  const step = done ? 3 : voter && !voter.already_voted ? 1 : 0;
  const nameOf = id => teams.find(t => t.id === id)?.team_name;

  return (
    <Box className="fo-page">
      <BrandHeader subtitle="Bình chọn tiết mục yêu thích" size="sm" />

      {/* Ảnh sân khấu + trạng thái */}
      <Box className="fo-hero" style={{ backgroundImage: 'linear-gradient(180deg, rgba(0,48,47,.55) 0%, rgba(0,63,61,.92) 100%), url(/anh/san-khau.jpg)' }}>
        <Container size="sm" py={28}>
          <StatusBadge open={isOpen} variant="white" />
          <Title order={1} c="white" mt="sm" fz={{ base: 26, sm: 32 }}>Mỗi lá phiếu – Một dấu ấn</Title>
          <Text c="bidv.0" mt={6}>Nhập mã cán bộ và chọn 2 đội thi bạn yêu thích nhất.</Text>
          {isOpen && (
            <Box mt="lg" maw={360}>
              <Group justify="space-between" mb={6}>
                <Text c="bidv.1" size="sm">Thời gian còn lại</Text>
                <Text c="gold.5" fw={700} fz={28} lh={1} className="num">{fmtClock(remainingMs)}</Text>
              </Group>
              <Progress value={(remainingMs / TOTAL_MS) * 100} color="gold.5" size="sm" radius="xl" styles={{ root: { background: 'rgba(255,255,255,.18)' } }} />
            </Box>
          )}
        </Container>
      </Box>

      <Container size="sm" py="lg" className="fo-body">
        {netError && <Alert color="orange" icon={<AlertCircle size={18} />} mb="md">{netError}</Alert>}

        {(isOpen || done) && (
          <Stepper active={step} size="sm" mb="lg" allowNextStepsSelect={false} color="bidv" iconSize={30}>
            <Stepper.Step label="Nhập mã" description="Mã cán bộ" />
            <Stepper.Step label="Chọn đội" description="Đúng 2 đội" />
            <Stepper.Step label="Hoàn tất" />
          </Stepper>
        )}

        {done ? (
          <Card p={0} className="fo-card">
            <Image src="/anh/hoa-giay.jpg" h={120} alt="" />
            <Stack align="center" gap="xs" p="xl" pt={0} mt={-36}>
              <ThemeIcon size={72} radius="xl" color="green" variant="white" className="done-icon"><CheckCircle2 size={44} /></ThemeIcon>
              <Title order={3} ta="center">Cảm ơn {done.full_name}!</Title>
              <Text c="dimmed" ta="center">Phiếu bình chọn đã được ghi nhận lúc {fmtTime(done.voted_at)}.</Text>
              <Stack gap={8} w="100%" maw={360} mt="sm">
                {done.teams?.map((t, i) => (
                  <Paper key={t} withBorder p="sm" bg="bidv.0"><Group gap="sm"><Badge color="bidv" circle>{i + 1}</Badge><Text fw={500}>{t}</Text></Group></Paper>
                ))}
              </Stack>
              <Text size="sm" c="dimmed" mt="sm">Kết quả sẽ được công bố trên màn hình sân khấu.</Text>
              {isOpen && <Button variant="light" mt="sm" leftSection={<UsersRound size={18} />} onClick={restart}>Bình chọn cho người khác</Button>}
            </Stack>
          </Card>
        ) : !isOpen ? (
          <Card className="fo-card">
            <Group wrap="nowrap" align="flex-start">
              <ThemeIcon size={48} radius="md" variant="light"><CalendarClock size={26} /></ThemeIcon>
              <div>
                <Title order={4}>{status?.end_at ? 'Bình chọn đã kết thúc' : 'Bình chọn chưa bắt đầu'}</Title>
                <Text c="dimmed" mt={4}>
                  {status?.end_at
                    ? 'Cảm ơn bạn đã quan tâm. Kết quả sẽ được công bố trên màn hình sân khấu.'
                    : 'Ban tổ chức sẽ mở bình chọn trong chương trình. Trang tự cập nhật, bạn không cần tải lại.'}
                </Text>
              </div>
            </Group>
          </Card>
        ) : !voter ? (
          <Card className="fo-card">
            <form onSubmit={lookup}>
              <Title order={4} mb={4}>Nhập mã cán bộ</Title>
              <Text c="dimmed" size="sm" mb="md">Hệ thống sẽ hiển thị họ tên để bạn xác nhận.</Text>
              <TextInput ref={codeRef} value={code} onChange={e => setCode(e.currentTarget.value)} autoFocus
                size="lg" inputMode="numeric" autoComplete="off" maxLength={30} aria-label="Mã cán bộ"
                placeholder="Nhập mã cán bộ của bạn" leftSection={<UserRound size={20} />}
                classNames={{ input: 'code-input' }} error={msg?.color === 'red' ? ' ' : null} />
              {msg && <Alert color={msg.color} variant="light" icon={<AlertCircle size={18} />} mt="sm">{msg.text}</Alert>}
              <Button type="submit" fullWidth size="lg" mt="md" loading={busy} rightSection={<ArrowRight size={18} />}>Tiếp tục</Button>
            </form>
          </Card>
        ) : voter.already_voted ? (
          <Card className="fo-card">
            <VoterBox voter={voter} />
            <Alert color="orange" variant="light" icon={<AlertCircle size={18} />} mt="md" title="Mã cán bộ này đã bình chọn">
              Phiếu được ghi nhận lúc <b>{fmtTime(voter.voted_at)}</b>. Mỗi người chỉ bình chọn 1 lần.
              Nếu không phải bạn đã bình chọn, vui lòng báo Ban tổ chức.
            </Alert>
            <Button variant="default" fullWidth mt="md" onClick={restart}>Nhập mã khác</Button>
          </Card>
        ) : (
          <Card className="fo-card" pb={0}>
            <VoterBox voter={voter} onChange={restart} />
            <Group justify="space-between" mt="lg" mb="sm">
              <Title order={4}>Chọn 2 đội thi</Title>
              <Badge size="lg" variant={picked.length === 2 ? 'filled' : 'light'} className="num">{picked.length}/2</Badge>
            </Group>
            <Checkbox.Group value={picked} onChange={v => {
              if (v.length > 2) return setMsg({ color: 'blue', text: 'Bạn đã chọn đủ 2 đội. Bỏ chọn 1 đội để đổi.' });
              setMsg(null); setPicked(v);
            }}>
              <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="sm">
                {teams.map((t, i) => {
                  const on = picked.includes(t.id);
                  const locked = !on && picked.length >= 2;
                  return (
                    <Checkbox.Card key={t.id} value={t.id} radius="md" className="team-card" data-locked={locked || undefined}>
                      <Group wrap="nowrap" align="center" p="md" gap="sm">
                        <Avatar size={38} radius="md" color="bidv" variant={on ? 'filled' : 'light'} className="num">{String(i + 1).padStart(2, '0')}</Avatar>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <Text fw={500}>{t.team_name}</Text>
                          {t.video_url && <Anchor size="xs" href={t.video_url} target="_blank" onClick={e => e.stopPropagation()}><Group gap={4}><PlayCircle size={13} />{t.video_title || 'Xem video'}</Group></Anchor>}
                          {on && <Text size="xs" c="bidv.6" fw={500}>Lựa chọn {picked.indexOf(t.id) + 1}</Text>}
                        </div>
                        <Checkbox.Indicator radius="xl" size="md" />
                      </Group>
                    </Checkbox.Card>
                  );
                })}
              </SimpleGrid>
            </Checkbox.Group>
            {msg && <Alert color={msg.color} variant="light" mt="sm">{msg.text}</Alert>}
            <Box className="sticky-submit">
              <Button fullWidth size="lg" color="gold.5" c="bidv.9" disabled={picked.length !== 2 || busy}
                leftSection={<Send size={18} />} onClick={() => setConfirming(true)}>
                {picked.length === 2 ? 'Gửi bình chọn' : `Chọn thêm ${2 - picked.length} đội`}
              </Button>
            </Box>
          </Card>
        )}

        <Text ta="center" size="xs" c="dimmed" mt="xl">GALA 2026 · Hệ thống bình chọn điện tử</Text>
      </Container>

      <Modal opened={confirming} onClose={() => !busy && setConfirming(false)} title={<Text fw={700}>Xác nhận bình chọn</Text>}>
        <Text c="dimmed" size="sm" mb="sm">{voter?.full_name} bình chọn cho:</Text>
        <Stack gap={8}>
          {picked.map((id, i) => <Paper key={id} withBorder p="sm" bg="bidv.0"><Group gap="sm"><Badge circle>{i + 1}</Badge><Text fw={500}>{nameOf(id)}</Text></Group></Paper>)}
        </Stack>
        <Text size="xs" c="dimmed" mt="sm">Sau khi gửi, bạn không thể thay đổi lựa chọn.</Text>
        <Group grow mt="lg">
          <Button variant="default" disabled={busy} onClick={() => setConfirming(false)}>Quay lại</Button>
          <Button loading={busy} leftSection={<Check size={18} />} onClick={submit}>Xác nhận gửi</Button>
        </Group>
      </Modal>
    </Box>
  );
}

function VoterBox({ voter, onChange }) {
  return (
    <Paper bg="bidv.0" p="md" withBorder style={{ borderColor: 'var(--mantine-color-bidv-1)' }}>
      <Group wrap="nowrap">
        <Avatar size={52} radius="xl" color="bidv" variant="filled">{initials(voter.full_name)}</Avatar>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Text size="xs" c="dimmed">Xin chào</Text>
          <Text fw={700} size="lg" lh={1.25}>{voter.full_name}</Text>
          <Text size="sm" c="dimmed">
            Mã cán bộ <span className="num">{voter.staff_code}</span>
            {onChange && <> · <Anchor component="button" type="button" size="sm" onClick={onChange}>Không phải tôi?</Anchor></>}
          </Text>
        </div>
      </Group>
    </Paper>
  );
}
