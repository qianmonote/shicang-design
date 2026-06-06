#!/usr/bin/env bash
set -euo pipefail

AWS_PROFILE_NAME="${AWS_PROFILE_NAME:-default}"
AWS_REGION="${AWS_REGION:-ap-southeast-1}"
INSTANCE_ID="${INSTANCE_ID:-i-0a1e2e67fe41c4058}"
REMOTE_ROOT="${REMOTE_ROOT:-/usr/share/nginx/html}"
PUBLIC_URL="${PUBLIC_URL:-}"
CHUNK_SIZE="${CHUNK_SIZE:-6000}"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

WORK_DIR="$ROOT_DIR/.deploy"
ARCHIVE_PATH="$WORK_DIR/dist.tar.gz"
B64_PATH="$WORK_DIR/dist.b64"
REMOTE_B64="/tmp/shicang-dist.b64"
REMOTE_ARCHIVE="/tmp/shicang-dist.tar.gz"

AWS_ARGS=(--region "$AWS_REGION")
if [[ -n "$AWS_PROFILE_NAME" ]]; then
  AWS_ARGS+=(--profile "$AWS_PROFILE_NAME")
fi

if ! command -v aws >/dev/null 2>&1; then
  echo "aws CLI is required. Install it first: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html" >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "node is required for building and JSON escaping SSM commands." >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "npm is required to build the app." >&2
  exit 1
fi

mkdir -p "$WORK_DIR"

json_params() {
  node -e 'process.stdout.write(JSON.stringify({commands:[process.argv[1]]}))' "$1"
}

send_ssm() {
  local command="$1"
  local command_id
  local params

  params="$(json_params "$command")"
  command_id="$(
    aws ssm send-command \
      --instance-ids "$INSTANCE_ID" \
      --document-name AWS-RunShellScript \
      --parameters "$params" \
      "${AWS_ARGS[@]}" \
      --query 'Command.CommandId' \
      --output text
  )"

  if ! aws ssm wait command-executed --command-id "$command_id" --instance-id "$INSTANCE_ID" "${AWS_ARGS[@]}"; then
    echo "SSM command failed: $command" >&2
    aws ssm get-command-invocation \
      --command-id "$command_id" \
      --instance-id "$INSTANCE_ID" \
      "${AWS_ARGS[@]}" \
      --query '{Status:Status,Stdout:StandardOutputContent,Stderr:StandardErrorContent}' \
      --output json >&2 || true
    exit 1
  fi
}

write_base64_chunks() {
  local total
  local index=0

  total="$(wc -l < "$B64_PATH" | tr -d ' ')"
  send_ssm "python3 -c 'open(\"$REMOTE_B64\",\"w\").write(\"\")'"

  while IFS= read -r chunk; do
    index=$((index + 1))
    send_ssm "python3 -c 'open(\"$REMOTE_B64\",\"a\").write(\"$chunk\")'"
    printf 'Uploaded chunk %s/%s\n' "$index" "$total"
  done < "$B64_PATH"
}

if [[ -z "$PUBLIC_URL" ]]; then
  PUBLIC_IP="$(
    aws ec2 describe-instances \
      --instance-ids "$INSTANCE_ID" \
      "${AWS_ARGS[@]}" \
      --query 'Reservations[0].Instances[0].PublicIpAddress' \
      --output text
  )"
  if [[ "$PUBLIC_IP" != "None" && -n "$PUBLIC_IP" ]]; then
    PUBLIC_URL="http://$PUBLIC_IP"
  fi
fi

echo "Checking SSM access for $INSTANCE_ID..."
aws ssm send-command \
  --instance-ids "$INSTANCE_ID" \
  --document-name AWS-RunShellScript \
  --parameters '{"commands":["echo shicang-ssm-ready"]}' \
  "${AWS_ARGS[@]}" \
  --query 'Command.CommandId' \
  --output text >/dev/null

echo "Building app..."
npm run build

echo "Packing dist/..."
COPYFILE_DISABLE=1 tar -czf "$ARCHIVE_PATH" -C dist .

echo "Encoding archive in $CHUNK_SIZE byte chunks..."
if base64 --help 2>&1 | grep -q -- "-w"; then
  base64 -w "$CHUNK_SIZE" "$ARCHIVE_PATH" > "$B64_PATH"
else
  base64 -b "$CHUNK_SIZE" -i "$ARCHIVE_PATH" -o "$B64_PATH"
fi

echo "Ensuring Nginx is installed and configured..."
send_ssm "if command -v dnf >/dev/null 2>&1; then dnf install -y nginx; elif command -v yum >/dev/null 2>&1; then yum install -y nginx; elif command -v apt-get >/dev/null 2>&1; then apt-get update && apt-get install -y nginx; else echo 'No supported package manager found' >&2; exit 1; fi"
send_ssm "cat >/etc/nginx/conf.d/shicang.conf <<'NGINX'
server {
  listen 80;
  server_name _;
  root $REMOTE_ROOT;
  index index.html;

  location / {
    try_files \$uri \$uri/ /index.html;
  }

  location ~* \.(js|css|png|jpg|jpeg|gif|svg|ico|webp)$ {
    expires 7d;
    add_header Cache-Control \"public, max-age=604800\";
    try_files \$uri =404;
  }
}
NGINX
rm -f /etc/nginx/conf.d/default.conf
mkdir -p $REMOTE_ROOT
systemctl enable nginx"

echo "Uploading archive via SSM chunks..."
write_base64_chunks

echo "Deploying archive on instance..."
send_ssm "python3 -c 'import base64; data=base64.b64decode(open(\"$REMOTE_B64\").read()); open(\"$REMOTE_ARCHIVE\",\"wb\").write(data)'"
send_ssm "find $REMOTE_ROOT -mindepth 1 -maxdepth 1 -exec rm -rf {} +"
send_ssm "tar -xzf $REMOTE_ARCHIVE -C $REMOTE_ROOT"
send_ssm "find $REMOTE_ROOT -name '._*' -delete"
send_ssm "chown -R nginx:nginx $REMOTE_ROOT || chown -R www-data:www-data $REMOTE_ROOT || chown -R root:root $REMOTE_ROOT"
send_ssm "systemctl restart nginx"
send_ssm "test -f $REMOTE_ROOT/index.html && find $REMOTE_ROOT -maxdepth 3 -type f | sort | head -20"

if [[ -n "$PUBLIC_URL" ]] && command -v curl >/dev/null 2>&1; then
  echo "Verifying public site: $PUBLIC_URL"
  for attempt in {1..20}; do
    if curl --fail --silent --connect-timeout 4 "$PUBLIC_URL" | grep -qi "<!doctype html\\|<html"; then
      break
    fi
    if [[ "$attempt" == "20" ]]; then
      echo "Public site did not verify in time: $PUBLIC_URL" >&2
      exit 1
    fi
    sleep 3
  done
fi

cat <<EOF

Deployment complete.

Instance ID: $INSTANCE_ID
Public URL:  ${PUBLIC_URL:-unknown}
Region:      $AWS_REGION

EOF
