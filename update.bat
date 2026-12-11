@echo off
setlocal EnableDelayedExpansion
title Streamy Tool - Updater
cd /d "%~dp0"

echo ==========================================
echo   Streamy Tool - Updater
echo ==========================================
echo.

REM Description: [1/7] Pre-flight checks (git, repo, folders, npm)
echo [1/7] Checking requirements...

where git >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Git not found. Install from https://git-scm.com/download/win
    goto :fail
)

if not exist ".git" (
    echo [ERROR] This folder is not a git repository.
    echo         If you downloaded a ZIP, please clone instead:
    echo         git clone https://github.com/tontheonelove/streamy-tool.git
    goto :fail
)

if not exist "backend" (
    echo [ERROR] backend folder not found. Run this file from the project root.
    goto :fail
)

if not exist "frontend" (
    echo [ERROR] frontend folder not found. Run this file from the project root.
    goto :fail
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm not found. Install Node.js 18+ from https://nodejs.org
    goto :fail
)

set BEFORE=
for /f "delims=" %%i in ('git rev-parse HEAD 2^>nul') do set BEFORE=%%i

REM Description: [2/7] Stop running servers (file locks on Windows)
echo [2/7] Stopping running servers...
echo         Note: other Node.js apps will also be closed.
taskkill /fi "WINDOWTITLE eq Streamy-OmniVoice*" /t /f >nul 2>&1
taskkill /fi "WINDOWTITLE eq Streamy-Backend*" /t /f >nul 2>&1
taskkill /fi "WINDOWTITLE eq Streamy-Frontend*" /t /f >nul 2>&1
taskkill /im uvicorn.exe /f >nul 2>&1
taskkill /im node.exe /f >nul 2>&1
timeout /t 2 /nobreak >nul

REM Description: [3/7] Backup user data (features.json, presets, SFX files)
echo [3/7] Backing up your data...
set BACKUP_DIR=%TEMP%\streamy-update-backup-%RANDOM%%RANDOM%
set HAS_BACKUP=0
if exist "backend\data" (
    xcopy "backend\data" "%BACKUP_DIR%" /E /I /Y /Q >nul
    set HAS_BACKUP=1
    echo         Backup: %BACKUP_DIR%
)

REM Description: [4/7] Pull latest code (auto-stash local changes first)
echo [4/7] Downloading latest version from GitHub...
set STASHED=0
git status --porcelain > "%TEMP%\st-update-status.txt" 2>nul
for %%A in ("%TEMP%\st-update-status.txt") do set STATUS_SIZE=%%~zA
if not "!STATUS_SIZE!"=="0" (
    echo         Local changes detected - stashing before update...
    git stash push -u -m "streamy-update-autostash" >nul
    set STASHED=1
)
del "%TEMP%\st-update-status.txt" >nul 2>&1

git pull origin main
if errorlevel 1 (
    echo [ERROR] git pull failed. Check your internet connection.
    if "!STASHED!"=="1" git stash pop >nul 2>&1
    goto :restore_and_fail
)

if "!STASHED!"=="1" (
    git stash pop >nul 2>&1
    if errorlevel 1 (
        echo [WARN] Could not auto-merge your local changes.
        echo        They are safe in stash. Recover later with: git stash pop
    )
)

REM Description: [5/7] Update backend dependencies (create venv if missing)
echo [5/7] Updating backend dependencies...
pushd backend
if not exist "venv\Scripts\activate.bat" (
    echo         venv missing - creating with Python 3.11...
    py -3.11 -m venv venv
    if errorlevel 1 (
        echo [ERROR] Python 3.11 not found. Install it or run install.bat
        popd
        goto :restore_and_fail
    )
)
call venv\Scripts\activate.bat
python -m pip install --upgrade pip >nul
pip install -r requirements.txt
if errorlevel 1 (
    echo [ERROR] pip install failed.
    popd
    goto :restore_and_fail
)
if exist "venv\Scripts\deactivate.bat" call venv\Scripts\deactivate.bat
popd

REM Description: [5.5/7] Update OmniVoice dependencies (ข้ามถ้าไม่ได้ติดตั้ง)
if exist "omnivoice\venv\Scripts\activate.bat" (
    echo [5.5/7] Updating OmniVoice dependencies...
    pushd omnivoice
    call venv\Scripts\activate.bat
    python -m pip install -r requirements-omnivoice.txt
    if exist "venv\Scripts\deactivate.bat" call venv\Scripts\deactivate.bat
    popd
)

REM Description: [6/7] Update frontend dependencies + ensure .env.local
echo [6/7] Updating frontend dependencies...
pushd frontend
call npm install
if errorlevel 1 (
    echo [ERROR] npm install failed.
    popd
    goto :restore_and_fail
)
if not exist ".env.local" (
    echo NEXT_PUBLIC_API_URL=http://127.0.0.1:8100>.env.local
    echo         Created .env.local
)
popd

REM Description: [7/7] Restore user data + show update summary
echo [7/7] Restoring your data...
if "!HAS_BACKUP!"=="1" (
    xcopy "%BACKUP_DIR%" "backend\data" /E /I /Y /Q >nul
)
if not exist "backend\data\soundboard" mkdir "backend\data\soundboard"

set AFTER=
for /f "delims=" %%i in ('git rev-parse HEAD 2^>nul') do set AFTER=%%i

echo.
echo ==========================================
if "!BEFORE!"=="!AFTER!" (
    echo   Already on the latest version.
) else (
    echo   Update complete!
)
echo ==========================================
echo.
echo   Latest commit:
git log -1 --pretty=format:"    %%h %%s (%%ad)" --date=short
echo.
echo.
echo   Data backup kept at: %BACKUP_DIR%
echo.

set /p RUN_NOW=Start Streamy Tool now? [Y/N]: 
if /i "!RUN_NOW!"=="Y" (
    start "" "%~dp0start.bat"
)

echo.
echo Done.
pause
exit /b 0

:restore_and_fail
if "!HAS_BACKUP!"=="1" (
    echo.
    echo Restoring data backup...
    xcopy "%BACKUP_DIR%" "backend\data" /E /I /Y /Q >nul
)

:fail
echo.
echo Update aborted. Your data is safe.
pause
exit /b 1