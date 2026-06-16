#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")/../.."

BASE_URL="${BASE_URL:-http://localhost:3000}"
SCHEDULE_AT="$(node -e "console.log(new Date(Date.now()+5000).toISOString())")"

RESPONSE="$(curl -s "$BASE_URL/api/schedules" \
  -H 'content-type: application/json' \
  -H 'x-correlation-id: manual-fr03-timing' \
  -d "{
    \"type\":\"FILE_READ\",
    \"scheduleAt\":\"$SCHEDULE_AT\",
    \"payload\":{\"path\":\"examples/sample.txt\"}
  }")"

echo "$RESPONSE"
echo "Wait 6 seconds, then check actual run time:"
sleep 6
tail -n 20 data/jobs.log
