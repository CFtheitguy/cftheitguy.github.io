@echo off
cd /d "%~dp0"
REM One URL per line in URL_LIST.txt
".venv\Scripts\python.exe" youtube-ripper.py -file URL_LIST.txt
pause
