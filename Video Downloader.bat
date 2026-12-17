@echo off
cd /d "%~dp0"
title Video Downloader - keep this window open
".venv\Scripts\python.exe" web-ripper.py
pause
