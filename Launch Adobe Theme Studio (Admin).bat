@echo off
setlocal
set "APP_DIR=%~dp0"
if "%APP_DIR:~-1%"=="\" set "APP_DIR=%APP_DIR:~0,-1%"
echo Launching Adobe Theme Studio as Administrator...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -Verb RunAs -WorkingDirectory '%APP_DIR%' -FilePath '%APP_DIR%\node_modules\electron\dist\electron.exe' -ArgumentList '.'"
if errorlevel 1 (
  echo.
  echo Failed to launch. Press any key to close...
  pause >nul
)
