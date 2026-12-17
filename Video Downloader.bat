@echo off
setlocal
cd /d "%~dp0"
title Video Downloader - keep this window open

if not exist "web-ripper.py" (
  echo web-ripper.py is missing. Put it in the same folder as this file:
  echo %~dp0
  pause
  exit /b
)

if exist ".venv\Scripts\python.exe" goto run

echo First run: setting things up, this takes a few minutes...
set "PY312=%LocalAppData%\Programs\Python\Python312\python.exe"
set "PY="

rem "where python" can find the Microsoft Store shortcut, so test that Python really runs
python -c "import sys" >nul 2>nul && set "PY=python"
if not defined PY py -3 -c "import sys" >nul 2>nul && set "PY=py -3"
if not defined PY if exist "%PY312%" set "PY="%PY312%""
if defined PY goto ffmpeg

echo Installing Python 3.12...
winget install -e --id Python.Python.3.12 --source winget --scope user --accept-package-agreements --accept-source-agreements
if exist "%PY312%" (
  set "PY="%PY312%""
  goto ffmpeg
)
echo.
echo Python could not be installed automatically.
echo Install it from https://www.python.org/downloads/ ^(tick "Add python.exe to PATH"^),
echo then double-click Video Downloader again.
pause
exit /b

:ffmpeg
ffmpeg -version >nul 2>nul
if errorlevel 1 (
  echo Installing FFmpeg...
  winget install -e --id Gyan.FFmpeg --source winget --accept-package-agreements --accept-source-agreements
)

echo Creating private Python environment...
%PY% -m venv .venv
if not exist ".venv\Scripts\python.exe" (
  echo Could not create the Python environment.
  pause
  exit /b
)
".venv\Scripts\python.exe" -m pip install --upgrade pip termcolor

:run
rem YouTube needs Deno (a JavaScript runtime) for yt-dlp to work
deno --version >nul 2>nul
if errorlevel 1 if not exist "%UserProfile%\.deno\bin\deno.exe" if not exist "%LocalAppData%\Microsoft\WinGet\Links\deno.exe" (
  echo Installing Deno, needed for YouTube...
  winget install -e --id DenoLand.Deno --source winget --accept-package-agreements --accept-source-agreements
)
echo Checking for yt-dlp updates...
".venv\Scripts\python.exe" -m pip install --upgrade --quiet "yt-dlp[default]"
rem pick up FFmpeg if it was just installed in this window
set "PATH=%PATH%;%LocalAppData%\Microsoft\WinGet\Links;%UserProfile%\.deno\bin"
".venv\Scripts\python.exe" web-ripper.py
pause
