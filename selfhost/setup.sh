#!/usr/bin/env bash
# Starts the server of compose.yml, with a bucket where the library can add copies and nothing else.
# It can run again: what exists stays as it is.
set -euo pipefail
cd "$(dirname "$0")"

RETENTION_DAYS=30
BUCKET=copies
USER_NAME=library

write_settings() {
  umask 077
  mkdir -p data iam
  {
    echo "OWNER=$(id -u):$(id -g)"
    echo "PORT=7070"
    echo "ADMIN_SECRET=$(openssl rand -hex 32)"
    echo "LIBRARY_SECRET=$(openssl rand -hex 32)"
    echo "TUNNEL_TOKEN="
  } > .env
}

# The admin port listens inside the container only.
admin() {
  docker compose exec -T storage versitygw admin \
    --access admin --secret "$ADMIN_SECRET" --endpoint-url http://127.0.0.1:7080 "$@"
}

# Changes one setting of the bucket. The keys go through stdin, so no process list shows them.
put_setting() {
  local setting=$1 body=$2
  curl --silent --show-error --fail-with-body --aws-sigv4 aws:amz:us-east-1:s3 --config - \
    --request PUT "http://127.0.0.1:$PORT/$BUCKET?$setting" \
    --header "Content-MD5: $(printf %s "$body" | openssl md5 -binary | base64)" \
    --data "$body" <<< "user = \"admin:$ADMIN_SECRET\""
}

wait_for_storage() {
  for _ in $(seq 30); do
    admin list-buckets > /dev/null 2>&1 && return
    sleep 1
  done
  docker compose logs --tail 20 storage
  exit 1
}

[ -f .env ] || write_settings
# shellcheck source=/dev/null
source .env

if [ -n "$TUNNEL_TOKEN" ]; then
  docker compose --profile tunnel up --detach
else
  docker compose up --detach
fi
wait_for_storage

if ! admin list-users | grep -qw "$USER_NAME"; then
  admin create-user --access "$USER_NAME" --secret "$LIBRARY_SECRET" --role user
fi
if ! admin list-buckets | grep -qw "$BUCKET"; then
  admin create-bucket --bucket "$BUCKET" --owner admin --object-lock-enabled-for-bucket
fi

put_setting policy '{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "AWS": ["'$USER_NAME'"] },
      "Action": ["s3:PutObject"],
      "Resource": ["arn:aws:s3:::'$BUCKET'/*"]
    },
    {
      "Effect": "Allow",
      "Principal": { "AWS": ["'$USER_NAME'"] },
      "Action": ["s3:ListBucket"],
      "Resource": ["arn:aws:s3:::'$BUCKET'"]
    }
  ]
}'
put_setting object-lock "<ObjectLockConfiguration><ObjectLockEnabled>Enabled</ObjectLockEnabled><Rule><DefaultRetention><Mode>COMPLIANCE</Mode><Days>$RETENTION_DAYS</Days></DefaultRetention></Rule></ObjectLockConfiguration>"

echo "Ready. The copies go to $PWD/data/$BUCKET."
echo "Bucket: $BUCKET. Access key id: $USER_NAME. The secret is LIBRARY_SECRET in $PWD/.env."
