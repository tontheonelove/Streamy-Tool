@echo off
setlocal EnableExtensions
title Streamy-Tool Launcher
color 0A
cd /d "%~dp0"

echo.
echo  ============================================
echo     Streamy-Tool  -  One-Click Launcher
echo     Production Mode: build + start
echo  ============================================
echo.

rem -- Description: ตรวจ prerequisite ก่อนรัน --
if not exist backend\venv (
    echo  [ERROR] backend\venv not found. Run install.bat first.
    pause
    exit /b 1
)
if not exist frontend\node_modules (
    echo  [ERROR] frontend\node_modules not found. Run install.bat first.
    pause
    exit /b 1
)
if not exist frontend\.env.local (
    > frontend\.env.local echo NEXT_PUBLIC_API_URL=http://127.0.0.1:8100
)

rem -- Description: ปิดเซิร์ฟเวอร์ Streamy ตัวเดิม (กันไฟล์ .next ถูกล็อกตอน build ซ้ำ) --
taskkill /fi "WINDOWTITLE eq Streamy-OmniVoice*" /t /f >nul 2>&1
taskkill /fi "WINDOWTITLE eq Streamy-Backend*"  /t /f >nul 2>&1
taskkill /fi "WINDOWTITLE eq Streamy-Frontend*" /t /f >nul 2>&1

rem -- Description: เปิด OmniVoice local TTS ถ้าติดตั้งไว้ (โหลดโมเดลขนานกับ build) --
if exist "omnivoice\venv\Scripts\activate.bat" (
    echo  [0/4] Starting OmniVoice local TTS (port 8101)...
    start "Streamy-OmniVoice" /D "%~dp0omnivoice" cmd /k run_omnivoice.bat
)

rem -- Description: [1/4] Build frontend แบบ production ทุกครั้งก่อนเปิด --
echo  [1/4] Building frontend (production)... may take 30-60s
pushd frontend
call npm run build
if errorlevel 1 (
    popd
    echo.
    echo  [ERROR] Build failed - servers NOT started.
    echo          Fix the error above, then run start.bat again.
    pause
    exit /b 1
)
popd
echo    [OK] Build complete.
echo.

echo  [2/4] Starting FastAPI Backend  (port 8100)...
start "Streamy-Backend" cmd /k "cd backend && call venv\Scripts\activate.bat && uvicorn app.main:app --host 127.0.0.1 --port 8100"

echo  [3/4] Starting Next.js Frontend (port 3000, production)...
start "Streamy-Frontend" cmd /k "cd frontend && npm start"

echo  [4/4] Waiting for servers to be ready...
call :wait_ready "http://127.0.0.1:8100/api/health" 45 "Backend"
call :wait_ready "http://localhost:3000" 90 "Frontend"
if exist "omnivoice\venv\Scripts\activate.bat" call :wait_ready "http://127.0.0.1:8101/health" 90 "OmniVoice"

rem -- Description: เปิดเบราว์เซอร์อัตโนมัติเมื่อ Frontend พร้อมจริง (เปิดเฉพาะ Dashboard) --
echo.
echo  Opening browser: http://localhost:3000
start "" "http://localhost:3000"

echo.
echo  ============================================
echo     Dashboard  : http://localhost:3000
echo     OBS Overlay: http://localhost:3000/overlay
echo     (Overlay URL goes in OBS Browser Source only)
echo  ============================================
echo.
echo  Launcher closes in 5s... (servers keep running)
timeout /t 5 /nobreak >nul
exit /b 0

rem -- Description: subroutine รอให้ URL ตอบกลับจริง สูงสุด max วินาที --
:wait_ready
set "url=%~1"
set /a max=%~2
set "label=%~3"
powershell -NoProfile -Command "$u='%url%'; for($i=0;$i -lt %max%;$i++){ try{ $r=Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 2; if($r.StatusCode -lt 500){ exit 0 } }catch{}; Start-Sleep -Milliseconds 800 }; exit 1" >nul 2>&1
if errorlevel 1 (
    echo    [WARN] %label% not ready yet - opening browser anyway.
) else (
    echo    [OK] %label% ready.
)
exit /b 0