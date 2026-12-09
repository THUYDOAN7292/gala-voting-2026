
import { createInterface } from 'node:readline/promises';

const rl = createInterface({
  input: process.stdin,
  output: process.stdout
});

try {
  const key = await rl.question('Nhap Secret key: ');
  const password = await rl.question('Nhap mat khau moi: ');

  const response = await fetch(
    'https://xhglawuqofzbylkihdce.supabase.co/auth/v1/admin/users/de277477-d2d7-40bc-885f-1dddc97369e7',
    {
      method: 'PUT',
      headers: {
        'apikey': key,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ password })
    }
  );

  const result = await response.json();

  if (response.ok) {
    console.log('CAP NHAT MAT KHAU THANH CONG!');
    console.log('Email:', result.email);
  } else {
    console.log('LOI:', result.message || JSON.stringify(result));
  }
} catch (error) {
  console.log('LOI:', error.message);
} finally {
  rl.close();
}
