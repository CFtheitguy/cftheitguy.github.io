"""Paste-a-link downloader: a small page on this PC (http://127.0.0.1:8765).

Paste a video link, pick Video or Audio, and the finished file downloads
through the browser. Runs only on this computer; nothing is exposed online.
"""
import json
import re
import os
import shutil
import sys
import tempfile
import threading
import uuid
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, quote, urlparse

import yt_dlp

HOST, PORT = "127.0.0.1", 8765
JOBS = {}  # id -> dict(status, progress, file, name, error, tmp)
LOCK = threading.Lock()

PAGE = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Video Downloader</title>
<style>
 body{font-family:system-ui,sans-serif;background:#f4f5f7;margin:0;display:flex;justify-content:center}
 main{background:#fff;margin:48px 16px;padding:28px;border-radius:12px;max-width:560px;width:100%;box-shadow:0 2px 12px #0001}
 h1{margin:0 0 16px;font-size:22px}
 input[type=url]{width:100%;box-sizing:border-box;padding:12px;font-size:16px;border:1px solid #ccc;border-radius:8px}
 .row{display:flex;gap:16px;margin:14px 0}
 button{padding:12px 20px;font-size:16px;border:0;border-radius:8px;background:#2563eb;color:#fff;cursor:pointer}
 button:disabled{background:#94a3b8;cursor:default}
 #bar{height:8px;background:#e5e7eb;border-radius:4px;margin-top:18px;overflow:hidden;display:none}
 #fill{height:100%;width:0;background:#2563eb;transition:width .3s}
 #msg{margin-top:10px;min-height:1.4em}
 .err{color:#b91c1c}
</style></head><body><main>
<h1>Video Downloader</h1>
<form id="f">
 <input type="url" id="url" placeholder="Paste a video link here" required autofocus>
 <div class="row">
  <label><input type="radio" name="kind" value="video" checked> Video (MP4)</label>
  <label><input type="radio" name="kind" value="audio"> Audio only (MP3)</label>
 </div>
 <button id="go">Download</button>
</form>
<div id="bar"><div id="fill"></div></div>
<div id="msg"></div>
<script>
const f=document.getElementById('f'),go=document.getElementById('go'),msg=document.getElementById('msg'),
bar=document.getElementById('bar'),fill=document.getElementById('fill');
f.onsubmit=async e=>{
 e.preventDefault();go.disabled=true;msg.className='';msg.textContent='Starting...';bar.style.display='block';fill.style.width='0';
 const kind=document.querySelector('input[name=kind]:checked').value;
 const r=await fetch('/start',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({url:document.getElementById('url').value,kind})});
 const {id}=await r.json();
 const t=setInterval(async()=>{
  const s=await (await fetch('/status?id='+id)).json();
  fill.style.width=(s.progress||0)+'%';
  if(s.status==='done'){clearInterval(t);msg.textContent='Done: '+s.name;window.location='/file?id='+id;go.disabled=false;document.getElementById('url').value='';}
  else if(s.status==='error'){clearInterval(t);msg.className='err';msg.textContent='Failed: '+s.error;go.disabled=false;bar.style.display='none';}
  else msg.textContent=s.status==='processing'?'Finishing up (merging/converting)...':'Downloading... '+Math.round(s.progress||0)+'%';
 },700);
};
</script></main></body></html>"""


def run_job(job_id, url, kind):
    job = JOBS[job_id]
    tmp = tempfile.mkdtemp(prefix="ripper-")
    job["tmp"] = tmp

    def hook(d):
        if d["status"] == "downloading":
            total = d.get("total_bytes") or d.get("total_bytes_estimate") or 0
            if total:
                job["progress"] = d.get("downloaded_bytes", 0) * 100 / total
        elif d["status"] == "finished":
            job["status"] = "processing"
            job["progress"] = 100

    opts = {
        "outtmpl": os.path.join(tmp, "%(title).150B.%(ext)s"),
        "noplaylist": True,
        "progress_hooks": [hook],
        "quiet": True,
        "no_warnings": True,
    }
    if kind == "audio":
        opts["format"] = "bestaudio/best"
        opts["postprocessors"] = [{"key": "FFmpegExtractAudio", "preferredcodec": "mp3", "preferredquality": "192"}]
    else:
        opts["format"] = "bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b"
        opts["merge_output_format"] = "mp4"
    try:
        try:
            with yt_dlp.YoutubeDL(opts) as ydl:
                ydl.download([url])
        except Exception:
            # YouTube sometimes refuses one player client; retry with others
            opts["extractor_args"] = {"youtube": {"player_client": ["tv", "web_safari", "mweb", "android_vr"]}}
            with yt_dlp.YoutubeDL(opts) as ydl:
                ydl.download([url])
        files = [os.path.join(tmp, n) for n in os.listdir(tmp)]
        files = [p for p in files if os.path.isfile(p) and not p.endswith((".part", ".ytdl"))]
        if not files:
            raise RuntimeError("no file was produced")
        path = max(files, key=os.path.getsize)
        job.update(status="done", file=path, name=os.path.basename(path))
    except Exception as e:  # report any failure to the page
        job.update(status="error", error=re.sub(r"\x1b?\[[0-9;]*m", "", str(e))[:300])


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _json(self, obj, code=200):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        u = urlparse(self.path)
        q = parse_qs(u.query)
        if u.path == "/":
            body = PAGE.encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        elif u.path == "/status":
            job = JOBS.get(q.get("id", [""])[0])
            if not job:
                return self._json({"status": "error", "error": "unknown job"}, 404)
            self._json({k: job.get(k) for k in ("status", "progress", "name", "error")})
        elif u.path == "/file":
            job = JOBS.get(q.get("id", [""])[0])
            if not job or job.get("status") != "done":
                return self._json({"error": "not ready"}, 404)
            path, name = job["file"], job["name"]
            self.send_response(200)
            self.send_header("Content-Type", "application/octet-stream")
            self.send_header("Content-Length", str(os.path.getsize(path)))
            self.send_header("Content-Disposition", "attachment; filename*=UTF-8''" + quote(name))
            self.end_headers()
            with open(path, "rb") as fh:
                shutil.copyfileobj(fh, self.wfile)
            shutil.rmtree(job["tmp"], ignore_errors=True)
            JOBS.pop(q["id"][0], None)
        else:
            self.send_error(404)

    def do_POST(self):
        if urlparse(self.path).path != "/start":
            return self.send_error(404)
        data = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        url = (data.get("url") or "").strip()
        kind = "audio" if data.get("kind") == "audio" else "video"
        if not url.startswith(("http://", "https://")):
            return self._json({"error": "bad url"}, 400)
        job_id = uuid.uuid4().hex
        JOBS[job_id] = {"status": "downloading", "progress": 0}
        threading.Thread(target=run_job, args=(job_id, url, kind), daemon=True).start()
        self._json({"id": job_id})


def main():
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    link = f"http://{HOST}:{PORT}/"
    print(f"Video Downloader is running at {link}")
    print("Keep this window open while you use it. Close it to stop.")
    if "--no-browser" not in sys.argv:
        webbrowser.open(link)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
