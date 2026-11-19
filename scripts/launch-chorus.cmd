@echo off
setlocal
set "ROOT=%~dp0.."
cd /d "%ROOT%"

echo [Chorus] building...
call pnpm build
if errorlevel 1 goto :failed

echo [Chorus] ensuring chorusd supervisor...
node "%ROOT%\scripts\chorusd-supervisor.mjs" --ensure
if errorlevel 1 goto :failed

if /I "%~1"=="--no-electron" exit /b 0

echo [Chorus] opening desktop shell...
start "" "%ROOT%\node_modules\.bin\electron.cmd" . --no-sandbox --disable-features=CalculateNativeWinOcclusion
exit /b 0

:failed
echo [Chorus] startup failed. See .chorus\daemon\chorusd.log and .chorus\daemon\supervisor.log
pause
exit /b 1
