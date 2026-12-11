@echo off
title Streamy-Tool - Installer
color 0B
cd /d "%~dp0"
echo =========================================
echo    Streamy-Tool - First Time Setup
echo =========================================
echo.

echo [1/4] Checking Python...
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found. Install Python 3.10+ first.
    pause
    exit /b 1
)

echo [2/4] Creating backend venv + installing packages...
cd backend
if not exist venv (
    python -m venv venv
)
call venv\Scripts\activate.bat
pip install -r requirements.txt
call venv\Scripts\deactivate.bat
cd ..

echo [3/4] Installing frontend packages...
cd frontend
call npm install
cd ..

echo [4/4] Creating .env.local if missing...
if not exist frontend\.env.local (
    > frontend\.env.local echo NEXT_PUBLIC_API_URL=http://127.0.0.1:8100
)

echo.
set /p OMNI_CHOICE=Install OmniVoice local GPU TTS? (Y/N): 
if /i "%OMNI_CHOICE%"=="Y" (
    echo [5/5] Installing OmniVoice ^(torch cu126 for GTX 10xx^)...
    cd omnivoice
    if not exist venv (
        python -m venv venv
    )
    call venv\Scripts\activate.bat
    python -m pip install --upgrade pip >nul
    pip install -r requirements-omnivoice.txt
    call venv\Scripts\deactivate.bat
    cd ..
)

echo.
echo =========================================
echo    Setup Complete! Run start.bat next.
echo =========================================
pause