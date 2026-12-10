import React, { useCallback, useEffect, useState } from 'react';
import readXlsxFile from 'read-excel-file';
import {
  ActionIcon, Alert, Anchor, Badge, Box, Button, Card, Checkbox, Container, CopyButton, Group, Loader,
  Modal, Paper, PasswordInput, ScrollArea, SimpleGrid, Stack, Table, Tabs, Text, Textarea, TextInput, Title, Tooltip
} from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import { modals } from '@mantine/modals';
import { notifications } from '@mantine/notifications';
import {
  BarChart3, Check, Copy, Download, ExternalLink, Eye, EyeOff, FileSpreadsheet, ListChecks, LogOut,
  MonitorPlay, Play, RefreshCw, Search, ShieldAlert, Square, Trash2, Upload, Users, X
} from 'lucide-react';
import { supabase, rpc, voteUrl, SCREEN_PATH } from '../lib/supabase.js';
import { useStatus, fmtClock, fmtDateTime } from '../lib/useStatus.js';
import { BrandHeader, ResultBars, StatusBadge } from '../components/ui.jsx';

// Đăng nhập bằng tên (VD toannh3) → ghép thành email nội bộ cho Supabase Auth
const LOGIN_DOMAIN = import.meta.env.VITE_ADMIN_LOGIN_DOMAIN || 'gala.local';
const toLoginEmail = (u) => { const v = u.trim().toLowerCase(); return v.includes('@') ? v : `${v}@${LOGIN_DOMAIN}`; };

// Xóa phiên trên trình duyệt kể cả khi máy chủ không phản hồi / token đã hỏng
const logout = async () => {
  try { await supabase.auth.signOut(); } catch { /* bỏ qua */ }
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
};

const ok = (message) => notifications.show({ color: 'green', icon: <Check size={18} />, message });
const fail = (message) => notifications.show({ color: 'red', icon: <X size={18} />, title: 'Không thực hiện được', message });

export default function Admin() {
  const [session, setSession] = useState(undefined);
  const [isAdmin, setIsAdmin] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    setIsAdmin(null);
    // Phiên cũ/hỏng (VD tài khoản đã bị xóa) → máy chủ từ chối → tự đăng xuất về màn đăng nhập
    if (session) rpc('is_gala_admin').then(setIsAdmin).catch(() => logout());
  }, [session?.user?.id]);

  if (session === undefined) return null;
  if (!session) return <Login />;

  return (
    <Box bg="gray.0" mih="100vh">
      <BrandHeader size="xl" subtitle="Trang quản trị – Ban tổ chức" right={
        <Group gap="xs">
          <Text size="sm" c="dimmed" visibleFrom="sm">{session.user.email?.replace('@' + LOGIN_DOMAIN, '')}</Text>
          <Button variant="subtle" color="gray" size="sm" leftSection={<LogOut size={16} />} onClick={logout}>Đăng xuất</Button>
        </Group>} />
      <Container size="xl" py="lg">
        {isAdmin === false && (
          <Alert color="red" title="Không có quyền">
            Tài khoản {session.user.email?.replace('@' + LOGIN_DOMAIN, '')} chưa được cấp quyền quản trị.
            <Button mt="sm" size="sm" variant="white" color="red" onClick={logout}>Đăng nhập tài khoản khác</Button>
          </Alert>
        )}
        {isAdmin === null && <Loader />}
        {isAdmin && (
          <Tabs defaultValue="control" keepMounted={false}>
            <Tabs.List mb="lg">
              <Tabs.Tab value="control" leftSection={<BarChart3 size={16} />}>Điều khiển</Tabs.Tab>
              <Tabs.Tab value="ballots" leftSection={<ListChecks size={16} />}>Danh sách phiếu</Tabs.Tab>
              <Tabs.Tab value="staff" leftSection={<Users size={16} />}>Cán bộ</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="control"><Control /></Tabs.Panel>
            <Tabs.Panel value="ballots"><Ballots /></Tabs.Panel>
            <Tabs.Panel value="staff"><Staff /></Tabs.Panel>
          </Tabs>
        )}
      </Container>
    </Box>
  );
}

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: toLoginEmail(username), password });
    setBusy(false);
    if (error) setErr(/invalid/i.test(error.message) ? 'Tên đăng nhập hoặc mật khẩu không đúng.' : error.message);
  };
  return (
    <div className="login-split">
      <div className="login-art" style={{ backgroundImage: 'linear-gradient(160deg, rgba(0,63,61,.92), rgba(0,107,104,.75)), url(/anh/ha-noi-dem.jpg)' }}>
        <img src="/logo-bidv-trang.svg" alt="BIDV" height={40} />
        <div>
          <Text c="gold.5" fw={700} lts={3}>GALA 2026</Text>
          <Title c="white" order={2} mt={6}>Hệ thống bình chọn</Title>
          <Text c="bidv.1" mt={6}>Trang dành cho Ban tổ chức</Text>
        </div>
      </div>
      <div className="login-form">
        <form onSubmit={submit} style={{ width: '100%', maxWidth: 380 }}>
          <img src="/logo-bidv.svg" alt="BIDV" height={32} className="login-logo-mobile" />
          <Title order={3}>Đăng nhập quản trị</Title>
          <Text c="dimmed" size="sm" mb="lg">Dùng tài khoản được Ban tổ chức cấp.</Text>
          <Stack>
            <TextInput label="Tên đăng nhập" value={username} onChange={e => setUsername(e.currentTarget.value)} required autoComplete="username" autoCapitalize="none" spellCheck={false} />
            <PasswordInput label="Mật khẩu" value={password} onChange={e => setPassword(e.currentTarget.value)} required autoComplete="current-password" />
            {err && <Alert color="red" variant="light">{err}</Alert>}
            <Button type="submit" loading={busy} fullWidth>Đăng nhập</Button>
          </Stack>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------ ĐIỀU KHIỂN ------------------------------ */
function Stat({ label, children, hint }) {
  return (
    <Paper withBorder p="md">
      <Text size="xs" c="dimmed" tt="uppercase" fw={600} lts={0.5}>{label}</Text>
      <Box mt={6}>{children}</Box>
      {hint && <Text size="xs" c="dimmed" mt={4}>{hint}</Text>}
    </Paper>
  );
}

function Control() {
  const { isOpen, remainingMs, refresh } = useStatus(3000);
  const [dash, setDash] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => { try { setDash(await rpc('admin_dashboard')); } catch (e) { fail(e.message); } }, []);
  useEffect(() => { load(); const t = setInterval(load, 3000); return () => clearInterval(t); }, [load]);

  const act = async (fn, args, text) => {
    setBusy(true);
    try { await rpc(fn, args); await Promise.all([load(), refresh()]); ok(text); } catch (e) { fail(e.message); } finally { setBusy(false); }
  };
  const confirmAct = (title, body, label, color, run) => modals.openConfirmModal({
    title: <Text fw={700}>{title}</Text>, children: <Text size="sm">{body}</Text>,
    labels: { confirm: label, cancel: 'Hủy' }, confirmProps: { color }, onConfirm: run,
  });

  const open = () => isOpen
    ? confirmAct('Mở lại bình chọn?', 'Bình chọn đang mở. Mở lại sẽ đếm lại 15 phút tính từ bây giờ.', 'Mở lại', 'bidv', () => act('admin_open_voting', {}, 'Đã mở lại bình chọn 15 phút.'))
    : confirmAct('Mở bình chọn?', `Bình chọn sẽ mở trong 15 phút.${dash?.voter_count ? ` ${dash.voter_count} phiếu đã có vẫn được giữ.` : ''}`, 'Mở bình chọn', 'bidv', () => act('admin_open_voting', {}, 'Đã mở bình chọn trong 15 phút.'));
  const close = () => confirmAct('Đóng bình chọn ngay?', 'Khán giả sẽ không gửi phiếu được nữa.', 'Đóng ngay', 'red', () => act('admin_close_voting', {}, 'Đã đóng bình chọn.'));

  const st = dash?.status;
  const pct = dash?.staff_count ? Math.round(dash.voter_count / dash.staff_count * 100) : 0;

  return (
    <Stack>
      <SimpleGrid cols={{ base: 2, md: 4 }}>
        <Stat label="Trạng thái"><StatusBadge open={isOpen} size="lg" /></Stat>
        <Stat label="Thời gian còn lại"><Text fz={30} fw={700} lh={1} className="num">{isOpen ? fmtClock(remainingMs) : '--:--'}</Text></Stat>
        <Stat label="Đã bình chọn" hint={`/ ${dash?.staff_count ?? '–'} cán bộ (${pct}%)`}><Text fz={30} fw={700} lh={1} className="num">{dash?.voter_count ?? '–'}</Text></Stat>
        <Stat label="Mã nhập sai (10 phút)" hint="Tăng đột biến = có người dò mã">
          <Text fz={30} fw={700} lh={1} className="num" c={dash?.failed_codes_10m > 30 ? 'orange.7' : undefined}>{dash?.failed_codes_10m ?? '–'}</Text>
        </Stat>
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, md: 2 }}>
        <Card>
          <Title order={4} mb="md">Điều khiển bình chọn</Title>
          <Stack gap="sm">
            <Button size="md" loading={busy} leftSection={<Play size={18} />} onClick={open}>{isOpen ? 'Mở lại (đếm lại 15 phút)' : 'Mở bình chọn (15 phút)'}</Button>
            <Button size="md" variant="outline" color="red" disabled={busy || !isOpen} leftSection={<Square size={16} />} onClick={close}>Đóng bình chọn ngay</Button>
            {st?.results_published
              ? <Button size="md" variant="default" disabled={busy} leftSection={<EyeOff size={18} />} onClick={() => act('admin_set_published', { p_published: false }, 'Đã ẩn kết quả khỏi màn chiếu.')}>Ẩn kết quả khỏi màn chiếu</Button>
              : <Tooltip label="Đóng bình chọn trước khi công bố" disabled={!isOpen}>
                  <Button size="md" color="gold.5" c="bidv.9" disabled={busy || isOpen} leftSection={<Eye size={18} />} onClick={() => act('admin_set_published', { p_published: true }, 'Đã công bố kết quả lên màn chiếu.')}>Công bố kết quả lên màn chiếu</Button>
                </Tooltip>}
          </Stack>
          <Stack gap="xs" mt="lg">
            <LinkRow icon={MonitorPlay} label="Màn chiếu sân khấu" url={window.location.origin + SCREEN_PATH} />
            <LinkRow icon={Users} label="Trang bình chọn (khán giả)" url={voteUrl()} />
          </Stack>
          {st?.end_at && <Text size="xs" c="dimmed" mt="md">Lượt gần nhất: {fmtDateTime(st.start_at)} → {fmtDateTime(st.end_at)}</Text>}
        </Card>

        <Card>
          <Group justify="space-between" mb="md">
            <div><Title order={4}>Kết quả trực tiếp</Title><Text size="xs" c="dimmed">Chỉ Ban tổ chức thấy</Text></div>
            <ActionIcon variant="subtle" color="gray" onClick={load} aria-label="Làm mới"><RefreshCw size={16} /></ActionIcon>
          </Group>
          {dash ? <ResultBars results={dash.results} /> : <Loader size="sm" />}
          <Text size="xs" c="dimmed" mt="md">Mỗi phiếu chọn 2 đội → tổng lượt chọn = {(dash?.voter_count ?? 0) * 2}. Phiếu đã hủy: {dash?.voided_count ?? 0}.</Text>
        </Card>
      </SimpleGrid>

      <DangerZone onDone={() => { load(); refresh(); }} />
    </Stack>
  );
}

function LinkRow({ icon: Icon, label, url }) {
  return (
    <Paper withBorder p="xs" px="sm" bg="gray.0">
      <Group justify="space-between" wrap="nowrap" gap="xs">
        <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
          <Icon size={16} color="var(--mantine-color-bidv-6)" style={{ flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <Text size="xs" c="dimmed">{label}</Text>
            <Text size="sm" ff="monospace" truncate>{url}</Text>
          </div>
        </Group>
        <Group gap={4} wrap="nowrap">
          <CopyButton value={url}>{({ copied, copy }) => (
            <Tooltip label={copied ? 'Đã chép' : 'Chép'}><ActionIcon variant="subtle" color={copied ? 'green' : 'gray'} onClick={copy}>{copied ? <Check size={16} /> : <Copy size={16} />}</ActionIcon></Tooltip>
          )}</CopyButton>
          <Tooltip label="Mở"><ActionIcon component="a" href={url} target="_blank" variant="subtle" color="gray"><ExternalLink size={16} /></ActionIcon></Tooltip>
        </Group>
      </Group>
    </Paper>
  );
}

function DangerZone({ onDone }) {
  const [text, setText] = useState('');
  const PHRASE = 'XOA TOAN BO PHIEU';
  const run = async () => {
    try { const r = await rpc('admin_reset_ballots', { p_confirm: text }); ok(`Đã xóa ${r.deleted} phiếu, hệ thống về trạng thái chưa mở.`); setText(''); onDone(); }
    catch (e) { fail(e.message); }
  };
  return (
    <Card style={{ borderColor: 'var(--mantine-color-red-2)' }}>
      <Group gap="xs" mb={4}><ShieldAlert size={18} color="var(--mantine-color-red-6)" /><Text fw={700} c="red.7">Xóa toàn bộ phiếu (dùng sau buổi diễn tập)</Text></Group>
      <Text size="sm" c="dimmed" mb="sm">Xóa vĩnh viễn mọi phiếu và nhật ký nhập mã. Danh sách cán bộ và đội thi được giữ nguyên. Gõ <b>{PHRASE}</b> để xác nhận.</Text>
      <Group>
        <TextInput size="sm" w={280} value={text} onChange={e => setText(e.currentTarget.value)} placeholder={PHRASE} />
        <Button size="sm" color="red" variant="light" disabled={text !== PHRASE} leftSection={<Trash2 size={14} />} onClick={run}>Xóa toàn bộ phiếu</Button>
      </Group>
    </Card>
  );
}

/* ------------------------------ DANH SÁCH PHIẾU ------------------------------ */
function Ballots() {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState(null);
  const [voiding, setVoiding] = useState(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async (search) => {
    try { setRows(await rpc('admin_ballots', { p_search: search || null, p_limit: 5000 })); } catch (e) { fail(e.message); }
  }, []);
  useEffect(() => { load(''); }, [load]);

  const doVoid = async () => {
    try { await rpc('admin_void_ballot', { p_id: voiding.id, p_reason: reason }); ok(`Đã hủy phiếu của ${voiding.full_name}. Người này có thể bình chọn lại khi bình chọn đang mở.`); setVoiding(null); setReason(''); load(q); }
    catch (e) { fail(e.message); }
  };

  const exportCsv = () => downloadCsv('phieu-binh-chon-gala-2026.csv',
    ['STT', 'Thời gian', 'Mã cán bộ', 'Họ và tên', 'Đội 1', 'Đội 2', 'Thiết bị', 'IP', 'Trạng thái', 'Lý do hủy'],
    rows.map((r, i) => [i + 1, fmtDateTime(r.created_at), r.staff_code, r.full_name, r.team_1_name, r.team_2_name, r.device, r.client_ip || '', r.voided_at ? 'Đã hủy' : 'Hợp lệ', r.void_reason || '']));

  const valid = rows?.filter(r => !r.voided_at).length ?? 0;
  return (
    <Card p={0}>
      <Group justify="space-between" p="md" wrap="wrap">
        <form onSubmit={e => { e.preventDefault(); load(q); }}>
          <TextInput size="sm" w={320} placeholder="Tìm theo mã cán bộ hoặc họ tên" value={q} onChange={e => setQ(e.currentTarget.value)} leftSection={<Search size={16} />} />
        </form>
        <Group gap="xs">
          <Text size="sm" c="dimmed">{valid} phiếu hợp lệ / {rows?.length ?? 0} dòng</Text>
          <Button size="sm" variant="default" leftSection={<RefreshCw size={14} />} onClick={() => load(q)}>Làm mới</Button>
          <Button size="sm" leftSection={<Download size={14} />} onClick={exportCsv} disabled={!rows?.length}>Xuất Excel (CSV)</Button>
        </Group>
      </Group>
      <ScrollArea h="62vh" type="auto">
        <Table striped highlightOnHover stickyHeader verticalSpacing="sm" horizontalSpacing="md" miw={980}>
          <Table.Thead><Table.Tr>
            <Table.Th>Thời gian</Table.Th><Table.Th>Mã CB</Table.Th><Table.Th>Họ và tên</Table.Th><Table.Th>Đội 1</Table.Th><Table.Th>Đội 2</Table.Th>
            <Table.Th>Thiết bị</Table.Th><Table.Th>IP</Table.Th><Table.Th>Trạng thái</Table.Th><Table.Th />
          </Table.Tr></Table.Thead>
          <Table.Tbody>
            {rows?.map(r => (
              <Table.Tr key={r.id} c={r.voided_at ? 'dimmed' : undefined}>
                <Table.Td className="num">{fmtDateTime(r.created_at)}</Table.Td>
                <Table.Td className="num">{r.staff_code}</Table.Td>
                <Table.Td fw={500} td={r.voided_at ? 'line-through' : undefined}>{r.full_name}</Table.Td>
                <Table.Td>{r.team_1_name}</Table.Td>
                <Table.Td>{r.team_2_name}</Table.Td>
                <Table.Td ff="monospace" c="dimmed" fz="xs">{r.device}</Table.Td>
                <Table.Td ff="monospace" c="dimmed" fz="xs">{r.client_ip}</Table.Td>
                <Table.Td>{r.voided_at ? <Tooltip label={r.void_reason}><Badge color="red" variant="light">Đã hủy</Badge></Tooltip> : <Badge color="green" variant="light">Hợp lệ</Badge>}</Table.Td>
                <Table.Td>{!r.voided_at && <Button size="compact-sm" variant="subtle" color="red" onClick={() => setVoiding(r)}>Hủy phiếu</Button>}</Table.Td>
              </Table.Tr>
            ))}
            {rows && !rows.length && <Table.Tr><Table.Td colSpan={9}><Text ta="center" c="dimmed" py="xl">Chưa có phiếu nào.</Text></Table.Td></Table.Tr>}
          </Table.Tbody>
        </Table>
      </ScrollArea>

      <Modal opened={!!voiding} onClose={() => setVoiding(null)} title={<Text fw={700}>Hủy phiếu bình chọn</Text>}>
        {voiding && <>
          <Text size="sm">Phiếu của <b>{voiding.full_name}</b> ({voiding.staff_code}) lúc {fmtDateTime(voiding.created_at)}: {voiding.team_1_name}, {voiding.team_2_name}.</Text>
          <Textarea mt="md" label="Lý do hủy" placeholder="VD: Bị bình chọn hộ" value={reason} onChange={e => setReason(e.currentTarget.value)} autosize minRows={2} data-autofocus />
          <Text size="xs" c="dimmed" mt="xs">Sau khi hủy, người này bình chọn lại được (khi bình chọn đang mở).</Text>
          <Group justify="flex-end" mt="lg">
            <Button variant="default" onClick={() => setVoiding(null)}>Quay lại</Button>
            <Button color="red" disabled={!reason.trim()} onClick={doVoid}>Hủy phiếu</Button>
          </Group>
        </>}
      </Modal>
    </Card>
  );
}

/* ------------------------------ CÁN BỘ ------------------------------ */
function Staff() {
  const [parsed, setParsed] = useState(null);
  const [replace, setReplace] = useState(false);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [list, setList] = useState([]);

  const loadList = async (search) => { try { setList(await rpc('admin_staff', { p_search: search || null, p_limit: 300 })); } catch (e) { fail(e.message); } };
  useEffect(() => { loadList(''); }, []);

  const onFile = async (file) => {
    if (!file) return;
    setParsed(null);
    try {
      const raw = /\.csv$/i.test(file.name) ? parseCsv(await file.text()) : await readXlsxFile(file);
      setParsed({ ...normalizeRows(raw), fileName: file.name });
    } catch (e) { fail('Không đọc được file: ' + e.message); }
  };

  const runImport = async () => {
    setBusy(true);
    try {
      const r = await rpc('admin_import_staff', { p_rows: parsed.rows, p_replace: replace });
      ok(`Đã nạp ${r.valid_rows} cán bộ: thêm mới ${r.inserted}, cập nhật tên ${r.updated}` +
        (replace ? `, xóa ${r.deleted}` + (r.kept_because_voted ? ` (giữ ${r.kept_because_voted} người đã bình chọn)` : '') : '') + `. Tổng: ${r.staff_count}.`);
      setParsed(null); loadList('');
    } catch (e) { fail(e.message); } finally { setBusy(false); }
  };
  const doImport = () => replace
    ? modals.openConfirmModal({ title: <Text fw={700}>Thay thế toàn bộ danh sách?</Text>, children: <Text size="sm">Cán bộ không có trong file sẽ bị xóa (trừ người đã bình chọn).</Text>, labels: { confirm: 'Thay thế', cancel: 'Hủy' }, confirmProps: { color: 'red' }, onConfirm: runImport })
    : runImport();

  return (
    <SimpleGrid cols={{ base: 1, md: 2 }} style={{ alignItems: 'start' }}>
      <Card>
        <Title order={4}>Nạp danh sách cán bộ</Title>
        <Text size="sm" c="dimmed" mb="md">File Excel (.xlsx) hoặc CSV, 2 cột: <b>Mã cán bộ</b> | <b>Họ và tên</b>. Dòng tiêu đề được tự bỏ qua.</Text>
        <Dropzone onDrop={f => onFile(f[0])} maxFiles={1} multiple={false} radius="md"
          accept={['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv', 'application/vnd.ms-excel']}>
          <Stack align="center" gap={6} py="lg" style={{ pointerEvents: 'none' }}>
            <Dropzone.Accept><Upload size={36} color="var(--mantine-color-bidv-6)" /></Dropzone.Accept>
            <Dropzone.Reject><X size={36} color="var(--mantine-color-red-6)" /></Dropzone.Reject>
            <Dropzone.Idle><FileSpreadsheet size={36} color="var(--mantine-color-bidv-6)" /></Dropzone.Idle>
            <Text fw={500}>Kéo thả file vào đây hoặc bấm để chọn</Text>
            <Text size="xs" c="dimmed">.xlsx, .csv</Text>
          </Stack>
        </Dropzone>
        <Text size="xs" c="dimmed" mt="xs"><Anchor href="/mau-danh-sach-can-bo.csv" download size="xs">Tải file mẫu</Anchor> · Mã có số 0 ở đầu: định dạng cột là Text trong Excel.</Text>

        {parsed && (
          <Stack mt="md" gap="sm">
            <Alert color={parsed.errors.length ? 'orange' : 'bidv'} variant="light" title={parsed.fileName}>
              {parsed.rows.length} dòng hợp lệ{parsed.dupes ? `, ${parsed.dupes} mã trùng (lấy dòng cuối)` : ''}{parsed.errors.length ? `, ${parsed.errors.length} dòng lỗi bị bỏ qua` : ''}.
              {parsed.errors.length > 0 && <ScrollArea.Autosize mah={100} mt={6}>{parsed.errors.slice(0, 50).map((e, i) => <Text key={i} size="xs">Dòng {e.line}: {e.reason}</Text>)}</ScrollArea.Autosize>}
            </Alert>
            <Table withTableBorder fz="sm">
              <Table.Thead><Table.Tr><Table.Th>Mã cán bộ</Table.Th><Table.Th>Họ và tên</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>{parsed.rows.slice(0, 6).map(r => <Table.Tr key={r.code}><Table.Td className="num">{r.code}</Table.Td><Table.Td>{r.name}</Table.Td></Table.Tr>)}</Table.Tbody>
            </Table>
            <Checkbox label="Thay thế toàn bộ (xóa cán bộ không có trong file)" checked={replace} onChange={e => setReplace(e.currentTarget.checked)} />
            <Group>
              <Button loading={busy} disabled={!parsed.rows.length} leftSection={<Upload size={16} />} onClick={doImport}>Nạp {parsed.rows.length} cán bộ</Button>
              <Button variant="default" onClick={() => setParsed(null)}>Hủy</Button>
            </Group>
          </Stack>
        )}
      </Card>

      <Card p={0}>
        <Box p="md">
          <Title order={4} mb="sm">Tra cứu cán bộ</Title>
          <form onSubmit={e => { e.preventDefault(); loadList(q); }}>
            <TextInput size="sm" placeholder="Mã hoặc họ tên" value={q} onChange={e => setQ(e.currentTarget.value)} leftSection={<Search size={16} />} />
          </form>
        </Box>
        <ScrollArea h="52vh" type="auto">
          <Table striped highlightOnHover stickyHeader horizontalSpacing="md">
            <Table.Thead><Table.Tr><Table.Th>Mã CB</Table.Th><Table.Th>Họ và tên</Table.Th><Table.Th>Bình chọn</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {list.map(s => (
                <Table.Tr key={s.staff_code}>
                  <Table.Td className="num">{s.staff_code}</Table.Td><Table.Td>{s.full_name}</Table.Td>
                  <Table.Td>{s.voted_at ? <Badge color="green" variant="light">{fmtDateTime(s.voted_at)}</Badge> : <Badge color="gray" variant="light">Chưa</Badge>}</Table.Td>
                </Table.Tr>
              ))}
              {!list.length && <Table.Tr><Table.Td colSpan={3}><Text ta="center" c="dimmed" py="lg">Không có dữ liệu.</Text></Table.Td></Table.Tr>}
            </Table.Tbody>
          </Table>
        </ScrollArea>
        <Text size="xs" c="dimmed" p="sm">Hiển thị tối đa 300 dòng — dùng ô tìm để lọc.</Text>
      </Card>
    </SimpleGrid>
  );
}

/* ------------------------------ TIỆN ÍCH ------------------------------ */
const CODE_RE = /^[0-9A-Z._-]{2,30}$/;

export function normalizeRows(raw) {
  const out = new Map(); const errors = []; let dupes = 0;
  raw.forEach((r, i) => {
    const line = i + 1;
    const code = String(r?.[0] ?? '').replace(/\s/g, '').toUpperCase().replace(/\.0$/, '');
    const name = String(r?.[1] ?? '').replace(/\s+/g, ' ').trim();
    if (!code && !name) return;
    if (i === 0 && /m[ãa]/i.test(String(r?.[0] ?? '')) && !CODE_RE.test(code)) return; // dòng tiêu đề
    if (!CODE_RE.test(code)) return errors.push({ line, reason: `mã "${r?.[0] ?? ''}" không hợp lệ` });
    if (!name) return errors.push({ line, reason: `mã ${code} thiếu họ tên` });
    if (name.length > 120) return errors.push({ line, reason: 'họ tên quá dài' });
    if (out.has(code)) dupes++;
    out.set(code, { code, name });
  });
  return { rows: [...out.values()], errors, dupes };
}

export function parseCsv(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split('\n')[0];
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = []; let cur = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur.replace(/\r$/, '')); rows.push(row); }
  return rows;
}

function downloadCsv(name, header, rows) {
  const esc = v => { const s = String(v ?? ''); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const blob = new Blob(['﻿' + [header, ...rows].map(r => r.map(esc).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
