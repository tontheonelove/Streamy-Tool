@echo off
title Streamy-OmniVoice
cd /d "%~dp0"
call venv\Scripts\activate.bat
set USE_HUB_KERNELS=0

:loop
python server.py
if "%ERRORLEVEL%"=="42" (
    echo [watchdog] VRAM cleanup - restarting OmniVoice...
    timeout /t 2 /nobreak >nul
    goto loop
)
pause