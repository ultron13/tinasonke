@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0local-up.ps1" %*
endlocal
