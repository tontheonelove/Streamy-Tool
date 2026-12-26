@echo off
title Streamy-Tool Stopper
echo Stopping Streamy-Tool servers...

rem -- Description: /T = kill ทั้ง process tree (cmd + python/node ลูก) กัน port ค้าง --
taskkill /fi "WINDOWTITLE eq Streamy-Backend*"  /t /f >nul 2>&1
taskkill /fi "WINDOWTITLE eq Streamy-Frontend*" /t /f >nul 2>&1
taskkill /fi "WINDOWTITLE eq Drama-3 Thai Service*" /t /f >nul 2>&1
taskkill /im uvicorn.exe /f >nul 2>&1
taskkill /im audiocpp_server.exe /f >nul 2>&1

echo Done. All servers stopped.
timeout /t 2 /nobreak >nul
exit /b 0