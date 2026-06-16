#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")/../.."

BASE_URL="${BASE_URL:-http://localhost:3000}"
SCHEDULE_AT="$(node -e "console.log(new Date(Date.now()+60000).toISOString())")"

RESPONSE="$(curl -s "$BASE_URL/api/schedules/push" \
  -H 'content-type: application/json' \
  -H 'x-correlation-id: manual-fr02' \
  -d "{
    \"type\":\"FILE_READ\",
    \"idempotencyKey\":\"manual-fr02-$(date +%s)\",
    \"scheduleAt\":\"$SCHEDULE_AT\",
    \"payload\":{\"path\":\"examples/sample.txt\"}
  }")"

echo "Push response:"
echo "$RESPONSE"
echo

echo "Current schedules from API:"
curl -s "$BASE_URL/api/schedules"
echo

echo "Local DB file: data/schedules.json"
if [ -f data/schedules.json ]; then
  cat data/schedules.json
  echo
else
  echo "data/schedules.json does not exist yet."
fi
