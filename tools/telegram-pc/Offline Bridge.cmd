@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
set "NODE_OPTIONS="
set "NODE_DEBUG="
set "NODE_EXTRA_CA_CERTS="
set "SSLKEYLOGFILE="
set "NODE_TLS_REJECT_UNAUTHORIZED="
set "CODEX_HOME=%LOCALAPPDATA%\ZokeHQ\TelegramPC\planner"
set "CLI="
for /f "usebackq delims=" %%C in (`powershell.exe -NoProfile -Command "$c=Get-Command codex.exe -ErrorAction SilentlyContinue; if($c){$c.Source}else{Join-Path (Get-AppxPackage OpenAI.Codex).InstallLocation 'app\resources\codex.exe'}"`) do set "CLI=%%C"
if not exist "%CLI%" goto missing
echo Offline Bridge - Engineering
echo C  Offline CLI check
echo L  Sign in to dedicated Codex profile online
echo S  Set up Telegram online
echo R  Run live bridge
echo P  Probe tools in disconnected Windows Sandbox
echo Q  Quit
choice /C CLSRPQ /N
if errorlevel 6 exit /b
if errorlevel 5 goto probe
if errorlevel 4 goto run
if errorlevel 3 goto setup
if errorlevel 2 goto login
if errorlevel 1 node main.mjs check "%CLI%"
goto end
:login
if not exist "%CODEX_HOME%" mkdir "%CODEX_HOME%"
cd /d "%CODEX_HOME%" || exit /b 1
"%CLI%" login
goto end
:setup
node main.mjs setup "%CLI%"
goto end
:run
node main.mjs run "%CLI%"
goto end
:probe
node disconnected.mjs "%CLI%"
goto end
:missing
echo Codex executable unavailable.
:end
pause
