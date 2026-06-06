#!/usr/bin/env bash
set -euo pipefail

AWS_PROFILE_NAME="${AWS_PROFILE_NAME:-default}"
AWS_REGION="${AWS_REGION:-ap-southeast-1}"
INSTANCE_TYPE="${INSTANCE_TYPE:-t3.micro}"
APP_NAME="${APP_NAME:-shicang}"
UPLOAD_CIDR="${UPLOAD_CIDR:-0.0.0.0/0}"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

WORK_DIR="$ROOT_DIR/.deploy"
ARCHIVE_PATH="$WORK_DIR/dist.tar.gz"
SG_NAME="${APP_NAME}-web-upload-sg"

if ! command -v aws >/dev/null 2>&1; then
  echo "aws CLI is required. Install it first: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html" >&2
  exit 1
fi

if ! command -v curl >/dev/null 2>&1; then
  echo "curl is required for HTTP upload deployment." >&2
  exit 1
fi

mkdir -p "$WORK_DIR"

echo "Building app..."
npm run build

echo "Packing dist/..."
tar -czf "$ARCHIVE_PATH" -C dist .

VPC_ID="$(aws ec2 describe-vpcs \
  --filters Name=is-default,Values=true \
  --query 'Vpcs[0].VpcId' \
  --output text \
  --region "$AWS_REGION" \
  --profile "$AWS_PROFILE_NAME")"

if [[ "$VPC_ID" == "None" || -z "$VPC_ID" ]]; then
  echo "No default VPC found in $AWS_REGION. Create a VPC or adapt this script for your target VPC." >&2
  exit 1
fi

SG_ID="$(aws ec2 describe-security-groups \
  --filters "Name=group-name,Values=$SG_NAME" "Name=vpc-id,Values=$VPC_ID" \
  --query 'SecurityGroups[0].GroupId' \
  --output text \
  --region "$AWS_REGION" \
  --profile "$AWS_PROFILE_NAME" 2>/dev/null || true)"

if [[ "$SG_ID" == "None" || -z "$SG_ID" ]]; then
  echo "Creating security group: $SG_NAME"
  SG_ID="$(aws ec2 create-security-group \
    --group-name "$SG_NAME" \
    --description "HTTP and temporary upload access for $APP_NAME" \
    --vpc-id "$VPC_ID" \
    --query GroupId \
    --output text \
    --region "$AWS_REGION" \
    --profile "$AWS_PROFILE_NAME")"
fi

echo "Ensuring security group ingress: HTTP 80 and upload 8080"
aws ec2 authorize-security-group-ingress \
  --group-id "$SG_ID" \
  --protocol tcp \
  --port 80 \
  --cidr 0.0.0.0/0 \
  --region "$AWS_REGION" \
  --profile "$AWS_PROFILE_NAME" >/dev/null 2>&1 || true

aws ec2 authorize-security-group-ingress \
  --group-id "$SG_ID" \
  --protocol tcp \
  --port 8080 \
  --cidr "$UPLOAD_CIDR" \
  --region "$AWS_REGION" \
  --profile "$AWS_PROFILE_NAME" >/dev/null 2>&1 || true

AMI_ID="$(aws ssm get-parameter \
  --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 \
  --query Parameter.Value \
  --output text \
  --region "$AWS_REGION" \
  --profile "$AWS_PROFILE_NAME")"

DEPLOY_TOKEN="$(uuidgen | tr '[:upper:]' '[:lower:]')"
USER_DATA_FILE="$(mktemp)"
sed "s|__DEPLOY_TOKEN__|$DEPLOY_TOKEN|g" deploy/ec2-user-data.sh > "$USER_DATA_FILE"

echo "Launching EC2 instance..."
INSTANCE_ID="$(aws ec2 run-instances \
  --image-id "$AMI_ID" \
  --instance-type "$INSTANCE_TYPE" \
  --security-group-ids "$SG_ID" \
  --metadata-options "HttpTokens=required,HttpEndpoint=enabled" \
  --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=$APP_NAME-web}]" \
  --user-data "file://$USER_DATA_FILE" \
  --query 'Instances[0].InstanceId' \
  --output text \
  --region "$AWS_REGION" \
  --profile "$AWS_PROFILE_NAME")"

rm -f "$USER_DATA_FILE"

echo "Waiting for instance: $INSTANCE_ID"
aws ec2 wait instance-running \
  --instance-ids "$INSTANCE_ID" \
  --region "$AWS_REGION" \
  --profile "$AWS_PROFILE_NAME"

PUBLIC_IP="$(aws ec2 describe-instances \
  --instance-ids "$INSTANCE_ID" \
  --query 'Reservations[0].Instances[0].PublicIpAddress' \
  --output text \
  --region "$AWS_REGION" \
  --profile "$AWS_PROFILE_NAME")"

UPLOAD_URL="http://$PUBLIC_IP:8080/upload/$DEPLOY_TOKEN"
HEALTH_URL="http://$PUBLIC_IP:8080/health"
PUBLIC_URL="http://$PUBLIC_IP"

echo "Waiting for temporary upload service on $PUBLIC_IP:8080..."
for attempt in {1..50}; do
  if curl --fail --silent --connect-timeout 4 "$HEALTH_URL" >/dev/null 2>&1; then
    break
  fi
  if [[ "$attempt" == "50" ]]; then
    echo "Upload service did not become ready in time. Instance: $INSTANCE_ID, IP: $PUBLIC_IP" >&2
    exit 1
  fi
  sleep 6
done

echo "Uploading static archive over HTTP..."
curl --fail --silent --show-error \
  --request PUT \
  -H "Expect:" \
  --upload-file "$ARCHIVE_PATH" \
  "$UPLOAD_URL"

echo
echo "Verifying public site..."
for attempt in {1..20}; do
  if curl --fail --silent --connect-timeout 4 "$PUBLIC_URL" | grep -q "<!doctype html\\|<html"; then
    break
  fi
  if [[ "$attempt" == "20" ]]; then
    echo "Public site did not verify in time: $PUBLIC_URL" >&2
    exit 1
  fi
  sleep 3
done

cat <<EOF

Deployment complete.

Instance ID: $INSTANCE_ID
Public URL:  $PUBLIC_URL
Region:      $AWS_REGION

Temporary upload endpoint remains on port 8080. Restrict UPLOAD_CIDR or remove the ingress rule after deployment.

EOF
