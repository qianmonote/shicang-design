#!/usr/bin/env bash
set -euo pipefail

dnf update -y
dnf install -y nginx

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

systemctl daemon-reload
systemctl enable nginx
systemctl restart nginx
