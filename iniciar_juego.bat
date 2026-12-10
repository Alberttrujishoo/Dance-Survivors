@echo off
setlocal
cd /d "%~dp0"
set "PORT=8080"
set "URL=http://127.0.0.1:%PORT%/"

where python >nul 2>nul
if errorlevel 1 (
  echo.
  echo No se encontro Python. Instala Python 3 desde https://www.python.org/
  echo.
  pause
  exit /b 1
)

powershell -NoProfile -Command "try { $c = New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1', %PORT%); $c.Close(); exit 0 } catch { exit 1 }"
if %errorlevel% equ 0 (
  start "" "%URL%"
  exit /b 0
)

start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Milliseconds 900; Start-Process '%URL%'"
echo Iniciando Dance Survivors en %URL%
echo Manten esta ventana abierta mientras juegas. Pulsa Ctrl+C para detener el servidor.
echo.
python -m http.server %PORT% --bind 127.0.0.1
pause
