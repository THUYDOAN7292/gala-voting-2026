// Mã thiết bị ngẫu nhiên, lưu trong trình duyệt. Dùng để:
// - giới hạn 1 phiếu / thiết bị
// - khóa tạm thiết bị nhập sai mã nhiều lần
const KEY = 'gala2026.device';

export function getDeviceId() {
  let id = localStorage.getItem(KEY);
  if (!id || !/^[A-Za-z0-9-]{16,64}$/.test(id)) {
    id = crypto.randomUUID ? crypto.randomUUID()
      : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(KEY, id);
  }
  return id;
}

const DONE = 'gala2026.done';
export const saveDone = (v) => localStorage.setItem(DONE, JSON.stringify(v));
export const loadDone = () => { try { return JSON.parse(localStorage.getItem(DONE)); } catch { return null; } };
export const clearDone = () => localStorage.removeItem(DONE);
