@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0local-down.ps1" %*
endlocal
