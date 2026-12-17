@echo off
setlocal
cd /d "%~dp0"
echo === YouTube Ripper setup ===

where python >nul 2>nul
if errorlevel 1 (
  echo Installing Python 3.12...
  winget install -e --id Python.Python.3.12 --source winget --scope user --accept-package-agreements --accept-source-agreements
  echo.
  echo Python was installed. Close this window and run Setup.bat again.
  pause
  exit /b
)

where ffmpeg >nul 2>nul
if errorlevel 1 (
  echo Installing FFmpeg...
  winget install -e --id Gyan.FFmpeg --source winget --accept-package-agreements --accept-source-agreements
)

if not exist ".venv\Scripts\python.exe" (
  echo Creating private Python environment...
  python -m venv .venv
)

".venv\Scripts\python.exe" -m pip install --upgrade pip
".venv\Scripts\python.exe" -m pip install --upgrade -r requirements.txt

echo.
echo Setup finished. Double-click Run_ripper.bat to start.
pause
