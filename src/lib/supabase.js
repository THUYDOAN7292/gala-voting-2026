import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && key ? createClient(url, key) : null;

export const ADMIN_PATH = (import.meta.env.VITE_ADMIN_PATH || '/btc').replace(/\/+$/, '') || '/btc';
export const SCREEN_PATH = '/man-chieu';

export function voteUrl() {
  return import.meta.env.VITE_PUBLIC_VOTE_URL || window.location.origin + '/';
}

/** Gọi RPC; ném lỗi có message tiếng Việt khi mất mạng / lỗi máy chủ */
export async function rpc(fn, args) {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) {
    const msg = /fetch|network/i.test(error.message)
      ? 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.'
      : error.message;
    throw new Error(msg);
  }
  return data;
}
