@echo off
setlocal
set "ROOT=%~dp0.."
cd /d "%ROOT%"

echo [Chorus] building...
call pnpm build
if errorlevel 1 goto :failed

echo [Chorus] stopping old chorusd (if any)...
node "%ROOT%\dist\daemon\main.js" --stop
if errorlevel 1 echo [Chorus] no running daemon or stop rejected; continuing.

echo [Chorus] relaunching...
call "%ROOT%\scripts\launch-chorus.cmd" --no-build %*
exit /b %errorlevel%

:failed
echo [Chorus] restart failed. See .chorus\daemon\chorusd.log
pause
exit /b 1
