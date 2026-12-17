@echo off
cd /d "%~dp0"
REM Needs Tor Browser open (SOCKS proxy on port 9150)
".venv\Scripts\python.exe" youtube-ripper.py -tor
pause
