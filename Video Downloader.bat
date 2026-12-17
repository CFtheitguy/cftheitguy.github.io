@echo off
cd /d "%~dp0"
title Video Downloader - keep this window open

if not exist "web-ripper.py" (
  echo web-ripper.py is missing. Put it in the same folder as this file:
  echo %~dp0
  pause
  exit /b
)

if not exist ".venv\Scripts\python.exe" (
  echo First run: setting things up, this takes a minute...
  where python >nul 2>nul
  if errorlevel 1 (
    echo Installing Python...
    winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements
    echo.
    echo Python installed. Close this window and double-click Video Downloader again.
    pause
    exit /b
  )
  where ffmpeg >nul 2>nul
  if errorlevel 1 winget install -e --id Gyan.FFmpeg --accept-package-agreements --accept-source-agreements
  python -m venv .venv
  ".venv\Scripts\python.exe" -m pip install --upgrade yt-dlp termcolor
)

".venv\Scripts\python.exe" web-ripper.py
pause
