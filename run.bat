@echo off
setlocal EnableDelayedExpansion

:: Navigate to workspace root (supports paths with spaces)
cd /d "%~dp0"

echo ============================================================================
echo   OSINT Cyber Threat ^& Geo-Intelligence Platform - Background Runner
echo ============================================================================
echo.

:: 1. Ensure .env file exists
if not exist ".env" (
    if exist ".env.example" (
        copy /Y ".env.example" ".env" >nul
        echo [INFO] Created .env from .env.example
    )
)

:: 2. Ensure logs directory exists
if not exist "logs" mkdir "logs"

:: 3. Stop any existing processes listening on ports 4000 (API) and 3002 (Web)
echo [1/3] Checking and freeing ports 4000 and 3002...
for %%P in (4000 3002) do (
    for /f "tokens=5" %%A in ('netstat -ano ^| findstr /R /C:":%%P .*LISTENING"') do (
        if not "%%A"=="0" (
            echo       - Stopping previous process PID %%A on port %%P...
            taskkill /F /PID %%A >nul 2>&1
        )
    )
)

:: 4. Set NODE_PATH for pnpm workspace resolution and start Backend API (Port 4000)
echo [2/3] Starting Backend API Server in background (Port 4000)...
set "NODE_PATH=%~dp0node_modules\.pnpm\node_modules"
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath 'node.exe' -ArgumentList 'node_modules\tsx\dist\cli.mjs','src/main.ts' -WorkingDirectory '%~dp0apps\api' -RedirectStandardOutput '%~dp0logs\api.out.log' -RedirectStandardError '%~dp0logs\api.err.log' -WindowStyle Hidden"

:: 5. Start Frontend Web Dashboard (Next.js - Port 3002) in background
echo [3/3] Starting Frontend Web Dashboard in background (Port 3002)...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath 'node.exe' -ArgumentList 'node_modules\next\dist\bin\next','dev','-p','3002' -WorkingDirectory '%~dp0apps\web' -RedirectStandardOutput '%~dp0logs\web.out.log' -RedirectStandardError '%~dp0logs\web.err.log' -WindowStyle Hidden"

:: 6. Wait and verify both servers are listening
echo.
echo Waiting for background servers to initialize...
set /a RETRIES=0
set API_UP=0
set WEB_UP=0

:WAIT_LOOP
set /a RETRIES+=1
ping 127.0.0.1 -n 3 >nul

netstat -ano | findstr /R /C:":4000 .*LISTENING" >nul 2>&1
if !errorlevel! equ 0 set API_UP=1

netstat -ano | findstr /R /C:":3002 .*LISTENING" >nul 2>&1
if !errorlevel! equ 0 set WEB_UP=1

if !API_UP! equ 1 if !WEB_UP! equ 1 goto READY
if !RETRIES! lss 15 goto WAIT_LOOP

:READY
echo.
echo ============================================================================
if !API_UP! equ 1 (
    echo   [OK] Backend API Server   : http://localhost:4000/api/v1
    echo   [OK] Swagger API Docs     : http://localhost:4000/api/docs
) else (
    echo   [WARN] Backend API still starting - check logs\api.err.log
)

if !WEB_UP! equ 1 (
    echo   [OK] Web Dashboard UI     : http://localhost:3002
) else (
    echo   [WARN] Web Dashboard still starting - check logs\web.err.log
)
echo ----------------------------------------------------------------------------
echo   Background logs:
echo   - API : logs\api.out.log , logs\api.err.log
echo   - Web : logs\web.out.log , logs\web.err.log
echo ============================================================================
echo.
endlocal
exit /b 0
