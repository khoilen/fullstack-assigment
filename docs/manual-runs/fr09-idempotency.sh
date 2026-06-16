#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")/../.."

BASE_URL="${BASE_URL:-http://localhost:3000}"
SCHEDULE_AT="$(node -e "console.log(new Date(Date.now()+60000).toISOString())")"
KEY="manual-fr09-fixed-key"

BODY="{
  \"type\":\"EMAIL\",
  \"idempotencyKey\":\"$KEY\",
  \"scheduleAt\":\"$SCHEDULE_AT\",
  \"payload\":{\"recipients\":[\"ops@example.com\"],\"subject\":\"Idempotency\",\"body\":\"Only one task should be created.\"}
}"

curl -s "$BASE_URL/api/schedules/push" \
  -H 'content-type: application/json' \
  -H 'x-correlation-id: manual-fr09-first' \
  -d "$BODY"
echo

curl -s "$BASE_URL/api/schedules/push" \
  -H 'content-type: application/json' \
  -H 'x-correlation-id: manual-fr09-second' \
  -d "$BODY"
echo
