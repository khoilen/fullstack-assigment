#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")/../.."

BASE_URL="${BASE_URL:-http://localhost:3000}"
SCHEDULE_AT="$(node -e "console.log(new Date(Date.now()+2000).toISOString())")"

curl -s "$BASE_URL/api/schedules" \
  -H 'content-type: application/json' \
  -H 'x-correlation-id: manual-fr03-retry' \
  -d "{
    \"type\":\"FILE_READ\",
    \"scheduleAt\":\"$SCHEDULE_AT\",
    \"maxRetries\":2,
    \"payload\":{\"path\":\"examples/not-found.txt\"}
  }"
echo

echo "Wait 8 seconds, then check retry logs:"
sleep 8
tail -n 50 data/jobs.log
