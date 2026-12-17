# Windows setup

Based on [noarche/youtube-ripper](https://github.com/noarche/youtube-ripper) (GPL-3.0). The prebuilt `youtube-ripper.exe` is left out on purpose; this runs the Python script instead.

1. Double-click `Setup.bat`. It installs Python 3.12 and FFmpeg with winget if missing, then installs yt-dlp and termcolor into a private `.venv`.
2. If it had to install Python, close the window and run `Setup.bat` again.
3. Double-click `Run_ripper.bat`. Files land in `downloads-video`, `downloads-audio` and `downloads-stream`.

Paste-a-link page:
- Double-click `Video Downloader.bat`. A page opens in your browser: paste a link, pick Video or Audio, click Download, and the file arrives in your browser's Downloads. Keep the black window open while you use it.

Other launchers:
- `Run_ripper URL LIST.bat` downloads every URL in `URL_LIST.txt` (one per line).
- `Run_ripperTor.bat` routes through Tor; Tor Browser must be open (port 9150).
- `Update yt-dlp.bat` updates yt-dlp. Run it when downloads start failing.
