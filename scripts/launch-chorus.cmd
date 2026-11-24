@echo off
setlocal
set "ROOT=%~dp0.."
cd /d "%ROOT%"

set "SKIP_BUILD="
if /I "%~1"=="--no-build" set "SKIP_BUILD=1" & shift
if defined SKIP_BUILD goto :ensure

echo [Chorus] building...
call pnpm build
if errorlevel 1 goto :failed

:ensure
echo [Chorus] ensuring chorusd...
node "%ROOT%\dist\daemon\main.js" --ensure
if errorlevel 1 goto :failed

if /I "%~1"=="--no-electron" exit /b 0

if not exist "%ROOT%\node_modules\electron\dist\electron.exe" (
  echo [Chorus] installing Electron binary...
  node "%ROOT%\node_modules\electron\install.js"
  if errorlevel 1 goto :failed
)

rem DSH / harness shells may inject ELECTRON_RUN_AS_NODE=1. If inherited,
rem electron.exe runs dist/desktop/main.js as plain Node instead of opening a
rem window. Clear it for the desktop child only; do not change the caller env.
set "ELECTRON_RUN_AS_NODE="
set "ELECTRON_NO_ATTACH_CONSOLE=1"

echo [Chorus] opening desktop shell...
start "" "%ROOT%\node_modules\electron\dist\electron.exe" . --no-sandbox --disable-features=CalculateNativeWinOcclusion
exit /b 0

:failed
echo [Chorus] startup failed. See .chorus\daemon\chorusd.log
pause
exit /b 1
