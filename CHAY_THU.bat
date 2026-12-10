@echo off
rem Chay thu web binh chon Gala 2026 tren may nay (khong can Docker).
rem Yeu cau: Node.js 20 tro len (https://nodejs.org, ban LTS).
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] Chua cai Node.js. Tai ban LTS tai https://nodejs.org roi chay lai file nay.
  pause
  exit /b 1
)

if not exist ".env" (
  echo Tao file .env cho ban chay thu...
  > .env echo VITE_SUPABASE_URL=http://127.0.0.1:54321
  >> .env echo VITE_SUPABASE_ANON_KEY=khoa-thu-local
  >> .env echo VITE_ADMIN_PATH=/btc
  >> .env echo VITE_PUBLIC_VOTE_URL=
)

if not exist "node_modules" (
  echo Cai thu vien lan dau, mat khoang 1-3 phut...
  call npm install
  if errorlevel 1 (
    echo [LOI] npm install that bai. Kiem tra mang/proxy roi chay lai.
    pause
    exit /b 1
  )
)

echo Mo may chu du lieu thu (cong 54321)...
start "Gala - may chu thu" cmd /k "node scripts/may-chu-thu.mjs"
timeout /t 4 /nobreak >nul

echo Mo trang web (cong 5173)...
start "Gala - web" cmd /k "npx vite --host 0.0.0.0 --port 5173"
timeout /t 5 /nobreak >nul

start "" http://localhost:5173
start "" http://localhost:5173/btc
echo.
echo Da mo trinh duyet:
echo   Khan gia : http://localhost:5173
echo   BTC      : http://localhost:5173/btc   (toannh3 / Bidv@102)
echo   Man chieu: http://localhost:5173/man-chieu
echo Muon tat: dong 2 cua so den "Gala - may chu thu" va "Gala - web".
pause
