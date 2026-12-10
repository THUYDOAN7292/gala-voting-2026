import { createTheme } from '@mantine/core';

// Theme Mantine theo nhận diện BIDV (màu lấy từ logo). Chi tiết: docs/QUY_CHUAN_THUONG_HIEU.md
// Mỗi bảng màu 10 sắc độ, nhạt → đậm. Sắc độ chính: bidv[6] = #006B68, gold[5] = #FFC62F.
export const theme = createTheme({
  primaryColor: 'bidv',
  primaryShade: 6,
  colors: {
    bidv: ['#E6F3F2', '#CCE6E5', '#99CDCB', '#66B4B1', '#339B97', '#1A8582', '#006B68', '#00524F', '#003F3D', '#00302F'],
    gold: ['#FFF8E5', '#FFEFC2', '#FFE7A3', '#FFDC70', '#FFD24D', '#FFC62F', '#E0A800', '#B38300', '#8A6500', '#5C4300'],
  },
  black: '#1F2A2A',
  fontFamily: 'Roboto, "Segoe UI", Arial, sans-serif',
  fontFamilyMonospace: 'ui-monospace, Consolas, monospace',
  headings: { fontFamily: 'Roboto, "Segoe UI", Arial, sans-serif', fontWeight: '700' },
  defaultRadius: 'md',
  cursorType: 'pointer',
  components: {
    Button: { defaultProps: { size: 'md' } },
    TextInput: { defaultProps: { size: 'md' } },
    PasswordInput: { defaultProps: { size: 'md' } },
    Card: { defaultProps: { withBorder: true, shadow: 'xs', radius: 'md', padding: 'lg' } },
    Paper: { defaultProps: { radius: 'md' } },
    Badge: { defaultProps: { radius: 'sm' } },
    Modal: { defaultProps: { centered: true, radius: 'md', overlayProps: { backgroundOpacity: 0.55, blur: 2 } } },
  },
});
