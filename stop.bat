@echo off
title Streamy-Tool - Stop
color 0C
echo Stopping Streamy-Tool Backend...
taskkill /F /T /FI "WINDOWTITLE eq ChatTTS-Backend*" >nul 2>&1
echo Stopping Streamy-Tool Frontend...
taskkill /F /T /FI "WINDOWTITLE eq ChatTTS-Frontend*" >nul 2>&1
echo Done.
timeout /t 2 /nobreak >nul