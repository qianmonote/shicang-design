#!/usr/bin/env bash
set -euo pipefail

dnf update -y
dnf install -y nginx python3

cat >/etc/nginx/conf.d/shicang.conf <<'NGINX'
server {
  listen 80;
  server_name _;
  root /usr/share/nginx/html;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }

  location ~* \.(js|css|png|jpg|jpeg|gif|svg|ico|webp)$ {
    expires 7d;
    add_header Cache-Control "public, max-age=604800";
    try_files $uri =404;
  }
}
NGINX

rm -f /etc/nginx/conf.d/default.conf
rm -rf /usr/share/nginx/html/*

cat >/opt/shicang-upload-server.py <<'PY'
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os
import subprocess
import tempfile
import traceback

TOKEN = "__DEPLOY_TOKEN__"
ROOT = "/usr/share/nginx/html"
LOG = "/var/log/shicang-upload.log"

def log(message):
    with open(LOG, "a") as f:
        f.write(message + "\n")

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/health":
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"ok")
            return
        self.send_error(404)

    def do_PUT(self):
        if self.path != f"/upload/{TOKEN}":
            self.send_error(403)
            return

        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            self.send_error(400)
            return

        try:
            fd, archive = tempfile.mkstemp(suffix=".tar.gz")
            os.close(fd)
            with open(archive, "wb") as out:
                remaining = length
                while remaining:
                    chunk = self.rfile.read(min(1024 * 1024, remaining))
                    if not chunk:
                        break
                    out.write(chunk)
                    remaining -= len(chunk)

            os.makedirs(ROOT, exist_ok=True)
            subprocess.run(["/bin/sh", "-lc", f"find {ROOT} -mindepth 1 -maxdepth 1 -exec rm -rf {{}} +"], check=True)
            subprocess.run(["tar", "-xzf", archive, "-C", ROOT], check=True)
            subprocess.run(["chown", "-R", "nginx:nginx", ROOT], check=True)
            subprocess.run(["systemctl", "restart", "nginx"], check=True)

            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"deployed")
            log(f"deployed {length} bytes")
        except Exception:
            log(traceback.format_exc())
            self.send_response(500)
            self.end_headers()
            self.wfile.write(b"deploy failed")
        finally:
            if os.path.exists(archive):
                os.remove(archive)

ThreadingHTTPServer(("0.0.0.0", 8080), Handler).serve_forever()
PY

cat >/etc/systemd/system/shicang-upload.service <<'SYSTEMD'
[Unit]
Description=Temporary Shicang static upload service
After=network-online.target
Wants=network-online.target

[Service]
ExecStart=/usr/bin/python3 /opt/shicang-upload-server.py
Restart=always
RestartSec=2

[Install]
WantedBy=multi-user.target
SYSTEMD

systemctl daemon-reload
systemctl enable nginx shicang-upload
systemctl restart nginx shicang-upload
