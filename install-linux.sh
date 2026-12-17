#!/usr/bin/env bash
# Installs the paste-a-link Video Downloader on Pop!_OS / Ubuntu.
# Run:  curl -fsSL https://raw.githubusercontent.com/CFtheitguy/cftheitguy.github.io/youtube-ripper/install-linux.sh | bash
set -euo pipefail

APP_DIR="$HOME/youtube-ripper"
RAW="https://raw.githubusercontent.com/CFtheitguy/cftheitguy.github.io/youtube-ripper"

SUDO=""
[ "$(id -u)" -ne 0 ] && SUDO="sudo"

echo "==> Installing system packages (may ask for your password)..."
$SUDO apt-get update -qq
$SUDO apt-get install -y -qq python3 python3-venv ffmpeg curl unzip

echo "==> Installing Deno (YouTube needs it)..."
if ! command -v deno >/dev/null 2>&1 && [ ! -x "$HOME/.deno/bin/deno" ]; then
  case "$(uname -m)" in
    aarch64|arm64) DENO_ARCH="aarch64" ;;
    *) DENO_ARCH="x86_64" ;;
  esac
  mkdir -p "$HOME/.deno/bin"
  tmp="$(mktemp -d)"
  curl -fL --progress-bar --connect-timeout 20 -o "$tmp/deno.zip" "https://github.com/denoland/deno/releases/latest/download/deno-${DENO_ARCH}-unknown-linux-gnu.zip"
  unzip -q -o "$tmp/deno.zip" -d "$HOME/.deno/bin"
  chmod +x "$HOME/.deno/bin/deno"
  rm -rf "$tmp"
fi

echo "==> Downloading Video Downloader to $APP_DIR..."
mkdir -p "$APP_DIR"
curl -fsSL -o "$APP_DIR/web-ripper.py" "$RAW/web-ripper.py"

echo "==> Setting up Python environment..."
python3 -m venv "$APP_DIR/.venv"
"$APP_DIR/.venv/bin/python" -m pip install --quiet --upgrade pip "yt-dlp[default]"

cat > "$APP_DIR/run.sh" <<'EOF'
#!/usr/bin/env bash
cd "$(dirname "$0")"
export PATH="$HOME/.deno/bin:$PATH"
echo "Checking for yt-dlp updates..."
.venv/bin/python -m pip install --quiet --upgrade "yt-dlp[default]" || true
.venv/bin/python web-ripper.py
EOF
chmod +x "$APP_DIR/run.sh"

mkdir -p "$HOME/.local/share/applications"
cat > "$HOME/.local/share/applications/video-downloader.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Video Downloader
Comment=Paste a link, get the video or MP3
Exec=$APP_DIR/run.sh
Icon=video-x-generic
Terminal=true
Categories=AudioVideo;Network;
EOF

echo
echo "Done! Open 'Video Downloader' from your app menu (Super key, then type Video),"
echo "or run: $APP_DIR/run.sh"
