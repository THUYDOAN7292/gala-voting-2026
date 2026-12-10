import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { MantineProvider, Container, Alert } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { ModalsProvider } from '@mantine/modals';
import '@fontsource/roboto/vietnamese-400.css';
import '@fontsource/roboto/vietnamese-500.css';
import '@fontsource/roboto/vietnamese-700.css';
import '@fontsource/roboto/latin-400.css';
import '@fontsource/roboto/latin-500.css';
import '@fontsource/roboto/latin-700.css';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import '@mantine/dropzone/styles.css';
import './styles/tokens.css';
import './styles/app.css';
import { theme } from './theme.js';
import { supabase, ADMIN_PATH, SCREEN_PATH } from './lib/supabase.js';
import { BrandHeader } from './components/ui.jsx';
import Vote from './pages/Vote.jsx';

// BTC & màn chiếu tách gói riêng → điện thoại khán giả tải nhẹ hơn
const Admin = lazy(() => import('./pages/Admin.jsx'));
const Screen = lazy(() => import('./pages/Screen.jsx'));

function Route() {
  if (!supabase) {
    return (
      <>
        <BrandHeader />
        <Container size="sm" py="xl">
          <Alert color="orange" title="Chưa cấu hình kết nối">
            Tạo file .env từ .env.example và điền VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY.
          </Alert>
        </Container>
      </>
    );
  }
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === ADMIN_PATH) return <Suspense fallback={null}><Admin /></Suspense>;
  if (path === SCREEN_PATH) return <Suspense fallback={null}><Screen /></Suspense>;
  return <Vote />;
}

createRoot(document.getElementById('root')).render(
  <MantineProvider theme={theme} defaultColorScheme="light">
    <ModalsProvider labels={{ confirm: 'Đồng ý', cancel: 'Hủy' }}>
      <Notifications position="top-center" />
      <Route />
    </ModalsProvider>
  </MantineProvider>
);
