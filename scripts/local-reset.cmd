@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0local-reset.ps1" %*
endlocal
